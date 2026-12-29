// כיפה קדושה - כתובת אחת לכל האתר: /api
// GET  ?action=content   → הטקסטים והתמונות שנערכו (רק מה ששונה מהמקור)
// GET  ?action=photo&id= → תמונה שהועלתה מדף הניהול
// POST {action:login|session|pwlogin|admin} → דף הניהול
import * as K from './_core.js';
const { db, eq, hit } = K;
const DAYS = 180;

const send = (res, obj, status = 200, cache = 'no-store') => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.status(status).send(JSON.stringify(obj));
};

export default async function handler(req, res) {
  try {
    if (!K.ready()) return send(res, { ok: false, reason: 'setup' });   // המאגר עוד לא חובר: האתר מציג את המקור
    if (req.method === 'GET') return await get(req, res);
    if (req.method === 'POST') return send(res, await post(req));
    res.setHeader('Allow', 'GET, POST');
    return send(res, { ok: false }, 405);
  } catch (e) {
    console.error(e && e.stack || e);
    return send(res, { ok: false, reason: 'error' }, 500);
  }
}

async function get(req, res) {
  if (req.query.action === 'content') return send(res, await K.getAll(), 200, 'public, max-age=0, s-maxage=20, stale-while-revalidate=60');
  if (req.query.action === 'photo' && K.upId(req.query.id)) {
    const p = await K.readPhoto(req.query.id);
    if (p.status !== 200) return send(res, { ok: false }, p.status);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    return res.status(200).send(p.buf);
  }
  return send(res, { ok: false }, 404);
}

async function post(req) {
  let d = req.body;
  if (!d || typeof d !== 'object') { try { d = JSON.parse(d || '{}'); } catch (e) { d = null; } }
  if (!d || typeof d !== 'object') return { ok: false, reason: 'invalid' };
  if (d.action === 'pwlogin') return pwLogin(d.email, d.pw);
  if (d.action === 'login') return mailLogin();
  if (d.action === 'session') return linkSession(d.t);
  if (d.action === 'admin') return admin(d);
  return { ok: false, reason: 'invalid' };
}

// ================= כניסה =================
const later = ms => new Date(Date.now() + ms).toISOString();
async function newSession() { const s = K.token(); await db.ins('sessions', [{ hash: K.sha(s), exp: later(DAYS * 864e5) }]); return s; }
async function authed(s) {
  if (typeof s !== 'string' || !/^[0-9a-f]{64}$/.test(s)) return false;
  const q = 'hash=' + eq(K.sha(s)), r = await db.sel('sessions', 'select=exp&' + q);
  if (!r.length || new Date(r[0].exp) <= new Date()) return false;
  if (new Date(r[0].exp) - Date.now() < (DAYS - 30) * 864e5) await db.upd('sessions', q, { exp: later(DAYS * 864e5) });   // כל שימוש מאריך
  return true;
}
async function locked() { const r = await db.sel('counters', 'select=n,reset_at&k=eq.pw_fail'); return !!r.length && r[0].n >= 5 && new Date(r[0].reset_at) > new Date(); }

// מייל + סיסמה. 5 טעויות = נעילה ל-15 דקות
async function pwLogin(email, pw) {
  if (await locked()) return { ok: false, reason: 'locked' };
  const row = await db.sel('secrets', 'select=value&key=eq.pw'), first = K.firstPw();
  if (!K.adminEmail() || (!row.length && first.length < 8)) return { ok: false, reason: 'setup' };
  const pwOk = typeof pw === 'string' && pw.length <= 200 && (row.length ? K.pwCheck(pw, row[0].value) : K.same(pw, first));
  if (!pwOk || String(email || '').trim().toLowerCase() !== K.adminEmail()) {
    await hit('pw_fail', 5, 900);
    if (await locked() && await hit('alert_day', 1, 86400)) await K.mailAdmin('⚠️ ניסיונות כניסה שגויים לדף הניהול', 'היו 5 ניסיונות כניסה שגויים לדף הניהול של כיפה קדושה, והכניסה ננעלה ל-15 דקות.');
    return { ok: false, reason: 'wrong' };
  }
  await db.del('counters', 'k=eq.pw_fail');
  return { ok: true, s: await newSession() };
}
// "שכחתי סיסמה": קישור חד-פעמי למייל המנהל, תקף 15 דקות
async function mailLogin() {
  if (!K.canMail()) return { ok: false, reason: 'nomail' };
  if (!(await hit('login_15m', 3, 900)) || !(await hit('login_day', 6, 86400))) return { ok: true };
  const t = K.token(), url = K.siteUrl() + '/admin#t=' + t;
  await db.ins('login_tokens', [{ hash: K.sha(t), exp: later(15 * 60e3) }]);
  await K.mailAdmin('קישור כניסה לדף הניהול', 'לכניסה לדף הניהול (תקף ל-15 דקות):\n' + url + '\n\nאם לא ביקשת להיכנס, אפשר להתעלם.',
    '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px"><p><a href="' + url + '" style="background:#35492d;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">כניסה לדף הניהול</a></p><p style="color:#777;font-size:13px">הקישור תקף ל-15 דקות ולשימוש אחד. אם לא ביקשת להיכנס, אפשר להתעלם.</p></div>');
  return { ok: true };
}
async function linkSession(t) {
  if (typeof t !== 'string' || !/^[0-9a-f]{64}$/.test(t)) return { ok: false };
  const r = await db.del('login_tokens', 'hash=' + eq(K.sha(t)));   // נמחק מיד = שימוש אחד
  return r.length && new Date(r[0].exp) > new Date() ? { ok: true, s: await newSession() } : { ok: false };
}

// ================= פעולות דף הניהול =================
async function admin(d) {
  if (!(await authed(d.s))) return { ok: false, reason: 'auth' };
  const op = String(d.op || '');
  if (op === 'load') {
    const [all, pw] = await Promise.all([K.getAll(), db.sel('secrets', 'select=key&key=eq.pw')]);
    return { ok: true, admin: K.adminEmail(), hasPw: !!pw.length, photos: all.photos || K.parsePhotos(''),
      fields: K.FIELDS.map(f => ({ ...f, value: f.key in all.content ? all.content[f.key] : f.def })) };
  }
  if (op === 'save') {
    if (!d.values || typeof d.values !== 'object' || Array.isArray(d.values)) return { ok: false, reason: 'invalid' };
    const r = await K.saveContent(d.values);
    return r.error ? { ok: false, reason: 'value', error: r.error } : { ok: true };
  }
  if (op === 'setpw') {
    if (typeof d.pw !== 'string' || d.pw.length < 8 || d.pw.length > 200) return { ok: false, reason: 'weak' };
    await db.upsert('secrets', [{ key: 'pw', value: K.pwHash(d.pw) }]);
    await db.del('sessions', 'hash=neq.' + K.sha(d.s));          // מנתק את כל שאר המכשירים
    return { ok: true };
  }
  if (op === 'logout') { await db.del('sessions', 'hash=' + eq(K.sha(d.s))); return { ok: true }; }
  if (op.startsWith('photo')) return photos(op, d);
  return { ok: false, reason: 'invalid' };
}

const MAX = 24;
async function photos(op, d) {
  const old = await K.getPhotos(), p = structuredClone(old), bad = reason => ({ ok: false, reason, photos: old });
  const done = async () => { await K.savePhotos(old, p); return { ok: true, photos: p }; };
  const upload = async put => {
    const buf = K.jpeg(d.data); if (!buf) return bad('file');
    if (!(await hit('photo_day', 150, 86400))) return bad('limit');
    const id = await K.putPhoto(buf);
    try { put(id); return await done(); } catch (e) { await K.delPhoto(id).catch(() => {}); throw e; }
  };
  if (op === 'phototop') { if (d.reset) { p.top = null; return done(); } return upload(id => { p.top = id; }); }
  if (op === 'photorestore') { const have = p.g.flat(); K.DEF_G.forEach((a, i) => a.forEach(id => { if (!have.includes(id)) p.g[i].push(id); })); return done(); }
  const list = Number.isInteger(d.cat) ? p.g[d.cat] : null;
  if (!list) return bad('invalid');
  if (op === 'photoadd') return list.length >= MAX ? bad('full') : upload(id => list.push(id));
  if (op === 'photosort') {
    if (!Array.isArray(d.ids) || d.ids.length !== list.length || [...d.ids].sort().join() !== [...list].sort().join()) return bad('changed');
    p.g[d.cat] = d.ids; return done();
  }
  const at = list.indexOf(d.id); if (at < 0) return bad('changed');
  if (op === 'photodel') { list.splice(at, 1); return done(); }
  if (op === 'photomove') {
    const to = Number.isInteger(d.to) ? p.g[d.to] : null; if (!to || to === list) return bad('invalid');
    if (to.length >= MAX) return bad('full');
    list.splice(at, 1); to.push(d.id); return done();
  }
  return bad('invalid');
}
