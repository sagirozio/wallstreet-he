/* ---------- the site's colour picker: replaces the browser's own dialog on every <input type="color">.
   A click on such an input opens this window instead: "my colours" (kept on this device), a fixed palette, a hex field and a free choice
   (saturation / brightness square + hue strip). The chosen colour is written into the input and the usual `input` and `change` events are
   dispatched, so the code behind each input stays as it was. An input with data-cpko="10..100" also gets an opacity slider: the value is
   written back to data-cpko before the events fire. ---------- */
let CPK=null;   /* {sel, idx, v: '#rrggbb', o: opacity or null, free: 0|1, h, s, b} */
const CPK_G=['#ffffff','#d5d8df','#a9aebb','#7d8494','#5a6070','#3c414d','#262a33','#15171c','#000000'], CPK_H=[0,28,48,120,165,195,222,262,320], CPK_R=[[70,82],[75,68],[80,55],[75,42],[70,30]];
function cpkHsl(h,s,l){ s/=100; l/=100; const a=s*Math.min(l,1-l), f=n=>{ const k=(n+h/30)%12, c=l-a*Math.max(-1,Math.min(k-3,9-k,1)); return Math.round(c*255).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); }
function cpkHsv(h,s,v){ const f=n=>{ const k=(n+h/60)%6, c=v-v*s*Math.max(0,Math.min(k,4-k,1)); return Math.round(c*255).toString(16).padStart(2,'0'); }; return '#'+f(5)+f(3)+f(1); }
function cpkToHsv(x){ const r=parseInt(x.slice(1,3),16)/255, g=parseInt(x.slice(3,5),16)/255, b=parseInt(x.slice(5,7),16)/255, mx=Math.max(r,g,b), d=mx-Math.min(r,g,b); let h=0;
  if(d){ h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h=(h*60+360)%360; } return [h,mx?d/mx:0,mx]; }
const CPK_P=CPK_G.concat(...CPK_R.map(([s,l])=>CPK_H.map(h=>cpkHsl(h,s,l))));
function cpkMine(){ try{ const a=JSON.parse(localStorage.getItem('cpkMine')||'null'); if(Array.isArray(a)) return a.filter(c=>/^#[0-9a-f]{6}$/.test(c)).slice(0,8); }catch(e){} return ['#2ea463','#ef4444','#f5b942','#5b8cff','#ffffff']; }
function cpkInp(){ return CPK?document.querySelectorAll(CPK.sel)[CPK.idx]||null:null; }
function cpkClose(){ const el=document.getElementById('cpk'); if(el) el.remove(); CPK=null; }
/* writes the colour into the input and tells the page, as the browser's own dialog would */
function cpkApply(){ const i=cpkInp(); if(!i) return; i.value=CPK.v; if(CPK.o!=null) i.dataset.cpko=CPK.o; i.dispatchEvent(new Event('input',{bubbles:true}));
  const j=cpkInp(); if(j){ j.value=CPK.v; if(CPK.o!=null) j.dataset.cpko=CPK.o; j.dispatchEvent(new Event('change',{bubbles:true})); } }
function cpkDraw(){ if(!CPK) return; let el=document.getElementById('cpk'); if(!el){ el=document.createElement('div'); el.id='cpk'; el.className='cpk'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','בחירת צבע'); document.body.appendChild(el); }
  const {v,o,free}=CPK, sw=(c,x)=>`<button type="button" class="cpks${c===v?' on':''}" data-cpkc="${c}" style="background:${c}" aria-label="${c}"${c===v?' aria-pressed="true"':''}${x?' data-cpkm':''}></button>`,
    hx=`<div class="cpkx"><span class="cpkv" style="background:${v}"></span><input type="text" data-cpkh value="${v.toUpperCase()}" maxlength="7" spellcheck="false" autocomplete="off" dir="ltr" aria-label="קוד הצבע">`;
  el.innerHTML=free?`<div class="cpksv" data-cpksv style="background:linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,${cpkHsv(CPK.h,1,1)})"><i style="left:${(CPK.s*100).toFixed(1)}%;top:${((1-CPK.b)*100).toFixed(1)}%"></i></div>
    <div class="cpkhu" data-cpkhu><i style="left:${(CPK.h/360*100).toFixed(1)}%"></i></div>${hx}</div>
    <div class="cpkf"><button type="button" data-cpkback>חזרה ללוח</button><button type="button" class="p" data-cpkadd>הוספה לצבעים שלי</button></div>`
   :`<div class="cpkl">הצבעים שלי</div><div class="cpkg">${cpkMine().map(c=>sw(c,1)).join('')}<button type="button" class="cpks add" data-cpkfree aria-label="הוספת צבע משלך">+</button></div>
    <div class="cpkl">לוח צבעים</div><div class="cpkg">${CPK_P.map(c=>sw(c)).join('')}</div>
    ${o==null?'':`<div class="cpkl">שקיפות</div><div class="cpko"><input type="range" data-cpkop min="10" max="100" step="5" value="${o}" aria-label="שקיפות" style="--c:${v}"><span class="num" dir="ltr">${o}%</span></div>`}
    ${hx}<button type="button" data-cpkfree>צבע אחר</button></div><div class="cpkn">לחיצה ימנית (או ארוכה) על צבע שלי מסירה אותו</div>`;
  cpkPlace(el); }
function cpkPlace(el){ const i=cpkInp(), w=el.offsetWidth, h=el.offsetHeight, vw=innerWidth, vh=innerHeight; if(vw<520||!i){ el.style.left=Math.max(8,(vw-w)/2)+'px'; el.style.top=Math.max(8,vh-h-12)+'px'; return; }
  const r=i.getBoundingClientRect(); let x=r.left+r.width/2-w/2, y=r.bottom+8; if(y+h>vh-8) y=r.top-h-8; if(y<8) y=Math.max(8,vh-h-8);
  el.style.left=Math.max(8,Math.min(vw-w-8,x))+'px'; el.style.top=y+'px'; }
function cpkSet(c){ CPK.v=c; const q=cpkToHsv(c); if(q[1]&&q[2]) CPK.h=q[0]; CPK.s=q[1]; CPK.b=q[2]; cpkApply(); cpkDraw(); }
document.addEventListener('click',e=>{ const t=e.target; if(!t||!t.closest) return;
  if(t.matches('input[type=color]')&&!t.disabled){ e.preventDefault(); e.stopPropagation();   /* the browser's own dialog does not open */
    const sel='input[type=color]'+[...t.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-cpko').map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''), v=/^#[0-9a-f]{6}$/i.test(t.value)?t.value.toLowerCase():'#000000', q=cpkToHsv(v);
    CPK={sel,idx:Math.max(0,[...document.querySelectorAll(sel)].indexOf(t)),v,o:t.dataset.cpko?Math.max(10,Math.min(100,+t.dataset.cpko||100)):null,free:0,h:q[0],s:q[1],b:q[2]}; cpkDraw(); return; }
  if(!CPK) return; const el=document.getElementById('cpk');
  if(!el||!el.contains(t)){ cpkClose(); return; }
  e.stopPropagation(); const b=t.closest('button'); if(!b) return;
  if(b.dataset.cpkc) cpkSet(b.dataset.cpkc);
  else if(b.dataset.cpkfree!=null){ CPK.free=1; cpkDraw(); }
  else if(b.dataset.cpkback!=null){ CPK.free=0; cpkDraw(); }
  else if(b.dataset.cpkadd!=null){ const m=cpkMine().filter(c=>c!==CPK.v); m.unshift(CPK.v); try{ localStorage.setItem('cpkMine',JSON.stringify(m.slice(0,8))); }catch(x){} CPK.free=0; cpkDraw(); } },true);
document.addEventListener('contextmenu',e=>{ const b=CPK&&e.target.closest&&e.target.closest('#cpk [data-cpkm]'); if(!b) return; e.preventDefault();
  try{ localStorage.setItem('cpkMine',JSON.stringify(cpkMine().filter(c=>c!==b.dataset.cpkc))); }catch(x){} cpkDraw(); });
document.addEventListener('input',e=>{ const t=e.target; if(!CPK||!t.dataset) return;
  if(t.dataset.cpkh!=null){ let c=t.value.trim().toLowerCase(); if(c&&c[0]!=='#') c='#'+c; if(/^#[0-9a-f]{6}$/.test(c)){ CPK.v=c; const q=cpkToHsv(c); if(q[1]&&q[2]) CPK.h=q[0]; CPK.s=q[1]; CPK.b=q[2]; cpkApply();
      const el=document.getElementById('cpk'), sv=el&&el.querySelector('.cpkv'); if(sv) sv.style.background=c; } }
  else if(t.dataset.cpkop!=null){ CPK.o=+t.value; t.nextElementSibling.textContent=CPK.o+'%'; cpkApply(); } });
/* the free choice: drag on the square (saturation, brightness) or on the strip (hue) */
document.addEventListener('pointerdown',e=>{ const a=CPK&&e.target.closest&&e.target.closest('[data-cpksv],[data-cpkhu]'); if(!a) return; e.preventDefault(); const sv=a.dataset.cpksv!=null;
  const mv=ev=>{ const r=(document.querySelector(sv?'#cpk [data-cpksv]':'#cpk [data-cpkhu]')||a).getBoundingClientRect(),   /* the window is redrawn on every move */
      x=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)), y=Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height));
      if(sv){ CPK.s=x; CPK.b=1-y; } else CPK.h=Math.min(359.9,x*360); CPK.v=cpkHsv(CPK.h,CPK.s,CPK.b); cpkApply(); cpkDraw(); },
    up=()=>{ removeEventListener('pointermove',mv); removeEventListener('pointerup',up); removeEventListener('pointercancel',up); };
  addEventListener('pointermove',mv); addEventListener('pointerup',up); addEventListener('pointercancel',up); mv(e); });
document.addEventListener('keydown',e=>{ if(CPK&&e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); cpkClose(); } },true);
addEventListener('hashchange',cpkClose); addEventListener('resize',()=>{ const el=document.getElementById('cpk'); if(el) cpkPlace(el); });
