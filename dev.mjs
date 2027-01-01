// Local preview with the login page: node dev.mjs, then open http://localhost:8000
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
process.env.SITE_PASSWORD ??= 'vlora-local'; // this computer only; the live password is set in Vercel
const src = await readFile(new URL('middleware.js', import.meta.url));
const { default: middleware } = await import('data:text/javascript;base64,' + src.toString('base64'));
const FILES = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/store.js': ['store.js', 'text/javascript'], '/styles.css': ['styles.css', 'text/css'], '/logo.png': ['logo.png', 'image/png'] };
createServer(async (req, res) => {
  try {
    const post = req.method === 'POST', url = new URL(req.url, 'http://localhost:8000');
    const r = await middleware(new Request(url, { method: req.method, headers: req.headers, ...(post && { body: Readable.toWeb(req), duplex: 'half' }) }));
    if (!r.headers.get('x-middleware-next')) { res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text()); }
    const file = FILES[url.pathname];
    if (!file) { res.writeHead(404); return res.end('Not found'); }
    const body = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { 'content-type': file[1], 'cache-control': 'no-store' });
    res.end(body);
  } catch { if (!res.headersSent) res.writeHead(500); res.end('Error'); }
}).listen(8000, '127.0.0.1', () => console.log('http://localhost:8000'));
