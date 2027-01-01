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

const page = error => `<!DOCTYPE html>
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
<header><div class="wrap top"><img src="/logo.png" width="480" height="441" alt="Vlora legal advice and real estate"><a class="back" href="https://vloralegaladvice.com/">Back to Main Site</a></div></header>
<main><form class="stack" method="post" action="/login">
<h1>Log in</h1>
<label for="password">Password<input id="password" name="password" type="password" autocomplete="current-password" required autofocus${error ? ' aria-describedby="error"' : ''}></label>
${error ? `<p class="err" id="error" role="alert">${error}</p>` : ''}
<button class="main">Log in</button>
</form></main>
</body>
</html>`;

const reply = (status, body, type = 'text/html') => new Response(body, {
  status,
  headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
});
const carryOn = () => new Response(null, { headers: { 'x-middleware-next': '1' } });
const home = (request, cookie) => new Response(null, {
  status: 303,
  headers: { location: new URL('/', request.url).href, 'cache-control': 'no-store', ...(cookie && { 'set-cookie': cookie }) },
});

export default async function middleware(request) {
  const password = process.env.SITE_PASSWORD, path = new URL(request.url).pathname;
  // No password set: keep the site closed instead of opening it to everyone.
  if (!password) return reply(503, 'This site is not available yet.', 'text/plain');
  if (OPEN.includes(path)) return carryOn();

  if (path === '/login' && request.method === 'POST') {
    const given = await request.formData().then(f => String(f.get('password') || ''), () => '');
    if (!given || !same(await sign('login', given), await sign('login', password))) return reply(401, page('Wrong password. Try again.'));
    const until = Date.now() + DAYS * 864e5;
    return home(request, `${COOKIE}=${until}.${await sign('session:' + until, password)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`);
  }
  if (await signedIn(request, password)) return path === '/login' ? home(request) : carryOn();
  return reply(401, page(''));
}
