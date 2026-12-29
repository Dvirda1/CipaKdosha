// שרת מקומי לתצוגה: האתר + דף הניהול, עם מאגר מדומה בזיכרון (שום דבר לא נשמר ולא עולה לאתר האמיתי).
// הפעלה: node scripts/dev.mjs   כניסה לניהול: test@example.com / test-only-1234
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
const PORT = +process.env.PORT || 5501, ROOT = path.resolve(import.meta.dirname, '..');
Object.assign(process.env, { SUPABASE_URL: 'http://db.test', SUPABASE_SERVICE_KEY: 'sb_secret_dev', ADMIN_EMAIL: 'test@example.com', ADMIN_PASSWORD: 'test-only-1234', GMAIL_USER: '' });
const T = { content: [], sessions: [], login_tokens: [], secrets: [], counters: [] }, PK = { content: 'key', sessions: 'hash', login_tokens: 'hash', secrets: 'key', counters: 'k' }, files = new Map();
let bucket = false;
const real = globalThis.fetch, J = (o, s = 200) => new Response(o == null ? '' : JSON.stringify(o), { status: s });
globalThis.fetch = async (u, o = {}) => {
  u = new URL(u); if (u.host !== 'db.test') return real(u, o);
  const m = o.method || 'GET', p = u.pathname;
  if (p === '/rest/v1/rpc/hit') { const { p_k, p_max, p_secs } = JSON.parse(o.body), now = Date.now(); let c = T.counters.find(r => r.k === p_k);
    if (!c) T.counters.push(c = { k: p_k, n: 0, reset_at: new Date(now + p_secs * 1e3).toISOString() });
    if (new Date(c.reset_at) < now) { c.n = 1; c.reset_at = new Date(now + p_secs * 1e3).toISOString(); return J(true); }
    if (c.n >= p_max) return J(false); c.n++; return J(true); }
  if (p === '/storage/v1/bucket') { bucket = true; return J({}); }
  if (p.startsWith('/storage/v1/object/')) { const n = p.split('/').pop();
    if (m === 'POST') { if (!bucket) return J({ error: 'Bucket not found' }, 404); files.set(n, Buffer.from(o.body)); return J({}); }
    if (m === 'DELETE') return J({}, files.delete(n) ? 200 : 404);
    return files.has(n) ? new Response(files.get(n)) : J({ error: 'not_found' }, 404); }
  const t = p.split('/').pop(), ok = r => [...u.searchParams].filter(([k]) => k !== 'select').every(([k, v]) => v.startsWith('eq.') ? r[k] === v.slice(3) : v.startsWith('neq.') ? r[k] !== v.slice(4) : v.startsWith('in.') ? v.slice(4, -1).split(',').map(x => x.replace(/"/g, '')).includes(r[k]) : (() => { throw new Error('mock: ' + v); })());
  if (m === 'GET') return J(T[t].filter(ok));
  if (m === 'POST') { for (const r of JSON.parse(o.body)) { const i = T[t].findIndex(x => x[PK[t]] === r[PK[t]]); if (i < 0) T[t].push(r); else T[t][i] = { ...T[t][i], ...r }; } return J(null, 201); }
  if (m === 'PATCH') { T[t].filter(ok).forEach(r => Object.assign(r, JSON.parse(o.body))); return J(null); }
  if (m === 'DELETE') { const d = T[t].filter(ok); T[t] = T[t].filter(r => !ok(r)); return J(d); }
};
const { default: api } = await import('../api/index.js');
const { headers } = JSON.parse(await fs.readFile(path.join(ROOT, 'vercel.json'), 'utf8'));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost'); let p = decodeURIComponent(u.pathname);
  headers.forEach(h => { if (new RegExp('^' + h.source + '$').test(p)) h.headers.forEach(x => res.setHeader(x.key, x.value)); });
  if (p === '/api') { const b = []; for await (const c of req) b.push(c); const raw = Buffer.concat(b).toString();
    req.query = Object.fromEntries(u.searchParams); try { req.body = JSON.parse(raw); } catch (e) { req.body = raw; }
    res.status = s => { res.statusCode = s; return res; }; res.send = x => res.end(x); return api(req, res); }
  if (p.endsWith('/')) p += 'index.html'; if (!path.extname(p)) p += '.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || !TYPE[path.extname(f)] || /\/(api|scripts|node_modules|\.\w+)\//.test(p)) { res.statusCode = 404; return res.end('404'); }
  try { const d = await fs.readFile(f); res.setHeader('Content-Type', TYPE[path.extname(f)]); if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache'); res.end(d); } catch (e) { res.statusCode = 404; res.end('404'); }
}).listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT));
