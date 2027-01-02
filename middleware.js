// Runs on Vercel before any file is served. Shows a login page until the right password is entered.
// Set SITE_PASSWORD in the Vercel project settings. Changing it signs everyone out.
const COOKIE = 'vlora_session', DAYS = 30;
const OPEN = ['/styles.css', '/logo.png']; // the login page needs these
const enc = new TextEncoder();

async function sign(text, password) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Both values are fixed-length signatures, compared without stopping early.
const same = (a, b) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

async function signedIn(request, password) {
  const found = (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  const [until, mark] = (found || '').slice(COOKIE.length + 1).split('.');
  return /^\d+$/.test(until) && Number(until) > Date.now() && same(mark || '', await sign('session:' + until, password));
}

const page = (error, next) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Log in | Vlora Legal</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant:ital,wght@1,500;1,600&family=Roboto:wght@400;500;700&display=swap">
<link rel="stylesheet" href="/styles.css">
</head>
<body class="login">
<header><div class="wrap top"><img src="/logo.png" width="480" height="441" alt="Vlora legal advice and real estate"><div class="portal-name">Visa &amp; Relocation Portal <span>Demo V1</span></div><a class="back" href="/" title="Home" aria-label="Home"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5.5 9v11h4.5v-6h4v6h4.5V9"/></svg></a></div></header>
<main><form class="stack" method="post" action="/login">
<h1>Log in</h1>
<input type="hidden" name="next" value="${next}">
<div class="field"><label for="password">Password</label><div class="secret"><input id="password" name="password" type="password" autocomplete="current-password" required autofocus${error ? ' aria-describedby="error"' : ''}><button type="button" class="eye" id="eye" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4l16 16"/></svg></button></div></div>
${error ? `<p class="err" id="error" role="alert">${error}</p>` : ''}
<button class="main">Log in</button>
</form>
<section class="privacy-box stack"><small>Account security preview</small>
<details><summary>Forgot password?</summary><p>Enter your email address to request a password reset.</p>
<label>Email address<input type="email" disabled placeholder="name@example.com"></label><p class="mute">Preview only. No reset email will be sent.</p></details>
<details><summary>Two-factor authentication</summary><p>Add an extra layer of security to your account.</p>
<label>Authenticator code<input disabled placeholder="000 000"></label><p class="mute">Preview only. Two-factor authentication is inactive.</p></details></section></main>
<script>
const box = document.getElementById('password'), eye = document.getElementById('eye');
const show = on => { box.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', on); };
eye.addEventListener('click', () => { show(box.type === 'password'); box.focus(); });
box.form.addEventListener('submit', () => show(false)); // so browsers don't save it as plain text
</script>
</body>
</html>`;

const reply = (status, body, type = 'text/html') => new Response(body, {
  status,
  headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
});
const carryOn = () => new Response(null, { headers: { 'x-middleware-next': '1' } });
const START = path => ["/privacy","/terms","/cookies","/security","/requests",'/dashboard', '/dashboard/profile', '/dashboard/settings', '/dashboard/properties', '/dashboard/documents', '/admin', '/admin/entries', '/admin/settings'].find(p => p === path.replace(/\/$/, '')) || '/'; // the only places a login can lead to
const goTo = (request, next, cookie) => new Response(null, {
  status: 303,
  headers: { location: new URL(next, request.url).href, 'cache-control': 'no-store', ...(cookie && { 'set-cookie': cookie }) },
});

export default async function middleware(request) {
  const password = process.env.SITE_PASSWORD, path = new URL(request.url).pathname;
  // No password set: keep the site closed instead of opening it to everyone.
  if (!password) return reply(503, 'This site is not available yet.', 'text/plain');
  if (OPEN.includes(path)) return carryOn();

  if (path === '/login' && request.method === 'POST') {
    const form = await request.formData().catch(() => new FormData());
    const given = String(form.get('password') || ''), next = START(String(form.get('next') || ''));
    if (!given || !same(await sign('login', given), await sign('login', password))) return reply(401, page('Wrong password. Try again.', next));
    const until = Date.now() + DAYS * 864e5;
    return goTo(request, next, `${COOKIE}=${until}.${await sign('session:' + until, password)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`);
  }
  if (path === '/logout' && request.method === 'POST') return goTo(request, '/', `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  if (await signedIn(request, password)) return path === '/login' ? goTo(request, '/') : carryOn();
  return reply(401, page('', START(path)));
}
