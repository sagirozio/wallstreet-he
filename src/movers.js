/* ---------- window: the stocks that moved 4%+ on one session, grouped by industry (opened from the "4%+ היום" numbers of the breadth table).
   Names: MMON.mv[date] = {u:[[ticker,%],...], d:[...]} for the last 10 sessions (scripts/mmon.py, same rule as the counts: 4%+ on volume above
   the previous session's); for the live row the same live count the table shows (live quotes, no volume rule until the close). ---------- */
let MV4=null;   /* {d, side:'u'|'d', open:Set of industries} */
function mv4Live(d){ return !!(MMON&&LIVE&&LIVE.q&&LIVE.date===d&&d>MMON.refD); }
function mv4List(d,side){ if(mv4Live(d)){ const o=[]; for(const t in MMON.ref){ const q=LIVE.q[t]; if(!q||q[0]==null) continue; if(side==='u'?q[1]>=4:q[1]<=-4) o.push([t,+(+q[1]).toFixed(1)]); } return o.sort((a,b)=>side==='u'?b[1]-a[1]:a[1]-b[1]); }
  return (((MMON||{}).mv||{})[d]||{})[side]||null; }
function mv4Has(d){ return mv4Live(d)||!!((MMON||{}).mv||{})[d]; }
function mv4Close(){ const e=$('mv4'); if(e) e.remove(); MV4=null; }
function mv4Draw(){ if(!MV4) return; const {d,side,open}=MV4, L=mv4List(d,side)||[], ix=stockIndex(), cnt={}, G={}; (THEMES.rows||[]).forEach(r=>{ cnt[r.en]=r.cnt; });
  L.forEach(x=>{ const g=(ix[x[0]]||{}).ind||'אחר'; (G[g]=G[g]||[]).push(x); });
  const gs=Object.entries(G).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])), dd=d.split('-'), he={}; (THEMES.rows||[]).forEach(r=>{ he[r.en]=r.n; });
  let e=$('mv4'); if(!e){ e=document.createElement('div'); e.id='mv4'; e.className='mv4'; document.body.appendChild(e); }
  e.innerHTML=`<div class="mv4k" data-mv4x></div><div class="mv4w" role="dialog" aria-modal="true" aria-label="מניות שזזו 4% ומעלה לפי תעשייה">
    <div class="mv4h"><div class="mv4tt"><b>${side==='u'?'עלו':'ירדו'} 4% ומעלה</b><span>${+dd[2]}.${+dd[1]}.${dd[0]} · ${L.length} מניות ב-${gs.length} תעשיות${mv4Live(d)?' · חי':''}</span></div>
      <div class="rmseg" role="group" aria-label="כיוון"><button type="button" data-mv4s="u" class="${side==='u'?'on':''}" aria-pressed="${side==='u'}">עלו</button><button type="button" data-mv4s="d" class="${side==='d'?'on':''}" aria-pressed="${side==='d'}">ירדו</button></div>
      <button type="button" class="mv4x" data-mv4x aria-label="סגירה">✕</button></div>
    <div class="mv4l">${gs.length?gs.map(([g,l])=>{ const o=open.has(g);
      return `<button type="button" class="mv4g${o?' on':''}" data-mv4g="${esc(g)}" aria-expanded="${o}"><span class="car">${o?'▾':'▸'}</span><span class="nm"><bdi>${esc(g)}</bdi>${he[g]?`<small>${esc(he[g])}</small>`:''}</span><span class="ct"><b class="num">${l.length}</b>${cnt[g]?`<small>מתוך ${cnt[g]}</small>`:''}</span></button>`
        +(o?`<div class="mv4t">${l.map(([t,p])=>`<a href="#stock/${encodeURIComponent(t)}" data-mv4t="${esc(t)}" data-mv4i="${esc(g)}"><b>${esc(t)}</b><span class="cn">${esc((ix[t]||{}).co||'')}</span><span class="num ${p>=0?'up':'down'}">${p>0?'+':''}${p.toFixed(1)}%</span></a>`).join('')}</div>`:''); }).join(''):'<p class="mv4e">אין מניות כאלה ביום הזה.</p>'}</div>
    <p class="legend">${mv4Live(d)?'ספירה חיה לפי הציטוטים האחרונים, בלי תנאי הווליום (כמו המספר בטבלה).':'שינוי של 4% ומעלה מהסגירה הקודמת, בווליום גבוה מזה של היום הקודם.'} מתוך מניות האתר. לחיצה על תעשייה פותחת את המניות, לחיצה על מניה פותחת את הגרף. מידע בלבד, לא ייעוץ השקעות.</p></div>`; }
document.addEventListener('click',e=>{ const t=e.target; if(!t.closest) return; let b=t.closest('[data-mv4o]');
  if(b){ e.preventDefault(); e.stopPropagation(); MV4={d:b.dataset.mv4d,side:b.dataset.mv4o,open:new Set()}; mv4Draw(); return; }
  if(!MV4) return;
  if(t.closest('[data-mv4x]')){ mv4Close(); return; }
  if((b=t.closest('[data-mv4s]'))){ MV4.side=b.dataset.mv4s; MV4.open=new Set(); mv4Draw(); return; }
  if((b=t.closest('[data-mv4g]'))){ const g=b.dataset.mv4g; MV4.open.has(g)?MV4.open.delete(g):MV4.open.add(g); mv4Draw(); return; }
  if((b=t.closest('[data-mv4t]'))){ e.preventDefault(); const g=b.dataset.mv4i; qvOpen(b.dataset.mv4t,[...document.querySelectorAll('#mv4 [data-mv4t]')].filter(a=>a.dataset.mv4i===g).map(a=>a.dataset.mv4t)); } },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&MV4&&!($('qv')&&$('qv').classList.contains('on'))) mv4Close(); },true);   /* capture: asked before the chart window closes itself, so one Esc closes one layer */
addEventListener('hashchange',()=>{ if(MV4) mv4Close(); });
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-mv4o]')){ e.preventDefault(); e.target.click(); } });
