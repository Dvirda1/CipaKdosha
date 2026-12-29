// בודק שכל שדה בדף הניהול באמת מחובר לאתר, ושברירת המחדל זהה למה שכתוב ב-index.html / app.js.  node scripts/check-fields.mjs
import { readFileSync } from 'node:fs';
import { FIELDS, DEF_G } from '../api/_core.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), html = read('index.html'), js = read('app.js');
const page = new Map([...html.matchAll(/<(\w+)[^>]*data-c="(\w+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(m => [m[2], m[3].replace(/<br>/g, '\n')]));
const str = n => JSON.parse(js.match(new RegExp('var ' + n + '|' + n + '='), '') && js.match(new RegExp(n + '=("(?:[^"\\\\]|\\\\.)*")'))[1]);
page.set('wa_text', str('WA_TEXT')); page.set('instagram', str('IG'));
const bad = [];
FIELDS.forEach(f => { if (!page.has(f.key)) bad.push('לא באתר: ' + f.key); else if (page.get(f.key) !== f.def) bad.push('שונה: ' + f.key + '\n  אתר: ' + page.get(f.key) + '\n  ניהול: ' + f.def); page.delete(f.key); });
page.forEach((v, k) => bad.push('לא בניהול: ' + k));
const g = ['thin', 'concave', 'half', 'barbush'].map(c => [...html.matchAll(new RegExp('data-cat="' + c + '" data-id="(b\\d)"', 'g'))].map(m => m[1]));
if (JSON.stringify(g) !== JSON.stringify(DEF_G)) bad.push('סדר התמונות שונה: ' + JSON.stringify(g));
console.log(bad.length ? bad.join('\n') : 'OK: ' + FIELDS.length + ' שדות תואמים');
process.exit(bad.length ? 1 : 0);
