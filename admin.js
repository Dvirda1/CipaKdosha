// דף הניהול של כיפה קדושה
const $=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(){try{return localStorage.getItem('hila_admin')}catch(e){return null}},set(v){try{v?localStorage.setItem('hila_admin',v):localStorage.removeItem('hila_admin')}catch(e){}}};
const NET='אין חיבור. נסו שוב.';
let S=ls.get(),D=null,V={},tab='home',busy=false;

async function call(b){const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return r.json()}
async function adm(op,x){const j=await call({action:'admin',s:S,op,...x});if(j.reason==='auth'){S=null;ls.set(null);closeSheet();loginView('הכניסה פגה. צריך להיכנס שוב.');throw new Error('auth')}return j}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)}
const netErr=e=>{if(e.message!=='auth')toast(NET)};
let onClose=null;
function sheet(h,cb){$('sheetIn').innerHTML=h;$('sheet').classList.add('on');onClose=cb||null;const f=$('sheetIn').querySelector('button,input');if(f)f.focus({preventScroll:true})}
function closeSheet(){if(!$('sheet').classList.contains('on'))return;$('sheet').classList.remove('on');const c=onClose;onClose=null;if(c)c()}
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet'&&!busy)closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)closeSheet()});

/* ---------- כניסה ---------- */
function loginView(msg){
  D=null;$('top').hidden=true;
  app.innerHTML=`<div class="card login"><img src="images/top.jpg" alt="כיפה קדושה"><h1>דף הניהול</h1><p class="muted">${esc(msg||'כניסה עם המייל והסיסמה.')}</p>
  <form id="lf"><label class="field"><span>מייל</span><input id="le" name="username" type="email" autocomplete="username" dir="ltr" required></label>
  <label class="field"><span>סיסמה</span><input id="lp" name="password" type="password" autocomplete="current-password" dir="ltr" required></label>
  <button class="btn wide" id="lb">כניסה</button></form>
  <p class="muted" id="lerr" role="alert" style="margin:12px 0;min-height:1.5em"></p>
  <button class="lnk" id="forgot" type="button">שכחתי סיסמה</button></div>`;
  const err=t=>{$('lerr').textContent=t};
  $('lf').onsubmit=async e=>{e.preventDefault();$('lb').disabled=true;err('בודק…');
    try{const j=await call({action:'pwlogin',email:$('le').value,pw:$('lp').value});
      if(j.ok){S=j.s;ls.set(S);return start()}
      err({locked:'יותר מדי ניסיונות. הכניסה נעולה ל-15 דקות.',setup:'דף הניהול עוד לא הופעל: חסרה הגדרת הסיסמה.'}[j.reason]||'המייל או הסיסמה לא נכונים.')
    }catch(x){err(NET)}
    if($('lb'))$('lb').disabled=false};
  $('forgot').onclick=async()=>{$('forgot').disabled=true;
    try{const j=await call({action:'login'});err(j.ok?'נשלח קישור כניסה למייל של המנהל. הוא תקף ל-15 דקות.':'שחזור סיסמה במייל עוד לא הופעל.')}catch(x){err(NET)}
    $('forgot').disabled=false};
}
function pwSheet(){
  sheet(`<h3>${D.hasPw?'החלפת סיסמה':'בחירת סיסמה חדשה'}</h3><p class="muted">לפחות 8 תווים. אחרי השמירה כל המכשירים האחרים ינותקו.</p>
  <form id="pf" style="margin-top:14px"><input name="username" autocomplete="username" value="${esc(D.admin)}" hidden>
  <label class="field"><span>סיסמה חדשה</span><input id="p1" type="password" autocomplete="new-password" dir="ltr" minlength="8" required></label>
  <label class="field"><span>שוב, לאימות</span><input id="p2" type="password" autocomplete="new-password" dir="ltr" minlength="8" required></label>
  <p class="muted" id="perr" role="alert" style="min-height:1.5em"></p><div class="acts"><button class="btn" id="pok">שמירה</button><button class="btn ghost" type="button" id="no">ביטול</button></div></form>`);
  $('no').onclick=closeSheet;
  $('pf').onsubmit=async e=>{e.preventDefault();if($('p1').value!==$('p2').value)return $('perr').textContent='שתי הסיסמאות לא זהות';
    $('pok').disabled=true;
    try{const j=await adm('setpw',{pw:$('p1').value});if(j.ok){D.hasPw=true;closeSheet();toast('הסיסמה נשמרה');if(tab==='home')render();return}$('perr').textContent='לא הצלחנו לשמור.'}catch(x){netErr(x)}
    if($('pok'))$('pok').disabled=false};
}
$('pwbtn').onclick=()=>D&&pwSheet();
$('logout').onclick=async()=>{if(!leave())return;try{await adm('logout')}catch(e){}S=null;ls.set(null);loginView('יצאת מדף הניהול.')};
async function start(){
  app.innerHTML='<p class="muted" style="text-align:center;padding:40px">טוען…</p>';
  try{const j=await adm('load');if(!j.ok)throw new Error('bad');D=j;V={};$('top').hidden=false;history.replaceState({tab:'home'},'');tab='home';render()}
  catch(e){if(e.message!=='auth'){app.innerHTML='<div class="card" style="text-align:center"><p>לא הצלחנו לטעון.</p><button class="btn" id="again">לנסות שוב</button></div>';$('again').onclick=start}}
}

/* ---------- ניווט ---------- */
const dirty=()=>Object.keys(V).length>0;
const leave=()=>!dirty()||(confirm('יש שינויים שלא נשמרו. לצאת בלי לשמור?')&&(V={},true));
addEventListener('beforeunload',e=>{if(dirty())e.preventDefault()});
function go(t){if(!leave())return;if(t!==tab)history[tab==='home'?'pushState':'replaceState']({tab:t},'');tab=t;render();scrollTo(0,0)}
addEventListener('popstate',e=>{if(!D)return;if(!leave()){history.pushState({tab},'');return}closeSheet();tab=e.state&&e.state.tab||'home';render()});
const head=t=>`<div class="head"><h2>${t}</h2><button class="btn ghost sm" id="back" type="button">→ לדף הבית</button></div>`;
function render(){({home,texts,faq,contact,pics})[tab]();if($('back'))$('back').onclick=()=>go('home')}
const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
function home(){
  const n=D.photos.g.flat().length,q=D.fields.filter(f=>/^faq\d+_q$/.test(f.key)&&f.value).length;
  const tile=(g,d,t,x)=>`<button class="tile" type="button" data-go="${g}">${ic(d)}<b>${t}</b><small>${x}</small></button>`;
  app.innerHTML=`<div class="hello"><h1>שלום 👋</h1><p class="muted">כאן מעדכנים את האתר של כיפה קדושה. כל שינוי עולה לאתר תוך כדקה.</p></div>
  ${D.hasPw?'':'<div class="note">נכנסת עם סיסמת ההתחלה. כדאי לבחור סיסמה משלך. <button class="lnk" id="setpw" type="button">בחירת סיסמה</button></div>'}
  <div class="tiles">${tile('texts','<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>','טקסטים באתר','כותרות, שלבים, סוגי כיפות, קצת עליי')}
  ${tile('pics','<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>','תמונות',n+' כיפות בגלריה')}
  ${tile('faq','<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.3c-.8.4-1.1.9-1.1 1.7M12 16.6h.01"/>','שאלות נפוצות',q+' שאלות באתר')}
  ${tile('contact','<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.2A8.5 8.5 0 1 0 12 3.5z"/>','יצירת קשר','טלפון, אינסטגרם והודעת הוואטסאפ')}
  <a class="tile" href="/" target="_blank" rel="noopener">${ic('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5.5 5 11.5 0 17M12 3.5c-5 5.5-5 11.5 0 17"/>')}<b>צפייה באתר</b><small>איך זה נראה ללקוחות</small></a></div>`;
  app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  if($('setpw'))$('setpw').onclick=pwSheet;
}

/* ---------- טקסטים ---------- */
const fld=k=>D.fields.find(f=>f.key===k),val=k=>k in V?V[k]:fld(k).value;
function setV(k,v){if(v===fld(k).value)delete V[k];else V[k]=v;const s=$('save');if(s){s.disabled=!dirty();s.textContent=dirty()?'שמירה':'אין שינויים לשמור'}}
function input(f){const v=val(f.key),long=f.def.length>45||v.length>45||/_a$|_p\d$/.test(f.key),ltr=/phone|instagram/.test(f.key)?' dir="ltr" style="text-align:right"':'';
  return `<label class="field"><span>${esc(f.label)}${f.def?`<button class="lnk" type="button" data-reset="${f.key}"${v===f.def?' hidden':''}>חזרה למקור</button>`:''}</span>`
  +(long?`<textarea data-f="${f.key}" rows="${Math.min(8,Math.max(2,Math.ceil(v.length/42)+(v.match(/\n/g)||[]).length))}">${esc(v)}</textarea>`:`<input data-f="${f.key}" value="${esc(v)}"${ltr}>`)+'</label>'}
const saveBtn='<button class="btn wide save" id="save" type="button" disabled>אין שינויים לשמור</button>';
function bind(){
  app.querySelectorAll('[data-f]').forEach(e=>e.oninput=()=>{const k=e.dataset.f;setV(k,e.value);const r=app.querySelector(`[data-reset="${k}"]`);if(r)r.hidden=e.value===fld(k).def});
  app.querySelectorAll('[data-reset]').forEach(b=>b.onclick=ev=>{ev.preventDefault();const e=app.querySelector(`[data-f="${b.dataset.reset}"]`);e.value=fld(b.dataset.reset).def;e.oninput()});
  setV(D.fields[0].key,val(D.fields[0].key));
  $('save').onclick=save;
}
async function save(){
  $('save').disabled=true;$('save').textContent='שומר…';const sent={...V};
  try{const j=await adm('save',{values:sent});
    if(j.ok){const n=await adm('load');if(n.ok)D=n;V={};const y=scrollY,open=[...app.querySelectorAll('details[open]')].map(d=>d.dataset.g);render();app.querySelectorAll('details').forEach(d=>{d.open=open.includes(d.dataset.g)});scrollTo(0,y);toast('נשמר. האתר יתעדכן תוך כדקה');return}
    toast(j.error||'לא הצלחנו לשמור')}catch(e){netErr(e)}
  if($('save')){$('save').disabled=false;$('save').textContent='שמירה'}
}
function texts(){
  const G={};D.fields.filter(f=>f.group!=='faq'&&f.group!=='contact').forEach(f=>(G[f.group]=G[f.group]||[]).push(f));
  app.innerHTML=head('טקסטים באתר')+'<p class="muted" style="margin-bottom:12px">לוחצים על חלק כדי לפתוח אותו. שדה ריק לא יופיע באתר.</p>'
  +Object.keys(G).map((g,i)=>`<details class="grp" data-g="${esc(g)}"${i?'':' open'}><summary>${esc(g)}</summary><div class="in">${G[g].map(input).join('')}</div></details>`).join('')+saveBtn;
  bind();
}
function contact(){app.innerHTML=head('יצירת קשר')+'<div class="card">'+D.fields.filter(f=>f.group==='contact').map(input).join('')+'</div>'+saveBtn;bind()}
function faq(){
  const N=10,q=i=>`faq${i}_q`,a=i=>`faq${i}_a`,all=[...Array(N)].map((_,i)=>i+1),has=i=>val(q(i))||val(a(i)),used=all.filter(i=>has(i)||i===faq.add),free=all.find(i=>!used.includes(i));
  app.innerHTML=head('שאלות נפוצות')+'<div class="card">'+['faq_title','faq_sub'].map(k=>input(fld(k))).join('')+'</div>'
  +used.map((i,x)=>`<div class="card"><div class="qh"><b>שאלה ${x+1}</b><button class="btn ghost sm" type="button" data-up="${x}" aria-label="להזיז למעלה"${x?'':' disabled'}>↑</button><button class="btn ghost sm" type="button" data-up="${x+1}" aria-label="להזיז למטה"${x<used.length-1?'':' disabled'}>↓</button><button class="btn ghost sm" type="button" data-del="${i}">מחיקה</button></div>`
    +`<label class="field"><span>שאלה</span><input data-f="${q(i)}" value="${esc(val(q(i)))}"></label><label class="field"><span>תשובה</span><textarea data-f="${a(i)}" rows="${Math.max(3,Math.ceil(val(a(i)).length/42)+(val(a(i)).match(/\n/g)||[]).length)}">${esc(val(a(i)))}</textarea></label></div>`).join('')
  +(free?'<button class="btn ghost wide" id="add" type="button">+ הוספת שאלה</button>':'<p class="muted">אפשר עד 10 שאלות.</p>')+saveBtn;
  bind();
  app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const i=+b.dataset.del;setV(q(i),'');setV(a(i),'');if(faq.add===i)faq.add=0;faq();toast('השאלה תרד מהאתר אחרי לחיצה על שמירה')});
  app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const x=+b.dataset.up,A=used[x-1],B=used[x];[q,a].forEach(k=>{const t=val(k(A));setV(k(A),val(k(B)));setV(k(B),t)});faq();$('back').onclick=()=>go('home')});
  if($('add'))$('add').onclick=()=>{faq.add=free;faq();app.querySelector(`[data-f="${q(free)}"]`).focus()};
  $('back').onclick=()=>go('home');
}

/* ---------- תמונות ---------- */
const purl=id=>/^b\d$/.test(id)?`images/${id}.jpg`:'/api?action=photo&id='+id;
const PERR={full:'יש כבר 24 תמונות בקטגוריה הזאת.',limit:'הועלו היום הרבה תמונות. אפשר להמשיך מחר.',file:'הקובץ לא נפתח כתמונה.',changed:'הרשימה השתנתה ממכשיר אחר. רעננתי אותה.'};
const cname=i=>fld(`cat${i+1}_name`).value;
const up=(k,t,multi)=>`<label class="btn sm up">${t}<input type="file" accept="image/*" data-up="${k}"${multi?' multiple':''} aria-label="${t}"></label>`;
function pics(){
  const P=D.photos;
  app.innerHTML=head('תמונות')+'<p class="muted" style="margin-bottom:12px">לוחצים על תמונה כדי להזיז אותה, להעביר לקטגוריה אחרת או למחוק.</p>'
  +P.g.map((g,i)=>`<div class="card pics"><h3><span>${esc(cname(i))} (${g.length})</span>${up(i,'+ הוספה',true)}</h3>`
    +(g.length?'<div class="pgrid">'+g.map((id,x)=>`<button type="button" data-pic="${i}:${id}" aria-label="${esc(cname(i))}, תמונה ${x+1}"><img loading="lazy" alt="" src="${purl(id)}">${x?'':'<i>ראשונה</i>'}</button>`).join('')+'</div>':'<p class="muted">אין תמונות בקטגוריה הזאת.</p>')+'</div>').join('')
  +`<div class="card pics"><h3><span>הלוגו שלמעלה</span>${up('top','החלפה')}</h3><img class="big" style="margin:0" alt="הלוגו הנוכחי" src="${P.top?purl(P.top):'images/top.jpg'}">${P.top?'<button class="btn ghost sm" id="treset" type="button" style="margin-top:10px">חזרה ללוגו המקורי</button>':'<p class="muted" style="margin-top:8px">כדאי תמונה עם רקע ירוק זהה או רקע שקוף, כדי שתשתלב.</p>'}</div>`
  +'<button class="btn ghost wide" id="prest" type="button">החזרת תמונות מקוריות שנמחקו</button>';
  app.querySelectorAll('[data-up]').forEach(e=>e.onchange=()=>{const f=[...e.files];e.value='';if(f.length&&!busy)e.dataset.up==='top'?topNew(f[0]):addPics(+e.dataset.up,f)});
  app.querySelectorAll('[data-pic]').forEach(b=>b.onclick=()=>{const [i,id]=b.dataset.pic.split(':');picSheet(+i,id)});
  $('prest').onclick=()=>psave('photorestore',{},'התמונות המקוריות חזרו');
  if($('treset'))$('treset').onclick=()=>psave('phototop',{reset:true},'הלוגו המקורי חזר');
  $('back').onclick=()=>go('home');
}
async function psave(op,x,ok){
  if(busy)return false;busy=true;app.classList.add('busy');$('sheetIn').classList.add('busy');
  try{const j=await adm(op,x);if(j.photos)D.photos=j.photos;toast(j.ok?ok:PERR[j.reason]||'לא הצלחנו. נסו שוב.');return j.ok}
  catch(e){netErr(e);return false}
  finally{busy=false;app.classList.remove('busy');$('sheetIn').classList.remove('busy');if(D&&tab==='pics'){const y=scrollY;pics();scrollTo(0,y)}}
}
function picSheet(i,id){
  const g=D.photos.g[i],x=g.indexOf(id);if(x<0)return;
  sheet(`<h3>${esc(cname(i))} · ${x+1} מתוך ${g.length}</h3><img class="big" alt="" src="${purl(id)}"><div class="acts">
  <button class="btn ghost" id="pb" type="button"${x?'':' disabled'}>→ אחת קדימה</button><button class="btn ghost" id="pn" type="button"${x<g.length-1?'':' disabled'}>אחת אחורה ←</button>
  <label class="field w" style="margin:4px 0"><span>קטגוריה</span><select id="pc">${D.photos.g.map((_,k)=>`<option value="${k}"${k===i?' selected':''}>${esc(cname(k))}</option>`).join('')}</select></label>
  <button class="btn bad" id="pd" type="button">מחיקה</button><button class="btn ghost" id="no" type="button">סגירה</button></div>`);
  $('no').onclick=closeSheet;
  const mv=async to=>{const l=g.filter(k=>k!==id);l.splice(to,0,id);await psave('photosort',{cat:i,ids:l},'הסדר נשמר')?picSheet(i,id):closeSheet()};
  $('pb').onclick=()=>mv(x-1);$('pn').onclick=()=>mv(x+1);
  $('pc').onchange=async()=>{const to=+$('pc').value;await psave('photomove',{cat:i,id,to},'התמונה עברה ל'+cname(to))?picSheet(to,id):closeSheet()};
  $('pd').onclick=()=>{sheet(`<h3>למחוק את התמונה?</h3><img class="big" alt="" src="${purl(id)}"><p class="muted" style="margin-bottom:12px">${id[0]==='u'?'היא תימחק לגמרי, ואי אפשר לשחזר אותה מכאן.':'זו תמונה מקורית. אפשר להחזיר אותה בכפתור שבתחתית העמוד.'}</p><div class="acts"><button class="btn ghost" id="no" type="button">ביטול</button><button class="btn bad" id="ok" type="button">כן, למחוק</button></div>`);
    $('no').onclick=closeSheet;$('ok').onclick=async()=>{await psave('photodel',{cat:i,id},'התמונה נמחקה');closeSheet()}};
}
/* הציור מחדש בדפדפן מקטין את הקובץ וגם מוחק ממנו מיקום ופרטי מכשיר */
const readImg=f=>new Promise((r,x)=>{const rd=new FileReader();rd.onerror=x;rd.onload=()=>{const i=new Image();i.onload=()=>r(i);i.onerror=x;i.src=rd.result};rd.readAsDataURL(f)});
const jpg=(w,h,bg,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle=bg;x.fillRect(0,0,w,h);draw(x);const u=c.toDataURL('image/jpeg',.88);return u.slice(u.indexOf(',')+1)};
async function addPics(cat,files){
  let done=0;
  for(let n=0;n<files.length;n++){
    let im;try{im=await readImg(files[n])}catch(e){toast(PERR.file);continue}
    const data=await crop(im,files.length>1?`תמונה ${n+1} מתוך ${files.length}`:'');
    if(!data)continue;
    if(await psave('photoadd',{cat,data},'התמונה עלתה'))done++;else break;
  }
  if(done>1)toast(done+' תמונות עלו');
}
/* חיתוך: גוררים ומגדילים עד שהכיפה ממלאת את המסגרת */
function crop(im,note){return new Promise(res=>{
  let out=null;
  sheet(`<h3>מיקום הכיפה במסגרת</h3><p class="muted">${note?note+'. ':''}גוררים את התמונה ומגדילים, עד שרואים בעיקר את הכיפה.</p><div class="crop" id="cr"></div><label class="field" style="margin:0"><span>הגדלה</span><input type="range" id="cz" min="0" max="100" value="0"></label><div class="acts"><button class="btn" id="ok" type="button">העלאה לאתר</button><button class="btn ghost" id="no" type="button">דילוג</button></div>`,()=>res(out));
  const box=$('cr'),W=box.clientWidth,H=box.clientHeight,w=im.naturalWidth,h=im.naturalHeight,cover=Math.max(W/w,H/h),fit=Math.min(W/w,H/h);
  let z=cover,x=(W-w*z)/2,y=(H-h*z)/2;im.alt='';box.appendChild(im);
  const lim=(p,s,B)=>s<=B?(B-s)/2:Math.min(0,Math.max(B-s,p)),at=()=>{x=lim(x,w*z,W);y=lim(y,h*z,H);im.style.transform=`translate(${x}px,${y}px) scale(${z})`};
  const zoom=(nz,cx=W/2,cy=H/2)=>{nz=Math.min(cover*5,Math.max(fit,nz));x=cx-(cx-x)*nz/z;y=cy-(cy-y)*nz/z;z=nz;at()};
  const toS=()=>{$('cz').value=100*Math.log(z/fit)/Math.log(cover*5/fit)};at();toS();
  $('cz').oninput=()=>zoom(fit*Math.pow(cover*5/fit,$('cz').value/100));
  const pt=new Map();let gap=0;
  box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0};
  box.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;pt.set(e.pointerId,[e.clientX,e.clientY]);
    if(pt.size===1){x+=e.clientX-o[0];y+=e.clientY-o[1];at();return}
    const [a,b]=[...pt.values()],r=box.getBoundingClientRect(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(z*d/gap,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);gap=d;toS()};
  box.onpointerup=box.onpointercancel=e=>{pt.delete(e.pointerId);gap=0};
  box.onwheel=e=>{e.preventDefault();const r=box.getBoundingClientRect();zoom(z*Math.exp(-e.deltaY/400),e.clientX-r.left,e.clientY-r.top);toS()};
  $('no').onclick=closeSheet;
  $('ok').onclick=()=>{const k=1200/W;out=jpg(1200,900,'#e6dcc0',c=>c.drawImage(im,x*k,y*k,w*z*k,h*z*k));closeSheet()};
})}
async function topNew(f){
  let im;try{im=await readImg(f)}catch(e){return toast(PERR.file)}
  const k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k),data=jpg(w,h,'#35492d',c=>c.drawImage(im,0,0,w,h));
  sheet(`<h3>להחליף את הלוגו?</h3><p class="muted">כך הוא ייראה על הרקע הירוק:</p><img class="big" style="background:var(--green)" alt="" src="data:image/jpeg;base64,${data}"><div class="acts"><button class="btn" id="ok" type="button">החלפה באתר</button><button class="btn ghost" id="no" type="button">ביטול</button></div>`);
  $('no').onclick=closeSheet;$('ok').onclick=async()=>{await psave('phototop',{data},'הלוגו הוחלף');closeSheet()};
}

(async()=>{
  const m=location.hash.match(/^#t=([0-9a-f]{64})$/);
  if(m){history.replaceState(null,'',location.pathname);
    try{const j=await call({action:'session',t:m[1]});if(!j.ok)return loginView('הקישור כבר נוצל או שפג תוקפו.');S=j.s;ls.set(S)}catch(e){return loginView(NET)}
    await start();if(D)pwSheet();return}
  S?start():loginView();
})();
