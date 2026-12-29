// כיפה קדושה - הסקריפט של האתר. הטקסטים והתמונות שנערכו בדף הניהול מגיעים מ-/api ומחליפים את ברירת המחדל שב-HTML.
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var CATS=["thin","concave","half","barbush"];
  var WA_TEXT="היי הילה 👋\nהגעתי אליך דרך האתר של כיפה קדושה, ראיתי את הכיפות ואני מעוניינת בכיפה סרוגה בעבודת יד אשמח להזמין/לשמוע עוד פרטים.";
  var IG="_hilahandmade_";

  /* ---- ברירות המחדל: מה שכתוב ב-HTML ---- */
  var fields=$$("[data-c]"),orig={};
  fields.forEach(function(e){orig[e.dataset.c]=e.innerHTML});
  var gal=$(".gal"),alts={},defG=CATS.map(function(){return []});
  $$(".tile",gal).forEach(function(t){alts[t.dataset.id]=$("img",t).alt;defG[CATS.indexOf(t.dataset.cat)].push(t.dataset.id)});

  function apply(C){
    fields.forEach(function(e){var k=e.dataset.c;
      if(k in C){e.textContent=C[k];e.hidden=!C[k]}else{e.innerHTML=orig[k];e.hidden=false}});
    $$(".faq details").forEach(function(d){d.hidden=!$("summary",d).textContent.trim()||!$("p",d).textContent.trim()});
    var digits=$('[data-c="phone"]').textContent.replace(/\D/g,"").replace(/^0/,"972");
    var url="https://wa.me/"+digits+"?text="+encodeURIComponent(C.wa_text||WA_TEXT);
    $$(".wl").forEach(function(a){a.href=url;a.target="_blank";a.rel="noopener"});
    $("#tel").href="tel:+"+digits;
    var ig=C.instagram||IG;
    $$('a[href^="https://instagram.com/"]').forEach(function(a){a.href="https://instagram.com/"+ig});
    $$("[data-ig]").forEach(function(e){e.textContent=ig});
    var on=$('.cat[aria-expanded="true"]');if(on)desc(on);
  }
  function desc(b){var sp=$("span",b),p=$("#catDesc");p.textContent=sp?sp.textContent:"";p.hidden=!p.textContent}

  /* ---- תמונות ---- */
  var src=function(id){return /^b\d$/.test(id)?"images/"+id+".jpg":"/api?action=photo&id="+encodeURIComponent(id)};
  var shown=JSON.stringify(defG);
  function photos(P){
    var g=P&&P.g||defG,sig=JSON.stringify(g),art=$(".art"),top=P&&P.top?src(P.top):"images/top.jpg";
    if(art.getAttribute("src")!==top)art.src=top;
    if(sig===shown)return;shown=sig;
    gal.textContent="";
    g.forEach(function(ids,i){ids.forEach(function(id){
      var t=document.createElement("div"),im=document.createElement("img");
      t.className="tile";t.dataset.cat=CATS[i];t.dataset.id=id;
      im.loading="lazy";im.decoding="async";im.alt=alts[id]||$("b",$$(".cat")[i]).textContent;im.src=src(id);
      t.appendChild(im);gal.appendChild(t)})});
    var on=$('.cat[aria-expanded="true"]');if(on)show(on.dataset.cat);
  }

  /* ---- גלריה ---- */
  var bp=$(".gal-prev"),bn=$(".gal-next"),panel=$("#galPanel"),cats=$$(".cat");
  function step(){var t=$(".tile:not(.hide)",gal),w=t?t.getBoundingClientRect().width+12:200;return Math.max(w,Math.floor((gal.clientWidth+12)/w)*w)}
  function upd(){var x=Math.abs(gal.scrollLeft),m=gal.scrollWidth-gal.clientWidth;bp.disabled=x<4;bn.disabled=x>m-4}
  bn.addEventListener("click",function(){gal.scrollBy({left:-step()})});
  bp.addEventListener("click",function(){gal.scrollBy({left:step()})});
  gal.addEventListener("scroll",upd,{passive:true});window.addEventListener("resize",upd);
  function show(c){
    var n=0;$$(".tile",gal).forEach(function(t){var on=t.dataset.cat===c;t.classList.toggle("hide",!on);if(on)t.style.animationDelay=(n++*90)+"ms"});
    gal.style.scrollBehavior="auto";gal.scrollLeft=0;gal.style.scrollBehavior="";setTimeout(upd,50);
  }
  cats.forEach(function(b){b.addEventListener("click",function(){
    var wasOpen=b.getAttribute("aria-expanded")==="true";
    cats.forEach(function(x){x.setAttribute("aria-expanded","false")});
    if(wasOpen){panel.classList.remove("open");return}
    b.setAttribute("aria-expanded","true");desc(b);show(b.dataset.cat);
    panel.classList.remove("open");void panel.offsetWidth;panel.classList.add("open");
  })});

  /* ---- טעינה: קודם מה שנשמר מהביקור הקודם (בלי קפיצה), ואז העדכני מהשרת ---- */
  function render(j){apply(j&&j.content||{});photos(j&&j.photos)}
  var saved=null;try{saved=JSON.parse(localStorage.getItem("hila_site"))}catch(e){}
  try{render(saved)}catch(e){render(null)}
  cats[0].click(); // הקטגוריה הראשונה פתוחה כבר בכניסה, כדי שיבינו שאפשר ללחוץ
  fetch("/api?action=content",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.content)return;render(j);
    try{localStorage.setItem("hila_site",JSON.stringify(j))}catch(e){}
  }).catch(function(){});

  /* ---- הופעה עדינה בגלילה ---- */
  var cnt=new Map(),list=$$("section .eyebrow,section h2,section .sub,#how .step,.cats,.faq details,.about p,.pills,footer>div");
  list.forEach(function(el){var n=cnt.get(el.parentNode)||0;cnt.set(el.parentNode,n+1);
    el.classList.add("rv");el.style.transitionDelay=Math.min(n,6)*120+"ms"});
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.12,rootMargin:"0px 0px -40px 0px"});
    list.forEach(function(el){io.observe(el)});
  }else list.forEach(function(el){el.classList.add("in")});
})();
