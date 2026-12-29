/* ---------- window: the stocks behind one number of the breadth table, grouped by industry (first built for the "4%+ היום" column, then for every column that counts stocks).
   Names: MMON.mv[date] = {u:[[ticker,%],...], d:[...]} for the last 10 sessions (scripts/mmon.py, same rule as the counts: 4%+ on volume above
   the previous session's); for the live row the same live count the table shows (live quotes, no volume rule until the close). ---------- */
let MV4=null;   /* {col, d, side:'u'|'d', open:Set of industries} */
/* every column of the breadth table that counts stocks: [title up, title down, the rule, the universe] */
const MV4_T={'4':['עלו 4% ומעלה','ירדו 4% ומעלה','שינוי של 4% ומעלה מהסגירה הקודמת, בווליום גבוה מזה של היום הקודם.',0],
  q:['25%+ מעל השפל של הרבעון','25%+ מתחת לשיא של הרבעון','המרחק מהסגירה הנמוכה / הגבוהה ביותר של 65 ימי המסחר האחרונים.',0],
  m:['25%+ מעל השפל של החודש','25%+ מתחת לשיא של החודש','המרחק מהסגירה הנמוכה / הגבוהה ביותר של 20 ימי המסחר האחרונים.',0],
  m50:['50%+ מעל השפל של החודש','50%+ מתחת לשיא של החודש','המרחק מהסגירה הנמוכה / הגבוהה ביותר של 20 ימי המסחר האחרונים.',0],
  ud:['עלו היום','ירדו היום','השינוי היומי של כל מניה.',1],a50:['מעל ממוצע 50','מתחת לממוצע 50','המרחק של המחיר מממוצע 50 יום.',1],a200:['מעל ממוצע 200','מתחת לממוצע 200','המרחק של המחיר מממוצע 200 יום.',1],
  hl:['שיא 52 שבועות','שפל 52 שבועות','מניות שנגעו ביום הזה בשיא / בשפל של 52 שבועות.',1],'10':['עלו 10%+ בחודש','ירדו 10%+ בחודש','שינוי של 10% ומעלה ב-21 ימי מסחר.',1]};
const MV4_K={'4':['u','d'],q:['uq','dq'],m:['um','dm'],m50:['um50','dm50']};
function mv4Live(d){ return !!(MMON&&LIVE&&LIVE.q&&LIVE.date===d&&d>MMON.refD); }
function mv4List(col,d,side){ const up=side==='u', srt=o=>o.sort((a,b)=>up?b[1]-a[1]:a[1]-b[1]);
  if(MV4_K[col]){ if(mv4Live(d)){ const o=[], w=col==='q'?0:2, th=col==='m50'?.5:.25;   /* the live row: the same count the table makes from the live quotes */
      for(const t in MMON.ref){ const q=LIVE.q[t], f=MMON.ref[t]; if(!q||q[0]==null) continue; const p=q[0];
        if(col==='4'){ if(up?q[1]>=4:q[1]<=-4) o.push([t,+(+q[1]).toFixed(1)]); }
        else { const v=up?p/Math.min(f[w],p)-1:p/Math.max(f[w+1],p)-1; if(up?v>=th:v<=-th) o.push([t,+(v*100).toFixed(1)]); } }
      return srt(o); }
    return (((MMON||{}).mv||{})[d]||{})[MV4_K[col][up?0:1]]||null; }
  /* the S&P 500 columns: the names the nightly update saved with the row (breadth.json); up / down and the averages only for the newest day */
  const L=(typeof brL!=='undefined'&&brL||{})[d], K={hl:['hi','lo'],'10':['u','n'],ud:['ad','de'],a50:['a50','b50'],a200:['a200','b200']}[col]; return L&&L[K[0]]?(L[K[up?0:1]]||[]):null; }
function mv4Has(col,d){ return mv4List(col,d,'u')!=null; }
function mv4Close(){ const e=$('mv4'); if(e) e.remove(); MV4=null; }
function mv4Draw(){ if(!MV4) return; const {col,d,side,open}=MV4, T=MV4_T[col], lv=!!MV4_K[col]&&mv4Live(d), L=mv4List(col,d,side)||[], ix=stockIndex(), cnt={}, G={}; (THEMES.rows||[]).forEach(r=>{ cnt[r.en]=r.cnt; });
  L.forEach(x=>{ const g=(ix[x[0]]||{}).ind||'אחר'; (G[g]=G[g]||[]).push(x); });
  const gs=Object.entries(G).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])), dd=d.split('-'), day=dd.length===3?`${+dd[2]}.${+dd[1]}.${dd[0]}`:d, he={}; (THEMES.rows||[]).forEach(r=>{ he[r.en]=r.n; });
  let e=$('mv4'); if(!e){ e=document.createElement('div'); e.id='mv4'; e.className='mv4'; document.body.appendChild(e); }
  e.innerHTML=`<div class="mv4k" data-mv4x></div><div class="mv4w" role="dialog" aria-modal="true" aria-label="${T[side==='u'?0:1]}, לפי תעשייה">
    <div class="mv4h"><div class="mv4tt"><b>${T[side==='u'?0:1]}</b><span>${day} · ${L.length} מניות ב-${gs.length} תעשיות${lv?' · חי':''} · ${T[3]?'מניות S&P 500':'כל מניות האתר'}</span></div>
      <div class="rmseg" role="group" aria-label="כיוון"><button type="button" data-mv4s="u" class="${side==='u'?'on':''}" aria-pressed="${side==='u'}">${col==='hl'?'שיא':col==='a50'||col==='a200'||col==='q'||col==='m'||col==='m50'?'מעל':'עלו'}</button><button type="button" data-mv4s="d" class="${side==='d'?'on':''}" aria-pressed="${side==='d'}">${col==='hl'?'שפל':col==='a50'||col==='a200'||col==='q'||col==='m'||col==='m50'?'מתחת':'ירדו'}</button></div>
      <button type="button" class="mv4x" data-mv4x aria-label="סגירה">✕</button></div>
    <div class="mv4l">${gs.length?gs.map(([g,l])=>{ const o=open.has(g);
      return `<button type="button" class="mv4g${o?' on':''}" data-mv4g="${esc(g)}" aria-expanded="${o}"><span class="car">${o?'▾':'▸'}</span><span class="nm"><bdi>${esc(g)}</bdi>${he[g]?`<small>${esc(he[g])}</small>`:''}</span><span class="ct"><b class="num">${l.length}</b>${cnt[g]?`<small>מתוך ${cnt[g]}</small>`:''}</span></button>`
        +(o?`<div class="mv4t">${l.map(([t,p])=>`<a href="#stock/${encodeURIComponent(t)}" data-mv4t="${esc(t)}" data-mv4i="${esc(g)}"><b>${esc(t)}</b><span class="cn">${esc((ix[t]||{}).co||'')}</span><span class="num ${p>=0?'up':'down'}">${p>0?'+':''}${p.toFixed(1)}%</span></a>`).join('')}</div>`:''); }).join(''):'<p class="mv4e">אין מניות כאלה ביום הזה.</p>'}</div>
    <p class="legend">${lv?(col==='4'?'ספירה חיה לפי הציטוטים האחרונים, בלי תנאי הווליום (כמו המספר בטבלה).':'ספירה חיה לפי הציטוטים האחרונים. '+T[2]):T[2]} לחיצה על תעשייה פותחת את המניות, לחיצה על מניה פותחת את הגרף. מידע בלבד, לא ייעוץ השקעות.</p></div>`; }
document.addEventListener('click',e=>{ const t=e.target; if(!t.closest) return; let b=t.closest('[data-mv4o]');
  if(b){ e.preventDefault(); e.stopPropagation(); MV4={col:b.dataset.mv4c||'4',d:b.dataset.mv4d,side:b.dataset.mv4o,open:new Set()}; mv4Draw(); return; }
  if(!MV4) return;
  if(t.closest('[data-mv4x]')){ mv4Close(); return; }
  if((b=t.closest('[data-mv4s]'))){ MV4.side=b.dataset.mv4s; MV4.open=new Set(); mv4Draw(); return; }
  if((b=t.closest('[data-mv4g]'))){ const g=b.dataset.mv4g; MV4.open.has(g)?MV4.open.delete(g):MV4.open.add(g); mv4Draw(); return; }
  if((b=t.closest('[data-mv4t]'))){ e.preventDefault(); const g=b.dataset.mv4i; qvOpen(b.dataset.mv4t,[...document.querySelectorAll('#mv4 [data-mv4t]')].filter(a=>a.dataset.mv4i===g).map(a=>a.dataset.mv4t)); } },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&MV4&&!($('qv')&&$('qv').classList.contains('on'))) mv4Close(); },true);   /* capture: asked before the chart window closes itself, so one Esc closes one layer */
addEventListener('hashchange',()=>{ if(MV4) mv4Close(); });
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-mv4o]')){ e.preventDefault(); e.target.click(); } });
