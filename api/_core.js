// כיפה קדושה - השרת: מאגר (Supabase), תמונות, אבטחה ומיילים.
// כל הסודות מגיעים ממשתני סביבה ב-Vercel, אף פעם לא מהקוד.
import crypto from 'node:crypto';

const env = k => (process.env[k] || '').trim();
const dbKey = () => env('SUPABASE_SERVICE_KEY') || env('SUPABASE_SERVICE_ROLE_KEY') || env('SUPABASE_SECRET_KEY');
export const ready = () => !!(env('SUPABASE_URL') && dbKey());

// ---- כל מה שאפשר לערוך: מפתח, ברירת מחדל (זהה ל-index.html), הסבר, קבוצה, חובה ----
const CAT = [['כיפה סרוגה רגילה', 'סרוגה מחוט דק'], ['כיפה קעורה', 'סרוגה מחוט עבה יותר, קעורה, יושבת על הראש ונוחה מאוד'],
  ['חצי ברבוש', 'סרוגה מחוט צמר/כותנה עם דוגמת ברבוש, אך קעורה יותר ויושבת על הראש טוב'], ['ברבוש', 'סרוגה מחוט צמר/כותנה, שטוחה יחסית למעלה ויש לה דופן']];
const FAQ = [['כמה זמן לוקחת סריגה של כיפה?', 'זה תלוי בדוגמה, בגודל ובעומס באותה תקופה. אתאם איתכם זמן מראש, ואם יש אירוע בתאריך קבוע כדאי לכתוב לי מוקדם.'],
  ['אפשר להוסיף שם או סמל?', 'בהחלט. אפשר לשלב שם, אות, מגן דוד או כל קישוט בצבע בולט במרכז הכיפה.'],
  ['איך בוחרים צבעים וגודל?', 'כותבים לי מה אתם אוהבים ולמי הכיפה מיועדת, ואני אעזור להתאים. יש גדלים לילדים, לנוער ולמבוגרים.'],
  ['איך בוחרים מידה?', 'יש שני דרכים:\n1. על ידי סרט מדידה נמדוד את היקף הראש, איפה שרוצים שהכיפה תשב בדיוק (אמור לצאת סביבות ה־50 ס״מ).\n2. על ידי כיפה שכבר קיימת: נקפל את הכיפה לחצי ונמדוד את הקוטר של הכיפה באמצע, מלמעלה לקצה של הכיפה.'],
  ['מתאים לאירועים ולמתנות?', 'כן, לבר מצווה, לחתונה, ליום הולדת או סתם כמתנה. אפשר גם להזמין כמה כיפות באותה דוגמה.'],
  ['איך מזמינים ומה המחיר?', 'שולחים הודעה בוואטסאפ. המחיר נקבע לפי הגודל, הצבעים והמורכבות, ואתן הצעה לפני שמתחילים.'], ['', ''], ['', ''], ['', ''], ['', '']];
const STEPS = ['לוקחים דוגמא מאחת הכיפות שקיימות כבר / בוחרים צבעים שאוהבים וסוג כיפה', 'בודקים מידה לכיפה על ידי המדריך', 'יוצרים איתי קשר בקישור עם הבחירה שלכם', 'אני סורגת ואתם אוספים מכמה נקודות חלוקה אפשריות'];
const F = (key, def, label, group, must = false) => ({ key, def, label, group, must });
export const FIELDS = [
  F('hero_btn', 'דברו איתי בוואטסאפ ←', 'הכפתור הגדול', 'החלק הירוק למעלה', true),
  F('hero_how', 'איך זה עובד ↓', 'הקישור שליד הכפתור', 'החלק הירוק למעלה'),
  F('steps_title', 'ארבעה שלבים. פשוט מאוד.', 'כותרת', 'ארבעת השלבים', true),
  F('steps_sub', 'בלי טפסים ארוכים ובלי לחץ.', 'משפט מתחת לכותרת', 'ארבעת השלבים'),
  ...STEPS.map((t, i) => F('step' + (i + 1), t, 'שלב ' + (i + 1), 'ארבעת השלבים', true)),
  F('cat_title', 'כיפות בעבודת יד', 'כותרת', 'סוגי הכיפות', true),
  F('cat_sub', 'כיפות אמיתיות מהסריגה שלי. אפשר לבחור צבעים ודוגמה, או להמציא משהו חדש.', 'משפט מתחת לכותרת', 'סוגי הכיפות'),
  ...CAT.flatMap((c, i) => [F('cat' + (i + 1) + '_name', c[0], 'סוג ' + (i + 1) + ': שם', 'סוגי הכיפות', true), F('cat' + (i + 1) + '_desc', c[1], 'סוג ' + (i + 1) + ': תיאור', 'סוגי הכיפות')]),
  F('about_title', 'נעים מאוד, הילה', 'כותרת', 'קצת עליי', true),
  F('about_p1', 'אני בת 18 מפתח תקווה. התחלתי לסרוג מתוך אהבה ליצירה בידיים, ובמהרה גיליתי שכיפה סרוגה היא מתנה שאנשים באמת עונדים ולא שוכחים.', 'פסקה ראשונה (המודגשת)', 'קצת עליי'),
  F('about_p2', 'כל כיפה נסרגת לבד, בחוטים איכותיים ובתשומת לב לפרטים. יש לכם רעיון, שם או צבעים של קבוצה? אשמח להפוך אותו לכיפה.', 'פסקה שנייה', 'קצת עליי'),
  F('verse', '“ויהי נועם ה׳ אלהינו עלינו, ומעשה ידינו כוננה עלינו, ומעשה ידינו כוננהו”', 'הפסוק', 'תחתית האתר'),
  F('verse_src', '(תהילים צ, יז)', 'המקור של הפסוק', 'תחתית האתר'),
  F('foot_line', 'כיפה קדושה · פתח תקווה · כל הזכויות שמורות 2026', 'שורת הזכויות', 'תחתית האתר'),
  F('faq_title', 'שאלות נפוצות', 'כותרת', 'faq', true),
  F('faq_sub', 'לא מצאתם תשובה? כתבו לי בוואטסאפ.', 'משפט מתחת לכותרת', 'faq'),
  ...FAQ.flatMap((f, i) => [F('faq' + (i + 1) + '_q', f[0], 'שאלה', 'faq'), F('faq' + (i + 1) + '_a', f[1], 'תשובה', 'faq')]),
  F('contact_title', 'בואו נהיה בקשר', 'כותרת', 'contact', true),
  F('contact_sub', 'אפשר לכתוב בוואטסאפ או להתקשר.', 'משפט מתחת לכותרת', 'contact'),
  F('phone', '051-565-3696', 'הטלפון של הילה (גם לשיחות וגם לוואטסאפ)', 'contact', true),
  F('instagram', '_hilahandmade_', 'שם המשתמש באינסטגרם, בלי @', 'contact', true),
  F('wa_text', 'היי הילה 👋\nהגעתי אליך דרך האתר של כיפה קדושה, ראיתי את הכיפות ואני מעוניינת בכיפה סרוגה בעבודת יד אשמח להזמין/לשמוע עוד פרטים.', 'ההודעה שנכתבת לבד כשלוחצים על וואטסאפ', 'contact', true)
];
const BY = new Map(FIELDS.map(f => [f.key, f]));

// מנקה ובודק ערך אחד. מחזיר {value} או {error}
export function clean(key, v) {
  const f = BY.get(key);
  if (!f || typeof v !== 'string') return { error: 'השדה לא מוכר' };
  let t = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
  if (t.length > 1500) return { error: f.label + ': הטקסט ארוך מדי' };
  if (!t && f.must) return { error: f.label + ': אי אפשר להשאיר ריק' };
  if (key === 'phone' && !/^0\d{8,9}$/.test(t.replace(/[\s-]/g, ''))) return { error: 'מספר הטלפון לא תקין. לדוגמה: 051-565-3696' };
  if (key === 'instagram') { t = t.replace(/^@/, ''); if (!/^[A-Za-z0-9._]{1,30}$/.test(t)) return { error: 'שם המשתמש באינסטגרם לא תקין' }; }
  return { value: t };
}

// ================= Supabase =================
async function sb(path, opt = {}) {
  const k = dbKey(), h = { apikey: k, 'Content-Type': 'application/json', ...opt.headers };
  if (!k.startsWith('sb_')) h.Authorization = 'Bearer ' + k;   // מפתח בפורמט הישן
  const r = await fetch(env('SUPABASE_URL').replace(/\/$/, '') + '/rest/v1/' + path, { ...opt, headers: h });
  const txt = await r.text();
  if (!r.ok) throw new Error('db ' + r.status + ' ' + txt.slice(0, 200));
  return txt ? JSON.parse(txt) : null;
}
export const db = {
  sel: (t, q) => sb(t + '?' + q),
  ins: (t, rows) => sb(t, { method: 'POST', body: JSON.stringify(rows), headers: { Prefer: 'return=minimal' } }),
  upsert: (t, rows) => sb(t, { method: 'POST', body: JSON.stringify(rows), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }),
  upd: (t, q, patch) => sb(t + '?' + q, { method: 'PATCH', body: JSON.stringify(patch), headers: { Prefer: 'return=minimal' } }),
  del: (t, q) => sb(t + '?' + q, { method: 'DELETE', headers: { Prefer: 'return=representation' } })
};
export const eq = v => 'eq.' + encodeURIComponent(v);
export const hit = (k, max, secs) => sb('rpc/hit', { method: 'POST', body: JSON.stringify({ p_k: k, p_max: max, p_secs: secs }) });

// רק מה ששונה מברירת המחדל נשמר במאגר
export async function getAll() {
  const o = {}; let photos = '';
  (await db.sel('content', 'select=key,value')).forEach(r => { if (r.key === 'photos') photos = r.value; else if (BY.has(r.key)) o[r.key] = r.value; });
  return { content: o, photos: photos ? parsePhotos(photos) : null };
}
export async function saveContent(values) {
  const up = [], del = [];
  for (const [k, v] of Object.entries(values)) { const c = clean(k, v); if (c.error) return c; if (c.value === BY.get(k).def) del.push(k); else up.push({ key: k, value: c.value }); }
  if (up.length) await db.upsert('content', up);
  if (del.length) await db.del('content', 'key=in.(' + del.map(k => '"' + k + '"').join(',') + ')');
  return {};
}

// ================= תמונות (Supabase Storage, מאגר פרטי) =================
// b1-b9 = התמונות המקוריות בתיקיית images, u+32 תווים = תמונה שהועלתה מדף הניהול
export const DEF_G = [['b1'], ['b5', 'b6', 'b7'], ['b8'], ['b2', 'b3', 'b4', 'b9']];   // אותו סדר כמו ב-index.html
export const upId = id => /^u[0-9a-f]{32}$/.test(String(id || ''));
const okId = id => upId(id) || /^b[1-9]$/.test(String(id || ''));
export function parsePhotos(txt) {
  let o = null; try { o = JSON.parse(txt || 'null'); } catch (e) { /* ריק */ }
  return { g: DEF_G.map((d, i) => (o && Array.isArray(o.g) && Array.isArray(o.g[i]) ? o.g[i].filter(okId) : d.slice())), top: o && upId(o.top) ? o.top : null };
}
export async function getPhotos() { const r = await db.sel('content', 'select=value&key=eq.photos'); return parsePhotos(r.length ? r[0].value : ''); }
const ids = p => new Set(p.g.flat().concat(p.top || []));
export async function savePhotos(prev, next) {
  await db.upsert('content', [{ key: 'photos', value: JSON.stringify(next) }]);
  const keep = ids(next);
  await Promise.allSettled([...ids(prev)].filter(id => upId(id) && !keep.has(id)).map(delPhoto));
}
async function store(method, path, body, type) {
  const k = dbKey(), go = bearer => fetch(env('SUPABASE_URL').replace(/\/$/, '') + '/storage/v1/' + path, { method, body,
    headers: { apikey: k, ...(bearer ? { Authorization: 'Bearer ' + k } : {}), ...(type ? { 'Content-Type': type } : {}) } });
  const r = await go(true);
  return k.startsWith('sb_') && (r.status === 401 || r.status === 403) ? go(false) : r;
}
export function jpeg(b64) {                                    // JPEG בלבד, עד 3MB
  if (typeof b64 !== 'string' || b64.length > 4.2e6 || !/^[A-Za-z0-9+/]+=*$/.test(b64)) return null;
  const b = Buffer.from(b64, 'base64');
  return b.length > 500 && b.length <= 3 * 1024 * 1024 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
}
export async function putPhoto(buf) {
  const id = 'u' + crypto.randomBytes(16).toString('hex'), put = () => store('POST', 'object/photos/' + id + '.jpg', buf, 'image/jpeg');
  let r = await put();
  if (!r.ok && /bucket/i.test(await r.text())) {               // פעם ראשונה: יוצרים את המאגר
    const c = await store('POST', 'bucket', JSON.stringify({ id: 'photos', name: 'photos', public: false, file_size_limit: 3 * 1024 * 1024, allowed_mime_types: ['image/jpeg'] }), 'application/json');
    if (!c.ok) console.error('bucket', c.status, (await c.text()).slice(0, 200));
    r = await put();
  }
  if (!r.ok) throw new Error('storage put ' + r.status);
  return id;
}
export async function delPhoto(id) { const r = await store('DELETE', 'object/photos/' + id + '.jpg'); if (!r.ok) console.error('storage del', r.status); }
export async function readPhoto(id) {
  const r = await store('GET', 'object/authenticated/photos/' + id + '.jpg');
  if (r.ok) return { status: 200, buf: Buffer.from(await r.arrayBuffer()) };
  const t = (await r.text()).slice(0, 200);
  if (r.status === 404 || /not.?found|"404"/i.test(t)) return { status: 404 };
  console.error('storage get', r.status, t); return { status: 502 };
}

// ================= אבטחה =================
export const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
export const token = () => crypto.randomBytes(32).toString('hex');
export const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a), 'hex'), Buffer.from(sha(b), 'hex'));
export function pwHash(pw) { const salt = crypto.randomBytes(16).toString('hex'); return 'scrypt$' + salt + '$' + crypto.scryptSync(pw, salt, 64).toString('hex'); }
export function pwCheck(pw, stored) {
  const [alg, salt, h] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !salt || !h) return false;
  const a = crypto.scryptSync(pw, salt, 64), b = Buffer.from(h, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const adminEmail = () => env('ADMIN_EMAIL').toLowerCase();
export const firstPw = () => env('ADMIN_PASSWORD');            // סיסמת התחלה, עד שבוחרים סיסמה בדף הניהול
export const siteUrl = () => (env('SITE_URL') || 'https://cipakdosha.vercel.app').replace(/\/$/, '');

// ================= מיילים (Gmail, לא חובה) =================
export const canMail = () => !!(env('GMAIL_USER') && env('GMAIL_APP_PASSWORD') && adminEmail());
export async function mailAdmin(subject, text, html) {
  if (!canMail()) return false;
  try {
    const { default: nm } = await import('nodemailer');
    await nm.createTransport({ service: 'gmail', auth: { user: env('GMAIL_USER'), pass: env('GMAIL_APP_PASSWORD').replace(/\s/g, '') } })
      .sendMail({ from: { name: 'כיפה קדושה', address: env('GMAIL_USER') }, to: adminEmail(), subject, text, html });
    return true;
  } catch (e) { console.error('mail', e.message); return false; }
}
