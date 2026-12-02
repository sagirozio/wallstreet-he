let CORE_V=(typeof CORE_V0==='string'&&CORE_V0.length===10)?CORE_V0:'';   /* fingerprint of the inlined data (build.py writes CORE_V0 next to FALLBACK); corev.json says when core.json has something newer */
let REPORTS = FALLBACK.reports, SECTORS = FALLBACK.sectors;
/* companies whose SEC "revenue" line is not their total revenue (banks, some REITs and lenders; the list comes from the build):
   the revenue series of their fundamentals file is blanked, so no table, chart or ratio shows a wrong number */
const RVX=new Set(FALLBACK.rvx||[]);
function fundFix(t,f){ try{ if(f&&RVX.has(t)&&Array.isArray(f.rev)) f.rev=f.rev.map(()=>null); }catch(e){} return f; }
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- WhatsApp share ---------- */
const SITE_URL = 'https://wallstreeter.co.il/';
const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>';
const waLink = txt => 'https://wa.me/?text=' + encodeURIComponent(txt);
function reportText(r){
  const ch = (v, note) => note ? note.replace(/\s*\(.*\)\s*$/,'') : (typeof v==='number' ? pct(v) : '');
  const ln = (lbl, val, v, note) => { const c=ch(v,note); return `${lbl}: ${val}${c?` · ${c}`:''}`; };
  return `📊 ${r.co} (${r.t})\n`+
    ln('רווח למניה', eps(r.epsAct), r.epsYoy, r.epsYoyNote)+'\n'+
    ln('מכירות', money(r.revAct), r.revYoy, null)+
    (r.hook?`\n\n💬 ${r.hook}`:'')+
    `\n\n${SITE_URL}`;
}
function briefItem(b){
  if(b && typeof b==='object') return {h:b.h||'',t:b.t||'',tone:b.tone||''};
  b=String(b||''); const c=b.indexOf(':'); if(c>8 && c<70) return {h:b.slice(0,c),t:b.slice(c+1).trim(),tone:''};
  const d=b.search(/\.\s/); return d>8 && d<110 ? {h:b.slice(0,d),t:b.slice(d+1).trim(),tone:''} : {h:b,t:'',tone:''};
}
function briefText(){ const o=OVERVIEW||{};
  return `⚡ השוק ב-30 שניות${o.asOf?` (${o.asOf})`:''}\n\n`+(o.brief||[]).map(b=>{ const x=briefItem(b); return '• '+x.h+(x.t?' – '+x.t:''); }).join('\n')+`\n\nוולסטריטר – השוק האמריקאי, בגובה העיניים:\n${SITE_URL}`; }

/* ---------- earnings ---------- */
const surp = (a,e) => (typeof a==='number' && typeof e==='number' && e!==0) ? (a-e)/Math.abs(e)*100 : null;
function resultOf(r){ if(typeof r.revAct!=='number'||typeof r.revEst!=='number') return typeof r.epsEst!=='number'?'mix':(r.epsAct>r.epsEst?'beat':'miss'); const v=r.revAct>r.revEst; if(typeof r.epsEst!=='number') return v?'beat':'miss'; const e=r.epsAct>r.epsEst; return e&&v?'beat':(!e&&!v?'miss':'mix'); }
function money(x){ if(typeof x!=='number') return '—'; const n=x<0?'-':'';
  const a=Math.abs(x); return a>=1 ? `${n}$${a>=100?a.toFixed(1):a.toFixed(2).replace(/0$/,'')}B` : `${n}$${(a*1000).toFixed(1)}M`; }
const eps = x => typeof x==='number' ? (x<0?'-$':'$')+Math.abs(x).toFixed(2) : '—';
const pct = (x,d=0) => (x>0?'+':'')+x.toFixed(d)+'%';
function metric(lbl, act, est, yoy, yoyNote, fmt, basis, noteGood){
  const hasEst = typeof est==='number', ok = hasEst ? act>est : (typeof yoy==='number' ? yoy>=0 : !!noteGood), s = surp(act,est);
  let y;
  if (typeof yoy==='number') y = `<b class="${yoy>0?'up':yoy<0?'down':'flat'} num">${yoy===0?'ללא שינוי':pct(yoy)}</b>`;
  else y = '<b class="flat">—</b>';
  return `<div class="m"><div class="lbl">${lbl}${basis?` · ${esc(basis)}`:''}</div>
    <div class="act num ${ok?'up':'down'}">${fmt(act)}</div>
    ${hasEst ? `<div class="est">צפי: <span class="num">${fmt(est)}</span></div>
    <div class="res ${ok?'up':'down'}">${ok?'▲ מעל הצפי':'▼ מתחת לצפי'}</div>${s!==null?`<div class="surp">Surprise <b class="num ${s>=0?'up':'down'}">${pct(s,1)}</b></div>`:''}` : `<div class="est">צפי: לא פורסם צפי אחיד</div>`}
    <div class="yoy">לעומת אשתקד: ${y}</div></div>`;
}
const GUIDE = {raised:['▲','התחזית הועלתה'],above:['▲','התחזית מעל הצפי'],inline:['•','התחזית בקו הצפי'],below:['▼','התחזית מתחת לצפי'],given:['•','תחזית ההנהלה'],none:['—','לא ניתנה תחזית מעודכנת']};
const BADGE = {beat:['b-beat','עקפה בשניהם'],mix:['b-mix','מעורב'],miss:['b-miss','החטיאה בשניהם']};
function fmtDate(d){ const [y,m,dd]=String(d).split('-'); return `${dd}.${m}.${y}`; }
function prevGuide(r){ return REPORTS.find(x=>x.t===r.t&&x.date<r.date&&x.guideText&&(new Date(r.date)-new Date(x.date))/864e5<140)||null; }
function card(r){
  const res=resultOf(r), RES={beat:['עקפה בשניהם','up'],mix:['מעורב','amb'],miss:['החטיאה בשניהם','down']}[res]||['',''];
  const lab = typeof r.revAct!=='number' && !r.auto ? (res==='beat'?'הפסד קטן מהצפי':'הפסד גדול מהצפי') : typeof r.revEst!=='number' ? (typeof r.epsEst!=='number'?'':res==='beat'?'עקפה בצפי הרווח':'החטיאה בצפי הרווח') : RES[0];
  const sp=(a,e)=>{ const v=surp(a,e); return v==null?'<span class="n flat">—</span>':`<span class="n ${v>=0?'up':'down'}">${pct(v,1)}</span>`; };
  const act=(a,e,f)=>`<span class="n big ${typeof e==='number'&&typeof a==='number'?(a>e?'up':'down'):''}">${f(a)}</span>`;
  const est=(e,f)=>`<span class="n flat">${typeof e==='number'?f(e):'—'}</span>`;
  const yo=v=>typeof v==='number'?`<span class="n ${v>0?'up':v<0?'down':'flat'}">${v===0?'0%':pct(v)}</span>`:'<span class="n flat">—</span>';
  const g=GUIDE[r.guide]||GUIDE.none, gc=r.guide==='raised'||r.guide==='above'?'up':r.guide==='below'?'down':'';
  const rs=reactScore(r.react), rc=rs>0?'up':rs<0?'down':'';
  const hasRev=typeof r.revAct==='number';
  /* a company that reports in another currency: revenue carries the currency code and EPS has no dollar sign */
  const mny=x=>r.revCur?money(x).replace('$','')+' '+esc(r.revCur):money(x), epf=x=>r.revCur?eps(x).replace('$',''):eps(x);
  /* an automatic card takes its EPS from Yahoo's "reported EPS": usually the adjusted figure, not always, so it is not called "adjusted" */
  const basis=r.auto&&r.epsBasis==='מתואם'?'כפי שדווח':r.epsBasis;
  return `<div class="card rc">
    <div class="rctop">${tl(r.t,mono(r.t))}<div class="rcn">${tl(r.t,`<b dir="auto" style="text-align:right">${esc(r.co)}</b>`)}<small>${esc(r.t)} · ${esc(r.q)} · ${fmtDate(r.date).slice(0,5)} · ${esc(r.sector)}</small></div><span class="rcres ${RES[1]}">${lab}${gq('BEAT')}</span></div>
    <div class="rct">
      <div class="rcr h"><span></span><span>בפועל</span><span>צפי</span><span>הפתעה</span></div>
      <div class="rcr"><span>רווח למניה${gq('EPS')}${basis?`<small>${esc(basis)}</small>`:''}</span>${act(r.epsAct,r.epsEst,epf)}${est(r.epsEst,epf)}${sp(r.epsAct,r.epsEst)}</div>
      ${hasRev?`<div class="rcr"><span>מכירות${gq('REV')}</span>${act(r.revAct,r.revEst,mny)}${est(r.revEst,mny)}${sp(r.revAct,r.revEst)}</div>`:`<div class="rcr"><span>מכירות</span><span class="rcnote">${r.auto?(r.revCur?`החברה מדווחת ב-${esc(r.revCur)}${typeof r.revYoy==='number'?` · שינוי לעומת אשתקד ${pct(r.revYoy)}`:''}`:'נתון המכירות לא זמין עדיין.'):'אין הכנסות ממכירות. חברה בשלב קליני.'}</span></div>`}
    </div>
    ${typeof r.epsYoy==='number'||typeof r.revYoy==='number'?`<div class="rcl rcy">לעומת אשתקד${gq('YOY')}: רווח למניה ${yo(r.epsYoy)}${hasRev?` · מכירות ${yo(r.revYoy)}`:''}</div>`:''}
    ${(r.guide&&r.guide!=='none')||r.guideText?`<div class="rcl"><b class="${gc}">${g[1]}</b>${gq('GUIDE')}${r.guideText?` · <span class="flat">${esc(r.guideText)}</span>`:''}</div>`:''}
    ${r.guideText&&prevGuide(r)?`<div class="rcl flat rcp">ברבעון הקודם (${esc(prevGuide(r).q||'')}): ${esc(prevGuide(r).guideText)}</div>`:''}
    ${r.delta?`<div class="rcl"><b>מה השתנה:</b> <span class="flat">${esc(r.delta)}</span></div>`:''}
    ${r.note?`<div class="rcl flat">${esc(r.note)}</div>`:''}
    ${Array.isArray(r.call)&&r.call.length?`<div class="rcl"><b>מה אמרה ההנהלה:</b><ul class="rcc">${r.call.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
    ${r.react?`<div class="rcl"><b>תגובת המניה:</b> <span class="${rc}">${esc(r.react)}</span></div>`:''}
    ${/^https:\/\//.test(r.ir||'')?`<div class="rcf"><a href="${esc(r.ir)}" target="_blank" rel="noopener">${/earningswhispers\.com/.test(r.ir)?'עמוד הדוח ב-Earnings Whispers ↗':'מצגת וחומרי הדוח ↗'}</a></div>`:''}
  </div>`;
}
let earnLim=60, EVIEW='table'; const EOPEN=new Set();
document.addEventListener('click',e=>{ if(e.target.id==='earnMore'){ earnLim+=60; renderEarn(); } });
function renderEarn(){
  const q = $('q').value.trim().toLowerCase(), fs=$('fSector').value, fr=$('fResult').value, fg=$('fGuide').value, so=$('sort').value;
  const fw=+$('fWhen').value, fc=+$('fCap').value, ix=fc?stockIndex():{}, since=fw?new Date(Date.now()-fw*864e5).toISOString().slice(0,10):'';
  let list = REPORTS.filter(r => {
    if (q && !(`${r.t} ${r.co} ${r.sector} ${r.note} ${r.guideText}`.toLowerCase().includes(q))) return false;
    if (fs && r.sector!==fs) return false;
    if (fr && resultOf(r)!==fr) return false;
    if (fg==='pos' && !['raised','above'].includes(r.guide)) return false;
    if (fg && fg!=='pos' && r.guide!==fg) return false;
    if (since && String(r.date)<since) return false;
    if (fc){ const c=capNum((ix[r.t]||{}).cap); if(!c || (fc>0 ? c<fc : c>=-fc)) return false; }
    return true;
  });
  // EPS year-over-year: adjusted when we have it, otherwise GAAP from SEC (marked G)
  const key = {group:r=>r.date, date:r=>r.date, epsSurp:r=>surp(r.epsAct,r.epsEst)??-1e9, revSurp:r=>surp(r.revAct,r.revEst)??-1e9, revYoy:r=>r.revYoy??-1e9, epsYoy:r=>eyo(r)??-1e9}[so];
  if (so==='group') {
    const cnt={}; list.forEach(r=>cnt[r.sector]=(cnt[r.sector]||0)+1);
    list.sort((a,b)=> (cnt[b.sector]-cnt[a.sector]) || a.sector.localeCompare(b.sector,'he') || String(b.date).localeCompare(String(a.date)));
    let prev=null, html='';
    list.forEach(r=>{ if(r.sector!==prev){ const g=list.filter(x=>x.sector===r.sector); const bt=g.filter(x=>resultOf(x)==='beat').length;
      html+=`<h3 class="grph">${esc(r.sector)} <span>${g.length===1?'דוח אחד':g.length+' דוחות'} · ${bt} עקפו בשניהם</span></h3>`; prev=r.sector; }
      html+=card(r); });
    $('earnGrid').innerHTML = html || '<div class="empty">לא נמצאו דוחות שמתאימים לחיפוש.</div>';
  } else {
  list.sort((a,b)=> key(a)<key(b)?1:key(a)>key(b)?-1:0);
  $('earnGrid').classList.toggle('etb',EVIEW==='table');
  if(EVIEW==='table'){
    const sv=(v,d=0)=>v==null?'<span class="n flat">—</span>':`<span class="n ${v>0?'up':v<0?'down':'flat'}">${pct(v,Math.abs(v)<10?1:0)}</span>`;
    const hd=(k,l,c='')=>`<span class="n ${c}${so===k?' on':''}" data-es="${k}">${l}${so===k?' ▾':''}</span>`;
    $('earnGrid').innerHTML = `<div class="erw ehd"><span data-es="date" class="${so==='date'||so==='group'?'on':''}">חברה${so==='date'||so==='group'?' ▾':''}</span>${hd('epsSurp','הפתעת EPS')}${hd('revSurp','הפתעת הכנסות')}${hd('revYoy','צמיחת הכנסות')}${hd('epsYoy','צמיחת EPS','ew')}<span class="n ew">EPS · צפי</span><span class="n ew">הכנסות · צפי</span><span class="n ew">תחזית</span></div>`+
      (list.slice(0,earnLim).map(r=>{ const g=GUIDE[r.guide]||GUIDE.none, op=EOPEN.has(r.id), gc=['raised','above'].includes(r.guide)?'up':r.guide==='below'?'down':'flat';
        const mny=x=>r.revCur?money(x).replace('$','')+' '+esc(r.revCur):money(x), epf=x=>r.revCur?eps(x).replace('$',''):eps(x);   /* a company that reports in another currency: no dollar sign */
        return `<div class="erw${op?' open':''}" data-er="${esc(r.id)}"><div class="nm2"><b><bdi>${esc(r.t)}</bdi> <span class="eco">${esc(r.co)}</span></b><small>${dm(r.date)} · ${esc(r.q||'')}${r.guide&&r.guide!=='none'?` · <span class="${gc} egm" title="${esc(g[1])}">${g[0]} <i>${esc(g[1].replace('התחזית ','תחזית '))}</i></span>`:''}</small></div>${sv(surp(r.epsAct,r.epsEst))}${sv(surp(r.revAct,r.revEst))}${sv(typeof r.revYoy==='number'?r.revYoy:null)}<span class="ew"${eyG(r)?' title="לפי EPS חשבונאי (GAAP) מדיווח ה-SEC"':''}>${sv(eyo(r))}${eyG(r)?'<sup class="eyg">G</sup>':''}</span><span class="n ew flat">${epf(r.epsEst)} · <b>${epf(r.epsAct)}</b></span><span class="n ew flat">${typeof r.revEst==='number'?mny(r.revEst):'—'} · <b>${typeof r.revAct==='number'?mny(r.revAct):'—'}</b></span><span class="n ew ${gc}">${r.guide&&r.guide!=='none'?g[0]+' '+esc(g[1].replace('התחזית ','')):'—'}</span></div>${op?`<div class="ecard">${card(r)}</div>`:''}`; }).join('') || '<div class="empty">לא נמצאו דוחות שמתאימים לחיפוש.</div>')+(list.length>earnLim?`<button class="ewmore" id="earnMore" style="display:block;margin:12px auto">הצג עוד (${list.length-earnLim})</button>`:'');
  } else
  $('earnGrid').innerHTML = (list.slice(0,earnLim).map(card).join('') || '<div class="empty">לא נמצאו דוחות שמתאימים לחיפוש.</div>')+(list.length>earnLim?`<button class="ewmore" id="earnMore" style="grid-column:1/-1;justify-self:center">הצג עוד (${list.length-earnLim})</button>`:'');
  }
  const all={}; REPORTS.forEach(r=>all[r.sector]=(all[r.sector]||0)+1);
  $('secChips').innerHTML = `<button data-sec="" class="${fs?'':'on'}">הכל<b>${REPORTS.length}</b></button>`+Object.entries(all).sort((a,b)=>b[1]-a[1]).map(([s,n])=>`<button data-sec="${esc(s)}" class="${fs===s?'on':''}">${esc(s)}<b>${n}</b></button>`).join('');
  $('count').textContent = `מוצגים ${list.length} מתוך ${REPORTS.length} דוחות`;
}
function fillSectors(){
  const cur=$('fSector').value, s=[...new Set(REPORTS.map(r=>r.sector))].sort();
  $('fSector').innerHTML = '<option value="">כל הסקטורים</option>'+s.map(x=>`<option${x===cur?' selected':''}>${esc(x)}</option>`).join('');
}
['q','fSector','fResult','fGuide','sort','fWhen','fCap'].forEach(id=>$(id).addEventListener('input',()=>{ earnLim=60; renderEarn(); }));
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('#earnings'); if(!c) return;
  const v=e.target.closest('#eView button'); if(v){ EVIEW=v.dataset.ev; earnLim=60; document.querySelectorAll('#eView button').forEach(b=>b.classList.toggle('on',b===v)); renderEarn(); return; }
  const h=e.target.closest('.ehd [data-es]'); if(h){ $('sort').value=h.dataset.es; earnLim=60; renderEarn(); return; }
  if(e.target.closest('.ecard')||e.target.closest('a,button')) return;
  const r=e.target.closest('.erw[data-er]'); if(r){ const id=r.dataset.er; EOPEN.has(id)?EOPEN.delete(id):EOPEN.add(id); renderEarn(); } });


/* ---------- full reports archive (reports.json, loaded on demand) ---------- */
let repP=null;
function loadReports(){
  if(repP) return repP;
  repP=fetch('reports.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(all=>{ if(!Array.isArray(all)) return;
    const byId=new Map(all.map(x=>[x.id,x])); REPORTS.forEach(x=>byId.set(x.id,x));
    REPORTS=[...byId.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))); STOCKIX=null;
    fillSectors(); renderEarn(); renderTop(); }).catch(()=>{ repP=null; });
  return repP;
}
/* ---------- top reports + page routing ---------- */
function reactScore(s){ s=s||''; const m=s.match(/(\d+(?:\.\d+)?)%/); const v=m?+m[1]:3;
  if(/צנח|ירד/.test(s)) return -v; if(/זינק|קפצ|עלת|עלה/.test(s)) return /לפני הפתיחה.*ננעלה בירידה/.test(s)?-1:v; return 0; }
function topReports(){
  const dates=REPORTS.map(r=>r.date).sort(), last=dates[dates.length-1]||'';
  const cut=new Date(new Date(last).getTime()-21*864e5).toISOString().slice(0,10);
  const sc=r=>{ const e=Math.min(surp(r.epsAct,r.epsEst)??0,40), v=Math.min(surp(r.revAct,r.revEst)??0,15);
    return e*0.6+v*2+(r.guide==='raised'?8:r.guide==='above'?6:r.guide==='below'?-8:0)+reactScore(r.react)*0.8+Math.min(r.revYoy||0,60)*0.1; };
  /* "notable" = a strong report from a company that matters: size and freshness count, not only the size of the surprise */
  const ix=stockIndex(), capB=t=>{ const m=String((ix[t]||{}).cap||'').match(/([\d.]+)([TBM])/); return m?+m[1]*({T:1000,B:1,M:.001}[m[2]]):1; };
  const age=r=>(new Date(last)-new Date(r.date))/864e5;
  const sc2=r=>sc(r)+Math.log10(Math.max(capB(r.t),1))*15-age(r)*1.2;
  return REPORTS.filter(r=>r.date>=cut && resultOf(r)==='beat' && r.guide!=='below' && reactScore(r.react)>=-1 && capB(r.t)>=10)
    .sort((a,b)=>sc2(b)-sc2(a)).slice(0,3);
}

function renderToday(){
  const iso=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jerusalem'});
  let done=REPORTS.filter(r=>r.date===iso), isToday=true;
  if(!done.length){ const last=REPORTS.map(r=>r.date).sort().pop(); done=REPORTS.filter(r=>r.date===last); isToday=false; }
  const dt=done[0]?done[0].date.split('-'):null, lbl=dt?`${+dt[2]}.${+dt[1]}`:'', LIM=5;
  $('todayH').textContent = isToday?`הדוחות של היום · ${lbl}`:`הדוחות האחרונים · ${lbl}`;
  const RES={beat:['עקפה','up'],miss:['החטיאה','down'],mix:['מעורב','amb']};
  $('todayGrid').innerHTML = done.slice(0,LIM).map(r=>{ const [l,c]=RES[resultOf(r)]||['','flat'];
    return `<a class="rrow" href="#stock/${encodeURIComponent(r.t)}">${mono(r.t)}<span style="min-width:0"><b><bdi>${esc(r.co)}</bdi></b><small>רווח <span class="num">${eps(r.epsAct)}</span> · צפי <span class="num">${eps(r.epsEst)}</span></small></span><span class="rres ${c}">${l}</span></a>`; }).join('') || '<div class="empty">אין עדיין דוחות.</div>';
  $('todayMore').textContent = done.length>LIM ? `לכל ${done.length} הדוחות ←` : 'למאגר הדוחות ←';
}

/* ---------- home: market status, agenda, movers ---------- */
function nyNow(){ return new Date(new Date().toLocaleString('en-US',{timeZone:'America/New_York'})); }
function ilOff(){ return Math.round((ilNow()-nyNow())/36e5); }
function ilTime(h,mi){ const x=((h+ilOff())*60+mi+2880)%1440; return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0'); }
const DAYS_HE=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
/* NYSE holidays (closed) and early closes (13:00 New York), 2026-2027: the status line and the day's agenda must not promise a session that will not happen */
const MKT_HOL={'2026-11-26':'חג ההודיה','2026-12-25':'חג המולד','2027-01-01':'ראש השנה האזרחית','2027-01-18':'יום מרטין לותר קינג','2027-02-15':'יום הנשיאים','2027-03-26':'יום שישי הטוב','2027-05-31':'יום הזיכרון','2027-06-18':'ג׳ונטינת׳','2027-07-05':'יום העצמאות','2027-09-06':'יום העבודה','2027-11-25':'חג ההודיה','2027-12-24':'חג המולד (נצפה)'}, MKT_HALF=['2026-11-27','2026-12-24','2027-11-26'];
const mktIso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/* after-hours change of SPY / QQQ / DIA (live.json postIdx) for the status line */
const pxFmt=v=>v>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(2);
function postIdxTxt(){ const P=LIVE&&LIVE.postIdx&&LIVE.date===nyToday()?LIVE.postIdx:null; if(!P) return '';
  return '<br><span class="pxl">'+[['SPY','S&P 500'],['QQQ','נאסד״ק'],['DIA','דאו'],['BTC','ביטקוין']].filter(([k])=>P[k]).map(([k,n])=>`${n} <span class="num">$${pxFmt(P[k][0])}</span> <b class="num ${P[k][1]>=0?'up':'down'}">${pct(P[k][1],2)}</b>`).join(' · ')+(liveTm()?` · <span class="lvs">עודכן ${esc(liveTm())}</span>`:'')+'</span>'; }
function renderMktStatus(){
  const ny=nyNow(), dow=ny.getDay(), m=ny.getHours()*60+ny.getMinutes(), td=mktIso(ny), hol=MKT_HOL[td], wk=dow>=1&&dow<=5&&!hol, end=MKT_HALF.includes(td)?780:960;
  $('market').classList.toggle('sess', wk&&m>=570&&m<end);   /* index boxes: live style while the session is open */
  let cls='closed', txt;
  if(wk&&m>=570&&m<end){ cls='open'; txt=`<b>הבורסה פתוחה</b> · ${end<960?'יום מקוצר, ':''}נסגרת ב-${ilTime(end/60|0,end%60)}<span class="mlg"> שעון ישראל</span>`; }
  else if(wk&&m>=240&&m<570){ cls='pre'; txt=`<b>מסחר מקדים</b> · הבורסה נפתחת היום ב-${ilTime(9,30)}<span class="mlg"> שעון ישראל</span>${end<960?` · יום מקוצר, עד ${ilTime(13,0)}`:''}`; }
  else if(wk&&m>=end&&m<(end===960?1200:1020)){ cls='post'; txt=`<b>מסחר מאוחר</b> · ${end<960?'יום מקוצר, ':''}המסחר ממשיך עד ${ilTime(end===960?20:17,0)}`+postIdxTxt(); }   /* after-hours: until 20:00 New York; on an early-close day (13:00) until 17:00 */
  else {
    const nd=new Date(ny); nd.setHours(0,0,0,0); if(!(wk&&m<240)) nd.setDate(nd.getDate()+1);
    while(nd.getDay()===0||nd.getDay()===6||MKT_HOL[mktIso(nd)]) nd.setDate(nd.getDate()+1);   /* the next session: not a weekend, not a holiday */
    const il=ilNow(); il.setHours(0,0,0,0); const diff=Math.round((nd-il)/864e5), nh=MKT_HALF.includes(mktIso(nd));
    txt=`<b>הבורסה סגורה${hol?' היום':''}</b>${hol?` · ${hol}`:''} · נפתחת ${diff===0?'היום':diff===1?'מחר':'ביום '+DAYS_HE[nd.getDay()]} ב-${ilTime(9,30)}${diff===0?`, מסחר מקדים מ-${ilTime(4,0)}`:''}${nh?` (יום מקוצר, עד ${ilTime(13,0)})`:''}`;
  }
  $('mktStatus').className='mstat '+cls; $('mktStatus').innerHTML=`<i></i><span>${txt}</span>`;
  try{ TP_ST=[cls,cls==='open'?'הבורסה פתוחה':cls==='pre'?'מסחר מקדים':cls==='post'?'מסחר מאוחר':'הבורסה סגורה']; renderTop(); }catch(e){}   /* the top bar (desktop) says the same in two words */
}
function renderAgenda(){
  const c=CAL||{days:[]}, il=ilNow(), key=(d,m)=>m*100+d, tk=key(il.getDate(),il.getMonth()+1);
  const parse=x=>{ const m=String(x||'').match(/(\d{1,2})\.(\d{1,2})/); return m?[+m[1],+m[2]]:null; };
  const day=(c.days||[]).find(x=>{ const p=parse(x.d); return p&&key(p[0],p[1])>=tk; });
  const sec=$('todayAgenda');
  if(!day){ sec.dataset.pg='none'; sec.classList.remove('on'); return; } else { sec.dataset.pg='home'; if(CURPG==='home') sec.classList.add('on'); }
  const p=parse(day.d), isToday=key(p[0],p[1])===tk, its=day.items||[], ix=stockIndex();
  $('agH').innerHTML = `${isToday?'היום בוול סטריט':'הבא בוול סטריט'}<span class="fresh">${esc(day.d)}</span>`;
  const chip=i=>`<a class="ach${capNum((ix[i.t]||{}).cap)>=1e11||i.star?' hl':''}" href="#stock/${encodeURIComponent(i.t)}" title="${esc(i.co||'')}">${i.il?'🇮🇱 ':''}${esc(i.t)}</a>`;
  const grp=(k,lbl)=>{ const g=its.filter(i=>(i.time||'')===k); return g.length?`<div class="agt">${lbl}</div><div class="achips">${g.map(chip).join('')}</div>`:''; };
  const other=its.filter(i=>i.time!=='bmo'&&i.time!=='amc');
  const mac=((OVERVIEW||{}).macro||{}).calendar||[], ev=mac.filter(e=>{ const q=parse(e.d); return q&&q[0]===p[0]&&q[1]===p[1]; });
  /* a market holiday or an early close on that day: say so, and do not promise an opening / closing hour that will not happen */
  const HOL=MKT_HOL, HALF=MKT_HALF;
  const yy=il.getFullYear()+(p[1]<il.getMonth()+1-6?1:0), iso=`${yy}-${String(p[1]).padStart(2,'0')}-${String(p[0]).padStart(2,'0')}`, off=HOL[iso], half=HALF.includes(iso);
  const note=off?`<div class="agoff"><b>הבורסה סגורה${isToday?' היום':''}</b> · ${off}. אין מסחר, ודוחות ביום כזה נדירים.</div>`:half?`<div class="agoff"><b>יום מסחר מקוצר</b> · הסגירה ב-${ilTime(13,0)}.</div>`:'';
  $('agBody').innerHTML = note+grp('bmo',off?'דוחות שנרשמו לבוקר (שעון ניו יורק)':`דוחות לפני הפתיחה (${ilTime(9,30)})`)+grp('amc',off?'דוחות שנרשמו לערב (שעון ניו יורק)':`דוחות אחרי הסגירה (${ilTime(half?13:16,0)})`)+
    (other.length?`<div class="agt">דוחות, שעה תפורסם</div><div class="achips">${other.map(chip).join('')}</div>`:'')+
    (ev.length?`<div class="agt">אירועי מאקרו</div>${ev.map(e=>`<div class="agm"><b>${esc(e.e)}</b>${macroGl(e.e)?gq(macroGl(e.e)):''}</div>`).join('')}`:'')
    || '<div class="empty">אין דוחות או אירועים מתוכננים.</div>';
}
function renderHomeMovers(){
  const m=FALLBACK.movers||{}, sec=$('homeMovers');
  /* pre-market: the movers with the most pre-market volume first (then the biggest move); 5 shown, the rest behind "show more" */
  /* before the open: one combined ranking of the % move and the pre-market volume (place by % + place by volume; the smaller sum first, a tie goes to the bigger move) */
  const R=[...(m.rows||[])], hasV=m.pre&&R.some(r=>r.v), rk=(arr,f)=>{ const o=new Map(); [...arr].sort((a,b)=>f(b)-f(a)).forEach((r,i)=>o.set(r,i)); return o; };
  const rp=rk(R,r=>r.p), rv=rk(R,r=>r.v||0), mv=hasV?R.sort((a,b)=>(rp.get(a)+rv.get(a))-(rp.get(b)+rv.get(b))||(b.p-a.p)):R.sort((a,b)=>b.p-a.p), all=renderHomeMovers.all, lim=all?mv.length:5;
  $('hmvH').textContent = m.pre ? 'מזנקות במסחר המקדים' : 'מניות שזינקו היום';
  sec.dataset.pg = mv.length?'home':'none'; sec.classList.toggle('on', !!mv.length && (CURPG==='home'||CURPG==null&&pageOf(location.hash)[0]==='home'));   /* show again when movers arrive after the page loaded */
  /* each mover with the reason: today's per-stock news item (written by the hourly run); nothing is guessed when there is none */
  const _ad=String(m.asOf||'').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/), day=m.date||(_ad?`${_ad[3]}-${_ad[2].padStart(2,'0')}-${_ad[1].padStart(2,'0')}`:nyToday()), why=(t,nm)=>{ /* the item about the stock itself: its name opens the headline, then a headline that names it, then any item tagged with it */
    const L=(FALLBACK.news||[]).filter(n=>Array.isArray(n.t)&&n.t.includes(t)&&n.date===day); if(!L.length) return null;
    const w=String(nm||'').replace(/[,.].*$/,'').split(/\s+/)[0]||'', keys=[t,w.length>=3?w:''].filter(Boolean).map(k=>k.toLowerCase());
    const sc=n=>{ const h=String(n.title||'').toLowerCase().replace(/^[a-z]{2,10}:\s*/,''); return keys.some(k=>h.startsWith(k))?3:keys.some(k=>h.includes(k))?(n.k==='stock'?2:1):0; };
    return L.map((n,i)=>[sc(n),-i,n]).sort((a,b)=>b[0]-a[0]||b[1]-a[1])[0][2]; };
  const vf=v=>v>=1e6?(v/1e6).toFixed(v>=1e7?0:1)+'M':v>=1e3?Math.round(v/1e3)+'K':String(v);
  $('hmvList').innerHTML = (hasV?`<div class="hmvn">דירוג משולב: אחוז העלייה ומחזור המסחר המקדים</div>`:'')+mv.slice(0,lim).map(r=>{ const n=why(r.t,r.n); return `<a class="hmr" href="#stock/${encodeURIComponent(r.t)}"><span class="hmt"><b>${esc(r.t)}</b><span class="num ${r.p>=0?'up':'down'}">${pct(r.p,1)}</span>${r.v?`<span class="hmvv num" title="מחזור במסחר המקדים">Vol ${vf(r.v)}</span>`:''}<small>${esc(r.n||'')}</small></span><span class="hmw">${n?`${esc(n.title)}${n.body?`<small>${esc(n.body)}</small>`:''}`:'<span class="flat">עדיין אין סיבה מאומתת. הריצה השעתית מחפשת ותעדכן כאן.</span>'}<span class="hmgo">לכרטיס המניה ←</span></span></a>`; }).join('')
    +(mv.length>5?`<button type="button" class="hmvm" data-hmvm>${all?'הצג פחות ↑':`הצג עוד ${mv.length-5} ↓`}</button>`:'');
}
document.addEventListener('click',e=>{ if(!e.target.closest) return; if(e.target.closest('[data-hmvm]')){ renderHomeMovers.all=!renderHomeMovers.all; renderHomeMovers(); return; } });
setInterval(()=>{ try{ renderMktStatus(); }catch(e){} }, 60000);

function renderTop(){ $('topGrid').innerHTML=topReports().map(card).join(''); $('repN').textContent=Math.max(REPORTS.length,FALLBACK.reportsN||0); renderToday(); }

/* ---------- pages + router ----------
   Each <section> has data-pg (home / market / reports / stocks / news / archive / stock / legal).
   #page/<name> opens a page; #<section-id> opens that section's page and scrolls to it (old links keep working). */
/* the menu: home + three areas (market = the state of the market, stocks = finding and reading stocks, research = testing ideas on history). ETFs are the third tab of the sectors page and IPOs the second tab of the week calendar, so neither has a menu tab. A page keeps its own section, hash and render; an area only says which pages share one row of tabs.
   Each tab: [hash, label, is it the page on screen (S = {pg, m: market sub, r: reports sub, x: research sub})] */
const SUBNAV={
  market:[['#breadth','רוחב שוק',S=>S.pg==='market'&&S.m==='snapshot'],['#sectors','סקטורים ותעשיות',S=>S.pg==='group'||(S.pg==='research'&&!['mlead','funds','gaps'].includes(S.x))],['#macro','מאקרו וריבית',S=>S.pg==='market'&&S.m==='macro'],['#upcoming','לוח השבוע',S=>S.pg==='reports'&&(S.r==='upcoming'||S.r==='ipos')],['#page/news','חדשות',S=>S.pg==='news'],['#spxEarn','רווחים מול המדד',S=>S.pg==='market'&&S.m==='spxEarn']],
  stocks:[['#stocksHub','סורק המניות',S=>S.pg==='stocks'],['#mlead','מנהיגות שוק',S=>S.pg==='research'&&S.x==='mlead'],['#compare','השוואת גרפים',S=>S.pg==='compare'],['#reports','מאגר הדוחות',S=>(S.pg==='reports'&&S.r!=='upcoming'&&S.r!=='ipos')||S.pg==='archive']],
  research:[['#gaps','קפיצות בווליום',S=>S.pg==='research'&&S.x==='gaps'],['#funds','קרנות (13F)',S=>S.pg==='research'&&S.x==='funds'],['#evidence','מבוסס ראיות',S=>S.pg==='market'&&S.m==='evidence']]
};
function navArea(pg){ return pg==='home'?'home' : pg==='market'?(MSUB==='evidence'?'research':'market') : pg==='research'?(XSUB==='mlead'?'stocks':['funds','gaps'].includes(XSUB)?'research':'market')
  : pg==='reports'?(RSUB==='upcoming'||RSUB==='ipos'?'market':'stocks') : pg==='news'||pg==='group'?'market' : ['stock','stocks','compare','archive'].includes(pg)?'stocks' : ''; }
const PG_TITLE={etfs:'Theme ETFs',compare:'Compare',research:'Research',watch:'My list',home:'',market:'Market',reports:'Earnings',stocks:'Stocks',news:'News',archive:'Earnings archive',gloss:'Glossary'};
const BASE_TITLE=document.title;
let CURPG=null, MSUB='snapshot', RSUB='earnings', XSUB='sectors';
document.addEventListener('click',e=>{ const hd=e.target.closest&&e.target.closest('section.fold>h2,section.fold>.hh'); if(!hd||e.target.closest('a,button')) return; hd.parentNode.classList.toggle('open'); });
(function(){ const mq=matchMedia('(max-width:760px)'), lg=document.querySelector('header .logo'), row=document.querySelector('.nvrow'), top=document.querySelector('header .top');
  const fit=()=>{ if(!lg||!row||!top) return; const ab=document.getElementById('authBox'), th=document.getElementById('thBtn'), bx=top.querySelector('div[style]');   /* th = the light / dark button, kept next to the sign-in button */ if(mq.matches){ if(lg.parentNode!==row) row.insertBefore(lg,row.firstChild); if(ab&&ab.parentNode!==row) row.appendChild(ab); if(th&&th.parentNode!==row) row.appendChild(th); } else { if(lg.parentNode!==top) top.insertBefore(lg,top.firstChild); if(ab&&bx&&ab.parentNode!==bx) bx.insertBefore(ab,bx.firstChild); if(th&&bx&&th.previousElementSibling!==ab) ab.after(th); } };
  fit(); window.phFit=fit; mq.addEventListener&&mq.addEventListener('change',fit); })();
function pageOf(h){
  if(!h||h==='#') return ['home',null];
  if(h==='#page/market'||h==='#leaders') return ['market',$('breadth')];   /* #leaders: the old tracking lists, removed; the link opens the market page */
  if(h==='#page/research') return ['research',$('gaps')];   /* the research area opens on its first page, the jumps on volume */
  if(h==='#page/reports') return ['reports',$('earnings')];
  if(h.startsWith('#page/')) return [h.slice(6)||'home',null];
  if(h==='#news-all') return ['news',null];
  if(h==='#reports') return ['reports',$('earnings')];
  if(h.startsWith('#stock/')) return ['stock',null];
  if(h.startsWith('#sector/')||h.startsWith('#ind/')) return ['group',null];
  if(h.startsWith('#glossary')) return ['gloss',$('glossary')];
  if(h.startsWith('#compare')) return ['compare',$('compare')];
  if(h==='#screener') return ['stocks',$('stocksHub')];
  if(h.startsWith('#gaps?')) return ['research',$('gaps')];   /* the archive's filter rides in the address */
  if(h==='#funds'||h.startsWith('#funds/')) return ['research',$('funds')];   /* #funds/list = the funds, #funds/<id> = one fund */
  if(h==='#terms') return ['legal',$('termsPage')];
  if(h==='#accessibility') return ['legal',$('accessPage')];
  const el=document.getElementById(h.slice(1));
  if(el && el.dataset && el.dataset.pg) return [el.dataset.pg, el];
  return ['home',null];
}
function route(){
  const h0=location.hash, hq=h0.startsWith('#page/stocks?'), h=hq?'#page/stocks':h0, [pg,el]=pageOf(h);   /* #page/stocks?… carries the screener's state (hubUrlRead) */
  if(hq){ try{ if(hubUrlRead(h0)){ HUB.stale=1; const hs=$('hubSec'); if(hs) hs.value=HUB.sec; renderScr(); if($('scD')&&HUB_SCK.some(k=>k!=='per'&&SC[k])) $('scD').open=true; } }catch(e){} }
  document.body.classList.add('r');
  if(pg==='reports'&&el) RSUB=el.id;
  if(pg==='market'&&el) MSUB=({breadth:'snapshot'})[el.id]||el.id;
  if(pg==='research'&&el) XSUB=el.id;   /* market page: one tool at a time (sectors / industries / breadth / macro) */
  document.querySelectorAll('main>section').forEach(s=>s.classList.toggle('on', pg==='legal' ? s===el : pg==='market' ? ((s.id===MSUB&&s.id!=='snapshot')||(MSUB==='snapshot'&&s.id==='breadth')) : pg==='research' ? (s.id===XSUB||(XSUB==='sectors'&&s.id==='snapshot')) : pg==='reports' ? s.id===RSUB : pg==='stocks' ? s.id==='stocksHub' : s.dataset.pg===pg));
  const navp=navArea(pg), NS={pg,m:MSUB,r:RSUB,x:XSUB};
  document.querySelectorAll('#nav a,#bnav a').forEach(a=>{ const on=a.dataset.p===navp; a.classList.toggle('on',on); on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'); });
  { const mb=$('bnMore'); if(mb) mb.classList.toggle('on',pg==='watch'||pg==='gloss'||pg==='legal'); try{ moreClose(); }catch(e){} }   /* phones: "more" is lit on the pages that live in its sheet */
  try{ renderSide(navp,NS); }catch(e){}
  const sub=SUBNAV[navp], showSub=!!sub && pg!=='stock';
  $('subnav').classList.toggle('hidden',!showSub);
  if(showSub) $('subnav').innerHTML=sub.map(([hh,l,on])=>{ const o=on(NS); return `<a href="${hh}" class="${o?'on':''}"${o?' aria-current="page"':''}>${l}</a>`; }).join('');
  if(showSub){ const sn=$('subnav'), on=sn.querySelector('a.on'); if(on&&sn.scrollWidth>sn.clientWidth){ try{ const r=on.getBoundingClientRect(), R=sn.getBoundingClientRect(); if(r.left<R.left+8||r.right>R.right-8) sn.scrollLeft+=r.left-R.left-(R.width-r.width)/2; }catch(e){} } }   /* phones: the tab of the page on screen is brought into view */
  if(pg!=='stock'&&pg!=='group') document.title = PG_TITLE[pg] ? `${PG_TITLE[pg]} | Wallstreeter` : BASE_TITLE;
  if(pg==='gloss'){ renderGloss(); if(h.startsWith('#glossary/')){ CURPG=pg; document.body.dataset.pg=pg; setNavH(); return; } }
  if(pg==='market'&&MSUB==='spxEarn') renderSpxEarn();
  if(pg==='research'&&XSUB==='etfs') renderEtfs();
  if(pg==='research'&&XSUB==='mlead') renderMlead();
  if(pg==='research'&&XSUB==='gaps') renderGaps();
  if(pg==='research'&&XSUB==='funds') renderFunds(h.startsWith('#funds/')?decodeURIComponent(h.slice(7)):'');
  if(pg==='compare') renderCompare(h.startsWith('#compare/')?decodeURIComponent(h.slice(9)):'');
  if(pg==='reports') loadReports();
  if(pg==='news') loadNews();
  if(pg==='stocks'||(pg==='home'&&WATCH.length)) loadScr();
  if(pg==='stock') renderStock(decodeURIComponent(h.slice(7)).toUpperCase());
  if(pg==='group'){ const sec=h.startsWith('#sector/'); renderGroup(sec?'sector':'ind', decodeURIComponent(h.slice(sec?8:5))); }
  if(h==='#screener'&&$('scD')) $('scD').open=true;
  CURPG=pg; document.body.dataset.pg=pg; if(pg==='stocks'&&HUB.stale){ HUB.stale=0; renderHub(); } if(pg==='stocks'){ try{ hubUrlWrite(); }catch(e){} }
  if(el && el.classList.contains('fold')) el.classList.add('open');
  if(el && pg!=='legal' && pg!=='market' && pg!=='reports') requestAnimationFrame(()=>el.scrollIntoView());
  else window.scrollTo(0,0);
  try{ applyGate(); }catch(e){}
  setNavH();
}
window.addEventListener('hashchange',route);
/* "/" from anywhere (outside a text field) puts the cursor in the stock search */
document.addEventListener('keydown',e=>{ if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey) return; const tg=e.target; if(tg&&(/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)||tg.isContentEditable)) return; const q=$('gq'); if(q&&q.offsetParent){ e.preventDefault(); q.focus(); q.select(); } });
/* light / dark theme: saved in this browser; charts drawn in JS read it when they draw, so the page is drawn again */
function thSet(light){ const d=document.documentElement; d.classList.toggle('light',light); try{ localStorage.setItem('theme',light?'light':'dark'); }catch(e){} const m=document.querySelector('meta[name="theme-color"]'); if(m) m.content=light?'#f6f7f9':'#0c0d10'; try{ route(); }catch(e){} try{ ocEach(ocDraw); }catch(e){} }
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('#thBtn')) thSet(!document.documentElement.classList.contains('light')); });
/* phones: the "more" sheet of the bottom bar (reports, news, compare, my list, funds, light / dark) */
function moreClose(){ const sh=$('moreSheet'), b=$('bnMore'); if(!sh||sh.hidden) return; sh.hidden=true; $('moreBg').classList.remove('on'); if(b) b.setAttribute('aria-expanded','false'); }
document.addEventListener('click',e=>{ if(!e.target.closest) return; const sh=$('moreSheet'); if(!sh) return;
  if(e.target.closest('#bnMore')){ if(sh.hidden){ sh.hidden=false; $('moreBg').classList.add('on'); $('bnMore').setAttribute('aria-expanded','true'); const l=document.documentElement.classList.contains('light'); $('moreTheme').querySelector('span').textContent=l?'מצב כהה':'מצב בהיר'; const f=sh.querySelector('a'); if(f) f.focus(); } else moreClose(); return; }
  if(e.target.closest('#moreTheme')){ moreClose(); thSet(!document.documentElement.classList.contains('light')); return; }
  if(e.target.closest('#moreBg')||e.target.closest('#moreSheet a')) moreClose(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') moreClose(); });
/* home movers on touch screens: the first tap floats the reason, a tap on the open card goes to the stock */
document.addEventListener('click',e=>{ const r=e.target.closest&&e.target.closest('#hmvList a.hmr');
  if(matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  document.querySelectorAll('#hmvList a.hmr.pop').forEach(x=>{ if(x!==r) x.classList.remove('pop'); });
  if(r&&!r.classList.contains('pop')){ e.preventDefault(); r.classList.add('pop'); } },true);
/* gap list "N": float the news item. Desktop: hover shows it, a click opens the source. Touch: the first tap shows it with a link to the source */
(()=>{ let B=null; const box=()=>B||(B=Object.assign(document.createElement('div'),{id:'mlnb'}),document.body.appendChild(B),B), fine=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
  const show=(a,tap)=>{ const b=box(); b.innerHTML=`${esc(a.dataset.nt||'')}${a.dataset.nb?`<small>${esc(a.dataset.nb)}</small>`:''}<a href="${esc(a.href)}" target="_blank" rel="noopener">לידיעה ←</a>`; b.classList.add('on'); b.classList.toggle('tap',!!tap); b._a=a;
    const r=a.getBoundingClientRect(), w=b.offsetWidth, h=b.offsetHeight; b.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px'; b.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-6):r.bottom+6)+'px'; };
  const hide=()=>{ if(B){ B.classList.remove('on'); B._a=null; } };
  document.addEventListener('mouseover',e=>{ if(!fine()) return; const a=e.target.closest&&e.target.closest('a.mlnw'); if(a) show(a,false); else if(B&&B._a&&!B.classList.contains('tap')) hide(); });
  document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('a.mlnw'); if(a&&!fine()){ e.preventDefault(); if(B&&B._a===a&&B.classList.contains('on')) hide(); else show(a,true); return; } if(!(e.target.closest&&e.target.closest('#mlnb'))) hide(); },true);
  addEventListener('scroll',()=>{ if(B&&B.classList.contains('on')) hide(); },{passive:true,capture:true}); })();
/* phones, home page: the brief shows a headline and one line; a tap opens the rest */
document.addEventListener('click',e=>{ const li=e.target.closest&&e.target.closest('#briefList li'); if(li&&!e.target.closest('a')) li.classList.toggle('open'); });
try{ if(document.documentElement.classList.contains('light')){ const m=document.querySelector('meta[name="theme-color"]'); if(m) m.content='#f6f7f9'; } }catch(e){}
function setNavH(){ const n=$('navbar'); if(n) document.documentElement.style.setProperty('--navh', (SD_MQ.matches?44:n.offsetHeight)+'px'); }
/* ---------- desktop shell: side menu + top bar (CSS shows them from 1200px). The menu lists every page of the two areas (the same SUBNAV the tab row uses);
   the search box, the account button, the theme button and the alerts bell are the same elements as on phones, moved into the top bar and back, so their behaviour is one code path ---------- */
const SD_MQ=matchMedia('(min-width:1200px)');
const SD_IC={'#':'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>','#breadth':'<path d="M5 20v-9M10 20V5M15 20v-7M20 20V8"/>',
  '#sectors':'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  '#macro':'<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>','#upcoming':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  '#page/news':'<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5"/>','#stocksHub':'<path d="M3 5h18l-7 8v6l-4-2v-4z"/>','#mlead':'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  '#gaps':'<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>','#compare':'<path d="M3 15l5-5 4 3 9-9"/><path d="M3 20l6-3 5 1 7-5" opacity=".55"/>','#reports':'<path d="M7 3h8l4 4v14H7z"/><path d="M10 12h6M10 16h6"/>','#funds':'<path d="M3 10 12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
  '#spxEarn':'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.6A9 9 0 0 1 20.4 9H15z"/>','#evidence':'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>','#watch':'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'};
function renderSide(navp,NS){ const el=$('sdbN'); if(!el) return; const cur=o=>o?' class="on" aria-current="page"':'', a=(hh,l,o)=>`<a href="${hh}"${cur(o)}><svg viewBox="0 0 24 24" aria-hidden="true">${SD_IC[hh]||''}</svg><span>${l}</span></a>`, li=([hh,l,on])=>a(hh,l,on(NS));
  el.innerHTML=`${a('#','ראשי',navp==='home')}<p>שוק</p>${SUBNAV.market.map(li).join('')}<p>מניות</p>${SUBNAV.stocks.map(li).join('')}<p>מחקר</p>${SUBNAV.research.map(li).join('')}<p>אישי</p>${a('#watch','הרשימות שלי',NS.pg==='watch')}`; }
function sdPlace(){ const on=SD_MQ.matches, gs=document.querySelector('.gsearch'), put=(el,to)=>{ if(el&&to&&el.parentElement!==to) to.appendChild(el); };
  if(on){ put(gs,$('tpSr')); ['authBox','thBtn','bellBtn'].forEach(id=>put($(id),$('tpAu'))); }
  else { put(gs,document.querySelector('#navbar .nvrow')); const h=document.querySelector('header .top>div'); ['authBox','thBtn','bellBtn'].forEach(id=>{ const el=$(id); if(el&&el.closest('#tpAu')) h.appendChild(el); }); try{ window.phFit&&window.phFit(); }catch(e){} }   /* phones: the logo row takes the account button again */
  try{ setNavH(); }catch(e){} try{ renderTop(); }catch(e){} }
let TP_ST=['closed','הבורסה סגורה'];
const PH_MQ=matchMedia('(max-width:760px)');
function renderTop(){ const s=$('tpSt'), x=$('tpIx'), ph=$('phIx'); if(!s||!x) return; if(!SD_MQ.matches&&!PH_MQ.matches){ if(ph) ph.innerHTML=''; return; }
  let when=''; try{ when=LIVE&&LIVE.date?(mktOpen()?'לייב '+liveTm():'סגירת '+liveDay()):''; }catch(e){}
  s.className=TP_ST[0]; s.innerHTML=`<i></i><b>${TP_ST[1]}</b>${when?`<span>· <bdi>${esc(when)}</bdi></span>`:''}`;
  const I=(LIVE&&LIVE.idx)||{}, L=[['S&P 500','^GSPC','#stock/SPX'],['נאסד״ק','^IXIC','#stock/IXIC'],['ראסל 2000','^RUT','#stock/RUT'],['VIX','^VIX',''],['דולר DXY','DX-Y.NYB','#stock/DXY']];
  x.innerHTML=L.map(([n,k,h])=>{ const v=I[k]; if(!v||v[0]==null) return ''; const c=v[1], body=`<span>${n}</span><b dir="ltr">${(+v[0]).toLocaleString('en-US',{maximumFractionDigits:2})}</b>${c==null?'':`<em class="${c>=0?'up':'down'}" dir="ltr">${c>0?'+':''}${(+c).toFixed(2)}%</em>`}`; return h?`<a href="${h}">${body}</a>`:`<div>${body}</div>`; }).join('');
  if(ph) ph.innerHTML=PH_MQ.matches?`<span class="${TP_ST[0]}"><i></i>${TP_ST[1].replace('הבורסה ','')}</span>${x.innerHTML}`:''; }   /* phones: the same status and indexes as a strip that scrolls sideways */
PH_MQ.addEventListener&&PH_MQ.addEventListener('change',()=>{ try{ renderTop(); setNavH(); }catch(e){} });
SD_MQ.addEventListener&&SD_MQ.addEventListener('change',()=>{ sdPlace(); try{ renderNewsPage(); }catch(e){} });
try{ sdPlace(); }catch(e){}
window.addEventListener('resize',setNavH);

/* ---------- news ---------- */
let NEWS = [], newsP=null, NEWS_ALL=false;
const nKey=n=>(n.date||'')+'|'+(n.title||'');
function mergeNews(list){ const m=new Map((FALLBACK.news||[]).map(n=>[nKey(n),n])); (list||[]).forEach(n=>m.set(nKey(n),n)); FALLBACK.news=[...m.values()]; }
function loadNews(){
  if(newsP) return newsP;
  newsP=fetch('news.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(all=>{ if(!Array.isArray(all)) return; mergeNews(all); NEWS_ALL=true; sortNews(); renderNews(); }).catch(()=>{ newsP=null; });
  return newsP;
}
let NLIM=30;
function sortNews(){ NEWS=(FALLBACK.news||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))); }
sortNews();
function newsCard(n){ const [y,m,dd]=String(n.date).split('-');
  return `<article class="card"><div class="bar ${n.tone==='pos'?'pos':n.tone==='neg'?'neg':''}"></div><div><div class="tag">${esc(n.tag)} · ${+dd}.${+m}</div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>${n.url?`<div class="src">מקור: <a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.src||'לכתבה')}</a></div>`:''}</div></article>`; }
function renderNews(){
  $('newsLatest').innerHTML = NEWS.filter(n=>n.k!=='stock').slice(0,5).map(n=>{ const [y,m,dd]=String(n.date).split('-'); return `<a class="nrow" href="${esc(n.url||'#page/news')}" ${n.url?'target="_blank" rel="noopener"':''}><i class="${n.tone==='pos'?'pos':n.tone==='neg'?'neg':''}"></i><span><b>${esc(n.title)}</b><small>${esc(n.tag)} · ${+dd}.${+m}</small></span></a>`; }).join('');
  $('newsN').textContent = Math.max(NEWS.length, FALLBACK.newsN||0);
  const tags=[...new Set(NEWS.map(n=>n.tag))].sort((a,b)=>a.localeCompare(b,'he')), cur=$('ntag').value;
  $('ntag').innerHTML='<option value="">כל הנושאים</option>'+tags.map(x=>`<option${x===cur?' selected':''}>${esc(x)}</option>`).join('');
  renderNewsPage();
}
/* ---------- news page: main stories (headline + summary) and a dense list of stock headlines ---------- */
let NVIEW='all', NML=6, NSL=0; const N_MQ=matchMedia('(min-width:901px)');
const N_IC={flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',pct:'<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',chart:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',doc:'<path d="M7 3h8l4 4v14H7z"/><path d="M10 12h6M10 16h6"/>',bank:'<path d="M3 10 12 4l9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>'},
      N_COL={flag:'#ef4444',globe:'#f59e0b',pct:'#a855f7',bank:'#22b8cf',doc:'#2ea463',chart:'#5b8cff'};
function newsIcon(n){ const one=Array.isArray(n.t)&&n.t.length===1;
  if(one) return `<span class="sth">${mono(n.t[0])}</span>`;
  const g=(n.tag||'')+' '+(n.title||''), k=/טראמפ|ממשל|הבית הלבן/.test(g)?'flag':/גיאופול|סין|מלחמ|איראן|מכס/.test(g)?'globe':/ריבית|הפד|פרוטוקול/.test(g)?'pct':/מאקרו|אינפלצ|תעסוק|צמיחה|תמ״ג/.test(g)?'bank':/דוח|הנפק/.test(g)?'doc':'chart';
  return `<span class="sth ic" style="color:${N_COL[k]};background:${N_COL[k]}1f"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${N_IC[k]}</svg></span>`; }
function newsWhen(n){ const dd=n.tday||n.date, p=String(dd||'').split('-'), today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jerusalem'}); return (dd===today?'היום':p.length===3?`${+p[2]}.${+p[1]}`:'')+(n.time?' '+esc(n.time):''); }
const newsSrc=n=>n.url?`<a href="${esc(n.url)}" target="_blank" rel="noopener"><bdi>${esc(n.src||'למקור')}</bdi> ↗</a>`:`<bdi>${esc(n.src||'')}</bdi>`;
const newsTk=n=>(n.t||[]).slice(0,3).map(t=>STK_OK&&!stockIndex()[t]&&!CRYPTO[t]?`<span class="ntk">${esc(t)}</span>`:`<a class="ntk" href="#stock/${encodeURIComponent(t)}">${esc(t)}</a>`).join('');   /* no page for stocks outside the universe */
const newsBig=n=>`<article class="sa">${newsIcon(n)}<div><h3>${esc(n.title)}</h3>${n.body?`<p>${esc(n.body)}</p>`:''}<small>${newsWhen(n)} · ${newsSrc(n)} ${newsTk(n)}</small></div></article>`;
const newsLine=n=>{ const t=(n.t||[])[0]; return `<div class="sl">${t?`<a class="st" href="#stock/${encodeURIComponent(t)}" tabindex="-1" aria-hidden="true">${mono(t)}</a>`:`<span class="st">${newsIcon(n)}</span>`}<span class="sh" dir="rtl">${t?`<a href="#stock/${encodeURIComponent(t)}">${esc(n.title)}</a>`:esc(n.title)}</span><span class="ss">${newsWhen(n)} · ${newsSrc(n)}</span></div>`; };
function renderNewsPage(){
  const box=$('newsAll'); if(!box) return;
  const q=$('nq').value.trim().toLowerCase(), wide=N_MQ.matches, hit=n=>!q||`${n.tag} ${n.title} ${n.body} ${(n.t||[]).join(' ')}`.toLowerCase().includes(q);
  const all=NEWS.filter(hit), main=all.filter(n=>n.k!=='stock'), st=all.filter(n=>n.k==='stock'), ws=new Set((()=>{ try{ return wlAll(); }catch(e){ return []; } })()), wt=all.filter(n=>(n.t||[]).some(t=>ws.has(t)));
  const sl0=wide?22:9, more=(id,txt)=>`<button class="ewmore" id="${id}" style="display:block;margin:12px 0 0">${txt}</button>`, none='<div class="empty">לא נמצאו ידיעות.</div>';
  document.querySelectorAll('#nTabs button').forEach(b=>b.classList.toggle('on',b.dataset.nv===NVIEW));
  const tr=all.filter(n=>/טראמפ|ממשל|הבית הלבן|Trump/i.test((n.tag||'')+' '+(n.title||'')));
  if(NVIEW==='trump') box.innerHTML = tr.length?tr.slice(0,NML+9).map(newsBig).join('')+(tr.length>NML+9?more('nMoreM',`עוד ידיעות (${tr.length-NML-9})`):''):'<div class="empty">אין כרגע ידיעות על טראמפ והממשל.</div>';
  else if(NVIEW==='main') box.innerHTML = main.length?main.slice(0,NML+9).map(newsBig).join('')+(main.length>NML+9?more('nMoreM',`עוד ידיעות (${main.length-NML-9})`):''):none;
  else if(NVIEW==='stock') box.innerHTML = st.length?`<div class="slb">${st.slice(0,40+NSL).map(newsLine).join('')}</div>`+(st.length>40+NSL?more('nMoreS',`עוד כותרות (${st.length-40-NSL})`):''):none;
  else if(NVIEW==='watch') box.innerHTML = !ws.size?'<div class="empty">אין מניות ברשימת המעקב. אפשר להוסיף בעמוד המניות, או ללחוץ על "☆ מעקב" בדף של כל מניה.</div>':wt.length?`<div class="slb">${wt.slice(0,40+NSL).map(newsLine).join('')}</div>`+(wt.length>40+NSL?more('nMoreS',`עוד כותרות (${wt.length-40-NSL})`):''):'<div class="empty">אין ידיעות על המניות שבמעקב בימים האחרונים.</div>';
  else if(!q&&main.length) box.innerHTML=newsDesk(all,main,st);
  else box.innerHTML = !all.length?none:`<div class="sag"><div><div class="sah">ראשיות</div>${main.slice(0,NML).map(newsBig).join('')||none}${main.length>NML?more('nMoreM',`עוד ידיעות ראשיות (${main.length-NML})`):''}</div>
    <div><div class="sah">מניות · כותרות אחרונות</div><div class="slb">${st.slice(0,sl0+NSL).map(newsLine).join('')||none}</div>${st.length>sl0+NSL?more('nMoreS',`עוד כותרות (${st.length-sl0-NSL})`):''}</div></div>`;
}
/* desktop front page: one lead story with its summary, four more headlines on a time column, then a block per subject (three headlines each) and a side column
   (today's movers, stock headlines with the day's change, the week's earnings). Every item appears once. Phones keep the two lists above */
const ND_T=[['שוק ומאקרו','v:main',n=>/וול סטריט|מאקרו|נפט|סחורות|ריבית|אג״ח|הפד|אינפלציה|תעסוקה/.test(n.tag||'')],['טראמפ וממשל','v:trump',n=>/טראמפ|ממשל|הבית הלבן|Trump/i.test((n.tag||'')+' '+(n.title||''))],
  ['שבבים ו-AI','q:שבבים',n=>/שבבים|AI/.test(n.tag||'')],['דוחות','q:דוחות',n=>(n.tag||'')==='דוחות']];
const ndTitle=n=>n.url?`<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a>`:esc(n.title), ndMeta=n=>`<div class="nxm">${newsWhen(n)} · <bdi>${esc(n.src||'')}</bdi></div>`;
function newsDesk(all,main,st){ const lead=main[0], sec=main.slice(1,5), used=new Set([lead,...sec]);
  const blocks=ND_T.map(([name,go,f])=>{ const L=all.filter(n=>!used.has(n)&&f(n)).slice(0,3); if(!L.length) return ''; L.forEach(n=>used.add(n));
    return `<section class="nxt"><div class="nxh"><h3>${name}</h3><button type="button" data-ndgo="${go}">עוד ←</button></div><div class="nxg">${L.map(n=>`<article><h4>${ndTitle(n)}</h4>${ndMeta(n)}</article>`).join('')}</div></section>`; }).join('');
  newsDesk.st=st.filter(n=>!used.has(n)); const wide=SD_MQ.matches;   /* desktop: one side column. Narrower: the movers right after the lead, the rest of the side column at the end */
  return `<div class="nxw"><div><div class="nxl"><article class="nxa"><span class="nxk">${esc(lead.tag||'')}</span><h3>${ndTitle(lead)}</h3>${lead.body?`<p>${esc(lead.body)}</p>`:''}${ndMeta(lead)}</article>
    <div class="nxs">${sec.map(n=>`<article><time>${esc(n.time||'')}</time><div><span class="nxk">${esc(n.tag||'')}</span><h4>${ndTitle(n)}</h4><small><bdi>${esc(n.src||'')}</bdi></small></div></article>`).join('')}</div></div>${wide?'':`<div class="nxr" id="ndRail" data-part="mv">${newsRailHtml('mv')}</div>`}${blocks}${wide?'':`<div class="nxr" id="ndRail2" data-part="rest">${newsRailHtml('rest')}</div>`}</div>${wide?`<aside class="nxr" id="ndRail" data-part="all" aria-label="מזנקות, מניות בכותרות ודוחות השבוע">${newsRailHtml('all')}</aside>`:''}</div>`; }
function newsRailHtml(part){ const pc=v=>`<em class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${(+v).toFixed(2)}%</em>`, ix=(()=>{ try{ return stockIndex(); }catch(e){ return {}; } })(), lk=t=>STK_OK&&!ix[t]?`<span>${esc(t)}</span>`:`<a href="#stock/${encodeURIComponent(t)}">${esc(t)}</a>`;
  const m=FALLBACK.movers||{}, mv=[...(m.rows||[])].sort((a,b)=>b.p-a.p).slice(0,part==='all'?7:5), day=t=>{ const L=liveQ(t); return LIVE_R&&L&&L[1]!=null?L[1]:(ix[t]&&ix[t].r&&ix[t].r.d!=null?ix[t].r.d:null); };
  const st=(newsDesk.st||[]).filter(n=>(n.t||[])[0]).slice(0,5), days=((CAL||{}).days||[]).filter(d=>(d.items||[]).length).slice(0,5);
  const A=mv.length?`<section><h3>${m.pre?'מזנקות במסחר המקדים':'מזנקות'}<small>${esc(String(m.asOf||''))}</small></h3><div class="nxv">${mv.map(r=>`<a href="#stock/${encodeURIComponent(r.t)}"><b>${esc(r.t)}</b><span>${esc(r.n||'')}</span>${pc(r.p)}</a>`).join('')}</div></section>`:'',
    B=(st.length?`<section><h3>מניות בכותרות</h3>${st.map(n=>{ const t=n.t[0], d=day(t); return `<div class="nxn"><div>${lk(t)}${d==null?'':pc(d)}</div><p>${ndTitle(n)}</p></div>`; }).join('')}</section>`:'')+
    (days.length?`<section><h3>דוחות השבוע<small><a href="#upcoming">ללוח ←</a></small></h3>${days.map(d=>`<div class="nxc"><span>${esc(d.d)}</span><b>${d.items.slice(0,4).map(i=>lk(i.t)).join('')}</b></div>`).join('')}</section>`:'');
  return part==='mv'?A:part==='rest'?B:A+B; }
function newsRail(){ ['ndRail','ndRail2'].forEach(id=>{ const el=$(id); if(el&&el.isConnected) el.innerHTML=newsRailHtml(el.dataset.part||'all'); }); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-ndgo]'); if(!b) return; const [k,v]=b.dataset.ndgo.split(':'); NML=6; NSL=0; if(k==='v'){ NVIEW=v; $('nq').value=''; } else { $('nq').value=v; } renderNewsPage(); try{ scrollTo({top:0}); }catch(x){} });
$('nq').addEventListener('input',()=>{ NML=6; NSL=0; renderNewsPage(); });
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('#nTabs button'); if(b){ NVIEW=b.dataset.nv; NML=6; NSL=0; renderNewsPage(); return; }
  if(e.target.id==='nMoreM'){ NML+=10; renderNewsPage(); } else if(e.target.id==='nMoreS'){ NSL+=40; renderNewsPage(); } });
N_MQ.addEventListener&&N_MQ.addEventListener('change',()=>{ try{ renderNewsPage(); }catch(e){} });

/* ---------- stock universe (stocks.json, loaded once in the background) ---------- */
const SEC_HE={"Technology":"טכנולוגיה","Healthcare":"בריאות","Financial Services":"פיננסים","Consumer Cyclical":"צריכה מחזורית","Consumer Defensive":"צריכה בסיסית","Industrials":"תעשייה","Energy":"אנרגיה","Basic Materials":"חומרי גלם","Real Estate":"נדל״ן","Utilities":"תשתיות","Communication Services":"תקשורת"};
let STOCKIX=null, HE={}, stkP=null, STK_OK=false;
function loadStocks(force){
  if(stkP && !force) return stkP;
  stkP = fetch('stocks.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{
    if(!d||!d.stocks) throw new Error('stocks');
    FALLBACK.themes.stocks=d.stocks; FALLBACK.themes.ex=d.ex||{};
    if(THEMES && THEMES!==FALLBACK.themes){ THEMES.stocks=d.stocks; THEMES.ex=d.ex||{}; }
    HE=d.he||{}; STOCKIX=null; STK_OK=true; onStocks();
  }).catch(()=>{ stkP=null; if(!STK_OK&&(loadStocks.n=(loadStocks.n||0)+1)<=4) setTimeout(()=>{ if(!STK_OK) loadStocks(); },2000*loadStocks.n); });   /* a failed download (network, a deploy in progress) is tried again: without the list no stock has a link or a daily change */
  return stkP;
}
function onStocks(){
  try{ renderTop(); }catch(e){} try{ liveAgg(); }catch(e){} try{ renderSec(); }catch(e){} try{ renderThemes(); }catch(e){} try{ renderYtd(); }catch(e){} try{ if(CURPG==='research'&&XSUB==='etfs') renderEtfs(); }catch(e){} try{ if(CURPG==='research'&&XSUB==='mlead'&&ML) renderMlead(); }catch(e){}   /* the names arrive with the stock list */
  try{ const b=document.querySelector('#gtabs button.on'); renderG(b?b.dataset.t:'all'); }catch(e){}
  renderHub(); try{ renderAgenda(); }catch(e){} try{ renderWatch(); }catch(e){} try{ renderScr(); }catch(e){} if($('gq')===document.activeElement && $('gq').value) gqRender();
}
function stockIndex(){
  if(STOCKIX) return STOCKIX; const ix={};
  let T; try{ T=THEMES; }catch(e){ T=FALLBACK.themes; } T=T||{}; const he={}; (T.rows||[]).forEach(r=>he[r.en]=r.n);
  Object.entries(T.stocks||{}).forEach(([ind,lst])=>lst.forEach(s=>{ ix[s[0]]={t:s[0],co:s[1],cap:s[2],r:typeof s[3]==='object'?s[3]:null,ind,indHe:he[ind]||'',sec:(T.indSector||{})[ind]||'',ex:(T.ex||{})[s[0]]||''}; }));
  (REPORTS||[]).forEach(r=>{ if(!ix[r.t]) ix[r.t]={t:r.t,co:r.co,cap:'',r:null,ind:'',indHe:'',sec:'',secHe:r.sector,ex:''}; });
  if(STK_OK){ STOCKIX=ix; try{ if(LIVE) liveReturns(); }catch(e){} }   /* a rebuilt index (e.g. after the reports archive loads) gets the live-compounded returns again, not last night's */
  return ix;
}
function capNum(c){ const m=String(c||'').match(/([\d.]+)\s*([TBMK])?/i); if(!m) return 0; return +m[1]*({T:1e12,B:1e9,M:1e6,K:1e3}[(m[2]||'').toUpperCase()]||1); }
function heName(t){ return CRYPTO[t] ? CRYPTO[t].he : ''; }   /* company names are shown in English only (owner's choice); HE stays for search */
function secLine(t){ const s=stockIndex()[t]; if(!s) return ''; const sh=s.sec||''; const ih=s.ind||''; return (sh||ih)?`<small class="secl">${esc(sh)}${sh&&ih?' · ':''}${esc(ih)}</small>`:''; }

/* ---------- global stock search (Hebrew names, tickers, English names) ---------- */
/* crypto in the search: a light page with a live TradingView quote + chart (not part of the stock universe, the tables or the screener) */
const CRYPTO={
  'BTC-USD':{t:'BTC-USD',sym:'BTC',co:'Bitcoin',he:'ביטקוין',tv:'BITSTAMP:BTCUSD',kw:['btc','bitcoin','ביטקוין','ביטקון','קריפטו'],rel:['IBIT','MSTR','COIN','MARA','RIOT','HOOD'],
    about:'ביטקוין הוא המטבע הדיגיטלי הראשון והגדול בעולם. הוא הושק ב-2009, אינו מנוהל בידי מדינה או חברה, וכמות המטבעות שלו מוגבלת ל-21 מיליון. המסחר בו פעיל 24 שעות ביממה, 7 ימים בשבוע, ולכן המחיר זז גם כשוול סטריט סגורה. בארה״ב אפשר להיחשף אליו גם דרך קרנות סל שמחזיקות ביטקוין ודרך מניות של חברות שמחזיקות או כורות אותו.'},
  'ETH-USD':{t:'ETH-USD',sym:'ETH',co:'Ethereum',he:'את׳ריום',tv:'BITSTAMP:ETHUSD',kw:['eth','ethereum','ether','איתריום','אתריום','את׳ריום',"את'ריום",'קריפטו'],rel:['ETHA','COIN','HOOD','BMNR','MSTR'],
    about:'את׳ריום היא רשת בלוקצ׳יין שעליה רצים חוזים חכמים ואפליקציות, והמטבע שלה (ETH) הוא המטבע הדיגיטלי השני בגודלו בעולם. המסחר בו פעיל 24 שעות ביממה, 7 ימים בשבוע. בארה״ב אפשר להיחשף אליו גם דרך קרנות סל שמחזיקות את המטבע ודרך מניות של חברות מתחום הקריפטו.'}
};
function cryptoHits(q){ const ql=q.trim().toLowerCase(); if(ql.length<2) return [];
  return Object.values(CRYPTO).filter(c=>c.kw.some(k=>k.startsWith(ql)||(ql.length>=3&&ql.startsWith(k)))).map(c=>({t:c.t,co:c.co,cap:'',sec:'',secHe:'מטבע קריפטו',crypto:1})); }
function cryptoPerf(t){ const C=FALLBACK.crypto||{}, r=(C.rows||{})[t]; if(!r) return '<div id="crPerf"></div>';
  const P=[['w','5D'],['m','1M'],['q','3M'],['h','6M'],['ytd','YTD'],['y','1Y']];
  return `<div id="crPerf"><h3 class="sph3">ביצועים</h3><div class="spperf">${P.map(([k,l])=>`<div><small>${l}</small><b class="num ${r[k]==null?'flat':r[k]>=0?'up':'down'}">${r[k]==null?'—':pct(r[k],1)}</b></div>`).join('')}</div><p class="legend">שינוי במחיר בדולר, לפי ימים קלנדריים (המסחר פעיל כל יום). עודכן ${esc(C.asOf||'')} · Yahoo Finance.</p></div>`; }
function renderCrypto(c){
  document.title=`${c.sym} – ${c.co} | Wallstreeter`;
  const ix=stockIndex(), rel=c.rel.filter(t=>ix[t]);
  $('spBody').innerHTML=`<div class="sphead">${mono(c.sym)}<div class="sphn"><h2 style="text-align:right">${esc(c.he)} <bdi style="color:var(--muted);font-weight:500;font-size:.75em">${esc(c.co)}</bdi></h2><div class="meta"><span class="tick" style="margin:0">${esc(c.sym)}</span> · מטבע קריפטו · נסחר 24/7 · מחיר בדולר</div></div>
      <div class="sphr"><div class="spday">${(()=>{ const r=((FALLBACK.crypto||{}).rows||{})[c.t]; return r?`<b class="sppx num">$${r.p>=1000?Math.round(r.p).toLocaleString('en-US'):r.p.toFixed(2)}</b>${r.d!=null?`<b class="spch ${r.d>=0?'up':'down'}">${pct(r.d,2)}</b>`:''}<small>${esc((FALLBACK.crypto||{}).asOf||'')}</small>`:''; })()}</div></div></div>
    ${cryptoPerf(c.t)}
    <div class="spchart" id="crCh" style="margin-top:14px"></div>
    <p class="spdesc">${esc(c.about)}</p>
    ${rel.length?`<h3 class="sph3">מניות שקשורות ל${esc(c.he)}</h3><div class="peers">${rel.map(t=>hubTile(t,ix[t].co,ix[t].r?ix[t].r.m:null,ix[t].cap?'$'+ix[t].cap:'')).join('')}</div><p class="legend">השינוי בחודש האחרון. הרשימה היא לצורך התמצאות בלבד ואינה המלצה.</p>`:''}
    <p class="legend">הגרף: <a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView</a> (בורסת Bitstamp). מידע בלבד, לא ייעוץ השקעות. מטבעות קריפטו תנודתיים במיוחד.</p>`;
  drawChart({t:c.sym,tv:c.tv},'D',$('crCh'));
}
/* ETFs in the search: symbol, Hebrew theme or English fund name; opens the fund's page */
function etfHits(q){ const ql=q.trim().toLowerCase(), Q=ql.toUpperCase(); if(!ql) return [];
  const T=[...((FALLBACK.etfs||{}).rows||[]).map(r=>r.t), ...((FALLBACK.sectors||{}).rows||[]).map(r=>r.t).filter(Boolean), ...Object.keys(IDX_ETF), ...Object.keys(IDX_PG)], out=[];
  for(const t of T){ const E=etfAny(t); if(!E) continue; const en=etfEn(t,E), sc=t===Q?3:(Q.length>=2&&t.startsWith(Q))?2:(ql.length>=3&&(String(E.n).toLowerCase().includes(ql)||en.toLowerCase().includes(ql)||(IDX_PG[t]&&E.kind==='ix'&&IDX_PG[t].kw.some(k=>k.startsWith(ql)||ql.startsWith(k)))))?(E.kind==='ix'?2.5:1):0;
    if(sc) out.push([sc,{t,co:en||E.n,secHe:E.kind==='ix'?E.n:'קרן סל (ETF) · '+E.n,etf:1}]); }
  return out.sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]); }
function searchStocks(q){
  q=q.trim(); if(!q) return [];
  const ix=stockIndex(), Q=q.toUpperCase().replace(/\s+/g,''), ql=q.toLowerCase(), out=[];
  for(const s of Object.values(ix)){
    const he=HE[s.t]||'', co=(s.co||'').toLowerCase(); let sc=0;
    if(s.t===Q || s.t.replace('-','.')===Q) sc=100;
    else if(Q.length<=5 && s.t.startsWith(Q)) sc=70-s.t.length;
    else if(he && he.split(' ').some(w=>w.startsWith(q)||w===q)) sc=60;
    else if(he && q.length>=2 && he.includes(q)) sc=52;
    else if(co.startsWith(ql)) sc=50;
    else if(co.includes(' '+ql)) sc=40;
    else if(ql.length>=3 && co.includes(ql)) sc=30;
    if(sc) out.push([sc+Math.min(capNum(s.cap)/1e13,0.9), s]);
  }
  return [...cryptoHits(q), ...etfHits(q), ...out.sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1])].slice(0,8);
}
let gqSel=0, gqList=[];
function gqRender(){
  const q=$('gq').value, box=$('gqRes');
  if(!q.trim()){ box.classList.add('hidden'); return; }
  gqList=searchStocks(q); gqSel=0;
  box.innerHTML = gqList.length ? gqList.map((s,i)=>`<a href="#stock/${encodeURIComponent(s.t)}" role="option" class="${i===0?'sel':''}" data-i="${i}">${mono(s.t)}<span class="gt"><b><bdi>${esc(s.co)}</bdi></b><small>${heName(s.t)?esc(heName(s.t))+' · ':''}${esc(SEC_HE[s.sec]||s.secHe||'')}${s.cap?' · $'+esc(s.cap):''}</small></span><span class="gk">${esc(s.t)}</span></a>`).join('')
    : `<div class="gn">${STK_OK?'לא נמצאה מניה. באתר מוצגות רק חברות בשווי מעל מיליארד דולר ועם מחזור מסחר ממוצע של יותר מ-500 אלף מניות ביום.':'טוען את רשימת המניות…'}</div>`;
  box.classList.remove('hidden');
}
function gqGo(s){ if(!s) return; $('gq').value=''; $('gqRes').classList.add('hidden'); $('gq').blur(); if(s.etf){ location.hash='#stock/'+encodeURIComponent(s.t); return; } qvOpen(s.t); }
$('gq').addEventListener('focus',()=>{ loadStocks(); if($('gq').value) gqRender(); });
$('gq').addEventListener('input',gqRender);
$('gq').addEventListener('keydown',e=>{
  const items=[...$('gqRes').querySelectorAll('a')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(!items.length) return; gqSel=(gqSel+(e.key==='ArrowDown'?1:-1)+items.length)%items.length; items.forEach((a,i)=>a.classList.toggle('sel',i===gqSel)); }
  else if(e.key==='Enter'){ e.preventDefault(); const v=$('gq').value.trim(); if(gqList[gqSel]) gqGo(gqList[gqSel]); else if(/^[A-Za-z.\-]{1,6}$/.test(v)) gqGo({t:v.toUpperCase()}); }
  else if(e.key==='Escape'){ $('gqRes').classList.add('hidden'); $('gq').blur(); }
});
$('gqRes').addEventListener('mousedown',e=>e.preventDefault());
$('gqRes').addEventListener('click',e=>{ const a=e.target.closest('a'); if(a){ e.preventDefault(); gqGo(gqList[+a.dataset.i]); } });
$('gq').addEventListener('blur',()=>setTimeout(()=>$('gqRes').classList.add('hidden'),150));

/* ---------- stocks page hub ---------- */
function hubTile(t,co,ch,sub){ return `<a class="hubt" href="#stock/${encodeURIComponent(t)}" title="${esc(co)}${sub?' · '+esc(sub):''}">${mono(t)}<span class="ht"><b>${esc(t)}</b><small dir="auto">${esc(co)}</small></span>${ch==null?'':`<span class="hc ${ch>=0?'up':'down'}">${pct(ch,1)}</span>`}</a>`; }
/* the stocks table is rebuilt only while that page is open; live refreshes just mark it stale */
/* skeletons: grey shapes of the content while it loads (rows / a stock page / a chart) */
const skRows=(n,h)=>'<div class="skrows" role="status" aria-label="טוען">'+('<div class="sk" style="height:'+(h||44)+'px"></div>').repeat(n||6)+'</div>';
const SK_STOCK='<div class="skst" role="status" aria-label="טוען את דף המניה"><div class="skh"><div class="sk" style="width:46px;height:46px;border-radius:12px"></div><div style="flex:1"><div class="sk" style="height:24px;width:55%"></div><div class="sk" style="height:14px;width:35%;margin-top:8px"></div></div><div class="sk" style="height:38px;width:110px"></div></div><div class="sk" style="height:40px;margin-top:14px"></div><div class="skt">'+'<div class="sk" style="height:58px"></div>'.repeat(6)+'</div><div class="sk" style="height:220px;margin-top:14px"></div></div>';
const hubLazy=()=>{ if(CURPG==='stocks') renderHub(); else HUB.stale=1; };
const HUB={f:'all',sec:'',ind:'',sort:'cap',dir:-1,lim:40,tp:'q'};   /* tp: the period of the "strongest" preset (m = 1 month, q = 3 months, h = 6 months) */
const SEC_TK={'Technology':'XLK','Communication Services':'XLC','Consumer Cyclical':'XLY','Consumer Defensive':'XLP','Energy':'XLE','Financial Services':'XLF','Healthcare':'XLV','Industrials':'XLI','Real Estate':'XLRE','Basic Materials':'XLB','Utilities':'XLU'}, secTk=x=>SEC_TK[x]||x||'';   /* a sector shown as the ticker of its sector fund */
/* the screener's state lives in the address (#page/stocks?f=up&sec=Technology&sort=d&g=25…), so a scan can be shared, bookmarked and reopened. Only what differs from the default is written */
const HUB_SCK=['cap','per','pf','g','ga','pe','hi','ath','bp','rs','adr','m50','m200','dv','pat'];
function hubQuery(){ const q=new URLSearchParams(); if(HUB.f!=='all') q.set('f',HUB.f); if(HUB.f==='top'&&HUB.tp!=='q') q.set('tp',HUB.tp); if(HUB.sec) q.set('sec',HUB.sec); if(HUB.ind) q.set('ind',HUB.ind);
  if(HUB.sort!=='cap'||HUB.dir!==-1){ q.set('sort',HUB.sort); if(HUB.dir===1) q.set('dir','1'); }
  HUB_SCK.forEach(k=>{ if(SC[k]&&!(k==='per'&&SC.per==='m')) q.set(k,SC[k]); }); if(SC.er) q.set('er','1'); if(SC.ib) q.set('ib','1'); if(CF.length) q.set('cf',cfSer()); return q.toString(); }
function hubUrlWrite(){ if(CURPG!=='stocks') return; const h=location.hash; if(h!=='#page/stocks'&&!h.startsWith('#page/stocks?')) return;
  const q=hubQuery(), nh='#page/stocks'+(q?'?'+q:''); if(nh!==h){ try{ history.replaceState(history.state,'',nh); }catch(e){} } }   /* replaceState: no new history entry and no hashchange */
function hubUrlRead(h){ const i=h.indexOf('?'); if(i<0) return false; if(h.slice(i+1)===hubQuery()) return false;   /* the same state (e.g. back from a stock page): keep the list as it is */
  const q=new URLSearchParams(h.slice(i+1)), g=k=>(q.get(k)||'').slice(0,60);
  Object.assign(SC,{sec:'',cap:'',per:'m',pf:'',g:'',ga:'',pe:'',hi:'',ath:'',bp:'',rs:'',adr:'',m50:'',m200:'',dv:'',pat:'',ib:false,er:false});
  HUB.f=HUB_F.some(x=>x[0]===g('f'))?g('f'):'all'; HUB.tp=['m','q','h'].includes(g('tp'))?g('tp'):'q'; HUB.sec=g('sec'); HUB.ind=g('ind'); HUB.lim=40;
  const so=g('sort'); HUB.sort=/^[a-z0-9]{1,6}$/i.test(so)?so:'cap'; HUB.dir=g('dir')==='1'?1:-1;
  HUB_SCK.forEach(k=>{ const v=g(k), O=k==='per'?PER:SC_OPT[k]; if(v&&O&&O.some(o=>String(o[0])===v)) SC[k]=v; });   /* only values the form really has */
  SC.er=g('er')==='1'; SC.ib=g('ib')==='1'; cfParse((q.get('cf')||'').slice(0,300)); try{ renderCfRow(); }catch(_){} return true; }
/* ---------- screener: saved scans. A scan is the whole state of the screener (preset, sector, industry, filters, sort) under a name.
   Kept in this browser only (hubSv), up to 20 ---------- */
let HSV=(()=>{ try{ const a=JSON.parse(localStorage.getItem('hubSv')||'[]'); return Array.isArray(a)?a.filter(x=>x&&typeof x.n==='string'&&typeof x.q==='string').slice(0,20):[]; }catch(e){ return []; } })(), HSV_ED=0;
const hsvStore=()=>{ try{ localStorage.setItem('hubSv',JSON.stringify(HSV)); }catch(e){} };
function hsvName(){ const p=[], f=HUB_F.find(x=>x[0]===HUB.f); if(f&&HUB.f!=='all') p.push(f[1]+(HUB.f==='top'?' '+HUB_TPL[HUB.tp]:'')); if(HUB.sec) p.push(secTk(HUB.sec)); if(HUB.ind) p.push(HUB.ind);
  CF.forEach(c=>{ try{ const [k,v]=cfTxt(c); p.push(k+' '+v); }catch(e){} }); return (p.join(' · ')||'הסריקה שלי').slice(0,40); }
function renderHsv(){ const b=$('hubSv'); if(!b) return; const q=hubQuery(), cur=HSV.findIndex(x=>x.q===q);
  const h=(HSV.length?`<span class="hsvl">הסריקות שלי</span>`+HSV.map((x,i)=>`<span class="hsvc${i===cur?' on':''}"><button type="button" data-hsvgo="${i}" aria-pressed="${i===cur}">${esc(x.n)}</button><button type="button" class="hsvx" data-hsvdel="${i}" aria-label="מחיקת הסריקה ${esc(x.n)}">×</button></span>`).join(''):'')
   +(HSV_ED?`<form class="hsvf" id="hsvF"><input id="hsvIn" maxlength="40" value="${esc(hsvName())}" aria-label="שם לסריקה" autocomplete="off"><button type="submit">שמור</button><button type="button" data-hsvno>ביטול</button></form>`
     :q&&cur<0?`<button type="button" class="hsvb" data-hsvadd title="שומר את הכפתור, הסקטור, המסננים והמיון בשם, בדפדפן הזה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>שמור סריקה</button>`:'');
  b.innerHTML=h; b.hidden=!h; }
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('#hubSv button'); if(!t) return;
  if(t.dataset.hsvadd!=null){ HSV_ED=1; renderHsv(); const i=$('hsvIn'); if(i){ i.focus(); i.select(); } return; }
  if(t.dataset.hsvno!=null){ HSV_ED=0; renderHsv(); return; }
  if(t.dataset.hsvdel!=null){ const x=HSV.splice(+t.dataset.hsvdel,1)[0]; hsvStore(); renderHsv(); if(x) toast(`הסריקה "${x.n}" נמחקה`); return; }
  if(t.dataset.hsvgo!=null){ const x=HSV[+t.dataset.hsvgo]; if(!x) return; HSV_ED=0;
    try{ if(hubUrlRead('#page/stocks?'+x.q)){ const hs=$('hubSec'); if(hs) hs.value=HUB.sec; try{ renderScr(); }catch(_){} } }catch(_){}
    if(HUB.f==='er'){ try{ loadScr().then(renderHub); }catch(_){} } renderHub(); } });
document.addEventListener('submit',e=>{ if(!e.target||e.target.id!=='hsvF') return; e.preventDefault(); const q=hubQuery(); if(!q){ HSV_ED=0; renderHsv(); return; }
  const n=(($('hsvIn')||{}).value||'').trim().slice(0,40)||hsvName(); HSV=HSV.filter(x=>x.n!==n&&x.q!==q); if(HSV.length>=20){ toast('אפשר לשמור עד 20 סריקות. מחק אחת כדי להוסיף'); return; }
  HSV.push({n,q}); hsvStore(); HSV_ED=0; renderHsv(); toast(`הסריקה "${n}" נשמרה`); });
/* ---------- screener: your own filters. "+" searches the parameters; a chip opens a small editor (above / below / between, or a moving average) ---------- */
const CFD={
  rs:{l:'RS (חוזק יחסי)',s:'RS',g:'טכני',u:'',v:r=>r.rs,pre:[70,80,90,95],q:'rs חוזק יחסי relative strength'},
  adr:{l:'ADR (טווח יומי ממוצע)',s:'ADR',g:'טכני',u:'%',v:r=>r.adr,pre:[3,4,5,7],q:'adr טווח תנודתיות'},
  ma:{l:'מחיר מול ממוצע נע',s:'ממוצע',g:'טכני',t:'ma',q:'ma sma ממוצע נע ממוצעים'},
  mx:{l:'ממוצע נע מעל ממוצע נע',s:'ממוצע מעל ממוצע',g:'טכני',t:'mx',q:'ma sma ממוצע מעל ממוצע חיתוך ממוצעים cross סדר ממוצעים'},
  hi:{l:'מרחק מהשיא השנתי',s:'משיא שנתי',g:'טכני',u:'%',v:r=>r.hi,pre:[-3,-5,-10,-25],q:'שיא 52 high'},
  ath:{l:'מרחק משיא כל הזמנים (ATH)',s:'מ-ATH',g:'טכני',u:'%',v:r=>r.ath,pre:[-1,-5,-10,-25],q:'ath שיא כל הזמנים'},
  d:{l:'שינוי יומי',s:'יומי',g:'ביצועים',u:'%',v:r=>r.d,pre:[3,5,10],q:'יומי היום 1d'},
  w:{l:'שינוי שבועי',s:'שבוע',g:'ביצועים',u:'%',v:r=>r.rr.w,pre:[5,10,20],q:'שבוע 1w'},
  m:{l:'שינוי חודשי',s:'חודש',g:'ביצועים',u:'%',v:r=>r.rr.m,pre:[10,20,50],q:'חודש 1m'},
  q:{l:'שינוי 3 חודשים',s:'3 חודשים',g:'ביצועים',u:'%',v:r=>r.rr.q,pre:[20,50,100],q:'3m רבעון'},
  h:{l:'שינוי 6 חודשים',s:'6 חודשים',g:'ביצועים',u:'%',v:r=>r.rr.h,pre:[30,50,80,100],q:'6m חצי שנה'},
  y:{l:'שינוי שנתי',s:'שנה',g:'ביצועים',u:'%',v:r=>r.rr.y,pre:[50,100],q:'שנה 1y'},
  ytd:{l:'מתחילת השנה',s:'YTD',g:'ביצועים',u:'%',v:r=>r.rr.ytd,pre:[25,50,100],q:'ytd מתחילת השנה'},
  cap:{l:'שווי שוק (מיליארד $)',s:'שווי שוק',g:'גודל ומחזור',u:'B',v:r=>r.cn?r.cn/1e9:null,pre:[2,10,50,200],q:'שווי שוק market cap'},
  dv:{l:'מחיר × ווליום ממוצע (מיליון $)',s:'מחיר×ווליום 3 חודשים',g:'גודל ומחזור',u:'M',v:r=>r.rr.dv,pre:[10,20,50,100],q:'מחזור ווליום volume dollar מחיר כפול ווליום price avg'},
  dv10:{l:'מחיר × ווליום ממוצע (מיליון $)',s:'מחיר×ווליום 10 ימים',g:'גודל ומחזור',u:'M',v:r=>r.rr.dv10,pre:[10,20,50,100],q:''},
  av:{l:'ווליום ממוצע (מיליון מניות)',s:'ווליום ממוצע 3 חודשים',g:'גודל ומחזור',u:'MS',v:r=>r.rr.av,pre:[0.5,1,2,5],q:'ווליום ממוצע avg volume מניות'},
  av10:{l:'ווליום ממוצע (מיליון מניות)',s:'ווליום ממוצע 10 ימים',g:'גודל ומחזור',u:'MS',v:r=>r.rr.av10,pre:[0.5,1,2,5],q:''},
  px:{l:'מחיר ($)',s:'מחיר',g:'גודל ומחזור',u:'$',v:r=>r.px,pre:[5,10,20,50],q:'מחיר price'},
  g:{l:'צמיחת הכנסות ברבעון',s:'צמיחת הכנסות',g:'יסודות',u:'%',v:r=>r.x.g,pre:[10,20,40],q:'צמיחה הכנסות growth revenue'},
  ga:{l:'צמיחת הכנסות שנתית',s:'צמיחה שנתית',g:'יסודות',u:'%',v:r=>r.x.ga,pre:[10,20,40],q:'צמיחה שנתית annual'},
  pe:{l:'מכפיל רווח (P/E)',s:'P/E',g:'יסודות',u:'',v:r=>r.x.pe,pre:[15,25,40],q:'מכפיל pe רווח'}
};
const CF_MA=[5,8,10,20,21,50,65,100,150,200];
const CF_PF=['d','w','m','q','h','y','ytd'], CF_PFL=[['d','יום'],['w','שבוע'],['m','חודש'],['q','3 חודשים'],['h','6 חודשים'],['ytd','YTD'],['y','שנה']];
const CF_GRP=[{keys:CF_PFL,l:'ביצועים (%)',s:'ביצועים',def:'h'},{keys:[['dv10','10 ימים'],['dv','3 חודשים']],l:'מחיר × ווליום ממוצע (מיליון $)',s:'מחיר×ווליום',def:'dv10'},{keys:[['av10','10 ימים'],['av','3 חודשים']],l:'ווליום ממוצע (מיליון מניות)',s:'ווליום ממוצע',def:'av10'}];
const cfGrp=k=>CF_GRP.find(g=>g.keys.some(x=>x[0]===k));
const cfHas=k=>Object.values(stockIndex()).some(s=>s.r&&s.r[k]!=null);   /* a period appears once the nightly data has it */   /* performance is one parameter: the period is chosen in its editor */
let CF=[];
let _cfMa=null; const cfMaOk=()=>_cfMa&&_cfMa.length>2?_cfMa:(_cfMa=CF_MA.filter(n=>Object.values(stockIndex()).some(s=>s.r&&s.r['a'+n]!=null)));   /* 20 / 150 appear once the nightly data has them */   /* [{k, op:'gt'|'lt'|'bt', a, b}] or {k:'ma', op:'above'|'below', n} */
const cfNum=v=>{ const n=parseFloat(String(v).replace(',','.')); return isFinite(n)?n:null; };
function cfPass(r){ for(const f of CF){ if(f.k==='mx'){ const va=r.rr['a'+f.a], vb=r.rr['a'+f.b]; if(va==null||vb==null||!(va<vb)) return false; continue; }   /* the data holds the price's distance from each average: the average the price is less far above is the higher one */
    if(f.k==='ma'){ const v=r.rr['a'+f.n]; if(v==null) return false; if(f.op==='above'?v<=0:v>=0) return false; continue; }
    const D=CFD[f.k]; if(!D) continue; const v=D.v(r); if(v==null) return false;
    if(f.op==='gt'&&v<f.a) return false; if(f.op==='lt'&&v>f.a) return false; if(f.op==='bt'&&(v<Math.min(f.a,f.b)||v>Math.max(f.a,f.b))) return false; } return true; }
function cfTxt(f){ if(f.k==='mx') return ['ממוצעים',`SMA ${f.a} > SMA ${f.b}`]; if(f.k==='ma') return [f.op==='above'?'מחיר מעל':'מחיר מתחת',`SMA ${f.n}`]; const G=cfGrp(f.k), D=G?{...CFD[f.k],s:G.s+' '+((G.keys.find(x=>x[0]===f.k)||[])[1]||'')}:CFD[f.k], u=D.u==='%'?'%':D.u==='$'?'':D.u==='MS'?'M':D.u?D.u:'', p=D.u==='$'?'$':D.u==='B'||D.u==='M'?'$':'', n=x=>p+x+u;
  return [D.s, f.op==='gt'?'> '+n(f.a):f.op==='lt'?'< '+n(f.a):n(f.a)+'–'+n(f.b)]; }
function cfSer(){ return CF.map(f=>f.k==='mx'?`mx.${f.a}.${f.b}`:f.k==='ma'?`ma.${f.op}.${f.n}`:[f.k,f.op,f.a,f.op==='bt'?f.b:''].filter(x=>x!=='').join('.')).join(','); }
function cfParse(t){ CF=[]; String(t||'').split(',').slice(0,12).forEach(x=>{ const p=x.split('.'); if(p[0]==='mx'){ if(CF_MA.includes(+p[1])&&CF_MA.includes(+p[2])&&+p[1]!==+p[2]) CF.push({k:'mx',a:+p[1],b:+p[2]}); return; } if(p[0]==='ma'){ if((p[1]==='above'||p[1]==='below')&&CF_MA.includes(+p[2])) CF.push({k:'ma',op:p[1],n:+p[2]}); return; }
  if(!CFD[p[0]]||!['gt','lt','bt'].includes(p[1])) return; const a=cfNum(p[2]), b=cfNum(p[3]); if(a==null||(p[1]==='bt'&&b==null)) return; CF.push({k:p[0],op:p[1],a,b:p[1]==='bt'?b:undefined}); }); }
function renderCfRow(){ const R=$('cfRow'); if(!R) return;
  R.innerHTML=CF.map((f,i)=>{ const [k,v]=cfTxt(f); return `<span class="cfc"><button type="button" class="cfe" data-cfe="${i}" aria-label="עריכת מסנן ${esc(k)} ${esc(v)}"><span class="k">${esc(k)}</span> <bdi class="v">${esc(v)}</bdi></button><button type="button" class="cfx" data-cfx="${i}" aria-label="הסרת מסנן ${esc(k)}">×</button></span>`; }).join('')
   +`<button type="button" class="cfp" data-cfp aria-label="הוספת מסנן" aria-haspopup="dialog">+<span class="cfpl">${CF.length?'':' מסנן'}</span></button>`
   +(CF.length>1?`<button type="button" class="cfclr" data-cfclr>נקה הכל</button>`:''); }
function cfPop(){ let p=$('cfPop'); if(!p){ p=document.createElement('div'); p.id='cfPop'; p.className='cfpop'; p.setAttribute('role','dialog'); document.body.appendChild(p); } return p; }
function cfClose(){ const p=$('cfPop'); if(p){ p.classList.remove('on'); p.innerHTML=''; } }
function cfPlace(p,anchor){ const b=anchor.getBoundingClientRect(), W=Math.min(320,innerWidth-16); p.style.width=W+'px';
  const x=innerWidth<=760?(innerWidth-W)/2:Math.max(8,Math.min(b.right-W,innerWidth-W-8)); p.style.left=x+'px'; p.style.top=(b.bottom+6)+'px'; p.classList.add('on');
  const h=p.getBoundingClientRect().height; if(b.bottom+6+h>innerHeight-8) p.style.top=Math.max(8,innerHeight-8-h)+'px'; }
function cfOpenList(anchor){ const p=cfPop(); p.onclick=null; p.onkeydown=null; p.setAttribute('aria-label','בחירת פרמטר');
  p.innerHTML=`<input class="cfs" type="search" placeholder="חיפוש: rs, adr, ממוצע…" aria-label="חיפוש פרמטר" autocomplete="off"><div class="cfl" role="listbox" aria-label="פרמטרים"></div>`;
  const L=p.querySelector('.cfl'), I=p.querySelector('.cfs');
  const draw=()=>{ const q=I.value.trim().toLowerCase(); let g='', h='';
    const seen=new Set(); Object.entries(CFD).map(([k,D])=>{ const G=cfGrp(k); if(!G) return [k,D]; if(seen.has(G)) return null; seen.add(G);
      const dk=G.keys.map(x=>x[0]).filter(x=>CF_PF.includes(x)||cfHas(x)); const k0=dk.includes(G.def)?G.def:dk[0]; if(!k0) return null;
      return [k0,{l:G.l,g:CFD[k0].g,q:G.keys.map(x=>CFD[x[0]].q).join(' ')+' ביצועים תשואה perf performance'}]; }).filter(Boolean).filter(([k,D])=>!q||(D.l+' '+D.q).toLowerCase().includes(q)).forEach(([k,D])=>{ if(D.g!==g){ g=D.g; h+=`<div class="cfg">${esc(g)}</div>`; } h+=`<button type="button" class="cfi" role="option" data-cfn="${k}">${esc(D.l)}</button>`; });
    L.innerHTML=h||'<div class="cfg">לא נמצא פרמטר</div>'; };
  I.addEventListener('input',draw); I.addEventListener('keydown',e=>{ if(e.key==='Enter'){ const b=L.querySelector('[data-cfn]'); if(b){ e.preventDefault(); e.stopPropagation(); b.click(); } } });   /* stop here: the same Enter must not also press "apply" in the editor that opens */
  draw(); cfPlace(p,anchor); if(matchMedia('(pointer:fine)').matches) I.focus(); }
function cfOpenEdit(i,k,anchor){ const p=cfPop(), G=cfGrp(k), isPf=!!G, D0=CFD[k], f=i>=0?CF[i]:k==='mx'?(M=>({k,a:M.includes(10)?10:M[0],b:M.includes(10)&&M.includes(20)?20:M[1]}))(cfMaOk()):(k==='ma'?{k,op:'above',n:50}:{k,op:'gt',a:D0.pre[Math.floor(D0.pre.length/2)]});
  const st={...f}; p.setAttribute('aria-label','הגדרת מסנן '+(G?G.l:D0.l));
  const draw=()=>{ const seg=(name,opts,cur)=>`<div class="cfo" role="group">${opts.map(([v,l])=>`<button type="button" data-${name}="${v}" aria-pressed="${String(cur)===String(v)}" class="${String(cur)===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
    const D=CFD[st.k]||D0;
    p.innerHTML=`<div class="cfh">${esc(G?G.l:D.l)}</div>`+(G?`<div class="cfpl2">טווח זמן</div>`+seg('cfpf',G.keys.filter(x=>CF_PF.includes(x[0])||x[0]===st.k||cfHas(x[0])),st.k):'')+(k==='mx'
      ? `<div class="cfpl2">הממוצע</div>`+seg('cfxa',cfMaOk().map(n=>[n,'SMA '+n]),st.a)+`<div class="cfpl2">נמצא מעל הממוצע</div>`+seg('cfxb',cfMaOk().map(n=>[n,'SMA '+n]),st.b)+(st.a===st.b?`<div class="cfpl2" style="color:var(--red)">צריך לבחור שני ממוצעים שונים</div>`:'')
      : k==='ma'
      ? seg('cfop',[['above','מעל'],['below','מתחת']],st.op)+seg('cfma',cfMaOk().map(n=>[n,'SMA '+n]),st.n)
      : seg('cfop',[['gt','מעל'],['lt','מתחת'],['bt','בין']],st.op)
        +`<div class="cfin"><input type="text" inputmode="decimal" data-cfa value="${st.a??''}" aria-label="ערך">${st.op==='bt'?`<span>עד</span><input type="text" inputmode="decimal" data-cfb value="${st.b??''}" aria-label="ערך עליון">`:''}${D.u?`<span class="u">${D.u==='B'?'מיליארד $':D.u==='M'?'מיליון $':D.u==='MS'?'מיליון מניות':esc(D.u)}</span>`:''}</div>`
        +`<div class="cfpre">${D.pre.map(v=>`<button type="button" data-cfv="${v}">${v}${D.u==='%'?'%':''}</button>`).join('')}</div>`)
      +`<div class="cfbt"><button type="button" class="cfok" data-cfok>החל</button>${i>=0?`<button type="button" class="cfdel" data-cfdel>הסר</button>`:''}</div>`;
    const A=p.querySelector('[data-cfa]'); if(A&&matchMedia('(pointer:fine)').matches){ A.focus(); A.select(); } };
  p.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; e.stopPropagation();
    const rd=()=>{ const A=p.querySelector('[data-cfa]'), B=p.querySelector('[data-cfb]'); if(A) st.a=cfNum(A.value); if(B) st.b=cfNum(B.value); };
    if(b.dataset.cfop){ rd(); st.op=b.dataset.cfop; if(st.op==='bt'&&st.b==null) st.b=st.a; draw(); return; }
    if(b.dataset.cfma){ st.n=+b.dataset.cfma; draw(); return; }
    if(b.dataset.cfxa){ st.a=+b.dataset.cfxa; draw(); return; } if(b.dataset.cfxb){ st.b=+b.dataset.cfxb; draw(); return; }
    if(b.dataset.cfpf){ rd(); st.k=b.dataset.cfpf; draw(); return; }
    if(b.dataset.cfv){ const A=p.querySelector('[data-cfa]'); if(A) A.value=b.dataset.cfv; return; }
    if(b.hasAttribute('data-cfdel')){ CF.splice(i,1); cfClose(); cfApply(); return; }
    if(b.hasAttribute('data-cfok')){ if(k==='mx'){ if(st.a===st.b) return; const nf={k,a:st.a,b:st.b}; if(i>=0) CF[i]=nf; else CF.push(nf); cfClose(); cfApply(); return; }
      rd(); if(k!=='ma'&&(st.a==null||(st.op==='bt'&&st.b==null))){ const A=p.querySelector('[data-cfa]'); if(A){ A.setAttribute('aria-invalid','true'); A.focus(); } return; }
      const nf=k==='ma'?{k,op:st.op,n:st.n}:{k:st.k,op:st.op,a:st.a,b:st.op==='bt'?st.b:undefined}; if(i>=0) CF[i]=nf; else CF.push(nf); cfClose(); cfApply(); } };
  p.onkeydown=e=>{ if(e.key==='Enter'&&e.target.matches('input')){ e.preventDefault(); const ok=p.querySelector('[data-cfok]'); if(ok) ok.click(); } };
  draw(); cfPlace(p,anchor); }
function cfApply(){ HUB.lim=40; renderCfRow(); renderHub(); }
document.addEventListener('click',e=>{ const t=e.target; if(!t.closest) return;
  const pl=t.closest('[data-cfp]'); if(pl){ e.stopPropagation(); cfOpenList(pl); return; }
  const n=t.closest('[data-cfn]'); if(n){ e.stopPropagation(); cfOpenEdit(-1,n.dataset.cfn,$('cfRow').querySelector('[data-cfp]')||n); return; }
  const ed=t.closest('[data-cfe]'); if(ed){ const i=+ed.dataset.cfe; cfOpenEdit(i,CF[i].k,ed); return; }
  const x=t.closest('[data-cfx]'); if(x){ CF.splice(+x.dataset.cfx,1); cfClose(); cfApply(); return; }
  if(t.closest('[data-cfclr]')){ CF=[]; cfClose(); cfApply(); return; }
  if(!t.closest('#cfPop')) cfClose(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('cfPop')&&$('cfPop').classList.contains('on')){ cfClose(); const b=$('cfRow')&&$('cfRow').querySelector('[data-cfp]'); if(b) b.focus(); } });
const HUB_F=[['all','הכל'],['big','ענקיות'],['up','זינקו היום'],['top','הכי חזקות'],['dbl','הכפילו ב-2026'],['hi','קרוב לשיא'],['ath','קרוב ל-ATH'],['rs','RS 90+'],['er','מדווחות השבוע']];
/* the "strongest" preset: the top 2% of all the site's stocks by the return of the chosen period (the cut is taken before any other filter) */
const HUB_TOP=.02, HUB_TPL={m:'1M',q:'3M',h:'6M'};
function hubTopCut(ix,k){ const v=Object.values(ix).filter(s=>s.cap&&s.r&&s.r[k]!=null).map(s=>s.r[k]).sort((a,b)=>b-a); return v.length?v[Math.max(0,Math.ceil(v.length*HUB_TOP)-1)]:null; }
function hubRows(){ const ix=stockIndex(), cut=HUB.f==='top'?hubTopCut(ix,HUB.tp):null, now=Date.now(), wk=new Date(now+7*864e5).toISOString().slice(0,10), td=new Date(now-864e5).toISOString().slice(0,10);
  return Object.values(ix).filter(s=>s.cap&&s.r).map(s=>{ const L=liveQ(s.t), d=L&&liveOn()?L[1]:s.r.d, x=(SCR||{})[s.t]||{};
    return {t:s.t,co:s.co,en:s.co,cap:s.cap,cn:capNum(s.cap),px:L?L[0]:null,d,m:s.r.m,q:s.r.q,h:s.r.h,ytd:s.r.ytd,rs:s.r.rs,hi:s.r.hi,ath:s.r.ath,adr:s.r.adr,sec:s.sec,ind:s.ind,e:x.e,g:x.g,ga:x.ga,pe:x.pe,x,rr:s.r}; })
   .filter(r=>{ if(HUB.sec&&r.sec!==HUB.sec) return false; if(HUB.ind&&r.ind!==HUB.ind) return false; if(!scPass(r)) return false; if(CF.length&&!cfPass(r)) return false; switch(HUB.f){
     case 'big': return r.cn>=2e11; case 'up': return r.d!=null&&r.d>=10; case 'dbl': return r.ytd!=null&&r.ytd>=100; case 'top': return cut!=null&&r[HUB.tp]!=null&&r[HUB.tp]>=cut;
     case 'hi': return r.hi!=null&&r.hi>=-5; case 'ath': return r.ath!=null&&r.ath>=-5; case 'rs': return r.rs!=null&&r.rs>=90; case 'er': return r.e&&r.e>=td&&r.e<=wk; default: return true; } }); }
/* ---------- screener as a grid of small candle charts (desktop only): the same stocks in the same order as the table, 9 at a time.
   Each card loads the stock's 5-year daily file when it scrolls into view; price axis on the right, moving averages 50 and 200 ---------- */
/* chart-grid settings: type (candles / bars / line), volume, and up to 4 moving averages, each with its period, colour, width and opacity (kept in this browser) */
const HUBG_MA0=()=>[{n:50,c:'#5b8cff',w:1.1,o:100,on:1},{n:200,c:'#f5b942',w:1.1,o:100,on:1}];
const hubGoFix=o=>{ o=o&&typeof o==='object'?o:{}; if(!Array.isArray(o.ma)){ const m=HUBG_MA0(); if('m50' in o) m[0].on=o.m50?1:0; if('m200' in o) m[1].on=o.m200?1:0; o.ma=m; }
  o.ma=o.ma.slice(0,4).map(m=>({n:Math.max(2,Math.min(400,Math.round(+m.n)||50)),c:/^#[0-9a-f]{6}$/i.test(m.c||'')?m.c:'#5b8cff',w:Math.max(.5,Math.min(4,+m.w||1.1)),o:Math.max(10,Math.min(100,Math.round(+m.o)||100)),k:m.k==='e'?'e':'s',on:m.on?1:0}));
  const hx=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:d;
  return {ty:['c','b','l'].includes(o.ty)?o.ty:'c',vol:o.vol?1:0,vu:hx(o.vu,'#2ea463'),vd:hx(o.vd,'#ef4444'),vo:Math.max(10,Math.min(100,Math.round(+o.vo)||40)),ma:o.ma}; };
const hubGoSave=()=>{ try{ localStorage.setItem('hubgo',JSON.stringify(HUBG.o)); }catch(_){} };
const HUBG={ip:0,o:(()=>{ try{ return hubGoFix(JSON.parse(localStorage.getItem('hubgo')||'{}')); }catch(e){ return hubGoFix({}); } })(), v:(()=>{ try{ return localStorage.getItem('hubv')||'t'; }catch(e){ return 't'; } })(), r:(()=>{ try{ return localStorage.getItem('hubgr')||'YTD'; }catch(e){ return 'YTD'; } })(), lim:9, io:null};
const HUBG_R=[['1M',21],['3M',63],['6M',126],['YTD',0],['1Y',252],['5Y',1260],['10Y',0]];
const HUBG_MQ=matchMedia('(min-width:901px)'), hubGOn=()=>HUBG.v==='g'&&HUBG_MQ.matches;
function hubGrid(){ const g=$('hubGrid'), t=$('hubTable'); if(!g||!t) return; const on=hubGOn();
  document.querySelectorAll('[data-hubv]').forEach(b=>{ const x=b.dataset.hubv===(on?'g':'t'); b.classList.toggle('on',x); b.setAttribute('aria-pressed',x); });
  g.classList.toggle('hidden',!on); t.classList.toggle('hidden',on); if(!on) return;
  const L=(HUB.rows||[]).slice(0,HUBG.lim);
  g.innerHTML=`<div class="hgbar"><span class="hgr" role="group" aria-label="טווח">${HUBG_R.map(([k])=>`<button type="button" data-hgr="${k}" class="${HUBG.r===k?'on':''}" aria-pressed="${HUBG.r===k}">${k}</button>`).join('')}</span><i class="hsp" aria-hidden="true"></i><span class="hgr hgty" role="group" aria-label="סוג הגרף">${[['c','נרות',OC_I.cnd],['b','ברים',OC_I.bar],['l','קו',OC_I.lin]].map(([k,l,ic])=>`<button type="button" data-hgty="${k}" class="${HUBG.o.ty===k?'on':''}" aria-pressed="${HUBG.o.ty===k}" title="${l}">${ic}<span>${l}</span></button>`).join('')}</span><i class="hsp" aria-hidden="true"></i><span class="hgiw"><button type="button" class="hgib${HUBG.ip?' on':''}" data-hgi aria-haspopup="dialog" aria-expanded="${!!HUBG.ip}">${OC_I.cfg}אינדיקטורים<b class="num">${HUBG.o.ma.filter(m=>m.on).length+(HUBG.o.vol?1:0)||''}</b><span class="car" aria-hidden="true">▾</span></button>${HUBG.ip?hubGiPanel():''}</span><span class="hgn">${Math.min(HUBG.lim,(HUB.rows||[]).length)} מתוך ${(HUB.rows||[]).length}</span></div>
    <div class="hgw">${L.map(r=>`<a class="hgc" href="#stock/${encodeURIComponent(r.t)}" data-hg="${esc(r.t)}"><span class="hgh"><b>${esc(r.t)}</b><small dir="auto">${esc(r.co||'')}</small><span class="hgp num"></span></span><span class="hgs"><span class="sk" style="height:100%"></span></span></a>`).join('')}</div>
    ${(HUB.rows||[]).length>HUBG.lim?`<button type="button" class="sxmore" data-hgm>עוד ${Math.min(9,HUB.rows.length-HUBG.lim)} מתוך ${HUB.rows.length-HUBG.lim} ↓</button>`:''}`;
  if(HUBG.io) HUBG.io.disconnect();
  HUBG.io=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; HUBG.io.unobserve(e.target); const t=e.target.dataset.hg; ocEnsure(t).then(j=>hubGDraw(e.target,t,j)); }),{rootMargin:'300px'});
  g.querySelectorAll('.hgc').forEach(c=>HUBG.io.observe(c)); }
function hubGiPanel(){ const O=HUBG.o;
  return `<div class="hgip" role="dialog" aria-label="אינדיקטורים"><div class="hgih"><b>אינדיקטורים</b><button type="button" data-hgi class="hgix" aria-label="סגירה">×</button></div>
    <div class="hgig"><span></span><span>צבע</span><span>ימים</span><span>סוג</span><span>עובי</span><span>בהירות</span><span></span></div>
    ${O.ma.map((m,i)=>`<div class="hgig" data-i="${i}"><input type="checkbox" data-hgm2="on"${m.on?' checked':''} aria-label="הצגת ממוצע ${m.n}"><input type="color" data-hgm2="c" value="${m.c}" aria-label="צבע"><input type="number" data-hgm2="n" min="2" max="400" step="1" value="${m.n}" inputmode="numeric" aria-label="מספר הימים של הממוצע"><select data-hgm2="k" aria-label="סוג הממוצע"><option value="s"${m.k==="e"?"":" selected"}>SMA</option><option value="e"${m.k==="e"?" selected":""}>EMA</option></select><input type="number" data-hgm2="w" min="0.5" max="4" step="0.5" value="${m.w}" inputmode="decimal" aria-label="עובי הקו"><span class="hgpc"><input type="number" data-hgm2="o" min="10" max="100" step="10" value="${m.o}" inputmode="numeric" aria-label="בהירות באחוזים"><i>%</i></span><button type="button" data-hgmdel="${i}" aria-label="מחיקת ממוצע ${m.n}">×</button></div>`).join('')}
    ${O.ma.length<4?'<button type="button" class="hgia" data-hgmadd>+ הוסף ממוצע</button>':''}
    <div class="hgiv"><label><input type="checkbox" data-hgvol${O.vol?' checked':''}> ווליום</label><span class="hgvc"><input type="color" data-hgv="vu" value="${O.vu}" aria-label="צבע ווליום ביום עולה"><small>עולה</small><input type="color" data-hgv="vd" value="${O.vd}" aria-label="צבע ווליום ביום יורד"><small>יורד</small><span class="hgpc"><input type="number" data-hgv="vo" min="10" max="100" step="10" value="${O.vo}" inputmode="numeric" aria-label="בהירות הווליום באחוזים"><i>%</i></span></span></div><p class="hgin">הממוצעים מחושבים על מחירי הסגירה. ציר הווליום במספר מניות.</p></div>`; }
/* redraw the charts already on screen (settings changed) without rebuilding the toolbar, so the panel stays open */
function hubGRedraw(){ document.querySelectorAll('#hubGrid .hgc, .hgw .hgc').forEach(c=>{ if(!c.querySelector('.hgs svg')) return; const t=c.dataset.hg; ocEnsure(t).then(j=>hubGDraw(c,t,j)); }); const b=document.querySelector('.hgib b'); if(b) b.textContent=HUBG.o.ma.filter(m=>m.on).length+(HUBG.o.vol?1:0)||''; }
function hubGDraw(card,t,j){ const box=card.querySelector('.hgs'); if(!box) return;
  if(!j||!j.d||j.d.length<5){ box.innerHTML='<span class="hge">אין נתוני גרף</span>'; return; }
  const n=j.d.length, cl=j.c, ma=k=>{ const o=new Array(n).fill(null); let s=0; for(let i=0;i<n;i++){ s+=cl[i]; if(i>=k) s-=cl[i-k]; if(i>=k-1) o[i]=s/k; } return o; }, ema=k=>{ const o=new Array(n).fill(null); if(n<k) return o; let s=0; for(let i=0;i<k;i++) s+=cl[i]; let v=s/k; o[k-1]=v; const a=2/(k+1); for(let i=k;i<n;i++){ v=cl[i]*a+v*(1-a); o[i]=v; } return o; }, MAS=HUBG.o.ma.filter(m=>m.on).map(m=>({...m,v:m.k==='e'?ema(m.n):ma(m.n)})), TY=HUBG.o.ty;
  /* the range: the last N sessions, or from the first session of the year; 5Y in weekly candles (one per 5 sessions) so the candles stay readable */
  const R=HUBG.r, y0=String(j.d[n-1]).slice(0,4); let a=R==='YTD'?Math.max(0,j.d.findIndex(d=>String(d).slice(0,4)===y0)):R==='10Y'?0:Math.max(0,n-(HUBG_R.find(x=>x[0]===R)||[0,126])[1]);
  let C=[]; const step=R==='10Y'?8:R==='5Y'?5:1;
  for(let i=a;i<n;i+=step){ const e=Math.min(n-1,i+step-1); let h=-1e9,l=1e9; for(let k=i;k<=e;k++){ if(j.h[k]>h) h=j.h[k]; if(j.l[k]<l) l=j.l[k]; } let v=0; for(let k=i;k<=e;k++) v+=(j.v&&j.v[k])||0; C.push({o:j.o[i],h,l,c:cl[e],ms:MAS.map(m=>m.v[e]),v,d:j.d[e]}); }
  const L=liveQ(t); if(L&&L[0]&&LIVE&&LIVE.date>String(j.d[n-1])&&liveOn()){ const p=L[0]; C.push({o:L[4]||p,h:Math.max(L[2]||p,p),l:Math.min(L[3]||p,p),c:p,ms:MAS.map(()=>null),v:0,d:LIVE.date}); }
  const W=Math.max(220,Math.round(box.clientWidth||300)), H=Math.max(120,Math.round(box.clientHeight||170)), AX=46, pt=6, VH=HUBG.o.vol?Math.round(H*.2):0, pb=16+VH, cw=(W-AX-4)/C.length;   /* VH: the volume strip under the candles */
  let lo=1e9,hi=-1e9; C.forEach(x=>{ if(TY==='l'){ lo=Math.min(lo,x.c); hi=Math.max(hi,x.c); } else { lo=Math.min(lo,x.l); hi=Math.max(hi,x.h); } });
  C.forEach(x=>{ x.ms.forEach(v=>{ if(v!=null){ lo=Math.min(lo,v); hi=Math.max(hi,v); } }); });
  const pad=(hi-lo)*0.04||1; lo-=pad; hi+=pad; const Y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo)), X=i=>2+cw*(i+0.5);
  /* price axis: 3-4 round levels */
  const rng=hi-lo, st=[0.01,0.02,0.05,0.1,0.2,0.25,0.5,1,2,2.5,5,10,20,25,50,100,200,250,500,1000,2000,5000].find(s=>rng/s<=6)||10000, f=v=>v>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(st<1?2:st<10&&v<100?1:0);
  const yl0=Y(C[C.length-1].c); let g=''; for(let v=Math.ceil(lo/st)*st; v<=hi; v+=st){ const y=Math.round(Y(v))+.5; g+=`<line x1="0" x2="${W-AX}" y1="${y}" y2="${y}" class="gl"/>`+(Math.abs(y-yl0)<16||y<pt+4||y>H-pb-2?'':`<text x="${W-AX+4}" y="${y+3.5}" class="ax">${f(v)}</text>`); }   /* a level next to the last-price tag is not labelled, so they do not overlap */
  /* time labels: years for 5Y, months otherwise */
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; let lx=-99;
  C.forEach((x,i)=>{ if(!i) return; const d=String(x.d), p=String(C[i-1].d), ny=d.slice(0,4)!==p.slice(0,4), nm=d.slice(5,7)!==p.slice(5,7); const lab=(R==='5Y'||R==='10Y')?(ny?d.slice(0,4):''):R==='1M'?'':nm?(ny?d.slice(0,4):MON[+d.slice(5,7)-1]):''; if(!lab) return; const xx=X(i); if(xx-lx<38||xx>W-AX-14) return; lx=xx; g+=`<text x="${xx.toFixed(1)}" y="${H-3}" class="ax${ny?' yr':''}" text-anchor="middle">${lab}</text>`; });
  const ml=(k,m)=>{ let d='',on=false; C.forEach((x,i)=>{ const v=x.ms[k]; if(v==null){ on=false; return; } d+=(on?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1); on=true; }); return d?`<path d="${d}" fill="none" stroke="${m.c}" stroke-width="${m.w}" opacity="${m.o/100}" stroke-linejoin="round"/>`:''; };
  for(let k=MAS.length-1;k>=0;k--) g+=ml(k,MAS[k]);
  if(VH){ const vm=Math.max(1,...C.map(x=>x.v||0)), bw0=Math.max(1,Math.min(7,cw*0.62)), O=HUBG.o, vf=v=>v>=1e9?(v/1e9).toFixed(1)+'B':v>=1e6?(v/1e6>=10?Math.round(v/1e6):(v/1e6).toFixed(1))+'M':Math.round(v/1e3)+'K';
    g+=C.map((x,i)=>x.v?`<rect x="${(X(i)-bw0/2).toFixed(1)}" y="${(H-16-x.v/vm*(VH-3)).toFixed(1)}" width="${bw0.toFixed(1)}" height="${(x.v/vm*(VH-3)).toFixed(1)}" fill="${x.c>=x.o?O.vu:O.vd}" opacity="${O.vo/100}"/>`:'').join('');
    /* volume axis: one round level (two when the strip is tall enough) */
    const p10=Math.pow(10,Math.floor(Math.log10(vm))), s1=[5,2.5,2,1].map(m=>m*p10).find(v=>v<=vm*0.92)||p10; [s1,s1/2].forEach((v,k)=>{ const y=H-16-v/vm*(VH-3); if(k&&v/vm*(VH-3)<13) return; g+=`<text x="${W-AX+5}" y="${(y+3.5).toFixed(1)}" class="ax">${vf(v)}</text>`; }); }
  const bw=Math.max(1,Math.min(7,cw*0.62));
  if(TY==='l') g+=`<path class="ln" d="${C.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x.c).toFixed(1)).join('')}" fill="none" stroke-width="1.5" stroke-linejoin="round"/>`;
  else if(TY==='b'){ const tk=Math.max(1.2,Math.min(5,cw*0.38)), sw=cw<3?1:1.3; g+=C.map((x,i)=>{ const col=x.c>=x.o?'#2ea463':'#ef4444', xx=X(i); return `<path d="M${xx.toFixed(1)} ${Y(x.h).toFixed(1)}V${Y(x.l).toFixed(1)}${cw>=3?`M${(xx-tk).toFixed(1)} ${Y(x.o).toFixed(1)}H${xx.toFixed(1)}M${xx.toFixed(1)} ${Y(x.c).toFixed(1)}H${(xx+tk).toFixed(1)}`:''}" stroke="${col}" stroke-width="${sw}" fill="none"/>`; }).join(''); }
  else g+=C.map((x,i)=>{ const up=x.c>=x.o, col=up?'#2ea463':'#ef4444', xx=X(i).toFixed(1); return `<line x1="${xx}" x2="${xx}" y1="${Y(x.h).toFixed(1)}" y2="${Y(x.l).toFixed(1)}" stroke="${col}" stroke-width="1"/><rect x="${(X(i)-bw/2).toFixed(1)}" y="${Y(Math.max(x.o,x.c)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,Math.abs(Y(x.o)-Y(x.c))).toFixed(1)}" fill="${col}"/>`; }).join('');
  const lc=C[C.length-1], ch=(lc.c/C[0].o-1)*100, upd=lc.c>=(C.length>1?C[C.length-2].c:lc.o), yl=Math.max(pt+7,Math.min(H-pb-7,Y(lc.c)));
  g+=`<line x1="0" x2="${W-AX}" y1="${Y(lc.c).toFixed(1)}" y2="${Y(lc.c).toFixed(1)}" stroke="${upd?'#2ea463':'#ef4444'}" stroke-dasharray="2 3" opacity=".7"/><rect x="${W-AX+1}" y="${(yl-8).toFixed(1)}" width="${AX-2}" height="16" rx="3" fill="${upd?'#16a34a':'#dc2626'}"/><text x="${W-AX/2}" y="${(yl+4).toFixed(1)}" class="lp" text-anchor="middle">${f(lc.c)}</text>`;
  box.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="גרף נרות של ${esc(t)}, ${R}">${g}</svg>`;
  const pe=card.querySelector('.hgp'); if(pe){ pe.textContent=(ch>=0?'+':'')+ch.toFixed(1)+'%'; pe.className='hgp num '+(ch>=0?'up':'down'); pe.title='שינוי בטווח '+R; } }
document.addEventListener('change',e=>{ const t=e.target; if(!t.closest||!t.closest('.hgip')) return;
  if(t.hasAttribute('data-hgvol')){ HUBG.o.vol=t.checked?1:0; hubGoSave(); hubGRedraw(); return; }
  if(t.dataset.hgv){ HUBG.o[t.dataset.hgv]=t.type==='number'?+t.value:t.value; HUBG.o=hubGoFix(HUBG.o); if(t.type==='number') t.value=HUBG.o.vo; hubGoSave(); hubGRedraw(); return; }
  const k=t.dataset.hgm2, row=t.closest('[data-i]'); if(!k||!row) return; const m=HUBG.o.ma[+row.dataset.i]; if(!m) return;
  m[k]=k==='on'?(t.checked?1:0):(k==='c'||k==='k')?t.value:+t.value; HUBG.o=hubGoFix(HUBG.o); const f=HUBG.o.ma[+row.dataset.i]; if(k!=='on'&&k!=='c'&&k!=='k') t.value=f[k]; hubGoSave(); hubGRedraw(); });
document.addEventListener('input',e=>{ const t=e.target; if(t.matches&&t.matches('.hgip input[type=color]')){ if(t.dataset.hgv){ HUBG.o[t.dataset.hgv]=t.value; hubGRedraw(); return; } const m=HUBG.o.ma[+t.closest('[data-i]').dataset.i]; if(m){ m.c=t.value; hubGRedraw(); } } });
/* phones: the screener's actions (Excel, copy, watch all) sit behind the ⋯ button */
document.addEventListener('click',e=>{ const m=e.target.closest&&e.target.closest('[data-sxm]'), a=document.querySelector('#stocksHub .sxa');
  if(m&&a){ const o=!a.classList.contains('mo'); a.classList.toggle('mo',o); m.setAttribute('aria-expanded',o); return; }
  if(a&&a.classList.contains('mo')&&!(e.target.closest&&e.target.closest('#stocksHub .sxa'))){ a.classList.remove('mo'); const b=a.querySelector('[data-sxm]'); if(b) b.setAttribute('aria-expanded','false'); }
  if(a&&e.target.closest&&e.target.closest('#stocksHub .sxa [data-hcsv],#stocksHub .sxa [data-hcopy],#stocksHub .sxa [data-hwall]')) setTimeout(()=>a.classList.remove('mo'),0); });
/* screener table: a small candle chart of the row's stock — on hover (desktop, after a short pause) or a tap (phones) */
const HPV={t:'',r:'6M',tm:0,hide:0};
function hpvEl(){ let p=$('hubPv'); if(!p){ p=document.createElement('div'); p.id='hubPv'; p.className='hpv'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','גרף מקדים'); document.body.appendChild(p);
  p.addEventListener('mouseenter',()=>clearTimeout(HPV.hide)); p.addEventListener('mouseleave',()=>hpvHide(150)); } return p; }
function hpvHide(ms){ clearTimeout(HPV.hide); HPV.hide=setTimeout(()=>{ const p=$('hubPv'); if(p) p.classList.remove('on'); HPV.t=''; },ms||0); }
function hpvDraw(){ const p=$('hubPv'), t=HPV.t; if(!p||!t) return; const card=p.querySelector('.hpc'); if(!card) return;
  ocEnsure(t).then(j=>{ if(HPV.t!==t) return; const r0=HUBG.r, o0=HUBG.o; HUBG.r=HPV.r; HUBG.o=hubGoFix({ty:'c',vol:1,ma:[{n:50,c:'#5b8cff',w:1.1,o:100,on:1}]}); try{ hubGDraw(card,t,j); }finally{ HUBG.r=r0; HUBG.o=o0; } }); }
function hpvShow(a,touch){ const t=decodeURIComponent((a.getAttribute('href')||'').split('/')[1]||''); if(!t) return; const p=hpvEl(), s=stockIndex()[t]||{}, r=s.r||{}, L=liveQ(t), d=L&&liveOn()?L[1]:r.d;
  HPV.t=t; clearTimeout(HPV.hide);
  p.innerHTML=`<div class="hpvh"><b>${esc(t)}</b><small dir="auto">${esc(s.co||s.n||'')}</small>${d!=null?`<span class="num ${d>=0?'up':'down'}">${pct(d,1)}</span>`:''}</div>
    <div class="hpc"><span class="hgs"><span class="sk" style="display:block;height:100%"></span></span></div>
    ${touch?`<a class="hpvgo" href="#stock/${encodeURIComponent(t)}">לכרטיס המניה ←</a>`:''}`;
  p.querySelector('.hpc').dataset.hg=t;
  /* place it beside the row: under it, or above when there is no room; on phones across the width */
  const b=a.getBoundingClientRect(), W=Math.min(360,innerWidth-16), H=240; p.style.width=W+'px';
  const x=touch?(innerWidth-W)/2:Math.max(8,Math.min(b.left+12,innerWidth-W-8)), y=b.bottom+6+H<innerHeight?b.bottom+6:Math.max(8,b.top-6-H);
  p.style.left=x+'px'; p.style.top=y+'px'; p.classList.add('on'); hpvDraw(); }
(()=>{ const fine=()=>matchMedia('(hover:hover) and (pointer:fine)').matches, row=e=>e.target.closest&&e.target.closest('#hubTable a[href^="#stock/"]');
  document.addEventListener('mouseover',e=>{ if(!fine()) return; const a=row(e); if(!a){ if(!(e.target.closest&&e.target.closest('#hubPv'))&&HPV.t) hpvHide(200); clearTimeout(HPV.tm); return; }
    if(HPV.t&&a.getAttribute('href')==='#stock/'+encodeURIComponent(HPV.t)){ clearTimeout(HPV.hide); return; }
    clearTimeout(HPV.tm); HPV.tm=setTimeout(()=>hpvShow(a,false),450); });
  /* phones: a short tap shows the preview; a tap on the same row again (or on "לכרטיס המניה") opens the stock */
  document.addEventListener('click',e=>{ const a=row(e);
    if(a&&!fine()){ const t=decodeURIComponent((a.getAttribute('href')||'').split('/')[1]||''); if(HPV.t!==t){ e.preventDefault(); e.stopPropagation(); hpvShow(a,true); return; } hpvHide(0); return; }
    if(!fine()&&HPV.t&&!(e.target.closest&&e.target.closest('#hubPv'))) hpvHide(0);
    if(e.target.closest&&e.target.closest('.hpvgo')) hpvHide(0); },true);
  addEventListener('scroll',()=>{ if(HPV.t) hpvHide(0); },{passive:true}); addEventListener('hashchange',()=>hpvHide(0));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&HPV.t) hpvHide(0); }); })();

document.addEventListener('click',e=>{ if(!e.target.closest) return;
  const v=e.target.closest('[data-hubv]'); if(v){ HUBG.v=v.dataset.hubv; try{ localStorage.setItem('hubv',HUBG.v); }catch(_){} HUBG.lim=9; hubGrid(); return; }
  const ty=e.target.closest('[data-hgty]'); if(ty){ HUBG.o.ty=ty.dataset.hgty; hubGoSave(); hubGrid(); return; }
  if(e.target.closest('[data-hgi]')){ HUBG.ip=HUBG.ip?0:1; hubGrid(); return; }
  if(e.target.closest('[data-hgmadd]')){ if(HUBG.o.ma.length<4){ const used=HUBG.o.ma.map(m=>m.n), n=[20,10,150,100,21].find(x=>!used.includes(x))||30, c=['#c084fc','#34d399','#f472b6','#94a3b8'][HUBG.o.ma.length%4]; HUBG.o.ma.push({n,c,w:1.1,o:100,on:1}); hubGoSave(); hubGrid(); } return; }
  const md=e.target.closest('[data-hgmdel]'); if(md){ HUBG.o.ma.splice(+md.dataset.hgmdel,1); hubGoSave(); hubGrid(); return; }
  if(HUBG.ip&&!e.target.closest('.hgiw')){ HUBG.ip=0; const pn=document.querySelector('.hgip'); if(pn) pn.remove(); const ib=document.querySelector('.hgib'); if(ib){ ib.classList.remove('on'); ib.setAttribute('aria-expanded','false'); } }
  const r=e.target.closest('[data-hgr]'); if(r){ HUBG.r=r.dataset.hgr; try{ localStorage.setItem('hubgr',HUBG.r); }catch(_){} hubGrid(); return; }
  if(e.target.closest('[data-hgm]')){ HUBG.lim+=9; hubGrid(); } });
HUBG_MQ.addEventListener&&HUBG_MQ.addEventListener('change',()=>{ try{ hubGrid(); }catch(e){} });
function renderHub(){ if($('cfRow')&&!$('cfRow').innerHTML) renderCfRow();
  const ix=stockIndex(), all=Object.values(ix).filter(s=>s.cap&&s.r); if(!$('hubTable')) return;
  $('hubN').innerHTML = all.length ? `${all.length.toLocaleString('en-US')} מניות${LIVE_R?' · '+liveStamp():(THEMES||{}).asOf?' · '+esc(String(THEMES.asOf)):''}` : '';
  if(!all.length) return;
  // summary
  let up=0,dn=0,u10=0,d10=0; all.forEach(s=>{ const L=liveQ(s.t), d=L&&liveOn()?L[1]:s.r.d; if(d==null) return; d>=0?up++:dn++; if(d>=10) u10++; if(d<=-10) d10++; });
  const br=((FALLBACK.breadth||{}).rows||[])[0]||{}, now=Date.now(), td=new Date(now-864e5).toISOString().slice(0,10), today=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}), wk=new Date(now+7*864e5).toISOString().slice(0,10);
  let erW=0,erT=0; Object.values(SCR||{}).forEach(x=>{ if(x.e&&x.e>=td&&x.e<=wk) erW++; if(x.e===today) erT++; });
  const box=(l,v,sub,c)=>`<div><small>${l}</small><b class="num ${c||''}">${v}</b>${sub?` <span>${sub}</span>`:''}</div>`;
  $('hubSum').innerHTML=box('עלו היום',up.toLocaleString('en-US'),`/ ירדו ${dn.toLocaleString('en-US')}`,'up')+(br.hi!=null?box('שיא 52 שבועות',br.hi,`שפל ${br.lo}`):'')+box('זינקו 10%+',u10,`צנחו ${d10}`)+(SCR?box('מדווחות השבוע',erW,`היום ${erT}`):'');
  // chips + sectors
  $('hubChips').innerHTML=HUB_F.filter(([k])=>k!=='ath'||HUB.f==='ath'||Object.values(stockIndex()).some(s=>s.r&&s.r.ath!=null)).map(([k,l])=>`<button data-hf="${k}" class="${HUB.f===k?'on':''}"${k==='top'?' title="2% המניות עם התשואה הגבוהה ביותר בתקופה, מתוך כל מניות האתר"':''}>${l}</button>`+(k==='top'&&HUB.f==='top'?`<span class="hxp" role="group" aria-label="תקופה">${Object.entries(HUB_TPL).map(([p,pl])=>`<button data-htp="${p}" class="${HUB.tp===p?'on':''}" aria-pressed="${HUB.tp===p}">${pl}</button>`).join('')}</span>`:'')).join('');
  $('hubTable').dataset.tp=HUB.f==='top'?HUB.tp:'';
  const sel=$('hubSec'); if(sel.options.length<2){ [...new Set(all.map(s=>s.sec).filter(Boolean))].sort().forEach(x=>{ const o=document.createElement('option'); o.value=x; o.textContent=x; sel.appendChild(o); }); }
  if(sel.value!==HUB.sec) sel.value=HUB.sec;
  // table
  const rows=hubRows(), k=HUB.sort, val=r=>k==='cap'?r.cn:k==='t'?r.t:(k in r?r[k]:(r.rr||{})[k]);
  rows.sort((a,b)=>{ const x=val(a), y=val(b); if(x==null) return 1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*HUB.dir; });
  const C=[['t','מניה'],['px','מחיר'],['d','1D'],['m','1M'],['q','3M'],['h','6M'],['ytd','YTD'],['rs','RS'],['adr','<bdi dir="ltr">ADR%</bdi>'],['cap','שווי שוק'],['g','צמיחה רבעונית'],['ga','צמיחה שנתית'],['pe','P/E'],['hi','מהשיא']];
  const pc=v=>v==null?'<span class="flat">—</span>':`<span class="${v>=0?'up':'down'}">${v>0?'+':''}${v.toFixed(1)}%</span>`;
  const head=`<div class="sxr sxhd">${C.map(([c,l])=>`<button data-hs="${c}" class="hx-${c}${HUB.sort===c?' on':''}">${l}${HUB.sort===c?(HUB.dir<0?' ▾':' ▴'):''}</button>`).join('')}</div>`;
  const body=rows.slice(0,HUB.lim).map(r=>`<a class="sxr" href="#stock/${encodeURIComponent(r.t)}"><span class="hx-t" title="${esc([r.co,r.sec,r.ind].filter(Boolean).join(' · '))}"><b>${esc(r.t)}</b>${patTags(r.rr,r.t)}<small dir="auto">${esc(r.co)}<span class="mcp"> · $${esc(r.cap)}</span></small><small class="ex" dir="ltr"><span class="mc num">$${esc(r.cap)} · </span>${r.sec?`<b class="stk">${esc(secTk(r.sec))}</b>`:''}${r.sec&&r.ind?'<i class="dt"> · </i>':''}<span class="ig">${esc(r.ind||'')}</span></small></span><span class="hx-px num">${r.px!=null?'$'+(r.px>=1000?Math.round(r.px).toLocaleString('en-US'):r.px.toFixed(2)):'—'}</span><span class="hx-d num">${pc(r.d)}</span><span class="hx-m num">${pc(r.m)}</span><span class="hx-q num">${pc(r.q)}</span><span class="hx-h num">${pc(r.h)}</span><span class="hx-ytd num">${pc(r.ytd)}</span><span class="hx-rs num ${r.rs>=80?'up':r.rs!=null&&r.rs<=20?'down':''}">${r.rs??'—'}</span><span class="hx-adr num">${r.adr!=null?r.adr.toFixed(1)+'%':'—'}</span><span class="hx-cap num">$${esc(r.cap)}</span><span class="hx-g num">${pc(r.g)}</span><span class="hx-ga num">${pc(r.ga)}</span><span class="hx-pe num">${r.pe!=null?r.pe.toFixed(1):'<span class="flat">—</span>'}</span><span class="hx-hi num">${r.hi==null?'<span class="flat">—</span>':`<span class="${r.hi>-5?'up':'flat'}">${r.hi.toFixed(0)}%</span>`}</span></a>`).join('');
  HUB.last=rows.map(r=>r.t); HUB.rows=rows; $('hubCnt').textContent=`${rows.length.toLocaleString('en-US')} מניות`;
  { const cnt=f=>{ const m={}; rows.forEach(r=>{ const k=f(r); if(k) m[k]=(m[k]||0)+1; }); return Object.entries(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])); }, S=cnt(r=>r.sec), I=cnt(r=>r.ind), mx=$('hubMix');
    if(mx){ const chip=(k,n,at,on,lbl,ti)=>`<button ${at}="${esc(k)}" class="${on?'on':''}" title="${esc(ti)}"><b>${esc(lbl)}</b> ${n}</button>`, open=mx.querySelector('details')&&mx.querySelector('details').open;
      mx.innerHTML=!rows.length?'':`<div class="mxr"><span class="mxl">סקטורים</span>${S.map(([k,n])=>chip(k,n,'data-hxs',HUB.sec===k,secTk(k),k+': '+n+' מניות. לחיצה מסננת לסקטור הזה')).join('')}</div>`+
        `<details class="mxi"${open||HUB.ind?' open':''}><summary>תעשיות (${I.length})</summary><div class="mxr">${I.map(([k,n])=>chip(k,n,'data-hxi',HUB.ind===k,k,k+': '+n+' מניות. לחיצה מסננת לתעשייה הזו')).join('')}</div></details>`; } }
  $('hubTable').innerHTML=rows.length?head+body+(rows.length>HUB.lim?`<button class="sxmore" data-hm>עוד ${Math.min(40,rows.length-HUB.lim)} מתוך ${rows.length-HUB.lim} ↓</button>`:''):'<div class="empty">אין מניות שמתאימות לסינון.</div>';
  try{ renderHsv(); }catch(e){}
  hubUrlWrite(); hubGrid();
}
document.addEventListener('click',e=>{ const tp=e.target.closest&&e.target.closest('[data-htp]'); if(tp){ HUB.tp=tp.dataset.htp; HUB.sort=HUB.tp; HUB.dir=-1; HUB.lim=40; renderHub(); return; }
  const f=e.target.closest&&e.target.closest('[data-hf]'); if(f){ HUB.f=f.dataset.hf; HUB.lim=40; if(HUB.f==='top'){ HUB.sort=HUB.tp; HUB.dir=-1; } else if(HUB.f==='up'){ HUB.sort='d'; HUB.dir=-1; } else if(HUB.f==='dbl'){ HUB.sort='ytd'; HUB.dir=-1; } else if(HUB.f==='rs'){ HUB.sort='rs'; HUB.dir=-1; } else if(HUB.f==='all'||HUB.f==='big'){ HUB.sort='cap'; HUB.dir=-1; } if(HUB.f==='er') loadScr().then(renderHub); renderHub(); return; }
  const h=e.target.closest&&e.target.closest('[data-hs]'); if(h){ const c=h.dataset.hs; if(HUB.sort===c) HUB.dir*=-1; else { HUB.sort=c; HUB.dir=c==='t'?1:-1; } renderHub(); return; }
  if(e.target.closest&&e.target.closest('[data-hm]')){ HUB.lim+=40; renderHub(); } });

/* copy the filtered tickers (comma separated, e.g. for a TradingView watchlist) / add them all to the watchlist */
function csvDownload(name,rows){ const q=v=>{ if(v==null) return ''; v=String(v); return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const blob=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}); const u=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); }
function exportHub(){ const R=HUB.rows||[]; if(!R.length){ toast('אין שורות לייצוא'); return; } const n1=v=>v==null?'':Math.round(v*10)/10;
  const H=['סימול','חברה','סקטור','מחיר $','שינוי 1D %','5D %','1M %','3M %','6M %','YTD %','1Y %','RS','ADR %','שווי שוק $M','צמיחת הכנסות רבעונית %','צמיחת הכנסות שנתית %','P/E','P/S','שולי רווח נקי %','מהשיא %','ממוצע 50','ממוצע 200','דוח הבא'];
  const out=[H].concat(R.map(r=>{ const x=r.x||{}, w=r.rr||{}; return [r.t,r.co,r.sec||'',r.px,n1(r.d),n1(w.w),n1(r.m),n1(w.q),n1(w.h),n1(r.ytd),n1(w.y),r.rs,n1(r.adr),r.cn!=null?Math.round(r.cn/1e6):'',n1(r.g),n1(r.ga),n1(r.pe),n1(x.ps),n1(x.nm),n1(r.hi),w.a50!=null?Math.round(w.a50*100)/100:'',w.a200!=null?Math.round(w.a200*100)/100:'',r.e||'']; }));
  csvDownload('wallstreeter-stocks-'+new Date().toISOString().slice(0,10)+'.csv',out); toast(`יוצאו ${R.length} שורות. פתח את הקובץ באקסל`); }
function exportFund(t){ const f=FUNDC[t]; if(!f||!f.q) return; const q=f.q, K=[['rev','הכנסות'],['gp','רווח גולמי'],['op','רווח תפעולי'],['opex','הוצאות תפעול'],['ni','רווח נקי'],['eps','EPS מדולל'],['fcf','תזרים חופשי'],['assets','נכסים'],['liab','התחייבויות']];
  const out=[['רבעון שהסתיים ב-'].concat(K.map(k=>k[1]+(k[0]==='eps'?' ($)':' ($)')))].concat(q.map((d,i)=>[d].concat(K.map(k=>{ const v=(f[k[0]]||[])[i]; return v==null?'':v; }))));
  csvDownload('wallstreeter-'+t+'-financials.csv',out); toast('הקובץ יוצא. פתח אותו באקסל'); }
function toast(msg){ let t=$('toast'); if(!t){ t=document.createElement('div'); t.id='toast'; t.setAttribute('role','status'); document.body.appendChild(t); } t.textContent=msg; t.classList.remove('act'); t.classList.add('on'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('on'),2200); }
document.addEventListener('click',async e=>{
  if(e.target.closest&&e.target.closest('[data-hcsv]')){ exportHub(); return; }
  const fc=e.target.closest&&e.target.closest('[data-fcsv]'); if(fc){ exportFund(fc.dataset.fcsv); return; }
  if(e.target.closest&&e.target.closest('[data-hcopy]')){ const L=HUB.last||[]; if(!L.length) return; const txt=L.join(',');
    clipAdd('מניות · '+((document.querySelector('#hubChips .on')||{}).textContent||'הכל')+(HUB.sec?' · '+HUB.sec:''),L); try{ await navigator.clipboard.writeText(txt); toast(`הועתקו ${L.length} סימולים ונשמרו ברשימות`); }catch(_){ prompt('העתק:',txt); } return; }
  if(e.target.closest&&e.target.closest('[data-hwall]')){ const L=(HUB.last||[]).filter(t=>!inWatch(t)); if(!L.length){ toast('כל המניות כבר במעקב'); return; }
    const room=60-WATCH.length; if(room<=0){ toast('רשימת המעקב מלאה (60 מניות)'); return; } const add=L.slice(0,room);
    if(L.length>room&&!confirm(`ברשימה יש מקום ל-${room} מניות. להוסיף את ${room} הראשונות?`)) return;
    WATCH=[...add,...WATCH].slice(0,60); saveWatch(); renderWatch(); toast(`נוספו ${add.length} מניות למעקב`); }
});
/* quick view: clicking a stock in the stocks table / screener / leaders / ETF holdings opens a large floating window over the list,
   with the rest of that list one arrow away (‹ › or the keyboard arrows) */
const QV={L:[],i:0,tab:'ch'};
function qvClose(){ const p=$('qv'); if(p) p.classList.remove('on'); const b=$('qvBg'); if(b) b.classList.remove('on'); document.body.classList.remove('qvon'); }
/* the stock card's financials: the last report, the last 4 quarters as a small table (each with its change from the same quarter a year before), the growth chart, and a link to everything */
async function qvFund(t,el,hasRc,det){ let f=FUNDC[t]; let eh=''; try{ eh=ehBlock(det)||''; }catch(_){}
  if(!f) try{ const r=await fetch('fund/'+encodeURIComponent(t)+'.json',{cache:'no-cache'}); if(r.ok){ f=await r.json(); FUNDC[t]=fundFix(t,f); } }catch(_){}
  if(!el.isConnected) return;
  if(!f||!f.q||!f.q.length){ el.innerHTML=eh+(eh?`<a class="q2fl" href="#stock/${encodeURIComponent(t)}">כל הדוחות והגרפים בדף המניה ←</a>`:hasRc?'':'<div class="empty">אין עדיין נתוני דוחות.</div>'); return; }
  const q=f.q, n=q.length, I=[...Array(Math.min(4,n)).keys()].map(k=>n-1-k), yo=(A,i)=>A&&A[i]!=null&&A[i-4]!=null&&A[i-4]!==0?(A[i]-A[i-4])/Math.abs(A[i-4])*100:null;
  const g=v=>v==null?'':`<small class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${Math.abs(v)>=1000?'>999':v.toFixed(0)}%</small>`, m=v=>v==null?'—':fmtBig(v), e=v=>v==null?'—':(v<0?'-$':'$')+Math.abs(v).toFixed(2);
  const mg=i=>f.op&&f.rev&&f.op[i]!=null&&f.rev[i]?(f.op[i]/f.rev[i]*100).toFixed(1)+'%':'—';
  const row=(l,cell)=>`<tr><th scope="row">${l}</th>${I.map(i=>`<td>${cell(i)}</td>`).join('')}</tr>`;
  el.innerHTML=eh?eh+(()=>{ try{ return growthChart(f)||''; }catch(_){ return ''; } })()+`<a class="q2fl" href="#stock/${encodeURIComponent(t)}">כל הדוחות והגרפים בדף המניה ←</a>`:`<h3 class="q2fh">4 הרבעונים האחרונים</h3><div class="q2ft"><table><thead><tr><th></th>${I.map(i=>`<th scope="col">${qLbl(q[i])}</th>`).join('')}</tr></thead><tbody>`
    +row('הכנסות',i=>`<b class="num">${m(f.rev&&f.rev[i])}</b>${g(yo(f.rev,i))}`)
    +row('רווח למניה (EPS)',i=>`<b class="num">${e(f.eps&&f.eps[i])}</b>${g(yo(f.eps,i))}`)
    +row('רווח נקי',i=>`<b class="num">${m(f.ni&&f.ni[i])}</b>${g(yo(f.ni,i))}`)
    +row('שולי רווח תפעולי',i=>`<b class="num">${mg(i)}</b>`)
    +row('תזרים חופשי',i=>`<b class="num">${m(f.fcf&&f.fcf[i])}</b>`)
    +`</tbody></table></div><p class="q2fn">השינוי באחוזים: מול אותו רבעון שנה קודם. מהדוחות לרשות ניירות הערך (SEC). מידע בלבד, לא ייעוץ השקעות.</p>`
    +(()=>{ try{ return growthChart(f)||''; }catch(_){ return ''; } })()
    +`<a class="q2fl" href="#stock/${encodeURIComponent(t)}">כל הדוחות והגרפים בדף המניה ←</a>`; }
function qvTab(k){ QV.tab=k; const p=$('qv'), t=QV.L[QV.i]; if(!p||!t) return;
  if(QV.etf){ qvTabEtf(k,t); return; }
  p.querySelectorAll('.qvtabs button').forEach(b=>b.classList.toggle('on',b.dataset.qt===k));
  const box=$('qvBody'); if(!box) return;
  if(k==='ch'){ box.innerHTML='<div class="qvoc"></div>'; ocMount(box.firstChild,t); box.insertAdjacentHTML('beforeend','<div class="cupq"></div>'); cupInto(box.querySelector('.cupq'),t); return; }
  if(k!=='ch'&&gateOn()&&!accOn()){ box.innerHTML=''; gateBox(box,k==='rp'?'הדוחות של המניה':'כל החדשות של המניה'); return; }
  box.innerHTML='<div class="empty">טוען…</div>';
  loadDet(t).then(det=>{ if(QV.L[QV.i]!==t||QV.tab!==k) return;
    if(k==='rp'){ const reps=(REPORTS||[]).filter(r=>r.t===t).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
      let rc=''; try{ rc=repCard(t,det,reps[0],reps)||''; }catch(_){}
      box.innerHTML=rc+'<div class="qvfund"><div class="empty">טוען נתונים רבעוניים…</div></div>'; qvFund(t,box.querySelector('.qvfund'),!!rc,det); box.querySelectorAll('[data-rcfull]').forEach(x=>{ x.removeAttribute('data-rcfull'); x.href='#stock/'+encodeURIComponent(t); }); return; }
    const N=[...(det.nw||[]),...(FALLBACK.news||[]).filter(n=>(n.t||[]).includes(t))].filter((n,i,A)=>A.findIndex(x=>(x.id||x.title)===(n.id||n.title))===i).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,8);
    box.innerHTML=N.length?N.map(n=>`<div class="qvn"><small>${esc(n.date?dm(n.date):'')}${n.time?' · '+esc(n.time):''}${n.tag?' · '+esc(n.tag):''}</small><b>${esc(n.title||'')}</b>${n.body?`<p>${esc(String(n.body).slice(0,260))}${String(n.body).length>260?'…':''}</p>`:''}</div>`).join(''):'<div class="empty">אין חדשות על המניה בארכיון שלנו.</div>'; });
}
function qvQuote(t){ const ix=stockIndex(), s=ix[t]||{t,co:t}, r=s.r||{}, L=liveQ(t), px=L?L[0]:null, d=L&&liveOn()?L[1]:r.d, x=(SCR||{})[t]||{};
  const pc=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(2)}%</span>`, tile=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`, p1=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(1)}%</span>`;
  return `<div class="qvp"><b class="num">${px!=null?'$'+(px>=1000?Math.round(px).toLocaleString('en-US'):px.toFixed(2)):'—'}</b> ${pc(d)}<small>${liveStamp()||'מחיר סגירה'}</small></div>${extLines(t)}
      <div class="qvt">${tile('RS',r.rs??'—')}${tile('YTD',p1(r.ytd))}${tile('1M',p1(r.m))}${tile('מהשיא',p1(r.hi))}${tile('שווי שוק',s.cap?'$'+esc(s.cap):'—')}${tile('דוח הבא',x.e?dm(x.e):'—')}</div>`; }
/* the stock card's header price (price, change, when; pre-market / after-hours line) and its figures row, refreshed with the live quotes */
function qvPx(t){ const r=(stockIndex()[t]||{}).r||{}, L=liveQ(t), px=L?L[0]:null, d=L&&liveOn()?L[1]:r.d;
  return `<b class="num">${px!=null?'$'+(px>=1000?Math.round(px).toLocaleString('en-US'):px.toFixed(2)):'—'}</b> ${d==null?'':`<span class="num ${d>=0?'up':'down'}" dir="ltr">${d>0?'+':''}${d.toFixed(2)}%</span>`}<small>${liveStamp()||'מחיר סגירה'}</small>${extLines(t)}`; }
function qvStats(t){ const s=stockIndex()[t]||{}, r=s.r||{}, x=(SCR||{})[t]||{}, p1=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(1)}%</span>`, c=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`;
  return c('RS',r.rs??'—')+c('YTD',p1(r.ytd))+c('חודש',p1(r.m))+c('שווי שוק',s.cap?'$'+esc(s.cap):'—')+c('מהשיא',p1(r.hi))+(x.pe!=null?c('P/E',x.pe.toFixed(1)):'')+(x.e?c('דוח הבא',dm(x.e)):''); }
function qvShow(){
  const t=QV.L[QV.i], p=$('qv'); if(!t||!p) return;
  if(QV.etf){ qvShowEtf(t,p); return; }
  const ix=stockIndex(), s=ix[t]||{t,co:t}, r=s.r||{}, L=liveQ(t), px=L?L[0]:null, d=L&&liveOn()?L[1]:r.d, x=(SCR||{})[t]||{};
  const pc=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(2)}%</span>`;
  const tile=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`, n=QV.L.length;
  p.innerHTML=`<div class="q2h">
      <div class="q2id"><span class="q2lg" aria-hidden="true">${esc(t.slice(0,4))}</span><div><span class="q2tk" dir="ltr"><b class="num">${esc(t)}</b>${n>1?`<span class="q2pos num">${QV.i+1}/${n}</span>`:''}<button class="q2cp" data-qclip="${esc(t)}" title="העתק סימול והוסף לרשימות" aria-label="העתק סימול">⧉</button></span><small dir="auto">${esc(s.co||'')}</small></div></div>
      <div class="q2px" id="qvPx">${qvPx(t)}</div>
      <span class="q2ic">${n>1?`<button data-qn="-1" aria-label="המניה הקודמת" ${QV.i?'':'disabled'}>›</button><button data-qn="1" aria-label="המניה הבאה" ${QV.i<n-1?'':'disabled'}>‹</button>`:''}${watchBtn(t)}<button class="qvx" aria-label="סגירה">✕</button></span></div>
    <div class="q2tg">${s.sec?`<a href="#sector/${encodeURIComponent(s.sec)}"><bdi>${esc(s.sec)}</bdi></a>`:''}${s.ind?`<a href="#ind/${encodeURIComponent(s.ind)}"><bdi>${esc(s.ind)}</bdi></a>`:''}${r.adr!=null?`<span>ADR <b class="num">${r.adr.toFixed(1)}%</b></span>`:''}</div>
    <p class="q2d" id="qvDesc" dir="rtl">${esc(((SDET[t]||{}).p||{}).desc||'')}</p>
    <div class="q2tb qvtabs" role="tablist"><button data-qt="ch">גרף</button><button data-qt="rp">פיננסים</button><button data-qt="nw">חדשות</button></div>
    <div class="q2st" id="qvSt">${qvStats(t)}</div>
    <div class="qvb" id="qvBody"></div>
    <div class="q2f"><span>מידע בלבד, לא ייעוץ השקעות</span><a class="qvgo" href="#stock/${encodeURIComponent(t)}">לדף המניה המלא ←</a></div>`;
  qvTab(QV.tab);
  if(!SDET[t]) loadDet(t).then(d=>{ const el=$('qvDesc'); if(el&&QV.L[QV.i]===t) el.textContent=((d||{}).p||{}).desc||''; });
}
/* ETF ID card: the same floating window, with the fund's chart, returns and top holdings */
/* live: while the session runs (or after the close until the nightly update) the ETF's price and every period = last night's return compounded with today's live change */
function etfLive(r){ const E=FALLBACK.etfs||{}, L=(r&&LIVE&&LIVE.etf&&liveOn()&&E.asOf&&LIVE.date>E.asOf)?LIVE.etf[r.t]:null;
  if(!L||L[1]==null||Math.abs(L[1])>60) return r; const o={...r,d:L[1],p:L[0],_lv:1};
  ['w','m','q','ytd','y'].forEach(k=>{ if(r[k]!=null) o[k]=Math.round(((1+r[k]/100)*(1+L[1]/100)-1)*10000)/100; }); return o; }
const etfRow=t=>{ const r=((FALLBACK.etfs||{}).rows||[]).find(x=>x.t===t); return r?etfLive(r):r; };
/* the fund's identity card: one or two sentences on what it holds and how it is built (the fund's stated mandate; figures such as fee and assets come from the data) */
const ETF_HE={
  SMH:'מחזיקה את 25 חברות השבבים הגדולות שנסחרות בארה"ב: מתכננות, יצרניות וספקיות ציוד. המשקל נקבע לפי שווי שוק, ולכן החברות הגדולות תופסות חלק גדול מהקרן.',
  SOXX:'עוקבת אחרי 30 חברות שבבים שנסחרות בארה"ב. יש תקרה למשקל של כל מניה, ולכן היא מפוזרת יותר מקרנות שבבים אחרות.',
  IGV:'חברות תוכנה מצפון אמריקה: תוכנה לעסקים, תוכנות יישומים ומשחקים. לא כוללת יצרניות חומרה ושבבים.',
  CIBR:'חברות אבטחת סייבר: תוכנות הגנה, אבטחת רשתות וזהות דיגיטלית, וגם חברות תשתית שחלק מרכזי מהפעילות שלהן הוא אבטחה.',
  SKYY:'חברות מחשוב ענן: ספקיות תשתית ענן, תוכנה כשירות (SaaS) וחברות שמספקות ציוד ושירותים למרכזי נתונים.',
  AIQ:'חברות מכל העולם שמפתחות בינה מלאכותית או מספקות לה חומרה ותשתית: ענקיות טכנולוגיה, שבבים ותוכנה.',
  BOTZ:'חברות רובוטיקה ואוטומציה מכל העולם: רובוטים תעשייתיים, רובוטיקה רפואית ורכב אוטונומי. חלק גדול מהקרן הוא חברות מחוץ לארה"ב, בעיקר מיפן.',
  IBOT:'חברות רובוטיקה ואוטומציה מכל העולם: רובוטים, חיישנים, תוכנות תכנון ושבבים לתעשייה.',
  QTUM:'חברות שקשורות למחשוב קוונטי ולמידת מכונה: מפתחות מחשבים קוונטיים, שבבים וחומרה מתקדמת. המשקלים קרובים לשווים, ולכן גם חברות קטנות משפיעות.',
  ARKK:'קרן בניהול אקטיבי של ARK Invest (קת׳י ווד). משקיעה בחברות שהמנהלים מגדירים "חדשנות משבשת": בינה מלאכותית, ביוטכנולוגיה, רובוטיקה ופינטק. ההרכב משתנה לפי החלטות המנהלים ולא לפי מדד.',
  UFO:'חברות מתעשיית החלל: לוויינים ותקשורת לוויינית, שיגורים ורכיבים לחלל.',
  SOCL:'חברות רשתות חברתיות מכל העולם: פלטפורמות תוכן, מסרים והיכרויות, כולל חברות מסין ומאסיה.',
  URA:'חברות כריית אורניום וחברות שמייצרות רכיבים לכורים גרעיניים, מכל העולם. כוללת גם החזקה באורניום פיזי דרך קרנות ייעודיות.',
  TAN:'חברות אנרגיה סולארית מכל העולם: יצרניות פאנלים ורכיבים, מתקינות וחברות שמפעילות שדות סולאריים.',
  ICLN:'חברות אנרגיה נקייה מכל העולם: סולארית, רוח ומקורות מתחדשים אחרים, כולל חברות חשמל שמייצרות אנרגיה ירוקה.',
  XOP:'חברות חיפוש והפקה של נפט וגז בארה"ב. המשקלים שווים בקירוב, ולכן חברות קטנות ובינוניות משפיעות כמעט כמו הענקיות.',
  OIH:'25 חברות שירותי הנפט הגדולות שנסחרות בארה"ב: קידוחים, ציוד ושירותים לשדות נפט. המשקל לפי שווי שוק.',
  LIT:'שרשרת הליתיום והסוללות מכל העולם: כורות ליתיום, יצרניות סוללות ויצרניות רכב חשמלי.',
  XBI:'חברות ביוטכנולוגיה בארה"ב. המשקלים שווים בקירוב, ולכן הקרן נוטה לחברות קטנות ובינוניות ולא נשלטת בידי הענקיות.',
  IHI:'חברות מכשור רפואי בארה"ב: ציוד לניתוחים, השתלות, מכשירי אבחון וניטור.',
  XPH:'חברות תרופות בארה"ב. המשקלים שווים בקירוב, ולכן חברות בינוניות וקטנות משפיעות כמו הגדולות.',
  KRE:'בנקים אזוריים בארה"ב. המשקלים שווים בקירוב, ולכן הקרן מפוזרת בין עשרות רבות של בנקים קטנים ובינוניים.',
  KBE:'בנקים בארה"ב, גדולים ואזוריים, במשקלים שווים בקירוב.',
  IAI:'ברוקרים, בנקי השקעות ובורסות בארה"ב.',
  BLOK:'קרן בניהול אקטיבי שמשקיעה בחברות שעוסקות בבלוקצ׳יין ובקריפטו: בורסות קריפטו, כורים וחברות שמחזיקות ביטקוין. היא לא מחזיקה מטבעות ישירות.',
  KIE:'חברות ביטוח בארה"ב: ביטוח חיים, רכוש, בריאות וברוקרים, במשקלים שווים בקירוב.',
  WGMI:'קרן בניהול אקטיבי שמשקיעה בחברות כריית ביטקוין ובחברות שמספקות להן ציוד ושבבים. היא לא מחזיקה ביטקוין ישירות.',
  ITA:'חברות ביטחון ותעופה בארה"ב: יצרניות מטוסים, מנועים, מערכות נשק וחלל.',
  PAVE:'חברות אמריקאיות שנהנות מהשקעה בתשתיות: חומרי בנייה, ציוד כבד, הנדסה, מסילות וחשמל.',
  JETS:'חברות תעופה מכל העולם, עם דגש על החברות האמריקאיות הגדולות. כוללת גם יצרניות מטוסים, שדות תעופה ואתרי הזמנות.',
  ITB:'בוני בתים בארה"ב, ולצידם חברות חומרי בנייה ורשתות שיפוץ לבית.',
  XTN:'חברות תחבורה בארה"ב: חברות תעופה, רכבות, משאיות ושילוח, במשקלים שווים בקירוב.',
  XRT:'קמעונאיות בארה"ב: רשתות אופנה, רכב, מזון ומסחר מקוון. המשקלים שווים בקירוב, ולכן רשתות קטנות משפיעות כמו הענקיות.',
  PEJ:'חברות פנאי ובידור בארה"ב: מסעדות, מלונות, קזינו, קרוזים, תעופה ומדיה.',
  GDX:'חברות כריית זהב מכל העולם, בעיקר הכורות הגדולות. הקרן מחזיקה מניות של כורות ולא זהב פיזי.',
  SIL:'חברות כריית כסף מכל העולם. הקרן מחזיקה מניות של כורות ולא כסף פיזי.',
  COPX:'חברות כריית נחושת מכל העולם.',
  REMX:'חברות שכורות ומעבדות מתכות נדירות ומתכות אסטרטגיות (למשל ליתיום וטונגסטן), מכל העולם.'
};
function etfOpen(t){ const L=[...document.querySelectorAll('#etfTable .rw2[data-et]')].map(x=>x.dataset.et); qvOpen(t,L,true); }
function qvShowEtf(t,p){
  const r=etfRow(t)||{t,n:t,h:[]}, E=FALLBACK.etfs||{}, n=QV.L.length;
  const pc=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(2)}%</span>`, tile=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`;
  const wsum=(r.h||[]).reduce((a,x)=>a+(+x[2]||0),0);
  const I=r.i||{}, en=etfEn(t,r), c=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`, p1=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(1)}%</span>`;
  /* the same frame as the stock card (q2): header with price, tags, one-line description, tabs, figures row */
  p.innerHTML=`<div class="q2h">
      <div class="q2id"><span class="q2lg" aria-hidden="true">${esc(t.slice(0,4))}</span><div><span class="q2tk" dir="ltr"><b class="num">${esc(t)}</b>${n>1?`<span class="q2pos num">${QV.i+1}/${n}</span>`:''}${r.h&&r.h.length?`<button class="q2cp" data-ecopy="${esc(t)}" title="העתק את סימולי האחזקות והוסף לרשימות" aria-label="העתק את סימולי האחזקות">⧉</button>`:''}</span><small dir="auto">${esc(en||r.n||'')}</small></div></div>
      <div class="q2px"><b class="num">${r.p!=null?'$'+(r.p>=1000?Math.round(r.p).toLocaleString('en-US'):r.p.toFixed(2)):'—'}</b> ${r.d==null?'':`<span class="num ${r.d>=0?'up':'down'}" dir="ltr">${r.d>0?'+':''}${r.d.toFixed(2)}%</span>`}<small>${r._lv?(mktOpen()?'לייב':'נכון לסגירת '+liveDay()):E.asOf?'נכון לסגירת '+dm(E.asOf):'מחיר סגירה'}</small></div>
      <span class="q2ic">${n>1?`<button data-qn="-1" aria-label="הקרן הקודמת" ${QV.i?'':'disabled'}>›</button><button data-qn="1" aria-label="הקרן הבאה" ${QV.i<n-1?'':'disabled'}>‹</button>`:''}<button class="qvx" aria-label="סגירה">✕</button></span></div>
    <div class="q2tg">${en&&r.n?`<span><bdi>${esc(r.n)}</bdi></span>`:''}<span>קרן סל (ETF)</span>${r.g?`<span><bdi>${esc(r.g)}</bdi></span>`:''}${I.f?`<span><bdi>${esc(I.f)}</bdi></span>`:''}</div>
    <p class="q2d" dir="rtl">${ETF_HE[t]?esc(ETF_HE[t]):`קרן סל (ETF) בנושא ${esc(r.n||'')}.`}</p>
    <div class="q2tb qvtabs" role="tablist"><button data-qt="ch">גרף</button><button data-qt="hd">אחזקות</button></div>
    <div class="q2st">${c('RS',r.rs??'—')}${c('YTD',p1(r.ytd))}${c('חודש',p1(r.m))}${c('שנה',p1(r.y))}${I.er!=null?c('דמי ניהול',I.er.toFixed(2)+'%'):''}${I.aum!=null?c('נכסים','$'+(I.aum>=1?I.aum.toFixed(1)+'B':Math.round(I.aum*1000)+'M')):''}${wsum?c('10 הגדולות',wsum.toFixed(0)+'%'):''}</div>
    <div class="qvb" id="qvBody"></div>
    <div class="q2f"><span>מידע בלבד, לא ייעוץ השקעות</span><a class="qvgo" href="#stock/${encodeURIComponent(t)}">לדף הקרן המלא ←</a></div>`;
  qvTab(QV.tab==='hd'?'hd':'ch');
}
function qvTabEtf(k,t){ QV.tab=k; const p=$('qv'), box=$('qvBody'), r=etfRow(t); if(!p||!box) return;
  p.querySelectorAll('.qvtabs button').forEach(b=>b.classList.toggle('on',b.dataset.qt===k));
  if(k==='hd'){ const ix=stockIndex();
    const h=((r&&r.h)||[]).map(([tk,nm,w])=>{ const s=ix[tk], L=liveQ(tk), y=L&&liveOn()?L[1]:(s&&s.r?s.r.d:null); return `<a class="stk2 ${s?'tlink':''}" ${s?`href="#stock/${encodeURIComponent(tk)}"`:'data-nolink title="המניה לא נמצאת במאגר האתר"'}><span class="tk">${esc(tk)}</span><span class="co" title="${esc(nm||'')}">${esc(nm||'')}</span><span class="mc">${w}%</span><span class="ch ${y==null?'flat':y>=0?'up':'down'}">${y==null?'—':pct(y,1)}</span></a>`; }).join('');
    box.innerHTML=h?`<div class="stks">${h}</div><p class="legend keep">משקל בקרן · שינוי יומי (למניות שבאתר) · סימול בכחול = המניה לא במאגר האתר (מתחת למיליארד דולר, נפח נמוך או נסחרת מחוץ לארה&quot;ב), ולכן בלי קישור${r.hAt?` · עודכן ${dm(r.hAt)}`:''}. מקור: Yahoo Finance.</p>`:'<div class="empty">אין נתוני אחזקות.</div>'; return; }
  box.innerHTML='<div class="qvoc"></div>'; ocMount(box.firstChild,t);
}
function qvOpen(t,list,etf){
  let p=$('qv'); if(!p){ p=document.createElement('aside'); p.id='qv'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.setAttribute('aria-label','תצוגה מהירה'); document.body.appendChild(p); const bg=document.createElement('div'); bg.id='qvBg'; document.body.appendChild(bg); bg.addEventListener('click',qvClose); }
  QV.L=list&&list.length?list:[t]; QV.i=Math.max(0,QV.L.indexOf(t)); QV.tab='ch'; QV.etf=!!etf;
  qvShow(); p.classList.add('on'); $('qvBg').classList.add('on'); document.body.classList.add('qvon');
}
function qvFrom(el,sel,tk){   /* the list around the clicked stock (its table / list / section) becomes the ‹ › sequence */
  const scope=el.closest('.mlc, #hubTable, .ethw, table, .hxt, ul, ol, section')||document;   /* .mlc: one industry's symbols in the "highs by industry" list, so the sequence is that group only */
  { const sec=el.closest('section'), h=sec&&sec.querySelector('h2'), et=el.closest('.ethw'), er=et&&et.previousElementSibling; QV.name=(er&&er.dataset.et?er.dataset.et+' · אחזקות':'')||(h?h.textContent.trim():'רשימה'); }
  { const mc=el.closest('.mlc'), row=mc&&(mc.closest('tr')||mc.parentElement&&mc.parentElement.parentElement), ia=row&&row.querySelector('a[href^="#ind/"]'); if(ia) QV.name=ia.textContent.trim(); }
  const list=[...new Set([...scope.querySelectorAll(sel)].map(tk).filter(Boolean))];
  qvOpen(tk(el),list);
}
function qvStep(k){ const j=QV.i+k; if(j<0||j>=QV.L.length) return; QV.i=j; qvShow(); }
document.addEventListener('click',e=>{
  if(!e.target.closest) return;
  if(e.target.closest('.qvx')||e.target.closest('.qvgo')){ qvClose(); return; }
  const qt=e.target.closest('#qv [data-qt]'); if(qt){ qvTab(qt.dataset.qt); return; }
  const qd=e.target.closest('#qv .q2d'); if(qd){ qd.classList.toggle('open'); return; }
  const om=e.target.closest('[data-ocmore],[data-ocdraw]'); if(om){ const d=om.closest('.ocd'), k=om.hasAttribute('data-ocmore')?'more':'draw', on=d.classList.toggle(k); om.setAttribute('aria-expanded',on); om.classList.toggle('on',on); return; }
  const qn=e.target.closest('#qv [data-qn]'); if(qn){ qvStep(+qn.dataset.qn); return; }
  /* every stock link on the site opens the floating window; the full page is one click away inside it ("לדף המניה המלא") */
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.button) return;
  const sel='a[href^="#stock/"]', a=e.target.closest(sel); if(!a||a.closest('#qv')) return;
  const ib=e.target.closest('button'); if(ib&&a.contains(ib)) return;
  { let ht=''; try{ ht=decodeURIComponent(a.getAttribute('href').slice(7)).split('/')[0]; if(IDX_PG[ht]&&!stockIndex()[ht]) return; }catch(x){} }   /* an index page (SPX, NDX, DXY, S5FI) opens in full: the quick view has no header for it */
  e.preventDefault(); qvFrom(a,sel,x=>decodeURIComponent(x.getAttribute('href').slice(7)).split('/')[0]);
});
document.addEventListener('keydown',e=>{ const p=$('qv'); if(!p||!p.classList.contains('on')) return;
  if(e.key==='Escape'){ if(!document.querySelector('.ocbox.full')) qvClose(); } else if(e.key==='ArrowLeft'){ e.preventDefault(); qvStep(1); } else if(e.key==='ArrowRight'){ e.preventDefault(); qvStep(-1); } });
window.addEventListener('hashchange',qvClose);

/* ---------- thematic ETFs (מחקר → תעודות סל) ---------- */
const ETF={g:'',sort:'m',dir:-1,open:new Set()};
/* ---------- hover preview (mouse only): the pointer rests on a stock's symbol anywhere on the site -> a small card with the last 6 months as candles, the price and the day's change.
   The card never takes the pointer (pointer-events:none) and goes away on leave, scroll, click or a key ---------- */
let HVC={t:'',tm:0,k:0}, HVBIG=(()=>{ try{ return localStorage.getItem('hvBig')==='1'; }catch(e){ return false; } })();   /* HVBIG: the visitor's "large chart" switch (the lists with a jump day) */
const hvBigBtn=()=>`<button type="button" class="mlcp" data-hvbig aria-pressed="${HVBIG}" title="הגרף שנפתח במעבר על מניה, או בכפתור הגרף: גדול או רגיל">גרף גדול</button>`;
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-hvbig]'); if(!b) return; HVBIG=!HVBIG; try{ localStorage.setItem('hvBig',HVBIG?'1':'0'); }catch(_){} document.querySelectorAll('[data-hvbig]').forEach(x=>x.setAttribute('aria-pressed',HVBIG)); });
function hvcHide(){ clearTimeout(HVC.tm); HVC.t=''; HVC.k++; const c=$('hvc'); if(c) c.hidden=true; }
/* the body of the chart card (the hover card, and each card of the jumps archive's chart view). The stock's candles must be loaded (ocEnsure). ds = {gd: jump day, gj: its rise %, gv: its volume multiple}; '' when there is nothing to draw */
function hvcHtml(t,ds,big){ const s=stockIndex()[t], E=s?null:etfAny(t); if(!s&&!E) return ''; { const A0=ocData(t), g0=ds.gd?A0.findIndex(x=>String(x.d)===ds.gd):-1;
    /* a row with a jump day: the 10 / 20 / 50-day averages, and for each the exit of the archive's stop - the first close under the average after a close at or above it (as scripts/gaparch.py) */
    const gf=GP.f||{}, l0=g0>=0?A0[g0].l:0; let bk=-1; if(g0>=0&&gf.is!=='0') for(let j=g0+1;j<A0.length;j++) if(A0[j].l<l0){ bk=j; break; }   /* the first stop: a low under the jump day's low */
    const MAS=g0>=0?[[10,'#58a6ff'],[20,document.documentElement.classList.contains('light')?'#111827':'#ffffff'],[50,'#f5b942']].map(([m,col])=>{   /* 20 = white (dark ink on the light theme) */ const v=ocMaOf(A0,m); let arm=false, ex=-1; for(let j=g0;j<A0.length;j++){ if(v[j]==null) continue; if(!arm) arm=A0[j].c>=v[j]; else if(A0[j].c<v[j]){ ex=j; break; } } let px=ex>=0?A0[ex].c:null, lw=false; if(bk>=0&&(ex<0||bk<=ex)){ ex=bk; px=Math.min(A0[bk].o||l0,l0); lw=true; } return {m,col,v,arm:arm||gf.is!=='0',ex,px,lw}; }):[];
    /* the window: the last 126 sessions; with a jump day, from 30 sessions before it to its last exit (260 sessions at most), so an old jump opens around its own days */
    let w1=A0.length, w0=w1-126; if(g0>=0){ w1=Math.min(A0.length,Math.max(g0+81,...MAS.map(x=>x.ex+6))); w0=Math.min(g0-30,w1-126); if(w1-w0>260) w1=w0+260; }
    const B=A0.slice(Math.max(0,w0),w1).filter(x=>x&&x.c>0&&x.h>=x.l), IX=new Map(A0.map((x,i)=>[x,i])), MAW=[].concat(...MAS.map(M=>B.map(x=>M.v[IX.get(x)]).filter(v=>v!=null))); if(B.length<10) return '';   /* the last 126 sessions as candles (about 6 months), today's live bar included */
    const n=B.length, last=B[n-1], L=liveQ(t)||(LIVE&&LIVE.etf&&LIVE.etf[t])||null, px=L&&L[0]?L[0]:last.c, d=L&&L[1]!=null&&liveOn()?L[1]:(s&&s.r?s.r.d:null), ch=(last.c/B[0].c-1)*100,
      mn=Math.min(...B.map(x=>x.l),...MAW), mx=Math.max(...B.map(x=>x.h),...MAW), W=big&&big.W||356, H=big&&big.H||(big||HVBIG?170:120), cw=W/n, bw=Math.max(1.4,cw*.64), Y=v=>(4+(mx-v)/((mx-mn)||1)*(H-8)), R=v=>v.toFixed(1),
      UP=OCPREF.cu||'#2ea463', DN=OCPREF.cd||'#ef4444', rs=s&&s.r&&s.r.rs!=null?s.r.rs:null, nm=s?s.co:(etfEn(t,E)||E.n);
    /* on the "jump on a report" list the row carries the jump day: the volume of the six months is drawn under the price, and that day's candle and volume bar
       are marked the way the big chart marks unusual volume: full strength in the candle's own colour, the other days dimmed */
    const gd=ds.gd, gi=gd?B.findIndex(x=>String(x.d)===gd):-1, G=gi>=0, VH=G?(big&&big.VH||34):0, HH=H+(G?VH+6:0), vm=G?Math.max(1,...B.map(x=>x.v||0)):1;
    let pu='',pd='',wu='',wd='',vu='',vd='',hot='';
    B.forEach((x,i)=>{ const cx=cw*(i+.5), up=x.c>=x.o, y1=Y(Math.max(x.o,x.c)), y2=Y(Math.min(x.o,x.c)), col=up?UP:DN, vh=G?Math.max(1,(x.v||0)/vm*VH):0;
      if(i===gi){ const b2=Math.max(3,bw*1.5); hot=`<path d="M${R(cx)} ${R(Y(x.h))}V${R(Y(x.l))}" stroke="${col}" stroke-width="1.2" fill="none"/><rect x="${R(cx-b2/2)}" y="${R(y1)}" width="${R(b2)}" height="${R(Math.max(1.5,y2-y1))}" fill="${col}"/>`+
          `<rect class="vx" x="${R(cx-b2/2)}" y="${R(HH-vh)}" width="${R(b2)}" height="${R(vh)}" fill="${col}" opacity=".95"/>`; return; }
      const w=`M${R(cx)} ${R(Y(x.h))}V${R(Y(x.l))}`, r=`M${R(cx-bw/2)} ${R(y1)}h${R(bw)}v${R(Math.max(1,y2-y1))}h${R(-bw)}z`, v=G?`M${R(cx-bw/2)} ${R(HH-vh)}h${R(bw)}V${HH}h${R(-bw)}z`:''; if(up){ wu+=w; pu+=r; vu+=v; } else { wd+=w; pd+=r; vd+=v; } });
    const gj=G?+ds.gj:null, gv=G?+ds.gv:null; let mal='', mad='', mag='';
    if(G) MAS.forEach(M=>{ let p=''; B.forEach((x,i)=>{ const v=M.v[IX.get(x)]; if(v!=null) p+=(p?'L':'M')+R(cw*(i+.5))+' '+R(Y(v)); }); if(p) mal+=`<path d="${p}" fill="none" stroke="${M.col}" stroke-opacity=".5" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;   /* drawn under the candles, one screen pixel wide at any size */
      const bi=M.ex>=0?B.indexOf(A0[M.ex]):-1; if(bi>=0) mad+=`<circle cx="${R(cw*(bi+.5))}" cy="${R(Y(M.px))}" r="2.8" fill="${M.col}" fill-opacity=".85" stroke="#0c0d10" stroke-width=".8"/>`;
      const c0=gf.en==='o'?(A0[g0+1]||{}).o:A0[g0].c, rt=c0>0?((M.ex>=0?M.px:A0[A0.length-1].c)/c0-1)*100:null;
      mag+=`<span><i style="background:${M.col}"></i>${M.m}: ${M.arm&&rt!=null?`<b class="num ${rt>=0?'up':'down'}" dir="ltr">${rt>0?'+':''}${rt.toFixed(1)}%</b> ${M.ex>=0?`${M.ex-g0} י׳${M.lw?' · שפל':''}`:'פתוח'}`:'לא נדרך'}</span>`; });
    HVC.g={B,cw,W,H,HH,mn,mx};   /* the drawing's scale, for the large window's cursor */
    return `<div class="hvh"><b dir="ltr">${esc(t)}</b><span dir="auto">${esc(nm||'')}</span></div><div class="hvp"><b class="num">${px>=1000?Math.round(px).toLocaleString('en-US'):px.toFixed(2)}</b>${d==null?'':`<span class="num ${d>=0?'up':'down'}" dir="ltr">${d>0?'+':''}${d.toFixed(2)}%</span>`}</div>`+
      `<svg viewBox="0 0 ${W} ${HH}">${mal}<g shape-rendering="crispEdges"><g${G?' opacity=".42"':''}><path d="${wu}" stroke="${UP}" stroke-width="1" fill="none"/><path d="${wd}" stroke="${DN}" stroke-width="1" fill="none"/><path d="${pu}" fill="${UP}"/><path d="${pd}" fill="${DN}"/></g>${G?`<g opacity=".4"><path d="${vu}" fill="${UP}"/><path d="${vd}" fill="${DN}"/></g>${hot}`:''}</g>${mad}</svg>`+
      (G?`<div class="hvg"><span>יום הקפיצה <bdi>${dm(gd)}.${gd.slice(2,4)}</bdi></span>${isFinite(gj)?`<b class="num ${gj>=0?'up':'down'}" dir="ltr">${gj>0?'+':''}${gj.toFixed(1)}%</b>`:''}${isFinite(gv)?`<span>ווליום פי <b class="num">${gv}</b></span>`:''}</div>${mag?`<div class="hvg hvm" title="יציאה: הסגירה הראשונה מתחת לממוצע"><span>סטופ בממוצע</span>${mag}</div>`:''}`:'')+
      `<div class="hvf"><span>${n>=120&&n<=130?'6 חודשים':n+' ימי מסחר'} <b class="num ${ch>=0?'up':'down'}" dir="ltr">${ch>0?'+':''}${ch.toFixed(1)}%</b></span>${rs!=null?`<span>RS <b class="num">${rs}</b></span>`:''}</div>`; } }
function hvcShow(a,t){ const k=++HVC.k; if(!stockIndex()[t]&&!etfAny(t)) return;
  ocEnsure(t).then(j=>{ if(k!==HVC.k||!a.isConnected||!j) return; const html=hvcHtml(t,a.dataset||{}); if(!html) return;
    let c=$('hvc'); if(!c){ c=document.createElement('div'); c.id='hvc'; c.setAttribute('aria-hidden','true'); document.body.appendChild(c); }
    c.innerHTML=html; c.classList.toggle('big',HVBIG); c.hidden=false; const r=a.getBoundingClientRect(), w=c.offsetWidth, h=c.offsetHeight;
    c.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px'; c.style.top=(r.bottom+8+h>innerHeight-8?Math.max(8,r.top-h-8):r.bottom+8)+'px'; }).catch(()=>{}); }
/* touch screens: the chart button next to the jump day opens the same card (tap it again, or anywhere else, to close) */
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-mlgc]');
  if(!b){ if(HVC.t==='tap'&&!(e.target.closest&&e.target.closest('#hvc'))) hvcHide(); return; }
  e.preventDefault(); e.stopPropagation(); if(HVC.t==='tap'&&HVC.b===b){ hvcHide(); return; } hvcHide(); HVC.t='tap'; HVC.b=b; hvcShow(b,b.dataset.mlgc); },true);
addEventListener('scroll',()=>{ if(HVC.t==='tap') hvcHide(); },{passive:true});
if(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  document.addEventListener('mouseover',e=>{ const a=e.target.closest&&e.target.closest('a[href^="#stock/"]'); if(!a||a.closest('#hvc')) return; if(a.querySelector('.hmw')||a.closest('#hubTable')||a.classList.contains('hvk')){ hvcHide(); return; }   /* the home movers open their own "why it moved" box and the screener its own preview: one hover box at a time */ let t=''; try{ t=decodeURIComponent(a.getAttribute('href').slice(7)); }catch(_){ return; }
    const hk=t+'|'+(a.dataset.gd||''); if(!t||hk===HVC.t) return; clearTimeout(HVC.tm); HVC.t=hk; HVC.k++;   /* the key holds the jump day: the archive lists a stock on several days */ const c=$('hvc'); if(c) c.hidden=true; HVC.tm=setTimeout(()=>hvcShow(a,t),350); });   /* 350ms of rest: passing over a table does not flash cards */
  document.addEventListener('mouseout',e=>{ const a=e.target.closest&&e.target.closest('a[href^="#stock/"]'); if(a&&!(e.relatedTarget&&a.contains(e.relatedTarget))) hvcHide(); });
  ['scroll','mousedown','keydown','hashchange','blur'].forEach(ev=>window.addEventListener(ev,hvcHide,{passive:true,capture:true})); }
/* ---------- market leadership (#mlead): eight lists from leaders.json, in three groups (scripts/leaders.py, after every session). Each list is one stated rule on price, volume or reported sales; facts only ---------- */
const ML_T=[['חוזק',[['rsline','קו RS בשיא'],['climb','RS מטפס'],['hold','החזיקו בירידה']]],['מבנה',[['quiet','קרוב לשיא ושקט'],['accum','ימי צבירה']]],['תעשיות וצמיחה',[['groups','שיאים לפי תעשייה'],['ind','מובילות תעשייה'],['accel','צמיחה במכירות וברווח']]]];   /* the jump on volume list lives on its own page (#gaps, the "now" tab) */
let ML=null, MLP=null, MLS='rsline', MLSO={c:0,d:-1};   /* MLSO = sort of the "jump on a report" list: c = column (0 = the list's own order), d = -1 high to low / 1 low to high */
const mlLoad=()=>MLP||(MLP=fetch('leaders.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>(ML=d&&d.L?d:null)).catch(()=>null));
function renderMlead(){ const GJ=CURPG==='research'&&XSUB==='gaps', el=$(GJ?'gpNow':'mlBody'); if(!el) return;   /* GJ: the jumps page draws the jump list with this same code, without the list tabs */ if(!STK_OK) loadStocks(); if(!ML){ mlLoad().then(d=>{ if(d) renderMlead(); else el.innerHTML='<div class="empty">הרשימות עוד לא זמינות. הן נבנות אחרי יום המסחר הבא.</div>'; }); return; }
  const L=ML.L, ix=stockIndex(), k=GJ?'gap':MLS, D=L[k], pc=(v,d)=>v==null?'—':`<span class="num ${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(d==null?1:d)}%</span>`, nm=v=>v==null?'—':`<span class="num">${v}</span>`,
    st=(t,ex)=>`<a class="mls" href="#stock/${encodeURIComponent(t)}"${ex||''}><b dir="ltr">${esc(t)}</b><small dir="auto">${esc((ix[t]||{}).co||'')}</small></a>`, ind=n=>`<a href="#ind/${encodeURIComponent(n)}"><bdi>${esc(n)}</bdi></a>`;
  let note='', H=[], R=[], T=[], extra='';   /* note = the rule; H = column heads ([label, 1 = every screen / 0 = wide screens only / 2 = phones only]); R = rows of cells; T = the list's symbols (for the copy button); extra = a block under the note */
  if(k==='hold'&&D){ note=`המניות שירדו הכי מעט, או עלו, בזמן שמדד S&P 500 ירד 5% ומעלה מהשיא. ${D.now?'הירידה הנוכחית':'הירידה האחרונה'}: ${dm(D.from)} עד ${dm(D.to)}, המדד ${D.spx>0?'+':''}${D.spx}%.`; H=[['מניה',1],['בתקופה',1],['RS',1],['מהשיא',0]]; R=D.rows.map(r=>[st(r[0]),pc(r[1]),nm(r[2]),pc(r[3])]); T=D.rows.map(r=>r[0]); }
  else if(k==='hold'){ note='ב-24 החודשים האחרונים מדד S&P 500 לא ירד 5% מהשיא.'; }
  else if(k==='rsline'){ note='קו ה-RS (מחיר המניה חלקי מחיר SPY) בשיא של 52 שבועות, בזמן שמחיר המניה עצמו עדיין 3% ומעלה מתחת לשיא שלו.'; H=[['מניה',1],['RS',1],['מהשיא',1]]; R=D.map(r=>[st(r[0]),nm(r[1]),pc(r[2])]); T=D.map(r=>r[0]); }
  else if(k==='groups'){ note='התעשיות שבהן הכי הרבה מניות עשו שיא חדש של 52 שבועות ב-5 ימי המסחר האחרונים.'; H=[['תעשייה',1],['שיאים',1],['מתוך',1],['המניות',0]]; R=D.map(r=>{ const ch=c=>`<span class="mlc${c}">${r[3].map(t=>`<a href="#stock/${encodeURIComponent(t)}" dir="ltr">${esc(t)}</a>`).join('')}</span>`; return [ind(r[0])+ch(' ph'),nm(r[1]),nm(r[2]),ch('')]; });   /* phones: the symbols sit under the industry's name */ T=[...new Set([].concat(...D.map(r=>r[3])))]; }
  else if(k==='climb'){ note='דירוג ה-RS עלה 15 נקודות ומעלה ב-20 ימי המסחר האחרונים, והיום הוא 70 ומעלה.'; H=[['מניה',1],['RS לפני 20 ימים',0],['RS היום',1],['שינוי',1],['מהשיא',0]]; R=D.map(r=>[st(r[0]),nm(r[1]),nm(r[2]),`<span class="num up" dir="ltr">+${r[2]-r[1]}</span>`,pc(r[3])]); T=D.map(r=>r[0]); }
  else if(k==='gap'){ note='ב-35 הימים האחרונים: עלייה של 8% ומעלה ביום אחד, בווליום של פי 1.5 מהממוצע (50 ימים) ומעלה, ומאז המחיר לא ירד אפילו לרגע מתחת לנמוך של אותו יום. כל יום כזה, לא רק אחרי דוח: "דוח" מסמן קפיצה ביום הדוח או ביום שאחריו. קפיצה ביום שלפני דוח לא נספרת. כל מניה מופיעה פעם אחת: קפיצת הדוח האחרונה שלה, ואם אין כזו, הקפיצה האחרונה. לחיצה על כותרת עמודה ממיינת לפיה. כל הקפיצות מ-2017, גם אלה שלא החזיקו, בלשונית "היסטוריה".'+(LIVE&&LIVE.q&&LIVE.date>ML.asOf&&LIVE.state!=='PRE'?' בזמן המסחר: "מאז" לפי המחיר החי; "חי" = קפיצה של היום (8%+ עכשיו, והווליום עד עכשיו כבר פי 1.5 ומעלה מהממוצע היומי). מניה שירדה היום מתחת לנמוך של יום הקפיצה יוצאת מהרשימה.':''); H=[['מניה',1],['יום הקפיצה',1,1],['קפיצה',1,2],['ווליום',0,3],['מאז',1,4],['RS',0,5]];   /* the 3rd field = the row's field to sort by */
    /* live during the session (live.json): "since" from the live price; a stock now below its jump day's low is marked (it would leave the list at the close);
       today's new jumps: up 8%+ now with at least 2x volume so far (live vb), shown on top with a "live" tag */
    let D0=D; const Q=LIVE&&LIVE.q, ses=LIVE&&LIVE.date&&ML.asOf&&LIVE.date>ML.asOf&&LIVE.state!=='PRE';
    if(Q&&ses){ const VB=LIVE.vb||{}, have=new Set(D.map(r=>r[0]));
      D0=D.map(r=>{ const q=Q[r[0]]; if(!q||q[0]==null||r[8]==null) return r; if(r[7]!=null&&Math.min(q[0],q[3]||q[0])<r[7]) return null;   /* traded below the jump day's low today: out of the list */
        const x=[...r]; x[4]=+((q[0]/r[8]-1)*100).toFixed(1); x.lv=1; return x; }).filter(Boolean);
      const VL=LIVE.vol, nw=(VL?Object.keys(VL).filter(t=>Q[t]&&Q[t][1]>=8&&VL[t][1]&&VL[t][0]>=1.5*VL[t][1]&&ix[t]).map(t=>[t,Q[t][1],+(VL[t][0]/VL[t][1]).toFixed(1)]):Object.keys(VB).filter(t=>VB[t]&&VB[t][0]>=8&&ix[t]).map(t=>[t,VB[t][0],VB[t][1]])).filter(([t])=>{ const e=(ix[t].r||{}).e; if(!e) return true; const x=new Date(LIVE.date+'T12:00:00Z'); x.setUTCDate(x.getUTCDate()+(x.getUTCDay()===5?3:1)); return !(e>LIVE.date&&e<=x.toISOString().slice(0,10)); })   /* a jump the session before a report is a run-up: not counted */
      .map(([t,ch,vr])=>Object.assign([t,LIVE.date,ch,vr,0,(ix[t].r||{}).rs??null,0],{nw:1}));   /* live vol: 1.5x the 3-month average so far; older live files: the 2x list */
      D0=nw.concat(D0); }
    { const pk=new Map(); D0.forEach(r=>{ const p=pk.get(r[0]); if(!p||(!p[6]&&r[6])) pk.set(r[0],r); }); D0=D0.filter(r=>pk.get(r[0])===r); }   /* one row per stock: its latest report jump, else its latest jump (the rows come newest first) */
    const c=MLSO.c, Dg=c?[...D0].sort((a,b)=>{ const x=a[c],y=b[c]; if(x==null) return 1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*MLSO.d; }):D0;
    /* a jump without a report: the site's own news item about the stock from that day or the next, as a link (its title in the tooltip) */
    const NW=FALLBACK.news||[], nwOf=(t,d0)=>{ if(!d0) return null; const a=new Date(d0+'T12:00:00Z').getTime(); return NW.find(n=>Array.isArray(n.t)&&n.t.includes(t)&&n.url&&Math.abs(new Date(String(n.date)+'T12:00:00Z').getTime()-a)<=86400000*1.5)||null; };
    R=Dg.map(r=>[st(r[0],` data-gd="${esc(r[1])}" data-gj="${+r[2]}" data-gv="${+r[3]}"`)+(r.nw?'<span class="mllv">חי</span>':r.br?'<span class="mlbr" title="עכשיו מתחת לשפל של יום הקפיצה">מתחת לשפל</span>':''),`<span class="num">${dm(r[1])}</span><span class="mlg2"><button type="button" class="mlgc" data-mlgc="${esc(r[0])}" data-gd="${esc(r[1])}" aria-label="גרף יום הקפיצה של ${esc(r[0])}">${OC_I.cnd||'▮'}</button>${r[6]?' <span class="mlrep" title="ביום הדוח או ביום שאחריו">דוח</span>':(n=>n?` <a class="mlnw" href="${esc(n.url)}" target="_blank" rel="noopener" data-nt="${esc(n.title||'')}" data-nb="${esc(n.body||'')}" aria-label="חדשות: ${esc(n.title||'')}">N</a>`:'')(r[9]?{title:r[9][0],url:r[9][1],body:r[9][2]||''}:nwOf(r[0],r[1]))}</span>`,pc(r[2]),`<span class="num">פי ${r[3]}</span>`,pc(r[4]),nm(r[5])]); T=[...new Set(Dg.map(r=>r[0]))]; }   /* a stock can have several jumps: its symbol once in the copied list. data-gd: the jump day, for the hover chart */
  else if(k==='ind'){ note='בכל תעשייה (4 מניות ומעלה): המניה עם דירוג ה-RS הגבוה ביותר. התעשיות מסודרות מהחזקה לחלשה, לפי "RS תעשייה": חציון דירוג ה-RS של כל המניות בתעשייה.'; H=[['תעשייה',1],['RS תעשייה',1],['מובילה',1],['RS',0],['מהשיא',0],['צמיחת מכירות',0]];
    /* the industry's strength = the median RS rating of its stocks: from the list's data when it has it (r[6]), else from the stock index */
    const gm={}; Object.values(ix).forEach(s=>{ if(s.ind&&s.r&&s.r.rs!=null) (gm[s.ind]||(gm[s.ind]=[])).push(s.r.rs); });
    const gs=r=>{ if(r[6]!=null) return r[6]; const v=gm[r[0]]; if(!v||v.length<4) return null; const q=[...v].sort((a,b)=>a-b), h=q.length>>1; return Math.round(q.length%2?q[h]:(q[h-1]+q[h])/2); };
    const DD=D.map(r=>[r,gs(r)]).sort((a,b)=>(b[1]??-1)-(a[1]??-1)||b[0][2]-a[0][2]);
    R=DD.map(([r,g])=>[ind(r[0]),nm(g),st(r[1]),nm(r[2]),pc(r[3]),pc(r[4],0)]); T=DD.map(([r])=>r[1]); }
  else if(k==='accel'){ const sq=a=>`<span class="num mlq" dir="ltr">${a.map(v=>v==null?'—':v+'%').join(' → ')}</span>`, lastv=a=>a[a.length-1];
    note='ברבעון האחרון גם הרווח למניה וגם המכירות עלו 25% ומעלה מול הרבעון המקביל בשנה הקודמת (שני נתוני הצמיחה שהכלל C בשיטת CAN SLIM בודק). הרשימה ממוינת לפי RS. במחשב מוצגים 4 הרבעונים האחרונים, מהישן לחדש; קו (—) = אין נתון, למשל כשהרווח בשנה הקודמת היה שלילי.';
    H=[['מניה',1],['RS',1],['מכירות, 4 רבעונים',0],['רווח למניה, 4 רבעונים',0],['מכירות',2],['רווח',2],['מהשיא',0]]; R=D.map(r=>[st(r[0]),nm(r[1]),sq(r[2]),sq(r[3]),pc(lastv(r[2]),0),pc(lastv(r[3]),0),pc(r[4])]); T=D.map(r=>r[0]); }
  else if(k==='accum'){ note='ב-25 ימי המסחר האחרונים: ימי עלייה בווליום מעל ממוצע 50 יום, פחות ימי ירידה בווליום כזה. מוצג הפרש של 4 ומעלה.'; H=[['מניה',1],['ימי עלייה',1],['ימי ירידה',1],['הפרש',1],['RS',0],['מהשיא',0]]; R=D.map(r=>[st(r[0]),nm(r[1]),nm(r[2]),`<span class="num up" dir="ltr">+${r[1]-r[2]}</span>`,nm(r[3]),pc(r[4])]); T=D.map(r=>r[0]); }
  else if(k==='quiet'){ note='עד 5% מהשיא של 52 שבועות, כשהטווח היומי הממוצע ב-10 הימים האחרונים הוא 75% ומטה מזה של 50 הימים, והווליום הממוצע נמוך יותר.'; H=[['מניה',1],['טווח 10 מול 50',1],['ווליום 10 מול 50',1],['RS',0],['מהשיא',0]]; R=D.map(r=>[st(r[0]),`<span class="num">${r[1]}%</span>`,`<span class="num">${r[2]}%</span>`,nm(r[3]),pc(r[4])]); T=D.map(r=>r[0]); }
  el.innerHTML=`${GJ?'':`<div class="mltb mltg" role="group" aria-label="רשימות מנהיגות">${ML_T.map(([g,T2])=>`<span class="mlg"><i>${g}</i>${T2.map(([id,l])=>`<button type="button" data-ml="${id}" aria-pressed="${id===k}" class="${id===k?'on':''}">${l}</button>`).join('')}</span>`).join('')}</div>`}
    ${note.length>260?`<details class="mlx"><summary>הכלל של הרשימה</summary><p class="mln">${note}</p></details>`:`<p class="mln">${note}</p>`}${extra}
    ${R.length?`<div class="mlh"><span>${R.length} ${k==='groups'||k==='ind'?'תעשיות':'מניות'} · נכון לסגירת ${dm(ML.asOf)}</span><span class="mlhb">${k==='gap'?hvBigBtn():''}${T.length?`<button type="button" class="mlcp" data-mlcopy title="העתקת הסימולים: אפשר להדביק אותם ברשימת המעקב">העתק סימולים</button>`:''}</span></div>
    <div class="mlw"><table class="mlt k-${k}"><thead><tr>${H.map(([l,ph,so])=>`<th${ph===1?'':ph===2?' class="p"':' class="x"'}${so?` aria-sort="${MLSO.c===so?(MLSO.d<0?'descending':'ascending'):'none'}"`:''}>${so?`<button type="button" class="mlso${MLSO.c===so?' on':''}" data-mlso="${so}">${l}${MLSO.c===so?(MLSO.d<0?' ↓':' ↑'):''}</button>`:l}</th>`).join('')}</tr></thead><tbody>${R.map(r=>`<tr>${r.map((c,i)=>`<td${H[i][1]===1?'':H[i][1]===2?' class="p"':' class="x"'}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:(k==='hold'&&!D?'':'<div class="empty">אין מניות שעומדות בכלל הזה היום.</div>')}
    <p class="legend keep">RS = דירוג חוזק יחסי 1 עד 99 מול מניות S&P 500. "מהשיא" = המרחק מהשיא של 52 שבועות. מחירים: Yahoo Finance. מכירות: דוחות החברות. הרשימות מתארות נתוני עבר, ואינן המלצה.</p>`;
  el._t=T; }
document.addEventListener('click',async e=>{ const b=e.target.closest&&e.target.closest('[data-ml],[data-mlcopy],[data-mlso]'); if(!b) return;
  if(b.dataset.mlso){ const c=+b.dataset.mlso; MLSO=MLSO.c===c?(MLSO.d<0?{c,d:1}:{c:0,d:-1}):{c,d:-1}; renderMlead(); return; }   /* first press high to low, second low to high, third back to the list's own order */
  if(b.dataset.ml){ MLS=b.dataset.ml; renderMlead(); return; }
  const T=((b.closest('#gpNow')||$('mlBody'))||{})._t||[]; if(!T.length) return; const txt=T.join(','); try{ await navigator.clipboard.writeText(txt); toast(`הועתקו ${T.length} סימולים`); }catch(_){ prompt('העתק:',txt); } });
/* ---------- the jumps archive (#gaps): every 8%+ day on 1.5x volume since 2017 with what happened next (gaps/<year>.json <- scripts/gaparch.py).
   Row fields: see GPK. The page loads only the years the date filter needs ---------- */
const GP={ix:null,p:null,Y:{},f:null,d:null,so:{c:'d',d:-1},n:200,gn:12,v:(()=>{ try{ return localStorage.getItem('gpv')==='g'?'g':'t'; }catch(e){ return 't'; } })(),io:null,rows:[],op:{},sim:{m:50,risk:1,mp:20,n:10,cost:.2,pk:'vx'}}, GPK={};
const gpGet=u=>fetch(u,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
function gpLoad(){ return GP.p||(GP.p=gpGet('gaps/index.json').then(d=>{ if(d&&d.k&&d.years){ GP.ix=d; d.k.forEach((k,i)=>{ GPK[k]=i; }); } return GP.ix; })); }
function gpYears(){ const f=GP.f, ys=Object.keys(GP.ix.years).filter(y=>(!f.from||y>=f.from.slice(0,4))&&(!f.to||y<=f.to.slice(0,4)));
  return Promise.all(ys.map(y=>GP.Y[y]?GP.Y[y]:gpGet('gaps/'+y+'.json').then(d=>(GP.Y[y]=(d&&d.r)||[])))).then(()=>ys); }
/* the filter lives in the address (#gaps?ch=15&rep=1): only what differs from the default, so a link opens the same view. Values from the address are checked field by field */
function gpFromUrl(){ const q=new URLSearchParams((location.hash.split('?')[1]||'').slice(0,400)), f={...GP.d}, dt=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v:null, one=(v,a)=>a.includes(v)?v:null, num=(v,lo,hi)=>{ const n=parseFloat(v); return isFinite(n)&&n>=lo&&n<=hi?n:null; };
  const T={from:dt,to:v=>v===''?'':dt(v),rep:v=>one(v,['','1','0','u']),ch:v=>num(v,8,1000),vx:v=>num(v,1.5,1000),sec:v=>v.slice(0,40),st:v=>one(v,['','h','b']),q:v=>v.replace(/[^A-Za-z.\-]/g,'').slice(0,8),rs:v=>v===''?'':num(v,1,99),px:v=>v===''?'':num(v,0,100000),mk:v=>one(v,['','1','0']),en:v=>one(v,['c','o']),is:v=>one(v,['1','0'])};
  Object.keys(T).forEach(k=>{ if(q.has(k)){ const v=T[k](q.get(k)); if(v!=null) f[k]=v; } }); return f; }
function gpToUrl(){ const q=new URLSearchParams(); Object.keys(GP.d).forEach(k=>{ if(String(GP.f[k])!==String(GP.d[k])) q.set(k,GP.f[k]); }); const s=q.toString(); try{ history.replaceState(null,'','#gaps?'+s); }catch(e){} }
/* one row's trade for the m-day average (bit = its "still open" flag): entry at the jump day's close or the next open; exit at whichever comes first -
   a low under the jump day's low (when that first stop is on), or the first close under the average. {r: return %, d: sessions, o: still open, lw: left on the low} or null */
function gpEx(r,m,bit){ const K=GPK, f=GP.f, en=f.en==='o'?r[K.o1]:r[K.c]; if(!(en>0)) return null;
  const x=r[K['x'+m]], h=r[K['h'+m]], op=!!(r[K.op]&bit), b=r[K.brk], low=f.is!=='0'; let p, d, o=false, lw=false;
  if(low&&b!=null&&(x==null||op||b<=h)){ p=r[K.bx]; d=b; lw=true; }
  else if(x!=null){ p=x; d=h; o=op; }
  else if(low){ p=r[K.lc]; d=r[K.ag]; o=true; }
  else return null;
  return f.en==='o'&&d<1?null:{r:(p/en-1)*100,d,o,lw}; }
function renderGaps(){ const el=$('gpBody'); if(!el) return; if(!STK_OK) loadStocks();
  /* two views: "now" = the jump list of the last 35 days (drawn by renderMlead), "hist" = the archive. The address says which: #gaps / #gaps?filter */
  const hist=location.hash.startsWith('#gaps?'); el.hidden=!hist; $('gpNow').hidden=hist; document.querySelectorAll('#gpTabs [data-gptab]').forEach(b=>{ const on=(b.dataset.gptab==='hist')===hist; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  if(!hist){ renderMlead(); return; }
  if(!GP.ix){ gpLoad().then(d=>{ if(d) renderGaps(); else el.innerHTML='<div class="empty">המאגר עוד לא זמין. הוא נבנה אחרי יום המסחר הבא.</div>'; }); return; }
  if(!GP.f){ const a=new Date(GP.ix.asOf+'T12:00:00Z'); a.setUTCFullYear(a.getUTCFullYear()-1); GP.d={from:a.toISOString().slice(0,10),to:'',rep:'',ch:8,vx:1.5,sec:'',st:'',q:'',rs:'',px:'',mk:'',en:'c',is:'1'}; GP.f=gpFromUrl(); }
  if(!el.querySelector('.gpf')){ const f=GP.f, secs=[...new Set(Object.values(stockIndex()).map(x=>x.sec).filter(Boolean))].sort(), y0=Object.keys(GP.ix.years)[0];
    const sel=(k,O)=>`<select data-gpf="${k}">${O.map(([v,l])=>`<option value="${esc(v)}"${String(f[k])===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`, inp=(k,a)=>`<input data-gpf="${k}" value="${esc(String(f[k]))}" ${a}>`;
    const adv=['ch','vx','rs','px','mk','sec','st'].some(k=>String(f[k])!==String(GP.d[k]));   /* a link with a folded filter set opens the fold */
    el.innerHTML=`<div class="gpf"><label>מתאריך${inp('from',`type="date" min="${y0}-01-01" max="${GP.ix.asOf}"`)}</label><label>עד תאריך${inp('to',`type="date" min="${y0}-01-01" max="${GP.ix.asOf}"`)}</label>
      <label>סוג${sel('rep',[['','הכל'],['1','ביום דוח'],['0','לא ביום דוח'],['u','לא ידוע']])}</label><label>סימול${inp('q','type="text" dir="ltr" autocapitalize="characters" autocomplete="off" placeholder="NVDA"')}</label></div>
      <details class="gpx"${adv?' open':''}><summary>סינון מתקדם</summary><div class="gpf"><label>קפיצה מ-%${inp('ch','type="number" min="8" step="1" inputmode="decimal"')}</label><label>ווליום מפי${inp('vx','type="number" min="1.5" step="0.5" inputmode="decimal"')}</label>
      <label>RS מ-${inp('rs','type="number" min="1" max="99" step="1" inputmode="numeric" placeholder="הכל"')}</label><label>מחיר מ-$${inp('px','type="number" min="0" step="1" inputmode="decimal" placeholder="הכל"')}</label>
      <label>S&P 500 ביום הקפיצה${sel('mk',[['','הכל'],['1','מעל ממוצע 50'],['0','מתחת לממוצע 50']])}</label>
      <label>סקטור${sel('sec',[['','הכל']].concat(secs.map(x=>[x,x])))}</label>
      <label>השפל של יום הקפיצה${sel('st',[['','הכל'],['h','לא נשבר'],['b','נשבר']])}</label></div></details>
      <div class="gpf gpr"><b>כללי העסקה</b><label>כניסה${sel('en',[['c','בסגירת יום הקפיצה'],['o','בפתיחת היום הבא']])}</label><label>סטופ התחלתי${sel('is',[['1','הנמוך של יום הקפיצה'],['0','בלי']])}</label></div><div id="gpOut"><div class="empty">טוען…</div></div>`; }
  gpYears().then(ys=>{ const f=GP.f, K=GPK, ix=stockIndex(), q=String(f.q).trim().toUpperCase();
    GP.rows=[].concat(...ys.map(y=>GP.Y[y])).filter(r=>(!f.from||r[K.d]>=f.from)&&(!f.to||r[K.d]<=f.to)&&r[K.ch]>=f.ch&&r[K.vx]>=f.vx&&(f.rep===''||(f.rep==='u'?r[K.rep]==null:r[K.rep]===+f.rep))
      &&(!f.st||(f.st==='b')===(r[K.brk]!=null))&&(!q||r[K.t]===q)&&(!f.sec||(ix[r[K.t]]||{}).sec===f.sec)&&(f.rs===''||(r[K.rs]!=null&&r[K.rs]>=+f.rs))&&(f.px===''||r[K.c]>=+f.px)&&(f.mk===''||r[K.mk]===+f.mk));
    GP.rows.forEach(r=>{ r._s=[gpEx(r,10,1),gpEx(r,20,2),gpEx(r,50,4)]; });
    gpDraw(); }); }
function gpDraw(){ const o=$('gpOut'); if(!o) return; const K=GPK, R=GP.rows, so=GP.so, ix=stockIndex(), si=['s10','s20','s50'].indexOf(so.c), val=si>=0?(r=>r._s[si]?r._s[si].r:null):(r=>r[K[so.c]]);
  const S=GP.S=[...R].sort((a,b)=>{ const x=val(a),y=val(b); if(x==null) return y==null?0:1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*so.d||(a[K.d]<b[K.d]?1:-1); });
  const pc=v=>v==null?'—':`<span class="num ${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(1)}%</span>`, dy=d=>{ const p=d.split('-'); return `${+p[2]}.${+p[1]}.${p[0].slice(2)}`; }, nm=v=>`<span class="num">${v}</span>`;
  /* the summary, one line per stop over the rows of the filter: median, average (= the expectancy of one trade), share of winners, the average winner and loser and their ratio */
  const stat=(lb,i)=>{ const E=R.map(r=>r._s[i]).filter(Boolean), v=E.map(e=>e.r).sort((a,b)=>a-b), n=v.length; if(!n) return `<tr><td>${lb}</td>${'<td>—</td>'.repeat(4)}<td class="x">—</td><td class="x">—</td><td class="x">—</td></tr>`;
    const av=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null, md=n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2, W=v.filter(x=>x>0), L=v.filter(x=>x<=0), aw=av(W), al=av(L), hd=E.map(e=>e.d).sort((a,b)=>a-b);
    return `<tr><td>${lb}</td><td>${pc(av(v))}</td><td>${nm((W.length/n*100).toFixed(0)+'%')}</td><td>${pc(aw)}</td><td>${pc(al)}</td><td class="x">${aw!=null&&al<0?nm((aw/-al).toFixed(1)):'—'}</td><td class="x">${pc(md)}</td><td class="x">${nm(hd[Math.floor(hd.length/2)])} ימים · ${nm(n.toLocaleString('en-US'))} עסקאות</td></tr>`; };
  const brk=R.filter(r=>r[K.brk]!=null).length, H=[['קפיצה','ch'],['ווליום','vx'],['סטופ 10','s10'],['סטופ 20','s20'],['סטופ 50','s50']], th=(l,k,c)=>`<th data-gps="${k}" class="${so.c===k?'on':''}${c||''}">${l}${so.c===k?(so.d<0?' ↓':' ↑'):''}</th>`;
  /* the market value on the jump day, estimated: today's value x (that day's close / the last close). Splits are in the prices; share issues and buybacks since are not */
  const cap=GP.cap=r=>{ const c=capNum((ix[r[K.t]]||{}).cap), v=c&&r[K.lc]>0?c*r[K.c]/r[K.lc]:0; return v?'$'+(v>=1e12?(v/1e12).toFixed(1)+'T':v>=1e9?(v/1e9).toFixed(v>=1e10?0:1)+'B':Math.round(v/1e6)+'M'):''; };
  const stp=e=>e?pc(e.r)+`<small>${e.d} י׳${e.o?' · פתוח':e.lw?' · שפל':''}</small>`:'—';
  o.innerHTML=`<div class="mlh"><span>${R.length.toLocaleString('en-US')} קפיצות · ${new Set(R.map(r=>r[K.t])).size.toLocaleString('en-US')} מניות · השפל של יום הקפיצה נשבר ב-${R.length?(brk/R.length*100).toFixed(0):0}% מהן · נכון לסגירת ${dm(GP.ix.asOf)}</span>${R.length?`<span class="mlhb"><button type="button" class="mlcp" data-gpv="t" aria-pressed="${GP.v!=='g'}">טבלה</button><button type="button" class="mlcp" data-gpv="g" aria-pressed="${GP.v==='g'}">גרפים</button>${GP.v==='g'?'':hvBigBtn()}<button type="button" class="mlcp" data-gpcsv>הורדת CSV</button></span>`:''}</div>
    ${R.length?`<div class="gpw gps"><table class="mlt"><thead><tr><th>יציאה</th><th>ממוצע לעסקה</th><th>מרוויחות</th><th>רווח ממוצע</th><th>הפסד ממוצע</th><th class="x">יחס רווח להפסד</th><th class="x">חציון</th><th class="x">חציון בפוזיציה</th></tr></thead><tbody>
      ${stat('סטופ 10',0)}${stat('סטופ 20',1)}${stat('סטופ 50',2)}</tbody></table></div>
    ${gpSimHtml(R)}
    ${GP.v==='g'?`<div class="gpg">${S.slice(0,GP.gn).map((r,i)=>`<a class="hvk" href="#stock/${encodeURIComponent(r[K.t])}" data-gpk="${i}"><span class="sk" style="display:block;height:210px"></span></a>`).join('')}</div>
    ${S.length>GP.gn?`<button type="button" class="mlcp gpm" data-gpmore>עוד ${Math.min(12,S.length-GP.gn)} מתוך ${(S.length-GP.gn).toLocaleString('en-US')}</button>`:''}`:`<div class="gpw"><table class="mlt"><thead><tr><th class="${so.c==='t'||so.c==='d'?'on':''}"><span data-gps="t">מניה${so.c==='t'?(so.d<0?' ↓':' ↑'):''}</span><span class="gpd" data-gps="d">תאריך${so.c==='d'?(so.d<0?' ↓':' ↑'):''}</span></th>${th('תאריך','d',' gx')}${H.map(([l,k])=>th(l,k)).join('')}</tr></thead><tbody>${S.slice(0,GP.n).map(r=>{ const t=r[K.t], g=` data-gd="${esc(r[K.d])}" data-gj="${+r[K.ch]}" data-gv="${+r[K.vx]}"`;
      return `<tr><td><a class="mls" href="#stock/${encodeURIComponent(t)}"${g}><b dir="ltr">${esc(t)}</b></a><button type="button" class="mlgc" data-mlgc="${esc(t)}" data-gd="${esc(r[K.d])}" aria-label="גרף יום הקפיצה של ${esc(t)}">${OC_I.cnd||'▮'}</button><small class="gpd num">${dy(r[K.d])}${cap(r)?`<br>${cap(r)}`:''}</small></td><td class="gx"><span class="num">${dy(r[K.d])}</span>${cap(r)?`<small class="gpc num">${cap(r)}</small>`:''}</td><td>${pc(r[K.ch])}</td><td><span class="num"><span class="gx">פי </span>${r[K.vx]}</span></td><td>${stp(r._s[0])}</td><td>${stp(r._s[1])}</td><td>${stp(r._s[2])}</td></tr>`; }).join('')}</tbody></table></div>
    ${S.length>GP.n?`<button type="button" class="mlcp gpm" data-gpmore>עוד ${Math.min(200,S.length-GP.n)} מתוך ${(S.length-GP.n).toLocaleString('en-US')}</button>`:''}`}
    <details class="gpx" data-gpd="lg"${GP.op.lg?' open':''}><summary>איך זה מחושב</summary><p class="legend">"סטופ 10 / 20 / 50": התשואה מהכניסה עד היציאה. יציאה לפי מה שקורה קודם: המחיר יורד מתחת לנמוך של יום הקפיצה (מסומן "שפל"; היציאה במחיר הנמוך, או בפתיחה אם היא נפתחה מתחתיו), או סגירה ראשונה מתחת לממוצע הנע (10, 20 או 50 ימים; נדרך רק אחרי סגירה מעל הממוצע). ליד התשואה: מספר ימי המסחר בפוזיציה (י׳). "פתוח": עוד לא הייתה יציאה, והמספר הוא התשואה עד עכשיו. "ממוצע לעסקה" הוא התוחלת: מה שיוצא בממוצע מכל קפיצה בסינון. בלי עמלות, בלי החלקה במחיר ובלי מס. מתחת לתאריך: שווי השוק ביום הקפיצה, משוער (השווי היום כפול יחס המחירים; בלי הנפקות ורכישות עצמיות מאז). בגרף של כל שורה: שלושת הממוצעים ונקודות היציאה. קפיצה ביום שלפני דוח לא נכללת. שאר הנתונים (תשואה אחרי 5 עד 60 ימים, שיא ושפל, דוח, RS, מחירי היציאה) נמצאים בקובץ ה-CSV. המאגר כולל רק מניות שנמצאות היום באתר: מניות שנמחקו מהמסחר חסרות, ולכן התוצאות ההיסטוריות נוטות להיראות טובות מהמציאות. מחירים מותאמים לפיצולים, בלי דיבידנדים.</p></details>`:'<div class="empty">אין קפיצות שמתאימות לסינון.</div>'}`;
  if(GP.io) GP.io.disconnect();
  if(GP.v==='g'){ GP.io=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; GP.io.unobserve(e.target); const c=e.target, r=S[+c.dataset.gpk]; if(!r) return;
      ocEnsure(r[K.t]).then(()=>{ if(c.isConnected) c.innerHTML=hvcHtml(r[K.t],{gd:r[K.d],gj:String(r[K.ch]),gv:String(r[K.vx])},1)||'<span class="hge">אין נתוני גרף</span>'; }).catch(()=>{ if(c.isConnected) c.innerHTML='<span class="hge">אין נתוני גרף</span>'; }); }),{rootMargin:'300px'});
    o.querySelectorAll('.hvk').forEach(c=>GP.io.observe(c)); } }
/* the chart view's large window: a click on a card opens the same drawing big, with a cursor that reads the candle under it (date, open / high / low / close, change, volume) and the price at its height */
function gpModal(r){ const K=GPK, t=r[K.t]; gpModalClose(); const m=document.createElement('div'); m.id='gpm'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); m.setAttribute('aria-label','גרף הקפיצה של '+t);
  const ph=innerWidth<640, html=hvcHtml(t,{gd:r[K.d],gj:String(r[K.ch]),gv:String(r[K.vx])},{W:ph?Math.max(300,innerWidth-54):1000,H:ph?250:400,VH:ph?54:86}); if(!html) return;
  m.innerHTML=`<div class="gpmw"><button type="button" class="gpmx" data-gpmx aria-label="סגירה">×</button>${html.replace('<svg ','<div class="gpmi"></div><svg ')}<a class="gpml" href="#stock/${encodeURIComponent(t)}">לעמוד המניה ←</a></div>`;
  m._g=HVC.g; m._f=document.activeElement; document.body.appendChild(m); const svg=m.querySelector('svg'); svg.insertAdjacentHTML('beforeend','<g class="gpmc" style="display:none" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"><line class="v"/><line class="h"/></g>');
  const info=m.querySelector('.gpmi'), g=m._g, cur=svg.querySelector('.gpmc'), f=v=>v>=1000?v.toLocaleString('en-US',{maximumFractionDigits:0}):v.toFixed(2), vol=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(1)+'M':v>=1e3?Math.round(v/1e3)+'K':String(v||0);
  const mv=e=>{ if(e.touches) m._tt=Date.now(); const b=svg.getBoundingClientRect(), p=e.touches?e.touches[0]:e, x=(p.clientX-b.left)/b.width*g.W, y=(p.clientY-b.top)/b.height*g.HH, i=Math.max(0,Math.min(g.B.length-1,Math.floor(x/g.cw))), c=g.B[i], pv=i?g.B[i-1].c:null, cx=g.cw*(i+.5), d=String(c.d).split('-');
    cur.style.display=''; const V=cur.querySelector('.v'), H=cur.querySelector('.h'); V.setAttribute('x1',cx); V.setAttribute('x2',cx); V.setAttribute('y1',0); V.setAttribute('y2',g.HH); const inP=y>=0&&y<=g.H; H.style.display=inP?'':'none'; if(inP){ H.setAttribute('x1',0); H.setAttribute('x2',g.W); H.setAttribute('y1',y); H.setAttribute('y2',y); }
    const ch=pv?(c.c/pv-1)*100:null; info.innerHTML=`<b>${+d[2]}.${+d[1]}.${d[0].slice(2)}</b><span>O <b>${f(c.o)}</b></span><span>H <b>${f(c.h)}</b></span><span>L <b>${f(c.l)}</b></span><span>C <b>${f(c.c)}</b></span>${ch==null?'':`<b class="${ch>=0?'up':'down'}">${ch>0?'+':''}${ch.toFixed(2)}%</b>`}<span>Vol <b>${vol(c.v)}</b></span>${inP?`<span>Cursor <b>${f(g.mx-(y-4)/(g.H-8)*(g.mx-g.mn))}</b></span>`:''}`; };
  svg.addEventListener('mousemove',mv); svg.addEventListener('touchstart',mv,{passive:true}); svg.addEventListener('touchmove',mv,{passive:true}); svg.addEventListener('mouseleave',()=>{ if(Date.now()-(m._tt||0)>800) cur.style.display='none'; });   /* a touch leaves the cursor where the finger was */
  m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('[data-gpmx]')||e.target.closest('.gpml')) gpModalClose(); }); m.querySelector('.gpmx').focus(); }
function gpModalClose(){ const m=$('gpm'); if(!m) return; const f=m._f; m.remove(); try{ if(f&&f.isConnected) f.focus(); }catch(e){} }
document.addEventListener('keydown',e=>{ if(e.key==='Escape') gpModalClose(); }); addEventListener('hashchange',gpModalClose);
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('a.hvk[data-gpk]'); if(!c||e.metaKey||e.ctrlKey||e.shiftKey||e.button) return; const r=(GP.S||[])[+c.dataset.gpk]; if(!r||!c.querySelector('svg')) return; e.preventDefault(); gpModal(r); },true);   /* on the way down: the site's quick view, which opens on every stock link, then sees the click as handled */
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-gptab]'); if(!b) return; try{ history.replaceState(null,'',b.dataset.gptab==='hist'?'#gaps?':'#gaps'); }catch(_){} if(b.dataset.gptab==='hist'&&GP.f) gpToUrl(); renderGaps(); });
/* which folding blocks of the archive are open (the simulation, the explanation): the page is redrawn on every change, so the choice is kept here. toggle does not bubble: caught on the way down */
document.addEventListener('toggle',e=>{ const d=e.target, k=d&&d.dataset&&d.dataset.gpd; if(!k) return; const was=!!GP.op[k]; GP.op[k]=d.open; if(k==='sim'&&d.open&&!was) gpDraw(); },true);
document.addEventListener('change',e=>{ const i=e.target.closest&&e.target.closest('[data-gpf]'); if(!i||!GP.f) return; const k=i.dataset.gpf; GP.f[k]=k==='ch'?Math.max(8,+i.value||8):k==='vx'?Math.max(1.5,+i.value||1.5):i.value; GP.n=200; GP.gn=12; gpToUrl(); renderGaps(); });
document.addEventListener('input',e=>{ const i=e.target.closest&&e.target.closest('[data-gpf="q"]'); if(!i||!GP.f) return; GP.f.q=i.value; GP.n=200; GP.gn=12; gpToUrl(); renderGaps(); });
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-gps],[data-gpmore],[data-gpcsv],[data-gpv]'); if(!c) return;
  if(c.dataset.gpv){ GP.v=c.dataset.gpv==='g'?'g':'t'; try{ localStorage.setItem('gpv',GP.v); }catch(_){} gpDraw(); return; }
  if(c.dataset.gps){ const k=c.dataset.gps; GP.so=GP.so.c===k?{c:k,d:-GP.so.d}:{c:k,d:k==='t'?1:-1}; GP.n=200; GP.gn=12; gpDraw(); return; }
  if(c.hasAttribute('data-gpmore')){ if(GP.v==='g') GP.gn+=12; else GP.n+=200; gpDraw(); return; }
  const ix=stockIndex(), cols=GP.ix.k, q=v=>v==null?'':/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v, f1=e=>e?[+e.r.toFixed(1),e.d,e.o?'open':e.lw?'low':'ma']:['','',''];   /* the CSV: every row of the filter in the table's order (not only the first 200), plus sector, industry and the three trades as shown */
  const txt=[cols.concat(['sector','industry','cap_then_est','stop10_ret','stop10_days','stop10_exit','stop20_ret','stop20_days','stop20_exit','stop50_ret','stop50_days','stop50_exit']).join(',')].concat((GP.S||GP.rows).map(r=>r.concat([(ix[r[0]]||{}).sec||'',(ix[r[0]]||{}).ind||'',GP.cap?GP.cap(r):''],...r._s.map(f1)).map(q).join(','))).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv'})); a.download='wallstreeter-gaps.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); });

/* the portfolio simulation over the rows of the filter: a fixed starting sum, each day's jumps taken in the chosen order while a slot and cash are free,
   position size by the risk to the first stop (or a fixed share when that stop is off), a cost on each side, exits as in the table (gpEx).
   The value moves only when a trade closes: open positions are carried at cost, so the drawdown inside a trade is not seen (said under the chart) */
function gpSim(R){ const K=GPK, s=GP.sim, cal=GP.ix.cal||[], ci=GP.ci||(GP.ci=new Map(cal.map((d,i)=>[d,i]))), mi={10:0,20:1,50:2}[s.m], lowOn=GP.f.is!=='0', o1=GP.f.en==='o', pk=K[s.pk], by=new Map();
  R.forEach(r=>{ const e=r._s[mi], i=ci.get(r[K.d]); if(!e||i==null) return; const a=i+(o1?1:0); if(a>=cal.length) return; if(!by.has(a)) by.set(a,[]); by.get(a).push([r,e,i+e.d]); });
  if(!by.size) return null; const d0=Math.min(...by.keys()); let cash=100, pos=[], eq=[[cal[d0],100]], skipped=0; const T=[], val=()=>cash+pos.reduce((a,p)=>a+p.sz,0);
  for(let d=d0;d<cal.length;d++){ let ch=false;
    pos=pos.filter(p=>{ if(p.x>d) return true; const pnl=p.sz*(p.e.r/100)-p.sz*s.cost/100*2; cash+=p.sz+pnl; T.push({r:p.r,pnl}); ch=true; return false; });
    const C=by.get(d); if(C){ C.sort((a,b)=>(b[0][pk]??-1)-(a[0][pk]??-1)); for(const [r,e,x] of C){ if(pos.length>=s.n){ skipped++; continue; }
        const E=val(), en=o1?r[K.o1]:r[K.c], dist=lowOn?Math.max(.01,(en-r[K.l])/en):0, sz=Math.min(dist?E*s.risk/100/dist:E*s.mp/100,E*s.mp/100,cash);
        if(!(sz>E*.001)){ skipped++; continue; } cash-=sz; pos.push({r,e,x:Math.max(x,d+1),sz}); } }   /* a trade closes on a later day than it opens, so the two passes of one day stay in order */
    if(ch) eq.push([cal[d],val()]); }
  pos.forEach(p=>{ cash+=p.sz*(1+p.e.r/100); T.push({r:p.r,pnl:p.sz*p.e.r/100}); }); eq.push([cal[cal.length-1],cash]);   /* still open on the last day: marked at the last close */
  return {eq,T,skipped}; }
function gpSimHtml(R){ const s=GP.sim; if(!GP.op.sim) return `<details class="gpsm" data-gpd="sim"><summary><b>סימולטור תיק</b><span>מה היה קורה לתיק שלוקח את הקפיצות שבסינון</span></summary></details>`;   /* folded: not run */
  const A=gpSim(R); if(!A||A.T.length<2) return `<details class="gpsm" data-gpd="sim" open><summary><b>סימולטור תיק</b></summary><div class="empty">אין מספיק עסקאות בסינון.</div></details>`;
  const eq=A.eq, T=A.T, end=eq[eq.length-1][1], yrs=Math.max(.1,(new Date(eq[eq.length-1][0])-new Date(eq[0][0]))/31557600000), cagr=(Math.pow(end/100,1/yrs)-1)*100;
  let pk=0, dd=0, st=0, mst=0; eq.forEach(([,v])=>{ pk=Math.max(pk,v); dd=Math.min(dd,(v/pk-1)*100); }); T.forEach(t=>{ st=t.pnl<=0?st+1:0; mst=Math.max(mst,st); });
  const gp=T.reduce((a,t)=>a+Math.max(0,t.pnl),0), bend=T.length>20&&gp>0?[...T].sort((a,b)=>b.pnl-a.pnl).slice(0,10).reduce((a,t)=>a+Math.max(0,t.pnl),0)/gp*100:null, wins=T.filter(t=>t.pnl>0).length;
  const pc=v=>`<b class="num ${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${Math.abs(v)>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(1)}%</b>`, YR={}; eq.forEach(([d,v])=>{ YR[d.slice(0,4)]=v; });
  let pv=100; const yrow=Object.keys(YR).sort().map(y=>{ const r=(YR[y]/pv-1)*100; pv=YR[y]; return `<span>${y} ${pc(r)}</span>`; }).join('');
  /* the curve: value on a log scale (equal distances = equal % moves), time by the calendar */
  const W=innerWidth<640?340:700, H=innerWidth<640?170:200, pl=6, pr=52, pt=8, pb=18, t0=+new Date(eq[0][0]), t1=+new Date(eq[eq.length-1][0]), lo=Math.log(Math.min(...eq.map(e=>e[1]))*.97), hi=Math.log(Math.max(...eq.map(e=>e[1]))*1.03),
    X=d=>pl+(+new Date(d)-t0)/((t1-t0)||1)*(W-pl-pr), Y=v=>pt+(hi-Math.log(v))/((hi-lo)||1)*(H-pt-pb), P=eq.map(([d,v])=>[X(d),Y(v),d,v]); GP.eqP=P; GP.eqW=W;
  const tk=[...new Set([Math.exp(lo)/.97,100,Math.exp(hi)/1.03].map(v=>+v.toPrecision(3)))].filter(v=>v>0).filter((v,i,a)=>v===100||Math.abs(Y(v)-Y(100))>=16), yl=Object.keys(YR).sort().filter((y,i,a)=>a.length<=6||innerWidth>=640||i%2===a.length%2);   /* a tick too close to the 0% line is dropped; phones show every second year */
  return `<details class="gpsm" data-gpd="sim" open><summary><b>סימולטור תיק</b><span>על ${R.length.toLocaleString('en-US')} הקפיצות שבסינון · ${GP.f.en==='o'?'כניסה בפתיחת היום הבא':'כניסה בסגירת יום הקפיצה'} · ${GP.f.is!=='0'?'סטופ התחלתי בנמוך':'בלי סטופ התחלתי'}</span></summary>
    <div class="gpf"><label>יציאה<select data-gpsm="m">${[10,20,50].map(m=>`<option value="${m}"${s.m===m?' selected':''}>סטופ ${m}</option>`).join('')}</select></label>
      <label>${GP.f.is!=='0'?'סיכון לעסקה %':'גודל פוזיציה %'}<input type="number" data-gpsm="${GP.f.is!=='0'?'risk':'mp'}" value="${GP.f.is!=='0'?s.risk:s.mp}" min="0.1" max="100" step="0.1" inputmode="decimal"></label>
      ${GP.f.is!=='0'?`<label>פוזיציה מקסימלית %<input type="number" data-gpsm="mp" value="${s.mp}" min="1" max="100" step="1" inputmode="decimal"></label>`:''}
      <label>פוזיציות בו-זמנית<input type="number" data-gpsm="n" value="${s.n}" min="1" max="100" step="1" inputmode="numeric"></label>
      <label>עלות לכל צד %<input type="number" data-gpsm="cost" value="${s.cost}" min="0" max="5" step="0.05" inputmode="decimal"></label>
      <label>כשיש כמה קפיצות ביום<select data-gpsm="pk">${[['vx','ווליום הגבוה קודם'],['rs','RS הגבוה קודם'],['ch','הקפיצה הגדולה קודם']].map(([v,l])=>`<option value="${v}"${s.pk===v?' selected':''}>${l}</option>`).join('')}</select></label></div>
    <div class="gpsk"><span>סה"כ ${pc(end-100)}</span><span>שנתי ${pc(cagr)}</span><span>ירידה מקסימלית מהשיא ${pc(dd)}</span><span>מרוויחות <b class="num">${(wins/T.length*100).toFixed(0)}%</b></span><span>רצף הפסדים ארוך ביותר <b class="num">${mst}</b></span><span>עסקאות <b class="num">${T.length.toLocaleString('en-US')}</b></span><span>לא נלקחו <b class="num">${A.skipped.toLocaleString('en-US')}</b></span>${bend!=null?`<span>10 העסקאות הגדולות הביאו <b class="num">${bend.toFixed(0)}%</b> מכל הרווחים</span>`:''}</div>
    <div class="gpsc"><svg viewBox="0 0 ${W} ${H}" data-gpeq style="direction:ltr" role="img" aria-label="עקומת ההון של הסימולציה">${tk.map(v=>{ const y=Y(v); return y<pt-1||y>H-pb+1?'':`<line x1="${pl}" x2="${W-pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="1"/><text x="${W-pr+5}" y="${(y+3.5).toFixed(1)}" font-size="10.5" fill="var(--muted)">${(v-100>0?'+':'')+(v>=1000?Math.round(v-100).toLocaleString('en-US'):(v-100).toFixed(0))}%</text>`; }).join('')}
      ${yl.slice(1).map(y=>{ const x=X(y+'-01-01'); return x<pl+14||x>W-pr-14?'':`<text x="${x.toFixed(1)}" y="${H-4}" font-size="10.5" fill="var(--muted)" text-anchor="middle">${y}</text>`; }).join('')}
      <path d="${P.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('')}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><g class="gpsx" hidden><line y1="${pt}" y2="${H-pb}" stroke="var(--muted)" stroke-width="1"/><circle r="4" fill="var(--accent)" stroke="var(--panel)" stroke-width="2"/></g></svg><div class="gpst" hidden></div></div>
    <div class="gpsy">${yrow}</div>
    <p class="legend">התיק מתחיל ב-100. בכל יום נלקחות הקפיצות שבסינון לפי הסדר שנבחר, כל עוד יש מקום ומזומן. ${GP.f.is!=='0'?'גודל הפוזיציה נקבע כך שיציאה בנמוך של יום הקפיצה תעלה את אחוז הסיכון שנבחר מהתיק, עד לפוזיציה המקסימלית.':'כל פוזיציה היא אחוז קבוע מהתיק.'} שווי התיק מתעדכן רק כשעסקה נסגרת, ולכן הירידה האמיתית, בתוך עסקאות פתוחות, עמוקה מהמספר שכאן. הציר לוגריתמי. בלי מס, בלי ריבית על המזומן, ובלי מניות שנמחקו מהמסחר: התוצאה נוטה להיראות טובה מהמציאות.</p></details>`; }
document.addEventListener('change',e=>{ const i=e.target.closest&&e.target.closest('[data-gpsm]'); if(!i) return; const k=i.dataset.gpsm, lim={m:[10,50],risk:[.1,100],mp:[1,100],n:[1,100],cost:[0,5]}[k];
  GP.sim[k]=k==='pk'?(['vx','rs','ch'].includes(i.value)?i.value:'vx'):Math.max(lim[0],Math.min(lim[1],+i.value||lim[0])); gpDraw(); });
/* the curve's hover / touch read-out: the nearest closed-trade point, its date and the value */
['mousemove','touchstart','touchmove','mouseleave'].forEach(ev=>document.addEventListener(ev,e=>{ const svg=e.target.closest&&e.target.closest('svg[data-gpeq]'), box=document.querySelector('.gpsc'); if(!box) return; const g=box.querySelector('.gpsx'), tip=box.querySelector('.gpst');
  if(!svg||ev==='mouseleave'||!GP.eqP){ if(g&&!svg){ g.setAttribute('hidden',''); tip.hidden=true; } return; }
  const r=svg.getBoundingClientRect(), cx=(e.touches?e.touches[0].clientX:e.clientX), x=(cx-r.left)/r.width*GP.eqW; let b=GP.eqP[0]; GP.eqP.forEach(p=>{ if(Math.abs(p[0]-x)<Math.abs(b[0]-x)) b=p; });
  g.removeAttribute('hidden'); g.querySelector('line').setAttribute('x1',b[0]); g.querySelector('line').setAttribute('x2',b[0]); g.querySelector('circle').setAttribute('cx',b[0]); g.querySelector('circle').setAttribute('cy',b[1]);
  const v=b[3]-100, p=b[2].split('-'); tip.hidden=false; tip.innerHTML=`<span class="num">${+p[2]}.${+p[1]}.${p[0].slice(2)}</span> <b class="num ${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${Math.abs(v)>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(1)}%</b>`; tip.style.left=Math.max(0,Math.min(r.width-110,b[0]/GP.eqW*r.width-55))+'px'; },{passive:true}));

/* ---------- funds: what well-known funds hold, from the quarterly 13F reports they file with the SEC (funds13f.json <- scripts/funds13f.py) ----------
   #funds = the overview across the funds · #funds/list = the funds · #funds/<id> = one fund.
   Change = the number of shares against the previous report (a = new / add / cut / hold, c = % change). Facts only */
let F13=null, F13L=null; const F13S={cur:'',fid:'',fl:'all',all:false,more:{},open:{},tab:'buy'};
const f13Load=()=>F13L||(F13L=fetch('funds13f.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>(F13=d&&Array.isArray(d.funds)&&d.funds.length?d:null)).catch(()=>null));
const f13Q=d=>`רבעון ${Math.ceil(+String(d).slice(5,7)/3)} ${String(d).slice(0,4)}`, f13D=d=>{ const q=String(d||'').split('-'); return q.length===3?`${+q[2]}.${+q[1]}.${q[0]}`:''; };
const f13N=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(v>=1e8?0:1)+'M':v>=1e4?Math.round(v/1e3)+'K':Math.round(v).toLocaleString('en-US');
const f13Pc=w=>(w>=9.95?w.toFixed(1):w.toFixed(2))+'%', f13Cp=c=>c>=1000?'פי '+Math.round(c/100+1):(c>=100?Math.round(c):String(+c.toFixed(c<1?2:1)))+'%', f13Cn=n=>n===1?'קרן אחת':`<b>${n}</b> קרנות`;
function f13Stk(r){ const s=r.t&&stockIndex()[r.t], nm=s?(s.co||r.n):r.n;
  return s?`<a class="f13s" href="#stock/${encodeURIComponent(r.t)}"><b>${esc(r.t)}</b><span dir="auto">${esc(nm)}</span></a>`:`<span class="f13s">${r.t?`<b>${esc(r.t)}</b>`:''}<span dir="auto">${esc(nm)}</span></span>`; }   /* dir=auto: a long English name is cut at its end, not at its start */
const f13Chg=r=>r.a==='new'?'<span class="f13b up">חדש</span>':r.a==='add'?`<span class="f13b up">הוגדל ${f13Cp(r.c)}</span>`:r.a==='cut'?`<span class="f13b dn">הוקטן ${f13Cp(-r.c)}</span>`:r.c==null?'<span class="f13b">אין דוח קודם</span>':'<span class="f13b">ללא שינוי</span>';
/* the overview: tabs (bought / sold / held), one table: stock, how many funds (bar out of the funds that reported), breakdown; a row opens the funds */
function f13Ov(D){ const A=D.agg, by={}; D.funds.forEach(f=>{ by[f.id]=f; });
  if(!A) return '<div class="empty">עדיין אין מספיק דוחות לרבעון הזה.</div>';
  const fc=(id,cls,tag)=>by[id]?`<a class="f13f ${cls}" href="#funds/${esc(id)}">${esc(by[id].he)}<i>${tag}</i></a>`:'';
  const TB={buy:{l:'נקנו',h:`נכנסו לפוזיציה חדשה, או הגדילו את מספר המניות ב-${D.move}% ומעלה.`,rows:A.buy,cnt:r=>r.new.length+r.add.length,
        sub:r=>[r.new.length?`<span class="up">${r.new.length} נכנסו</span>`:'',r.add.length?`<span>${r.add.length} הגדילו</span>`:''].filter(Boolean).join(' · '),
        fs:r=>r.new.map(id=>fc(id,'up','נכנסה')).join('')+r.add.map(id=>fc(id,'','הגדילה')).join('')},
      sell:{l:'נמכרו',h:`מכרו את כל ההחזקה, או הקטינו את מספר המניות ב-${D.move}% ומעלה.`,rows:A.sell,cnt:r=>r.out.length+r.cut.length,
        sub:r=>[r.out.length?`<span class="dn">${r.out.length} יצאו</span>`:'',r.cut.length?`<span>${r.cut.length} הקטינו</span>`:''].filter(Boolean).join(' · '),
        fs:r=>r.out.map(id=>fc(id,'dn','יצאה')).join('')+r.cut.map(id=>fc(id,'','הקטינה')).join('')},
      held:{l:'מוחזקות',h:`החזקות של ${D.sig}% מהתיק ומעלה. בפירוט: המשקל הגבוה ביותר בתיק של קרן.`,rows:A.held,cnt:r=>r.f.length,
        sub:r=>`<span>עד <span class="num">${f13Pc(r.f[0][1])}</span> מהתיק</span>`,
        fs:r=>r.f.map(z=>fc(z[0],'',`<span class="num">${f13Pc(z[1])}</span>`)).join('')}};
  const k=TB[F13S.tab]?F13S.tab:'buy', T=TB[k], rows=T.rows||[], lim=F13S.more[k]?Math.min(rows.length,40):10;
  const tabs=Object.entries(TB).map(([q,o])=>`<button type="button" role="tab" data-f13tab="${q}" class="${q===k?'on':''}" aria-selected="${q===k}">${o.l}</button>`).join('');
  const body=rows.slice(0,lim).map((r,i)=>{ const id=k+i, op=!!F13S.open[id], n=T.cnt(r);
    return `<div class="f13row${op?' open':''}"><button type="button" class="f13rb" data-f13x="${id}" aria-expanded="${op}" aria-controls="f13x_${id}"><span class="f13i">${i+1}</span><span class="f13sx">${f13Stk(r).replace(/<a /,'<span ').replace(/<\/a>$/,'</span>')}</span>
      <span class="f13bar"><i style="width:${(n/A.n*100).toFixed(1)}%"></i></span><b class="num f13cnt">${n}</b><span class="f13sb2">${T.sub(r)}</span><span class="f13car" aria-hidden="true">▾</span></button>
      <div class="f13fs${op?'':' hidden'}" id="f13x_${id}">${r.t&&stockIndex()[r.t]?`<a class="f13go" href="#stock/${encodeURIComponent(r.t)}">לדף המניה ←</a>`:''}${T.fs(r)}</div></div>`; }).join('');
  return `<div class="f13tabs" role="tablist">${tabs}</div><p class="f13h">${T.h}</p>
    ${rows.length?`<div class="f13tb"><div class="f13thd"><span>#</span><span>מניה</span><span>מספר קרנות (מתוך ${A.n})</span><span>פירוט</span><span></span></div>${body}</div>${rows.length>lim?`<button type="button" class="f13m" data-f13more="${k}">הצג עוד ${Math.min(40,rows.length)-lim} ↓</button>`:''}`:'<div class="empty">אין נתונים לרבעון הזה.</div>'}
    <p class="legend">${f13Q(D.period)}, נכון ל-${f13D(D.period)}. ${A.n} מתוך ${D.funds.length} הקרנות כבר דיווחו על הרבעון. דוחות 13F מוגשים עד 45 יום אחרי סוף הרבעון, ולכן הם מראים מצב של לפני כמה שבועות. לחיצה על שורה מציגה אילו קרנות, ולחיצה על שם קרן פותחת את התיק שלה. מידע בלבד, לא ייעוץ השקעות.</p>`; }
/* the funds, largest reported portfolio first */
function f13List(D){ return `<p class="f13note">${D.funds.length} קרנות, מהתיק המדווח הגדול לקטן. לחיצה על קרן פותחת את כל ההחזקות שלה ואת השינויים מול הרבעון הקודם.</p><div class="f13ks">${D.funds.map(f=>{
    const t3=f.top.slice(0,3).map(r=>`<span><b>${esc(r.t||r.n)}</b> <span class="num">${Math.round(r.w)}%</span></span>`).join(''), c=f.cnt||{};
    return `<a class="f13k" href="#funds/${esc(f.id)}"><span class="f13kn"><b>${esc(f.he)}</b><small>${esc(f.name)}</small></span><span class="f13kw">${esc(f.who)}</span>
      <span class="f13kv"><span><b class="num">${fmtBig(f.val)}</b>שווי מדווח</span><span><b class="num">${f.n}</b>מניות</span><span><b class="num">${Math.round(f.t10)}%</b>ב-10 הגדולות</span></span>
      <span class="f13kt">${t3}</span><span class="f13ka">${f.prev?`<i class="up">${c.new} חדשות</i><i class="up">${c.add} הוגדלו</i><i class="dn">${c.cut} הוקטנו</i><i class="dn">${c.out} נמכרו</i>`:''}${f.period!==D.period?`<i class="am">הדוח האחרון: ${f13Q(f.period)}</i>`:''}</span></a>`; }).join('')}</div>`; }
/* one fund: the figures of the report, the holdings with the change against the previous report, what was sold out, options */
function f13Fund(D,f){ const rows=f.top||[], fl=F13S.fl, sel=fl==='all'?rows:rows.filter(r=>r.a===fl), lim=fl==='all'&&!F13S.all&&sel.length>20?15:sel.length, mx=Math.max(1,...rows.map(r=>r.w)), c=f.cnt||{}, n=k=>rows.filter(r=>r.a===k).length;
  const chip=(k,l,q)=>`<button type="button" data-f13fl="${k}" class="${fl===k?'on':''}" aria-pressed="${fl===k}">${l} <span class="num">${q}</span></button>`, tile=(l,v,sm)=>`<div class="f13tl"><span>${l}</span><b>${v}</b>${sm?`<small>${sm}</small>`:''}</div>`;
  return `<a class="f13bk" href="#funds/list">→ כל הקרנות</a>
  <div class="f13fh"><h3>${esc(f.he)}</h3><span>${esc(f.name)} · ${esc(f.who)}</span></div>
  <div class="f13tls">${tile('שווי המניות בדוח',`<span class="num">${fmtBig(f.val)}</span>`,f.pval?`ברבעון הקודם: <span class="num">${fmtBig(f.pval)}</span>`:'')}${tile('מספר מניות',`<span class="num">${f.n}</span>`,'')}${tile('10 הגדולות',`<span class="num">${f13Pc(f.t10)}</span>`,'מהתיק המדווח')}${tile('הדוח',f13Q(f.period),`נכון ל-${f13D(f.period)} · הוגש ${f13D(f.filed)}`)}</div>
  ${f.prev?`<p class="f13sum">מול ${f13Q(f.prev)}: <b class="up">${c.new}</b> פוזיציות חדשות · <b class="up">${c.add}</b> הוגדלו · <b class="dn">${c.cut}</b> הוקטנו · <b class="dn">${c.out}</b> נמכרו במלואן · <b>${c.hold}</b> ללא שינוי</p>`:''}
  <div class="f13hd"><h3>ההחזקות</h3>${f.prev?`<div class="tabs f13fl" role="group" aria-label="סינון לפי שינוי">${chip('all','הכל',rows.length)}${chip('new','חדשות',n('new'))}${chip('add','הוגדלו',n('add'))}${chip('cut','הוקטנו',n('cut'))}</div>`:''}</div>
  ${sel.length?`<div class="f13tw"><table class="f13t"><thead><tr><th scope="col" class="hm">#</th><th scope="col">מניה</th><th scope="col">משקל בתיק</th><th scope="col" class="hm">שווי</th><th scope="col" class="hm">מספר מניות</th><th scope="col">שינוי מול הרבעון הקודם</th></tr></thead><tbody>${sel.slice(0,lim).map(r=>`<tr><td class="hm i">${rows.indexOf(r)+1}</td><td>${f13Stk(r)}</td><td class="f13wc"><span class="f13w"><i style="--w:${(r.w/mx*100).toFixed(1)}%"></i><span class="num">${f13Pc(r.w)}</span></span></td><td class="hm"><span class="num">${fmtBig(r.v)}</span></td><td class="hm"><span class="num">${f13N(r.sh)}</span></td><td>${f13Chg(r)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">אין החזקות כאלה בדוח הזה.</div>'}
  ${sel.length>lim?`<button type="button" class="thmore" data-f13all>הצג את כל ${sel.length} ההחזקות</button>`:''}
  ${f.n>rows.length?`<p class="legend">מוצגות ${rows.length} ההחזקות הגדולות מתוך ${f.n} שבדוח.</p>`:''}
  ${(f.out||[]).length?`<h3 class="f13h3">נמכרו במלואן <span class="num">${c.out||f.out.length}</span></h3><p class="f13h">הופיעו בדוח של ${f13Q(f.prev)} ואינן בדוח הנוכחי.${(c.out||0)>f.out.length?` מוצגות ${f.out.length} הגדולות.`:''}</p><div class="f13tw"><table class="f13t"><thead><tr><th scope="col">מניה</th><th scope="col">משקל בתיק ברבעון הקודם</th><th scope="col">שווי אז</th></tr></thead><tbody>${f.out.map(r=>`<tr><td>${f13Stk(r)}</td><td><span class="num">${f13Pc(r.pw)}</span></td><td><span class="num">${fmtBig(r.pv)}</span></td></tr>`).join('')}</tbody></table></div>`:''}
  ${(f.opt||[]).length?`<h3 class="f13h3">אופציות שדווחו</h3><p class="f13h">Put מרוויחה כשהמניה יורדת, Call כשהיא עולה. השווי בדוח הוא של מניות הבסיס ולא של האופציה עצמה, ולכן אינו נכלל במשקלים.</p><div class="f13tw"><table class="f13t"><thead><tr><th scope="col">מניה</th><th scope="col">סוג</th><th scope="col">שווי מניות הבסיס</th></tr></thead><tbody>${f.opt.map(r=>`<tr><td>${f13Stk(r)}</td><td><span class="f13b">${esc(r.pc)}</span></td><td><span class="num">${fmtBig(r.v)}</span></td></tr>`).join('')}</tbody></table></div>`:''}
  <p class="legend"><a href="${esc(f.url)}" target="_blank" rel="noopener">הדוח המקורי באתר ה-SEC ↗</a></p>`; }
async function renderFunds(sub){ const b=$('f13Body'); if(!b) return; sub=sub||''; F13S.cur=sub;
  if(!F13||!STK_OK){ if(!b.firstChild) b.innerHTML=skRows(8,48); await Promise.all([f13Load(), STK_OK?null:loadStocks()]); if(F13S.cur!==sub) return; }
  const D=F13, sw=$('f13Sw'); if(!D){ b.innerHTML='<div class="empty">הנתונים עדיין לא זמינים. נסו שוב בעוד כמה דקות.</div>'; if(sw) sw.classList.add('hidden'); return; }
  const f=sub&&sub!=='list'?D.funds.find(x=>x.id===sub):null, v=f?'fund':sub?'list':'ov';
  if(F13S.fid!==(f?f.id:'')){ F13S.fid=f?f.id:''; F13S.fl='all'; F13S.all=false; }
  $('f13AsOf').textContent=`${f13Q(D.period)} · ${D.funds.length} קרנות · עודכן ${f13D(D.asOf)}`;
  if(sw){ sw.classList.remove('hidden'); sw.querySelectorAll('a').forEach((a,i)=>{ const on=(i===0)===(v==='ov'); a.classList.toggle('on',on); a.setAttribute('aria-selected',on); }); }
  b.innerHTML=v==='fund'?f13Fund(D,f):v==='list'?f13List(D):f13Ov(D);
  if(f&&CURPG==='research') document.title=`${f.name}: 13F | Wallstreeter`; }
document.addEventListener('click',e=>{ const x=e.target.closest&&e.target.closest('[data-f13x]');
  if(x){ const op=x.getAttribute('aria-expanded')!=='true', el=document.getElementById(x.getAttribute('aria-controls')); x.setAttribute('aria-expanded',op); if(el) el.classList.toggle('hidden',!op); const rw=x.closest('.f13row'); if(rw) rw.classList.toggle('open',op); F13S.open[x.dataset.f13x]=op; return; }
  const tb=e.target.closest&&e.target.closest('[data-f13tab]'); if(tb){ F13S.tab=tb.dataset.f13tab; renderFunds(F13S.cur); return; }
  const t=e.target.closest&&e.target.closest('[data-f13fl],[data-f13all],[data-f13more]'); if(!t) return;
  if(t.dataset.f13fl){ F13S.fl=t.dataset.f13fl; F13S.all=false; } else if(t.hasAttribute('data-f13all')) F13S.all=true; else F13S.more[t.dataset.f13more]=1;
  renderFunds(F13S.cur); });
/* ---------- S&P 500 earnings by sector vs the index (research area): spxe.json <- build.py (net income of the members, SEC filings, 12 months;
   "e" = all members, "s" = one chained index per sector fund) and the index from SPY's daily closes at each quarter's end; every line starts at 0%.
   Eleven sectors are more lines than colours can tell apart, so the sectors are grey, one of them (the pick in the ranked list below) is gold,
   and the index is blue. The list under the chart is the answer to "which sector's earnings rose most": sorted, with the index's return among them ---------- */
let SXE=null;
const sxeNm=k=>k==='ALL'?'כל חברות המדד':(((FALLBACK.sectors||{}).rows||[]).find(r=>r.t===k)||{}).name||k;
async function renderSpxEarn(){ const box=$('sxeBox'); if(!box) return;
  if(!SXE){ if(!box.firstChild) box.innerHTML=skRows(1,300); try{ SXE=await (await fetch('spxe.json',{cache:'no-cache'})).json(); }catch(e){ SXE=null; } }
  const D=SXE, j=await ocEnsure('SPY'); if(!D||!D.q||D.q.length<2||!j||!j.d){ box.innerHTML='<div class="empty">הנתונים לא זמינים כרגע.</div>'; return; }
  const qEnd=q=>{ const y=+q.slice(0,4), m=+q.slice(5,7); return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10); };
  const px=q=>{ const e=qEnd(q); let k=-1; for(let i=0;i<j.d.length&&j.d[i]<=e;i++) k=i; return k<0?null:j.c[k]; };
  const P=D.q.map(px), ok=P.every(v=>v!=null), ch=a=>a.map(v=>(v/a[0]-1)*100);
  const E=ch(D.e), I=ok?ch(P):null, S={}; Object.keys(D.s||{}).forEach(k=>{ if((D.s[k]||[]).length===D.q.length) S[k]=ch(D.s[k]); });
  /* today's point for the index only (the earnings of the current quarter are not reported yet) */
  const L=liveQ('SPY'), last=L&&L[0]?L[0]:j.c[j.c.length-1], Inow=ok?(last/P[0]-1)*100:null, n=D.q.length;
  const rank=Object.keys(S).sort((a,b)=>S[b][n-1]-S[a][n-1]);
  if(!SXE.sel||(SXE.sel!=='ALL'&&!S[SXE.sel])) SXE.sel=rank[0]||'ALL';      /* first view: the sector whose earnings rose most */
  SXE.v={E,I,Inow,P,S,rank};
  box.innerHTML=`<div class="ernqs" id="sxeTop"></div><div class="ernc" id="sxeChart"></div><div class="sxrk" id="sxeRank" role="group" aria-label="דירוג הסקטורים לפי השינוי ברווחים. לחיצה על שורה מדגישה אותה בגרף"></div>`;
  sxeTop(); sxePaint(); sxeRank();
  const part=rank.filter(k=>D.sn&&D.sn[k]&&D.sn[k][0]<D.sn[k][1]*.6).map(sxeNm);
  $('sxeNote').innerHTML=`רווחים: הרווח הנקי המדווח של חברות המדד ב-12 חודשים, מהדוחות ל-SEC (${D.n} חברות ברבעון האחרון, כ-$${(D.ttm/1000).toFixed(1)} טריליון), מחולק לפי 11 הסקטורים. השינוי מרבעון לרבעון מחושב על החברות שיש להן נתון בשניהם.${part.length?` * נתון חלקי (פחות מ-60% מחברות הסקטור): ${part.join(', ')}.`:''} מדד: SPY, שינוי במחיר. מידע בלבד, לא ייעוץ השקעות.`; }
function sxeSer(k){ const v=SXE.v; return k==='ALL'?v.E:v.S[k]; }
function sxeTop(){ const b=$('sxeTop'); if(!b||!SXE||!SXE.v) return; const D=SXE, {Inow}=SXE.v, n=D.q.length, A=sxeSer(SXE.sel), ql=q=>`Q${Math.ceil(+q.slice(5,7)/3)} ${q.slice(2,4)}`;
  const big=(l,v,c)=>`<div class="ernq"><span><i style="background:${c}"></i>${l}</span><b class="num ${v>=0?'up':'down'}">${pct(v,1)}</b></div>`;
  b.innerHTML=big('רווחים: '+esc(sxeNm(SXE.sel)),A[n-1],'var(--sxg)')+(Inow!=null?big('מדד S&amp;P 500',Inow,'#5b8cff'):'')+`<div class="ernp">מ-<bdi>${ql(D.q[0])}</bdi> עד היום</div>`; }
function sxeRank(){ const b=$('sxeRank'); if(!b||!SXE||!SXE.v) return; const D=SXE, {E,Inow,S,rank}=SXE.v, n=D.q.length;
  const rows=rank.map(k=>({k,v:S[k][n-1]})).concat([{k:'ALL',v:E[n-1]}]); if(Inow!=null) rows.push({k:'IDX',v:Inow}); rows.sort((x,y)=>y.v-x.v);
  const lo=Math.min(0,...rows.map(r=>r.v)), hi=Math.max(0,...rows.map(r=>r.v)), sp=(hi-lo)||1, z=(0-lo)/sp*100;
  b.innerHTML=rows.map(r=>{ const w=Math.abs(r.v)/sp*100, bar=`<span class="sxb" dir="ltr"><i style="left:${(r.v>=0?z:z-w).toFixed(2)}%;width:${Math.max(.6,w).toFixed(2)}%"></i>${lo<0?`<u style="left:${z.toFixed(2)}%"></u>`:''}</span>`, val=`<b class="num ${r.v>=0?'up':'down'}" dir="ltr">${pct(r.v,0)}</b>`;
    if(r.k==='IDX') return `<div class="sxeRw idx"><span class="sxn2">מדד S&amp;P 500</span>${bar}${val}</div>`;
    const pt=r.k!=='ALL'&&D.sn&&D.sn[r.k]&&D.sn[r.k][0]<D.sn[r.k][1]*.6;
    return `<button type="button" class="sxeRw${r.k==='ALL'?' all':''}${SXE.sel===r.k?' on':''}" data-sxs="${r.k}" aria-pressed="${SXE.sel===r.k}"><span class="sxn2">${esc(sxeNm(r.k))}${pt?' *':''}</span>${bar}${val}</button>`; }).join(''); }
function sxePaint(){ const box=$('sxeChart'); if(!box||!SXE||!SXE.v) return; const D=SXE, {E,I,Inow,S,rank}=SXE.v, n=D.q.length, sel=SXE.sel, A=sxeSer(sel);
  const W=Math.max(300,Math.round(box.clientWidth||640)), sm=W<560, H=sm?230:290, L=sm?18:24, R=sm?48:58, T=14, B=26;
  const xs=[].concat(E,...rank.map(k=>S[k]),I?[...I,Inow]:[]), lo=Math.min(0,...xs), hi=Math.max(0,...xs), pad=(hi-lo)*.06||1, mn=lo-pad, mx=hi+pad;
  const nx=n-1+(I?0.6:0), X=i=>L+(W-L-R)*i/nx, Y=v=>T+(H-T-B)*(1-(v-mn)/(mx-mn)), f=x=>x.toFixed(1);
  const step=[5,10,20,25,50,100,200].find(s=>(mx-mn)/s<=5)||500; let g='';
  for(let v=Math.ceil(mn/step)*step; v<=mx; v+=step){ const y=Math.round(Y(v))+.5; g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" class="${Math.abs(v)<1e-9?'z':'gl'}"/><text x="${W-R+6}" y="${y+4}" class="ax">${v>0?'+':''}${v}%</text>`; }
  let lx=-99; D.q.forEach((q,i)=>{ const x=X(i); if(x-lx<(sm?44:54)||(lx>=0&&lx===X(0)&&x-lx<(sm?56:64))) return; lx=x; g+=`<text x="${f(x)}" y="${H-8}" class="ax" text-anchor="${i?'middle':'start'}">Q${Math.ceil(+q.slice(5,7)/3)} ${q.slice(2,4)}</text>`; });
  const line=(a,cls,ex)=>`<polyline fill="none" class="${cls}" stroke-linejoin="round" stroke-linecap="round" points="${a.map((v,i)=>f(X(i))+','+f(Y(v))).join(' ')}${ex||''}"/>`;
  rank.forEach(k=>{ if(k!==sel) g+=line(S[k],'sxeLs'); });                      /* the other sectors: context */
  if(I) g+=line(I,'sxeLi',` ${f(X(nx))},${f(Y(Inow))}`);
  g+=line(A,'sxeLa');
  const tag=(v,c,yy)=>`<rect x="${W-R+3}" y="${f(yy-9)}" width="${R-4}" height="18" rx="4" style="fill:${c}"/><text x="${W-R+3+(R-4)/2}" y="${f(yy+4)}" class="el" text-anchor="middle">${v>=0?'+':''}${Math.round(v)}%</text>`;
  let ye=Y(A[n-1]), yi=I?Y(Inow):null; if(I&&Math.abs(ye-yi)<19){ if(ye<yi){ ye-=(19-(yi-ye))/2; yi=ye+19; } else { yi-=(19-(ye-yi))/2; ye=yi+19; } }
  g+=`<circle cx="${f(X(n-1))}" cy="${f(Y(A[n-1]))}" r="3.5" style="fill:var(--sxg)"/>`+tag(A[n-1],'var(--sxg)',ye)+(I?`<circle cx="${f(X(nx))}" cy="${f(Y(Inow))}" r="3.5" style="fill:#5b8cff"/>`+tag(Inow,'#5b8cff',yi):'');
  g+=`<g id="sxeH" visibility="hidden"><line id="sxeX" y1="${T}" y2="${H-B}" class="hv"/><circle id="sxeE" r="4" style="fill:var(--sxg)" class="hd"/>${I?'<circle id="sxeI" r="4" style="fill:#5b8cff" class="hd"/>':''}</g>`;
  box.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="שינוי באחוזים: רווחי 11 הסקטורים של S&amp;P 500 מול המדד. מודגש: ${esc(sxeNm(sel))}">${g}</svg><div class="cmptt" id="sxeTT" hidden></div>`;
  const svg=box.querySelector('svg'), tt=$('sxeTT'), hv=$('sxeH');
  const show=cx=>{ const r=svg.getBoundingClientRect(), x=(cx-r.left)/r.width*W, i=Math.max(0,Math.min(n-1,Math.round((x-L)/(W-L-R)*nx))), px=X(i);
    hv.setAttribute('visibility','visible'); $('sxeX').setAttribute('x1',px); $('sxeX').setAttribute('x2',px); $('sxeE').setAttribute('cx',px); $('sxeE').setAttribute('cy',Y(A[i])); if(I){ $('sxeI').setAttribute('cx',px); $('sxeI').setAttribute('cy',Y(I[i])); }
    const top=rank.map(k=>[k,S[k][i]]).sort((a,b)=>b[1]-a[1]), pos=sel==='ALL'?0:top.findIndex(t=>t[0]===sel)+1;
    tt.innerHTML=`<b>Q${Math.ceil(+D.q[i].slice(5,7)/3)} ${D.q[i].slice(0,4)}</b><div><i style="background:var(--sxg)"></i><bdi>${esc(sxeNm(sel))}</bdi><span class="num ${A[i]>=0?'up':'down'}">${pct(A[i],1)}</span></div>${I?`<div><i style="background:#5b8cff"></i><bdi>המדד</bdi><span class="num ${I[i]>=0?'up':'down'}">${pct(I[i],1)}</span></div>`:''}${pos&&i?`<div class="sxtp">מקום ${pos} מתוך ${top.length} ברווחים</div>`:''}`;
    tt.hidden=false; const tw=tt.offsetWidth; tt.style.left=Math.max(2,px+14+tw>W-R?px-14-tw:px+14)+'px'; tt.style.top=(T+4)+'px'; };
  svg.addEventListener('mousemove',e=>show(e.clientX)); svg.addEventListener('mouseleave',()=>{ hv.setAttribute('visibility','hidden'); tt.hidden=true; });
  svg.addEventListener('touchstart',e=>show(e.touches[0].clientX),{passive:true}); svg.addEventListener('touchmove',e=>show(e.touches[0].clientX),{passive:true}); svg.addEventListener('touchend',()=>{ hv.setAttribute('visibility','hidden'); tt.hidden=true; },{passive:true}); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-sxs]'); if(!b||!SXE||!SXE.v) return; SXE.sel=b.dataset.sxs; sxeTop(); sxePaint(); sxeRank(); const nb=document.querySelector(`#sxeRank [data-sxs="${SXE.sel}"]`); if(nb) nb.focus({preventScroll:true}); });
window.addEventListener('resize',()=>{ clearTimeout(sxePaint.t); sxePaint.t=setTimeout(()=>{ if(CURPG==='market') sxePaint(); },150); });
function renderEtfs(){ const E=FALLBACK.etfs||{}, R=(E.rows||[]).map(etfLive), b=$('etfTable'); if(!b) return;
  if(!R.length){ b.innerHTML='<div class="empty">הנתונים יתעדכנו בריצה הלילית הקרובה.</div>'; return; }
  $('etfAsOf').textContent=R.some(r=>r._lv)?liveTxt():(E.asOf?`סגירת ${dm(E.asOf)}`:'');
  const G=[...new Set(R.map(r=>r.g))];
  $('etfChips').innerHTML=[['','הכל'],...G.map(g=>[g,g])].map(([k,l])=>`<button data-eg="${esc(k)}" class="${ETF.g===k?'on':''}">${esc(l)}</button>`).join('');
  const C=[['d','1D'],['m','1M'],['q','3M'],['ytd','YTD'],['y','1Y']];
  const cell=(v,big)=>v==null?'<span class="n flat">—</span>':`<span class="n ${big?'big ':''}${v>0?'up':v<0?'down':'flat'}">${pct(v,1)}</span>`;
  const rows=R.filter(r=>!ETF.g||r.g===ETF.g).sort((a,b)=>{ const k=ETF.sort; if(k==='n') return a.n.localeCompare(b.n,'he')*ETF.dir; const x=a[k],y=b[k]; if(x==null) return 1; if(y==null) return -1; return (x-y)*ETF.dir; });
  const ix=stockIndex();
  b.innerHTML=`<div class="rw2 hd2"><span data-es="n" class="${ETF.sort==='n'?'on':''}" style="cursor:pointer">קרן · נושא${ETF.sort==='n'?(ETF.dir<0?' ▾':' ▴'):''}</span>${C.map(([c,l])=>`<span class="n${['q','y'].includes(c)?' dq':''}${ETF.sort===c?' on':''}" data-es="${c}" style="cursor:pointer">${l}${ETF.sort===c?(ETF.dir<0?' ▾':' ▴'):''}</span>`).join('')}<span class="n${ETF.sort==='rs'?' on':''}" data-es="rs" style="cursor:pointer" title="דירוג חוזק יחסי 1-99">RS${ETF.sort==='rs'?(ETF.dir<0?' ▾':' ▴'):''}</span></div>`+rows.slice(0,ETF.all?rows.length:10).map((r,i)=>{ const op=ETF.open.has(r.t), has=r.h&&r.h.length;
    const h=(r.h||[]).map(([t,n,w])=>{ const s=ix[t], L=liveQ(t), y=L&&liveOn()?L[1]:(s&&s.r?s.r.d:null); return `<a class="stk2 ${s?'tlink':''}" ${s?`href="#stock/${encodeURIComponent(t)}"`:'data-nolink title="המניה לא נמצאת במאגר האתר"'}><span class="tk">${esc(t)}</span><span class="co" title="${esc(n||'')}">${esc(n||'')}</span><span class="mc">${w}%</span><span class="ch ${y==null?'flat':y>=0?'up':'down'}">${y==null?'—':pct(y,1)}</span></a>`; }).join('');
    return `<div class="rw2 ${has?'has':''} ${op?'open':''}" data-et="${esc(r.t)}"><div class="nm2 nmk"><span class="rkn">${i+1}</span>${has?`<button class="thcp" data-ecopy="${esc(r.t)}" title="העתק את סימולי האחזקות" aria-label="העתק סימולים"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>`:''}<b><bdi>${esc(r.t)}</bdi></b><small>${has?'<span class="car">▾</span>':''}${esc(r.n)}</small></div>${cell(r.d,ETF.sort==='d')}${cell(r.m,ETF.sort==='m')}<span class="dsk">${cell(r.q,ETF.sort==='q')}</span>${cell(r.ytd,ETF.sort==='ytd')}<span class="dsk">${cell(r.y,ETF.sort==='y')}</span>${rsCell(r.rs,ETF.sort==='rs')}</div>`+
      (op&&h?`<div class="thsub"><div class="stks">${h}</div><div class="stknote">${(r.h||[]).length} האחזקות הגדולות · משקל בקרן · שינוי יומי (למניות שבאתר) · סימול בכחול = המניה לא במאגר האתר (מתחת למיליארד דולר, נפח נמוך או נסחרת מחוץ לארה&quot;ב), ולכן בלי קישור${r.hAt?` · עודכן ${dm(r.hAt)}`:''} · <button class="thcpt" data-ecopy="${esc(r.t)}">העתק סימולים</button></div></div>`:''); }).join('')+(!ETF.all&&rows.length>10?`<button type="button" class="thmore" data-eall>הצג עוד ${rows.length-10} ↓</button>`:ETF.all&&rows.length>10?`<button type="button" class="thmore" data-eall>הצג רק 10 ↑</button>`:'');
}
document.addEventListener('click',async e=>{
  const g=e.target.closest&&e.target.closest('[data-eg]'); if(g){ ETF.g=g.dataset.eg; ETF.all=false; renderEtfs(); return; }
  if(e.target.closest&&e.target.closest('[data-eall]')){ ETF.all=!ETF.all; renderEtfs(); return; }   /* the table opens with the 10 best for the sorted period */
  const so=e.target.closest&&e.target.closest('[data-es]'); if(so){ const c=so.dataset.es; if(ETF.sort===c) ETF.dir*=-1; else { ETF.sort=c; ETF.dir=c==='n'?1:-1; } renderEtfs(); return; }
  const cp=e.target.closest&&e.target.closest('[data-ecopy]'); if(cp){ const r=((FALLBACK.etfs||{}).rows||[]).find(x=>x.t===cp.dataset.ecopy); const txt=(r&&r.h||[]).map(x=>x[0]).join(','); if(r) clipAdd(r.t+' · '+r.n,(r.h||[]).map(x=>x[0])); try{ await navigator.clipboard.writeText(txt); toast('הסימולים הועתקו ונשמרו ברשימות'); }catch(_){ prompt('העתק:',txt); } return; }
  const nl=e.target.closest&&e.target.closest('[data-nolink]'); if(nl){ e.preventDefault(); return; }
  const eb=e.target.closest&&e.target.closest('#etfTable .rw2[data-et] .nm2 b'); if(eb){ etfOpen(eb.closest('.rw2').dataset.et); return; }
  const rw=e.target.closest&&e.target.closest('#etfTable .rw2[data-et]'); if(rw){ const t=rw.dataset.et; ETF.open.has(t)?ETF.open.delete(t):ETF.open.add(t); renderEtfs(); }
});

/* ---------- ticker clipboard: named ticker lists to copy (e.g. into a TradingView watchlist) or send to the watchlist ---------- */
let CLIP=(()=>{ try{ return JSON.parse(localStorage.getItem('clip')||'[]'); }catch(_){ return []; } })();
function clipSave(){ try{ localStorage.setItem('clip',JSON.stringify(CLIP)); }catch(_){} renderClip(); }
function clipAdd(name,L){ L=[...new Set((L||[]).filter(Boolean))]; if(!L.length) return;
  const ex=CLIP.find(c=>c.n===name);
  if(ex){ ex.L=name==='בחירות שלי'?[...new Set([...ex.L,...L])]:L; } else CLIP.unshift({n:name,L});
  CLIP=CLIP.slice(0,12); clipSave(); }
function renderClip(){
  let b=$('clipFab'); if(!b){ b=document.createElement('button'); b.id='clipFab'; b.setAttribute('aria-label','רשימות סימולים'); b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg><i id="clipN"></i>'; document.body.appendChild(b); }
  $('clipN').textContent=CLIP.length||''; b.classList.toggle('has',!!CLIP.length);
  const p=$('clipPanel'); if(!p||!p.classList.contains('on')) return;
  p.innerHTML=`<div class="cph"><b>רשימות סימולים</b><span>${CLIP.length?`<button data-clipclr>נקה הכל</button>`:''}<button class="cpx" aria-label="סגירה">✕</button></span></div>`+
    (CLIP.length?CLIP.map((c,i)=>`<div class="cpl"><div class="cpt"><b>${esc(c.n)}</b><small class="num">${c.L.length}</small><button data-clipdel="${i}" aria-label="הסרה">✕</button></div>
      <div class="cpv num" dir="ltr">${esc(c.L.join(','))}</div>
      <div class="cpa"><button data-clipcp="${i}">העתק</button><button data-clipw="${i}">☆ הוסף למעקב</button></div></div>`).join('')
    :'<p class="cpe">אין עדיין רשימות. בחלון המניה לוחצים על 📋 כדי להוסיף סימול, ו"העתק סימולים" בטבלאות שומר כאן את הרשימה.</p>');
}
document.addEventListener('click',async e=>{ if(!e.target.closest) return;
  if(e.target.closest('#clipFab')){ let p=$('clipPanel'); if(!p){ p=document.createElement('div'); p.id='clipPanel'; document.body.appendChild(p); } p.classList.toggle('on'); renderClip(); return; }
  if(e.target.closest('#clipPanel .cpx')){ $('clipPanel').classList.remove('on'); return; }
  const cp=e.target.closest('[data-clipcp]'); if(cp){ const c=CLIP[+cp.dataset.clipcp]; if(!c) return; const txt=c.L.join(','); try{ await navigator.clipboard.writeText(txt); toast(`הועתקו ${c.L.length} סימולים`); }catch(_){ prompt('העתק:',txt); } return; }
  const cw=e.target.closest('[data-clipw]'); if(cw){ const c=CLIP[+cw.dataset.clipw]; if(!c) return; const L=c.L.filter(t=>!inWatch(t)&&stockIndex()[t]); if(!L.length){ toast('כל המניות כבר במעקב'); return; }
    const room=60-WATCH.length; if(room<=0){ toast('רשימת המעקב מלאה (60 מניות)'); return; } const add=L.slice(0,room); WATCH=[...add,...WATCH].slice(0,60); saveWatch(); renderWatch(); toast(`נוספו ${add.length} מניות למעקב`); return; }
  const cd=e.target.closest('[data-clipdel]'); if(cd){ CLIP.splice(+cd.dataset.clipdel,1); clipSave(); return; }
  if(e.target.closest('[data-clipclr]')){ if(confirm('למחוק את כל הרשימות?')){ CLIP=[]; clipSave(); } return; }
  const qa=e.target.closest('[data-qclip]'); if(qa){ const t=qa.dataset.qclip; clipAdd('בחירות שלי',[t]); try{ await navigator.clipboard.writeText(t); }catch(_){} toast(`${t} הועתק ונוסף ל"בחירות שלי"`); return; }
  const ql=e.target.closest('[data-qclipl]'); if(ql){ const L=QV.L||[]; const nm=QV.name||'רשימה'; clipAdd(nm,L); try{ await navigator.clipboard.writeText(L.join(',')); }catch(_){} toast(`הרשימה (${L.length}) הועתקה ונשמרה`); return; }
});
document.addEventListener('DOMContentLoaded',renderClip); if(document.readyState!=='loading') setTimeout(renderClip,0);

document.addEventListener('click',async e=>{ const b=e.target.closest&&e.target.closest('[data-thcp]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  const en=b.dataset.thcp, st=((THEMES||{}).stocks||{})[en]||[], L=[...new Set(st.map(x=>x[0]))]; if(!L.length) return;
  const row=((THEMES||{}).rows||[]).find(r=>r.en===en); clipAdd(en+(row&&row.n?' · '+row.n:''),L);
  try{ await navigator.clipboard.writeText(L.join(',')); toast(`הועתקו ${L.length} סימולים ונשמרו ברשימות`); }catch(_){ prompt('העתק:',L.join(',')); } },true);
document.addEventListener('change',e=>{ if(e.target.id==='hubSec'){ HUB.sec=e.target.value; HUB.lim=40; renderHub(); } });
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-hxs],[data-hxi]'); if(!c) return; if(c.dataset.hxs!=null){ HUB.sec=HUB.sec===c.dataset.hxs?'':c.dataset.hxs; const h=$('hubSec'); if(h) h.value=HUB.sec; } else HUB.ind=HUB.ind===c.dataset.hxi?'':c.dataset.hxi; HUB.lim=40; renderHub(); });   /* a chip of the scan summary filters to that sector / industry; a second click clears it */

/* ---------- stock page ("תעודת זהות") ---------- */
const SDET={};
function loadDet(t){
  if(SDET[t]) return Promise.resolve(SDET[t]);
  return fetch('s/'+encodeURIComponent(t)+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(d=>(SDET[t]=d||{}));
}
function earnChip(t,rep){
  const E=(SDET[t]||{}).e, fmt=d=>d.split('-').reverse().join('.'), today=new Date().toISOString().slice(0,10);
  let cal=null; ((CAL||FALLBACK.calendar||{}).days||[]).forEach(day=>(day.items||[]).forEach(i=>{ if(i.t===t) cal={d:day.d,time:i.time}; }));
  const out=[];
  if(cal&&rep&&rep.date&&cal.d&&rep.date.slice(5).split('-').reverse().map(Number).join('.')===cal.d.split(' ').pop()) cal=null;   /* already reported */
  if(cal) out.push(`<span class="echip">דוח השבוע: ${esc(cal.d)}${cal.time==='bmo'?' · לפני הפתיחה':cal.time==='amc'?' · אחרי הסגירה':''}</span>`);
  else if(E&&E.d>=today&&!(rep&&rep.date>=E.d)) out.push(`<span class="echip"><i class="lbl">דוח הבא: </i><i class="sl2">דוח </i>${fmt(E.d)}${E.est?' (הערכה)':''}</span>`);
  if(rep&&rep.date) out.push(`<span><i class="lbl">דוח אחרון: </i><i class="sl2">דוח </i>${esc(/^\d{4}-\d\d-\d\d$/.test(rep.date)?fmt(rep.date):rep.date)}</span>`);
  else if(E&&E.d<today) out.push(`<span><i class="lbl">דוח אחרון: </i><i class="sl2">דוח </i>${fmt(E.d)}</span>`);
  return out.join('');
}
function factsList(t){
  const F=(SDET[t]||{}).f||{}, fx=[];
  if(F.hq) fx.push(`<span>מטה: <bdi>${esc(F.hq)}</bdi></span>`);
  if(F.emp) fx.push(`<span>עובדים: <bdi class="num">${F.emp.toLocaleString('en-US')}</bdi></span>`);
  if(F.web) fx.push(`<a href="${esc(F.web)}" target="_blank" rel="noopener nofollow">אתר החברה: <bdi>${esc(F.web.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))}</bdi></a>`);
  return fx;
}
function aboutFacts(t){ const fx=factsList(t); return fx.length?`<div class="spfacts" style="margin:-6px 0 12px">${fx.join('')}</div>`:''; }
function aboutBlock(t,s,prof){
  const fx=factsList(t);
  return `<div class="spabout"><h3 class="sph3">על החברה</h3>${prof.about.split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join('')}${fx.length?`<div class="spfacts">${fx.join('')}</div>`:''}</div>`;
}
function tl(t,inner){ return `<a class="tlink" href="#stock/${encodeURIComponent(t)}">${inner}</a>`; }
function stockNews(t,s){
  const nm=(s.co||'').replace(/,? (Inc|Corp|Corporation|Ltd|plc|Holdings?|Group|Company|Co)\.?$/i,'').split(' ')[0].toLowerCase();
  return NEWS.filter(n=>{ const tk=n.t||n.tickers||[]; if(Array.isArray(tk)&&tk.includes(t)) return true;
    const hay=((n.tag||'')+' '+(n.title||'')).toLowerCase(); return (nm.length>2 && hay.includes(nm)) || new RegExp('\\b'+t.replace('.','\\.')+'\\b').test(n.title||''); }).slice(0,8);
}
let spTok=0, SPT='ov', WHY_USED=null;
/* "why is it moving today": shown when the stock moves 5%+ today or there is news about it from today */
function whyBlock(t,s,news){
  WHY_USED=null;
  const L=liveQ(t), live=L&&LIVE&&LIVE.date===nyToday(), ch=live?L[1]:(s.r&&s.r.d!=null?s.r.d:null);
  const day=live?LIVE.date:null, today=news.filter(n=>n.date&&(n.date===nyToday()||(day&&n.date===day)));
  const big=ch!=null&&Math.abs(ch)>=5; if(!big&&!today.length) return '';
  const n=today[0]; WHY_USED=n||null;
  const dir=ch==null?'':ch>=0?'עולה':'יורדת', h=big?`למה ${esc(t)} ${dir} ${pct(Math.abs(ch),1).replace('+','')} ${live?'היום':'ביום האחרון'}?`:`היום ב-${esc(t)}${ch!=null?` · <span class="num ${ch>=0?'up':'down'}">${pct(ch,1)}</span>`:''}`;
  return `<div id="spWhy" class="spwhy ${ch==null?'':ch>=0?'pos':'neg'}"><div class="swh">${h}</div>${n?`<b>${esc(n.title)}</b>${n.body?`<p>${esc(n.body)}</p>`:''}<small>${n.time?esc(n.time)+' · ':''}${esc(n.src||'')}</small>`:`<p class="flat">עדיין אין לנו הסבר מאומת לתנועה. הריצה השעתית בודקת את החדשות ותעדכן כאן אם יימצא מקור.</p>`}</div>`;
}
/* the latest report in 2 lines, with a link to the full card */
function repMini(r){
  if(!r) return ''; const days=(Date.now()-new Date(r.date+'T12:00:00'))/864e5; if(days>120) return '';
  const res=resultOf(r), lab={beat:'מעל הצפי',miss:'מתחת לצפי',mix:'מעורב'}[res];
  const e=typeof r.epsAct==='number'?`רווח למניה ${eps(r.epsAct)}${typeof r.epsEst==='number'?` (צפי ${eps(r.epsEst)})`:''}`:'';
  const v=typeof r.revAct==='number'?`הכנסות ${money(r.revAct)}${typeof r.revYoy==='number'?` (${pct(r.revYoy,1)} משנה שעברה)`:''}`:'';
  return `<a class="sprep" href="#" data-goto="rp"><div class="srh"><span>הדוח האחרון · ${esc(r.q||'')} · ${fmtDate(r.date).slice(0,5)}</span><b class="${res==='beat'?'up':res==='miss'?'down':'amb'}">${lab}</b></div><div class="srb">${[e,v].filter(Boolean).join(' · ')}</div>${r.react?`<div class="srr">${esc(r.react)}</div>`:''}<span class="srl">לדוח המלא ←</span></a>`;
}
/* ---------- ETF page (#stock/<ETF symbol>): the stock page's frame for a fund: price, returns, candle chart, fund facts, holdings ----------
   thematic ETFs (data.json etfs: holdings + fund facts), the 11 sector ETFs (members of the sector on the site) and the index ETFs. Returns the table has not got are computed from the daily candles */
const IDX_ETF={SPY:['S&P 500','קרן סל שעוקבת אחרי מדד S&P 500: 500 החברות הגדולות שנסחרות בארה"ב.'],QQQ:['נאסד"ק 100','קרן סל שעוקבת אחרי מדד נאסד"ק 100: 100 החברות הלא-פיננסיות הגדולות בבורסת נאסד"ק.'],DIA:['דאו ג׳ונס','קרן סל שעוקבת אחרי מדד דאו ג׳ונס: 30 חברות גדולות וותיקות בארה"ב.'],GLD:['זהב','קרן סל שמחזיקה זהב פיזי ועוקבת אחרי מחיר הזהב.'],IWM:['ראסל 2000','קרן סל שעוקבת אחרי מדד ראסל 2000: כ-2,000 חברות קטנות בארה"ב.']};
const ETF_EN={SMH:'VanEck Semiconductor ETF',IGV:'iShares Expanded Tech-Software Sector ETF',CIBR:'First Trust NASDAQ Cybersecurity ETF',SKYY:'First Trust Cloud Computing ETF',AIQ:'Global X Artificial Intelligence & Technology ETF',BOTZ:'Global X Robotics & Artificial Intelligence ETF',QTUM:'Defiance Quantum ETF',ARKK:'ARK Innovation ETF',UFO:'Procure Space ETF',SOCL:'Global X Social Media ETF',SOXX:'iShares Semiconductor ETF',IBOT:'VanEck Robotics ETF',URA:'Global X Uranium ETF',TAN:'Invesco Solar ETF',ICLN:'iShares Global Clean Energy ETF',XOP:'State Street SPDR S&P Oil & Gas Exploration & Production ETF',OIH:'VanEck Oil Services ETF',LIT:'Global X Lithium & Battery Tech ETF',XBI:'State Street SPDR S&P Biotech ETF',IHI:'iShares U.S. Medical Devices ETF',XPH:'State Street SPDR S&P Pharmaceuticals ETF',KRE:'State Street SPDR S&P Regional Banking ETF',KBE:'State Street SPDR S&P Bank ETF',IAI:'iShares U.S. Broker-Dealers & Securities Exchanges ETF',BLOK:'Amplify Blockchain Technology ETF',KIE:'State Street SPDR S&P Insurance ETF',WGMI:'CoinShares Bitcoin Mining and Digital Power ETF',ITA:'iShares U.S. Aerospace & Defense ETF',PAVE:'Global X U.S. Infrastructure Development ETF',JETS:'U.S. Global Jets ETF',ITB:'iShares U.S. Home Construction ETF',XTN:'State Street SPDR S&P Transportation ETF',XRT:'State Street SPDR S&P Retail ETF',PEJ:'Invesco Leisure and Entertainment ETF',GDX:'VanEck Gold Miners ETF',SIL:'Global X Silver Miners ETF',COPX:'Global X Copper Miners ETF',REMX:'VanEck Rare Earth and Strategic Metals ETF',
  XLK:'State Street Technology Select Sector SPDR ETF',XLF:'State Street Financial Select Sector SPDR ETF',XLV:'State Street Health Care Select Sector SPDR ETF',XLE:'State Street Energy Select Sector SPDR ETF',XLI:'State Street Industrial Select Sector SPDR ETF',XLY:'State Street Consumer Discretionary Select Sector SPDR ETF',XLP:'State Street Consumer Staples Select Sector SPDR ETF',XLU:'State Street Utilities Select Sector SPDR ETF',XLB:'State Street Materials Select Sector SPDR ETF',XLRE:'State Street Real Estate Select Sector SPDR ETF',XLC:'State Street Communication Services Select Sector SPDR ETF',
  SPY:'State Street SPDR S&P 500 ETF Trust',QQQ:'Invesco QQQ Trust',DIA:'State Street SPDR Dow Jones Industrial Average ETF Trust',IWM:'iShares Russell 2000 ETF'};
function etfEn(t,r){ if(IDX_PG[t]&&!etfRow(t)) return IDX_PG[t].en; r=r||etfRow(t)||{}; return String((r.i&&r.i.en)||((FALLBACK.etfs||{}).en||{})[t]||ETF_EN[t]||'').replace(/[®™]/g,''); }
const IDX_PG={SPX:{n:'מדד S&P 500',en:'S&P 500',lv:'^GSPC',kw:['s&p','sp500','snp','אס אנד פי'],d:'מדד 500 החברות הגדולות שנסחרות בארה"ב, משוקלל לפי שווי שוק. המדד עצמו לא נסחר; קרנות סל כמו SPY עוקבות אחריו.'},
  NDX:{n:'מדד נאסד"ק 100',en:'Nasdaq 100',lv:'^NDX',kw:['nasdaq','נאסדק','נסדק','נאסד"ק'],d:'מדד 100 החברות הלא-פיננסיות הגדולות בבורסת נאסד"ק, משוקלל לפי שווי שוק. המדד עצמו לא נסחר; קרנות סל כמו QQQ עוקבות אחריו.'},
  DXY:{n:'מדד הדולר',en:'US Dollar Index',lv:'DX-Y.NYB',kw:['dxy','dollar','usd','דולר'],d:'מדד הדולר (DXY): שער הדולר האמריקאי מול סל של שישה מטבעות: אירו, ין יפני, לירה שטרלינג, דולר קנדי, כתר שוודי ופרנק שוויצרי. האירו הוא יותר ממחצית הסל. המדד עצמו לא נסחר, ואין לו נפח מסחר.'},
  IXIC:{n:'מדד נאסד"ק קומפוזיט',en:'Nasdaq Composite',lv:'^IXIC',kw:['ixic','composite','נאסד"ק','נאסדק','קומפוזיט'],d:'מדד כל המניות הרגילות שנסחרות בבורסת נאסד"ק (יותר מ-3,000), משוקלל לפי שווי שוק. זה המדד שמכונה בחדשות "הנאסד"ק". המדד עצמו לא נסחר.'},
  DJI:{n:'מדד דאו ג׳ונס',en:'Dow Jones Industrial Average',lv:'^DJI',kw:['dow','dji','djia','דאו'],d:'מדד 30 חברות גדולות וותיקות בארה"ב, משוקלל לפי מחיר המניה ולא לפי שווי שוק. המדד עצמו לא נסחר; קרן הסל DIA עוקבת אחריו.'},
  RUT:{n:'מדד ראסל 2000',en:'Russell 2000',lv:'^RUT',kw:['russell','rut','ראסל','small cap'],d:'מדד 2,000 חברות קטנות בארה"ב, משוקלל לפי שווי שוק. המדד עצמו לא נסחר; קרן הסל IWM עוקבת אחריו.'},
  USOIL:{n:'נפט WTI',en:'Crude Oil WTI',lv:'CL=F',kw:['oil','wti','crude','נפט'],d:'מחיר חבית נפט מסוג WTI בדולרים: החוזה העתידי הקרוב בבורסת NYMEX. כשחוזה פוקע הגרף עובר לחוזה הבא, ולכן לפעמים יש בו קפיצה שאינה תנועת מחיר אמיתית.'},
  XAU:{n:'זהב',en:'Gold',lv:'GC=F',kw:['gold','xau','זהב'],d:'מחיר אונקיית זהב בדולרים: החוזה העתידי הקרוב בבורסת COMEX. כשחוזה פוקע הגרף עובר לחוזה הבא. קרן הסל GLD מחזיקה זהב פיזי ועוקבת אחרי המחיר.'},
  /* pc: a percent series the site computes itself (scripts/s5fi.py), not a price: no live quote, no dollar sign, day change in points, averages of 10 and 20 sessions on its chart */
  S5FI:{n:'מניות S&P 500 מעל ממוצע 50',en:'S&P 500 Stocks Above 50-Day Average',lv:'',pc:1,kw:['s5fi','breadth','רוחב','מעל ממוצע'],d:'אחוז החברות במדד S&P 500 שסגרו מעל הממוצע הנע שלהן ל-50 יום. חישוב של האתר ממחירי הסגירה, לפי הרכב המדד של היום (המקבילה ל-S5FI). הסדרה יומית: כל נר נמתח מהערך של יום המסחר הקודם לערך של אותו יום.'}};
const IX_ETF={SPX:'SPY',NDX:'QQQ',DJI:'DIA',RUT:'IWM',XAU:'GLD'};   /* an index page links to the ETF that follows it */
const S5_MA=[{n:10,c:'#58a6ff',o:100,w:1.5,on:1,u:'D',k:'s'},{n:20,c:'#f5b942',o:100,w:1.5,on:1,u:'D',k:'s'}];
/* where the 10-session average of a series stands against its 20-session average, and the session on which it last crossed it */
function maCross(c,d){ const n=c.length; if(n<25) return null; const av=(k,i)=>{ let t=0; for(let j=i-k+1;j<=i;j++) t+=c[j]; return t/k; }, sg=i=>Math.sign(av(10,i)-av(20,i)); const now=sg(n-1); let i=n-1; while(i>19&&sg(i-1)===now) i--;
  return {a:av(10,n-1),b:av(20,n-1),up:now>0,same:now===0,since:i>19?d[i]:null,days:n-1-i}; }
function etfAny(t){ const r=etfRow(t); if(r) return {...r,kind:'th'};
  if(IDX_PG[t]&&!stockIndex()[t]) return {t,n:IDX_PG[t].n,g:'מדד',mem:t==='SPX'?[].concat(...Object.values((FALLBACK.sectors||{}).mem||{})):[],kind:'ix'};
  const S=FALLBACK.sectors||{}, sr=(S.rows||[]).find(x=>x.t===t); if(sr) return {t,n:sr.name,g:'סקטור',p:sr.px,d:sr.d,w:sr.w,m:sr.m,q:sr.q,h6:sr.h,ytd:sr.ytd,y:sr.y,mem:(S.mem||{})[t]||[],kind:'sec'};
  if(IDX_ETF[t]) return {t,n:IDX_ETF[t][0],g:'מדד',mem:t==='SPY'?[].concat(...Object.values(S.mem||{})):[],kind:'idx'}; return null; }
async function renderEtfPage(t,E,tok){
  const body=$('spBody'); document.title=`${t} – ${etfEn(t,E)||E.n} | Wallstreeter`;
  let j=null; try{ [j]=await Promise.all([ocEnsure(t),loadPxDates()]); }catch(e){} if(tok!==spTok) return;
  /* returns from the candles where the tables have none */
  if(j&&j.c&&j.c.length>5){ const c=j.c, n=c.length, L=c[n-1], rt=k=>n>k?(L/c[n-1-k]-1)*100:null, y0=String(j.d[n-1]).slice(0,4), a=j.d.findIndex(d=>String(d).slice(0,4)===y0);
    const F={w:rt(5),m:rt(21),q:rt(63),h6:rt(126),y:rt(252),ytd:a>0?(L/c[a-1]-1)*100:null,d:rt(1)}; if((IDX_PG[t]||{}).pc&&E.kind==='ix'){ E.pc=1; F.d=n>1?L-c[n-2]:null; E.x=maCross(c,j.d); }   /* a percent series: the day's change in points */
    Object.keys(F).forEach(k=>{ if(E[k]==null) E[k]=F[k]; }); if(E.p==null){ E.p=L; E.asof=j.d[n-1]; }
    /* the line chart reads the candle file: all ranges, averages */
    delete PXDT[t]; PXE[t]=1; PXF[t]=c; PXC[t]=c; }
  if(!E.asof) E.asof=E.kind==='th'?(FALLBACK.etfs||{}).asOf:E.kind==='sec'?((String((FALLBACK.sectors||{}).asOf||'').match(/(\d+)\.(\d+)\.(\d{4})/)||[]).slice(1).reverse().join('-')||null):null;
  const lv=LIVE&&LIVE.etf&&liveOn()?LIVE.etf[t]:null; if(lv&&lv[0]){ E.p=lv[0]; if(lv[1]!=null) E.d=lv[1]; E.live=mktOpen()?1:0; E.asof=LIVE.date; }
  const isIx=E.kind==='ix', PC=!!E.pc, xl=isIx&&!PC&&LIVE&&LIVE.idx?LIVE.idx[IDX_PG[t].lv]:null; if(xl&&xl[0]){ E.p=xl[0]; if(xl[1]!=null) E.d=xl[1]; E.asof=LIVE.date; E.live=mktOpen()&&LIVE.date===nyToday(); }
  const en=etfEn(t,E), I=E.i||{}, ix=stockIndex(), wsum=(E.h||[]).reduce((a,x)=>a+(+x[2]||0),0), f2=v=>v>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(2);
  const desc=(isIx&&IDX_PG[t].d)||ETF_HE[t]||(IDX_ETF[t]&&IDX_ETF[t][1])||(E.kind==='sec'?`קרן הסל של סקטור ה${E.n} במדד S&P 500 (סדרת Select Sector SPDR).`:`קרן סל (ETF) בנושא ${E.n}.`);
  /* holdings: the fund's top holdings with their weight (thematic), or the biggest members on the site by market cap (sector / S&P 500) */
  const hRow=(tk,nm,right)=>{ const sx=ix[tk], Lq=liveQ(tk), y=Lq&&liveOn()?Lq[1]:(sx&&sx.r?sx.r.d:null); return `<a class="stk2 ${sx?'tlink':''}" ${sx?`href="#stock/${encodeURIComponent(tk)}"`:'data-nolink title="המניה לא נמצאת במאגר האתר"'}><span class="tk">${esc(tk)}</span><span class="co" title="${esc(nm||'')}">${esc(nm||'')}</span><span class="mc">${right}</span><span class="ch ${y==null?'flat':y>=0?'up':'down'}">${y==null?'—':pct(y,1)}</span></a>`; };
  let hold='', hn=0, hnote='';
  if(E.h&&E.h.length){ hn=E.h.length; hold=E.h.map(([tk,nm,w])=>hRow(tk,nm,w+'%')).join(''); hnote=`משקל בקרן · שינוי יומי (למניות שבאתר)${wsum?` · ${hn} האחזקות הגדולות הן כ-${wsum.toFixed(0)}% מהקרן`:''}${E.hAt?` · עודכן ${dm(E.hAt)}`:''}. מקור: Yahoo Finance.`; }
  else if(E.mem&&E.mem.length){ const M=[...new Set(E.mem)].map(x=>ix[x]).filter(Boolean).sort((a,b)=>capNum(b.cap)-capNum(a.cap)); hn=M.length; hold=M.slice(0,25).map(x=>hRow(x.t,x.co,'$'+x.cap)).join(''); hnote=`${Math.min(25,hn)} הגדולות מתוך ${hn} מניות ${E.kind==='sec'?'הסקטור':'המדד'} שבאתר, לפי שווי שוק (לא לפי המשקל בקרן) · שינוי יומי.`; }
  const facts=[]; const fc=(l,v)=>facts.push(`<div><small>${l}</small><b>${v}</b></div>`);
  if(I.f) fc('מנפיק','<bdi>'+esc(I.f)+'</bdi>'); if(I.er!=null) fc('דמי ניהול שנתיים','<span class="num">'+I.er.toFixed(2)+'%</span>'); if(I.aum!=null) fc('היקף נכסים','<span class="num">$'+(I.aum>=1?I.aum.toFixed(1)+'B':Math.round(I.aum*1000)+'M')+'</span>'); if(I.inc) fc('הוקמה','<span class="num">'+esc(String(I.inc).slice(0,4))+'</span>'); if(E.g&&!isIx) fc('קבוצה','<bdi>'+esc(E.g)+'</bdi>'); if(hn&&E.h) fc(hn+' האחזקות הגדולות','<span class="num">'+wsum.toFixed(0)+'%</span>');
  const tabs=[['ov','סקירה'],['ch','גרף'],...(hold?[['hd',(E.h?'אחזקות':'מניות')+`<b>${E.h?hn:Math.min(25,hn)}</b>`]]:[])];
  const back=PC?'<a href="#breadth">לרוחב שוק ←</a>':(t==='DXY'||t==='USOIL'||t==='XAU')&&isIx?'<a href="#macro">למאקרו וריבית ←</a>':E.kind==='sec'?`<a href="#sector/${encodeURIComponent((Object.entries(SEC_HE).find(([e,h])=>h===E.n)||[E.n])[0])}">לסקטור ${esc(E.n)} ←</a>`:E.kind==='th'?'<a href="#etfs">לכל תעודות הסל ←</a>':'<a href="#sectors">לסקטורים ←</a>';
  SPT='ov';
  body.innerHTML=`<div class="spstick">
      <div class="sphead">${mono(t)}<div class="sphn"><h2 dir="auto" class="etfh2" style="text-align:right" title="${esc(en||E.n)}">${esc(en||E.n)}</h2><div class="meta"><span class="tick" style="margin:0">${esc(t)}</span>${en?' · '+esc(E.n):''}${isIx?'':' · קרן סל (ETF)'}</div></div>
      <div class="sphr"><div class="spday">${E.p!=null?`<b class="sppx num">${PC?E.p.toFixed(1)+'%':isIx?E.p.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'$'+f2(E.p)}</b>`:''}${E.d!=null?`<b class="spch ${E.d>=0?'up':'down'}">${PC?`<bdi>${E.d>0?'+':''}${E.d.toFixed(1)}</bdi> נק׳`:pct(E.d,2)}</b>`:''}${E.p!=null?`<small>${E.live?'<i class="livedot"></i>לייב':'בסגירה'+(E.asof?' · '+dm(E.asof):closeLbl()?' · '+closeLbl():'')}</small>`:''}</div></div></div>
      <p class="spone">${esc(desc)}</p>
      <div class="spchips sphc">${I.er!=null?`<span class="ech">דמי ניהול <b class="num">${I.er.toFixed(2)}%</b></span>`:''}${I.aum!=null?`<span class="ech">נכסים <b class="num">$${I.aum>=1?I.aum.toFixed(1)+'B':Math.round(I.aum*1000)+'M'}</b></span>`:''}${PC?'':isIx?(IX_ETF[t]?`<a href="#stock/${IX_ETF[t]}">קרן הסל ${IX_ETF[t]} ←</a>`:''):`<a href="#compare/${encodeURIComponent(t+','+(t==='SPY'?'QQQ':'SPY'))}"><i class="lbl">השווה </i>⇄</a>`}${back}</div>
      <div class="sptabs"><span role="tablist" style="display:contents">${tabs.map(([k,l])=>`<button role="tab" data-st="${k}" class="${k==='ov'?'on':''}" aria-selected="${k==='ov'}">${l}</button>`).join('')}</span></div>
    </div>
    <div class="sptab on" data-st="ov">
      <div id="spPerf">${PC?(E.x?`<div class="etff s5x"><div><small>היום</small><b class="num">${E.p.toFixed(1)}%</b></div><div><small>ממוצע 10 ימים</small><b class="num">${E.x.a.toFixed(1)}%</b></div><div><small>ממוצע 20 ימים</small><b class="num">${E.x.b.toFixed(1)}%</b></div><div><small>ממוצע 10 מול ממוצע 20</small><b>${E.x.same?'שווים':E.x.up?'מעל':'מתחת'}${E.x.since?` <span class="s5s">מאז <bdi>${dm(E.x.since)}</bdi> · ${E.x.days} ימי מסחר</span>`:''}</b></div></div>`:''):perfTiles({t,r:{w:E.w,m:E.m,q:E.q,h:E.h6,ytd:E.ytd,y:E.y,rs:E.rs}})}</div>
      <div id="spPx">${PXE[t]?pxChart(t):'<div class="empty">נתוני הגרף יתווספו בעדכון הלילי הקרוב.</div>'}</div>
      ${facts.length?`<h3 class="sph3">פרטי הקרן</h3><div class="etff">${facts.join('')}</div>`:''}
      ${hold?`<h3 class="sph3">${E.h?'האחזקות הגדולות':'המניות הגדולות'}</h3><div class="stks etfh">${(E.h?E.h.slice(0,5).map(([tk,nm,w])=>hRow(tk,nm,w+'%')):[...new Set(E.mem)].map(x=>ix[x]).filter(Boolean).sort((a,b)=>capNum(b.cap)-capNum(a.cap)).slice(0,5).map(x=>hRow(x.t,x.co,'$'+x.cap))).join('')}</div><a href="#" data-goto="hd">לכל ${E.h?hn+' האחזקות':Math.min(25,hn)+' המניות'} ←</a>`:''}
      <p class="legend keep">${PC?'חישוב של האתר ממחירי הסגירה (Yahoo Finance), מתעדכן כל ערב. בגרף מוצגים ממוצע 10 וממוצע 20 ימים של הסדרה עצמה. המספרים יכולים להיות שונים מעט מ-S5FI של ספקי נתונים אחרים':isIx?'נתוני המדד':'מחירים ונתוני קרן'}${PC?'.':': Yahoo Finance.'} מידע בלבד, לא ייעוץ השקעות.</p>
    </div>
    <div class="sptab" data-st="ch"><div id="ownCd"></div></div>
    ${hold?`<div class="sptab" data-st="hd"><div class="stks etfh">${hold}</div><p class="legend keep">${hnote}</p></div>`:''}`;
  body.dataset.t=t; body.dataset.etf='1'; body.dataset.loaded=''; setNavH(); }
async function renderStock(t){
  const tok=++spTok; delete $('spBody').dataset.etf;
  if(CRYPTO[t]){ await loadStocks(); if(tok!==spTok) return; renderCrypto(CRYPTO[t]); return; }
  if(!STK_OK || !SDET[t]) $('spBody').innerHTML=SK_STOCK;
  await Promise.all([loadStocks(), loadDet(t)]);
  { const d=SDET[t]||{};
    if(d.rp||d.nw){ if(d.rp){ const byId=new Map(REPORTS.map(x=>[x.id,x])); d.rp.forEach(x=>{ if(!byId.has(x.id)) byId.set(x.id,x); }); REPORTS=[...byId.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))); }
      if(d.nw){ mergeNews(d.nw); sortNews(); } }
    else await Promise.all([loadReports(), loadNews()]); }
  if(tok!==spTok) return;
  try{ liveReturns(); }catch(e){}
  const ix=stockIndex(), s=ix[t], det=SDET[t]||{}, prof=det.p||{};
  if(!s){ const E=etfAny(t); if(E){ renderEtfPage(t,E,tok); return; } }
  if(!s){ document.title=`${t} | Wallstreeter`; $('spBody').innerHTML=`<div class="empty">לא נמצאה מניה בשם ${esc(t)}. באתר מוצגות רק חברות בשווי מעל מיליארד דולר ועם מחזור מסחר ממוצע של יותר מ-500 אלף מניות ביום.</div>`; return; }
  const he=heName(t);
  document.title=`${t} – ${s.co} | Wallstreeter`;
  const reps=(REPORTS||[]).filter(r=>r.t===t).sort((a,b)=>String(b.date).localeCompare(String(a.date))), rep=reps[0];
  const secHe=SEC_HE[s.sec]||s.secHe||'';
  const peers=s.ind?(((THEMES||FALLBACK.themes).stocks||{})[s.ind]||[]).filter(x=>x[0]!==t).sort((a,b)=>capNum(b[2])-capNum(a[2])).slice(0,8):[];
  const news=stockNews(t,s), d=s.r&&s.r.d!=null?s.r.d:null;
  SPT='ov';
  const tabs=[['ov','סקירה'],['ch','גרף'],['rp','פיננסים'],...(news.length?[['nw',`חדשות<b>${news.length}</b>`]]:[])];
  const desc = prof.desc ? esc(prof.desc) : (s.indHe||secHe) ? `<bdi>${esc(s.co)}</bdi> היא חברה ${s.indHe?`בתחום ${esc(s.indHe)}`:''}${secHe?` בסקטור ${esc(secHe)}`:''}.` : '<span class="flat">תיאור החברה בעברית יתווסף בקרוב.</span>';
  $('spBody').innerHTML=`<div class="spstick">
      <div class="sphead">${mono(s.t)}<div class="sphn"><h2 dir="auto" style="text-align:right">${esc(s.co)}</h2><div class="meta"><span class="tick" style="margin:0">${esc(s.t)}</span>${s.cap?' · <span style="white-space:nowrap">שווי <span class="num">$'+esc(s.cap)+'</span></span>':''}${he?' · '+esc(he):''}${s.ex?' · '+esc(s.ex):''}</div></div>
      <div class="sphr"><div class="spday" id="spDay">${spDayHtml(t,s)}</div></div></div>${prof.desc?`<p class="spone">${esc(prof.desc)}</p>`:''}
      <div class="spchips sphc">${earnChip(t,rep)}<a href="#compare/${encodeURIComponent(cmpDefault(t,s))}"><i class="lbl">השווה </i>⇄</a><a href="#" role="button" class="spshot" data-spshot="${esc(t)}" title="צילום מסך: על החברה, גרף המחיר ונתונים רבעוניים" aria-label="צילום מסך של המניה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg><i class="lbl"> צילום</i></a>${s.sec?`<a href="#sector/${encodeURIComponent(s.sec)}"><i class="lbl">סקטור: </i><bdi>${esc(s.sec)}</bdi></a>`:secHe?`<span>סקטור: ${esc(secHe)}</span>`:''}${s.ind?`<a href="#ind/${encodeURIComponent(s.ind)}"><i class="lbl">תעשייה: </i><bdi>${esc(s.ind)}</bdi></a>`:''}</div>
      <div class="sptabs"><span role="tablist" style="display:contents">${tabs.map(([k,l])=>`<button role="tab" data-st="${k}" class="${k==='ov'?'on':''}" aria-selected="${k==='ov'}">${l}</button>`).join('')}</span>${watchBtn(t)}</div>
    </div>
    <div class="sptab on" data-st="ov">
      ${whyBlock(t,s,news)}
      ${repMini(rep)}
      <div id="spPerf">${perfTiles(s)}</div>
      <div id="spPx"></div>
      <div id="spMv"></div>
      ${news.filter(n=>n!==WHY_USED).length?`<h3 class="sph3">חדשות אחרונות</h3><div class="spnews">${news.filter(n=>n!==WHY_USED).slice(0,2).map(spNewsItem).join('')}</div>${news.length>2?`<a href="#" data-goto="nw">לכל ${news.length} הידיעות ←</a>`:''}`:''}
      <div class="spclamp" id="spAbout">${prof.about?aboutBlock(t,s,prof):`<p class="spdesc">${desc}</p>${aboutFacts(t)}`}</div><button class="spmore hidden" id="spAboutMore">קרא עוד ▾</button>
      <div id="spIns"></div>
      ${peers.length?`<h3 class="sph3">מניות דומות${s.indHe?` · ${esc(s.indHe)}`:''}</h3><div class="peers">${peers.map(p=>hubTile(p[0],p[1],p[3]&&typeof p[3]==='object'?p[3].m:null,'$'+p[2])).join('')}</div><p class="legend">השינוי בחודש האחרון. מניות מאותה תעשייה, לפי שווי שוק.</p>`:''}
    </div>
    <div class="sptab" data-st="ch"><div id="ownCd"></div></div>
    <div class="sptab" data-st="rp">
      ${repCard(t,SDET[t],rep,reps)}
      <div id="spSnap"></div>
      ${rep?`<details class="how mdet"><summary>הדוח המלא של ${esc(rep.q||'הרבעון')}: תחזית, מה אמרה ההנהלה, תגובת המניה</summary><div class="earn">${card(rep)}</div></details>`:'<div class="empty">עוד לא הוספנו דוח של החברה הזו למאגר.</div>'}
      ${reps.length>1?`<a class="ewmore allrep" href="#reports" data-rq="${esc(t)}">לכל ${reps.length} הדוחות של ${esc(t)} במאגר ←</a>`:''}
      ${ehBlock(SDET[t])}
      <div id="spFund"></div>
      ${anBlock(t,SDET[t],reps)}
      <details class="how" id="rpSrc"><summary>מקורות והסברים</summary></details>
      <p class="legend keep"><a href="https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${encodeURIComponent(t.replace('-','.'))}&type=8-K&dateb=&owner=include&count=40" target="_blank" rel="noopener">כל הדיווחים של החברה ל-SEC ↗</a></p>
    </div>
    ${news.length?`<div class="sptab" data-st="nw"><div class="spnews">${news.map(spNewsItem).join('')}</div></div>`:''}`;
  renderSpIns(t);
  { const a=$('spAbout'), b=$('spAboutMore'); if(a&&b&&a.scrollHeight>a.clientHeight+8){ b.classList.remove('hidden'); b.onclick=()=>{ a.classList.toggle('open'); b.textContent=a.classList.contains('open')?'הצג פחות ▴':'קרא עוד ▾'; }; } }
  $('spBody').dataset.t=t; $('spBody').dataset.loaded=''; renderPx(t); try{ rpTidy(); }catch(e){}
  setNavH();
}
/* ---------- live quotes (live.json on the `live` branch, refreshed every 5 min in US trading hours) ---------- */
const LIVE_URL='https://raw.githubusercontent.com/sagirozio/wallstreet-he/live/live.json';
let LIVE=null;
const liveQ = t => LIVE&&LIVE.q ? LIVE.q[t] : null;
let LIVE_SEC=null, LIVE_IND=null;
/* New York date and minute of the day: computed at most once a second. Intl formatting is slow, and the tables ask once per row (liveOn / mktOpen) */
const NYF_D=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}), NYF_T=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false});
let NYC={t:0,d:'',m:0};
function nyC(){ const n=Date.now(); if(n-NYC.t>1000||n<NYC.t){ const p=NYF_T.formatToParts(n); NYC={t:n,d:NYF_D.format(n),m:(+p.find(x=>x.type==='hour').value%24)*60+(+p.find(x=>x.type==='minute').value)}; } return NYC; }
function nyToday(){ return nyC().d; }
/* live = today's session in New York is open or just closed, and live.json belongs to it */
function nyMin(){ return nyC().m; }
/* live = live.json is from today's New York session and the session has opened (Yahoo's market state is sometimes missing) */
/* the session is open right now (by New York time; Yahoo's state can be empty) */
function mktOpen(){ return liveOn() && LIVE.state!=='POST' && LIVE.state!=='CLOSED' && nyMin()<16*60; }
function liveOn(){ if(!LIVE||LIVE.date!==nyToday()) return false; if(/^(PRE|PREPRE)$/.test(LIVE.state||'')) return false; return /^(REGULAR|POST|POSTPOST|CLOSED)$/.test(LIVE.state||'')||nyMin()>=9*60+30; }
/* live returns: during the session (and after the close until the nightly update) every period column of every stock and industry
   = last night's return compounded with today's live change. Off before the open, on weekends and once the nightly data covers today.
   A live change above 60% is treated as a bad quote and ignored. RS and ranks stay from the night. */
function eyA(r){ return typeof r.epsYoy==='number'; }
function eyG(r){ return !eyA(r)&&typeof r.epsYoyG==='number'; }
function eyo(r){ return eyA(r)?r.epsYoy:(eyG(r)?r.epsYoyG:null); }
let LIVE_R=false;
const PKEYS=['w','m','q','h','ytd','y'];
function baseDate(){ const T=THEMES||{}, m=String((T.check&&T.check.date)||T.asOf||'').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''; }
function liveCompound(b,ch){ const o={...b}; o.d=ch; PKEYS.forEach(k=>{ if(b[k]!=null) o[k]=Math.round(((1+b[k]/100)*(1+ch/100)-1)*10000)/100; });
  if(b.hi!=null){ const prev=1+b.hi/100, now=prev*(1+ch/100); o.hi=Math.round(Math.min(0,now-1)*1000)/10; } return o; }
function liveReturns(){
  const bd=baseDate(); LIVE_R=!!(LIVE&&LIVE.q&&liveOn()&&bd&&LIVE.date>bd);
  if(STK_OK) Object.values(stockIndex()).forEach(x=>{ if(!x.r&&!x.r0) return; x.r0=x.r0||x.r; const L=LIVE_R?liveQ(x.t):null;
    x.r=(L&&L[1]!=null&&Math.abs(L[1])<=60)?liveCompound(x.r0,L[1]):x.r0; });
  ((THEMES||{}).rows||[]).forEach(r=>{ r._b=r._b||Object.fromEntries(['d',...PKEYS].map(k=>[k,r[k]])); const v=LIVE_R&&LIVE_IND?LIVE_IND[r.en]:null;
    Object.assign(r, v!=null&&Math.abs(v)<=60?liveCompound(r._b,v):r._b); });
}
/* "live" is said only while the session is open. After the close, and until the nightly update, the prices on screen are today's close: the label says so */
const liveDay=()=>{ const m=String((LIVE||{}).date||'').split('-'); return m.length===3?(+m[2])+'.'+(+m[1]):''; };
const liveTxt=()=>mktOpen()?`לייב · עודכן ${liveTm()}`:`נכון לסגירת ${liveDay()}`;
const liveStamp=()=>LIVE_R?(mktOpen()?`<span class="lvs"><i class="livedot"></i>לייב · עודכן ${esc(liveTm())}</span>`:`<span class="lvs">נכון לסגירת ${liveDay()}</span>`):(closeLbl()?`<span class="lvs">נכון לסגירת ${closeLbl()}</span>`:'');
function liveAgg(){ try{ liveAgg0(); }finally{ try{ liveReturns(); }catch(e){} } }
function liveAgg0(){
  LIVE_SEC=null; LIVE_IND=null; if(!liveOn()) return;
  if(LIVE.sec){ LIVE_SEC={}; Object.entries(LIVE.sec).forEach(([k,v])=>LIVE_SEC[k]=v[0]); }
  const st=(THEMES||{}).stocks; if(!st||!Object.keys(st).length) return;   /* member lists not loaded yet: no half-live table */
  LIVE_IND={};
  /* every industry: the average live change of its members that have a live quote (never yesterday's number) */
  Object.entries(st).forEach(([ind,lst])=>{ const v=lst.map(x=>liveQ(x[0])).filter(x=>x&&x[1]!=null).map(x=>x[1]);
    LIVE_IND[ind]=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*100)/100:null; });
}
const liveTm=()=>String((LIVE||{}).asOf||'').split('· ')[1]||'';
function closeLbl(){ const m=String((THEMES||{}).asOf||'').match(/(\d{1,2})\.(\d{1,2})/); return m?(+m[1])+'.'+(+m[2]):''; }
/* after-hours + pre-market lines of a stock, for the floating card (same rules as the stock page) */
function extLines(t){ const L=liveQ(t), open=L&&mktOpen()&&LIVE.date===nyToday(), tm=(String((LIVE||{}).asOf||'').split('· ')[1]||'');
  const P=L&&!open&&LIVE.post&&LIVE.post[t]&&LIVE.date===nyToday()?LIVE.post[t]:null;
  const h=(P?`<small class="ahr">מסחר מאוחר <b class="num ${P[1]>=0?'up':'down'}">${pct(P[1],2)}</b> · <span class="num">$${P[0].toFixed(2)}</span>${tm?` · עודכן ${esc(tm)}`:''}</small>`:'')+preLine(t);
  return h?`<div class="qvah">${h}</div>`:''; }
/* pre-market price of the stock (intra.json "premkt"): shown from 04:00 New York until the open, then it disappears */
let PREMKT=null;
/* one pre-market price everywhere (the stock header and the chart): of the two feeds, intra.json "premkt" (every 3 min) and live.json "pre"
   (every 5 min), the one updated last. -> {v:[price, % from the last close], tm:'HH:MM' Israel} or null */
function preQ(t){ try{ const td=nyToday(), m=nyMin(); if(m<240||m>=570) return null;
  const a=PREMKT&&PREMKT.date===td&&PREMKT.q&&PREMKT.q[t]?{v:PREMKT.q[t],tm:String(PREMKT.asOf||'')}:null, b=LIVE&&LIVE.extD===td&&LIVE.pre&&LIVE.pre[t]?{v:LIVE.pre[t],tm:liveTm()}:null;
  return !a?b:!b?a:(b.tm>a.tm?b:a); }catch(e){ return null; } }
function preLine(t){ const X=preQ(t), P=X&&X.v;
  return P?`<small class="ahr">מסחר מוקדם <b class="num ${P[1]>=0?'up':'down'}">${pct(P[1],2)}</b> · <span class="num">$${P[0].toFixed(2)}</span>${X.tm?` · ${esc(X.tm)}`:''}</small>`:''; }
function perfTiles(s){ if(!s||!s.r) return '';
  return `<div class="spperf">${PER.filter(([k])=>k!=='d').map(([k,l])=>`<div><small>${l}</small><b class="num ${s.r[k]==null?'flat':s.r[k]>=0?'up':'down'}">${s.r[k]==null?'—':pct(s.r[k],1)}</b></div>`).join('')}${s.r.rs!=null?`<div><small>RS${gq('RS')}</small><b class="num ${s.r.rs>=80?'up':s.r.rs<=20?'down':''}">${s.r.rs}</b></div>`:''}</div><div class="lvsw">${liveStamp()}</div>`; }
function spDayHtml(t,s){
  const L=liveQ(t);
  if(L){ const open=mktOpen()&&LIVE.date===nyToday(), tm=(String(LIVE.asOf||'').split('· ')[1]||''), dd=String(LIVE.date||'').split('-');
    const P=!open&&LIVE.post&&LIVE.post[t]&&LIVE.date===nyToday()?LIVE.post[t]:null;
    return `<b class="sppx num">$${L[0].toFixed(2)}</b><b class="spch ${L[1]>=0?'up':'down'}">${pct(L[1],2)}</b><small>${open?`<i class="livedot"></i>לייב · ${esc(tm)}`:`בסגירה · ${dd.length===3?(+dd[2])+'.'+(+dd[1]):''}`}</small>${P?`<small class="ahr">מסחר מאוחר <b class="num ${P[1]>=0?'up':'down'}">${pct(P[1],2)}</b> · <span class="num">$${P[0].toFixed(2)}</span>${tm?` · עודכן ${esc(tm)}`:''}</small>`:''}${preLine(t)}`; }
  const d=s&&s.r&&s.r.d!=null?s.r.d:null;
  return d==null?preLine(t):`<b class="${d>=0?'up':'down'}">${pct(d,2)}</b><small>בסגירה${closeLbl()?' · '+closeLbl():''}</small>${preLine(t)}`;
}
/* live files: first through the GitHub API (cached ~1 min; a repeat request with the same ETag answers 304 and does not use the
   60-requests-an-hour limit), and through raw.githubusercontent.com (cached up to 5 min) if the API refuses or fails; after a refusal the
   raw route is used for 15 minutes */
let GH_API_OFF=0;
async function ghLive(branch,file,rawUrl){
  if(Date.now()>GH_API_OFF){
    try{ const r=await fetch(`https://api.github.com/repos/sagirozio/wallstreet-he/contents/${file}?ref=${branch}`,{cache:'no-cache',headers:{Accept:'application/vnd.github.raw'}});
      if(r.ok) return r;
      if(r.status===403||r.status===429) GH_API_OFF=Date.now()+15*60*1000;
    }catch(e){ GH_API_OFF=Date.now()+15*60*1000; }
  }
  return fetch(rawUrl+'?m='+Math.floor(Date.now()/60000),{cache:'no-store'});
}
/* home: our own index boxes (live.json idx, every few minutes; between sessions the last close) */
function renderIdx(){
  const b=$('ixBox'); if(!b) return;
  const N=[['^GSPC','S&P 500'],['^IXIC','נאסד״ק'],['^DJI','דאו ג׳ונס'],['^RUT','ראסל 2000'],['^VIX','VIX'],['BTC-USD','ביטקוין'],['DX-Y.NYB','דולר DXY'],['ILS=X','דולר / שקל']], L=LIVE&&LIVE.idx||null;
  const ov={}; (((OVERVIEW||{}).market||{}).idx||[]).forEach(x=>ov[x.k]=x);
  const open=L&&mktOpen()&&LIVE.date===nyToday(), dd=String((LIVE||{}).date||'').split('-'), tm=(String((LIVE||{}).asOf||'').split('· ')[1]||'');
  const vx=(OVERVIEW||{}).vix, bt=(((FALLBACK.crypto||{}).rows||{})['BTC-USD']);
  const cells=N.map(([k,n])=>{ let v=null,c=null; if(L&&L[k]){ v=L[k][0]; c=L[k][1]; }
    else if(k==='^VIX'&&vx){ v=vx.v; c=vx.c; } else if(k==='BTC-USD'&&bt){ v=bt.p; c=bt.d; }
    else { const o=ov[n]||ov[n.replace(' ג׳ונס','')]; if(o){ v=parseFloat(String(o.v).replace(/,/g,'')); c=o.d; } }
    if(v==null) return k==='DX-Y.NYB'||k==='ILS=X'?'':`<div class="ixc"><small>${n}</small><b class="num flat">—</b><span></span></div>`;
    if(k==='ILS=X') return `<div class="ixc" title="שער הדולר בשקלים"><small>${n}</small><b class="num">₪${v.toFixed(3)}</b><span class="num ${c>=0?'up':'down'}">${c==null?'':pct(c,2)}</span></div>`;
    if(k==='DX-Y.NYB') return `<a class="ixc" href="#stock/DXY" title="לדף המדד ולגרף"><small>${n}</small><b class="num">${v.toFixed(2)}</b><span class="num ${c>=0?'up':'down'}">${c==null?'':pct(c,2)}</span></a>`;
    if(k==='BTC-USD') return `<div class="ixc"><small>${n}</small><b class="num">$${Math.round(v).toLocaleString('en-US')}</b><span class="num ${c>=0?'up':'down'}">${c==null?'':pct(c,2)}</span></div>`;
    const HX={'^IXIC':'IXIC','^DJI':'DJI','^RUT':'RUT'}[k];
    if(HX) return `<a class="ixc" href="#stock/${HX}" title="לדף המדד ולגרף"><small>${n}</small><b class="num">${v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</b><span class="num ${c>=0?'up':'down'}">${c==null?'':pct(c,2)}</span></a>`;
    if(k==='^GSPC') return `<a class="ixc" href="#stock/SPX" title="לדף המדד ולגרף"><small>${n}</small><b class="num">${v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</b><span class="num ${c>=0?'up':'down'}">${c==null?'':pct(c,2)}</span></a>`;
    return v==null?'':`<div class="ixc"><small>${n}</small><b class="num">${v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</b><span class="num ${c>=0?'up':'down'}">${c==null?'':pct(c,2)}</span></div>`; }).join('');
  b.innerHTML=cells; { const n=b.children.length; b.parentNode.style.setProperty('--ixn',n); b.parentNode.style.setProperty('--ixm',n>6?4:3); } const f=$('ixFoot'); if(f) f.innerHTML=open?`<i class="livedot"></i>לייב · ${esc(tm)}`:L&&dd.length===3?`סגירת ${+dd[2]}.${+dd[1]}`:'';
}
/* after a live refresh: the price cells that changed flash green (up) or red (down) for a second */
function liveFlash(prev){ if(!prev||!LIVE||!LIVE.q) return; const ch={}; let n=0; for(const t in LIVE.q){ const a=prev[t], b=LIVE.q[t]; if(a&&b&&a[0]!==b[0]){ ch[t]=b[0]>a[0]?'flu':'fld'; n++; } } if(!n) return;
  const tk=a=>{ try{ return decodeURIComponent((a.getAttribute('href')||'').slice(7)); }catch(e){ return ''; } }, fl=(e,c)=>{ if(e&&c) e.classList.add(c); };
  document.querySelectorAll('#hubTable a.sxr').forEach(a=>fl(a.querySelector('.hx-px'),ch[tk(a)]));
  document.querySelectorAll('#watchBody a.wrm,#homeWatchBody a.wrm').forEach(a=>fl(a.querySelector('.wrp .num'),ch[tk(a)]));
  const t0=$('spBody')&&$('spBody').dataset.t; if(t0) fl(document.querySelector('#spDay .sppx'),ch[t0]); }
async function loadLive(){
  if(document.hidden||location.protocol==='file:') return;
  try{ const r=await ghLive('live','live.json',LIVE_URL); if(!r.ok) return;
    const prevQ=LIVE&&LIVE.q; LIVE=await r.json(); liveAgg(); try{ renderMktStatus(); }catch(e){} try{ renderIdx(); }catch(e){} try{ renderScr(); }catch(e){} try{ renderFresh(); }catch(e){} try{ if(CURPG==='research'&&XSUB==='etfs') renderEtfs(); }catch(e){} try{ ocLiveTick(); }catch(e){}
    try{ const t0=$('spBody').dataset.t; if(CURPG==='stock'&&t0&&$('spPerf')){ $('spPerf').innerHTML=perfTiles(stockIndex()[t0]); renderPx(t0); } }catch(e){}
    try{ if(CURPG==='compare'&&$('cmpChart')) cmpDraw(); }catch(e){}
    try{ if(CURPG==='group'&&/^#(sector|ind)\//.test(location.hash)) renderGroup(location.hash.startsWith('#sector/')?'sector':'ind', decodeURIComponent(location.hash.replace(/^#(sector|ind)\//,''))); }catch(e){} try{ renderWatch(); }catch(e){} try{ renderBriefSum(); }catch(e){}
    try{ renderSec(); }catch(e){} try{ renderThemes(); }catch(e){} try{ if($('brTable')&&$('brTable').offsetParent) renderBreadth(); }catch(e){} try{ if(($('mlBody')&&$('mlBody').offsetParent)||($('gpNow')&&$('gpNow').offsetParent)) renderMlead(); }catch(e){}
    const t=$('spBody').dataset.t; if(CURPG==='stock'&&t&&$('spDay')) $('spDay').innerHTML=spDayHtml(t,stockIndex()[t]);
    if(CURPG==='stock'&&t&&$('spWhy')){ const s0=stockIndex()[t]; if(s0) $('spWhy').outerHTML=whyBlock(t,s0,stockNews(t,s0)); }
    hubLazy();
    try{ if($('qv').classList.contains('on')){ const t=QV.L[QV.i], q=$('qvQ'), a=$('qvPx'), b=$('qvSt'); if(q) q.innerHTML=qvQuote(t); if(a) a.innerHTML=qvPx(t); if(b) b.innerHTML=qvStats(t); } }catch(e){}
    try{ liveFlash(prevQ); }catch(e){}
  }catch(e){}
}
setInterval(loadLive, 3*60*1000);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) loadLive(); });
/* ---------- year-to-date daily price line on the stock overview (`px` branch: _dates.json + <T>.json, from our own history) + crosshair ---------- */
const PX_BASE='https://raw.githubusercontent.com/sagirozio/wallstreet-he/px/';
let PXD=null, pxdP=null; const PXC={}, PXF={}, PXE={};   /* PXE = ETF page: the series comes from the candle file */   /* PXC = year to date (aligned to PXD.dates); PXF = with up to 199 earlier sessions, for the averages */
function loadPxDates(){ if(pxdP) return pxdP; pxdP=fetch(PX_BASE+'_dates.json?h='+Math.floor(Date.now()/36e5),{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{ if(j&&j.y0) j={...j, full:j.dates, dates:j.dates.slice(j.y0)}; PXD=j; return j; }).catch(()=>{ pxdP=null; return null; }); return pxdP; }
function loadPx(t){ if(PXC[t]) return Promise.resolve(PXC[t]); return loadPxDates().then(()=>fetch(PX_BASE+encodeURIComponent(t)+'.json?v='+((PXD&&PXD.asOf)||''),{cache:'default'})).then(r=>r.ok?r.json():null).then(a=>{ if(Array.isArray(a)){ const nd=PXD&&PXD.dates?PXD.dates.length:a.length, y0=Math.max(0,a.length-nd);   /* line the closes up with the dates even if one of the two files is an older copy */ PXF[t]=a; PXC[t]=y0?a.slice(y0):a; } return PXC[t]; }).catch(()=>null); }
let PXPT=0;   /* the chart on screen is an index: points, no dollar sign */
const pxF=v=>(PXPT?'':'$')+(v>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(2)), pxD=d=>{ const p=String(d||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}`:String(d||''); };
const PXDT={};   /* series with their own dates (sector ETFs) */
/* range of the overview line (stock pages): 1M / 3M / 6M / YTD / 1Y from the px file (YTD + ~200 sessions before it), 5Y from the candle chart's file (ohlc branch, loaded on demand). Saved in this browser */
const PX_RG=[['1M',21],['3M',63],['6M',126],['YTD',0],['1Y',252],['5Y',0],['10Y',0]];
let PXR=(()=>{ try{ const v=localStorage.getItem('pxr'); return PX_RG.some(r=>r[0]===v)?v:'YTD'; }catch(e){ return 'YTD'; } })();
/* F = the longest closes we have, FD = their dates, s = index where the chosen range starts */
const pxIsIdx=t=>!!(PXE[t]&&IDX_PG[t]&&!etfRow(t))?1:0;
function pxBase(t,rg){ rg=rg||PXR; const full=(PXD||{}).full;
  if(PXE[t]&&OC[t]&&OC[t].c&&OC[t].d){ const c=OC[t].c, d=OC[t].d, L=c.length, last=String(d[L-1]), yb=k=>String(last.slice(0,4)-k)+last.slice(4), n=(PX_RG.find(r=>r[0]===rg)||[0,0])[1];
    return {F:c, FD:d, s:rg==='10Y'?0:rg==='5Y'?Math.max(0,d.findIndex(x=>String(x)>=yb(5))):rg==='YTD'?Math.max(0,d.findIndex(x=>String(x).slice(0,4)===last.slice(0,4))):Math.max(0,L-n)}; }
  if((rg==='5Y'||rg==='10Y')&&OC[t]&&OC[t].c&&OC[t].d){ const L=OC[t].c.length, y5=String(OC[t].d[L-1]).slice(0,4)-5+String(OC[t].d[L-1]).slice(4); return {F:OC[t].c, FD:OC[t].d, s:rg==='10Y'?0:Math.max(0,OC[t].d.findIndex(d=>String(d)>=y5))}; }   /* the candle file holds up to 10 years */
  if(!PXF[t]||!full) return null;
  const F=PXF[t], k=Math.min(F.length,full.length), F2=F.slice(F.length-k), FD=full.slice(full.length-k);   /* line the two files up at their newest end */
  if(rg==='YTD'||rg==='5Y'||rg==='10Y') return {F:F2, FD, s:Math.max(0,k-(PXC[t]||F2).length)};
  const n=(PX_RG.find(r=>r[0]===rg)||[0,0])[1]; return {F:F2, FD, s:Math.max(0,k-n)}; }
function pxSeries(t,rg){ let a0=PXC[t], D=PXDT[t]||(PXD||{}).dates; if(!a0||!D) return {};
  if(!PXDT[t]&&PXF[t]){ const B=pxBase(t,rg); if(B){ a0=B.F.slice(B.s); D=B.FD.slice(B.s); } }
  if(PXDT[t]){ const e=(LIVE&&LIVE.etf&&liveOn())?LIVE.etf[t]:null;
    if(e&&e[0]){ if(D[D.length-1]===LIVE.date){ a0=[...a0.slice(0,-1),e[0]]; D=[...D.slice(0,-1),'עכשיו '+liveTm()]; } else if(LIVE.date>D[D.length-1]){ a0=[...a0,e[0]]; D=[...D,'עכשיו '+liveTm()]; } }
    return {a0,D}; }
  /* the daily file can lag a day (it is built from the morning history); live.json's price fills the newest day */
  const L=LIVE&&LIVE.date&&LIVE.date>D[D.length-1]?(liveQ(t)||(PXE[t]&&LIVE.etf&&liveOn()?LIVE.etf[t]:null)):null; if(L&&L[0]&&Math.abs(L[1]||0)<=60){ a0=[...a0,L[0]]; D=[...D,LIVE_R&&mktOpen()?'עכשיו '+liveTm():LIVE.date]; } return {a0,D}; }
function pxChart(t){
  PXPT=pxIsIdx(t); const {a0,D}=pxSeries(t); if(!a0||!D) return '';
  const a=a0.map((v,i)=>[i,v]).filter(x=>x[1]!=null); if(a.length<3) return '';
  const vs=a.map(x=>x[1]), mn=Math.min(...vs), mx=Math.max(...vs), n=Math.max(1,a0.length-1), W=600, H=150, P=6;
  const X=i=>(i/n*W).toFixed(1), Y=v=>(P+(1-(mx>mn?(v-mn)/(mx-mn):.5))*(H-2*P)).toFixed(1);
  const pts=a.map(([i,v])=>`${X(i)},${Y(v)}`).join(' '), ch=(vs[vs.length-1]/vs[0]-1)*100, col=ch>=0?'var(--green)':'var(--red)';
  /* dashed 50 / 200-day averages (from the longer file) and report dots with EPS growth (stock pages only) */
  const stk=!!PXF[t], O=PXO;
  const maLine=(n,c)=>{ const m=pxMA(t,n); if(!m) return ''; const p=m.map((v,i)=>v==null?null:`${X(i)},${Y(v)}`).filter(Boolean); return p.length>1?`<polyline points="${p.join(' ')}" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="5 4" opacity=".75" vector-effect="non-scaling-stroke"/>`:''; };
  const ma=stk?(O.m50?maLine(50,'#58a6ff'):'')+(O.m200?maLine(200,'#f5b942'):''):'';
  const ER=stk?pxReports(t,D,a0):[];
  let rsl=''; if(stk&&O.rs){ const S=SECTORS||{}, F=FALLBACK.sectors||{}, src=S.spy&&S.pyDates?S:F;
    if(src.spy&&src.pyDates){ const m=new Map(src.pyDates.map((d,i)=>[d,src.spy.py[i]])), r=a0.map((v,i)=>{ const sp=m.get(D[i]); return v!=null&&sp?v/sp:null; });
      const ok=r.filter(v=>v!=null); if(ok.length>5){ const lo=Math.min(...ok), hi=Math.max(...ok), Yr=v=>(H*0.12+(1-(v-lo)/((hi-lo)||1))*H*0.76).toFixed(1);
        const pts2=r.map((v,i)=>v==null?null:`${X(i)},${Yr(v)}`).filter(Boolean).join(' '), newHi=ok[ok.length-1]>=hi*0.999;
        PXRSH[t]=newHi; const Yq=v=>(H*0.58+(1-(v-lo)/((hi-lo)||1))*H*0.36).toFixed(1), lx=X(r.length-1), ly=Yq(ok[ok.length-1]);
        rsl=`<polyline points="${r.map((v,i)=>v==null?null:`${X(i)},${Yq(v)}`).filter(Boolean).join(' ')}" fill="none" stroke="#f0f3f6" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`; PXRSL[t]=[+lx,+ly]; } } }
  const dots=O.er?ER.filter(e=>a0[e.i]!=null).map((e,k)=>`<button class="pxe ${e.c}" data-k="${k}" style="left:${(e.i/n*100).toFixed(2)}%;top:${(Y(a0[e.i])/H*100).toFixed(2)}%" aria-label="דוח ${esc(e.q)}"></button>`).join(''):'';
  const erow=O.er&&ER.length?`<div class="pxer">${ER.map((e,k)=>`<span class="${e.c}" style="left:${(e.i/n*100).toFixed(2)}%;transform:translateX(${e.i/n>0.93?'-100%':e.i/n<0.07?'0':'-50%'})">${e.ay!=null?(e.ay>0?'+':'')+e.ay+'%':'—'}</span>`).join('')}${ER.slice(1).map((e,k)=>{ const p=ER[k], l=Math.min(p.i,e.i)/n*100, r=Math.max(p.i,e.i)/n*100; return `<i class="${e.i>p.i?p.c:e.c}" style="left:calc(${l.toFixed(2)}% + 22px);width:calc(${(r-l).toFixed(2)}% - 44px)"></i>`; }).join('')}</div>`:'';
  PXER[t]=ER;
  const tg=stk?`<div class="pxtg"><button data-o="m50" class="${O.m50?'on':''}"><i style="border-color:#58a6ff"></i>ממוצע 50</button><button data-o="m200" class="${O.m200?'on':''}"><i style="border-color:#f5b942"></i>ממוצע 200</button>${ER.length?`<button data-o="er" class="${O.er?'on':''}"><b></b>דוחות (EPS)</button>`:''}<button data-o="rs" class="${O.rs?'on':''}"><i style="border-color:#f0f3f6;border-top-style:solid"></i>קו RS</button></div>`:'';
  const rgb=stk?`<span class="pxrg" role="group" aria-label="טווח הגרף">${PX_RG.map(([k])=>`<button data-r="${k}" class="${k===PXR?'on':''}" aria-pressed="${k===PXR}">${k}</button>`).join('')}</span>`:'<b>YTD</b>';
  return `<div class="pxc" data-px="${esc(t)}"><div class="pxh">${rgb}<span class="num ${ch>=0?'up':'down'}" id="pxCh">${pct(ch,1)}</span><small id="pxInfo">שיא <span class="num">${pxF(mx)}</span> · שפל <span class="num">${pxF(mn)}</span></small></div>${tg}
    <div class="pxw"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${stk?'המחיר, טווח '+PXR:'המחיר מתחילת השנה'}"><polygon points="${X(a[0][0])},${H} ${pts} ${X(a[a.length-1][0])},${H}" fill="${col}" opacity=".10"/>${ma}<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>${rsl}</svg>
      <i class="pxv"></i><i class="pxz"></i><i class="pxdot"></i><span class="pxl num"></span><span class="pxt num"></span>${dots}${O.rs&&rsl&&PXRSV(t)!=null?`<span class="pxrsg num" style="left:${(PXRSL[t][0]/W*100).toFixed(2)}%;top:${(PXRSL[t][1]/H*100).toFixed(2)}%">${PXRSV(t)}</span>`:''}</div>${erow}
    <div class="pxf"><span>${pxD(D[a[0][0]])}${/^\d{4}-/.test(String(D[a[0][0]]))&&String(D[a[0][0]]).slice(0,4)!==String(nyToday()).slice(0,4)?'.'+String(D[a[0][0]]).slice(2,4):''}</span><span>מחירי סגירה יומיים עד ${pxD(D[a[a.length-1][0]])}</span></div></div>`;
}
let PXO=(()=>{ const d={m50:0,m200:0,er:0,rs:0}; try{ return Object.assign(d,JSON.parse(localStorage.getItem('pxo2')||'{}')); }catch(e){ return d; } })();   /* all extras off until the reader turns them on */ const PXER={}, PXRSH={}, PXRSL={}, PXRSV=t=>((stockIndex()[t]||{}).r||{}).rs;
function pxMA(t,n){ const B=pxBase(t); if(!B) return null; const f=B.F, y0=B.s, out=[];
  for(let i=y0;i<f.length;i++){ if(i<n-1){ out.push(null); continue; } let s=0,k=0; for(let j=i-n+1;j<=i;j++) if(f[j]!=null){ s+=f[j]; k++; } out.push(k>=n*0.9?s/k:null); }
  return out; }
/* report dots: past report days (det.ed, newest first) paired with the quarters (det.eh, newest first); acceleration = change in EPS growth vs the quarter before */
function pxReports(t,D,A0){ const det=SDET[t]||{}, ed=det.ed||[], eh=det.eh||[], out=[];
  const A=A0||PXC[t]||[], mvAt=j=>j>0&&A[j]!=null&&A[j-1]!=null?Math.abs(A[j]/A[j-1]-1):-1;
  ed.forEach((d,k)=>{ const q=eh[k]; if(!q) return; let i=D.indexOf(d); if(i<0){ i=D.findIndex(x=>/^\d{4}-/.test(x)&&x>=d); } if(i<0) return;
    if(i+1<A.length&&/^\d{4}-/.test(String(D[i+1]))&&mvAt(i+1)>mvAt(i)) i++;
    const prev=eh[k+1], ay=typeof q.ay==='number'?q.ay:null, acc=ay!=null&&prev&&typeof prev.ay==='number'?ay-prev.ay:null;
    out.push({i, d:D[i], q:q.q, a:q.a, e:q.e, ay, acc, c:acc==null?'nu':acc>=0?'up':'dn'}); });
  return out.sort((x,y)=>x.i-y.i); }
document.addEventListener('click',e=>{
  const rb=e.target.closest&&e.target.closest('.pxrg button'); if(rb){ const c=rb.closest('.pxc'), t=c&&c.dataset.px; PXR=rb.dataset.r; try{ localStorage.setItem('pxr',PXR); }catch(_){}
    const draw=()=>{ const box=c&&c.isConnected?c.parentElement:$('spPx'); if(box&&t) box.innerHTML=pxChart(t)+(box.id==='spPx'&&!PXE[t]?cupSvg(t):''); };
    if((PXR==='5Y'||PXR==='10Y')&&t&&!OC[t]){ rb.classList.add('ld'); ocEnsure(t).then(draw); } else draw(); return; }
  const b=e.target.closest&&e.target.closest('.pxtg button'); if(b){ const k=b.dataset.o; PXO[k]=PXO[k]?0:1; try{ localStorage.setItem('pxo2',JSON.stringify(PXO)); }catch(_){} const c=b.closest('.pxc'), t=c&&c.dataset.px, box=c&&c.parentElement; if(box&&t) box.innerHTML=pxChart(t); return; }
  const d=e.target.closest&&e.target.closest('.pxe'); if(d){ e.stopPropagation(); pxRep(d); }
});
function pxRep(d){ const c=d.closest('.pxc'), r=(PXER[c.dataset.px]||[])[+d.dataset.k]; if(!r) return;
    c.querySelector('#pxInfo').innerHTML=`<b>דוח ${esc(r.q||'')}</b> · ${pxD(r.d)}${typeof r.a==='number'?` · EPS <span class="num">${eps(r.a)}</span>`:''}${typeof r.e==='number'?` מול צפי <span class="num">${eps(r.e)}</span>`:''}${r.ay!=null?` · צמיחה <span class="num ${r.ay>=0?'up':'down'}">${pct(r.ay,0)}</span>`:''}${r.acc!=null?` · <span class="${r.acc>=0?'up':'down'}">${r.acc>=0?'האצה':'האטה'} של ${Math.abs(r.acc)} נק׳</span>`:''}`; }
/* ---------- stock snapshot card: the key numbers in one box (facts only) ---------- */
const FUNDC={};
function snapFund(t){ if(t in FUNDC) return Promise.resolve(FUNDC[t]); return fetch('fund/'+encodeURIComponent(t)+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(f=>(FUNDC[t]=fundFix(t,f))); }
async function renderStkSnap(t){
  const box=$('spSnap'); if(!box) return;
  await Promise.all([loadScr(), snapFund(t), loadPxDates().then(()=>loadPx(t))].map(p=>Promise.resolve(p).catch(()=>null)));
  const b=$('spSnap'); if(!b||$('spBody').dataset.t!==t) return;
  const s=stockIndex()[t]||{}, r=s.r||{}, det=SDET[t]||{}, F=det.f||{}, eh=det.eh||[], x=(SCR||{})[t]||{}, fu=FUNDC[t], C=[];
  const P=(v,d=0)=>v==null||!isFinite(v)?null:`<span class="num ${v>=0?'up':'down'}">${v>0?'+':''}${v.toFixed(d)}%</span>`, N=(v,d=1,u='')=>v==null||!isFinite(v)?null:`<span class="num" dir="ltr">${v.toFixed(d)}${u}</span>`;
  const add=(l,v,k)=>{ if(v!=null) C.push(`<div><small>${l}${k?gq(k):''}</small><b>${v}</b></div>`); };
  // EPS: quarter growth, streak of quarters at +15% or more, trailing-year growth (from the filings)
  let streak=null, ann=null, pe=null;
  if(fu&&Array.isArray(fu.eps)){ const e=fu.eps, yy=[]; for(let i=4;i<e.length;i++) yy.push(e[i]!=null&&e[i-4]!=null&&e[i-4]>0?(e[i]/e[i-4]-1)*100:null);
    streak=0; for(let i=yy.length-1;i>=0&&yy[i]!=null&&yy[i]>=15;i--) streak++;
    if(e.length>=8){ const a=e.slice(-4), p=e.slice(-8,-4); if(a.every(v=>v!=null)&&p.every(v=>v!=null)){ const sa=a.reduce((x,y)=>x+y,0), sp=p.reduce((x,y)=>x+y,0); if(sp>0) ann=(sa/sp-1)*100; } } }
  const q0=eh[0], q1=eh[1];
  add('רווח למניה, רבעון אחרון', q0&&q0.ay!=null?P(q0.ay)+` <i class="snq">${esc(q0.q)}</i>`:null, 'EPS');
  add('רבעון קודם', q1&&q1.ay!=null?P(q1.ay)+` <i class="snq">${esc(q1.q)}</i>`:null, 'YOY');
  add('הכנסות, רבעון אחרון', q0&&q0.ry!=null?P(q0.ry):null, 'REV');
  add('רבעונים ברצף עם צמיחת רווח 15%+', streak!=null?`<span class="num">${streak}</span>`:null, 'EPSSTREAK');
  add('צמיחת רווח, 4 רבעונים', P(ann), 'EPS4Q');
  add('RS', r.rs!=null?`<span class="num">${r.rs}</span>`:null, 'RS');
  add('ROE · תשואה להון', F.roe&&F.roe.v!=null?N(F.roe.v,1,'%'):null, 'ROE');
  add('שולי רווח נקי', x.nm!=null?N(x.nm,1,'%'):null, 'MARGIN');
  add('מכפיל רווח', x.pe!=null?N(x.pe):null, 'PE');
  add('מכפיל מכירות', x.ps!=null?N(x.ps):null, 'PS');
  add('מרחק משיא 52 שבועות', P(r.hi,1), 'OFFHI');
  const A=PXF[t]; const last=A&&A.length?A[A.length-1]:null, ma=n=>{ if(!A||A.length<n) return null; const w=A.slice(-n).filter(v=>v!=null); return w.length>=n*0.9?w.reduce((a,b)=>a+b,0)/w.length:null; };
  const m50=ma(50), m200=ma(200);
  add('מרחק מממוצע 50 יום', last&&m50?P((last/m50-1)*100,1):null, 'MA');
  add('מרחק מממוצע 200 יום', last&&m200?P((last/m200-1)*100,1):null, 'MA');
  add('בעלות מוסדיים', F.inst!=null?N(F.inst,0,'%'):null, 'INST');
  add('שורט מהמניות הצפות', F.si!=null?N(F.si,1,'%'):null, 'SHORT');
  b.innerHTML=C.length?`<h3 class="sph3">תקציר נתונים</h3><div class="snap">${C.join('')}</div><p class="legend">רווח למניה ומכפילים לפי הדוחות לרשות ניירות הערך האמריקאית (GAAP). ממוצעים לפי מחירי סגירה.</p>`:'';
}
/* price-shape patterns (cup & handle, flat base, double bottom): our own SVG; offsets come from the nightly detector, counted back from the newest close */
const PAT_N={cup:'Cup & Handle',bull:'Bull Flag',flat:'Flat Base',dbl:'Double Bottom'}, BF_N=['Up Flat Flag','Channel','Down Flat Flag','Symmetrical Flag'];
function patKinds(rr){ return ['cup','bull'].filter(k=>rr&&rr[k]); }
function patTitle(k,v){ return k==='bull'?`תורן +${v[0]}% ב-${v[1]} ימים · דגל ${v[2]} ימים (${BF_N[v[4]]}) · ירידה ${v[3]}% מהתורן`:k==='cup'?`כוס ${v[1]} ימים · עומק ${v[0]}% · ידית ${v[2]} ימים (ירידה ${v[3]}%)`:k==='flat'?`בסיס שטוח ${v[1]} ימים · טווח ${v[0]}%`:`שני שפלים · ירידה ${v[0]}% מהשיא · ${v[2]-v[4]} ימים בין השפלים`; }
function patTags(rr,t){ return patKinds(rr).map(k=>`<i class="ptag" dir="ltr" data-cup="${esc(t)}" data-k="${k}" title="${esc(patTitle(k,rr[k]))}">${PAT_N[k].replace('&','&amp;')}</i>`).join(''); }
function patSvg(t,k){ const rr=((stockIndex()[t]||{}).r)||{}, v=rr[k], A=PXF[t]; if(!v||!A) return '';
  const n=A.length; let lo0,sx=[],extra='';                                   /* lo0 = first index shown */
  if(k==='cup'){ if(n<v[1]+v[2]+5) return ''; lo0=Math.max(0,n-1-v[2]-v[1]-20); }
  else if(k==='bull'){ if(n<v[1]+v[2]+20) return ''; lo0=Math.max(0,n-1-v[2]-v[1]-15); }
  else if(k==='flat'){ if(n<v[1]+30) return ''; lo0=Math.max(0,n-v[1]-30); }
  else { if(n<=v[1]+5) return ''; lo0=Math.max(0,n-1-v[1]-12); }
  const seg=A.slice(lo0), m=seg.length-1, vals=seg.filter(x=>x!=null); if(vals.length<10) return '';
  const mn=Math.min(...vals), mx=Math.max(...vals), W=600, H=170, P=10;
  const X=i=>(i/m*W).toFixed(1), Y=x=>(P+(1-(mx>mn?(x-mn)/(mx-mn):.5))*(H-2*P)).toFixed(1), ix=back=>n-1-back-lo0;   /* session index in seg from "sessions back" */
  const pl=(f,g,c,w)=>{ const q=[]; for(let i=Math.max(0,f);i<=Math.min(m,g);i++) if(seg[i]!=null) q.push(X(i)+','+Y(seg[i])); return q.length>1?`<polyline points="${q.join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`:''; };
  const hl=(y,c)=>`<line x1="0" x2="${W}" y1="${Y(y)}" y2="${Y(y)}" stroke="${c}" stroke-width="1" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`;
  const dot=(i,c)=>seg[i]!=null?`<circle cx="${X(i)}" cy="${Y(seg[i])}" r="3.2" fill="${c}" vector-effect="non-scaling-stroke"/>`:'';
  let svg='', leg='';
  if(k==='cup'){ const [dep,L,h]=v, sk=ix(h), si=sk-L, rim=Math.max(...seg.slice(si,si+Math.max(3,Math.round(L/6))+1).filter(x=>x!=null)); let sj=si, lo=Infinity; for(let i=si;i<=sk;i++) if(seg[i]!=null&&seg[i]<lo){ lo=seg[i]; sj=i; }
    svg=hl(rim,'var(--muted)')+pl(0,si,'#8b949e',1.4)+pl(si,sk,'#58a6ff',2.2)+pl(sk,m,'#f5882a',2.6)+dot(si,'#58a6ff')+dot(sj,'#58a6ff')+dot(sk,'#f5882a');
    leg='<span><i style="background:#58a6ff"></i>הכוס</span><span><i style="background:#f5882a"></i>הידית</span><span>קו מקווקו: השיא השמאלי של הכוס</span>'; }
  else if(k==='bull'){ const f=v[2], tt=ix(f), s0=tt-v[1], fl=seg.slice(tt).filter(x=>x!=null), top=Math.max(...fl.slice(1)), bot=Math.min(...fl);
    svg=hl(top,'var(--muted)')+hl(bot,'var(--muted)')+pl(0,s0,'#8b949e',1.4)+pl(s0,tt,'#58a6ff',2.8)+pl(tt,m,'#f5882a',2.4)+dot(tt,'#58a6ff');
    leg='<span><i style="background:#58a6ff"></i>התורן</span><span><i style="background:#f5882a"></i>הדגל ('+BF_N[v[4]]+')</span><span>קווים מקווקווים: גבול עליון ותחתון של הדגל</span>'; }
  else if(k==='flat'){ const L=v[1], s0=ix(L-1), b=seg.slice(s0).filter(x=>x!=null), top=Math.max(...b), bot=Math.min(...b);
    svg=hl(top,'var(--muted)')+hl(bot,'var(--muted)')+pl(0,s0,'#8b949e',1.4)+pl(s0,m,'#58a6ff',2.4);
    leg='<span><i style="background:#58a6ff"></i>הבסיס</span><span>קווים מקווקווים: גבול עליון ותחתון של הבסיס</span>'; }
  else { const a=ix(v[1]), s1=ix(v[2]), mm=ix(v[3]), s2=ix(v[4]);
    svg=hl(seg[mm],'var(--muted)')+pl(0,a,'#8b949e',1.4)+pl(a,m,'#58a6ff',2.4)+dot(s1,'#f5882a')+dot(s2,'#f5882a')+dot(mm,'#58a6ff');
    leg='<span><i style="background:#f5882a"></i>שני השפלים</span><span>קו מקווקו: השיא שבין השפלים</span>'; }
  const D=(PXD&&PXD.full)||null, dt=j=>{ const d=D&&D[D.length-n+lo0+j]; return d?pxD(d):''; };
  return `<div class="cupc"><div class="cuph"><b dir="ltr">${PAT_N[k].replace('&','&amp;')}</b><small>${esc(patTitle(k,v))}</small></div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(PAT_N[k])}">${svg}</svg>
    <div class="cupl">${leg}<small>${dt(0)} - ${dt(m)}</small></div>
    <p class="legend">תיאור צורת מחיר לפי סגירות יומיות${rr.pv?(k==='bull'?', כשנפח המסחר בתורן גבוה פי 1.5 לפחות מהממוצע של 50 הימים שלפניו':', כשנפח המסחר דועך בידית'):', בלי אישור מנפח מסחר'}. אינו אות קנייה ואינו המלצה.</p></div>`; }
function cupSvg(t,k){ const rr=((stockIndex()[t]||{}).r)||{}; return (k?[k]:patKinds(rr)).map(x=>patSvg(t,x)).join(''); }
function cupInto(el,t){ if(!el) return; const rr=((stockIndex()[t]||{}).r)||{}; if(!patKinds(rr).length) return; Promise.all([loadPxDates(),loadPx(t)]).then(()=>{ if(el.isConnected) el.innerHTML=cupSvg(t); }); }
/* hover (or tap) on the Cup & Handle tag: small floating box with our chart */
let CUPH=null, CUPT=null;
function cupHide(){ clearTimeout(CUPT); const p=document.getElementById('cupPop'); if(p) p.classList.remove('on'); CUPH=null; }
function cupShow(tag){ const t=tag.dataset.cup; if(!t) return; CUPH=t; Promise.all([loadPxDates(),loadPx(t)]).then(()=>{ if(CUPH!==t||!tag.isConnected) return;
  let p=document.getElementById('cupPop'); if(!p){ p=document.createElement('div'); p.id='cupPop'; document.body.appendChild(p); }
  p.innerHTML=`<b class="cpt" dir="ltr">${esc(t)}</b>`+cupSvg(t,tag.dataset.k); p.classList.add('on');
  const r=tag.getBoundingClientRect(), w=Math.min(340,innerWidth-16), pw=p.offsetWidth||w, ph=p.offsetHeight;
  let x=Math.max(8,Math.min(innerWidth-pw-8,r.left+r.width/2-pw/2)), y=r.bottom+8; if(y+ph>innerHeight-8) y=Math.max(8,r.top-ph-8);
  p.style.left=x+'px'; p.style.top=y+'px'; }); }
document.addEventListener('pointerover',e=>{ if(e.pointerType==='touch') return; const g=e.target.closest&&e.target.closest('.ptag'); if(!g){ if(CUPH&&!(e.target.closest&&e.target.closest('#cupPop'))){ clearTimeout(CUPT); CUPT=setTimeout(cupHide,120); } return; } clearTimeout(CUPT); CUPT=setTimeout(()=>cupShow(g),150); });
document.addEventListener('click',e=>{ const g=e.target.closest&&e.target.closest('.ptag'); if(g){ e.preventDefault(); e.stopPropagation(); cupShow(g); return; } if(!(e.target.closest&&e.target.closest('#cupPop'))) cupHide(); },true);
document.addEventListener('scroll',()=>{ if(CUPH) cupHide(); },true);
function renderPx(t){ const b=$('spPx'); if(!b) return; if(!PXC[t]&&!b.firstChild) b.innerHTML='<div class="sk" style="height:230px;margin:0 0 16px" role="status" aria-label="טוען גרף"></div>'; Promise.all([loadPxDates(),loadPx(t)]).then(()=>{ const b2=$('spPx'); if(b2&&$('spBody').dataset.t===t){ b2.innerHTML=pxChart(t)+cupSvg(t); try{ renderMoves(t); }catch(e){} } }); }
/* "why did it move": days of 5%+ since the news archive starts, each with our per-stock item from that day (or "no confirmed reason") */
let MVALL=false;
function renderMoves(t){
  const box=$('spMv'); if(!box) return; const {a0,D}=pxSeries(t,'YTD'); const det=SDET[t]||{}, mv=det.mv||[], d0=FALLBACK.news0||'';
  if(!a0||!D||a0.length<3){ box.innerHTML=''; return; }
  const ev=[]; for(let i=1;i<a0.length;i++){ const p=a0[i-1], c=a0[i]; if(p==null||c==null) continue; const ch=(c/p-1)*100, d=String(D[i]);
    if(Math.abs(ch)>=5 && (/^\d{4}-/.test(d)?d>=d0:true)) ev.push({d:/^\d{4}-/.test(d)?d:(LIVE&&LIVE.date)||d, ch}); }
  if(!ev.length){ box.innerHTML=''; return; }
  ev.reverse();
  const why=e=>mv.find(n=>n[0]===e.d);   /* the item's own (New York) date = the trading day of the move */
  const list=MVALL?ev:ev.slice(0,5);
  box.innerHTML=`<h3 class="sph3">למה המניה זזה</h3><p class="legend keep">ימים עם מהלך של 5% ומעלה מאז ${dm(d0)}, עם הסיבה מהחדשות שפרסמנו</p><div class="mvtl">${list.map(e=>{ const n=why(e), c=e.ch>=0?'pos':'neg';
    return `<div class="mve ${n?c:'non'}"><span class="mvd">${dm(e.d)}<b class="num ${e.ch>=0?'up':'down'}">${pct(e.ch,1)}</b></span>${n?`<b>${esc(n[2])}</b>${n[3]?`<p>${esc(n[3])}</p>`:''}<small>${n[5]?`<a href="${esc(n[5])}" target="_blank" rel="noopener"><bdi>${esc(n[4]||'למקור')}</bdi> ↗</a>`:esc(n[4])}</small>`:'<b class="mu">אין סיבה מאומתת בחדשות שלנו</b>'}</div>`; }).join('')}</div>${ev.length>5?`<button class="spmore" id="mvMore">${MVALL?'פחות ▴':`עוד ${ev.length-5} ▾`}</button>`:''}`;
  const m=$('mvMore'); if(m) m.onclick=()=>{ MVALL=!MVALL; renderMoves(t); };
}
/* crosshair: dashed vertical + horizontal lines on the day under the finger, price label on the left, date under the line */
function pxMove(ev){
  const pe=ev.target.closest&&ev.target.closest('.pxe'); if(pe){ pxRep(pe); return; }
  const w=ev.target.closest&&ev.target.closest('.pxw'); if(!w) return;
  const c=w.parentElement, {a0,D}=pxSeries(c.dataset.px); if(!a0||!D) return; PXPT=pxIsIdx(c.dataset.px);
  const r=w.getBoundingClientRect(), n=Math.max(1,a0.length-1); let i=Math.round((ev.clientX-r.left)/r.width*n); i=Math.min(n,Math.max(0,i));
  while(i>0&&a0[i]==null) i--; if(a0[i]==null) return;
  const vs=a0.filter(v=>v!=null), mn=Math.min(...vs), mx=Math.max(...vs), P=6/150*r.height, x=i/n*r.width, y=P+(1-(mx>mn?(a0[i]-mn)/(mx-mn):.5))*(r.height-2*P), base=vs[0], ch=(a0[i]/base-1)*100;
  w.classList.add('on');
  w.querySelector('.pxv').style.left=x+'px'; w.querySelector('.pxz').style.top=y+'px';
  const dot=w.querySelector('.pxdot'); dot.style.left=x+'px'; dot.style.top=y+'px';
  const l=w.querySelector('.pxl'); l.textContent=pxF(a0[i]); l.style.top=y+'px';
  const tt=w.querySelector('.pxt'); tt.textContent=pxD(D[i]); tt.style.left=Math.min(r.width-22,Math.max(22,x))+'px';
  c.querySelector('#pxInfo').innerHTML=`<b>${pxD(D[i])}</b> · <span class="num">${pxF(a0[i])}</span> · <span class="num ${ch>=0?'up':'down'}">${pct(ch,1)}</span>`;
}
function pxOut(ev){ const w=ev.target.closest&&ev.target.closest('.pxw'); if(!w) return; w.classList.remove('on'); const c=w.parentElement, t=c.dataset.px, b=$('spPx'); if(b&&PXC[t]) b.innerHTML=pxChart(t); }
document.addEventListener('pointermove',pxMove); document.addEventListener('pointerdown',pxMove);
document.addEventListener('pointerleave',ev=>{ if(ev.target&&ev.target.classList&&ev.target.classList.contains('pxw')) pxOut(ev); },true);

/* ---------- our own price chart (candles or line; daily / weekly / monthly; SMA / EMA; volume + volume average; trend lines, horizontal lines and price alerts).
   It is the chart of the stock page, the floating card and the ETF card (the crypto pages keep the TradingView chart: a 24/7 market).
   Data: <SYMBOL>.json on the `ohlc` branch (scripts/ohlc.py, nightly, 5 years of daily bars).
   One instance per container (.ocbox); the state of an instance lives on its container element, so several charts can be open at once.
   Kept in this browser (localStorage): ocMA = moving averages, ocPref = chart type / volume / bar size / zoom, ocDr = drawings and alerts per symbol. ---------- */
const OC={}, OCF={};
const OC_TF={D:['יומי',1,15],W:['שבועי',5,10],M:['חודשי',21,6]};   /* bar size: label, trading days per bar, fewest bars on screen */
const OC_URL=t=>'https://raw.githubusercontent.com/sagirozio/wallstreet-he/ohlc/'+encodeURIComponent(t)+'.json?v='+Math.floor(Date.now()/36e5);
function ocEnsure(t){ if(OC[t]) return Promise.resolve(OC[t]); return OCF[t]||(OCF[t]=fetch(OC_URL(t),{cache:'default'}).then(r=>r.ok?r.json():null).then(j=>{ if(j&&j.d&&j.d.length>1) OC[t]=j; delete OCF[t]; return OC[t]||null; }).catch(()=>{ delete OCF[t]; return null; })); }
/* moving averages: as many as wanted, each with its own period, kind (SMA / EMA), bar size, colour, opacity and line width */
const OCMA_DEF=[{n:50,c:'#58a6ff',o:100,w:1.5,on:1,u:'D',k:'s'},{n:200,c:'#f5b942',o:100,w:1.5,on:1,u:'D',k:'s'}], OCMA_PAL=['#58a6ff','#f5b942','#c084fc','#34d399','#f472b6','#fb923c','#22d3ee','#a3e635','#f87171','#e5e7eb'];
let OCMA=(()=>{ try{ const a=JSON.parse(localStorage.getItem('ocMA')||'null'); if(Array.isArray(a)) return a.filter(m=>m&&m.n>=2).slice(0,12).map(m=>({n:Math.round(+m.n),c:/^#[0-9a-f]{6}$/i.test(m.c)?m.c:'#58a6ff',o:Math.max(10,Math.min(100,+m.o||100)),w:Math.max(.5,Math.min(5,+m.w||1.5)),on:m.on?1:0,u:['D','W','M'].includes(m.u)?m.u:'D',k:m.k==='e'?'e':'s'})); }catch(e){} return OCMA_DEF.map(m=>({...m})); })();
const ocMaSave=()=>{ try{ localStorage.setItem('ocMA',JSON.stringify(OCMA)); }catch(e){} try{ ocSyPrefCh(); }catch(e){} };
/* chart type, volume bars, volume average, bar size and zoom: one choice for every chart */
/* look: bg = background ('' = the site's); wm = watermark on, wmw = its weight 1-3, wmo = its strength in %; gh / gv = horizontal / vertical grid lines on, ghn / gvn = how dense 1-3 */
const OC_LOOK={bg:'',wm:1,wmw:2,wmo:6,gh:1,ghn:2,gv:0,gvn:2,cu:'#2ea463',cd:'#ef4444',lc:'',lw:1.7,bu:'',bd:''};
/* lg = logarithmic price scale; mg = strong magnet (a drawing point always takes the bar's nearest open / high / low / close); vx = highlight unusual volume (2x the 50-bar average or more); cmp = the symbol compared on the chart ('' = none) */
const OC_CMC='#c084fc', OCBAD={}, OCEQ={};
let OCPREF=(()=>{ const d={v:1,ty:'c',tf:'D',n:0,lg:0,mg:0,vx:1,cmp:'',vma:{on:0,n:50,c:'#f5b942'},...OC_LOOK};   /* the look of the chart, see OC_LOOK */ try{ const p=Object.assign(d,JSON.parse(localStorage.getItem('ocPref')||'{}')); p.vma=Object.assign({on:0,n:50,c:'#f5b942'},p.vma||{}); if(!OC_TF[p.tf]) p.tf='D'; return p; }catch(e){ return d; } })();
let ocPrefT=0; const ocPrefFlush=()=>{ clearTimeout(ocPrefT); ocPrefT=0; try{ localStorage.setItem('ocPref',JSON.stringify(OCPREF)); }catch(e){} try{ ocSyPrefCh(); }catch(e){} }, ocPrefSave=()=>{ clearTimeout(ocPrefT); ocPrefT=setTimeout(ocPrefFlush,250); };
window.addEventListener('pagehide',()=>{ if(ocPrefT) ocPrefFlush(); });
/* drawings per symbol: {id, k:'t' trend line | 'h' horizontal line, a:{d,x,p}, b:{d,x,p}, c, ext, al:{on,dir,ct,hit}}.
   A point = the date of its bar (d), bars past the last bar in trading days (x), and the price (p): it stays on its candle in every zoom and bar size */
let OCDR=(()=>{ try{ const o=JSON.parse(localStorage.getItem('ocDr')||'{}'); return o&&typeof o==='object'&&!Array.isArray(o)?o:{}; }catch(e){ return {}; } })();
/* ----- the chart follows the account: drawings, alerts, averages and chart settings are kept in the signed-in visitor's own Clerk field (unsafeMetadata.chart) and merged on every device.
   Per symbol the side that changed last wins (OCDT = when its drawings last changed here; an empty list is kept as "deleted"). Settings: the side saved last wins. Zoom, bar size and panel position stay per device.
   Clerk allows 8KB for the whole field: the symbols changed most recently go first, the rest stay in this browser only ----- */
let OCDT=(()=>{ try{ const o=JSON.parse(localStorage.getItem('ocDrT')||'{}'); return o&&typeof o==='object'?o:{}; }catch(e){ return {}; } })();
const OCDJ={}; Object.keys(OCDR).forEach(t=>{ if(OCDR[t]&&OCDR[t].length){ OCDJ[t]=JSON.stringify(OCDR[t]); if(!OCDT[t]) OCDT[t]=1; } });
const ocDrSave=()=>{ try{ Object.keys(OCDR).forEach(t=>{ if(!OCDR[t]||!OCDR[t].length) delete OCDR[t]; }); localStorage.setItem('ocDr',JSON.stringify(OCDR));
    let ch=0; new Set([...Object.keys(OCDR),...Object.keys(OCDJ)]).forEach(t=>{ const j=OCDR[t]?JSON.stringify(OCDR[t]):''; if(j!==(OCDJ[t]||'')){ if(j) OCDJ[t]=j; else delete OCDJ[t]; OCDT[t]=Date.now(); ch=1; } });
    if(ch){ localStorage.setItem('ocDrT',JSON.stringify(OCDT)); ocSyncPush(); } }catch(e){} };
const ocSyPrefs=()=>{ const p={...OCPREF}; delete p.n; delete p.tf; delete p.sp; return p; };   /* what travels with the account */
let OCSJ='', ocSyT=0, OCSY_BIG=0; try{ OCSJ=JSON.stringify([ocSyPrefs(),OCMA]); }catch(e){}
function ocSyPrefCh(){ try{ const j=JSON.stringify([ocSyPrefs(),OCMA]); if(j===OCSJ) return; OCSJ=j; localStorage.setItem('ocPT',String(Date.now())); ocSyncPush(); }catch(e){} }   /* a setting changed here (not the zoom): stamp it and send it */
/* one drawing, compact: [id, date, bars past the last bar, price (, the same three for a trend line's second point) (, {the rest: colour when not the default, width, style, opacity, ext, alert})]; a date is yymmdd as a number */
const ocDn=d=>+String(d).slice(2).replace(/-/g,''), ocDs=n=>{ const x=String(n).padStart(6,'0'); return '20'+x.slice(0,2)+'-'+x.slice(2,4)+'-'+x.slice(4,6); };
const ocDrEnc=d=>{ const {id,k,a,b,...r}=d, o=[id,ocDn(a.d),a.x||0,a.p]; if(b) o.push(ocDn(b.d),b.x||0,b.p); if(r.c===OC_DRC[0]) delete r.c; if(!r.ext) delete r.ext; if(k==='x'||k==='p'||k==='r'||k==='v'||k==='q') r.k=k; if(Object.keys(r).length) o.push(r); return o; },
  ocDrDec=o=>{ const r=typeof o[o.length-1]==='object'&&o[o.length-1]?o[o.length-1]:null, c=r?o.slice(0,-1):o, tr=c.length>=7, d={id:String(c[0]),k:tr?'t':'h',a:{d:ocDs(c[1]),x:+c[2]||0,p:+c[3]}}; if(tr){ d.b={d:ocDs(c[4]),x:+c[5]||0,p:+c[6]}; d.ext=0; } d.c=OC_DRC[0]; return Object.assign(d,r||{}); };
function ocSyPack(u){ const now=Date.now(), base={...(u.unsafeMetadata||{})}; delete base.chart; const C={v:1,pt:+localStorage.getItem('ocPT')||0,p:ocSyPrefs(),ma:OCMA,d:{}}; let size=JSON.stringify({...base,chart:C}).length, skip=0;
  Object.keys(OCDT).sort((x,y)=>OCDT[y]-OCDT[x]).forEach(t=>{ const L=OCDR[t]||[]; if(!L.length&&now-OCDT[t]>30*864e5){ delete OCDT[t]; return; }   /* a deletion older than a month is forgotten */
    const e=[OCDT[t],...L.map(ocDrEnc)], n=JSON.stringify(e).length+t.length+4; if(size+n>7300){ if(L.length) skip++; return; } C.d[t]=e; size+=n; });
  return {C,skip}; }
function ocSyncPush(){ clearTimeout(ocSyT); ocSyT=setTimeout(()=>{ const u=window.CLK&&CLK.user; if(!u) return; try{ const {C,skip}=ocSyPack(u);
      accMeta(()=>({chart:C})).then(()=>{ if(skip&&!OCSY_BIG){ OCSY_BIG=1; ocToast(`יש יותר ציורים ממה שהחשבון יכול לשמור: הציורים של ${skip} הסימולים הישנים ביותר נשמרים רק בדפדפן הזה.`); } },()=>{}); }catch(e){} },2500); }
function ocSyncIn(){ const u=window.CLK&&CLK.user; if(!u) return; let ch=0, need=0; try{ const R=(u.unsafeMetadata||{}).chart;
    if(!R||R.v!==1||typeof R.d!=='object'){ if(Object.keys(OCDR).length||+localStorage.getItem('ocPT')) ocSyncPush(); return; }
    const lpt=+localStorage.getItem('ocPT')||0, rpt=+R.pt||0;
    if(rpt>lpt&&R.p&&typeof R.p==='object'){ const keep={n:OCPREF.n,tf:OCPREF.tf,sp:OCPREF.sp}; Object.assign(OCPREF,R.p,keep); OCPREF.vma=Object.assign({on:0,n:50,c:'#f5b942'},OCPREF.vma||{});
      if(Array.isArray(R.ma)) OCMA=R.ma.filter(m=>m&&m.n>=2).slice(0,12).map(m=>({n:Math.round(+m.n),c:/^#[0-9a-f]{6}$/i.test(m.c)?m.c:'#58a6ff',o:Math.max(10,Math.min(100,+m.o||100)),w:Math.max(.5,Math.min(5,+m.w||1.5)),on:m.on?1:0,u:['D','W','M'].includes(m.u)?m.u:'D',k:m.k==='e'?'e':'s'}));
      localStorage.setItem('ocPref',JSON.stringify(OCPREF)); localStorage.setItem('ocMA',JSON.stringify(OCMA)); localStorage.setItem('ocPT',String(rpt)); OCSJ=JSON.stringify([ocSyPrefs(),OCMA]); ch=2; }
    else if(lpt>rpt) need=1;
    new Set([...Object.keys(R.d),...Object.keys(OCDT)]).forEach(t=>{ const e=Array.isArray(R.d[t])?R.d[t]:null, rt=e?+e[0]||0:0, lt=OCDT[t]||0;
      if(e&&(rt>lt||(rt===lt&&rt<=1))){ let Lr=[]; try{ Lr=e.slice(1).map(ocDrDec).filter(d=>d.a&&d.a.p>0).slice(0,60); }catch(_){ return; }
        if(rt===lt){ const ids=new Set((OCDR[t]||[]).map(d=>d.id)); const add=Lr.filter(d=>!ids.has(d.id)); if(!add.length) return; OCDR[t]=[...(OCDR[t]||[]),...add].slice(0,60); OCDT[t]=Date.now(); need=1; }   /* both sides drew before the sync existed: keep the lines of both */
        else { if(Lr.length) OCDR[t]=Lr; else delete OCDR[t]; OCDT[t]=rt; }
        if(OCDR[t]) OCDJ[t]=JSON.stringify(OCDR[t]); else delete OCDJ[t]; ch=ch||1; }
      else if(lt>rt) need=1; });
    if(ch){ localStorage.setItem('ocDr',JSON.stringify(OCDR)); localStorage.setItem('ocDrT',JSON.stringify(OCDT)); try{ ocAlRefresh(); }catch(_){} document.querySelectorAll('.ocbox').forEach(b=>{ if(!b._g) return; if(ch===2){ b._mv=null; try{ ocMaChips(b); }catch(_){} } try{ ocDraw(b); }catch(_){} }); }
    if(need) ocSyncPush(); }catch(e){ console.log('chart sync',e); } }
let ocSyAt=0; document.addEventListener('visibilitychange',()=>{ if(document.hidden) return; const u=window.CLK&&CLK.user; if(!u||!u.reload||Date.now()-ocSyAt<60000) return; ocSyAt=Date.now(); u.reload().then(()=>clkSyncIn(),()=>{}); });   /* back to the tab: pick up what another device saved */
const OC_DRC=['#22d3ee','#facc15','#e5e7eb','#f472b6','#a3e635','#f87171','#60a5fa','#fb923c'], OC_PRE='#fb923c', OC_POST='#3b82f6';
const ocMix=(h,t,k)=>'#'+[1,3,5].map(i=>{ const a=parseInt(h.slice(i,i+2),16), b=parseInt(t.slice(i,i+2),16); return Math.round(a+(b-a)*k).toString(16).padStart(2,'0'); }).join('');
const OC_PG=['#ffffff','#d1d4dc','#b2b5be','#9598a1','#787b86','#5d606b','#434651','#2a2e39','#131722','#000000'], OC_PB=['#f23645','#ff9800','#ffeb3b','#4caf50','#089981','#00bcd4','#2962ff','#673ab7','#9c27b0','#e91e63'];
const OC_PAL=[OC_PG,OC_PB,...[['#ffffff',.8],['#ffffff',.6],['#ffffff',.4],['#ffffff',.2],['#000000',.25],['#000000',.5]].map(([t,k])=>OC_PB.map(c=>ocMix(c,t,k)))];   /* rows of the colour popover */
const ocRecent=c=>{ c=String(c).toLowerCase(); OCPREF.rc=[c,...(OCPREF.rc||[]).filter(x=>x!==c)].slice(0,9); ocPrefSave(); };
const OC_BELL='M9 2.5a4.5 4.5 0 0 0-4.5 4.5v3L3 12.5h12L13.5 10V7A4.5 4.5 0 0 0 9 2.5zM7.3 14a1.7 1.7 0 0 0 3.4 0z';
const ocIc=(d,s)=>`<svg viewBox="0 0 18 18" width="${s||18}" height="${s||18}" aria-hidden="true">${d}</svg>`, ocSt='fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
const OC_CALC=ocIc(`<rect x="4" y="2.5" width="10" height="13" rx="1.5" ${ocSt}/><path d="M6.5 5.5h5M6.6 9h.01M9 9h.01M11.4 9h.01M6.6 12h.01M9 12h.01M11.4 12h.01" ${ocSt}/>`);
const OC_I={ calc:OC_CALC, fill:ocIc(`<path d="M4 9.5L9 4.5l5 5-5 5z" ${ocSt}/><path d="M15 12.5c.8 1 1.2 1.7 1.2 2.2a1.2 1.2 0 0 1-2.4 0c0-.5.4-1.2 1.2-2.2z" fill="currentColor"/>`), box:ocIc(`<rect x="3" y="4.5" width="12" height="9" rx="1" ${ocSt}/>`), crv:ocIc(`<path d="M3 14.5C5 5 13 5 15 14.5" ${ocSt}/><circle cx="3" cy="14.5" r="1.3" fill="currentColor"/><circle cx="15" cy="14.5" r="1.3" fill="currentColor"/>`), rng:ocIc(`<path d="M9 15.5V3M5.6 6.4L9 3l3.4 3.4M6 15.5h6" ${ocSt}/>`), br:ocIc(`<path d="M14.5 3.5l-7 7M6.5 10.5c-1.6 0-2.6 1-2.6 2.4 0 1-.5 1.6-1.4 1.9 2.6.7 5.4-.3 5.4-2.9" ${ocSt}/>`), lst:ocIc(`<path d="M3 5h8M3 9h8M3 13h8M14 5h1M14 9h1M14 13h1" ${ocSt}/>`), txt:ocIc(`<path d="M4 5V4h10v1M9 4v10M7 14h4" ${ocSt}/>`), mag:ocIc(`<path d="M4 3v6a5 5 0 0 0 10 0V3M4 6h3M11 6h3M7 3v6a2 2 0 0 0 4 0V3" ${ocSt}/>`), cmp:ocIc(`<path d="M2 12l4-4 3 2 6-6" ${ocSt}/><path d="M2 15l5-2 4 1 5-3" ${ocSt} stroke-dasharray="2 2.4"/>`,16), cur:ocIc(`<path d="M4 2.5l9.5 5.6-4.3 1.1-2 4.3z" ${ocSt}/>`), tl:ocIc(`<path d="M5 12.5L13 5.5" ${ocSt}/><circle cx="3.6" cy="13.8" r="1.9" ${ocSt}/><circle cx="14.4" cy="4.2" r="1.9" ${ocSt}/>`),
  hl:ocIc(`<path d="M1.5 9h5M11.5 9h5" ${ocSt}/><circle cx="9" cy="9" r="2.1" ${ocSt}/>`), al:ocIc(`<path d="${OC_BELL}" ${ocSt}/><path d="M14 1.5v4M12 3.5h4" ${ocSt}/>`), bell:ocIc(`<path d="${OC_BELL}" ${ocSt}/>`,16),
  eye:ocIc(`<path d="M1.5 9s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z" ${ocSt}/><circle cx="9" cy="9" r="2.1" ${ocSt}/>`), del:ocIc(`<path d="M3.5 5h11M7 5V3.2h4V5M5.2 5l.6 9.8h6.4l.6-9.8M7.6 7.5v5M10.4 7.5v5" ${ocSt}/>`,16),
  ang:ocIc(`<path d="M2.5 14.5h13M2.5 14.5L12 4" ${ocSt}/><path d="M8.6 14.5a6 6 0 0 0-1.9-4.4" ${ocSt}/>`,16),
  pen:ocIc(`<path d="M3.2 14.8l.9-3.6 8.3-8.3 2.7 2.7-8.3 8.3z" ${ocSt}/>`,16),
  cam:ocIc(`<path d="M2.2 6.2h3l1.2-1.9h5.2l1.2 1.9h3v8.3H2.2z" ${ocSt}/><circle cx="9" cy="10.2" r="2.5" ${ocSt}/>`,16), cfg:ocIc(`<path d="M2 5.2h7.5M13.5 5.2H16M2 12.8h2.5M8.5 12.8H16" ${ocSt}/><circle cx="11.5" cy="5.2" r="1.9" ${ocSt}/><circle cx="6.5" cy="12.8" r="1.9" ${ocSt}/>`,16),
  cnd:ocIc(`<path d="M5 2v3M5 13v3M13 3v2M13 11v4" stroke="currentColor" stroke-width="1.4"/><rect x="3" y="5" width="4" height="8" rx="1" fill="currentColor"/><rect x="11" y="5" width="4" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/>`),
  lin:ocIc(`<path d="M2 13l4-5 4 3 6-7" ${ocSt}/>`), rul:ocIc(`<path d="M2.2 12.3L12.3 2.2l3.5 3.5L5.7 15.8z" ${ocSt}/><path d="M5.2 9.3l1.6 1.6M7.7 6.8l1.6 1.6M10.2 4.3l1.6 1.6" ${ocSt}/>`), und:ocIc(`<path d="M6.5 3.5L3 7l3.5 3.5M3 7h7.2a4 4 0 0 1 0 8H7.5" ${ocSt}/>`,16), now:ocIc(`<path d="M3 9h10M9 5l4 4-4 4M15 3v12" ${ocSt}/>`,16), big:ocIc(`<path d="M3 7V3h4M15 7V3h-4M3 11v4h4M15 11v4h-4" ${ocSt}/>`,16), bar:ocIc(`<path d="M5 3v12M3 6h2M5 12h2M13 4v10M11 11h2M13 6h2" ${ocSt}/>`) };
let OCSEQ=0, OCD=null, OCPEND=null, OCSELB=null, OCHB=null, OCFS=0;
const OC_TCH=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);   /* a touch screen */
/* the enlarge button. Mouse: a taller chart in the page. Phone / narrow screen: the chart covers the whole screen (a fixed layer over the site; the page behind does not scroll),
   it follows the phone's rotation, and one finger moves it freely. Where the browser allows it (not on an iPhone) the browser's own bars are hidden too */
function ocBig(box,on){ box._big=!!on; const full=box._big;   /* the enlarge button always opens the chart full screen (stock card, stock page, research, phone) */
  if(full!==!!box._full){ box._full=full; if(full) box._y=null;   /* full screen opens with the automatic price scale */
    box.classList.toggle('full',full); const any=!!document.querySelector('.ocbox.full'), de=document.documentElement; de.classList.toggle('ocfull',any);
    for(let e=box.parentElement;e&&e!==document.body;e=e.parentElement) e.classList.toggle('ocup',full);   /* an ancestor that stacks on its own (the sticky pane of the lists page) would keep the chart under the side menu and the top bar */
    try{ if(full&&de.requestFullscreen&&!document.fullscreenElement){ OCFS=1; de.requestFullscreen({navigationUI:'hide'}).catch(()=>{ OCFS=0; }); } else if(!any&&OCFS&&document.fullscreenElement){ OCFS=0; document.exitFullscreen().catch(()=>{}); } }catch(e){} }
  try{ ocLsRender(box); }catch(e){}
  if(box._g) ocDraw(box); if(!full&&!on) try{ box.scrollIntoView({block:'nearest'}); }catch(_){}
  if(!full&&box._home&&box._home!==box._t){ const t=box._t, h=box._home, o0=box._opt0||{}; box._home=null;   /* the symbol was swapped inside the full screen: open the new symbol where the chart lives */
    setTimeout(()=>{ try{ if(box.closest('#qv')&&(stockIndex()[t]||etfRow(t))) qvOpen(t,null,!stockIndex()[t]); else if(box.id==='ownCd'||box.closest('#qv')) location.hash='#stock/'+encodeURIComponent(t); else ocMount(box,h,o0); }catch(e){} },0); } }
const ocFullOff=()=>document.querySelectorAll('.ocbox.full').forEach(b=>ocBig(b,false));
/* a full-screen chart that was replaced while it was open (the next stock in the quick view, a new render) left the page in its full-screen state: the quick view
   then filled the whole window on every later opening. With no full-screen chart on the page the state is cleared */
function ocFullSync(){ const de=document.documentElement; if(!de.classList.contains('ocfull')||document.querySelector('.ocbox.full')) return; de.classList.remove('ocfull'); try{ if(OCFS&&document.fullscreenElement){ OCFS=0; document.exitFullscreen().catch(()=>{}); } }catch(e){} }
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&OCFS){ OCFS=0; ocFullOff(); } });   /* the phone's back button left the browser's full screen */
window.addEventListener('hashchange',ocFullOff);
window.addEventListener('orientationchange',()=>{ setTimeout(()=>ocEach(ocDraw),120); setTimeout(()=>ocEach(ocDraw),450); });   /* some phones report the new size late */
const ocBox=el=>el&&el.closest?el.closest('.ocbox'):null;
const ocEach=fn=>document.querySelectorAll('.ocbox').forEach(b=>{ if(b._t&&b._g){ try{ fn(b); }catch(e){} } });
/* the candles are drawn on the screen's pixel grid from where the chart sat when it was drawn. When that changes by a part of a pixel (content above it loaded,
   the window moved to another screen, the browser zoom changed, an opening animation ended) the chart is drawn again; a plain scroll moves it by whole pixels and costs nothing */
function ocGridChk(){ try{ ocFullSync(); }catch(e){} if(OCD||document.hidden) return; ocEach(b=>{ const svg=b.querySelector('.ocS'), g=b._g; if(!svg||!g.dpr) return; const r=svg.getBoundingClientRect(); if(!r.width) return;
  const d=Math.max(1,Math.min(4,window.devicePixelRatio||1)), fr=v=>v-Math.floor(v+1e-6), off=(a,c)=>{ const x=Math.abs(a-c); return Math.min(x,1/d-x); }, ex=Math.abs(r.width-(svg.clientWidth||0))<1;
  if(d!==g.dpr||ex!==g.ex||(ex&&(off(fr(r.left*d)/d,g.ox)>.02||off(fr(r.top*d)/d,g.oy)>.02))) ocReq(b); }); }
{ let t=0; document.addEventListener('scroll',()=>{ if(t) return; t=requestAnimationFrame(()=>{ t=0; ocGridChk(); }); },{capture:true,passive:true}); setInterval(ocGridChk,1500); }
function ocLiveTick(){ try{ ocAlertsCheck(); }catch(e){} if(OCD) return; ocEach(ocDraw); }   /* after every live.json refresh */
/* averages. A moving average is computed on its own bar size and mapped onto the bars on screen: each bar takes the value of the last MA bar up to its date */
function ocMaOf(A,n,kind){ const M=A._ma||(A._ma={}), key=(kind||'s')+n; if(M[key]) return M[key]; const r=new Array(A.length).fill(null); let s=0;
  if(kind==='e'){ const a=2/(n+1); let e=0; for(let i=0;i<A.length;i++){ if(i<n){ s+=A[i].c; if(i===n-1){ e=s/n; r[i]=e; } } else { e=A[i].c*a+e*(1-a); r[i]=e; } } }
  else for(let i=0;i<A.length;i++){ s+=A[i].c; if(i>=n) s-=A[i-n].c; if(i>=n-1) r[i]=s/n; }
  return M[key]=r; }
function ocMaVals(t,m,B){ const C=B._mv||(B._mv={}), k=(m.u||'D')+(m.k||'s')+m.n; if(C[k]) return C[k]; const U=ocAgg(ocData(t),m.u||'D'), v=ocMaOf(U,m.n,m.k); if(U===B) return C[k]=v;
  const r=new Array(B.length).fill(null); let j=-1; for(let i=0;i<B.length;i++){ while(j+1<U.length&&U[j+1].d<=B[i].d) j++; if(j>=0) r[i]=v[j]; } return C[k]=r; }
function ocVma(A,n){ const M=A._vm||(A._vm={}); if(M[n]) return M[n]; const r=new Array(A.length).fill(null), q=[]; let s=0;   /* a bar without volume (today's live candle) keeps the last value */
  for(let i=0;i<A.length;i++){ const v=A[i].v; if(!v){ r[i]=i?r[i-1]:null; continue; } q.push(v); s+=v; if(q.length>n) s-=q.shift(); if(q.length>=n) r[i]=s/n; } return M[n]=r; }
const ocMaL=m=>(m.k==='e'?'E':'')+m.n+(m.u&&m.u!=='D'?m.u:'');
function ocMaChips(box){ const el=box.querySelector('.ocMaC'); if(!el) return; el.innerHTML=`<button class="mac set" data-ocmset title="ממוצעים נעים: הוספה ועריכה (תקופה, SMA או EMA, צבע, עובי) וממוצע נע לנפח"><span class="mab">MA</span></button>`+OCMA.map((m,i)=>`<button class="mac${m.on?'':' off'}" data-ocmt="${i}" title="לחיצה: הצגה או הסתרה של ממוצע ${ocMaL(m)}"><i style="background:${m.c};opacity:${m.o/100}"></i><bdi>${ocMaL(m)}</bdi></button>`).join(''); }
function ocMaPanel(box){ const el=box.querySelector('.ocMaP'); if(!el) return; const sel=(k,v,a)=>`<select data-ocm="${k}" aria-label="${k}">${a.map(([x,l])=>`<option value="${x}"${String(v)===String(x)?' selected':''}>${l}</option>`).join('')}</select>`, vm=OCPREF.vma;
  el.innerHTML=`<div class="mah"><b>ממוצעים נעים</b><span class="mhs">על מחירי הסגירה · נשמר בדפדפן הזה</span><button data-ocmset class="mx" aria-label="סגירה">×</button></div><div class="mhd"><span></span><span>צבע</span><span>תקופה</span><span>סוג</span><span>נר</span><span>שקיפות</span><span>עובי</span><span></span></div>`+
    (OCMA.length?OCMA.map((m,i)=>`<div class="mar" data-i="${i}"><input type="checkbox" data-ocm="on"${m.on?' checked':''} aria-label="הצגה"><input type="color" data-ocm="c" value="${m.c}" aria-label="צבע"><input type="number" data-ocm="n" min="2" max="700" step="1" value="${m.n}" inputmode="numeric" aria-label="תקופה">${sel('k',m.k||'s',[['s','SMA'],['e','EMA']])}${sel('u',m.u||'D',[['D','יומי'],['W','שבועי'],['M','חודשי']])}<span class="mapc"><input type="number" data-ocm="o" min="5" max="100" step="5" value="${m.o}" inputmode="numeric" aria-label="שקיפות באחוזים"><i>%</i></span><input type="number" data-ocm="w" min="0.5" max="8" step="0.5" value="${m.w}" inputmode="decimal" aria-label="עובי הקו"><button data-ocmdel title="מחיקה" aria-label="מחיקת ממוצע ${ocMaL(m)}">×</button></div>`).join(''):'<div class="mar mnone">אין ממוצעים.</div>')+
    `<div class="maf">${OCMA.length<12?'<button data-ocmadd>+ הוסף ממוצע</button>':'<span>עד 12 ממוצעים</span>'}</div>`+
    `<div class="mvr"><label><input type="checkbox" data-ocvm="on"${vm.on?' checked':''}> ממוצע נע לנפח</label><input type="number" data-ocvm="n" min="2" max="300" step="1" value="${vm.n}" inputmode="numeric" aria-label="תקופת ממוצע הנפח"><input type="color" data-ocvm="c" value="${vm.c}" aria-label="צבע ממוצע הנפח"></div>`; }
/* the figures line above the chart: market cap, ADR, RS, distance from the 52-week high (stocks only) */
function ocFx(t){ let s; try{ s=stockIndex()[t]; }catch(e){} if(!s||!s.r) return ''; const r=s.r, P=[]; if(s.cap) P.push(['Mkt cap','$'+s.cap]); if(r.adr!=null) P.push(['ADR',r.adr.toFixed(1)+'%']); if(r.rs!=null) P.push(['RS',r.rs]);
  if(r.hi!=null) P.push(['Off high<small class="ocfw">52W</small>',r.hi.toFixed(0)+'%']); return P.map(([k,v])=>`<span>${k} <b>${esc(String(v))}</b></span>`).join(''); }
/* ---------- full-screen chart: a list of stocks beside it (desktop). A click, or the up / down arrows, swaps the chart to that stock.
   The lists: the one the chart was opened from, the visitor's watchlists, the screener's results, the leadership list, saved symbol lists ---------- */
let OCLS=(()=>{ try{ const o=JSON.parse(localStorage.getItem('ocLs')||'null'); if(o&&typeof o==='object') return {on:o.on?1:0,src:String(o.src||'')}; }catch(e){} return {on:1,src:''}; })();
const ocLsStore=()=>{ try{ localStorage.setItem('ocLs',JSON.stringify(OCLS)); }catch(e){} };
function ocLsSrc(box){ const S=[];
  try{ if(box.closest('#qv')&&QV.L&&QV.L.length>1) S.push(['q','הרשימה הנוכחית',QV.L]); }catch(e){}
  try{ WL.forEach(l=>{ if(l.L&&l.L.length) S.push(['w:'+l.id,'מעקב: '+l.n,l.L]); }); }catch(e){}
  try{ if(HUB.last&&HUB.last.length>1) S.push(['s','תוצאות הסורק',HUB.last.slice(0,300)]); }catch(e){}
  try{ const T=($('mlBody')||{})._t||[]; if(T.length>1) S.push(['m','מנהיגות שוק',T]); }catch(e){}
  try{ CLIP.forEach((c,i)=>{ if(c&&c.L&&c.L.length>1) S.push(['c:'+i,String(c.n||'רשימה'),c.L]); }); }catch(e){}
  return S; }
function ocLsRender(box){ const el=box.querySelector('.ocls'); if(!el) return; const S=ocLsSrc(box), wide=innerWidth>=900, on=!!(OCLS.on&&box._full&&S.length&&wide);
  el.hidden=!on; box.classList.toggle('lson',on); const bt=box.querySelector('[data-oclst]'); if(bt){ bt.classList.toggle('on',on); bt.disabled=!S.length; } if(!on){ el.innerHTML=''; box._lsL=null; return; }
  const cur=S.find(x=>x[0]===box._ls)||S.find(x=>x[0]===OCLS.src)||S[0]; box._ls=cur[0]; box._lsL=cur[2]; let ix={}; try{ ix=stockIndex()||{}; }catch(e){}
  el.innerHTML=`<div class="lsw"><div class="lsh"><select data-oclss aria-label="בחירת רשימה" dir="rtl">${S.map(x=>`<option value="${esc(x[0])}"${x===cur?' selected':''}>${esc(x[1])} (${x[2].length})</option>`).join('')}</select></div><div class="lsb" role="listbox" aria-label="מניות ברשימה">${cur[2].map(t=>{ let d=null; try{ const L=liveQ(t); d=L?L[1]:((ix[t]||{}).r||{}).d; }catch(e){}
    return `<button type="button" role="option" data-ocls="${esc(t)}" class="${t===box._t?'on':''}" aria-selected="${t===box._t}" title="${esc((ix[t]||{}).co||'')}"><b>${esc(t)}</b><span class="${d==null?'':d>=0?'up':'down'}">${d==null?'':(d>0?'+':'')+d.toFixed(2)+'%'}</span></button>`; }).join('')}</div><small class="lsk" dir="rtl">חיצים ↑ ↓ מחליפים מניה</small></div>`;
  ocLsNear(box); ocLsDim(box);
  const b=el.querySelector('.lsb'), c=b.querySelector('.on'); if(box._lsY!=null) b.scrollTop=box._lsY; if(c){ const y=c.offsetTop; if(y<b.scrollTop||y+c.offsetHeight>b.scrollTop+b.clientHeight) b.scrollTop=Math.max(0,y-b.clientHeight/2); } }
function ocLsMark(box,sy){ const lb=box.querySelector('.ocls .lsb'); if(!lb) return; let c=null; lb.querySelectorAll('button').forEach(b=>{ const on=b.dataset.ocls===sy; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); if(on) c=b; });
  if(c){ const y=c.offsetTop, hh=c.offsetHeight; if(y<lb.scrollTop) lb.scrollTop=Math.max(0,y-hh*2); else if(y+hh>lb.scrollTop+lb.clientHeight) lb.scrollTop=y+hh*3-lb.clientHeight; } }
function ocLsNear(box){ const L=box._lsL; if(!L) return; const i=L.indexOf(box._t); if(i<0) return; [i+1,i+2,i+3,i-1,i-2].forEach(k=>{ const t=L[k]; if(t&&!OCNO.has(t)) try{ ocEnsure(t).then(j=>{ if(!j){ OCNO.add(t); ocLsDim(box); } }); }catch(e){} }); }
const ocLsDim=box=>box.querySelectorAll('.ocls .lsb button').forEach(b=>{ const no=OCNO.has(b.dataset.ocls); b.classList.toggle('no',no); if(no) b.title='אין נתוני גרף למניה הזו'; });
/* the next index in a list in one direction, past the symbols that have no chart; -1 at the end */
function ocLsStep(L,i,dir){ for(let k=i+dir;k>=0&&k<L.length;k+=dir) if(!OCNO.has(L[k])) return k; return -1; }   /* the next and previous stocks load ahead, so an arrow press draws at once */
function ocLsGo(box,sym,dir){ const lb=box.querySelector('.lsb'); box._lsY=lb?lb.scrollTop:null; ocSwap(box,sym,dir); }
document.addEventListener('click',e=>{ const r=e.target.closest&&e.target.closest('[data-ocls]'); if(r){ const box=r.closest('.ocbox'); if(box){ OCNO.delete(r.dataset.ocls); ocLsGo(box,r.dataset.ocls); } return; }   /* a click tries again, also on a dimmed row */
  const bt=e.target.closest&&e.target.closest('[data-oclst]'); if(bt){ const box=bt.closest('.ocbox'); if(!box) return; OCLS.on=OCLS.on?0:1; ocLsStore(); ocLsRender(box); if(box._g) ocDraw(box); } });
document.addEventListener('change',e=>{ if(e.target&&e.target.matches&&e.target.matches('[data-ocbf]')){ OCPREF.bf=e.target.checked?1:0; ocPrefSave(); e.target.blur(); ocEach(ocDraw); return; }   /* the brush's "fades after 3 seconds" box */
  const sl=e.target&&e.target.matches&&e.target.matches('[data-oclss]')?e.target:null; if(!sl) return; const box=sl.closest('.ocbox'); if(!box) return; box._ls=sl.value; OCLS.src=sl.value; ocLsStore(); box._lsY=0; sl.blur(); ocLsRender(box); });
document.addEventListener('keydown',e=>{ if((e.key!=='ArrowDown'&&e.key!=='ArrowUp')||e.altKey||e.ctrlKey||e.metaKey) return; const tg=e.target; if(tg&&/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)) return;
  const fb=document.querySelector('.ocbox.full.lson'); if(!fb||!fb._lsL) return; const L=fb._lsL, dir=e.key==='ArrowDown'?1:-1, i=L.indexOf(fb._want||fb._t), j=i<0?ocLsStep(L,-1,1):ocLsStep(L,i,dir); e.preventDefault(); if(j>=0&&L[j]!==(fb._want||fb._t)) ocLsGo(fb,L[j],dir); });
/* ocMount(container, symbol, {clock:false, label}) */
function ocMount(box,t,opt){ if(!box) return; opt=opt||{}; setTimeout(()=>{ try{ ocFullSync(); }catch(e){} },0); ocKinStop(box); box._ms=null; if(!opt.keep){ box._home=null; if(box._full) ocBig(box,false); box._big=false; }   /* keep: the symbol was typed inside the full-screen chart, which stays open */ box.classList.add('ocbox'); box._want=null; box._tmp=null; box._br=null; box._t=t; box._opt=opt; box._id=box._id||('oc'+(++OCSEQ)); box._g=null; box._off=0; box._y=null; box._tf=OC_TF[OCPREF.tf]?OCPREF.tf:'D'; box._tool=''; box._sel=null; box._pend=null; box._hv=null; box._ss='';
  box.innerHTML='<div class="ocd"><div class="sk ocsk" role="status" aria-label="טוען גרף"></div></div>';
  ocEnsure(t).then(j=>{ if(box._t!==t||!document.body.contains(box)) return;
    if(!j){ box.innerHTML='<div class="ocd"><div class="ocld">אין כרגע נתוני גרף לסימול הזה.</div></div>'; return; }
    const tb=(a,ic,ti)=>`<button ${a} title="${ti}" aria-label="${ti}">${ic}</button>`;
    box.innerHTML=`<div class="ocd" dir="rtl"><div class="oh tvb" dir="ltr"><b>${esc(opt.label||t)}</b><i class="sp"></i><span class="seg" role="group" aria-label="גודל הנר">${Object.keys(OC_TF).map(k=>`<button data-octf="${k}" title="כל נר: ${k==='D'?'יום מסחר':k==='W'?'שבוע':'חודש'}">1${k}</button>`).join('')}</span><i class="sp"></i><span class="seg" role="group" aria-label="סוג הגרף">${tb('data-octy="c"',OC_I.cnd,'נרות')}${tb('data-octy="b"',OC_I.bar,'ברים (OHLC)')}${tb('data-octy="l"',OC_I.lin,'קו')}</span><i class="sp"></i><span class="macs ocMaC"></span><i class="sp"></i><label class="vol" title="עמודות נפח המסחר"><input type="checkbox" data-oc="v"${OCPREF.v?' checked':''}> Vol</label><span class="rg"><button data-oclst title="רשימת מניות בצד הגרף: לחיצה או חיצים למעלה ולמטה מחליפים מניה" aria-label="רשימת מניות בצד הגרף">${OC_I.lst}</button><button data-occmp title="השוואה: קו של סימול אחר על הגרף (SPY, QQQ או כל סימול)" aria-label="השוואה לסימול אחר">${OC_I.cmp}</button><button data-ocshot title="צילום הגרף: העתקה, שיתוף או שמירה" aria-label="צילום הגרף">${OC_I.cam}</button><button data-ocstp title="מראה הגרף: רקע, סימן מים, קווי רשת" aria-label="מראה הגרף">${OC_I.cfg}</button><button data-ocalp title="התראות מחיר" aria-label="התראות מחיר">${OC_I.bell}<sup class="alc"></sup></button><button data-ocps title="מחשבון פוזיציה: כמה מניות לקנות לפי הסיכון והסטופ" aria-label="מחשבון פוזיציה">${OC_I.calc}</button><button data-ocnow title="חזרה לנר האחרון" aria-label="חזרה לנר האחרון" style="display:none">${OC_I.now}</button><button data-ocau title="סקלת מחיר אוטומטית" aria-label="סקלת מחיר אוטומטית">A</button><button data-ocdraw class="ocq" title="כלי ציור" aria-label="כלי ציור" aria-expanded="false">${OC_I.tl}</button><button data-ocmore class="ocq" title="עוד כלים: ממוצעים, נפח, צילום, מראה, התראות" aria-label="עוד כלים" aria-expanded="false">⋯</button><button data-ocbig title="מסך מלא או חזרה (Esc)" aria-label="הגדלת הגרף או חזרה">${OC_I.big}<span class="xx">✕</span></button></span></div>`+
      `<div class="map ocMaP" hidden></div><div class="map ocAlP" hidden></div><div class="map ocStP" hidden></div><div class="map ocCmP" hidden></div><div class="map ocPsP" hidden></div><div class="oi ocI"></div><div class="ocfx" dir="ltr">${ocFx(t)}</div>`+
      `<div class="ocw" dir="ltr"><div class="oct" role="toolbar" aria-label="כלי ציור">${tb('data-octool=""',OC_I.cur,'סמן (Esc)')}${tb('data-octool="t"',OC_I.tl,'קו מגמה: לחיצה על נקודה ראשונה ואז על נקודה שנייה (Alt+T)')}${tb('data-octool="h"',OC_I.hl,'קו אופקי: לחיצה על מחיר (Alt+H)')}${tb('data-octool="x"',OC_I.txt,'הערת טקסט עם קו: לחיצה על הנקודה שמצביעים עליה, ואז על המקום של הטקסט. שתי לחיצות באותו מקום = טקסט בלי קו (Alt+X)')}${tb('data-octool="r"',OC_I.rng,'טווח מחיר: לחיצה על מחיר ההתחלה, ואז על מחיר היעד. חץ אנכי עם השינוי באחוזים (Alt+R)')}${tb('data-octool="q"',OC_I.box,'מלבן: לחיצה על פינה אחת ואז על הפינה הנגדית. מסמן אזור מחיר וזמן (Alt+G)')}${tb('data-octool="v"',OC_I.crv,'קשת: לחיצה על נקודת ההתחלה ואז על נקודת הסוף. גרירת הנקודה האמצעית מכופפת את הקשת (Alt+C)')}${tb('data-octool="b"',OC_I.br,'מברשת: ציור חופשי בגרירה (Alt+B)')}${tb('data-octool="a"',OC_I.al,'התראת מחיר: לחיצה על המחיר הרצוי (Alt+A)')}${tb('data-octool="m"',OC_I.rul,'מדידה בין שתי נקודות: שינוי במחיר, באחוזים, מספר נרות וימים (Alt+M, או Shift וגרירה)')}${tb('data-ocmg aria-pressed="false"',OC_I.mag,'מגנט: נקודות הקו נצמדות לגבוה, לנמוך, לפתיחה או לסגירה של הנר')}<i class="sp"></i>${tb('data-ochide',OC_I.eye,'הצגה או הסתרה של הקווים')}${tb('data-ocdelall',OC_I.del,'מחיקת כל הקווים וההתראות של הסימול')}${tb('data-ocundo',OC_I.und,'ביטול הפעולה האחרונה בקווים (Ctrl+Z)')}</div><div class="ocp">${opt.clock===false?'':'<span class="occl ocCl" role="status" dir="rtl"></span>'}<svg class="ocS" role="img" aria-label="גרף מחיר של ${esc(t)}"></svg><div class="ocsel" dir="rtl" hidden></div><label class="ocbfx" dir="rtl" hidden><input type="checkbox" data-ocbf> סמן לייזר · נעלם אחרי 3 שניות</label></div><aside class="ocls" dir="ltr" hidden></aside></div>`+
      `<div class="ocrb" role="group" aria-label="טווח הזמן על המסך">${[['63','3M','3 חודשים'],['126','6M','חצי שנה'],['252','1Y','שנה'],['1260','5Y','5 שנים'],['all','All','כל הנתונים']].map(([v,l,ti])=>`<button data-ocrg="${v}" title="${ti} על המסך">${l}</button>`).join('')}<i class="sp"></i><button data-oclg aria-pressed="false" title="סקאלה לוגריתמית: מרחק שווה על הציר = שינוי שווה באחוזים">log</button></div>`+
      `<div class="on2">הנתונים עד סגירת ${pxD((ocData(t).slice(-1)[0]||{}).d||j.d[j.d.length-1])}. ${(IDX_PG[t]||{}).pc&&!stockIndex()[t]?'חישוב של האתר, אחוזים.':IDX_PG[t]&&!stockIndex()[t]?(/=F$/.test(IDX_PG[t].lv)?'החוזה העתידי הקרוב (רציף).':'ערכי המדד.'):'מחיר מותאם לפיצולים, בלי דיבידנדים.'} מידע בלבד, לא ייעוץ השקעות.<details><summary>איך משתמשים בגרף</summary><span class="ocds">גלגלת: זום · גרירה: הזזה חופשית · גרירה או גלגלת על ציר המחיר ועל ציר הזמן: סקלה נפרדת · A או לחיצה כפולה על ציר המחיר: סקלה אוטומטית. קו מגמה: בוחרים את הכלי, לוחצים על נקודה ראשונה ואז על שנייה. לחיצה על קו בוחרת אותו: גרירה מזיזה, העיגולים משנים קצה, Delete מוחק, Ctrl+Z מבטל פעולה, Esc מבטל כלי. סרגל המדידה (או Shift וגרירה) מראה שינוי במחיר, באחוזים, נרות וימים בין שתי נקודות. חיצים במקלדת: ימינה ושמאלה מזיזים. + ו-− זום. במסך מלא: מקלידים סימול ו-Enter כדי לעבור למניה אחרת. מתחת לגרף: טווחים מהירים (3M עד All) וסקאלה לוגריתמית (log). כפתור ההשוואה מוסיף קו של SPY או של סימול אחר. המגנט שבכלי הציור מצמיד נקודות לנר. הצבע, העובי והשקיפות האחרונים של כל כלי נשמרים לקו הבא. הפעמון על קו או הכלי "התראת מחיר" יוצרים התראה. ההתראות נבדקות כשהאתר פתוח.</span><span class="ocmb">גרירה לצדדים: הזזה · צביטה: זום · לחיצה ארוכה ואז גרירה: צלב שקורא את נתוני הנרות · ⤢ מסך מלא: שם אצבע אחת מזיזה לכל כיוון, ואפשר לסובב את הטלפון. קו מגמה: בוחרים את הכלי וגוררים מנקודה לנקודה. נגיעה בקו בוחרת אותו, ואז אפשר לגרור, לשנות צבע, להוסיף התראה או למחוק. סרגל המדידה: גוררים מנקודה לנקודה. החץ המעוגל מבטל את הפעולה האחרונה. במסך מלא, מתחת לגרף: טווחים מהירים וסקאלה לוגריתמית (log). ההתראות נבדקות כשהאתר פתוח.</span></details></div></div>`;
    box._n=OCPREF.n||(box.clientWidth<520?63:126); ocMaChips(box); ocClock(); try{ ocLsRender(box); }catch(e){} ocDraw(box); }); }
/* live quote of a stock or an ETF [price, change %, high, low, open] */
function ocQuote(t){ try{ if(!LIVE||!liveOn()) return null; return (LIVE.q&&LIVE.q[t])||(LIVE.etf&&LIVE.etf[t])||null; }catch(e){ return null; } }
/* extended hours: pre-market 04:00-09:30 New York (live.json pre, date extD) and after-hours until 20:00 (live.json post); [price, % from the regular close]. Outside these hours: nothing */
function ocExt(t){ try{ if(!LIVE) return null; const m=nyMin(), td=nyToday(), dow=nyNow().getDay(); if(dow<1||dow>5||NYSE_OFF.includes(td)) return null; const end=NYSE_HALF.includes(td)?780:960;
    if(m>=end&&m<1200&&LIVE.date===td&&LIVE.post&&LIVE.post[t]) return {k:'post',v:LIVE.post[t]};
    const P=preQ(t); if(P) return {k:'pre',v:P.v}; }catch(e){} return null; }
function ocPriceNow(t){ const x=ocExt(t); if(x&&x.v[0]) return x.v[0]; const q=ocQuote(t); return q&&q[0]?q[0]:null; }   /* the most current price we have */
function ocData(t){ const j=OC[t]; if(!j) return []; let q=null; try{ q=LIVE&&((LIVE.q&&LIVE.q[t])||(LIVE.etf&&LIVE.etf[t]))||null; }catch(e){}   /* the quote of live.json's session (LIVE.date), also after the close and on the weekend: it fills that day's candle when the nightly file does not have it yet */
  const key=(q?LIVE.asOf:'')+'|'+j.d.length; if(j._A&&j._k===key) return j._A;
  const A=j.d.map((d,i)=>({d,o:j.o[i],h:j.h[i],l:j.l[i],c:j.c[i],v:j.v[i]}));
  /* the candle of the live session (until the nightly file covers that day). Needs the day's range */
  const last=A[A.length-1];
  if(q&&q[0]&&q.length>=4&&LIVE.date>=last.d){ const nw=LIVE.date>last.d, o=q[4]||(nw?last.c:last.o), lvv=LIVE.vol&&LIVE.vol[t]&&LIVE.vol[t][0], c={d:LIVE.date,o,h:Math.max(q[2]||q[0],q[0],o),l:Math.min(q[3]||q[0],q[0],o),c:q[0],v:lvv||(nw?0:last.v),lv:1};   /* the live volume so far (live.json vol) */
    if(nw) A.push(c); else A[A.length-1]=c; }
  j._A=A; j._k=key; return A; }
/* weekly / monthly bars from the daily ones */
function ocBars(box){ return ocAgg(ocData(box._t),box._tf||'D'); }
function ocAgg(A,tf){ if(tf==='D') return A; const C=A._agg||(A._agg={}); if(C[tf]) return C[tf]; const R=[]; let key=null, cur=null;
  for(const x of A){ let k; if(tf==='M') k=x.d.slice(0,7); else { const d=new Date(x.d+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7); k=d.toISOString().slice(0,10); }
    if(k!==key){ cur={d:x.d,o:x.o,h:x.h,l:x.l,c:x.c,v:x.v||0}; R.push(cur); key=k; } else { cur.d=x.d; cur.h=Math.max(cur.h,x.h); cur.l=Math.min(cur.l,x.l); cur.c=x.c; cur.v+=x.v||0; } }
  return C[tf]=R; }

/* ----- drawings: points, lines, alerts ----- */
function ocIdxOf(A,d){ let lo=0,hi=A.length-1; if(d>A[hi].d) return hi; while(lo<hi){ const m=(lo+hi)>>1; if(A[m].d<d) lo=m+1; else hi=m; } return lo; }   /* the bar that holds the date */
const ocPtIdx=(A,tfd,pt)=>ocIdxOf(A,pt.d)+(pt.x||0)/tfd;
function ocIdxPt(A,tfd,i,p){ i=Math.max(0,Math.round(i)); const L=A.length; p=+(+p).toFixed(p>=1?2:4); return i<=L-1?{d:A[i].d,x:0,p}:{d:A[L-1].d,x:(i-(L-1))*tfd,p}; }
function ocLineAt(A,tfd,d,i){ const ia=ocPtIdx(A,tfd,d.a), ib=ocPtIdx(A,tfd,d.b); if(ib===ia) return d.b.p; if(OCPREF.lg&&d.a.p>0&&d.b.p>0) return d.a.p*Math.pow(d.b.p/d.a.p,(i-ia)/(ib-ia));   /* log scale: the line is straight on the screen, so its level follows the ratio */ return d.a.p+(d.b.p-d.a.p)*(i-ia)/(ib-ia); }
/* the level of a line right now: a horizontal line = its price; a trend line = its value on today's daily bar (needs the symbol's bars) */
function ocLevelNow(t,d){ if(d.k==='h') return d.a.p; const D=ocData(t); if(!D.length) return null; return ocLineAt(D,1,d,D.length-1); }
function ocArm(t,d){ const lv=ocLevelNow(t,d), D=ocData(t); let ref=ocPriceNow(t); if(ref==null&&D.length) ref=D[D.length-1].c; if(lv==null||ref==null) return false;
  d.al={on:1,dir:lv>=ref?'up':'down',ct:nyToday()}; if(d.k==='t') d.ext=1; return true; }
function ocAskNote(){ try{ if('Notification' in window&&Notification.permission==='default') Notification.requestPermission().then(()=>ocAlRefresh()).catch(()=>{}); }catch(e){} }
const ocId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function ocAddLine(box,a,b){ box._pend=null; if(a.i===b.i&&a.p===b.p) return; const A=box._A, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const d=ocSty({id:ocId(),k:'t',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),c:OC_DRC[0],ext:0},'t'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); }
/* the second point of a two-point tool: a trend line is stored, a measurement only stays on the screen until the next click */
/* brush (k:'p'): a freehand stroke. a = its first point; pts = [daily bars from a, price as a ratio of a's price], so moving a moves the stroke and it keeps
   its place on weekly and monthly bars. With "fading brush" on, a stroke is not stored: it stays for OC_BRT ms and fades out */
const OC_BRT=3000; let OCBR=null;
const ocBrPt=(box,xx,yy)=>{ const g=box._g; return [(xx-g.pl)/g.cw-.5+g.s0, ocVy(g,Math.max(g.pt,Math.min(g.pt+g.ph,yy)))]; };
function ocBrStart(box,svg,e,q){ const [i,p]=ocBrPt(box,q.xx,q.yy); box._sel=null; box._br={i0:Math.max(0,Math.round(i)),p0:p,P:[[i,p,Date.now()]],x:q.xx,y:q.yy}; OCBR=box; try{ svg.setPointerCapture(e.pointerId); }catch(_){} if(OCPREF.bf) ocLzTick(box); }
document.addEventListener('pointermove',e=>{ if(!OCBR) return; const box=OCBR, svg=box.querySelector('.ocS'), g=box._g, b=box._br; if(!svg||!g||!b){ OCBR=null; return; }
  const r=svg.getBoundingClientRect(), xx=(e.clientX-r.left)/r.width*g.W, yy=(e.clientY-r.top)/r.height*g.H; if(Math.hypot(xx-b.x,yy-b.y)<2.5) return; b.x=xx; b.y=yy; if(b.P.length<(OCPREF.bf?4000:500)) b.P.push([...ocBrPt(box,xx,yy),Date.now()]); ocReq(box); });
function ocBrEnd(box){ const b=box._br; box._br=null; if(!b||b.P.length<2||!box._A){ ocDraw(box); return; }
  if(OCPREF.bf){ (box._tmp||(box._tmp=[])).push({P:b.P}); ocLzTick(box); ocDraw(box); return; }   /* laser: the trail is not stored, each part of it lives OC_BRT ms */
  const A=box._A, tfd=OC_TF[box._tf||'D'][1]; let P=b.P; if(P.length>40){ const st=(P.length-1)/39; P=Array.from({length:40},(_,k)=>P[Math.round(k*st)]); }   /* at most 40 points: the account keeps only a few KB of drawings */
  const a=ocIdxPt(A,tfd,b.i0,b.p0), d=ocSty({id:ocId(),k:'p',a,pts:P.map(([i,p])=>[+((i-b.i0)*tfd).toFixed(1),+(p/a.p).toFixed(4)]),c:OC_DRC[0],w:2},'p');
  { const L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length<60){ ocSnap(box._t); L.push(d); box._hide=0; ocDrSave(); } }
  ocDraw(box); }
/* the laser trail is alive: redraw about 30 times a second while any part of it is still on the screen (every point carries the time it was drawn) */
function ocLzTick(box){ clearTimeout(box._tmT); if(!document.body.contains(box)) return; const now=Date.now(); if(box._tmp) box._tmp=box._tmp.filter(x=>x.P.length&&now-x.P[x.P.length-1][2]<OC_BRT);
  const live=!!(box._br&&OCPREF.bf); if(live){ const P=box._br.P; while(P.length>2&&now-P[0][2]>=OC_BRT) P.shift(); } ocReq(box); if(live||(box._tmp&&box._tmp.length)) box._tmT=setTimeout(()=>ocLzTick(box),33); }
/* a text note (k:'x'): a = the point it refers to, b = where the text sits; a thin line joins them. The same point twice = text without a line.
   The text is typed in a small field on the chart; an empty text removes the note */
function ocAddText(box,a,b){ box._pend=null; const A=box._A, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const d=ocSty({id:ocId(),k:'x',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),c:OC_DRC[0],w:1,tx:''},'x'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDraw(box); ocTxtEdit(box,d,1); }
function ocTxtEdit(box,d,isNew){ const svg=box.querySelector('.ocS'), g=box._g; if(!svg||!g||!d) return; const old=box.querySelector('.octx'); if(old) old.remove();
  const A=box._A, tfd=OC_TF[box._tf||'D'][1], r=svg.getBoundingClientRect(), Q=d.k==='q', ix=Q?Math.min(ocPtIdx(A,tfd,d.a),ocPtIdx(A,tfd,d.b)):ocPtIdx(A,tfd,d.b), ip=Q?Math.max(d.a.p,d.b.p):d.b.p,   /* a rectangle's text sits in its top-left corner */
    x=(g.pl+g.cw*(ix-g.s0+.5))/g.W*r.width+r.left, y=ocYv(g,ip)/g.H*r.height+r.top+(Q?14:0);
  const i=document.createElement('input'); i.className='octx'; i.type='text'; i.maxLength=80; i.dir='auto'; i.value=d.tx||''; i.placeholder='טקסט, ואז Enter'; i.setAttribute('aria-label','טקסט ההערה');
  const w=Math.min(240,innerWidth-16); i.style.width=w+'px'; i.style.left=Math.max(8,Math.min(innerWidth-w-8,x-8))+'px'; i.style.top=Math.max(8,Math.min(innerHeight-40,y-15))+'px'; box.appendChild(i);
  let fin=0; const done=keep=>{ if(fin) return; fin=1; const v=keep?i.value.trim().slice(0,80):(d.tx||''); i.remove();
    if(!v&&d.k==='q') delete d.tx; else if(!v){ const L=OCDR[box._t]||[], n=L.findIndex(q=>q.id===d.id); if(n>=0) L.splice(n,1); if(box._sel===d.id) box._sel=null; if(isNew) OCUN.pop(); }   /* a new note left empty was never there: its undo step goes too */
    else d.tx=v; ocDrSave(); ocEach(ocDraw); };
  i.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter'){ e.preventDefault(); done(1); } else if(e.key==='Escape'){ e.preventDefault(); done(0); } });
  i.addEventListener('blur',()=>done(1)); i.addEventListener('pointerdown',e=>e.stopPropagation());
  setTimeout(()=>{ try{ i.focus(); i.select(); }catch(e){} },0); }
/* price range (k:'r'): a vertical arrow from one price to another on the day of the first point, with the change in % at its head */
function ocAddRange(box,a,b){ box._pend=null; if(a.p===b.p) return; const A=box._A, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const d=ocSty({id:ocId(),k:'r',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,a.i,b.p),c:OC_DRC[0],w:1},'r'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocDraw(box); }
/* curve (k:'v'): a smooth arc from a to b through m (m = the point in the middle of the arc; the Bezier control point is worked out from it on the screen) */
function ocAddCurve(box,a,b){ box._pend=null; if(a.i===b.i&&a.p===b.p) return; const A=box._A, g=box._g, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const ya=ocYv(g,a.p), yb=ocYv(g,b.p), my=ocCrvY(a.i*g.cw,ya,b.i*g.cw,yb);
  const d=ocSty({id:ocId(),k:'v',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),m:ocIdxPt(A,tfd,Math.round((a.i+b.i)/2),ocVy(g,Math.min(g.pt+g.ph,my))),c:OC_DRC[0],w:2},'v'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocDraw(box); }
const ocCrvY=(xa,ya,xb,yb)=>Math.max(ya,yb)+Math.max(10,Math.hypot(xb-xa,yb-ya)*.16);   /* the default bend: the middle of the arc a little under the lower end (a rounded bottom), as the preview shows it */
const ocCrv=(xa,ya,xm,ym,xb,yb)=>({cx:2*xm-(xa+xb)/2,cy:2*ym-(ya+yb)/2});
/* rectangle (k:'q'): a box between two corners, a thin border and a faint fill in the same colour */
function ocAddRect(box,a,b){ box._pend=null; if(a.i===b.i||a.p===b.p) return; const A=box._A, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const d=ocSty({id:ocId(),k:'q',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),c:OC_DRC[0],w:1},'q'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocDraw(box); }
function ocPendDone(box,a,b){ if(box._tool==='q'){ ocAddRect(box,a,b); return; } if(box._tool==='v'){ ocAddCurve(box,a,b); return; } if(box._tool==='r'){ ocAddRange(box,a,b); return; } if(box._tool==='x'){ ocAddText(box,a,b); return; } if(box._tool!=='m'){ ocAddLine(box,a,b); return; } const A=box._A, tfd=OC_TF[box._tf||'D'][1]; box._pend=null; box._tool=''; box._ms=(a.i===b.i&&a.p===b.p)?null:{a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p)}; }
function ocAddH(box,p,alert){ const D=ocData(box._t), L=OCDR[box._t]||(OCDR[box._t]=[]); if(!D.length||!(p>0)||L.length>=60) return null;
  const d={id:ocId(),k:'h',a:{d:D[D.length-1].d,x:0,p:+(+p).toFixed(p>=1?2:4)},c:alert?OC_DRC[1]:OC_DRC[0]}; if(alert) d.s='d'; ocSty(d,alert?'a':'h'); if(alert){ ocArm(box._t,d); ocAskNote(); }
  ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocAlRefresh(); return d; }
function ocDelDr(box,id){ const L=OCDR[box._t]||[], i=L.findIndex(x=>x.id===id); if(i>=0){ ocSnap(box._t); L.splice(i,1); } if(box._sel===id) box._sel=null; ocDrSave(); ocAlRefresh(); ocEach(ocDraw); }
/* alerts: checked on every live.json refresh, for every symbol, while the site is open in this browser.
   Up = the price reaches the level from below, down = from above. An alert set before today's session also counts today's high / low (a crossing while the site was closed) */
function ocAlertsCheck(){ let ch=0;
  for(const t in OCDR){ for(const d of OCDR[t]||[]){ if(!d.al||!d.al.on) continue;
    if(d.k==='t'&&!OC[t]){ ocEnsure(t); continue; }
    const lv=ocLevelNow(t,d), p=ocPriceNow(t); if(lv==null||p==null) continue;
    const q=ocQuote(t), rng=q&&q.length>=4&&q[2]&&q[3]&&d.al.ct<LIVE.date, hit=d.al.dir==='up'?Math.max(p,rng?q[2]:p)>=lv:Math.min(p,rng?q[3]:p)<=lv;
    if(hit){ d.al.on=0; d.al.hit={t:Date.now(),p:+(+p).toFixed(2),lv:+lv.toFixed(2)}; ch=1; try{ ocAlertFire(t,d); }catch(e){} } } }
  if(ch){ ocDrSave(); ocAlRefresh(); } }
function ocAlertFire(t,d){ const up=d.al.dir==='up', h=d.al.hit, tr=d.k==='t', txt=`${t}: המחיר ${up?'עלה מעל':'ירד מתחת ל'}${tr?(up?' קו המגמה':'קו המגמה')+' ('+h.lv+')':(up?' ':'-')+h.lv} · מחיר ${h.p}`;
  ocToast(`<b>התראת מחיר · <bdi>${esc(t)}</bdi></b><br>המחיר ${up?'עלה מעל':'ירד מתחת ל'}${tr?(up?' ':'')+'קו המגמה (<bdi>'+h.lv+'</bdi>)':(up?' ':'-')+'<bdi>'+h.lv+'</bdi>'} · מחיר <bdi>${h.p}</bdi>`,'#stock/'+encodeURIComponent(t));
  try{ if('Notification' in window&&Notification.permission==='granted') new Notification('התראת מחיר · '+t,{body:txt,tag:'oc'+d.id}); }catch(e){}
  try{ const C=window.AudioContext||window.webkitAudioContext, a=new C(), o=a.createOscillator(), g=a.createGain(); o.frequency.value=880; g.gain.value=.06; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime+.25); setTimeout(()=>a.close(),600); }catch(e){} }
function ocToast(html,href){ const c=$('toasts'); if(!c) return; const el=document.createElement('div'); el.className='toast octs'; el.setAttribute('role','alert');
  el.innerHTML=`<span class="tx">${html}</span>${href?`<a href="${href}">לגרף</a>`:''}<button aria-label="סגירה">×</button>`; el.querySelector('button').onclick=e=>{ e.stopPropagation(); el.remove(); }; const a=el.querySelector('a'); if(a) a.onclick=()=>el.remove(); c.appendChild(el); }
function ocAlRefresh(){ document.querySelectorAll('.ocbox').forEach(b=>{ if(!b._g) return; const p=b.querySelector('.ocAlP'); if(p&&!p.hidden) ocAlPanel(b); const n=(OCDR[b._t]||[]).filter(d=>d.al&&d.al.on).length, s=b.querySelector('.alc'); if(s) s.textContent=n||''; }); }
function ocAlPanel(box){ const el=box.querySelector('.ocAlP'); if(!el) return; const t=box._t, L=(OCDR[t]||[]).filter(d=>d.al), f=v=>v>=1000?v.toLocaleString('en-US',{maximumFractionDigits:2}):(+v).toFixed(2), D=ocData(t), ref=ocPriceNow(t)||(D.length?D[D.length-1].c:'');
  const oth=Object.keys(OCDR).filter(k=>k!==t).map(k=>[k,(OCDR[k]||[]).filter(d=>d.al&&d.al.on).length]).filter(x=>x[1]);
  const tm=ms=>{ const d=new Date(ms); return d.getDate()+'.'+(d.getMonth()+1)+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
  let note=''; try{ if('Notification' in window){ note=Notification.permission==='granted'?' הודעות הדפדפן פעילות.':Notification.permission==='default'?' <button class="tx" data-ocanote>הפעלת הודעות דפדפן</button>':' הודעות הדפדפן חסומות בהגדרות הדפדפן.'; } }catch(e){}
  el.innerHTML=`<div class="mah"><b>התראות מחיר · <bdi>${esc(t)}</bdi></b><span class="mhs"></span><button data-ocalp class="mx" aria-label="סגירה">×</button></div>`+
    `<div class="ala"><input type="number" class="ocAin" step="0.01" min="0" placeholder="${ref?f(+ref):'מחיר'}" inputmode="decimal" aria-label="מחיר להתראה"><button data-ocaadd>+ התראה במחיר הזה</button></div>`+
    (L.length?L.map(d=>{ const on=d.al.on, lv=ocLevelNow(t,d), up=d.al.dir==='up';
      return `<div class="alr${on?'':' hit'}"><i style="background:${d.c||OC_DRC[1]}"></i><span class="ds">${d.k==='t'?'קו מגמה'+(lv!=null?' · כעת <bdi>'+f(lv)+'</bdi>':''):'מחיר <bdi>'+f(d.a.p)+'</bdi>'}</span><span class="st">${on?'פעילה · חצייה כלפי '+(up?'מעלה':'מטה'):d.al.hit?'הופעלה <bdi>'+tm(d.al.hit.t)+'</bdi> במחיר <bdi>'+f(d.al.hit.p)+'</bdi>':'כבויה'}</span>${on?'':`<button class="tx" data-ocarm="${d.id}">הפעלה מחדש</button>`}<button class="mx" data-ocadel="${d.id}" title="מחיקה" aria-label="מחיקת ההתראה">×</button></div>`; }).join(''):'<div class="alr none">אין התראות לסימול הזה. אפשר להקליד מחיר, או לבחור את כלי הפעמון וללחוץ על הגרף.</div>')+
    (oth.length?`<div class="alo">התראות פעילות בסימולים אחרים: ${oth.map(([k,n])=>`<a href="#stock/${encodeURIComponent(k)}"><bdi>${esc(k)}</bdi> (${n})</a>`).join(' · ')}</div>`:'')+
    `<div class="aln">ההתראות נבדקות כשהאתר פתוח בדפדפן הזה, מול מחיר שמתעדכן כל כמה דקות (גם במסחר המוקדם והמאוחר). כשהמחיר חוצה את הקו מופיעה הודעה באתר.${note}</div>`; }

/* like a trading terminal: the wheel over the chart zooms the time axis (and never scrolls the page), dragging moves the chart; the price axis (right strip) has its own
   wheel / drag scale, the time strip (bottom) its own drag scale. Double-click the price axis = auto price scale again. */
/* one redraw per frame while the pointer moves (a mouse reports several moves per frame) */
function ocReq(box){ if(box._rq) return; box._rq=requestAnimationFrame(()=>{ box._rq=0; ocDraw(box); }); }
/* kinetic pan: a flick keeps the chart moving and slows it down (v = bars per ms, px = screen pixels per bar). Any new touch, click, wheel or key stops it */
function ocKinStop(box){ if(box&&box._kin){ cancelAnimationFrame(box._kin); box._kin=0; } }
function ocKin(box,v,px){ ocKinStop(box); let last=performance.now(); const step=now=>{ const dt=Math.max(1,Math.min(40,now-last)); last=now; const o=ocClamp(box,(box._off||0)+v*dt);
    if(!document.body.contains(box)||o===box._off||Math.abs(v*px)<.03){ box._kin=0; return; } box._off=o; v*=Math.pow(.995,dt); ocDraw(box); box._kin=requestAnimationFrame(step); }; box._kin=requestAnimationFrame(step); }
/* undo for the lines and alerts of a symbol (this visit only): a copy of the list is kept before every add, delete and move */
const OCUN=[];
function ocSnap(t,v){ OCUN.push({t,v:v||JSON.stringify(OCDR[t]||[])}); if(OCUN.length>40) OCUN.shift(); }
function ocUndo(box){ const t=box._t; for(let i=OCUN.length-1;i>=0;i--) if(OCUN[i].t===t){ let L=[]; try{ L=JSON.parse(OCUN.splice(i,1)[0].v)||[]; }catch(_){} if(L.length) OCDR[t]=L; else delete OCDR[t]; box._sel=null; box._pend=null; ocDrSave(); ocAlRefresh(); ocEach(ocDraw); return true; } return false; }
/* the last colour, opacity, width and style chosen for a tool (trend line / horizontal line / alert) are what its next line starts with, on every symbol */
function ocSty(d,k){ const y=(OCPREF.ds||{})[k]; if(y){ if(y.c) d.c=y.c; if(y.w) d.w=y.w; if(y.s) d.s=y.s; if(y.o&&y.o>=40) d.o=y.o; } return d; }   /* a very faint opacity is not carried over: a new line or alert must be visible */
function ocStyKeep(d){ if(!d) return; (OCPREF.ds||(OCPREF.ds={}))[d.k==='x'?'x':d.k==='p'?'p':d.k==='r'?'r':d.k==='v'?'v':d.k==='q'?'q':d.k==='t'?'t':d.al?'a':'h']={c:d.c,w:d.w,s:d.s,o:d.o}; ocPrefSave(); }
/* round price steps for the price axis (1 / 2 / 5 x a power of ten), about n of them */
function ocTicks(lo,hi,n){ const r=hi-lo; if(!(r>0)) return {v:[],dec:2}; const raw=r/n, pw=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/pw, st=(f<1.5?1:f<3.5?2:f<7.5?5:10)*pw, dec=st>=1?0:Math.min(4,Math.ceil(-Math.log10(st)-1e-9)), v=[];
  for(let x=Math.ceil(lo/st-1e-9)*st; x<=hi+st*1e-9; x+=st) v.push(+x.toFixed(6)); return {v,dec}; }
const OC_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/* calendar marks for the time axis: days, weeks, months or years by the zoom, at most cap of them. A mark sits on the first bar of its period, so it moves with the chart and never jumps */
function ocXTicks(A,V,nn,tf,cap){ const bpt=tf==='D'?[['b',1,1],['b',2,2],['w',1,5],['w',2,10],['m',1,21],['m',2,42],['m',3,63],['m',6,126],['m',12,252],['m',24,504],['m',60,1260]]:tf==='W'?[['b',1,1],['b',2,2],['m',1,4.35],['m',2,8.7],['m',3,13],['m',6,26],['m',12,52],['m',24,104],['m',60,260]]:[['m',1,1],['m',2,2],['m',3,3],['m',6,6],['m',12,12],['m',24,24],['m',60,60]];
  const lv=bpt.find(x=>nn/x[2]<=cap)||bpt[bpt.length-1], wk=d=>Math.floor((Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))/864e5+3)/7), T=[]; let lm='';   /* lm = the month of the previous mark: the first mark of a new month (or year) carries its name */
  V.forEach(x=>{ if(x.k<0||x.k>nn-1||x.a<1) return; const d=x.d, pd=A[x.a-1].d, ny=d.slice(0,4)!==pd.slice(0,4), nm=ny||d.slice(5,7)!==pd.slice(5,7), mo=+d.slice(0,4)*12+(+d.slice(5,7)-1);
    const ok=lv[0]==='b'?x.a%lv[1]===0:lv[0]==='w'?(wk(d)!==wk(pd)&&wk(d)%lv[1]===0):(nm&&mo%lv[1]===0); if(!ok) return;
    const cm=d.slice(0,7), yr=lv[0]==='m'?(ny||lv[1]>=12):(ny||(lm&&lm.slice(0,4)!==cm.slice(0,4))), mn=nm||(lm&&lm!==cm); lm=cm; T.push({k:x.k,t:yr?d.slice(0,4):mn?OC_MON[+d.slice(5,7)-1]:String(+d.slice(8,10)),y:yr?1:0}); });
  return T; }
const ocMaxN=(L,box)=>box&&box._tf==='W'?Math.max(L*4,L+200):L;   /* weekly bars only: zoom out past the whole history, the bars shrink and the rest is empty space (as in TradingView) */
const ocClamp=(box,v)=>Math.max(-(box._n-3),Math.min(box._L-3,v));   /* the chart can be dragged past the data (empty space) */
function ocZoomX(box,f,k){ const L=box._L, n=box._n, ci=(L-n-box._off)+f*n, nn=Math.max(box._min||15,Math.min(ocMaxN(L,box),n*k)); if(nn===n) return; const st=ci-f*nn; box._n=nn; box._off=ocClamp(box,L-nn-st); box._uz=1; }
/* price <-> pixel on the chart's price scale: linear, or logarithmic (g.lg) */
const ocYv=(g,v)=>g.lg?g.pt+(Math.log(g.hi)-Math.log(v>0?v:g.lo))/(Math.log(g.hi)-Math.log(g.lo))*g.ph:g.pt+(g.hi-v)/(g.hi-g.lo)*g.ph;
const ocVy=(g,y)=>g.lg?Math.exp(Math.log(g.hi)-(y-g.pt)/g.ph*(Math.log(g.hi)-Math.log(g.lo))):g.hi-(y-g.pt)/g.ph*(g.hi-g.lo);
/* round prices for a logarithmic axis: about n of them, evenly spread on the screen */
function ocTicksLog(lo,hi,n){ const v=[], seen=new Set(), a=Math.log(lo), b=Math.log(hi), NICE=[1,1.2,1.5,2,2.5,3,4,5,6,8,10];
  for(let i=0;i<=n;i++){ const raw=Math.exp(a+(b-a)*(i+.5)/(n+1)), pw=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/pw, nc=NICE.reduce((q,c)=>Math.abs(Math.log(c/f))<Math.abs(Math.log(q/f))?c:q), x=+(nc*pw).toPrecision(3); if(x>lo&&x<hi&&!seen.has(x)){ seen.add(x); v.push(x); } }
  const mn=v.length?Math.min(...v):lo; return {v,dec:v.every(x=>x===Math.round(x))?0:mn>=10?1:2}; }
function ocZoomY(box,pv,k){ const g=box._g; if(g.lg){ const l=Math.log; box._y=[Math.exp(l(pv)-(l(pv)-l(g.lo))*k), Math.exp(l(pv)+(l(g.hi)-l(pv))*k)]; return; } box._y=[pv-(pv-g.lo)*k, pv+(g.hi-pv)*k]; }
function ocZone(svg,e,g){ const r=svg.getBoundingClientRect(), xx=(e.clientX-r.left)/r.width*g.W, yy=(e.clientY-r.top)/r.height*g.H; const tc=e.pointerType==='touch'; return {xx,yy,z:xx>g.W-g.pr-(tc?6:0)?'y':yy>g.H-g.pb-(tc?12:0)?'x':'b'}; }   /* a finger gets wider axis strips */
/* pointer position -> bar index (snapped to a bar, also past the last one) and price (magnet: snaps to the bar's open / high / low / close when close to it) */
function ocPt(box,xx,yy,mag){ const g=box._g, A=box._A, i=Math.max(0,Math.round((xx-g.pl)/g.cw-.5+g.s0)); let p=ocVy(g,Math.max(g.pt,Math.min(g.pt+g.ph,yy)));
  if(mag!==false&&A[i]){ let best=OCPREF.mg?1e9:8; for(const v of [A[i].o,A[i].h,A[i].l,A[i].c]){ const dy=Math.abs(ocYv(g,v)-yy); if(dy<best){ best=dy; p=v; } } }   /* strong magnet: always the nearest of the four; otherwise only when the pointer is within 8px of one */
  return {i,p:+p.toFixed(p>=1?2:4)}; }
function ocHit(box,xx,yy,tol){ if(box._hide) return null; const g=box._g, A=box._A, tfd=OC_TF[box._tf||'D'][1], DR=OCDR[box._t]||[], Xi=i=>g.pl+g.cw*(i-g.s0+.5), Y=v=>ocYv(g,v);
  for(let n=DR.length-1;n>=0;n--){ const d=DR[n];
    if(d.k==='h'){ if(Math.abs(Y(d.a.p)-yy)<=tol) return {d,part:'m'}; continue; }
    if(d.k==='p'){ const ia=ocPtIdx(A,tfd,d.a); let px=null, py=null, hit=0; for(const [di,r] of d.pts||[]){ const x=Xi(ia+di/tfd), y=Y(d.a.p*r);
        if(px!=null){ const dx=x-px, dy=y-py, l2=dx*dx+dy*dy||1, u=Math.max(0,Math.min(1,((xx-px)*dx+(yy-py)*dy)/l2)); if(Math.hypot(xx-(px+u*dx),yy-(py+u*dy))<=tol+1){ hit=1; break; } } px=x; py=y; }
      if(hit) return {d,part:'m'}; continue; }
    if(d.k==='q'){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p);   /* corners a and b; the other two corners also resize (they move one coordinate of each) */
      if(Math.hypot(xx-xa,yy-ya)<=tol+3) return {d,part:'a'}; if(Math.hypot(xx-xb,yy-yb)<=tol+3) return {d,part:'b'};
      if(Math.hypot(xx-xa,yy-yb)<=tol+3) return {d,part:'ab'}; if(Math.hypot(xx-xb,yy-ya)<=tol+3) return {d,part:'ba'};
      const xm=(xa+xb)/2, ym=(ya+yb)/2;   /* the middle of each side moves only that side */
      if(Math.hypot(xx-xa,yy-ym)<=tol+3) return {d,part:'xa'}; if(Math.hypot(xx-xb,yy-ym)<=tol+3) return {d,part:'xb'}; if(Math.hypot(xx-xm,yy-ya)<=tol+3) return {d,part:'pa'}; if(Math.hypot(xx-xm,yy-yb)<=tol+3) return {d,part:'pb'};
      if(xx>=Math.min(xa,xb)-tol&&xx<=Math.max(xa,xb)+tol&&yy>=Math.min(ya,yb)-tol&&yy<=Math.max(ya,yb)+tol) return {d,part:'m'}; continue; }
    if(d.k==='v'&&d.m){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p), xm=Xi(ocPtIdx(A,tfd,d.m)), ym=Y(d.m.p), C=ocCrv(xa,ya,xm,ym,xb,yb);
      if(Math.hypot(xx-xa,yy-ya)<=tol+3) return {d,part:'a'}; if(Math.hypot(xx-xb,yy-yb)<=tol+3) return {d,part:'b'}; if(Math.hypot(xx-xm,yy-ym)<=tol+3) return {d,part:'c'};
      let px=xa, py=ya; for(let j=1;j<=32;j++){ const u=j/32, v=1-u, x=v*v*xa+2*v*u*C.cx+u*u*xb, y=v*v*ya+2*v*u*C.cy+u*u*yb, dx=x-px, dy=y-py, l2=dx*dx+dy*dy||1, w=Math.max(0,Math.min(1,((xx-px)*dx+(yy-py)*dy)/l2));
        if(Math.hypot(xx-(px+w*dx),yy-(py+w*dy))<=tol) return {d,part:'m'}; px=x; py=y; }
      continue; }
    if(d.k==='x'){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p), one=xa===xb&&ya===yb, tw=String(d.tx||'').length*7.2+12, lf=!one&&xb<xa;   /* the text: grabbing it moves the text end (or the whole note when it has no line) */
      if(xx>=(lf?xb-tw:xb-4)&&xx<=(lf?xb+4:xb+tw)&&Math.abs(yy-yb)<=10+tol/2) return {d,part:one?'m':'b'};
      if(one) continue; if(Math.hypot(xx-xa,yy-ya)<=tol+3) return {d,part:'a'};
      const dx=xb-xa, dy=yb-ya, l2=dx*dx+dy*dy||1, u=Math.max(0,Math.min(1,((xx-xa)*dx+(yy-ya)*dy)/l2)); if(Math.hypot(xx-(xa+u*dx),yy-(ya+u*dy))<=tol) return {d,part:'m'}; continue; }
    const x1=Xi(ocPtIdx(A,tfd,d.a)), y1=Y(d.a.p), x2=Xi(ocPtIdx(A,tfd,d.b)), y2=Y(d.b.p);
    if(Math.hypot(xx-x1,yy-y1)<=tol+3) return {d,part:'a'}; if(Math.hypot(xx-x2,yy-y2)<=tol+3) return {d,part:'b'};
    const dx=x2-x1, dy=y2-y1, l2=dx*dx+dy*dy||1; let u=((xx-x1)*dx+(yy-y1)*dy)/l2; u=Math.max(d.ext&&x2<x1?-1e6:0,Math.min(d.ext&&x2>=x1?1e6:1,u));
    if(Math.hypot(xx-(x1+u*dx),yy-(y1+u*dy))<=tol) return {d,part:'m'}; }
  return null; }
document.addEventListener('wheel',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg) return; e.preventDefault();
  const box=ocBox(svg), g=box&&box._g; if(!g||!box._L) return; ocKinStop(box); const q=ocZone(svg,e,g), f=Math.max(0,Math.min(1,(q.xx-g.pl)/(g.W-g.pl-g.pr))), pv=ocVy(g,Math.max(g.pt,Math.min(g.pt+g.ph,q.yy)));
  /* one feel for a mouse wheel and a trackpad: the zoom follows the size of the scroll (a trackpad sends many small steps; a wheel a few big ones),
     a sideways swipe (or Shift + wheel) moves the chart in time, and a trackpad pinch (Ctrl + wheel) zooms a little faster */
  const u=e.deltaMode===1?16:e.deltaMode===2?400:1, dx=(e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX)*u, dy=(e.shiftKey?0:e.deltaY)*u;
  if(Math.abs(dx)>Math.abs(dy)&&q.z!=='y'){ const r=svg.getBoundingClientRect(), pxb=Math.max(.5,r.width/g.W*g.cw); box._off=ocClamp(box,(box._off||0)-dx/pxb); ocReq(box); return; }
  if(!dy) return; const k=Math.exp(Math.max(-.35,Math.min(.35,dy*(e.ctrlKey?.01:.0022))));
  if(q.z==='y'){ ocZoomY(box,pv,k); ocDraw(box); } else { box._zf=(box._zf||1)*k; const nn=box._n*box._zf; if(Math.round(nn)!==box._n){ ocZoomX(box,f,box._zf); box._zf=1; } ocReq(box); } },{passive:false});
/* Space held = move the chart, whatever drawing tool is on (as in TradingView). Not while typing, and only with a chart on the page */
let OCSPC=0;
document.addEventListener('keydown',e=>{ if(e.code!=='Space'||e.ctrlKey||e.metaKey||e.altKey) return; const t=e.target; if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||(t.tagName==='BUTTON'&&!t.closest('.ocbox')))) return;   /* a focused chart button (the tool just picked) does not take the Space */
  const b=OCHB&&document.body.contains(OCHB)?OCHB:document.querySelector('.ocbox.full'); if(!b||!b._g) return; e.preventDefault(); if(!OCSPC){ OCSPC=1; document.documentElement.classList.add('ocspc'); } },true);
const ocSpcOff=()=>{ if(OCSPC){ OCSPC=0; document.documentElement.classList.remove('ocspc'); } };
document.addEventListener('keyup',e=>{ if(e.code==='Space'&&OCSPC){ e.preventDefault(); ocSpcOff(); } },true); window.addEventListener('blur',ocSpcOff);
document.addEventListener('pointerdown',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg||(e.pointerType==='mouse'&&e.button!==0)) return; const box=ocBox(svg), g=box&&box._g; if(!g) return;
  const q=ocZone(svg,e,g), touch=e.pointerType==='touch'; box._pop=''; box._lock=0; ocKinStop(box);
  if(box._ms&&!box._pend){ box._ms=null; ocReq(box); }   /* the next click clears the measurement */
  if(q.z==='b'&&!box._tool&&!touch&&e.shiftKey) box._tool='m';   /* Shift + drag = measure */
  if(q.z==='b'&&box._tool&&!OCSPC){   /* a drawing tool is on: the click places a point instead of moving the chart (holding Space moves the chart with any tool) */
    if(box._tool==='b'){ ocBrStart(box,svg,e,q); ocDraw(box); return; }
    const pt=ocPt(box,q.xx,q.yy,!(box._tool==='x'&&box._pend));
    if(box._tool==='t'||box._tool==='m'||box._tool==='x'||box._tool==='r'||box._tool==='v'||box._tool==='q'){ if(!box._pend){ box._pend={a:pt,cur:pt,x:e.clientX,y:e.clientY,down:1}; OCPEND=box; try{ svg.setPointerCapture(e.pointerId); }catch(_){} } else ocPendDone(box,box._pend.a,pt); }
    else ocAddH(box,pt.p,box._tool==='a');
    ocDraw(box); return; }
  if(q.z==='b'){ const h=ocHit(box,q.xx,q.yy,touch?14:7);   /* a click on a line selects it and starts dragging it (an end, or the whole line) */
    if(h&&h.d.k==='x'){ const now=Date.now(), c=box._xc; box._xc={id:h.d.id,t:now};   /* a second press on the same note within a moment (double click / double tap) opens its text */
      if(c&&c.id===h.d.id&&now-c.t<450){ box._xc=null; box._sel=h.d.id; OCSELB=box; ocDraw(box); ocTxtEdit(box,h.d); return; } }
    if(h){ const A=box._A, tfd=OC_TF[box._tf||'D'][1]; box._sel=h.d.id; OCSELB=box;
      OCD={box,svg,mode:'dr',snap:JSON.stringify(OCDR[box._t]||[]),d:h.d,part:h.part,x:e.clientX,y:e.clientY,p0:ocPt(box,q.xx,q.yy,false),a0:{...h.d.a},b0:h.d.b?{...h.d.b}:null,m0:h.d.m?{...h.d.m}:null,ia:ocPtIdx(A,tfd,h.d.a),ib:h.d.b?ocPtIdx(A,tfd,h.d.b):0,im:h.d.m?ocPtIdx(A,tfd,h.d.m):0};
      try{ svg.setPointerCapture(e.pointerId); }catch(_){} ocDraw(box); return; }
    if(box._sel){ box._sel=null; ocDraw(box); } }
  OCD={box,svg,mode:'pan',x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,z:q.z,off:box._off||0,n:box._n,lo:g.lo,hi:g.hi,hold:0,free:!touch||!!box._full,touch,lock:touch&&!box._full&&q.z==='b'?'':'h'}; try{ svg.setPointerCapture(e.pointerId); }catch(_){}
  /* mouse, and a finger in full screen: dragging the chart body moves it freely on both axes. A finger in the page: a drag pans the time axis and the page still scrolls vertically.
     Touch, press and hold without moving: the crosshair takes over, and the drag then reads the bars' figures without moving the chart */
  if(q.z==='b'){ svg.style.cursor='grabbing'; if(touch) OCD.t=setTimeout(()=>{ if(!OCD||OCD.mode!=='pan'||OCD.mv) return; OCD.hold=1; box.firstElementChild.classList.add('hold'); { const r=svg.getBoundingClientRect(), g=box._g; if(g){ box._hv={xx:(OCD.lx-r.left)/r.width*g.W,yy:(OCD.ly-r.top)/r.height*g.H}; ocCross(box); } }   /* the crosshair appears where the finger rests */ try{ navigator.vibrate&&navigator.vibrate(15); }catch(_){} },350); } });
document.addEventListener('pointermove',e=>{ const over=e.target.closest&&e.target.closest('.ocS'), svg=OCD?OCD.svg:OCPEND?OCPEND.querySelector('.ocS'):over; if(!svg) return; const box=OCD?OCD.box:ocBox(svg), g=box&&box._g; if(!g) return;
  if(!OCD){ const q=ocZone(svg,e,g);
    if(box._pend){ if(over===svg||box._pend.down){ box._pend.cur=ocPt(box,q.xx,q.yy); box._hv={xx:q.xx,yy:q.yy}; ocReq(box); } return; }
    if(e.pointerType==='touch'||over!==svg) return;
    svg.style.cursor=box._tool?'crosshair':q.z==='y'?'ns-resize':q.z==='x'?'ew-resize':ocHit(box,q.xx,q.yy,7)?'pointer':'crosshair'; return; }
  const r=svg.getBoundingClientRect(), px=r.width/g.W*g.cw;
  if(OCD.mode==='dr'){ if(!OCD.mv&&Math.hypot(e.clientX-OCD.x,e.clientY-OCD.y)<4) return; OCD.mv=1;
    const xx=(e.clientX-r.left)/r.width*g.W, yy=(e.clientY-r.top)/r.height*g.H, d=OCD.d, A=box._A, tfd=OC_TF[box._tf||'D'][1], pt=ocPt(box,xx,yy,(OCD.part!=='m'||d.k==='h')&&!(d.k==='x'&&OCD.part==='b'));
    if(d.k==='h') d.a.p=pt.p; else if(d.k==='r'&&OCD.part==='a'){ d.a=ocIdxPt(A,tfd,pt.i,pt.p); d.b=ocIdxPt(A,tfd,pt.i,d.b.p); } else if(d.k==='r'&&OCD.part==='b') d.b=ocIdxPt(A,tfd,ocPtIdx(A,tfd,d.a),pt.p); else if(d.k==='p') d.a=ocIdxPt(A,tfd,OCD.ia+pt.i-OCD.p0.i,OCD.p0.p>0?OCD.a0.p*pt.p/OCD.p0.p:OCD.a0.p); else if(OCD.part==='a') d.a=ocIdxPt(A,tfd,pt.i,pt.p); else if(OCD.part==='b') d.b=ocIdxPt(A,tfd,pt.i,pt.p); else if(OCD.part==='c') d.m=ocIdxPt(A,tfd,pt.i,pt.p); else if(OCD.part==='xa') d.a=ocIdxPt(A,tfd,pt.i,d.a.p); else if(OCD.part==='xb') d.b=ocIdxPt(A,tfd,pt.i,d.b.p); else if(OCD.part==='pa') d.a=ocIdxPt(A,tfd,ocPtIdx(A,tfd,d.a),pt.p); else if(OCD.part==='pb') d.b=ocIdxPt(A,tfd,ocPtIdx(A,tfd,d.b),pt.p); else if(OCD.part==='ab'){ d.a=ocIdxPt(A,tfd,pt.i,d.a.p); d.b=ocIdxPt(A,tfd,ocPtIdx(A,tfd,d.b),pt.p); } else if(OCD.part==='ba'){ d.b=ocIdxPt(A,tfd,pt.i,d.b.p); d.a=ocIdxPt(A,tfd,ocPtIdx(A,tfd,d.a),pt.p); }
    else { const di=pt.i-OCD.p0.i, dp=pt.p-OCD.p0.p, rr=g.lg&&OCD.p0.p>0?pt.p/OCD.p0.p:0; d.a=ocIdxPt(A,tfd,OCD.ia+di,rr?OCD.a0.p*rr:OCD.a0.p+dp); d.b=ocIdxPt(A,tfd,OCD.ib+di,rr?OCD.b0.p*rr:OCD.b0.p+dp); if(OCD.m0) d.m=ocIdxPt(A,tfd,OCD.im+di,rr?OCD.m0.p*rr:OCD.m0.p+dp); }   /* log scale: the line keeps its shape on the screen (same ratio, not same difference) */
    box._hv={xx,yy}; ocReq(box); return; }
  OCD.lx=e.clientX; OCD.ly=e.clientY;
  if(!OCD.hold&&OCD.t&&Math.hypot(e.clientX-OCD.x,e.clientY-OCD.y)>6){ clearTimeout(OCD.t); OCD.t=0; }
  if(OCD.hold){ box._hv={xx:(e.clientX-r.left)/r.width*g.W,yy:(e.clientY-r.top)/r.height*g.H}; ocCross(box); return; }
  /* a finger in the page: the first few pixels decide. Mostly sideways = the chart (and from then on the page does not scroll, so a slightly diagonal swipe keeps moving the chart); mostly up / down = the page scrolls and the chart lets go */
  if(OCD.touch&&!OCD.lock){ const ax=Math.abs(e.clientX-OCD.x), ay=Math.abs(e.clientY-OCD.y); if(Math.max(ax,ay)<7) return;
    if(ax>ay*1.15) OCD.lock='h'; else { clearTimeout(OCD.t); OCD.svg.style.cursor=''; OCD=null; return; } }
  const dx=e.clientX-OCD.x, dy=(e.clientY-OCD.y)/r.height*g.H;
  if(OCD.z==='y'){ const k=Math.exp(dy/200); if(g.lg){ const c=(Math.log(OCD.lo)+Math.log(OCD.hi))/2, h=(Math.log(OCD.hi)-Math.log(OCD.lo))/2*k; box._y=[Math.exp(c-h),Math.exp(c+h)]; } else { const c=(OCD.lo+OCD.hi)/2, h=(OCD.hi-OCD.lo)/2*k; box._y=[c-h,c+h]; } }
  else if(OCD.z==='x'){ const nn=Math.max(box._min||15,Math.min(ocMaxN(box._L,box),OCD.n*Math.exp(-dx/200))); box._n=nn; box._off=ocClamp(box,OCD.off); box._uz=1; }
  else { if(!OCD.mv&&Math.hypot(dx,e.clientY-OCD.y)<3) return; OCD.mv=1; (OCD.vs||(OCD.vs=[])).push([e.timeStamp,e.clientX]); if(OCD.vs.length>6) OCD.vs.shift(); OCD.px=px; box._off=ocClamp(box,OCD.off+dx/px); if(OCD.free){ if(g.lg){ const d=Math.exp(dy/g.ph*Math.log(OCD.hi/OCD.lo)); box._y=[OCD.lo*d,OCD.hi*d]; } else { const d=dy/g.ph*(OCD.hi-OCD.lo); box._y=[OCD.lo+d,OCD.hi+d]; } } }
  ocReq(box); });
const ocEnd=e=>{
  if(OCBR){ const b=OCBR; OCBR=null; ocBrEnd(b); }
  if(OCPEND){ const b=OCPEND, p=b._pend; if(p&&p.down){ p.down=0; if(e&&e.type==='pointerup'&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>8){ ocPendDone(b,p.a,p.cur); ocDraw(b); } } if(!b._pend) OCPEND=null; }   /* press, drag, release = a line; a short click waits for the second click */
  if(OCD){ clearTimeout(OCD.t); OCD.svg.style.cursor=''; const b=OCD.box, c=b.firstElementChild; if(c) c.classList.remove('hold');
    if(OCD.mode==='dr'&&OCD.mv){ const d=OCD.d; ocSnap(b._t,OCD.snap); if(d.al&&d.al.on) ocArm(b._t,d); ocDrSave(); ocAlRefresh(); }
    if(b._rq) ocDraw(b);
    /* a flick: the chart keeps moving. Only when the pointer was still moving at the release (a stop before letting go = no glide) */
    if(OCD.mode==='pan'&&OCD.z==='b'&&OCD.mv&&!OCD.hold&&!PIN&&e&&e.type==='pointerup'&&OCD.vs&&OCD.vs.length>1){ const v=OCD.vs, z=v[v.length-1], w=v.filter(s=>z[0]-s[0]<=120), a=w.length>1?w[0]:v[v.length-2], dt=z[0]-a[0], vx=dt>0?(z[1]-a[1])/dt:0; if(e.timeStamp-z[0]<(OCD.touch?100:70)&&Math.abs(vx)>.3&&OCD.px>0) ocKin(b,Math.max(-3,Math.min(3,vx))/OCD.px,OCD.px); }   /* speed = the last ~120ms of the drag */   /* at most 3px per ms: about 600px of glide */
    OCD=null; } };
document.addEventListener('pointerup',ocEnd); document.addEventListener('pointercancel',ocEnd);
document.addEventListener('touchmove',e=>{ if((OCD&&(OCD.hold||OCD.mode==='dr'||(OCD.mode==='pan'&&OCD.touch&&OCD.lock==='h')))||PIN||OCPEND||OCBR) e.preventDefault(); },{passive:false});   /* the chart owns the gesture: no page scroll under it */
document.addEventListener('dblclick',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg) return; const box=ocBox(svg), g=box&&box._g; if(!g) return; const q=ocZone(svg,e,g); if(q.z==='y'){ box._y=null; ocDraw(box); return; }
  { const hx=!box._tool&&ocHit(box,q.xx,q.yy,7); if(hx&&hx.d.k==='x'){ box._sel=hx.d.id; OCSELB=box; ocTxtEdit(box,hx.d); return; } }
  if(box._tool||ocHit(box,q.xx,q.yy,7)) return; ocKinStop(box); box._off=0; box._y=null; ocDraw(box); });   /* double click on the chart: back to the latest bar with an automatic price scale */
/* Esc cancels the tool / the selection, Delete removes the selected line, Alt+T / Alt+H / Alt+A pick a tool on the chart under the pointer */
document.addEventListener('keydown',e=>{ const tg=e.target; if(tg&&/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)) return;
  if(e.key==='Escape'){ let done=0; if(document.querySelector('.ocbox.full')&&![...document.querySelectorAll('.ocbox')].some(b=>b._g&&(b._pend||b._tool||b._sel||b._ms))){ ocFullOff(); e.stopImmediatePropagation(); e.preventDefault(); return; }   /* Esc with nothing to cancel leaves the full screen */ document.querySelectorAll('.ocbox').forEach(b=>{ if(b._g&&(b._pend||b._tool||b._sel||b._ms)){ b._pend=null; b._tool=''; b._sel=null; b._ms=null; ocDraw(b); done=1; } }); OCPEND=null; if(done){ e.stopImmediatePropagation(); e.preventDefault(); } return; }
  if((e.key==='Delete'||e.key==='Backspace')&&OCSELB&&OCSELB._sel&&document.body.contains(OCSELB)){ ocDelDr(OCSELB,OCSELB._sel); e.preventDefault(); return; }
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.code==='KeyZ'){ const u=[OCHB,OCSELB,document.querySelector('.ocbox.full')].find(x=>x&&x._g&&document.body.contains(x)); if(u&&ocUndo(u)) e.preventDefault(); return; }
  const b=OCHB&&document.body.contains(OCHB)?OCHB:document.querySelector('.ocbox.full'); if(!b||!b._g) return;   /* the chart under the pointer, or the full-screen one */
  if(e.altKey){ const k={KeyT:'t',KeyH:'h',KeyA:'a',KeyM:'m',KeyX:'x',KeyB:'b',KeyR:'r',KeyC:'v',KeyG:'q'}[e.code]; if(k){ b._tool=k; b._pend=null; b._sel=null; ocDraw(b); e.preventDefault(); } return; }
  if(e.ctrlKey||e.metaKey) return;
  if(b._full&&!e.altKey&&/^Key[A-Z]$/.test(e.code||'')){ ocSyOpen(b,e.code.slice(3)); e.preventDefault(); return; }   /* by the physical key, so a Hebrew keyboard layout types the symbol too */   /* full screen: typing a symbol swaps the chart */
  /* arrows: left / right move the chart by a tenth of the screen; + / - zoom around the right edge */
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ ocKinStop(b); const st=Math.max(1,Math.round(b._n*.1)); b._off=ocClamp(b,(b._off||0)+(e.key==='ArrowLeft'?st:-st)); ocDraw(b); e.preventDefault(); }
  else if(e.key==='+'||e.key==='='||e.key==='-'){ ocKinStop(b); ocZoomX(b,1,e.key==='-'?1.15:1/1.15); ocDraw(b); e.preventDefault(); } },true);   /* the up / down arrows are left to the page (scrolling) */
window.addEventListener('storage',e=>{ if(e.key==='ocDr'){ try{ const o=JSON.parse(e.newValue||'{}'); if(o&&typeof o==='object') OCDR=o; }catch(_){}
    try{ const o=JSON.parse(localStorage.getItem('ocDrT')||'{}'); if(o&&typeof o==='object') OCDT=o; Object.keys(OCDJ).forEach(t=>delete OCDJ[t]); Object.keys(OCDR).forEach(t=>{ OCDJ[t]=JSON.stringify(OCDR[t]); }); }catch(_){}   /* another tab drew: its stamps are ours too */
    ocAlRefresh(); ocEach(ocDraw); } });
const ocP=v=>v>=10000?Math.round(v).toLocaleString('en-US'):v>=1000?v.toFixed(1):v.toFixed(2);   /* the price tags on the axis (last price, crosshair, lines): cents below 1,000, as wide as the tag allows above */
/* in the quick-view window the chart takes the height the window leaves, so the time axis and the volume are never cut off (at least 240px; never taller than usual) */
function ocFitQv(svg,h){ try{ const q=svg.closest('.qvb'); if(!q) return h; const top=svg.getBoundingClientRect().top-q.getBoundingClientRect().top+q.scrollTop, cs=getComputedStyle(q);
  const rb=svg.closest('.ocd')&&svg.closest('.ocd').querySelector('.ocrb'); return Math.max(240,Math.min(h,Math.round(q.clientHeight-parseFloat(cs.paddingBottom||0)-top-58-(rb?rb.offsetHeight+4:0)))); }catch(e){ return h; } }
function ocDraw(box){ const svg=box.querySelector('.ocS'), t=box._t; if(box._rq){ cancelAnimationFrame(box._rq); box._rq=0; } if(!svg||!OC[t]) return;
  const tf=box._tf||'D', TF=OC_TF[tf], tfd=TF[1], A=ocBars(box), L=A.length, mn=Math.min(TF[2],L), cv=!!OCPREF.v, line=OCPREF.ty==='l', ohlc=OCPREF.ty==='b';
  const nn=Math.max(mn,Math.min(ocMaxN(L,box),box._n||63)); box._n=nn;   /* the number of bars on screen may be fractional: zoom is continuous, not bar by bar */ box._L=L; box._min=mn; box._off=ocClamp(box,box._off||0); box._A=A;
  if(box._uz||OCPREF.tf!==tf){ if(box._uz) OCPREF.n=Math.round(Math.min(nn,L)); OCPREF.tf=tf; box._uz=0; ocPrefSave(); }   /* the zoom and the bar size carry over to the next chart */
  box.querySelectorAll('[data-octf]').forEach(b=>b.classList.toggle('on',b.dataset.octf===tf)); box.querySelectorAll('[data-octy]').forEach(b=>b.classList.toggle('on',b.dataset.octy===(OCPREF.ty==='l'||OCPREF.ty==='b'?OCPREF.ty:'c')));
  box.querySelectorAll('[data-octool]').forEach(b=>b.classList.toggle('on',b.dataset.octool===(box._tool||'')));
  const DRA=OCDR[t]||[], Q=s=>box.querySelector(s), au=Q('[data-ocau]'), nw=Q('[data-ocnow]'), bg=Q('[data-ocbig]'), hd=Q('[data-ochide]'), da=Q('[data-ocdelall]'), ac=Q('.alc');
  if(au) au.classList.toggle('on',!box._y); if(nw) nw.style.display=Math.abs(box._off||0)>.5?'':'none'; if(bg) bg.classList.toggle('on',!!box._big);
  { const bfl=Q('.ocbfx'), bfb=Q('[data-ocbf]'); if(bfl) bfl.hidden=box._tool!=='b'; if(bfb) bfb.checked=!!OCPREF.bf; }   /* the brush's option, shown on the chart while the brush is the tool */
  { const lgb=Q('[data-oclg]'), mgb=Q('[data-ocmg]'), cmb=Q('[data-occmp]'); if(lgb){ lgb.classList.toggle('on',!!OCPREF.lg); lgb.setAttribute('aria-pressed',OCPREF.lg?'true':'false'); } if(mgb){ mgb.classList.toggle('on',!!OCPREF.mg); mgb.setAttribute('aria-pressed',OCPREF.mg?'true':'false'); } if(cmb) cmb.classList.toggle('cmon',!!OCPREF.cmp&&OCPREF.cmp!==t);
    box.querySelectorAll('[data-ocrg]').forEach(b=>{ const v=b.dataset.ocrg, n=v==='all'?L:Math.max(mn,Math.min(L,Math.ceil(+v/tfd))); b.classList.toggle('on',Math.abs(nn-n)<.5&&Math.abs(box._off||0)<.5&&(v==='all'||n<L)); }); }
  if(hd){ hd.classList.toggle('on',!!box._hide); hd.disabled=!DRA.length; } if(da) da.disabled=!DRA.length; const un=Q('[data-ocundo]'); if(un) un.disabled=!OCUN.some(u=>u.t===t); if(ac) ac.textContent=DRA.filter(d=>d.al&&d.al.on).length||'';
  svg.style.touchAction=(box._tool||box._sel)?'none':'';
  const s0=L-nn-box._off, V=[];   /* the offset is fractional, so the chart moves smoothly and not bar by bar */
  for(let a=Math.max(0,Math.ceil(s0-1)); a<=Math.min(L-1,Math.floor(s0+nn)); a++){ const x=A[a]; V.push({d:x.d,o:x.o,h:x.h,l:x.l,c:x.c,v:x.v,k:a-s0,a}); } if(!V.length) return; box._V=V;
  /* sharpness: every straight edge (candles, wicks, volume, grid, price lines) is put on the screen's own pixel grid. DPR = device pixels per CSS pixel;
     ox / oy = where the drawing starts inside a device pixel (the chart can sit at a fractional position on the page); the drawing's width is the exact width on screen,
     so one unit is one CSS pixel. SN = the centre of a line n device pixels thick, SX / SY = an edge, both on the grid */
  const r0=svg.getBoundingClientRect(), DPR=Math.max(1,Math.min(4,window.devicePixelRatio||1)), cw0=svg.clientWidth||0, exact=cw0>0&&Math.abs(r0.width-cw0)<1, fr=v=>v-Math.floor(v+1e-6),
    ox=exact?fr(r0.left*DPR)/DPR:0, oy=exact?fr(r0.top*DPR)/DPR:0, SN=(v,o,n)=>(Math.round((v+o)*DPR-n/2)+n/2)/DPR-o, SX=v=>Math.round((v+ox)*DPR)/DPR-ox, SY=v=>Math.round((v+oy)*DPR)/DPR-oy,
    F=v=>+v.toFixed(3), N1=Math.max(1,Math.round(DPR)), GN=Math.max(1,Math.round(DPR*.6)), CE=' shape-rendering="crispEdges"';
  const full=!!box._full, W=Math.max(260,exact?+r0.width.toFixed(2):Math.round(cw0||box.clientWidth||680)), sm=W<520, TB=full?null:box.querySelector('.oct'), tbh=TB&&TB.lastElementChild&&TB.offsetWidth<80?Math.ceil(TB.lastElementChild.getBoundingClientRect().bottom-TB.getBoundingClientRect().top):0,   /* the tools column beside the chart: the chart is never shorter than it (no empty band under the time axis) */
    H0=Math.max(tbh,ocFitQv(svg,sm?330:Math.round(Math.min(460,W*.53)))), H=full?Math.max(170,svg.parentElement.clientHeight):box._big?Math.max(H0,Math.min(780,Math.round(innerHeight*.78))):H0, pl=sm?4:8, pr=sm?46:54, pt=10, pb=22, vh=full?Math.max(36,Math.round(H*.15)):sm?52:Math.round(H*.16), ph=H-pt-pb-(cv?vh+8:0);   /* full screen: the height the screen leaves */
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.style.height=H+'px';
  /* latest price: the live quote while it is fresh, otherwise the last close; pre-market / after-hours price only during those hours */
  const q=ocQuote(t), D=ocData(t), dl=D[D.length-1], lp=q&&q[0]?q[0]:dl.c, lup=q&&q[1]!=null?q[1]>=0:dl.c>=(D.length>1?D[D.length-2].c:dl.o), EX=ocExt(t); box._ex=EX;
  let lo=Infinity,hi=-Infinity; const MAS=(box._ma||OCMA).filter(m=>m.on).map(m=>({...m,v:ocMaVals(t,m,A)})); box._mas=MAS;   /* box._ma: a chart with averages of its own (the S5FI page) */
  V.forEach(x=>{ if(line){ lo=Math.min(lo,x.c); hi=Math.max(hi,x.c); } else { lo=Math.min(lo,x.l); hi=Math.max(hi,x.h); } if(x.k>=0&&x.k<=nn-1) MAS.forEach(m=>{ const v=m.v[x.a]; if(v!=null){ lo=Math.min(lo,v); hi=Math.max(hi,v); } }); });
  if(V[V.length-1].a===L-1){ lo=Math.min(lo,lp); hi=Math.max(hi,lp); if(EX){ lo=Math.min(lo,EX.v[0]); hi=Math.max(hi,EX.v[0]); } }
  /* compare: another symbol's closes as a line, rebased to this symbol's close at the left edge of the screen (so the two lines show the % change over the range on screen) */
  let CM=null; { const cs=OCPREF.cmp; if(cs&&cs!==t){ if(OC[cs]){ const B=ocAgg(ocData(cs),tf), P=[]; let j=0, b0=null, lm=null, lb=null;
        if(B.length) V.forEach(x=>{ while(j<B.length-1&&B[j+1].d<=x.d) j++; if(B[j].d>x.d) return; if(!b0) b0=[x.c,B[j].c]; const v=b0[0]*B[j].c/b0[1]; P.push([x.k,v]); lm=x.c; lb=B[j].c; if(x.k>=0&&x.k<=nn-1){ lo=Math.min(lo,v); hi=Math.max(hi,v); } });
        if(P.length>1) CM={s:cs,P,a:(lm/b0[0]-1)*100,b:(lb/b0[1]-1)*100}; }
      else if(!OCBAD[cs]){ OCBAD[cs]=1; ocEnsure(cs).then(j=>{ if(j) delete OCBAD[cs]; ocReq(box); }); } } } box._cm=CM;
  const lgw=!!OCPREF.lg; if(lgw&&lo>0&&hi>lo){ const r=Math.log(hi/lo)*.06||.01; lo*=Math.exp(-r); hi*=Math.exp(r); } else { const pad=(hi-lo)*.06||hi*.01||1; lo=Math.max(0,lo-pad); hi+=pad; } if(box._y){ lo=box._y[0]; hi=box._y[1]; }
  const LG=lgw&&lo>0&&hi>lo, lhi=LG?Math.log(hi):0, llo=LG?Math.log(lo):0;   /* logarithmic price scale: equal distances = equal % moves */
  const cw=(W-pl-pr)/nn, X=i=>pl+cw*(i+.5), Xi=i=>pl+cw*(i-s0+.5), Y=LG?v=>pt+(lhi-Math.log(v>0?v:lo))/(lhi-llo)*ph:v=>pt+(hi-v)/(hi-lo)*ph, UP=/^#[0-9a-f]{6}$/i.test(OCPREF.cu||'')?OCPREF.cu:'#2ea463', DN=/^#[0-9a-f]{6}$/i.test(OCPREF.cd||'')?OCPREF.cd:'#ef4444', R=v=>v.toFixed(2);
  box._g={W,H,pl,pr,pt,pb,ph,cw,lo,hi,s0,vh:0,vmx:0,lg:LG,dpr:DPR,ox,oy,gn:GN,ex:exact};
  /* look: background colour, watermark, horizontal / vertical grid lines (the visitor's choice); the text and grid colours follow a light or a dark background */
  const BG=OCPREF.bg||'', dark=BG?ocLum(BG)<.55:!document.documentElement.classList.contains('light'), GR=dark?'#24272e':'#e3e6eb', TX=dark?'#7d8590':'#5b6470', INK=dark?'#e6edf3':'#111827';
  let o=BG?`<rect class="bg" width="${W}" height="${H}" fill="${BG}"/>`:'';
  if(OCPREF.wm){ const fs=Math.round(Math.min((W-pl-pr)*.11,ph*.24)), ww=+OCPREF.wmw||2;   /* weight: thin = light face, normal = regular face, heavy = bold */
    o+=`<text class="wm" x="${pl+(W-pl-pr)/2}" y="${pt+ph/2}" font-size="${fs}" font-weight="${ww<2?300:ww<3?400:700}" fill="${INK}" opacity="${(Math.max(2,Math.min(40,+OCPREF.wmo||6))*.7/100).toFixed(3)}" text-anchor="middle" dominant-baseline="middle">${esc(t)}, 1${tf}</text>`;
    /* under the symbol: the company's name, then its sector and industry (smaller) */
    let wi=null, wn=''; try{ wi=stockIndex()[t]; wn=(wi&&wi.co)||(etfRow(t)||{}).n||(IDX_PG[t]||{}).en||''; }catch(e){}
    const wop=(Math.max(2,Math.min(40,+OCPREF.wmo||6))*.7/100).toFixed(3), wl=(tx,y,f)=>`<text class="wm" x="${pl+(W-pl-pr)/2}" y="${R(y)}" font-size="${Math.round(f)}" font-weight="${ww<2?300:ww<3?400:600}" fill="${INK}" opacity="${wop}" text-anchor="middle" dominant-baseline="middle">${esc(tx)}</text>`;
    if(wn&&ph>220){ wn=wn.length>40?wn.slice(0,39)+'…':wn; o+=wl(wn,pt+ph/2+fs*.74,fs*.4); const sg=wi?[wi.sec,wi.ind].filter(Boolean).join(' · '):''; if(sg) o+=wl(sg,pt+ph/2+fs*1.16,fs*.25); } }   /* smaller and fainter than before: the candles come first */
  const PTN=OCPREF.gh?[3,5,9][(+OCPREF.ghn||2)-1]||5:5, PT=LG?ocTicksLog(lo,hi,PTN+1):ocTicks(lo,hi,PTN), pf=v=>v>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(PT.dec);   /* round prices; the density setting = about how many */
  const _lpy=lp>=lo&&lp<=hi?Y(lp):-99;   /* the axis number under the last-price tag is not drawn (it showed through around the tag) */
  PT.v.forEach(v=>{ const y=Y(v); if(y<pt+2||y>pt+ph-1) return; o+=(OCPREF.gh?`<line x1="${pl}" x2="${W-pr}" y1="${F(SN(y,oy,GN))}" y2="${F(SN(y,oy,GN))}" stroke="${GR}" stroke-width="${F(GN/DPR)}"${CE}/>`:'')+(Math.abs(y-_lpy)<14?'':`<text x="${W-pr+6}" y="${R(y+4)}" font-size="11" fill="${TX}">${pf(v)}</text>`); });
  const vn=OCPREF.gv?(sm?[3,4,6]:[4,7,11])[(+OCPREF.gvn||2)-1]||(sm?4:7):(sm?4:7), XT=ocXTicks(A,V,nn,tf,Math.max(2,Math.min(Math.round(vn*1.35),Math.floor((W-pl-pr)/46))));
  XT.forEach(k=>{ const x=X(k.k); if(x<pl+12||x>W-pr-6) return; o+=(OCPREF.gv?`<line x1="${F(SN(x,ox,GN))}" x2="${F(SN(x,ox,GN))}" y1="${pt}" y2="${H-pb}" stroke="${GR}" stroke-width="${F(GN/DPR)}"${CE}/>`:'')+`<text x="${R(x)}" y="${H-6}" font-size="11" fill="${k.y?INK:TX}"${k.y?' font-weight="600"':''} text-anchor="middle">${k.t}</text>`; });
  o+='<!--VAX-->';
  const cid=box._id+'c'; o+=`<defs><clipPath id="${cid}"><rect x="${pl}" y="${pt}" width="${W-pl-pr}" height="${H-pt-pb}"/></clipPath></defs><g clip-path="url(#${cid})">`;
  /* candles and volume bars as a few paths (up / down), so years of bars stay fast. When the bars are narrower than ~1.6px several of them are drawn as one candle
     (one column and one colour by first open / last close, summed volume): otherwise they overlap and the colour drawn last smears over the other. Display only: the figures row stays per bar */
  const m=cw<1.6?Math.ceil(1.6/cw):1, vm=cv&&OCPREF.vma.on?ocVma(A,OCPREF.vma.n):null; box._vm=vm; let G=V;
  if(m>1){ G=[]; let cur=null; V.forEach(x=>{ const b=Math.floor(x.a/m); if(!cur||cur.b!==b){ cur={b,k0:x.k,k1:x.k,o:x.o,h:x.h,l:x.l,c:x.c,v:x.v||0,bs:[x]}; G.push(cur); } else { cur.k1=x.k; cur.h=Math.max(cur.h,x.h); cur.l=Math.min(cur.l,x.l); cur.c=x.c; cur.v+=x.v||0; cur.bs.push(x); } }); G.forEach(x=>{ x.k=(x.k0+x.k1)/2; }); }
  const gw=cw*m; let mv=1;
  /* whole device pixels: WD = the wick, BD = the body. The body is as odd or as even as the wick, so the wick sits exactly in its middle, and one pixel at least stays empty between two candles */
  const WD=Math.max(1,Math.round(DPR*Math.min(1,Math.max(.5,gw*.25)))); let BD=Math.max(WD,Math.round(gw*.7*DPR)); if(gw*DPR>=3) BD=Math.min(BD,Math.max(WD,Math.floor(gw*DPR)-1)); if((BD-WD)%2) BD=Math.max(WD,BD-1);
  const bw=BD/DPR, ww=WD/DPR, MINH=N1/DPR, OW=gw<3?Math.max(1,Math.round(DPR*Math.max(.6,Math.min(1,gw*.5)))):Math.max(1,Math.round(DPR*Math.max(1,Math.min(2,gw*.18))));   /* OW = the line of an OHLC bar */ if(cv){ G.forEach(x=>{ if(x.v>mv) mv=x.v; }); if(vm) V.forEach(x=>{ if(vm[x.a]*m>mv) mv=vm[x.a]*m; }); box._g.vh=vh; box._g.vmx=mv/m; }   /* for the crosshair: the volume strip's height and the volume at its top */
  /* volume axis: two round levels on the price axis's side (K / M / B per bar; merged bars show the per-bar scale) */
  { let vax=''; if(cv&&mv>1&&vh>=28){ const per=mv/m, st=[1,2,2.5,5,10], e=Math.pow(10,Math.floor(Math.log10(per/2))); let s1=e; for(const f of st){ if(e*f*2<=per*.98) s1=e*f; } const vf=v=>v>=1e9?(v/1e9).toFixed(v>=1e10?0:1).replace(/\.0$/,'')+'B':v>=1e6?(v/1e6).toFixed(v>=1e7?0:1).replace(/\.0$/,'')+'M':v>=1e3?Math.round(v/1e3)+'K':String(Math.round(v));
      [s1,s1*2].forEach(v=>{ const y=H-pb-v*m/mv*vh; if(y<H-pb-vh-2||y>H-pb-8) return; vax+=`<text x="${W-pr+6}" y="${R(y+3.5)}" font-size="10" fill="${TX}" opacity=".85">${vf(v)}</text>`; }); }
    o=o.replace('<!--VAX-->',vax); }
  let pu='',pd='',wu='',wd='',vu='',vd='',vuh='',vdh='',lp1=''; const va=cv&&OCPREF.vx!==0?ocVma(A,50):null;   /* unusual volume: a bar with at least twice its 50-bar average is drawn at full strength */
  const PCC=!!OCPREF.pcc;   /* setting: a bar's colour by the previous bar's close (as in TradingView), not by its own open */
  G.forEach((x,j)=>{ const pc0=PCC?(j?G[j-1].c:((A[(x.bs?x.bs[0].a:x.a)-1]||{}).c)):null, cx=X(x.k), up=pc0!=null?x.c>=pc0:x.c>=x.o, xl=Math.round((cx+ox)*DPR-WD/2), wx=xl/DPR-ox, bx=(xl-(BD-WD)/2)/DPR-ox;   /* wx / bx = the left edge of the wick / of the body */
    if(cv&&x.v){ const yb=SY(H-pb), yt=Math.min(yb-1/DPR,SY(H-pb-x.v/mv*vh)), q2=`M${F(bx)} ${F(yb)}V${F(yt)}h${F(bw)}V${F(yb)}z`, big=va&&(x.bs||[x]).some(b=>va[b.a]>0&&b.v>=2*va[b.a]); if(big){ if(up) vuh+=q2; else vdh+=q2; } else if(up) vu+=q2; else vd+=q2; }
    if(!line){ let w2='', b2='';   /* a merged candle keeps each bar's own range (same column, one colour), so a price gap between two of its bars stays empty */
      (x.bs||[x]).forEach(q3=>{ const yo=Y(q3.o), yc=Y(q3.c), yh=SY(Y(q3.h)), yl=Math.max(yh+MINH,SY(Y(q3.l)));
        if(ohlc){ const xc=SN(cx,ox,OW); w2+=`M${F(xc)} ${F(yh)}V${F(yl)}`; if(gw>=3){ const tk=Math.round(Math.min(Math.max(1.2,gw*.38),6)*DPR)/DPR; w2+=`M${F(xc-tk)} ${F(SN(yo,oy,OW))}H${F(xc)}M${F(xc)} ${F(SN(yc,oy,OW))}H${F(xc+tk)}`; } }   /* zoomed out (bars closer than 3px): high-low lines only, so the ticks do not run into each other */   /* OHLC bars: open tick left, close tick right */
        else { const top=SY(Math.min(yo,yc)), bot=Math.max(top+MINH,SY(Math.max(yo,yc))); w2+=`M${F(wx)} ${F(yh)}h${F(ww)}V${F(yl)}h${F(-ww)}z`; b2+=`M${F(bx)} ${F(top)}h${F(bw)}V${F(bot)}h${F(-bw)}z`; } });   /* the wick is a filled column, not a stroke: its two edges are on the pixel grid */
      if(up){ wu+=w2; pu+=b2; } else { wd+=w2; pd+=b2; } } });
  if(line) V.forEach(x=>{ lp1+=(lp1?'L':'M')+R(X(x.k))+' '+R(Y(x.c)); });
  if(vu) o+=`<path d="${vu}" fill="${UP}" opacity=".4"${CE}/>`; if(vd) o+=`<path d="${vd}" fill="${DN}" opacity=".4"${CE}/>`; if(vuh) o+=`<path class="vx" d="${vuh}" fill="${UP}" opacity=".95"${CE}/>`; if(vdh) o+=`<path class="vx" d="${vdh}" fill="${DN}" opacity=".95"${CE}/>`;
  if(vm){ let d=''; V.forEach(x=>{ const v=vm[x.a]; if(v!=null) d+=(d?'L':'M')+R(X(x.k))+' '+R(H-pb-v*m/mv*vh); }); if(d) o+=`<path d="${d}" fill="none" stroke="${OCPREF.vma.c}" stroke-width="1.3" stroke-linejoin="round"/>`; }
  if(line) o+=`<path d="${lp1}" fill="none" stroke="${/^#[0-9a-f]{6}$/i.test(OCPREF.lc||'')?OCPREF.lc:INK}" stroke-width="${Math.max(.5,Math.min(8,+OCPREF.lw||1.7))}" stroke-linejoin="round" stroke-linecap="round"/>`;
  else if(ohlc){ const bwid=F(OW/DPR), hx=c=>/^#[0-9a-f]{6}$/i.test(c||''), BU=hx(OCPREF.bu)?OCPREF.bu:UP, BDC=hx(OCPREF.bd)?OCPREF.bd:DN; if(wu) o+=`<path class="cu" d="${wu}" fill="none" stroke="${BU}" stroke-width="${bwid}"${CE}/>`; if(wd) o+=`<path class="cd" d="${wd}" fill="none" stroke="${BDC}" stroke-width="${bwid}"${CE}/>`; }
  else { if(wu) o+=`<path d="${wu}" fill="${UP}"${CE}/><path class="cu" d="${pu}" fill="${UP}"${CE}/>`; if(wd) o+=`<path d="${wd}" fill="${DN}"${CE}/><path class="cd" d="${pd}" fill="${DN}"${CE}/>`; }
  MAS.forEach(m=>{ let d=''; V.forEach(x=>{ const v=m.v[x.a]; if(v!=null) d+=(d?'L':'M')+R(X(x.k))+' '+R(Y(v)); }); if(d) o+=`<path class="ma" d="${d}" fill="none" stroke="${m.c}" stroke-opacity="${m.o/100}" stroke-width="${m.w}" stroke-linejoin="round" stroke-linecap="round"/>`; });
  if(CM){ let d=''; CM.P.forEach(([k,v])=>{ d+=(d?'L':'M')+R(X(k))+' '+R(Y(v)); }); o+=`<path class="cmp" d="${d}" fill="none" stroke="${OC_CMC}" stroke-width="1.6" stroke-linejoin="round"/>`; }
  /* report days: an "E" at the bottom of the chart on each past report candle (the session that reacted: "ed" in s/T.json), hollow for the next report (the calendar) */
  { const det=SDET[t]; if(!det&&!OCEQ[t]){ OCEQ[t]=1; try{ if(stockIndex()[t]) loadDet(t).then(()=>{ if(box._t===t) ocReq(box); }); }catch(e){} }
    const ey=H-pb-9, EC='#3b82f6', em=(x,fut,tip)=>{ if(x<pl+7||x>W-pr-7) return; o+=`<g class="oce"><title>${esc(tip)}</title><circle cx="${R(x)}" cy="${ey}" r="7" fill="${fut?(BG||(dark?'#0c0d10':'#fff')):EC}" stroke="${EC}" stroke-width="1.2"/><text x="${R(x)}" y="${R(ey+3.2)}" font-size="9" font-weight="700" text-anchor="middle" fill="${fut?EC:'#fff'}">E</text></g>`; };
    if(det&&cw*63/tfd>=14) (det.ed||[]).forEach((d,k)=>{ if(d<A[0].d||d>A[L-1].d) return; const q=(det.eh||[])[k]; em(Xi(ocIdxOf(A,d)),0,'דוח רבעוני '+dm(d)+'.'+d.slice(2,4)+(q&&q.q?' · '+q.q:'')); });   /* zoomed far out the marks would touch: not drawn */
    const nx=det&&det.e; if(nx&&nx.d&&nx.d>dl.d){ let n=0; const x=new Date(dl.d+'T12:00:00Z'); for(let g=0;g<200;g++){ x.setUTCDate(x.getUTCDate()+1); const sd=x.toISOString().slice(0,10); if(sd>nx.d) break; const w=x.getUTCDay(); if(w&&w<6&&!NYSE_OFF.includes(sd)) n++; }   /* trading days from the last bar to the report */
      if(n&&n<130) em(Xi(L-1+n/tfd),1,'הדוח הבא '+dm(nx.d)+(nx.est?' (משוער)':'')); } }
  /* the visitor's lines: trend lines, horizontal lines, alerts (dashed, with a bell) */
  let tags=''; const bell=(x,y,c,op)=>`<path transform="translate(${R(x)} ${R(y)}) scale(.72)" d="${OC_BELL}" fill="${c}" opacity="${op}"/>`, hdl=(x,y,c)=>`<circle cx="${R(x)}" cy="${R(y)}" r="${OC_TCH?7:5}" fill="${BG||'#0c0d10'}" stroke="${c}" stroke-width="2"/>`;
  const brQ=Q=>{ if(Q.length<2) return ''; let pd='M'+R(Q[0][0])+' '+R(Q[0][1]); for(let k=1;k<Q.length-1;k++) pd+='Q'+R(Q[k][0])+' '+R(Q[k][1])+' '+R((Q[k][0]+Q[k+1][0])/2)+' '+R((Q[k][1]+Q[k+1][1])/2); const z=Q[Q.length-1]; return pd+'L'+R(z[0])+' '+R(z[1]); },   /* a smooth line through the brush points */
    brD=d=>{ const ia=ocPtIdx(A,tfd,d.a); return brQ((d.pts||[]).map(([di,r])=>[Xi(ia+di/tfd),Y(d.a.p*r)])); }, brP=(pd,c,w,op,x)=>pd?`<path class="dr" d="${pd}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"${x||''}/>`:'';
  if(!box._hide) DRA.forEach(d=>{ const sel=box._sel===d.id, col=d.c||OC_DRC[0], op=(d.al&&!d.al.on?.5:1)*(d.o||100)/100, sw=(d.w||1.6)+(sel?.8:0), ls=d.s||(d.al?'d':'s'), dash=ls==='d'?' stroke-dasharray="7 4"':ls==='o'?' stroke-dasharray="1.5 5" stroke-linecap="round"':'';
    if(d.k==='h'){ const y=Y(d.a.p); o+=`<line class="dr" x1="${pl}" x2="${W-pr}" y1="${R(y)}" y2="${R(y)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/>`;
      if(d.al) o+=bell(W-pr-17,y-15,col,op); if(sel) o+=hdl(pl+(W-pl-pr)/2,y,col);
      if(y>=pt&&y<=pt+ph) tags+=`<rect x="${W-pr+1}" y="${R(y-9)}" width="${pr-2}" height="18" rx="3" fill="${col}" opacity="${op}"/><text x="${W-pr+pr/2}" y="${R(y+4)}" font-size="11" fill="#0c0d10" text-anchor="middle">${ocP(d.a.p)}</text>`; }
    else if(d.k==='r'){ const x=Xi(ocPtIdx(A,tfd,d.a)), y1=Y(d.a.p), y2=Y(d.b.p), up=d.b.p>=d.a.p, v=d.a.p>0?(d.b.p/d.a.p-1)*100:0, hh=Math.min(9,Math.abs(y2-y1)*.5), hy=y2+(up?hh:-hh);   /* price range: shaft, arrow head at the target, a dot at the start, % above (or below) the head */
      o+=`<line class="dr" x1="${R(x)}" y1="${R(y1)}" x2="${R(x)}" y2="${R(y2)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/><path d="M${R(x-5)} ${R(hy)}L${R(x)} ${R(y2)}L${R(x+5)} ${R(hy)}" fill="none" stroke="${col}" stroke-width="${Math.max(1.4,sw)}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${R(x)}" cy="${R(y1)}" r="2.6" fill="${col}" fill-opacity="${op}"/>`
        +`<text class="drx" x="${R(x)}" y="${R(y2+(up?-9:17))}" font-size="12.5" font-weight="600" fill="${col}" fill-opacity="${op}" text-anchor="middle" stroke="${BG||'#0c0d10'}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke">${v>0?'+':''}${v.toFixed(2)}%</text>`;
      if(sel){ o+=hdl(x,y1,col)+hdl(x,y2,col); } }
    else if(d.k==='q'){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p);
      const x0=Math.min(xa,xb), y0=Math.min(ya,yb), xm=(xa+xb)/2, ym=(ya+yb)/2, fo=d.f==='none'?0:(d.fo==null?14:d.fo)/100;
      o+=`<rect class="dr" x="${R(x0)}" y="${R(y0)}" width="${R(Math.abs(xb-xa))}" height="${R(Math.abs(yb-ya))}" fill="${d.f&&d.f!=='none'?d.f:col}" fill-opacity="${(op*fo).toFixed(3)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/>`;
      if(d.tx) o+=`<text class="drx" x="${R(x0+6)}" y="${R(y0+15)}" font-size="12.5" font-weight="600" fill="${col}" fill-opacity="${op}" direction="ltr" stroke="${BG||'#0c0d10'}" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${esc(d.tx)}</text>`;
      if(sel){ o+=hdl(xa,ya,col)+hdl(xb,yb,col)+hdl(xa,yb,col)+hdl(xb,ya,col)+hdl(xa,ym,col)+hdl(xb,ym,col)+hdl(xm,ya,col)+hdl(xm,yb,col); } }
    else if(d.k==='v'&&d.m){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p), xm=Xi(ocPtIdx(A,tfd,d.m)), ym=Y(d.m.p), C=ocCrv(xa,ya,xm,ym,xb,yb);
      o+=`<path class="dr" d="M${R(xa)} ${R(ya)}Q${R(C.cx)} ${R(C.cy)} ${R(xb)} ${R(yb)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round"${dash}/>`;
      if(sel){ o+=hdl(xa,ya,col)+hdl(xm,ym,col)+hdl(xb,yb,col); } }
    else if(d.k==='p'){ o+=brP(brD(d),col,sw+.4,op,dash); if(sel&&d.pts&&d.pts.length){ const ia=ocPtIdx(A,tfd,d.a); o+=hdl(Xi(ia+d.pts[0][0]/tfd),Y(d.a.p*d.pts[0][1]),col); } }
    else if(d.k==='x'){ const x1=Xi(ocPtIdx(A,tfd,d.a)), y1=Y(d.a.p), x2=Xi(ocPtIdx(A,tfd,d.b)), y2=Y(d.b.p), one=x1===x2&&y1===y2, lf=!one&&x2<x1;   /* text note: a thin line from the point to the text */
      if(!one) o+=`<line class="dr" x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/><circle cx="${R(x1)}" cy="${R(y1)}" r="2.6" fill="${col}" fill-opacity="${op}"/>`;
      if(d.tx) o+=`<text class="drx" x="${R(x2+(one?0:lf?-6:6))}" y="${R(y2+4.5)}" font-size="12.5" font-weight="500" fill="${col}" fill-opacity="${op}" text-anchor="${lf?'end':'start'}" stroke="${BG||'#0c0d10'}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke" direction="ltr">${esc(d.tx)}</text>`;
      if(sel){ if(!one) o+=hdl(x1,y1,col); o+=hdl(x2,y2,col); } }
    else { const x1=Xi(ocPtIdx(A,tfd,d.a)), y1=Y(d.a.p), x2=Xi(ocPtIdx(A,tfd,d.b)), y2=Y(d.b.p); let ex=x2, ey=y2;
      if(d.ext&&x1!==x2){ const [ax,ay,bx,by]=x1<=x2?[x1,y1,x2,y2]:[x2,y2,x1,y1], far=Math.max(bx,W+60); ex=far; ey=by+(by-ay)/(bx-ax)*(far-bx); if(x1>x2){ o+=`<line class="dr" x1="${R(x2)}" y1="${R(y2)}" x2="${R(x1)}" y2="${R(y1)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/>`; } }
      o+=`<line class="dr" x1="${R(x1)}" y1="${R(y1)}" x2="${R(ex)}" y2="${R(ey)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/>`;
      if(d.al){ const mx=Math.max(x1,x2), my2=x1>=x2?y1:y2; o+=bell(mx+6,my2-16,col,op); }
      if(sel){ o+=hdl(x1,y1,col)+hdl(x2,y2,col);   /* the selected line: its two prices on the price axis and its two dates on the time axis, with a band between them */
        const ya=Math.max(pt,Math.min(y1,y2)), yb=Math.min(pt+ph,Math.max(y1,y2)), xa=Math.max(pl,Math.min(x1,x2)), xb=Math.min(W-pr,Math.max(x1,x2));
        if(yb>ya) tags+=`<rect x="${W-pr+1}" y="${R(ya)}" width="${pr-2}" height="${R(yb-ya)}" fill="${col}" opacity=".16"/>`; if(xb>xa) tags+=`<rect x="${R(xa)}" y="${H-pb+2}" width="${R(xb-xa)}" height="18" fill="${col}" opacity=".16"/>`;
        [[x1,y1,d.a],[x2,y2,d.b]].forEach(([x,y,pnt])=>{ if(y>=pt&&y<=pt+ph) tags+=`<rect x="${W-pr+1}" y="${R(y-9)}" width="${pr-2}" height="18" rx="3" fill="${col}"/><text x="${W-pr+pr/2}" y="${R(y+4)}" font-size="11" fill="#0c0d10" text-anchor="middle">${ocP(pnt.p)}</text>`;
          if(!pnt.x&&x>=pl&&x<=W-pr){ const tx=Math.max(pl+33,Math.min(W-pr-33,x)); tags+=`<rect x="${R(tx-33)}" y="${H-pb+2}" width="66" height="18" rx="3" fill="${col}"/><text x="${R(tx)}" y="${H-pb+15}" font-size="11" fill="#0c0d10" text-anchor="middle">${ocDate(box,pnt.d)}</text>`; } }); } } });
  /* brush strokes that fade (not stored), and the stroke being drawn right now */
  { const LZ='#ff2d55', lzNow=Date.now(), lzL=(pd,a)=>`<path d="${pd}" fill="none" stroke="${LZ}" stroke-width="11" stroke-opacity="${(.14*a).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${pd}" fill="none" stroke="${LZ}" stroke-width="5" stroke-opacity="${(.5*a).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${pd}" fill="none" stroke="#fff0f2" stroke-width="1.9" stroke-opacity="${a.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`,
      /* laser trail: a glow, a red line and a bright core; the oldest part fades first (in 5 steps over its last 0.9 second) and then goes */
      lz=P=>{ let out='', run=[], lv=0; const fl=()=>{ if(run.length>1) out+=lzL(brQ(run),lv/5); };
        for(const [i,p,t] of P){ const left=OC_BRT-(lzNow-t); if(left<=0){ fl(); run=[]; lv=0; continue; } const L=Math.max(1,Math.ceil(Math.min(1,left/900)*5)), q=[Xi(i),Y(p)]; if(L!==lv){ const last=run[run.length-1]; fl(); run=last?[last]:[]; lv=L; } run.push(q); } fl(); return out; };
    if(box._tmp&&box._tmp.length) box._tmp.forEach(x=>{ o+=lz(x.P); });
    if(box._br&&box._br.P.length){ const P=box._br.P;
      if(OCPREF.bf){ o+=lz(P); const z=P[P.length-1], zx=R(Xi(z[0])), zy=R(Y(z[1])); o+=`<circle cx="${zx}" cy="${zy}" r="9" fill="${LZ}" fill-opacity=".28"/><circle cx="${zx}" cy="${zy}" r="4.6" fill="${LZ}" fill-opacity=".75"/><circle cx="${zx}" cy="${zy}" r="2.2" fill="#fff"/>`; }   /* the laser's dot */
      else if(P.length>1){ const y=(OCPREF.ds||{}).p||{}; o+=brP(brQ(P.map(([i,p])=>[Xi(i),Y(p)])),y.c||OC_DRC[0],(y.w||2)+.4,1); } } }
  /* measurement (the ruler): a box between two points with the change in price and in %, the number of bars and calendar days. Blue = up, red = down */
  const MS=box._pend&&box._tool==='m'?{ia:box._pend.a.i,pa:box._pend.a.p,ib:box._pend.cur.i,pb:box._pend.cur.p}:box._ms?{ia:ocPtIdx(A,tfd,box._ms.a),pa:box._ms.a.p,ib:ocPtIdx(A,tfd,box._ms.b),pb:box._ms.b.p}:null;
  if(MS&&(MS.ia!==MS.ib||MS.pa!==MS.pb)){ const xa=Xi(MS.ia), xb=Xi(MS.ib), ya=Y(MS.pa), yb=Y(MS.pb), up=MS.pb>=MS.pa, mc=up?'#2f6bff':'#ef4444', x0=Math.min(xa,xb), y0=Math.min(ya,yb), mw=Math.abs(xb-xa), mh=Math.abs(yb-ya), dp=MS.pb-MS.pa, sg=dp>=0?'+':'−', nb=Math.round(MS.ib-MS.ia);
    const da=A[MS.ia], db=A[MS.ib], dd=da&&db?Math.round((Date.parse(db.d)-Date.parse(da.d))/864e5):null, l1=`${sg}${Math.abs(dp).toFixed(Math.abs(dp)>=1?2:4)} (${sg}${Math.abs(dp/MS.pa*100).toFixed(2)}%)`, l2=`${Math.abs(nb)} bars${dd!=null?', '+Math.abs(dd)+'d':''}`;
    const lw=Math.max(l1.length,l2.length)*6.6+18, lx=Math.max(pl+2,Math.min(W-pr-lw-2,(xa+xb)/2-lw/2)); let ly=up?y0-42:y0+mh+6; ly=Math.max(pt+2,Math.min(pt+ph-38,ly));
    o+=`<g class="ms"><rect x="${R(x0)}" y="${R(y0)}" width="${R(mw)}" height="${R(mh)}" fill="${mc}" opacity=".16"/><path d="M${R((xa+xb)/2)} ${R(ya)}V${R(yb)}M${R(xa)} ${R((ya+yb)/2)}H${R(xb)}" stroke="${mc}" stroke-width="1" fill="none"/><rect x="${R(lx)}" y="${R(ly)}" width="${R(lw)}" height="36" rx="5" fill="${mc}"/><text x="${R(lx+lw/2)}" y="${R(ly+15)}" font-size="12" font-weight="600" fill="#fff" text-anchor="middle">${l1}</text><text x="${R(lx+lw/2)}" y="${R(ly+29)}" font-size="11" fill="#fff" opacity=".9" text-anchor="middle">${l2}</text></g>`; }
  if(box._pend&&box._tool!=='m'){ const p=box._pend, xa=Xi(p.a.i), ya=Y(p.a.p); if(box._tool==='r'&&p.a.p>0){ const v=(p.cur.p/p.a.p-1)*100, yc=Y(p.cur.p); o+=`<text x="${R(xa+8)}" y="${R(yc+(v>=0?-6:14))}" font-size="12" font-weight="600" fill="${OC_DRC[0]}">${v>0?'+':''}${v.toFixed(2)}%</text>`; }
    if(box._tool==='v'){ const xc=Xi(p.cur.i), yc=Y(p.cur.p), xm=(xa+xc)/2, ym=ocCrvY(xa,ya,xc,yc), C=ocCrv(xa,ya,xm,ym,xc,yc);   /* the arc is curved while the second point is chosen */
      o+=`<path d="M${R(xa)} ${R(ya)}Q${R(C.cx)} ${R(C.cy)} ${R(xc)} ${R(yc)}" fill="none" stroke="${OC_DRC[0]}" stroke-width="1.6"/>`+hdl(xa,ya,OC_DRC[0])+hdl(xc,yc,OC_DRC[0]); }
    else if(box._tool==='q'){ const xc=Xi(p.cur.i), yc=Y(p.cur.p); o+=`<rect x="${R(Math.min(xa,xc))}" y="${R(Math.min(ya,yc))}" width="${R(Math.abs(xc-xa))}" height="${R(Math.abs(yc-ya))}" fill="${OC_DRC[0]}" fill-opacity=".14" stroke="${OC_DRC[0]}" stroke-width="1.2"/>`+hdl(xa,ya,OC_DRC[0]); }
    else o+=`<line x1="${R(xa)}" y1="${R(ya)}" x2="${R(box._tool==='r'?xa:Xi(p.cur.i))}" y2="${R(Y(p.cur.p))}" stroke="${OC_DRC[0]}" stroke-width="1.6"/>`+hdl(xa,ya,OC_DRC[0]); }
  o+='</g>';
  const ly=SN(Y(lp),oy,N1), lc=lup?UP:DN, lin=lp>=lo&&lp<=hi;   /* the latest price stays on the axis even when the chart is panned away; hidden when outside the visible price range */
  if(lin) o+=`<line x1="${pl}" x2="${W-pr}" y1="${F(ly)}" y2="${F(ly)}" stroke="${lc}" stroke-width="${F(N1/DPR)}" stroke-dasharray="4 4"${CE}/>`;
  o+=tags;
  if(CM){ const lv=CM.P[CM.P.length-1], cy=Y(lv[1]); if(cy>=pt&&cy<=pt+ph&&X(lv[0])>=pl){ const ty=lin&&Math.abs(cy-ly)<19?ly+(cy>=ly?19:-19):cy; o+=`<rect x="${W-pr+1}" y="${R(ty-9)}" width="${pr-2}" height="18" rx="3" fill="${OC_CMC}"/><text x="${W-pr+pr/2}" y="${R(ty+4)}" font-size="${CM.s.length>4?9:11}" font-weight="600" fill="#0c0d10" text-anchor="middle">${esc(CM.s)}</text>`; } }   /* the compared symbol's name on the axis, at the end of its line */
  if(lin) o+=`<rect x="${W-pr+1}" y="${F(SY(ly-9))}" width="${pr-2}" height="18" rx="3" fill="${lc}"/><text x="${W-pr+pr/2}" y="${F(SY(ly-9)+13)}" font-size="11" font-weight="600" fill="#fff" text-anchor="middle">${ocP(lp)}</text>`;
  if(EX&&EX.v[0]>=lo&&EX.v[0]<=hi){ const ay=SN(Y(EX.v[0]),oy,N1), pre=EX.k==='pre', AC=pre?OC_PRE:OC_POST, ty=Math.abs(ay-ly)<19&&lin?ly+(ay>=ly?19:-19):ay;   /* pre-market (orange) / after-hours (blue): second dashed line + price tag; the tag steps aside when it would cover the price tag */
    o+=`<line class="ext ${EX.k}" x1="${pl}" x2="${W-pr}" y1="${F(ay)}" y2="${F(ay)}" stroke="${AC}" stroke-width="${F(N1/DPR)}" stroke-dasharray="2 4"${CE}/><rect x="${W-pr+1}" y="${F(SY(ty-9))}" width="${pr-2}" height="18" rx="3" fill="${AC}"/><text x="${W-pr+pr/2}" y="${F(SY(ty-9)+13)}" font-size="11" fill="${pre?'#0c0d10':'#fff'}" text-anchor="middle">${ocP(EX.v[0])}</text>`; }
  o+=`<g class="ocC" style="display:none"><line class="ocX" y1="${pt}" y2="${H-pb}" stroke="#7d8590" stroke-width="${F(GN/DPR)}" stroke-dasharray="3 3"${CE}/><line class="ocY" x1="${pl}" x2="${W-pr}" stroke="#7d8590" stroke-width="${F(GN/DPR)}" stroke-dasharray="3 3"${CE}/><rect class="ocB" x="${W-pr+1}" width="${pr-2}" height="18" rx="3" fill="#c5cbd3"/><text class="ocT" x="${W-pr+pr/2}" font-size="11" fill="#0c0d10" text-anchor="middle"></text><rect class="ocDB" y="${H-pb+2}" width="68" height="18" rx="3" fill="#c5cbd3"/><text class="ocDT" y="${H-pb+15}" font-size="11" fill="#0c0d10" text-anchor="middle"></text></g>`;
  svg.innerHTML=o; ocSelBar(box); if(box._hv) ocCross(box); else ocInfo(box);
  { const pp=box.querySelector('.ocPsP'); if(pp&&!pp.hidden){ if(box._psT!==box._t) ocPsPanel(box); else ocPsOut(box); } } }   /* the open position calculator follows the live price, the day's low and a change of stock */
const ocLum=h=>{ const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
const OC_BGS=['','#000000','#0b1220','#131722','#1e222d','#ffffff'];
const ocWho=()=>{ let n=''; try{ const u=CLK&&CLK.user; n=u?(u.fullName||u.firstName||u.username||''):''; }catch(e){} return String(n).trim().slice(0,30); };   /* the signed-in visitor's name (printed small on screenshots) */
/* the moving-averages and chart-look windows float over the chart, just under the toolbar (they no longer push the chart down) */
function ocFloat(box,p){ try{ if(box._full){ p.style.top=''; return; } const h=box.querySelector('.oh'), d=p.offsetParent; if(!h||!d) return; p.style.top=Math.round(h.getBoundingClientRect().bottom-d.getBoundingClientRect().top+4)+'px'; }catch(e){} }
const ocPanels=(box,keep)=>['.ocMaP','.ocAlP','.ocStP','.ocCmP','.ocPsP'].forEach(c=>{ const p=box.querySelector(c); if(p&&c!==keep) p.hidden=true; });
/* the compare panel: SPY / QQQ / the stock's sector ETF / the S&P 500 index, or any symbol with a chart */
function ocCmPanel(box,msg){ const el=box.querySelector('.ocCmP'); if(!el) return; const t=box._t, cur=OCPREF.cmp||'', st=stockIndex()[t], se=st&&st.sec?((((FALLBACK.sectors||{}).rows||[]).find(r=>r.name===SEC_HE[st.sec])||{}).t||null):null, C=[...new Set(['SPY','QQQ',se,'SPX'].filter(x=>x&&x!==t))];
  el.innerHTML=`<div class="s2h"><b>השוואה על הגרף</b><button data-occmp class="s2x" aria-label="סגירה">×</button></div>`+
    `<div class="s2r"><span class="s2l">מול</span><span class="s2c occh">${C.map(x=>`<button data-occs="${x}" class="${x===cur?'on':''}" aria-pressed="${x===cur}">${x}</button>`).join('')}</span></div>`+
    `<div class="s2r"><span class="s2l">סימול אחר</span><span class="s2c"><input class="s2n ocCin" maxlength="8" autocomplete="off" spellcheck="false" placeholder="AAPL" aria-label="סימול להשוואה" value="${cur&&!C.includes(cur)?esc(cur):''}"><button class="tx" data-occadd>הוסף</button></span></div>`+
    (msg?`<div class="occm" role="status">${msg}</div>`:'')+
    `<div class="s2f">${cur?'<button class="tx" data-occx>הסרת ההשוואה</button>':'<span></span>'}<span>הקו מתחיל ממחיר המניה בקצה השמאלי של המסך</span></div>`; }
function ocCmpSet(box,sym){ const sy=String(sym||'').trim().toUpperCase().replace(/[^A-Z0-9.\-^]/g,''); if(!sy){ OCPREF.cmp=''; ocPrefSave(); ocEach(b=>{ b._y=null; ocDraw(b); }); ocCmPanel(box); return; }
  if(sy===box._t){ ocCmPanel(box,'זה הסימול שעל הגרף.'); return; }
  ocEnsure(sy).then(j=>{ if(!j){ ocCmPanel(box,`אין נתוני גרף ל-${esc(sy)}.`); return; } delete OCBAD[sy]; OCPREF.cmp=sy; ocPrefSave(); ocEach(b=>{ b._y=null; ocDraw(b); }); ocCmPanel(box); }); }
/* full screen: typing a symbol opens a small box; Enter swaps the chart to that symbol and the full screen stays. Leaving the full screen opens the new symbol's page / card */
function ocSyOpen(box,ch){ let el=box.querySelector('.ocsy'); const host=box.querySelector('.ocp'); if(!host) return; if(!el){ el=document.createElement('div'); el.className='ocsy'; el.innerHTML='<input aria-label="מעבר לסימול אחר" autocomplete="off" spellcheck="false" maxlength="10"><div class="l" role="listbox"></div><small>Enter: מעבר לסימול · Esc: ביטול</small>'; host.appendChild(el);
    const I=el.querySelector('input'); I.addEventListener('input',()=>ocSyList(box)); I.addEventListener('blur',()=>setTimeout(()=>{ if(el.isConnected&&document.activeElement!==I) el.remove(); },180));
    I.addEventListener('keydown',e=>{ e.stopPropagation(); const B=[...el.querySelectorAll('.l button')], i=B.findIndex(b=>b.classList.contains('on'));
      if(e.key==='Escape'){ e.preventDefault(); el.remove(); }
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(B.length){ const n=(i+(e.key==='ArrowDown'?1:-1)+B.length)%B.length; B.forEach((b,k)=>b.classList.toggle('on',k===n)); } }
      else if(e.key==='Enter'){ e.preventDefault(); const pick=(B[i]||B[0]), sy=pick?pick.dataset.ocsyt:I.value.trim().replace(/[\u05d0-\u05ea]/g,c=>OC_HEK[c]||'').toUpperCase(); if(sy) ocSwap(box,sy); } });
    el.addEventListener('pointerdown',e=>{ const b=e.target.closest('[data-ocsyt]'); if(b){ e.preventDefault(); ocSwap(box,b.dataset.ocsyt); } }); }
  const I=el.querySelector('input'); I.value=ch||''; I.focus(); ocSyList(box); }
const OC_HEK={'ק':'e','ר':'r','א':'t','ט':'y','ו':'u','ן':'i','ם':'o','פ':'p','ש':'a','ד':'s','ג':'d','כ':'f','ע':'g','י':'h','ח':'j','ל':'k','ך':'l','ז':'z','ס':'x','ב':'c','ה':'v','נ':'b','מ':'n','צ':'m'};   /* a symbol typed on a Hebrew layout: the same keys in Latin */
function ocSyList(box){ const el=box.querySelector('.ocsy'); if(!el) return; const q=el.querySelector('input').value.trim(), lat=q.replace(/[\u05d0-\u05ea]/g,c=>OC_HEK[c]||''), mix=/[a-zA-Z]/.test(q)&&lat!==q; let R=[]; const find=x=>{ try{ return x?searchStocks(x).filter(y=>!y.crypto).slice(0,6):[]; }catch(e){ return []; } };
  R=find(mix?lat:q); if(!R.length&&lat!==q) R=find(mix?q:lat);
  el.querySelector('.l').innerHTML=R.map((x,i)=>`<button role="option" data-ocsyt="${esc(x.t)}" class="${i?'':'on'}"><b>${esc(x.t)}</b><span>${esc(x.co||'')}</span></button>`).join(''); }
/* swapping the symbol of a mounted chart keeps its frame: only the symbol, the figures line and the drawing change, with the same zoom and bar size
   (no rebuild, no loading flash). The list marks the new stock at once; a slower answer for an earlier key press is dropped; the neighbours are fetched ahead */
const OCNO=new Set();   /* symbols that have no chart data: dimmed in the list beside the chart and skipped by the arrows */
function ocSwap(box,sym,dir){ const sy=String(sym||'').trim().toUpperCase(), el=box.querySelector('.ocsy'); if(!sy||sy===(box._want||box._t)){ if(el) el.remove(); return; }
  box._want=sy; ocLsMark(box,sy);
  ocEnsure(sy).then(j=>{ if(box._want!==sy||!document.body.contains(box)) return; box._want=null;
    if(!j){ OCNO.add(sy); ocLsDim(box); const sm=el&&el.querySelector('small'), L=box._lsL;
      if(dir&&L){ const k=ocLsStep(L,L.indexOf(sy),dir); if(k>=0&&L[k]!==box._t){ ocSwap(box,L[k],dir); return; } }   /* stepping with the arrows: go on to the next stock that has a chart */
      if(sm) sm.textContent=`אין נתוני גרף ל-${sy}`; else if(!dir&&!document.querySelector('.octs.nod')) try{ ocToast(`אין נתוני גרף ל-${esc(sy)}`); const ts=document.querySelectorAll('.octs'); if(ts.length) ts[ts.length-1].classList.add('nod'); }catch(e){}
      ocLsMark(box,box._t); return; }
    const home=box._home||box._t, o0=box._opt0||box._opt||{}, sv=box.querySelector('.ocS');
    if(box._g&&sv){ ocKinStop(box); const x=box.querySelector('.octx'); if(x) x.remove(); if(el) el.remove();
      box._t=sy; box._tmp=null; box._br=null; box._opt={...o0,label:'',keep:1}; box._off=0; box._y=null; box._tool=''; box._sel=null; box._pend=null; box._hv=null; box._ms=null; box._pop='';
      const lb=box.querySelector('.oh>b'); if(lb) lb.textContent=sy; const fx=box.querySelector('.ocfx'); if(fx) fx.innerHTML=ocFx(sy); sv.setAttribute('aria-label','גרף מחיר של '+sy);
      box.querySelectorAll('.map').forEach(m=>{ m.hidden=true; }); try{ ocMaChips(box); }catch(e){} ocDraw(box); }
    else ocMount(box,sy,{...o0,label:'',keep:1});
    box._home=home; box._opt0=o0; ocLsMark(box,sy); ocLsNear(box); }); }
/* the position calculator: account and risk % (in OCPREF.ps, so they travel with the visitor's account like the rest of the chart's settings), entry (the last price until typed) and stop -> shares, position value, risk.
   "stop at the day's low" takes the low of the chart's last daily bar and follows it while the panel is open. Long only */
const ocPsS=()=>{ const p=OCPREF.ps||{}; return {acc:p.acc>0&&isFinite(p.acc)?+p.acc:10000,risk:p.risk>0&&p.risk<=100?+p.risk:1,low:p.low===0?0:1}; };   /* read through a check: the values also arrive from the account */
try{ if(!OCPREF.ps){ const p=JSON.parse(localStorage.getItem('ocPos')||'null'); if(p&&typeof p==='object') OCPREF.ps={acc:+p.acc,risk:+p.risk,low:p.low===0?0:1}; } }catch(e){}   /* the first version kept them on the device only */
function ocPsCalc(box){ const OCPS=ocPsS(), D=ocData(box._t), l=D[D.length-1]||{}, S=box._ps||{}, en=S.en>0?S.en:l.c, st=OCPS.low?l.l:S.st, dist=en>0&&st>0?en-st:0;   /* long only: the stop is under the entry */
  if(!(dist>0)||!(OCPS.acc>0)||!(OCPS.risk>0)) return {en,st,ok:false}; const sh=Math.floor(OCPS.acc*OCPS.risk/100/dist); return {en,st,ok:true,sh,val:sh*en,rk:sh*dist,dp:dist/en*100}; }
function ocPsOut(box){ const o=box.querySelector('.ocPsP .psO'); if(!o) return; const OCPS=ocPsS(), r=ocPsCalc(box), m=v=>'$'+v.toLocaleString('en-US',{minimumFractionDigits:v<1000?2:0,maximumFractionDigits:v<1000?2:0}), row=(l,c)=>`<div class="s2r"><span class="s2l">${l}</span><span class="s2c">${c}</span></div>`;
  const si=box.querySelector('.ocPsP [data-ocpsi="st"]'), ei=box.querySelector('.ocPsP [data-ocpsi="en"]'); if(si&&OCPS.low&&r.st>0) si.value=+r.st.toFixed(4); if(ei&&!((box._ps||{}).en>0)&&document.activeElement!==ei&&r.en>0) ei.value=+r.en.toFixed(4);
  o.innerHTML=r.ok?row('מספר מניות',`<b class="num">${r.sh.toLocaleString('en-US')}</b>`)+row('שווי הפוזיציה',`<b class="num">${m(r.val)}</b> <span class="s2t num">${(r.val/OCPS.acc*100).toFixed(0)}% מהתיק</span>`)+row('הסיכון בעסקה',`<b class="num">${m(r.rk)}</b>`)+row('מרחק לסטופ',`<b class="num">${r.dp.toFixed(1)}%</b>`)+(r.val>OCPS.acc?'<div class="psw">הפוזיציה גדולה מהתיק: הסטופ קרוב מאוד לכניסה.</div>':'')
    :'<div class="psw">צריך מחיר כניסה, ומחיר סטופ מתחתיו.</div>'; }
function ocPsPanel(box){ const el=box.querySelector('.ocPsP'); if(!el) return; const OCPS=ocPsS(); if(box._psT!==box._t){ box._psT=box._t; box._ps={}; }   /* another stock: its own entry and stop */
  const r=ocPsCalc(box), row=(l,c)=>`<div class="s2r"><span class="s2l">${l}</span><span class="s2c">${c}</span></div>`, inp=(k,v,a)=>`<input class="psi" type="number" inputmode="decimal" data-ocpsi="${k}" value="${v>0?+(+v).toFixed(4):''}" ${a||''}>`;
  el.innerHTML=`<div class="s2h"><b>מחשבון פוזיציה · <span dir="ltr">${esc(box._t)}</span></b><button data-ocps class="s2x" aria-label="סגירה">×</button></div>`+row('גודל התיק ($)',inp('acc',OCPS.acc,'min="0" step="100"'))+row('סיכון לעסקה (%)',inp('risk',OCPS.risk,'min="0" max="100" step="0.1"'))+
    row('מחיר כניסה ($)',inp('en',r.en,'min="0" step="0.01"'))+row('מחיר סטופ ($)',inp('st',r.st,'min="0" step="0.01"'+(OCPS.low?' disabled':'')))+
    row('',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocpslow${OCPS.low?' checked':''}> סטופ בנמוך היומי</label>`)+`<div class="psO"></div><div class="psw">מידע בלבד, לא ייעוץ השקעות. בלי עמלות והחלקה במחיר.</div>`; ocPsOut(box); }
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-ocps]'), box=c&&ocBox(c); if(!box) return; const p=box.querySelector('.ocPsP'); p.hidden=!p.hidden; if(!p.hidden){ ocPanels(box,'.ocPsP'); ocPsPanel(box); ocFloat(box,p); } });
document.addEventListener('input',e=>{ const i=e.target.closest&&e.target.closest('[data-ocpsi],[data-ocpslow]'), box=i&&ocBox(i); if(!box) return; const OCPS=ocPsS(), save=()=>{ OCPREF.ps=OCPS; ocPrefSave(); };
  if(i.hasAttribute('data-ocpslow')){ OCPS.low=i.checked?1:0; save(); ocPsPanel(box); return; }
  const k=i.dataset.ocpsi, v=parseFloat(i.value); if(k==='acc'||k==='risk'){ if(v>0&&isFinite(v)&&(k==='acc'||v<=100)){ OCPS[k]=v; save(); } } else (box._ps=box._ps||{})[k]=v>0&&isFinite(v)?v:0; ocPsOut(box); });
/* the look panel: background, watermark (off / thin / normal / heavy + brightness), horizontal and vertical grid lines (off / sparse / normal / dense) */
function ocStPanel(box){ const el=box.querySelector('.ocStP'); if(!el) return; const P=OCPREF, cur=String(P.bg||'').toLowerCase(), cust=cur&&!OC_BGS.includes(cur);
  /* a compact settings sheet: sections (symbol, background and grid, watermark), one row per setting: the name on the right, the control on the left */
  const sel=(k,v,L,lbl)=>`<select class="s2s" data-ocsel="${k}" aria-label="${lbl}">${L.map((l,i)=>`<option value="${i}"${i===v?' selected':''}>${l}</option>`).join('')}</select>`;
  const row=(l,c)=>`<div class="s2r"><span class="s2l">${l}</span><span class="s2c">${c}</span></div>`, sw=(k,v,lbl)=>`<input type="color" class="s2w" data-ocst="${k}" value="${v}" aria-label="${lbl}">`;
  const lc=/^#[0-9a-f]{6}$/i.test(P.lc||'')?P.lc:(document.documentElement.classList.contains('light')?'#111827':'#e6edf3');
  el.innerHTML=`<div class="s2h"><b>הגדרות הגרף</b><button data-ocstp class="s2x" aria-label="סגירה">×</button></div>`+
    `<div class="s2g">${P.ty==='b'?'ברים (OHLC)':P.ty==='l'?'גרף קו':'נרות'}</div>`+   /* only the chart type in use: fewer rows */
    (P.ty==='b'||P.ty==='l'?'':row('צבעים',`${sw('cu',P.cu||'#2ea463','צבע נר עולה')}<span class="s2t">עולה</span>${sw('cd',P.cd||'#ef4444','צבע נר יורד')}<span class="s2t">יורד</span>`))+
    (P.ty!=='b'?'':row('צבעים',`${sw('bu',/^#[0-9a-f]{6}$/i.test(P.bu||'')?P.bu:(P.cu||'#2ea463'),'צבע בר עולה')}<span class="s2t">עולה</span>${sw('bd',/^#[0-9a-f]{6}$/i.test(P.bd||'')?P.bd:(P.cd||'#ef4444'),'צבע בר יורד')}<span class="s2t">יורד</span>`))+
    (P.ty!=='l'?'':row('צבע ועובי',`${sw('lc',lc,'צבע גרף הקו')}<input type="number" class="s2n" data-ocst="lw" min="0.5" max="8" step="0.5" value="${+P.lw||1.7}" inputmode="decimal" aria-label="עובי גרף הקו"><span class="s2t">px</span>`))+
    `<div class="s2g">רקע ורשת</div>`+
    row('רקע',`<span class="s2b">${OC_BGS.map(c=>`<button data-ocbg="${c}" class="${c===cur?'on':''}" style="background:${c||'#121418'}" title="${c||'רקע האתר'}" aria-label="רקע ${c||'האתר'}"></button>`).join('')}<label class="s2p${cust?' on':''}" title="צבע אחר" aria-label="צבע רקע אחר"${cust?` style="background:${cur}"`:''}>+<input type="color" data-ocbgin value="${/^#[0-9a-f]{6}$/.test(cur)?cur:'#121418'}"></label></span>`)+
    row('קווים אופקיים',sel('gh',P.gh?(+P.ghn||2):0,['כבוי','דליל','רגיל','צפוף'],'קווים אופקיים'))+
    row('קווים אנכיים',sel('gv',P.gv?(+P.gvn||2):0,['כבוי','דליל','רגיל','צפוף'],'קווים אנכיים'))+
    (P.ty==='l'?'':row('צבע לפי',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocst="pcc"${P.pcc?' checked':''}> סגירה של היום הקודם</label>`))+
    row('ווליום חריג',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocst="vx"${P.vx!==0?' checked':''}> הדגשה (פי 2 מהממוצע)</label>`)+
    `<div class="s2g">סימן מים</div>`+
    row('סגנון',sel('wm',P.wm?(+P.wmw||2):0,['כבוי','דק','רגיל','עבה'],'סימן מים'))+
    row('שקיפות',`<input type="range" class="s2rg" data-ocst="wmo" min="2" max="40" step="1" value="${+P.wmo||6}" aria-label="בהירות סימן המים"${P.wm?'':' disabled'}>`)+
    `<div class="s2f"><button class="tx" data-ocstrst>חזרה לברירת המחדל</button><span>${CLK&&CLK.user?'נשמר בחשבון שלך, לכל הגרפים ובכל מכשיר':'נשמר בדפדפן הזה, לכל הגרפים ולצילומים'}</span></div>`; }
/* screenshot: the chart as a PNG with a header (right: the site's logo and name; left: the symbol and, small, who took it). Copied to the clipboard at once where the browser allows it;
   a preview offers copy, share (the phone's share sheet: save to photos, WhatsApp ...) and download */
function ocShotBlob(box){ return new Promise((res,rej)=>{ try{
    const svg=box.querySelector('.ocS'), g=box._g, sel=box._sel, hv=box._hv; box._sel=null; box._hv=null; ocDraw(box); const c=svg.cloneNode(true);
    /* the two text lines above the chart, as they read with no pointer on it (last bar, averages, pre / after hours; market cap, ADR, RS, off high), each piece in its own colour */
    const ln=sel0=>{ const el=box.querySelector(sel0); return el?[...el.children].filter(e=>e.offsetParent!==null||e.textContent).map(e=>({t:e.textContent.replace(/\s+/g,' ').trim(),c:getComputedStyle(e).color,b:e.tagName==='B'})).filter(o=>o.t):[]; }, L1=ln('.ocI'), L2=[]; { const fx=box.querySelector('.ocfx'); if(fx) [...fx.children].forEach(sp=>{ const v=sp.querySelector('b'), sm=sp.querySelector('small'), lb=[...sp.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();   /* label muted, value bold */
      L2.push({t:lb+(sm?' '+sm.textContent:''),c:getComputedStyle(sp).color,g:1}); if(v) L2.push({t:v.textContent.trim(),c:'',b:1}); }); }
    box._sel=sel; box._hv=hv; ocDraw(box);
    const cr=c.querySelector('.ocC'); if(cr) cr.remove(); c.removeAttribute('style'); c.removeAttribute('class'); c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.setAttribute('width',g.W); c.setAttribute('height',g.H); c.setAttribute('font-family','Arial, Helvetica, sans-serif');
    const BG=OCPREF.bg||(document.documentElement.classList.contains('light')?'#ffffff':'#121418'), dark=ocLum(BG)<.55, INK=dark?'#e6edf3':'#111827', MUT=dark?'#8b949e':'#5b6470', HD=54+(L1.length?20:0)+(L2.length?18:0), W=g.W; let S=Math.max(2,Math.min(8,Math.ceil(2700/W))); while(S>2&&(W*S)*((g.H+HD)*S)>15.5e6) S--;   /* at least ~2700px wide (above the size chat apps treat as standard, so their HD option is on), within the canvas limit of phones */
    const load=src=>new Promise(r=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src=src; }), uri=el=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(el));
    const lg=document.querySelector('.logo .lgi'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); }
    Promise.all([load(uri(c)),lc?load(uri(lc)):null]).then(([img,logo])=>{ if(!img) return rej(new Error('img'));
      const cv=document.createElement('canvas'); cv.width=Math.round(W*S); cv.height=Math.round((g.H+HD)*S); const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,g.H+HD);
      /* right: logo + name */
      const F='Heebo, Arial, Helvetica, sans-serif'; let rx=W-12; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; }
      x.textBaseline='alphabetic'; x.direction='ltr'; x.textAlign='right'; x.fillStyle=INK; x.font='700 17px '+F; x.fillText('Wallstreeter',rx,28); x.fillStyle=MUT; x.font='11px '+F; x.fillText('wallstreeter.co.il',rx,42);
      /* left: symbol, bar size and the last date; under it, small, who took the screenshot */
      const A=box._A, last=A&&A[A.length-1]; x.textAlign='left'; x.fillStyle=INK; x.font='700 16px '+F; const t1=box._t+' · 1'+(box._tf||'D'); x.fillText(t1,12,28);
      if(last){ const w1=x.measureText(t1).width, pv=A.length>1?A[A.length-2].c:last.o, pc=(last.c/pv-1)*100; x.font='13px '+F; x.fillStyle=INK; const t2=ocP(last.c); x.fillText(t2,12+w1+10,28); x.fillStyle=pc>=0?'#2ea463':'#ef4444'; x.fillText((pc>=0?'+':'')+pc.toFixed(2)+'%',12+w1+16+x.measureText(t2).width,28); }
      x.fillStyle=MUT; x.font='11px '+F; const dt=last?ocDate(box,last.d):''; if(dt) x.fillText(dt,12,42);   /* only the date of the last bar (no "taken by" name) */
      /* the figures lines: pieces side by side from the left, wrapped if a line is too long for the width */
      let yy=62; const row=(L,fs)=>{ if(!L.length) return; let xx=12; x.textAlign='left'; L.forEach(o=>{ x.font=(o.b?'700 ':'')+fs+'px '+F; const w=x.measureText(o.t).width; if(xx+w>W-12) return; x.fillStyle=o.c&&!/rgba?\(0, 0, 0, 0\)/.test(o.c)?o.c:INK; x.fillText(o.t,xx,yy); xx+=w+(o.g?5:12); }); yy+=fs+6; };
      row(L1,12.5); row(L2,12);
      x.drawImage(img,0,HD,W,g.H); cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); }).catch(rej);
  }catch(e){ rej(e); } }); }
/* "the market in 30 seconds" as a picture (same frame as the chart screenshot: logo and site name on the right, date on the left): title, the index line, the three items with their colour dots */
/* a table as a picture (sectors, ETFs): the site's header, a title, then rows of name + coloured % cells, as sorted on the page. o={title, sub, cols:[labels], on: index of the sorted column, rows:[{a: main name, b: small name, v:[numbers or null], rs: flags per column}], note} */
function tblShotBlob(o){ return new Promise((res,rej)=>{ (async()=>{
  const light=document.documentElement.classList.contains('light'), BG=light?'#ffffff':'#121418', INK=light?'#111827':'#e6edf3', MUT=light?'#5b6470':'#8b949e', LN=light?'#e3e6eb':'#24272e', GRN=light?'#12733a':'#2ea463', RED=light?'#c41d1d':'#ef4444';
  const F='Heebo, Arial, Helvetica, sans-serif', M='"JetBrains Mono", ui-monospace, Menlo, monospace', W=720, P=20, nc=o.cols.length, cw=nc>7?58:64, RH=34, n=o.rows.length, H=56+62+26+n*RH+40;
  const lg=document.querySelector('.logo .lgi'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); }
  const logo=await new Promise(r=>{ if(!lc) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(lc)); });
  let S=Math.max(2,Math.min(6,Math.ceil(2800/W))); while(S>2&&W*S*H*S>15.5e6) S--;
  const cv=document.createElement('canvas'); cv.width=W*S; cv.height=Math.round(H*S); const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,H); x.textBaseline='alphabetic';
  const tx=(str,xx,yy,font,col,al,dir)=>{ x.font=font; x.fillStyle=col; x.textAlign=al||'left'; x.direction=dir||'ltr'; x.fillText(str,xx,yy); return x.measureText(str).width; };
  let rx=W-14; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; } tx('Wallstreeter',rx,28,'700 17px '+F,INK,'right'); tx('wallstreeter.co.il',rx,42,'11px '+F,MUT,'right');
  const dd=String(nyToday()).split('-'); tx(dd.length===3?`${+dd[2]}.${+dd[1]}.${dd[0]}`:'',14,28,'12px '+F,MUT);
  x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(0,56.5); x.lineTo(W,56.5); x.stroke();
  tx(o.title,W-P,56+32,'800 22px '+F,INK,'right','rtl'); if(o.sub) tx(o.sub,W-P,56+52,'12.5px '+F,MUT,'right','rtl');
  /* columns from the left edge; the names take what is left on the right */
  let y=56+62; const cx=k=>P+k*cw+cw/2;
  o.cols.forEach((c,k)=>tx(c,cx(k),y+17,(k===o.on?'700 ':'')+'11.5px '+M,k===o.on?INK:MUT,'center'));
  y+=26; const mxv=Math.max(1,...o.rows.flatMap(r=>r.v.filter((v,k)=>v!=null&&!(o.rs||[])[k]).map(Math.abs))), cap=Math.min(mxv,40);
  o.rows.forEach((r,i)=>{ const yy=y+i*RH; x.strokeStyle=LN; x.beginPath(); x.moveTo(P,yy+.5); x.lineTo(W-P,yy+.5); x.stroke();
    r.v.forEach((v,k)=>{ if(v==null){ tx('—',cx(k),yy+22,'12px '+M,MUT,'center'); return; } const isRs=(o.rs||[])[k], pos=isRs?v>=80:v>0, neg=isRs?v<=20:v<0, col=pos?GRN:neg?RED:(isRs?INK:MUT);
      if(!isRs&&(pos||neg)){ x.globalAlpha=.08+.26*Math.min(1,Math.abs(v)/cap); x.fillStyle=col; x.beginPath(); if(x.roundRect) x.roundRect(cx(k)-cw/2+3,yy+5,cw-6,RH-9,5); else x.rect(cx(k)-cw/2+3,yy+5,cw-6,RH-9); x.fill(); x.globalAlpha=1; }
      tx(isRs?String(v):(v>0?'+':'')+v.toFixed(Math.abs(v)>=100?0:1)+'%',cx(k),yy+22,(k===o.on?'700 ':'500 ')+'12px '+M,light||isRs?col:(pos||neg?INK:MUT),'center'); });
    tx(String(i+1),W-P,yy+22,'11px '+M,MUT,'right'); const wa=tx(r.a,W-P-24,yy+22,'700 13.5px '+(o.mono?M:F),INK,'right',/[֐-׿]/.test(r.a)?'rtl':'ltr');
    if(r.b){ let b=r.b; const room=W-P-24-wa-10-(P+nc*cw+6); x.font='12.5px '+F; while(b.length>3&&x.measureText(b).width>room) b=b.slice(0,-2).trimEnd()+'…'; if(room>30) tx(b,W-P-24-wa-10,yy+22,'12.5px '+F,MUT,'right',/[֐-׿]/.test(b)?'rtl':'ltr'); } });
  x.strokeStyle=LN; x.beginPath(); x.moveTo(P,y+n*RH+.5); x.lineTo(W-P,y+n*RH+.5); x.stroke();
  tx((o.note?o.note+' · ':'')+'מידע בלבד, לא ייעוץ השקעות · wallstreeter.co.il',W/2,H-14,'11px '+F,MUT,'center','rtl');
  cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); })().catch(rej); }); }
function tblShotData(kind){
  if(kind==='etf'){ const E=FALLBACK.etfs||{}, C=[['d','1D'],['w','5D'],['m','1M'],['q','3M'],['ytd','YTD'],['y','1Y'],['rs','RS']];
    const rows=(E.rows||[]).map(etfLive).filter(r=>!ETF.g||r.g===ETF.g).sort((a,b)=>{ const k=ETF.sort; if(k==='n') return a.n.localeCompare(b.n,'he')*ETF.dir; const p=a[k],q=b[k]; if(p==null) return 1; if(q==null) return -1; return (p-q)*ETF.dir; }), tot=rows.length; if(!ETF.all) rows.length=Math.min(10,tot);   /* the picture shows what the table shows: the first 10, or all after "show more" */
    return {title:'תעודות סל'+(ETF.g?' · '+ETF.g:''), sub:`${rows.length<tot?`${rows.length} הראשונות מתוך ${tot} קרנות`:`${tot} קרנות לפי נושא`} · ממוין לפי ${ETF.sort==='n'?'שם':(C.find(c=>c[0]===ETF.sort)||[,'YTD'])[1]}${E.asOf?' · סגירת '+dm(E.asOf):''}`, cols:C.map(c=>c[1]), on:C.findIndex(c=>c[0]===ETF.sort), rs:C.map(c=>c[0]==='rs'), mono:1,
      rows:rows.map(r=>({a:r.t,b:r.n,v:C.map(c=>r[c[0]]??null)})), name:'etfs', label:'צילום טבלת תעודות הסל'}; }
  const SR=(THEMES||{}).secRs||{}, E=(LIVE&&LIVE.etf&&liveOn())?LIVE.etf:null, C=[...PER.map(p=>[p[0],String(PL[p[0]]).replace(/<[^>]+>/g,'')]),['rs','RS']];
  const rows=[...(SECTORS.rows||[])].map(r=>({...r,d:E&&E[r.t]?E[r.t][1]:r.d,rs:SR[r.t]??null})).sort(byKey(secKey));
  return {title:'סקטורים', sub:`11 הסקטורים של השוק האמריקאי · ממוין לפי ${(C.find(c=>c[0]===secKey)||[,''])[1]}${SECTORS.asOf?' · '+SECTORS.asOf:''}`, cols:C.map(c=>c[1]), on:C.findIndex(c=>c[0]===secKey), rs:C.map(c=>c[0]==='rs'),
    rows:rows.map(r=>({a:r.name,b:r.t,v:C.map(c=>r[c[0]]??null)})), name:'sectors', label:'צילום טבלת הסקטורים'}; }
function tblShot(kind){ let o; try{ o=tblShotData(kind); }catch(e){ o=null; } if(!o||!o.rows.length){ toast('אין נתונים לצילום.'); return; }
  const pb=tblShotBlob(o); let cp=null; try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:o.name},blob,!!ok,{name:o.name,alt:o.label,label:o.label,title:o.title}))).catch(()=>toast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-tshot]'); if(b){ e.preventDefault(); e.stopPropagation(); tblShot(b.dataset.tshot); } });
/* the whole week's earnings calendar as one picture: a column per day (the first day on the right), in each the reports before the open, after the close and
   without a set time, each with the analysts' EPS estimate; the day's macro event under them */
function calShotBlob(){ return new Promise((res,rej)=>{ (async()=>{
  const c=CAL||{}, days=(c.days||[]); if(!days.length) throw new Error('empty');
  const light=document.documentElement.classList.contains('light'), BG=light?'#ffffff':'#121418', PN=light?'#f6f7f9':'#181b21', INK=light?'#111827':'#e6edf3', MUT=light?'#5b6470':'#8b949e', LN=light?'#e3e6eb':'#24272e', ACC=light?'#2459d8':'#7ea2ff', GRN=light?'#12733a':'#2ea463';
  const F='Heebo, Arial, Helvetica, sans-serif', M='"JetBrains Mono", ui-monospace, Menlo, monospace', P=20, G=10, CW=206, nd=days.length, W=P*2+nd*CW+(nd-1)*G, RH=21, GH=24, DH=38, IN=10, ix=(()=>{ try{ return stockIndex(); }catch(e){ return {}; } })();
  const cv0=document.createElement('canvas').getContext('2d'), wrap=(str,font,w)=>{ cv0.font=font; const out=[]; let ln=''; String(str).split(/\s+/).forEach(wd=>{ const t=ln?ln+' '+wd:wd; if(cv0.measureText(t).width>w&&ln){ out.push(ln); ln=wd; } else ln=t; }); if(ln) out.push(ln); return out; };
  const cols=days.map(d=>{ const its=d.items||[], g=[['לפני הפתיחה · '+ilTime(9,30),its.filter(i=>i.time==='bmo')],['אחרי הסגירה · '+ilTime(16,0),its.filter(i=>i.time==='amc')],['שעה תפורסם',its.filter(i=>i.time!=='bmo'&&i.time!=='amc')]].filter(z=>z[1].length);
    const ec=d.econ?wrap('מאקרו: '+d.econ,'11px '+F,CW-IN*2):[]; return {d,g,ec,h:DH+g.reduce((a,z)=>a+GH+z[1].length*RH+6,0)+(g.length?0:30)+(ec.length?ec.length*15+12:0)+8}; });
  const TOP=56+62, BH=Math.max(...cols.map(z=>z.h)), H=TOP+BH+46;
  const lg=document.querySelector('.logo .lgi')||document.querySelector('#sdb .sdl svg'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); lc.setAttribute('xmlns','http://www.w3.org/2000/svg'); }
  const logo=await new Promise(r=>{ if(!lc) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(lc)); });
  try{ if(document.fonts&&document.fonts.load) await Promise.all([document.fonts.load('700 13px Heebo'),document.fonts.load('700 12px "JetBrains Mono"')]); }catch(e){}
  let S=Math.max(2,Math.min(4,Math.ceil(2800/W))); while(S>1&&W*S*H*S>15.5e6) S--;
  const cv=document.createElement('canvas'); cv.width=W*S; cv.height=Math.round(H*S); const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,H); x.textBaseline='alphabetic';
  const tx=(str,xx,yy,font,col,al,dir)=>{ x.font=font; x.fillStyle=col; x.textAlign=al||'left'; x.direction=dir||'ltr'; x.fillText(str,xx,yy); return x.measureText(str).width; };
  const rr=(xx,yy,w,h,r)=>{ x.beginPath(); if(x.roundRect) x.roundRect(xx,yy,w,h,r); else x.rect(xx,yy,w,h); };
  let rx=W-14; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; } tx('Wallstreeter',rx,28,'700 17px '+F,INK,'right'); tx('wallstreeter.co.il',rx,42,'11px '+F,MUT,'right');
  const dd=String(nyToday()).split('-'); tx(dd.length===3?`${+dd[2]}.${+dd[1]}.${dd[0]}`:'',14,28,'12px '+F,MUT);
  x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(0,56.5); x.lineTo(W,56.5); x.stroke();
  tx('לוח הדוחות השבועי',W-P,56+32,'800 22px '+F,INK,'right','rtl');
  tx(`${c.week?'השבוע \u2066'+c.week+'\u2069 · ':''}חברות בשווי של מיליארד דולר ומעלה · צפי רווח למניה (EPS) של האנליסטים`,W-P,56+52,'12.5px '+F,MUT,'right','rtl');
  const n=cols.reduce((a,z)=>a+(z.d.items||[]).length,0), anySec=days.some(d=>(d.items||[]).some(i=>i.sec));
  cols.forEach((z,k)=>{ const x1=W-P-k*(CW+G), x0=x1-CW; x.fillStyle=PN; rr(x0,TOP,CW,BH,10); x.fill(); x.strokeStyle=LN; rr(x0+.5,TOP+.5,CW-1,BH-1,10); x.stroke();
    const [dn,dt]=String(z.d.d||'').split(' '); tx(dn||'',x1-IN,TOP+24,'700 15px '+F,INK,'right','rtl'); tx(dt||'',x0+IN,TOP+24,'500 12px '+M,MUT,'left');
    x.strokeStyle=LN; x.beginPath(); x.moveTo(x0,TOP+DH-.5); x.lineTo(x1,TOP+DH-.5); x.stroke();
    let y=TOP+DH; if(!z.g.length) tx('אין דוחות בולטים',x0+CW/2,y+20,'12px '+F,MUT,'center','rtl');
    z.g.forEach(([lbl,list])=>{ tx(lbl,x1-IN,y+17,'600 11px '+F,ACC,'right','rtl'); y+=GH;
      list.forEach(i=>{ const hl=capNum((ix[i.t]||{}).cap)>=1e11||i.star, e=typeof i.eps==='number'?eps(i.eps):'—', we=tx(e,x0+IN,y+15,'500 11px '+M,typeof i.eps==='number'?(hl?INK:MUT):MUT,'left');
        let tw=tx(i.t,x1-IN,y+15,(hl?'700 ':'600 ')+'12.5px '+M,INK,'right'); if(i.sec) tw+=3+tx('✓',x1-IN-tw-3,y+15,'10px '+F,GRN,'right');
        let nm=String(i.co||''); const room=(x1-IN-tw-7)-(x0+IN+we+8); x.font='11px '+F; while(nm.length>3&&x.measureText(nm).width>room) nm=nm.slice(0,-2).trimEnd()+'…'; if(room>34&&nm) tx(nm,x1-IN-tw-7,y+15,'11px '+F,MUT,'right','ltr');
        y+=RH; }); y+=6; });
    if(z.ec.length){ y=TOP+BH-8-z.ec.length*15-4; x.strokeStyle=LN; x.beginPath(); x.moveTo(x0+IN,y+.5); x.lineTo(x1-IN,y+.5); x.stroke(); z.ec.forEach((ln,j)=>tx(ln,x1-IN,y+17+j*15,'11px '+F,MUT,'right','rtl')); } });
  tx(`${n} דוחות · ${anySec?'✓ התאריך והשעה אומתו מול הדיווח ל-SEC · ':''}שעות לפי שעון ישראל · מידע בלבד, לא ייעוץ השקעות`,W/2,H-16,'11px '+F,MUT,'center','rtl');
  cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); })().catch(rej); }); }
function calShot(){ if(!((CAL||{}).days||[]).length){ toast('אין לוח דוחות לצילום.'); return; }
  const pb=calShotBlob(); let cp=null; try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:'earnings-week'},blob,!!ok,{name:'earnings-week',alt:'צילום לוח הדוחות השבועי',label:'צילום לוח הדוחות השבועי',title:'לוח הדוחות השבועי'}))).catch(()=>toast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-calshot]'); if(b){ e.preventDefault(); e.stopPropagation(); calShot(); } });
function briefShotBlob(){ return new Promise((res,rej)=>{ try{
  const light=document.documentElement.classList.contains('light'), BG=light?'#ffffff':'#121418', INK=light?'#111827':'#e6edf3', MUT=light?'#5b6470':'#8b949e', LN=light?'#e3e6eb':'#24272e', GRN=light?'#12733a':'#2ea463', RED=light?'#c41d1d':'#ef4444';
  const F='Heebo, Arial, Helvetica, sans-serif', W=600, P=24, o=OVERVIEW||{}, items=(o.brief||[]).slice(0,3).map(briefItem);
  const sumEl=$('briefSum'), sum=sumEl?[...sumEl.childNodes].map(n=>({t:(n.textContent||''), c:n.classList?(n.classList.contains('up')?GRN:n.classList.contains('down')?RED:MUT):INK})).filter(z=>z.t.trim()):[];
  const lg=document.querySelector('.logo .lgi'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); }
  const load=src=>new Promise(r=>{ if(!src) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src=src; });
  load(lc?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(lc)):null).then(logo=>{
    const m=document.createElement('canvas').getContext('2d');
    const wrap=(t,font,w)=>{ m.font=font; const out=[]; let line=''; String(t||'').split(/\s+/).forEach(wd=>{ const tr=line?line+' '+wd:wd; if(m.measureText(tr).width>w&&line){ out.push(line); line=wd; } else line=tr; }); if(line) out.push(line); return out; };
    const fH='700 16px '+F, fT='14px '+F, tw=W-2*P-22, L=items.map(x=>({h:wrap(x.h,fH,tw), t:x.t?wrap(x.t,fT,tw):[], tone:x.tone}));
    let H=58+40+(sum.length?30:0)+10; L.forEach(x=>{ H+=x.h.length*22+x.t.length*20+18; }); H+=34;
    let S=Math.max(2,Math.min(8,Math.ceil(2700/W))); while(S>2&&W*S*H*S>15.5e6) S--;
    const cv=document.createElement('canvas'); cv.width=W*S; cv.height=Math.round(H*S); const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,H); x.textBaseline='alphabetic';
    /* header */
    let rx=W-14; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; } x.direction='ltr'; x.textAlign='right'; x.fillStyle=INK; x.font='700 17px '+F; x.fillText('Wallstreeter',rx,28); x.fillStyle=MUT; x.font='11px '+F; x.fillText('wallstreeter.co.il',rx,42);
    const dd=String(nyToday()).split('-'); x.textAlign='left'; x.fillStyle=MUT; x.font='12px '+F; x.fillText(dd.length===3?`${+dd[2]}.${+dd[1]}.${dd[0]}`:'',14,28);
    x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(0,56.5); x.lineTo(W,56.5); x.stroke();
    /* title + index line */
    let y=56+36; x.direction='rtl'; x.textAlign='right'; x.fillStyle=INK; x.font='800 24px '+F; x.fillText('השוק ב-30 שניות',W-P,y);
    if(sum.length){ y+=28; let xr=W-P; x.font='13.5px '+F; sum.forEach(z=>{ const raw=z.t.replace(/\s+/g,' '), num=/^[\s·]*[-+−]?[\d.,]+%?[\s·]*$/.test(raw), t=num?raw.trim():raw; if(!t) return;   /* numbers left to right, so -3.72% keeps its minus in front */
      x.direction=num?'ltr':'rtl'; x.fillStyle=z.c; x.fillText(t,xr,y); xr-=x.measureText(t).width+(num?4:0); }); x.direction='rtl'; }
    y+=14;
    /* items */
    L.forEach(it=>{ y+=22; const c=it.tone==='pos'?GRN:it.tone==='neg'?RED:MUT; x.fillStyle=c; x.beginPath(); x.arc(W-P-4,y-5,4,0,Math.PI*2); x.fill();
      x.fillStyle=INK; x.font=fH; it.h.forEach((l,k)=>{ x.fillText(l,W-P-18,y+k*22); }); y+=(it.h.length-1)*22;
      x.fillStyle=MUT; x.font=fT; it.t.forEach(l=>{ y+=20; x.fillText(l,W-P-18,y); }); y+=10; });
    /* footer, then cut the picture to what was drawn */
    const H2=Math.min(H,Math.ceil(y+44)); x.fillStyle=MUT; x.font='11px '+F; x.textAlign='center'; x.fillText('מידע בלבד, לא ייעוץ השקעות · wallstreeter.co.il',W/2,H2-14);
    const out=document.createElement('canvas'); out.width=cv.width; out.height=Math.round(H2*S); out.getContext('2d').drawImage(cv,0,0);
    out.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); }).catch(rej);
  }catch(e){ rej(e); } }); }
/* a stock as a picture: header (logo, site, date), the company with its price, "about the company" (text + head office, employees, site), the overview price line in the range chosen on the page, and two quarterly bar charts side by side (EPS and revenue; the last 4 quarters) */
function spShotBlob(t){ return new Promise((res,rej)=>{ (async()=>{
  const s=stockIndex()[t]; if(!s) throw new Error('stock');
  await Promise.all([loadPxDates(), loadPx(t), (PXR==='5Y'||PXR==='10Y')&&!OC[t]?ocEnsure(t):null, FUNDC[t]?null:fetch('fund/'+encodeURIComponent(t)+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(f=>{ if(f&&f.q) FUNDC[t]=fundFix(t,f); }).catch(()=>{})]);
  const light=document.documentElement.classList.contains('light'), BG=light?'#ffffff':'#121418', INK=light?'#111827':'#e6edf3', MUT=light?'#5b6470':'#8b949e', LN=light?'#e3e6eb':'#24272e', GRN=light?'#12733a':'#2ea463', RED=light?'#c41d1d':'#ef4444';
  const F='Heebo, Arial, Helvetica, sans-serif', W=600, P=24;
  const {a0,D}=pxSeries(t), pts=(a0||[]).map((v,i)=>[i,v]).filter(z=>z[1]!=null), hasPx=pts.length>2;
  const Fq=FUNDC[t], nq=Fq&&Fq.q?Math.min(4,Fq.q.length):0, sl=a=>(a||[]).slice(-nq), QQ=nq?sl(Fq.q):[], SER=nq?[['רווח למניה (EPS)',sl(Fq.eps),'#a855f7',1],['הכנסות',sl(Fq.rev),'#5b8cff',0]].filter(z=>z[1].length===nq&&z[1].some(v=>v!=null)):[];
  const lg=document.querySelector('.logo .lgi'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); }
  const logo=await new Promise(r=>{ if(!lc) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(lc)); });
  /* about the company: the text is wrapped here (the picture's height depends on the number of lines) */
  const mc=document.createElement('canvas').getContext('2d'), wrap=(str,font,mw)=>{ mc.font=font; const out=[]; let cur=''; String(str).split(/\s+/).forEach(w=>{ const nx=cur?cur+' '+w:w; if(cur&&mc.measureText(nx).width>mw){ out.push(cur); cur=w; } else cur=nx; }); if(cur) out.push(cur); return out; };
  const det=SDET[t]||{}, Fx=det.f||{}, AF='13.5px '+F, AP=String((det.p||{}).about||'').split(/\n+/).filter(z=>z.trim()).map(z=>wrap(z.trim(),AF,W-2*P)), nL=AP.reduce((a,l)=>a+l.length,0);
  const facts=nL?[Fx.hq?'מטה: '+Fx.hq:'', Fx.emp?'עובדים: '+Fx.emp.toLocaleString('en-US'):'', Fx.web?'אתר החברה: '+String(Fx.web).replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''):''].filter(Boolean):[], fr=[[]]; mc.font='12px '+F; { let fw=0; facts.forEach(f=>{ const w=mc.measureText(f).width; if(fw&&fw+18+w>W-2*P){ fr.push([]); fw=0; } fr[fr.length-1].push([f,w]); fw+=(fw?18:0)+w; }); }
  const ABH=nL?46+nL*20+(AP.length-1)*7+(facts.length?fr.length*18+6:0)+10:0;
  const CH=190, QB=134, H=56+78+ABH+(hasPx?(ABH?8:0)+34+CH+30:0)+(SER.length?44+QB:0)+34;
  let S=Math.max(2,Math.min(8,Math.ceil(2700/W))); while(S>2&&W*S*H*S>15.5e6) S--;
  const cv=document.createElement('canvas'); cv.width=W*S; cv.height=Math.round(H*S); const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,H); x.textBaseline='alphabetic';
  const tx=(str,xx,yy,font,col,al,dir)=>{ x.font=font; x.fillStyle=col; x.textAlign=al||'left'; x.direction=dir||'ltr'; x.fillText(str,xx,yy); return x.measureText(str).width; };
  /* header */
  let rx=W-14; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; } tx('Wallstreeter',rx,28,'700 17px '+F,INK,'right'); tx('wallstreeter.co.il',rx,42,'11px '+F,MUT,'right');
  const dd=String(nyToday()).split('-'); tx(dd.length===3?`${+dd[2]}.${+dd[1]}.${dd[0]}`:'',14,28,'12px '+F,MUT);
  x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(0,56.5); x.lineTo(W,56.5); x.stroke();
  /* the company (right) and its price (left) */
  let y=56+34; const L=liveQ(t), px=L?L[0]:(hasPx?pts[pts.length-1][1]:null), dc=L?L[1]:(s.r&&s.r.d!=null?s.r.d:null), pS=px!=null?'$'+(px>=1000?Math.round(px).toLocaleString('en-US'):px.toFixed(2)):'', dS=dc!=null?(dc>=0?'+':'')+dc.toFixed(2)+'%':'';
  const mw=(str,font)=>{ mc.font=font; return mc.measureText(str).width; }, he=heName(t), nm0=String(he||s.co||t), rtl=/[֐-׿]/.test(nm0), wT=mw(t,'600 15px '+F)+10, room=W-2*P-(pS?mw(pS,'800 24px '+F):0)-(dS?mw(dS,'700 16px '+F)+10:0)-22;
  let fs=24, nm=nm0; while(fs>16&&mw(nm,'800 '+fs+'px '+F)+wT>room) fs--;   /* a long name: smaller letters first, then cut with … (it must not run into the price) */
  for(let b=nm0; b.length>6&&mw(nm,'800 '+fs+'px '+F)+wT>room; ){ b=b.slice(0,-1).trimEnd(); nm=b+'…'; }
  const w1=tx(nm,W-P,y,'800 '+fs+'px '+F,INK,'right',rtl?'rtl':'ltr'); tx(t,W-P-w1-10,y,'600 15px '+F,MUT,'right');
  if(he) tx(String(s.co).slice(0,48),W-P,y+22,'13px '+F,MUT,'right');
  if(pS){ const w2=tx(pS,P,y,'800 24px '+F,INK); if(dS) tx(dS,P+w2+10,y,'700 16px '+F,dc>=0?GRN:RED);
    const ld=String((LIVE&&LIVE.date)||'').split('-'), open=L&&mktOpen()&&LIVE.date===nyToday(); tx(open?'מחיר במהלך המסחר':('מחיר סגירה'+(L&&ld.length===3?` · ${+ld[2]}.${+ld[1]}`:'')),P,y+22,'12px '+F,MUT,'left','rtl'); }
  y=56+78;
  /* about the company */
  if(ABH){ x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(P,y+.5); x.lineTo(W-P,y+.5); x.stroke(); tx('על החברה',W-P,y+26,'800 16px '+F,INK,'right','rtl'); let yy=y+50;
    AP.forEach(ls=>{ ls.forEach(l=>{ tx(l,W-P,yy,AF,INK,'right','rtl'); yy+=20; }); yy+=7; }); yy-=7;
    if(facts.length){ yy+=6; fr.forEach(row=>{ let xx=W-P; row.forEach(([f,w])=>{ tx(f,xx,yy,'12px '+F,MUT,'right','rtl'); xx-=w+18; }); yy+=18; }); }
    y+=ABH; if(hasPx){ x.strokeStyle=LN; x.beginPath(); x.moveTo(P,y+.5); x.lineTo(W-P,y+.5); x.stroke(); y+=8; } }
  /* the price line */
  if(hasPx){ const vs=pts.map(z=>z[1]), mn=Math.min(...vs), mx=Math.max(...vs), n=Math.max(1,a0.length-1), cw=W-2*P-46, ch=(vs[vs.length-1]/vs[0]-1)*100, col=ch>=0?GRN:RED, f$=v=>'$'+(v>=1000?Math.round(v).toLocaleString('en-US'):v.toFixed(2));
    const X=i=>P+i/n*cw, Y=v=>y+34+8+(1-(mx>mn?(v-mn)/(mx-mn):.5))*(CH-16), stk=!!PXF[t];
    const w3=tx(stk?PXR:'YTD',W-P,y+20,'700 14px '+F,INK,'right'); const w4=tx((ch>=0?'+':'')+ch.toFixed(1)+'%',W-P-w3-8,y+20,'700 14px '+F,col,'right'); tx(`גבוה ${f$(mx)} · נמוך ${f$(mn)}`,P,y+20,'12px '+F,MUT,'left','rtl');
    x.strokeStyle=LN; x.lineWidth=1; [mn,(mn+mx)/2,mx].forEach(v=>{ const yy=Math.round(Y(v))+.5; x.beginPath(); x.setLineDash([3,3]); x.moveTo(P,yy); x.lineTo(P+cw,yy); x.stroke(); x.setLineDash([]); tx(f$(v),P+cw+6,yy+4,'11px '+F,MUT); });
    x.beginPath(); pts.forEach(([i,v],k)=>{ k?x.lineTo(X(i),Y(v)):x.moveTo(X(i),Y(v)); }); x.strokeStyle=col; x.lineWidth=1.8; x.lineJoin='round'; x.stroke();
    x.lineTo(X(pts[pts.length-1][0]),y+34+CH); x.lineTo(X(pts[0][0]),y+34+CH); x.closePath(); x.globalAlpha=.10; x.fillStyle=col; x.fill(); x.globalAlpha=1;
    const dl=d=>{ const q=String(d||'').split('-'); return q.length===3?`${+q[2]}.${+q[1]}.${q[0].slice(2)}`:''; }, d0=dl(D[pts[0][0]]), d1=dl(D[pts[pts.length-1][0]])||dl(LIVE&&LIVE.date);
    tx(d0,P,y+34+CH+16,'11px '+F,MUT); tx(d1,P+cw,y+34+CH+16,'11px '+F,MUT,'right');
    y+=34+CH+30; }
  /* quarterly figures: the charts side by side, right to left */
  if(SER.length){ x.strokeStyle=LN; x.beginPath(); x.moveTo(P,y+.5); x.lineTo(W-P,y+.5); x.stroke();
    tx('נתונים רבעוניים',W-P,y+26,'800 16px '+F,INK,'right','rtl'); tx(nq+' הרבעונים האחרונים · מקור: SEC',P,y+26,'11px '+F,MUT,'left','rtl');
    const gap=20, ns=SER.length, bw=(W-2*P-gap*(ns-1))/ns, gw=bw/nq, y0=y+44;
    SER.forEach(([title,v,c,eps],k)=>{ const bx=W-P-(k+1)*bw-k*gap, vals=v.filter(z=>z!=null), mx=Math.max(0,...vals), mn=Math.min(0,...vals), top=y0+34, hh=68-(mn<0?14:0), Yv=z=>top+(mx-z)/((mx-mn)||1)*hh, fm=z=>eps?(z<0?'-$':'$')+Math.abs(z).toFixed(2):fmtBig(z);
      tx(title,bx+bw,y0+12,'700 13px '+F,INK,'right','rtl');
      v.forEach((z,i)=>{ const cx=bx+i*gw+gw/2; tx(qLbl(QQ[i]).replace(' ',"'"),cx,y0+34+68+16,'10.5px '+F,MUT,'center'); if(z==null) return; const ya=Yv(0), yb=Yv(z), w=Math.min(36,gw*.58); x.fillStyle=z<0?RED:c; x.fillRect(cx-w/2,Math.min(ya,yb),w,Math.max(1,Math.abs(yb-ya))); tx(fm(z),cx,(z<0?Math.max(ya,yb)+12:Math.min(ya,yb)-5),'10.5px '+F,INK,'center'); });
      x.strokeStyle=LN; x.beginPath(); x.moveTo(bx,Math.round(Yv(0))+.5); x.lineTo(bx+bw,Math.round(Yv(0))+.5); x.stroke(); });
    y=y0+QB; }
  tx('מידע בלבד, לא ייעוץ השקעות · wallstreeter.co.il',W/2,H-14,'11px '+F,MUT,'center','rtl');
  cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); })().catch(rej); }); }
function spShot(t){ const pb=spShotBlob(t); let cp=null;
  try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:t},blob,!!ok,{name:t+'-overview',alt:'צילום של המניה '+t,label:'צילום המניה',title:t}))).catch(()=>ocToast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-spshot]'); if(b){ e.preventDefault(); spShot(b.dataset.spshot); } });
function briefShot(){ const pb=briefShotBlob(); let cp=null;
  try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:'market'},blob,!!ok,{name:'market-30s',alt:'צילום של השוק ב-30 שניות',label:'צילום השוק ב-30 שניות',title:'השוק ב-30 שניות'}))).catch(()=>ocToast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('#briefShot')){ e.preventDefault(); briefShot(); } });
function ocShot(box){ const pb=ocShotBlob(box); let cp=null;
  try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }   /* started inside the click, so Safari allows it */
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI(box,blob,!!ok))).catch(()=>ocToast('לא הצלחתי ליצור את הצילום.')); }
function ocShotUI(box,blob,copied,o){ o=o||{}; const old=document.querySelector('.ocshot'); if(old) old.remove(); const url=URL.createObjectURL(blob), name=(o.name||box._t)+'-'+nyToday()+'.png', file=(()=>{ try{ return new File([blob],name,{type:'image/png'}); }catch(e){ return null; } })();
  const canShare=!!(file&&navigator.canShare&&navigator.share&&(()=>{ try{ return navigator.canShare({files:[file]}); }catch(e){ return false; } })()), canCopy=!!(navigator.clipboard&&window.ClipboardItem);
  const el=document.createElement('div'); el.className='ocshot'; el.setAttribute('role','dialog'); el.setAttribute('aria-label',o.label||'צילום הגרף');
  el.innerHTML=`<div class="bx"><img src="${url}" alt="${esc(o.alt||'צילום הגרף של '+box._t)}"><div class="st">${copied?'הצילום הועתק. אפשר להדביק אותו בכל מקום.':'הצילום מוכן.'}</div><div class="bt">${canCopy?`<button data-k="c">${copied?'העתקה שוב':'העתקה'}</button>`:''}${canShare?'<button data-k="s">שיתוף / שמירה</button>':''}<a href="${url}" download="${esc(name)}">הורדה</a><button data-k="x">סגירה</button></div></div>`;
  const st=el.querySelector('.st'), close=()=>{ el.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); };
  el.addEventListener('click',e=>{ const k=e.target.dataset&&e.target.dataset.k; if(e.target===el||k==='x') return close();
    if(k==='c') navigator.clipboard.write([new ClipboardItem({'image/png':blob})]).then(()=>{ st.textContent='הצילום הועתק. אפשר להדביק אותו בכל מקום.'; },()=>{ st.textContent='הדפדפן לא אפשר להעתיק. אפשר לשתף או להוריד.'; });
    else if(k==='s') navigator.share({files:[file],title:o.title||box._t}).catch(()=>{}); });
  document.body.appendChild(el); }
/* the floating toolbar of the selected line, like a trading terminal: grip (drag it anywhere, the place is remembered), exact price (horizontal line), colour, width, style, extend to the right, alert, delete */
function ocSelBar(box){ const el=box.querySelector('.ocsel'); if(!el) return; const d=box._sel&&(OCDR[box._t]||[]).find(x=>x.id===box._sel), g=box._g;
  if(!d){ if(box._ss){ el.hidden=true; el.innerHTML=''; box._ss=''; box._pop=''; box._lock=0; } return; }
  if(box._lock){ const u=el.querySelector('.pc u'); if(u) u.style.background=d.c; return; }   /* the browser's colour picker is open: keep the toolbar's elements alive */
  const al=d.al?(d.al.on?1:2):0, fsg=(d.f||'')+'/'+(d.fo==null?'':d.fo), st=d.s||(d.al?'d':'s'), w=Math.round(d.w||1.6), sp=OCPREF.sp, pop=box._pop||'', rc=OCPREF.rc||[], sig=[d.id,d.c,fsg,d.ext,al,d.k==='h'?d.a.p:'',st,w,pop,g.W,g.H,sp?sp.x+','+sp.y:'',pop==='c'?rc.join(''):''].join('|'); if(sig===box._ss) return; box._ss=sig; el.hidden=false;
  const ln=(k,ww)=>`<svg viewBox="0 0 26 10" width="26" height="10" aria-hidden="true"><line x1="1" x2="25" y1="5" y2="5" stroke="currentColor" stroke-width="${ww||1.6}"${k==='d'?' stroke-dasharray="6 3"':k==='o'?' stroke-dasharray="1.5 3.5" stroke-linecap="round"':''}/></svg>`;
  const swb=c=>`<button data-ocsc="${c}" class="sw${c===String(d.c).toLowerCase()?' on':''}" style="background:${c}" aria-label="צבע ${c}"></button>`;
  const ph=pop==='c'?`<div class="pg">${OC_PAL.map((r,i)=>r.map(swb).join('')+(i===1?'<i class="gap"></i>':'')).join('')}</div><div class="pr">${rc.map(swb).join('')}<label class="padd" title="צבע אחר" aria-label="צבע אחר">+<input type="color" data-ocscin value="${/^#[0-9a-f]{6}$/i.test(d.c)?d.c:'#22d3ee'}"></label></div><label class="po"><span dir="rtl">שקיפות</span><input type="range" data-ocso min="10" max="100" step="5" value="${d.o||100}" aria-label="שקיפות הקו"><bdi class="pov">${d.o||100}%</bdi></label>`
    :pop==='f'?`<div class="pg">${OC_PAL.map((r,i)=>r.map(c=>`<button data-ocsf="${c}" class="sw${c===String(d.f||'').toLowerCase()?' on':''}" style="background:${c}" aria-label="מילוי ${c}"></button>`).join('')+(i===1?'<i class="gap"></i>':'')).join('')}</div><div class="pr"><button data-ocsf="" class="pnf${!d.f?' on':''}">כמו הקו</button><button data-ocsf="none" class="pnf${d.f==='none'?' on':''}">בלי מילוי</button></div><label class="po"><span dir="rtl">שקיפות המילוי</span><input type="range" data-ocsfo min="0" max="80" step="2" value="${d.fo==null?14:d.fo}" aria-label="שקיפות המילוי"><bdi class="pov">${d.fo==null?14:d.fo}%</bdi></label>`
    :pop==='w'?[1,2,3,4].map(v=>`<button data-ocsw="${v}" class="${w===v?'on':''}">${ln('s',v)}<bdi>${v}px</bdi></button>`).join('')
    :pop==='s'?[['s','רציף'],['d','מקווקו'],['o','מנוקד']].map(([k,l])=>`<button data-ocss="${k}" class="${st===k?'on':''}">${ln(k)}<span dir="rtl">${l}</span></button>`).join(''):'';
  el.innerHTML=`<span class="grip" data-ocsgrip title="גרירת התפריט"><i></i><i></i><i></i><i></i><i></i><i></i></span>`+(d.k==='h'?`<input type="number" step="0.01" min="0" data-ocsp value="${d.a.p}" aria-label="מחיר הקו" inputmode="decimal">`:'')+
    `<button data-ocspop="c" class="pc${pop==='c'?' on':''}" title="צבע הקו" aria-label="צבע הקו">${OC_I.pen}<u style="background:${d.c}"></u></button><button data-ocspop="w" class="${pop==='w'?'on':''}" title="עובי הקו" aria-label="עובי הקו"><bdi>${w}px</bdi></button><button data-ocspop="s" class="${pop==='s'?'on':''}" title="סגנון הקו" aria-label="סגנון הקו">${ln(st)}</button>`+
    (d.k==='t'?`<button data-ocsflat title="יישור: הקו נהיה אופקי, במחיר של הנקודה הראשונה" aria-label="יישור הקו לאופקי">${OC_I.ang}</button><button data-ocsext class="${d.ext?'act':''}" title="המשך הקו ימינה" aria-label="המשך הקו ימינה">${OC_I.now}</button>`:'')+
    (d.k==='q'?`<button data-ocspop="f" class="pc${pop==='f'?' on':''}" title="צבע המילוי" aria-label="צבע המילוי">${OC_I.fill}<u style="background:${d.f==='none'?'transparent':d.f||d.c}"></u></button><button data-ocstx title="טקסט בתוך המלבן" aria-label="טקסט בתוך המלבן">${OC_I.txt}</button>`:'')+
    (d.k==='p'||d.k==='r'||d.k==='v'||d.k==='q'?'':d.k==='x'?`<button data-ocstx title="עריכת הטקסט (או לחיצה כפולה על הטקסט)" aria-label="עריכת הטקסט">${OC_I.txt}</button>`:`<button data-ocsal class="${al===1?'act':''}" title="${al===1?'ביטול ההתראה':'התראה כשהמחיר חוצה את הקו'}" aria-label="התראה">${OC_I.bell}</button>`)+`<button data-ocsdel title="מחיקה (Delete)" aria-label="מחיקת הקו">${OC_I.del}</button>`+(ph?`<div class="pop pop-${pop}">${ph}</div>`:'');
  /* place: where the visitor dragged it, otherwise centred just above the volume bars */
  const P=el.parentElement, pw=P.clientWidth, pH=P.clientHeight, bw=el.offsetWidth, bh=el.offsetHeight, x=sp?sp.x*pw:g.pl+(g.W-g.pl-g.pr-bw)/2, y=sp?sp.y*pH:g.pt+g.ph-bh-10, yy=Math.max(2,Math.min(pH-bh-2,y));
  const xx=Math.max(2,Math.min(pw-bw-2,x)); el.style.left=xx+'px'; el.style.top=yy+'px';
  const pe=el.querySelector('.pop'); if(pe){ const w2=pe.offsetWidth, h2=pe.offsetHeight; pe.style.left=Math.max(2-xx,Math.min(0,pw-2-w2-xx))+'px'; el.classList.toggle('dn',el.getBoundingClientRect().top-h2<(box._full?6:70)); pe.style.transform=''; const r2=pe.getBoundingClientRect(), dy=r2.top<4?4-r2.top:r2.bottom>innerHeight-4?innerHeight-4-r2.bottom:0; if(dy) pe.style.transform='translateY('+dy+'px)'; } }   /* the popover stays inside the chart's width; it opens below the toolbar when there is no room above (sticky header) */
let OCG=null;
document.addEventListener('pointerdown',e=>{ const gp=e.target.closest&&e.target.closest('[data-ocsgrip]'); if(!gp) return; const el=gp.parentElement; e.preventDefault(); OCG={el,x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop}; try{ gp.setPointerCapture(e.pointerId); }catch(_){} });
document.addEventListener('pointermove',e=>{ if(!OCG) return; const el=OCG.el, P=el.parentElement, x=Math.max(2,Math.min(P.clientWidth-el.offsetWidth-2,OCG.l+e.clientX-OCG.x)), y=Math.max(2,Math.min(P.clientHeight-el.offsetHeight-2,OCG.t+e.clientY-OCG.y));
  el.style.left=x+'px'; el.style.top=y+'px'; OCPREF.sp={x:+(x/P.clientWidth).toFixed(3),y:+(y/P.clientHeight).toFixed(3)}; });
const ocGEnd=()=>{ if(OCG){ OCG=null; ocPrefSave(); } }; document.addEventListener('pointerup',ocGEnd); document.addEventListener('pointercancel',ocGEnd);
const ocDate=(box,d)=>box._tf==='M'?d.slice(5,7)+'/'+d.slice(0,4):String(d).split('-').reverse().map(Number).join('.');
/* the figures row above the chart is always there: the bar under the pointer, otherwise the latest one. The % is the change from the previous bar's close */
function ocInfo(box,x){ const el=box.querySelector('.ocI'), A=box._A; if(!el||!A||!A.length) return; if(!x) x={...A[A.length-1],a:A.length-1};
  const pv=x.a>0?A[x.a-1].c:x.o, pc=(x.c/pv-1)*100, f=v=>v>=1000?v.toLocaleString('en-US',{maximumFractionDigits:2}):v.toFixed(2), vol=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(1)+'M':Math.round(v/1e3)+'K', EX=box._ex, vm=box._vm, lt=document.documentElement.classList.contains('light'), ik=c=>lt&&/^#[0-9a-f]{6}$/i.test(c||'')?ocMix(c,'#000000',.52):c;   /* light theme: the coloured figures are darkened so they stay readable on a white page */
  el.innerHTML=`<b>${ocDate(box,x.d)}</b><span>O ${f(x.o)}</span><span>H ${f(x.h)}</span><span>L ${f(x.l)}</span><span>C ${f(x.c)}</span><span class="${pc>=0?'up':'down'}">${pc>=0?'+':''}${pc.toFixed(2)}%</span>${x.v?`<span>Vol ${vol(x.v)}</span>`:''}${vm&&vm[x.a]!=null?`<span style="color:${ik(OCPREF.vma.c)}">VMA${OCPREF.vma.n} ${vol(vm[x.a])}</span>`:''}${(box._mas||[]).map(m=>m.v[x.a]!=null?`<span style="color:${ik(m.c)}">${m.k==='e'?'EMA':'MA'}${m.n}${m.u&&m.u!=='D'?m.u:''} ${f(m.v[x.a])}</span>`:'').join('')}${EX?`<span style="color:${ik(EX.k==='pre'?OC_PRE:'#60a5fa')}">${EX.k==='pre'?'Pre':'After'} ${f(EX.v[0])} ${EX.v[1]>=0?'+':''}${EX.v[1].toFixed(2)}%</span>`:''}${box._cm?`<span style="color:${ik(OC_CMC)}" title="השינוי בטווח שעל המסך">${esc(box._t)} ${box._cm.a>=0?'+':''}${box._cm.a.toFixed(1)}% vs ${esc(box._cm.s)} ${box._cm.b>=0?'+':''}${box._cm.b.toFixed(1)}%</span>`:''}`; }
/* time left in today's regular session (9:30-16:00 New York; NYSE holidays and 13:00 early closes 2026-2027) */
const NYSE_OFF=['2026-11-26','2026-12-25','2027-01-01','2027-01-18','2027-02-15','2027-03-26','2027-05-31','2027-06-18','2027-07-05','2027-09-06','2027-11-25','2027-12-24'], NYSE_HALF=['2026-11-27','2026-12-24','2027-11-26'];
function ocClock(){ const els=document.querySelectorAll('.ocCl'); if(!els.length) return; const ny=nyNow(), dow=ny.getDay(), m=ny.getHours()*60+ny.getMinutes(), td=nyToday(), wk=dow>=1&&dow<=5&&!NYSE_OFF.includes(td), end=NYSE_HALF.includes(td)?780:960;
  const hm=v=>Math.floor(v/60)+':'+String(v%60).padStart(2,'0');
  els.forEach(el=>{
    if(wk&&m>=570&&m<end){ el.className='occl ocCl open'; el.innerHTML=`<i></i>נשארו <bdi>${hm(end-m)}</bdi><span class="lg"> שעות למסחר</span>`; el.title=`המסחר הרגיל נסגר ב-${ilTime(end/60|0,end%60)} שעון ישראל`; }
    else if(wk&&m<570){ el.className='occl ocCl'; el.innerHTML=`<span class="lg">המסחר </span>נפתח בעוד <bdi>${hm(570-m)}</bdi><span class="lg"> שעות</span>`; el.title=`המסחר הרגיל נפתח ב-${ilTime(9,30)} שעון ישראל`; }
    else { el.className='occl ocCl'; el.textContent=''; el.title=''; }   /* closed: no pill (the page already says the data is as of the close) */
    el.hidden=!el.textContent; }); }
setInterval(()=>{ try{ ocClock(); }catch(e){} },30000);
/* crosshair: stays where the pointer is, also while the chart is redrawn (dragging, drawing a line, live refresh) */
function ocCross(box){ const svg=box.querySelector('.ocS'), g=box._g, V=box._V, C=svg&&svg.querySelector('.ocC'), hv=box._hv; if(!g||!V||!C||!hv) return; const S=c=>svg.querySelector('.'+c);
  const kf=(hv.xx-g.pl)/g.cw-.5, x=V.find(c=>Math.abs(c.k-kf)<=.5), inV=g.vh>0&&hv.yy>g.H-g.pb-g.vh-4, yc=Math.max(g.pt,Math.min(inV?g.H-g.pb:g.pt+g.ph,hv.yy)), pv=ocVy(g,yc), vv=inV?Math.max(0,(g.H-g.pb-yc)/g.vh*g.vmx):0, vf=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(v>=1e7?1:2)+'M':v>=1e3?Math.round(v/1e3)+'K':String(Math.round(v));   /* over the volume strip the crosshair reads volume, not price */
  C.style.display=''; const cx=x?g.pl+g.cw*(x.k+.5):Math.min(hv.xx,g.W-g.pr), sn=(v,o)=>g.dpr?+((Math.round((v+o)*g.dpr-g.gn/2)+g.gn/2)/g.dpr-o).toFixed(3):v, sx=sn(cx,g.ox), sy=sn(yc,g.oy);   /* the two hairlines on the pixel grid, like the candles */
  S('ocX').setAttribute('x1',sx); S('ocX').setAttribute('x2',sx);
  S('ocY').setAttribute('y1',sy); S('ocY').setAttribute('y2',sy); S('ocB').setAttribute('y',yc-9); S('ocT').setAttribute('y',yc+4); S('ocT').textContent=inV?vf(vv):ocP(pv);
  if(!x){ S('ocDT').textContent=''; S('ocDB').setAttribute('width',0); ocInfo(box); return; } S('ocDB').setAttribute('width',68);
  const tx=Math.max(g.pl+34,Math.min(g.W-g.pr-34,cx)); S('ocDB').setAttribute('x',tx-34); S('ocDT').setAttribute('x',tx); S('ocDT').textContent=ocDate(box,x.d);
  ocInfo(box,x); }
function ocHover(e){ if(e.pointerType==='touch') return;   /* touch: the crosshair comes only with a long press (the hold in the pan handler) */
  const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg) return; const box=ocBox(svg), g=box&&box._g; if(!g) return;
  const r=svg.getBoundingClientRect(); box._hv={xx:(e.clientX-r.left)/r.width*g.W,yy:(e.clientY-r.top)/r.height*g.H}; if(e.pointerType!=='touch') OCHB=box; ocCross(box); }
document.addEventListener('pointermove',ocHover);
/* touch: two fingers = pinch zoom of the time axis, around the point between them */
const OCP=new Map(); let PIN=null;
document.addEventListener('pointerdown',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg||e.pointerType!=='touch') return; OCP.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(OCP.size===2){ const box=ocBox(svg), g=box&&box._g; if(!g) return; ocKinStop(box); if(box._pend){ box._pend=null; OCPEND=null; } ocEnd(); const [a,b]=[...OCP.values()], r=svg.getBoundingClientRect(), mid=((a.x+b.x)/2-r.left)/r.width*g.W;
    PIN={box,d:Math.hypot(a.x-b.x,a.y-b.y)||1,n:box._n,off:box._off||0,f:Math.max(0,Math.min(1,(mid-g.pl)/(g.W-g.pl-g.pr))),v:false,lo:g.lo,hi:g.hi}; } });   /* a pinch always zooms the time axis, at any finger angle (the price scale: drag the price axis) */
document.addEventListener('pointermove',e=>{ if(!OCP.has(e.pointerId)) return; OCP.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(!PIN||OCP.size<2) return;
  const box=PIN.box, [a,b]=[...OCP.values()], d=Math.hypot(a.x-b.x,a.y-b.y)||1; if(PIN.v){ const c=(PIN.lo+PIN.hi)/2, h=(PIN.hi-PIN.lo)/2*PIN.d/d; box._y=[c-h,c+h]; ocReq(box); return; }
  const L=box._L, ci=(L-PIN.n-PIN.off)+PIN.f*PIN.n, nn=Math.max(box._min||15,Math.min(ocMaxN(L,box),PIN.n*PIN.d/d));
  box._n=nn; box._off=ocClamp(box,L-nn-(ci-PIN.f*nn)); box._uz=1; ocReq(box); });
const ocPinEnd=e=>{ OCP.delete(e.pointerId); if(OCP.size<2) PIN=null; };
document.addEventListener('pointerup',ocPinEnd); document.addEventListener('pointercancel',ocPinEnd);
let OCXT=0; const ocXOff=e=>{ if(e.pointerType!=='touch') return; clearTimeout(OCXT); OCXT=setTimeout(()=>{ document.querySelectorAll('.ocbox').forEach(b=>{ if(!b._hv||(OCD&&OCD.box===b)) return; b._hv=null; const c=b.querySelector('.ocS .ocC'); if(c) c.style.display='none'; ocInfo(b); }); },500); };   /* the figures stay readable for a moment, then the chart is clean again */
document.addEventListener('pointerup',ocXOff); document.addEventListener('pointercancel',ocXOff); document.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch') clearTimeout(OCXT); },true);
window.addEventListener('resize',()=>ocEach(ocDraw));
document.addEventListener('pointerleave',e=>{ if(e.pointerType==='touch') return; const s=e.target; if(s&&s.classList&&s.classList.contains('ocS')){ const b=ocBox(s); if(b){ if(OCD&&OCD.box===b) return; b._hv=null; if(OCHB===b) OCHB=null; const c=s.querySelector('.ocC'); if(c) c.style.display='none'; ocInfo(b); } } },true);
/* toolbar, tools, the selected line's bar, the alerts panel */
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-ocau],[data-ocnow],[data-octf],[data-octy],[data-ocbig],[data-ocshot],[data-ocstp],[data-ocbg],[data-ocseg],[data-ocstrst],[data-octool],[data-ochide],[data-ocdelall],[data-ocundo],[data-ocalp],[data-ocspop],[data-ocsc],[data-ocsf],[data-ocsw],[data-ocss],[data-ocsflat],[data-ocsext],[data-ocsal],[data-ocstx],[data-ocsdel],[data-ocaadd],[data-ocadel],[data-ocarm],[data-ocanote],[data-oclg],[data-ocmg],[data-ocrg],[data-occmp],[data-occs],[data-occx],[data-occadd]'); if(!c) return; const box=ocBox(c); if(!box||!box._g) return;
  const ds=c.dataset, t=box._t, L=OCDR[t]||[], sel=()=>L.find(x=>x.id===box._sel);
  if(ds.oclg!=null){ OCPREF.lg=OCPREF.lg?0:1; ocPrefSave(); ocEach(b=>{ b._y=null; ocDraw(b); }); return; }   /* the price scale starts over: a manual linear range does not fit a log axis */
  else if(ds.ocmg!=null){ OCPREF.mg=OCPREF.mg?0:1; ocPrefSave(); ocEach(ocDraw); return; }

  else if(ds.ocrg!=null){ ocKinStop(box); const tfd=OC_TF[box._tf||'D'][1]; box._n=ds.ocrg==='all'?box._L:Math.max(box._min||15,Math.min(box._L,Math.ceil(+ds.ocrg/tfd))); box._off=0; box._y=null; box._uz=1; }   /* a time span on the screen, ending at the last bar */
  else if(ds.occmp!=null){ const p=box.querySelector('.ocCmP'); p.hidden=!p.hidden; if(!p.hidden){ ocPanels(box,'.ocCmP'); ocCmPanel(box); ocFloat(box,p); } return; }
  else if(ds.occs!=null){ ocCmpSet(box,OCPREF.cmp===ds.occs?'':ds.occs); return; }
  else if(ds.occx!=null){ ocCmpSet(box,''); return; }
  else if(ds.occadd!=null){ const i=box.querySelector('.ocCin'); if(!i.value.trim()){ i.focus(); return; } ocCmpSet(box,i.value); return; }
  else if(ds.ocau!=null) box._y=null;
  else if(ds.ocnow!=null){ box._off=0; box._y=null; }
  else if(ds.octf!=null){ ocKinStop(box); box._ms=null; const o=OC_TF[box._tf||'D'][1], n=OC_TF[ds.octf][1]; box._n=Math.round(box._n*o/n); box._off=(box._off||0)*o/n; box._y=null; box._tf=ds.octf; box._pend=null; }   /* same time span, other bar size */
  else if(ds.octy!=null){ OCPREF.ty=ds.octy; ocPrefSave(); ocEach(ocDraw); return; }
  else if(ds.ocbig!=null){ ocBig(box,!box._big); return; }
  else if(ds.octool!=null){ box._tool=box._tool===ds.octool?'':ds.octool; box._pend=null; box._sel=null; box._ms=null; if(box._tool) box._hide=0; if(box._tool==='a') ocAskNote(); }
  else if(ds.ochide!=null) { box._hide=!box._hide; box._sel=null; }
  else if(ds.ocdelall!=null){ if(!L.length) return; const n=L.length; ocSnap(t); delete OCDR[t]; box._sel=null; ocDrSave(); ocAlRefresh(); ocEach(ocDraw); ocToast('נמחקו '+n+' קווים והתראות של '+esc(t)+'. אפשר להחזיר בחץ הביטול שבכלי הגרף.'); return; }   /* no blocking question: the undo button brings them back */
  else if(ds.ocundo!=null){ ocUndo(box); return; }
  else if(ds.ocalp!=null){ const p=box.querySelector('.ocAlP'); p.hidden=!p.hidden; if(!p.hidden){ ocPanels(box,'.ocAlP'); ocAlPanel(box); } return; }
  else if(ds.ocstp!=null){ const p=box.querySelector('.ocStP'); p.hidden=!p.hidden; if(!p.hidden){ ocPanels(box,'.ocStP'); ocStPanel(box); ocFloat(box,p); } return; }
  else if(ds.ocshot!=null){ ocShot(box); return; }
  else if(ds.ocbg!=null){ OCPREF.bg=ds.ocbg; ocPrefSave(); ocEach(ocDraw); ocStPanel(box); return; }
  else if(ds.ocseg!=null){ const v=+ds.v, k=ds.ocseg; OCPREF[k]=v?1:0; if(v) OCPREF[k==='wm'?'wmw':k+'n']=v; ocPrefSave(); ocEach(ocDraw); ocStPanel(box); return; }   /* 0 = off, 1-3 = on with that weight / density */
  else if(ds.ocstrst!=null){ Object.assign(OCPREF,OC_LOOK); ocPrefSave(); ocEach(ocDraw); ocStPanel(box); return; }
  else if(ds.ocspop!=null) box._pop=box._pop===ds.ocspop?'':ds.ocspop;
  else if(ds.ocsf!=null){ const d=sel(); if(d){ if(ds.ocsf) d.f=ds.ocsf; else delete d.f; ocDrSave(); } }   /* fill: a colour, "none", or empty = the border's colour */
  else if(ds.ocsc!=null||ds.ocsw!=null||ds.ocss!=null){ const d=sel(); if(d){ if(ds.ocsc!=null){ d.c=ds.ocsc; ocRecent(d.c); } else { if(ds.ocsw!=null) d.w=+ds.ocsw; else d.s=ds.ocss; box._pop=''; } ocStyKeep(d); ocDrSave(); ocAlRefresh(); } }   /* the colour popover stays open (opacity is next to it) */
  else if(ds.ocsflat!=null){ const d=sel(); if(d&&d.b){ d.b.p=d.a.p; if(d.al&&d.al.on) ocArm(t,d); ocDrSave(); ocAlRefresh(); } }
  else if(ds.ocsext!=null){ const d=sel(); if(d){ d.ext=d.ext?0:1; if(!d.ext&&d.al) delete d.al; ocDrSave(); ocAlRefresh(); } }
  else if(ds.ocsal!=null){ const d=sel(); if(d){ if(d.al&&d.al.on) delete d.al; else { ocArm(t,d); ocAskNote(); } ocDrSave(); ocAlRefresh(); } }
  else if(ds.ocstx!=null){ const d=sel(); if(d&&(d.k==='x'||d.k==='q')) ocTxtEdit(box,d); return; }
  else if(ds.ocsdel!=null){ if(box._sel) ocDelDr(box,box._sel); return; }
  else if(ds.ocaadd!=null){ const i=box.querySelector('.ocAin'), v=+i.value; if(!(v>0)){ i.focus(); return; } ocAddH(box,v,true); box._sel=null; }
  else if(ds.ocadel!=null){ ocDelDr(box,ds.ocadel); return; }
  else if(ds.ocarm!=null){ const d=L.find(x=>x.id===ds.ocarm); if(d){ ocArm(t,d); ocAskNote(); ocDrSave(); ocAlRefresh(); } }
  else if(ds.ocanote!=null){ ocAskNote(); return; }
  ocDraw(box); });
document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('ocAin')){ const b=ocBox(e.target), btn=b&&b.querySelector('[data-ocaadd]'); if(btn) btn.click(); }
  if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('ocCin')){ const b=ocBox(e.target), btn=b&&b.querySelector('[data-occadd]'); if(btn) btn.click(); } });
document.addEventListener('change',e=>{ const ds=e.target.dataset; if(!ds) return;
  if(ds.ocbgin!=null){ const b=ocBox(e.target); if(b) ocStPanel(b); return; }
  if(ds.ocsfo!=null){ const box=ocBox(e.target); if(box){ box._lock=0; ocDrSave(); ocDraw(box); } return; }
  if(ds.ocso!=null||ds.ocscin!=null){ const box=ocBox(e.target), d=box&&(OCDR[box._t]||[]).find(x=>x.id===box._sel); if(!box) return; box._lock=0; if(d){ if(ds.ocscin!=null){ d.c=e.target.value; ocRecent(d.c); } ocStyKeep(d); ocDrSave(); ocAlRefresh(); } ocDraw(box); return; }
  if(ds.oc==='v'){ OCPREF.v=e.target.checked?1:0; ocPrefSave(); document.querySelectorAll('.ocbox [data-oc="v"]').forEach(i=>{ i.checked=!!OCPREF.v; }); ocEach(ocDraw); }
  else if(ds.ocsp!=null){ const box=ocBox(e.target), d=box&&(OCDR[box._t]||[]).find(x=>x.id===box._sel), v=+e.target.value; if(d&&v>0){ d.a.p=+v.toFixed(v>=1?2:4); if(d.al&&d.al.on) ocArm(box._t,d); ocDrSave(); ocAlRefresh(); ocDraw(box); } } });
const ocMaAll=()=>{ ocMaSave(); document.querySelectorAll('.ocbox').forEach(b=>{ if(!b._g) return; ocMaChips(b); }); ocEach(ocDraw); };
document.addEventListener('input',e=>{ const ds=e.target.dataset; if(!ds) return;
  if(ds.ocsel){ const v=+e.target.value, k=ds.ocsel; OCPREF[k]=v?1:0; if(v) OCPREF[k==='wm'?'wmw':k+'n']=v; ocPrefSave(); ocEach(ocDraw); const b0=e.target.closest('.ocbox'); if(b0&&k==='wm') ocStPanel(b0); return; }
  if(ds.ocst||ds.ocbgin!=null){ if(ds.ocbgin!=null) OCPREF.bg=e.target.value; else if(ds.ocst==='wmo') OCPREF.wmo=+e.target.value; else if(['cu','cd','lc','bu','bd'].includes(ds.ocst)) OCPREF[ds.ocst]=e.target.value; else if(ds.ocst==='lw'){ const v=+e.target.value; if(!(v>=.5&&v<=8)) return; OCPREF.lw=v; } else OCPREF[ds.ocst]=e.target.checked?1:0; ocPrefSave(); ocEach(ocDraw); return; }
  if(ds.ocsfo!=null){ const box=ocBox(e.target), d=box&&(OCDR[box._t]||[]).find(x=>x.id===box._sel); if(!d) return; d.fo=+e.target.value; const v=e.target.parentElement.querySelector('.pov'); if(v) v.textContent=d.fo+'%'; box._lock=1; ocDraw(box); return; }
  if(ds.ocso!=null||ds.ocscin!=null){ const box=ocBox(e.target), d=box&&(OCDR[box._t]||[]).find(x=>x.id===box._sel); if(!d) return;
    if(ds.ocso!=null){ d.o=+e.target.value; const v=e.target.parentElement.querySelector('.pov'); if(v) v.textContent=d.o+'%'; } else { d.c=e.target.value; box._lock=1; }
    ocDraw(box); return; }
  if(ds.ocvm){ const vm=OCPREF.vma, k=ds.ocvm; if(k==='on'){ vm.on=e.target.checked?1:0; if(vm.on&&!OCPREF.v){ OCPREF.v=1; document.querySelectorAll('.ocbox [data-oc="v"]').forEach(i=>{ i.checked=true; }); } } else if(k==='c') vm.c=e.target.value; else { const v=Math.round(+e.target.value); if(!(v>=2&&v<=300)) return; vm.n=v; } ocPrefSave(); ocEach(ocDraw); return; }
  const k=ds.ocm; if(!k) return; const row=e.target.closest('.mar'), m=OCMA[+row.dataset.i]; if(!m) return;
  if(k==='on') m.on=e.target.checked?1:0; else if(k==='c') m.c=e.target.value; else if(k==='u'||k==='k') m[k]=e.target.value; else if(k==='n'){ const v=Math.round(+e.target.value); if(!(v>=2&&v<=700)) return; m.n=v; }
  else if(k==='o'){ const v=Math.round(+e.target.value); if(!(v>=1&&v<=100)) return; m.o=v; }
  else if(k==='w'){ const v=Math.round(+e.target.value*10)/10; if(!(v>=0.3&&v<=10)) return; m.w=v; }
  else m[k]=+e.target.value;
  ocMaAll(); });
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-ocmt],[data-ocmset],[data-ocmadd],[data-ocmdel]'); if(!c) return; const box=ocBox(c); if(!box) return; const p=box.querySelector('.ocMaP');
  if(c.dataset.ocmset!=null){ p.hidden=!p.hidden; if(!p.hidden){ ocPanels(box,'.ocMaP'); ocMaPanel(box); ocFloat(box,p); } return; }
  if(c.dataset.ocmt!=null){ const m=OCMA[+c.dataset.ocmt]; if(m) m.on=m.on?0:1; }
  else if(c.dataset.ocmadd!=null){ if(OCMA.length>=12) return; const used=new Set(OCMA.map(m=>m.n)), n=[20,50,100,150,200,10,30].find(v=>!used.has(v))||21; OCMA.push({n,c:OCMA_PAL.find(x=>!OCMA.some(m=>m.c===x))||OCMA_PAL[OCMA.length%OCMA_PAL.length],o:100,w:1.5,on:1,u:'D',k:'s'}); }
  else if(c.dataset.ocmdel!=null){ OCMA.splice(+c.closest('.mar').dataset.i,1); }
  ocMaAll(); if(!p.hidden) ocMaPanel(box); });
function spNewsItem(n){ return `<a class="spn" href="${esc(n.url||'#page/news')}" target="_blank" rel="noopener"><span class="d">${esc((n.date||'').split('-').reverse().join('.'))}</span><b>${esc(n.title)}</b><small>${esc(n.body||'')}</small><span class="src">${esc(n.src||'')}</span></a>`; }
/* TradingView chart: only on the crypto pages (24/7 market, live; our own chart has daily bars from the nightly run) */
function tvSym(s){ return s.tv || (s.ex?s.ex+':':'')+s.t.replace('-','.'); }
function drawChart(s,iv,box){
  if(!box) return; box.innerHTML='';
  const len = iv==='W' ? 40 : 200, len2 = iv==='W' ? 10 : 50;   // weekly candles: 40 ≈ 200 trading days, 10 ≈ 50; the 200 is exponential so it gets its own colour
  // tv.js (TradingView's free chart widget) accepts indicator inputs, so the moving average gets length 200 / 40
  const id='tvc'+Date.now(); box.innerHTML=`<div id="${id}" style="height:100%"></div>`;
  loadTvJs().then(()=>{ if(!document.getElementById(id)) return;
    new TradingView.widget({container_id:id,autosize:true,symbol:tvSym(s),interval:iv,style:'1',timezone:'Asia/Jerusalem',theme:document.documentElement.classList.contains('light')?'light':'dark',locale:'he_IL',
      enable_publishing:false,allow_symbol_change:false,hide_side_toolbar:true,withdateranges:true,save_image:false,details:false,calendar:false,
      toolbar_bg:document.documentElement.classList.contains('light')?'#ffffff':'#0c0d10',backgroundColor:document.documentElement.classList.contains('light')?'rgba(255,255,255,1)':'rgba(12,13,16,1)',
      studies:[{id:'MASimple@tv-basicstudies',inputs:{length:len2},styles:{plot:{color:'#58a6ff',linewidth:2}},overrides:{'plot.color':'#58a6ff','plot.linewidth':2}},{id:'MAExp@tv-basicstudies',inputs:{length:len},styles:{plot:{color:'#f5b942',linewidth:2}},overrides:{'plot.color':'#f5b942','plot.linewidth':2}}],
      studies_overrides:{'moving average.ma.color':'#58a6ff','moving average.ma.linewidth':2,'moving average.plot.color':'#58a6ff','moving average.plot.linewidth':2,'moving average.plot.linestyle':2,'moving average.ma.linestyle':2,'moving average exponential.plot.color':'#f5b942','moving average exponential.plot.linewidth':2,'moving average exponential.ema.color':'#f5b942','Moving Average Exponential.plot.color':'#f5b942','moving average exponential.plot.color.0':'#f5b942'}});
  }).catch(()=>{ box.innerHTML='<div class="empty">הגרף לא נטען. נסו לרענן את העמוד.</div>'; });
}
let tvJsP=null;
function loadTvJs(){ if(window.TradingView&&TradingView.widget) return Promise.resolve(); if(tvJsP) return tvJsP;
  tvJsP=new Promise((ok,no)=>{ const sc=document.createElement('script'); sc.src='https://s3.tradingview.com/tv.js'; sc.async=true; sc.onload=ok; sc.onerror=()=>{ tvJsP=null; no(); }; document.head.appendChild(sc); });
  return tvJsP; }
function spTab(k){
  const body=$('spBody'), t=body.dataset.t, s=stockIndex()[t]; if(!s&&!body.dataset.etf) return;
  SPT=k;
  body.querySelectorAll('.sptabs button[data-st]').forEach(b=>{ const on=b.dataset.st===k; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); });
  body.querySelectorAll('.sptab').forEach(p=>p.classList.toggle('on',p.dataset.st===k));
  if(k!=='ov'&&k!=='hd'&&gateOn()&&!accOn()){ const pn=body.querySelector('.sptab.on'); if(pn) gateBox(pn,{ch:'הגרף המלא',rp:'הדוחות של המניה',nw:'כל החדשות של המניה'}[k]||'הלשונית הזו'); return; }
  const done=body.dataset.loaded||'';
  if(k==='ch' && !done.includes('ch')){ body.dataset.loaded=done+'ch'; const cd=$('ownCd'); if(cd) cd._ma=(IDX_PG[t]||{}).pc&&!stockIndex()[t]?S5_MA:null; ocMount(cd,t); }
  if(k==='rp' && !done.includes('rp')){ body.dataset.loaded=(body.dataset.loaded||'')+'rp'; loadFund(t); try{ renderStkSnap(t); }catch(e){} }
  const st=body.querySelector('.spstick'), pn=body.querySelector('.sptab.on');
  if(st&&pn){ const navh=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--navh'))||0, y=pn.getBoundingClientRect().top+window.scrollY-navh-st.offsetHeight-14; if(window.scrollY>y) window.scrollTo(0,Math.max(0,y)); }
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('.sptabs button[data-st]'); if(b){ spTab(b.dataset.st); return; }
  const g=e.target.closest&&e.target.closest('[data-goto]'); if(g){ e.preventDefault(); spTab(g.dataset.goto); return; }
  const r=e.target.closest&&e.target.closest('[data-rq]'); if(r){ $('q').value=r.dataset.rq; renderEarn(); }
});

document.addEventListener('click',e=>{ const tr=e.target.closest('tr.rowlink'); if(tr&&!e.target.closest('a')&&!e.target.closest('button')) qvFrom(tr,'tr.rowlink',x=>x.dataset.t); });

/* ---------- leaders page: volume breakouts (live), RS-line highs, new RS 90+, top stocks of the top industries ---------- */
let LDOPEN={vb:true};
async function renderLeaders(){
  const box=$('ldBox'); if(!box) return;
  if(!STK_OK){ box.innerHTML=skRows(8,44); await loadStocks(); }
  const ix=stockIndex(), X=((THEMES||{}).x||{}).lead||{}, dm2=d=>{ const p=String(d||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}`:''; };
  const nm=t=>((ix[t]||{}).co||'').replace(/,? (Inc|Corp|Corporation|Ltd|plc|Holdings?|Group|Company|Co)\.?$/i,'');
  const rsOf=t=>((ix[t]||{}).r||{}).rs, ytd=t=>((ix[t]||{}).r||{}).ytd;
  const cell=(v,d,c)=>`<span class="num ${c||(v==null?'':v>=0?'up':'down')}">${v==null?'—':(typeof v==='number'?pct(v,d):v)}</span>`;
  const rowh=(t,cols)=>`<a class="ldr" href="#stock/${encodeURIComponent(t)}"><span class="ldt"><b>${esc(t)}</b><small>${esc(nm(t))}</small></span>${cols.join('')}</a>`;
  const block=(id,title,sub,head,rows,empty)=>`<div class="ldb${LDOPEN[id]?' open':''}" data-ld="${id}"><button class="ldh"><b>${title}</b><span class="ldn">${rows.length}</span><small>${sub}</small></button>
    <div class="ldl">${rows.length?`<div class="ldr hd"><span>מניה</span>${head.map(h=>`<span>${h}</span>`).join('')}</div>${rows.join('')}`:`<p class="empty">${empty}</p>`}</div></div>`;
  /* 1. volume breakouts today */
  const VB=(LIVE&&LIVE.vb)||{}, vbd=LIVE&&LIVE.date;
  const vb=Object.entries(VB).filter(([t])=>ix[t]).sort((a,b)=>b[1][1]-a[1][1]).map(([t,[c,r]])=>rowh(t,[cell(c,1),`<span class="num">×${r}</span>`,cell(rsOf(t),0,'flat').replace(/[+%]/g,'')]));
  /* 2. RS line at a 52-week high */
  const rsl=(X.rsl||[]).filter(([t])=>ix[t]).map(([t,off])=>rowh(t,[`<span class="num ${off<-0.5?'':'up'}">${off<-0.5?pct(off,1):'בשיא'}</span>`,off<-0.5?'<span class="ldtag">לפני המחיר</span>':'<span></span>',`<span class="num">${rsOf(t)??'—'}</span>`]));
  /* 3. RS rating crossed 90 this week */
  const nl=(X.newl||[]).filter(([t])=>ix[t]).map(([t,old])=>rowh(t,[`<span class="num">${old}</span>`,`<span class="num up">${rsOf(t)??'—'}</span>`,cell(ytd(t),0)]));
  /* 4. top 3 stocks (by RS) of the 10 strongest industries (by RS) */
  const rows=((THEMES||{}).rows||[]).filter(r=>r.rs!=null&&((THEMES.stocks||{})[r.en]||[]).length>=3).sort((a,b)=>b.rs-a.rs).slice(0,10);
  const ti=rows.map(r=>{ const st=((THEMES.stocks||{})[r.en]||[]).map(x=>x[0]).filter(t=>rsOf(t)!=null).sort((a,b)=>rsOf(b)-rsOf(a)).slice(0,3);
    return `<div class="ldi"><a class="ldih" href="#ind/${encodeURIComponent(r.en)}"><b><bdi>${esc(r.en)}</bdi></b><small>${esc(r.name||'')}</small><span class="num">RS ${r.rs}</span></a>${st.map(t=>rowh(t,[`<span class="num">${rsOf(t)}</span>`,cell(ytd(t),0)])).join('')}</div>`; });
  /* the week in short: last 5 sessions */
  const IX=((THEMES||{}).x||{}).ind||{}, mvI=Object.entries(IX).filter(([,v])=>typeof v.rk==='number'&&v.rk).sort((a,b)=>b[1].rk-a[1].rk);
  const li=(t,v,c)=>`<li><a href="#stock/${encodeURIComponent(t)}"><bdi>${esc(t)}</bdi></a><span class="${c||''}">${v}</span></li>`;
  const wk=`<div class="ldwk"><div class="ldwh"><b>השבוע בקצרה</b><small>5 ימי המסחר האחרונים${X.asOf?' · עד '+dm2(X.asOf):''}</small></div><div class="ldwg">
    <div><small>נכנסו לטופ ה-RS (90+)</small><ul>${(X.newl||[]).filter(([t])=>ix[t]).slice(0,5).map(([t,o])=>li(t,`${o} ← ${rsOf(t)??'—'}`,'up')).join('')||'<li class="mu">אין</li>'}</ul></div>
    <div><small>יצאו מטופ ה-RS</small><ul>${(X.outl||[]).filter(([t])=>ix[t]).slice(0,5).map(([t,o,n])=>li(t,`${o} ← ${n}`,'down')).join('')||'<li class="mu">אין</li>'}</ul></div>
    <div><small>קו RS הגיע לשיא שנתי</small><ul>${(X.rslNew||[]).filter(t=>ix[t]).slice(0,5).map(t=>{ const o=((X.rsl||[]).find(x=>x[0]===t)||[])[1]; return li(t,o!=null&&o<-0.5?'לפני המחיר':'יחד עם המחיר','mu'); }).join('')||'<li class="mu">אין</li>'}</ul></div>
    <div><small>תעשיות שעלו בדירוג</small><ul>${mvI.slice(0,3).map(([e,v])=>`<li><a href="#ind/${encodeURIComponent(e)}"><bdi>${esc(e)}</bdi></a><span class="up num">+${v.rk}</span></li>`).join('')||'<li class="mu">אין</li>'}</ul></div>
  </div></div>`;
  box.innerHTML=wk+
    block('vb','פריצות עם נפח',`עלו 4% ומעלה היום, בנפח של פי 2 לפחות מהממוצע (3 חודשים)${vbd?' · '+dm2(vbd):''}`,['שינוי','נפח','RS'],vb,'אין כרגע מניות שעומדות בתנאים. הרשימה מתעדכנת בזמן המסחר.')+
    block('rsl','קו RS בשיא של 52 שבועות',`היחס בין מחיר המניה ל-S&P 500 בשיא שנתי${X.asOf?' · סגירת '+dm2(X.asOf):''}`,['מהשיא במחיר','','RS'],rsl,'אין מניות ברשימה.')+
    block('newl','נכנסו לטופ ה-RS השבוע','דירוג RS עבר את 90 ב-5 ימי המסחר האחרונים',['RS לפני שבוע','RS היום','YTD'],nl,'אין מניות חדשות השבוע.')+
    `<div class="ldb${LDOPEN.ti?' open':''}" data-ld="ti"><button class="ldh"><b>המובילות בתעשיות החזקות</b><span class="ldn">${rows.length}</span><small>10 התעשיות עם ה-RS הגבוה, ו-3 המניות עם ה-RS הגבוה בכל אחת</small></button><div class="ldl"><div class="ldr hd"><span>מניה</span><span>RS</span><span>מתחילת השנה</span></div>${ti.join('')}</div></div>`;
  box.onclick=e=>{ const h=e.target.closest('.ldh'); if(!h) return; const b=h.parentElement; b.classList.toggle('open'); LDOPEN[b.dataset.ld]=b.classList.contains('open'); };
}
/* ---------- compare tool: up to 4 series, % from the first day of the period ---------- */
const CMP_COL=['#58a6ff','#f0883e','#bc8cff','#8b949e'];
let CMPT=[], CMPP=0;
function cmpDefault(t,s){ const he=SEC_HE[s&&s.sec]||'', r=((SECTORS||{}).rows||[]).find(x=>x.name===he); return [t, r&&r.t, 'SPY'].filter(Boolean).join(','); }
function cmpName(t){ if(t==='SPY') return 'S&P 500'; const r=((SECTORS||{}).rows||[]).find(x=>x.t===t); return r?`${t} · ${r.name}`:t; }
function cmpKind(t){ return t==='SPY'?'spy':((SECTORS||{}).rows||[]).some(x=>x.t===t)?'etf':'stk'; }
async function cmpSeries(t,long){
  const k=cmpKind(t), S=SECTORS||{}, F=(FALLBACK.sectors||{});
  let D, a;
  /* 1Y / 5Y: the 5-year daily closes (stocks, sector ETFs and SPY), plus the newest days (and the live point) from the short series */
  if(long){ const [j,sh]=await Promise.all([ocEnsure(t),cmpSeries(t,false)]); if(!j||!j.d||!j.c) return sh; D=[...j.d]; a=[...j.c]; if(sh){ const ld=D[D.length-1]; sh.D.forEach((d,i)=>{ if(d>ld){ D.push(d); a.push(sh.a[i]); } }); } return {t,D,a}; }
  if(k==='stk'){ await Promise.all([loadPxDates(),loadPx(t)]); D=(PXD||{}).dates; a=PXC[t]; }
  else { const pick=src=>{ const o=k==='spy'?src.spy:(src.rows||[]).find(x=>x.t===t); return o&&o.py&&src.pyDates&&o.py.length===src.pyDates.length?[src.pyDates,o.py]:null; };
    const r=pick(S)||pick(F); if(r) [D,a]=r; }
  if(!D||!a) return null;
  D=[...D]; a=[...a];
  /* live point: today's change on top of the last close */
  const ld=D[D.length-1];
  if(k==='stk'){ const L=LIVE&&LIVE.date&&LIVE.date>ld?liveQ(t):null; if(L&&L[0]&&Math.abs(L[1])<=60){ a.push(L[0]); D.push(LIVE.date); } return {t,D,a}; }
  const ch=k==='stk'?null:k==='etf'?(((LIVE&&LIVE.etf&&liveOn())?LIVE.etf[t]:null)||[])[1]:(((LIVE&&LIVE.idx&&liveOn())?LIVE.idx['^GSPC']:null)||[])[1];
  if(typeof ch==='number'&&Math.abs(ch)<=60&&LIVE&&LIVE.date){
    const base=LIVE.date===ld?a[a.length-2]:a[a.length-1];
    if(LIVE.date===ld){ a[a.length-1]=base*(1+ch/100); } else if(LIVE.date>ld){ a.push(base*(1+ch/100)); D.push(LIVE.date); } }
  return {t,D,a};
}
const CMP_PER=[[21,'1M'],[63,'3M'],[126,'6M'],[0,'YTD'],[252,'1Y'],[-1,'5Y']];
/* compare: a PNG of the chart (header with the site's logo, the period, each line's return) — copied at once where allowed, with the share / download preview */
function cmpShotBlob(){ return new Promise((res,rej)=>{ (async()=>{ if(!CMPS) throw 0; const {ser,dates}=CMPS, n=dates.length-1;
  const light=document.documentElement.classList.contains('light'), BG=light?'#ffffff':'#121418', INK=light?'#111827':'#e6edf3', MUT=light?'#5b6470':'#8b949e', LN=light?'#e3e6eb':'#24272e', GRN=light?'#12733a':'#2ea463', RED=light?'#c41d1d':'#ef4444';
  const F='Heebo, Arial, Helvetica, sans-serif', M='"JetBrains Mono", ui-monospace, Menlo, monospace', W=960, H=600, per=(CMP_PER.find(x=>x[0]===CMPP)||[])[1]||'';
  const lg=document.querySelector('.logo .lgi'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); }
  const logo=await new Promise(r=>{ if(!lc) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(lc)); });
  const S=3, cv=document.createElement('canvas'); cv.width=W*S; cv.height=H*S; const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,H);
  const tx=(str,xx,yy,font,col,al,dir)=>{ x.font=font; x.fillStyle=col; x.textAlign=al||'left'; x.direction=dir||'ltr'; x.fillText(str,xx,yy); return x.measureText(str).width; };
  let rx=W-16; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; } tx('Wallstreeter',rx,28,'700 17px '+F,INK,'right'); tx('wallstreeter.co.il',rx,42,'11px '+F,MUT,'right');
  const dd=String(dates[n]).split('-'); tx(`השוואת תשואות · ${per} · עד ${+dd[2]}.${+dd[1]}.${dd[0]}`,16,32,'600 14px '+F,INK,'left','rtl');
  x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(0,56.5); x.lineTo(W,56.5); x.stroke();
  /* legend: colour, symbol, return over the period */
  let lx=W-20; ser.forEach(s=>{ const l=s.r[n], nm=s.t==='SPY'?'S&P 500':s.t, vt=(l>=0?'+':'')+l.toFixed(Math.abs(l)>=100?0:1)+'%';
    x.font='700 15px '+M; const w1=x.measureText(nm).width; x.font='600 14px '+M; const w2=x.measureText(vt).width;
    x.fillStyle=s.c; x.beginPath(); x.arc(lx-6,84,5,0,7); x.fill(); tx(nm,lx-16,89,'700 15px '+M,INK,'right'); tx(vt,lx-24-w1,89,'600 14px '+M,l>=0?GRN:RED,'right'); lx-=w1+w2+52; });
  /* chart */
  const L=24, R=70, T=112, B=H-62, vals=ser.flatMap(s=>s.r), lo=Math.min(0,...vals), hi=Math.max(0,...vals), span=(hi-lo)||1, step=[1,2,5,10,20,25,50,100,200,250,500,1000,2500,5000].find(v=>span/v<=7)||10000, pad=span*.06, mn=lo-pad, mx=hi+pad, X=i=>L+(W-L-R)*i/n, Y=v=>T+(B-T)*(1-(v-mn)/((mx-mn)||1));
  for(let v=Math.ceil(mn/step)*step; v<=mx+1e-9; v+=step){ const y=Math.round(Y(v))+.5; x.strokeStyle=Math.abs(v)<1e-9?MUT:LN; x.setLineDash(Math.abs(v)<1e-9?[4,4]:[]); x.beginPath(); x.moveTo(L,y); x.lineTo(W-R,y); x.stroke(); tx((v>0?'+':'')+Math.round(v)+'%',W-R+8,y+4,'11px '+M,MUT); }
  x.setLineDash([]); const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; let px=-1e9;
  dates.forEach((d,i)=>{ if(!i) return; const p=dates[i-1], nm=d.slice(0,7)!==p.slice(0,7), ny=d.slice(0,4)!==p.slice(0,4); let lab='';
    if(n<=30){ if(i%5===0) lab=`${+d.slice(8)}.${+d.slice(5,7)}`; } else if(n>520){ if(ny) lab=d.slice(0,4); } else if(nm) lab=ny?d.slice(0,4):MON[+d.slice(5,7)-1];
    if(!lab) return; const xx=X(i); if(xx-px<64||xx>W-R-14) return; px=xx; tx(lab,xx,B+20,(ny&&n>30?'700 ':'')+'11px '+M,ny&&n>30?INK:MUT,'center'); });
  ser.forEach(s=>{ x.strokeStyle=s.c; x.lineWidth=s.t==='SPY'?1.8:2.4; x.lineJoin='round'; x.beginPath(); s.r.forEach((v,i)=>{ const xx=X(i), yy=Y(v); i?x.lineTo(xx,yy):x.moveTo(xx,yy); }); x.stroke(); });
  const ends=ser.map(s=>({s,v:s.r[n],y:Y(s.r[n])})).sort((a,b)=>a.y-b.y); ends.forEach((e,i)=>{ e.ly=i&&e.y-ends[i-1].ly<20?ends[i-1].ly+20:e.y; });
  ends.forEach(e=>{ x.fillStyle=e.s.c; x.beginPath(); x.arc(X(n),e.y,3.5,0,7); x.fill(); x.beginPath(); x.roundRect?x.roundRect(W-R+4,e.ly-9,R-8,18,4):x.rect(W-R+4,e.ly-9,R-8,18); x.fill(); tx((e.v>=0?'+':'')+e.v.toFixed(Math.abs(e.v)>=100?0:1)+'%',W-R+4+(R-8)/2,e.ly+4,'700 11px '+M,'#fff','center'); });
  tx('תשואה מצטברת באחוזים, מחירים מותאמים. מידע בלבד, לא ייעוץ השקעות.',W-16,H-10,'11px '+F,MUT,'right','rtl');
  cv.toBlob(b=>b?res(b):rej(),'image/png'); })().catch(rej); }); }
function cmpShot(){ if(!CMPS){ toast('אין גרף לצילום.'); return; } const pb=cmpShotBlob(); let cp=null;
  try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }
  const nm='compare-'+CMPS.ser.map(s=>s.t).join('-');
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:nm},blob,!!ok,{name:nm,alt:'צילום השוואת תשואות',label:'צילום ההשוואה',title:'השוואת תשואות'}))).catch(()=>toast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('[data-cmpshot]')){ e.preventDefault(); cmpShot(); } });
async function renderCompare(arg){
  const box=$('cmpBox'); if(!box) return;
  if(arg) CMPT=arg.split(',').map(x=>x.trim().toUpperCase()).filter(Boolean).slice(0,4);
  if(!CMPT.length) CMPT=['NVDA','XLK','SPY'];
  if(!box.firstChild) box.innerHTML=skRows(1,360);
  await loadStocks();
  const ix=stockIndex(), etfs=((SECTORS||{}).rows||[]).map(r=>r.t);
  const opts=[...Object.keys(ix).map(t=>`<option value="${esc(t)}">${esc(ix[t].co||'')}</option>`), ...etfs.map(t=>`<option value="${t}">${esc(cmpName(t))}</option>`),'<option value="SPY">S&P 500</option>'].join('');
  box.innerHTML=`<div class="cmpcard"><div class="cmpbar"><div class="cmpc" id="cmpChips"></div>
    <div class="cmpper" id="cmpPer" role="group" aria-label="תקופה">${CMP_PER.map(([p,l])=>`<button type="button" data-p="${p}" class="${p===CMPP?'on':''}" aria-pressed="${p===CMPP}">${l}</button>`).join('')}</div><button type="button" class="tshot" data-cmpshot title="צילום מסך של הגרף וההשוואה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg>צילום</button></div>
    <div id="cmpChart" class="cmpch">${skRows(1,340)}</div></div><div id="cmpTab"></div>
    <datalist id="cmpList">${opts}</datalist>`;
  $('cmpPer').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; CMPP=+b.dataset.p; $('cmpPer').querySelectorAll('button').forEach(x=>{ x.classList.toggle('on',x===b); x.setAttribute('aria-pressed',x===b); }); cmpDraw(); };
  cmpChips(); cmpDraw();
}
function cmpChips(){
  $('cmpChips').innerHTML=CMPT.map((t,i)=>`<span class="cmpk" data-ck="${i}"><i style="background:${CMP_COL[i]}"></i><bdi>${esc(cmpName(t))}</bdi><b class="num" data-cv="${i}"></b><button type="button" data-x="${i}" aria-label="הסר ${esc(t)}">×</button></span>`).join('')
    +(CMPT.length<4?`<span class="cmpadd"><input id="cmpIn" list="cmpList" placeholder="+ הוסף מניה או סקטור" aria-label="הוסף מניה או סקטור להשוואה" autocomplete="off"></span>`:'');
  $('cmpChips').onclick=e=>{ const b=e.target.closest('button[data-x]'); if(!b) return; CMPT.splice(+b.dataset.x,1); cmpSync(); };
  const inp=$('cmpIn'); if(inp){ const add=()=>{ const v=inp.value.trim().toUpperCase(); if(!v) return; const ok=v==='SPY'||stockIndex()[v]||cmpKind(v)==='etf'; if(!ok){ inp.value=''; inp.placeholder='לא נמצא'; return; } if(!CMPT.includes(v)) CMPT.push(v); cmpSync(); };
    inp.addEventListener('change',add); inp.addEventListener('keydown',e=>{ if(e.key==='Enter') add(); }); }
}
function cmpSync(){ history.replaceState(null,'','#compare/'+CMPT.join(',')); cmpChips(); cmpDraw(); }
let CMPS=null;
async function cmpDraw(){
  const tok=CMPT.join(',')+'|'+CMPP; cmpDraw.tok=tok;
  const long=CMPP===252||CMPP===-1, all=(await Promise.all(CMPT.map(t=>cmpSeries(t,long))));
  if(cmpDraw.tok!==tok||!$('cmpChart')) return;
  const ok=all.map((s,i)=>s&&{...s,c:CMP_COL[i],k:i}).filter(Boolean);
  if(!ok.length){ $('cmpChart').innerHTML='<div class="empty">אין נתוני מחיר לסימולים האלה.</div>'; $('cmpTab').innerHTML=''; CMPS=null; return; }
  /* common dates */
  const sets=ok.map(s=>new Set(s.D)); let dates=ok[0].D.filter(d=>sets.every(z=>z.has(d)));
  if(CMPP>0) dates=dates.slice(-CMPP-1);
  if(dates.length<2){ $('cmpChart').innerHTML='<div class="empty">אין מספיק נתונים משותפים לתקופה הזו.</div>'; $('cmpTab').innerHTML=''; CMPS=null; return; }
  const ser=ok.map(s=>{ const m=new Map(s.D.map((d,i)=>[d,s.a[i]])), v=dates.map(d=>m.get(d)), b=v[0]; let pk=v[0], dd=0; v.forEach(x=>{ if(x>pk) pk=x; dd=Math.min(dd,(x/pk-1)*100); });
    return {...s, v, r:v.map(x=>(x/b-1)*100), off:(v[v.length-1]/Math.max(...v)-1)*100, dd}; });
  CMPS={ser,dates}; cmpPaint();
  ser.forEach(s=>{ const e=document.querySelector(`[data-cv="${s.k}"]`), l=s.r[s.r.length-1]; if(e){ e.textContent=pct(l,1); e.className='num '+(l>=0?'up':'down'); } });
  const ix=stockIndex(), SR=(THEMES||{}).secRs||{}, per=(CMP_PER.find(x=>x[0]===CMPP)||[])[1]||'';
  $('cmpTab').innerHTML=`<div class="cmpt"><div class="cmpr hd"><span>סימול</span><span>תשואה (${per})</span><span>מהשיא בתקופה</span><span>ירידה מרבית בתקופה</span><span>RS</span></div>${ser.map(s=>{ const last=s.r[s.r.length-1], kd=cmpKind(s.t), rs=s.t==='SPY'?null:kd==='etf'?SR[s.t]:((ix[s.t]||{}).r||{}).rs;
    const sec=((SECTORS||{}).rows||[]).find(x=>x.t===s.t), nm=s.t==='SPY'?'מדד S&P 500':kd==='etf'?(sec||{}).name||'':((ix[s.t]||{}).co||'');
    const href=s.t==='SPY'?'':kd==='etf'?'#sector/'+encodeURIComponent((Object.entries(SEC_HE).find(([e,h])=>h===(sec||{}).name)||[''])[0]):'#stock/'+encodeURIComponent(s.t);
    return `<div class="cmpr" data-ck="${s.k}"><span><i style="background:${s.c}"></i>${href?`<a href="${href}">`:'<span class="cmpnl">'}<bdi>${esc(s.t==='SPY'?'S&P 500':s.t)}</bdi>${href?'</a>':'</span>'}<small dir="auto">${esc(nm)}</small></span><span class="num ${last>=0?'up':'down'}">${pct(last,1)}</span><span class="num ${s.off<-0.05?'down':''}">${pct(s.off,1)}</span><span class="num ${s.dd<-0.05?'down':''}">${pct(s.dd,1)}</span><span class="num">${rs??'—'}</span></div>`; }).join('')}</div>
    <p class="legend">מהשיא בתקופה: המרחק של המחיר האחרון מהסגירה הגבוהה ביותר בתקופה. ירידה מרבית: הירידה הגדולה ביותר משיא לשפל בתוך התקופה. מידע בלבד, לא ייעוץ השקעות.</p>`;
}
/* the compare chart, drawn at the real width of its box (redrawn on resize): % gridlines, month / year ticks, a label with the last value at the end of every line,
   and on hover a vertical line, a dot on every line and a small window with the values of that day */
function cmpPaint(){ const box=$('cmpChart'); if(!box||!CMPS) return; const {ser,dates}=CMPS, W=Math.max(280,Math.round(box.clientWidth||640)), sm=W<560, H=sm?290:Math.round(Math.max(340,Math.min(460,W*.42))), L=sm?4:8, R=sm?52:62, T=14, B=26, n=dates.length-1;
  const vals=ser.flatMap(s=>s.r), lo=Math.min(0,...vals), hi=Math.max(0,...vals), span=(hi-lo)||1, step=[1,2,5,10,20,25,50,100,200,250,500,1000,2500,5000].find(x=>span/x<=(sm?5:7))||10000;
  const pad=span*.06, mn=lo-pad, mx=hi+pad, X=i=>L+(W-L-R)*i/n, Y=v=>T+(H-T-B)*(1-(v-mn)/((mx-mn)||1)), f1=x=>x.toFixed(1);
  let g='';
  for(let v=Math.ceil(mn/step)*step; v<=mx+1e-9; v+=step){ const y=Math.round(Y(v))+.5; g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" class="${Math.abs(v)<1e-9?'z':'gl'}"/><text x="${W-R+8}" y="${y+4}" class="ax">${v>0?'+':''}${Math.round(v)}%</text>`; }
  /* time ticks: days for a short range, months otherwise, years only for the long ones; a tick is skipped when it would touch the previous one */
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], gap=sm?46:64; let lx=-1e9;
  dates.forEach((d,i)=>{ if(!i) return; const p=dates[i-1], nm=d.slice(0,7)!==p.slice(0,7), ny=d.slice(0,4)!==p.slice(0,4); let lab='';
    if(n<=30){ if(i%5===0) lab=`${+d.slice(8)}.${+d.slice(5,7)}`; } else if(n>520){ if(ny) lab=d.slice(0,4); } else if(nm) lab=ny?d.slice(0,4):MON[+d.slice(5,7)-1];
    if(!lab) return; const x=X(i); if(x-lx<gap||x>W-R-14) return; lx=x; g+=`<line x1="${f1(x)}" x2="${f1(x)}" y1="${T}" y2="${H-B}" class="gv"/><text x="${f1(Math.max(x,L+16))}" y="${H-8}" class="ax${ny&&n>30?' yr':''}" text-anchor="middle">${lab}</text>`; });
  g+=ser.map(s=>`<polyline data-k="${s.k}" fill="none" style="stroke:${s.c}" stroke-width="${s.t==='SPY'?1.6:2}" stroke-linejoin="round" points="${s.r.map((v,i)=>f1(X(i))+','+f1(Y(v))).join(' ')}"/>`).join('');
  /* the labels at the line ends: pushed apart when two lines end close to each other */
  const ends=ser.map(s=>({s,v:s.r[n],y:Y(s.r[n])})).sort((a,b)=>a.y-b.y); ends.forEach((e,i)=>{ e.ly=i&&e.y-ends[i-1].ly<19?ends[i-1].ly+19:e.y; });
  const over=ends.length?ends[ends.length-1].ly-(H-B-2):0; if(over>0) ends.forEach(e=>{ e.ly-=over; });
  g+=ends.map(e=>{ const tx=(e.v>=0?'+':'')+e.v.toFixed(Math.abs(e.v)>=100?0:1)+'%'; return `<circle cx="${f1(X(n))}" cy="${f1(e.y)}" r="3.2" style="fill:${e.s.c}"/><g data-k="${e.s.k}"><rect x="${W-R+4}" y="${f1(e.ly-9)}" width="${R-5}" height="18" rx="4" style="fill:${e.s.c}"/><text x="${W-R+4+(R-5)/2}" y="${f1(e.ly+4)}" class="el" text-anchor="middle">${tx}</text></g>`; }).join('');
  g+=`<g id="cmpHov" visibility="hidden"><line id="cmpX" y1="${T}" y2="${H-B}" class="hv"/>${ser.map(s=>`<circle data-hd="${s.k}" r="4" style="fill:${s.c}" class="hd"/>`).join('')}</g>`;
  box.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="גרף השוואת תשואות באחוזים">${g}</svg><div class="cmptt" id="cmpTT" hidden></div>`;
  const svg=box.querySelector('svg'), tt=$('cmpTT'), hov=$('cmpHov'), dl=d=>{ const q=String(d).split('-'); return q.length===3?`${+q[2]}.${+q[1]}.${q[0]}`:d; };
  const show=cx=>{ const r=svg.getBoundingClientRect(), x=(cx-r.left)/r.width*W, i=Math.max(0,Math.min(n,Math.round((x-L)/(W-L-R)*n))), px=X(i);
    hov.setAttribute('visibility','visible'); const l=$('cmpX'); l.setAttribute('x1',px); l.setAttribute('x2',px);
    ser.forEach(s=>{ const c=hov.querySelector(`[data-hd="${s.k}"]`); c.setAttribute('cx',px); c.setAttribute('cy',Y(s.r[i])); });
    tt.innerHTML=`<b>${dl(dates[i])}</b>`+[...ser].sort((a,b)=>b.r[i]-a.r[i]).map(s=>`<div><i style="background:${s.c}"></i><bdi>${esc(s.t==='SPY'?'S&P 500':s.t)}</bdi><span class="num ${s.r[i]>=0?'up':'down'}">${pct(s.r[i],1)}</span></div>`).join('');
    tt.hidden=false; const tw=tt.offsetWidth, lft=px+14+tw>W-R?px-14-tw:px+14; tt.style.left=Math.max(2,lft)+'px'; tt.style.top=(T+4)+'px'; };
  const hide=()=>{ hov.setAttribute('visibility','hidden'); tt.hidden=true; };
  svg.addEventListener('mousemove',e=>show(e.clientX)); svg.addEventListener('mouseleave',hide);
  svg.addEventListener('touchstart',e=>show(e.touches[0].clientX),{passive:true}); svg.addEventListener('touchmove',e=>show(e.touches[0].clientX),{passive:true}); svg.addEventListener('touchend',hide,{passive:true}); }
let CMPRT=0; window.addEventListener('resize',()=>{ clearTimeout(CMPRT); CMPRT=setTimeout(()=>{ if(CURPG==='compare'&&CMPS) cmpPaint(); },150); });
/* pointing at a chip or a table row brings its line forward (the others fade) */
document.addEventListener('mouseover',e=>{ const c=e.target.closest&&e.target.closest('#compare [data-ck]'), box=$('cmpChart'); if(!box) return; const k=c?c.dataset.ck:null; if(box.dataset.hl===(k||'')) return; box.dataset.hl=k||'';
  box.classList.toggle('hl',k!=null); box.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x.dataset.k===k)); });
/* ---------- glossary: "?" buttons open a short explanation ---------- */
const GLOSS={
  RS:['RS – חוזק יחסי','דירוג מ-1 עד 99 שמשווה את ביצועי המניה ב-12 החודשים האחרונים למניות מדד S&P 500. 3 החודשים האחרונים נספרים כפול. RS 90 אומר שהמניה חזקה מ-90% ממניות המדד. זה נתון על העבר בלבד: הוא לא חוזה את ההמשך ואינו המלצה. לתעשיות מחושב אותו דירוג, מול אותן מניות.'],
  SCREEN:['סורק מניות','כלי שמסנן את כל המניות באתר לפי תנאים שבוחרים. P/E (מכפיל רווח) = שווי החברה חלקי הרווח הנקי ב-4 הרבעונים האחרונים; ככל שהוא נמוך יותר, משלמים פחות על כל דולר רווח. צמיחה = השינוי בהכנסות ברבעון האחרון לעומת אותו רבעון אשתקד. מהשיא = כמה אחוזים המניה מתחת למחיר הסגירה הגבוה ביותר שלה ב-52 השבועות האחרונים.'],
  ANALYST:['אנליסטים ותחזיות','אנליסטים בבתי השקעות מפרסמים דירוג לכל מניה (קנייה, החזק, מכירה) ותחזית לרווח ולהכנסות ברבעון הבא. הממוצע של התחזיות נקרא קונצנזוס, והשוק משווה אליו את הדוח. הדירוגים נוטים להיות אופטימיים, ולכן שינוי במגמה (יותר או פחות ממליצי קנייה) מעניין יותר מהמספר עצמו.'],
  INSIDER:['עסקאות מנהלים (Insider)','מנהלים, דירקטורים ובעלי מניות גדולים חייבים לדווח לרשות ניירות הערך האמריקאית (SEC) על כל קנייה או מכירה של מניות החברה, תוך יומיים. קנייה מכספם הפרטי נחשבת סימן לביטחון בחברה. מכירות שכיחות הרבה יותר ונעשות מסיבות רבות (מיסים, פיזור השקעות, תוכנית מכירה קבועה), ולכן פחות מלמדות.'],
  EPS:['EPS – רווח למניה','הרווח הנקי של החברה מחולק במספר המניות. רוב החברות מדווחות EPS ״מתואם״ (Non-GAAP), שלא כולל הוצאות חד-פעמיות.'],
  REV:['Revenue – מכירות / הכנסות','סך ההכנסות של החברה ברבעון, לפני כל ההוצאות.'],
  BEAT:['Beat / Miss – עקיפה או החטאה','Beat: התוצאה עקפה את תחזית האנליסטים (הקונצנזוס). Miss: התוצאה נפלה ממנה. "Surprise" הוא הפער באחוזים בין התוצאה לצפי.'],
  GUIDE:['Guidance – תחזית ההנהלה','מה שהחברה צופה לרבעון או לשנה הבאים. ״הועלתה״ = החברה שיפרה תחזית קודמת. ״מעל הצפי״ = התחזית גבוהה ממה שהאנליסטים ציפו.'],
  YOY:['YoY – לעומת אשתקד','השינוי לעומת אותו רבעון בשנה שעברה.'],
  VIX:['VIX – מדד הפחד','מודד כמה תנודתיות המשקיעים מצפים לראות ב-S&P 500 ב-30 הימים הקרובים, לפי מחירי האופציות. מתחת ל-15 נחשב שוק רגוע, מעל 30 נחשב פחד.'],
  BREADTH:['רוחב שוק (Breadth)','כמה מהמניות משתתפות בתנועה של המדד. כשהמדד עולה אבל רוב המניות יורדות, העלייה נשענת על מעט חברות ענק.'],
  MA:['ממוצע נע 50 / 200 יום','המחיר הממוצע של מניה ב-50 או ב-200 ימי המסחר האחרונים. S5FI ו-S5TH הם האחוז ממניות ה-S&P 500 שנסחרות מעל הממוצע הזה.'],
  ETF:['ETF – קרן סל','קרן שנסחרת בבורסה כמו מניה ועוקבת אחרי מדד או סל מניות. למשל XLK עוקבת אחרי סקטור הטכנולוגיה, ו-SPY אחרי ה-S&P 500.'],
  SECTOR:['סקטור ותעשייה','השוק מחולק ל-11 סקטורים רחבים (כמו טכנולוגיה או בריאות), וכל סקטור מחולק לתעשיות מפורטות יותר (כמו שבבים או תוכנה).'],
  FED:['FedWatch – מה השוק מתמחר','כלי של הבורסה בשיקגו (CME) שמחשב, מתוך מחירי חוזים עתידיים על הריבית, מה הסיכוי שהפד יעלה, יוריד או ישאיר את הריבית בהחלטה הבאה. זו הערכה של השוק, לא החלטה.'],
  MACRO:['מאקרו','הנתונים על מצב הכלכלה כולה: ריבית, אינפלציה, תעסוקה וצמיחה. הם משפיעים על החלטות הפד, ולכן על כל שוק המניות.'],
  RATE:['ריבית הפד','הריבית שהבנק המרכזי האמריקאי (הפד) קובע, בטווח של רבע אחוז. ריבית גבוהה מייקרת הלוואות ומאטה את הכלכלה כדי לרסן אינפלציה. ריבית נמוכה עושה את ההפך. הפד מחליט עליה 8 פעמים בשנה.'],
  CPI:['CPI – מדד המחירים לצרכן','כמה התייקרו המוצרים והשירותים שמשקי בית קונים. זה מדד האינפלציה המוכר ביותר. "ליבה" = בלי מזון ואנרגיה, שהמחירים שלהם תנודתיים. אינפלציה גבוהה מהצפי מעלה את הסיכוי להעלאת ריבית.'],
  PPI:['PPI – מדד המחירים ליצרן','כמה התייקרו המחירים שיצרנים וספקים גובים. עלייה בו מגיעה לרוב לצרכנים אחרי זמן מה, ולכן הוא נחשב סימן מקדים לאינפלציה.'],
  PCE:['PCE – מדד ההוצאה לצריכה','מדד אינפלציה רחב יותר מה-CPI, וזה שהפד מסתכל עליו כשהוא קובע את יעד האינפלציה שלו (2% בשנה).'],
  NFP:['משרות חדשות (NFP)','כמה משרות נוספו בחודש במשק האמריקאי, מחוץ לחקלאות. מתפרסם ביום שישי הראשון בחודש. מספר גבוה = כלכלה חזקה, אבל גם פחות סיבה להוריד ריבית.'],
  UNEMP:['שיעור האבטלה','האחוז מכוח העבודה שמחפשים עבודה ולא מוצאים. אבטלה נמוכה מעידה על כלכלה חזקה. עלייה מהירה בה נחשבת סימן אזהרה למיתון.'],
  ADV:['עלו / ירדו היום','כמה ממניות ה-S&P 500 נסגרו היום בעלייה וכמה בירידה. כשהמדד עולה אבל רוב המניות יורדות, העלייה נשענת על מעט חברות ענק.'],
  HILO:['שיא / שפל של 52 שבועות','כמה מניות נגעו היום במחיר הגבוה או הנמוך ביותר שלהן בשנה האחרונה. הרבה שיאים ומעט שפלים מעידים על שוק בריא.'],
  MOVE10:['זזו 10% ומעלה בחודש','כמה מניות עלו או ירדו לפחות 10% ב-21 ימי המסחר האחרונים. מראה לאיזה כיוון נע רוב השוק, ולא רק המדד.'],
  F_Q:['נתונים רבעוניים','התוצאות של החברה בכל רבעון (שלושה חודשים), מתוך הדוחות שהיא מגישה לרשות ניירות הערך האמריקאית (SEC). כל עמודה היא רבעון אחד, מהישן (משמאל) לחדש (מימין).'],
  F_REVOP:['הכנסות ורווח תפעולי','הכנסות: כל הכסף שהחברה קיבלה ממכירות ברבעון. רווח תפעולי: מה שנשאר אחרי עלות המוצרים והוצאות התפעול (שכר, מחקר ופיתוח, שיווק), לפני ריבית ומסים. כשהרווח התפעולי גדל מהר יותר מההכנסות, הרווחיות משתפרת.'],
  F_NI:['רווח נקי','השורה התחתונה: מה שנשאר לבעלי המניות אחרי כל ההוצאות, הריבית והמסים. יכול לקפוץ או לרדת גם בגלל אירועים חד-פעמיים, כמו מכירת נכס או מחיקה.'],
  F_GP:['רווח גולמי והוצאות תפעול','רווח גולמי: ההכנסות פחות העלות הישירה של המוצרים או השירותים שנמכרו. הוצאות תפעול: שכר, מחקר ופיתוח, שיווק והנהלה. הפער ביניהם הוא בערך הרווח התפעולי.'],
  F_EPS:['EPS מדולל – רווח למניה','הרווח הנקי מחולק במספר המניות, כולל מניות שעשויות להיווצר מאופציות ומניות לעובדים. זה הנתון הרשמי לפי כללי החשבונאות (GAAP), ולכן הוא עשוי להיות שונה מה-EPS ה״מתואם״ שאנליסטים משווים אליו.'],
  F_BAL:['מאזן – נכסים והתחייבויות','נכסים: כל מה שהחברה מחזיקה, כמו מזומנים, מלאי, מפעלים והשקעות. התחייבויות: כל מה שהיא חייבת, כמו הלוואות, ספקים ואג״ח. ההפרש ביניהם הוא ההון העצמי ששייך לבעלי המניות.'],
  GDP:['GDP – צמיחה','השינוי בתוצר, כלומר בסך כל המוצרים והשירותים שהכלכלה מייצרת. בארה״ב מפורסם כקצב שנתי: כמה הכלכלה הייתה צומחת בשנה אם הקצב של הרבעון היה נמשך.'],
  PRE:['מסחר מקדים ומאוחר','מסחר במניות לפני הפתיחה הרשמית (11:00–16:30 שעון ישראל) ואחרי הסגירה (23:00–03:00). המחזורים נמוכים והמחירים תנודתיים יותר.'],
  BMO:['לפני הפתיחה / אחרי הסגירה','חברות מפרסמות דוחות לפני תחילת המסחר בניו יורק (16:30 בישראל) או אחרי סיומו (23:00 בישראל). לכן התגובה של המניה מגיעה בפתיחה או במסחר המאוחר.'],
  IPO:['IPO – הנפקה ראשונה','הפעם הראשונה שחברה מוכרת מניות לציבור ונכנסת למסחר בבורסה.'],
  LOCK:['הנפקה ותקופת חסימה (Lock-up)','בהנפקה (IPO) חברה נכנסת לראשונה למסחר. בתקופת החסימה, בדרך כלל 90–180 יום אחרי ההנפקה, בעלי המניות הוותיקים לא רשאים למכור. בסיומה עלול להגיע לחץ מכירות.'],
  CAP:['שווי שוק','מחיר המניה כפול מספר המניות. באתר מוצגות רק חברות בשווי מעל מיליארד דולר.'],
  ROE:['ROE – תשואה להון','הרווח הנקי של 4 הרבעונים האחרונים, חלקי ההון העצמי של החברה (נכסים פחות התחייבויות, ממוצע של היום ולפני שנה). מראה כמה רווח החברה מייצרת על כל דולר של בעלי המניות. ROE של 15%–20% נחשב טוב. ROE גבוה מאוד יכול לנבוע גם מהון עצמי קטן, למשל בגלל רכישות עצמיות גדולות. לא מוצג כשההון העצמי שלילי.'],
  INST:['החזקת מוסדיים','איזה אחוז ממניות החברה מוחזק בידי גופים מוסדיים: קרנות נאמנות וקרנות סל, בנקים, קרנות פנסיה וקרנות גידור. הנתון מגיע מדיווחי 13F לרשות ניירות הערך, שמוגשים פעם ברבעון, ולכן מתעדכן באיחור. אחוז גבוה מראה שהגופים הגדולים מחזיקים במניה. שינוי של כמה אחוזים בין רבעונים מעניין יותר מהמספר עצמו.'],
  FCF:['תזרים מזומנים חופשי','המזומן שהעסק מייצר מהפעילות השוטפת, פחות ההשקעות ברכוש קבוע. זה הכסף שנשאר לחלוקה לבעלי המניות, לרכישות או להחזר חובות.']
};
const gq = k => `<button class="gq" data-gl="${k}" aria-label="הסבר: ${esc(GLOSS[k][0])}">?</button>`;
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('.gq'), pop=$('glPop');
  if(!b){ if(!e.target.closest('#glPop')) pop.classList.add('hidden'); return; }
  e.preventDefault(); e.stopPropagation();
  const g=GLOSS[b.dataset.gl]; if(!g) return;
  if(!pop.classList.contains('hidden') && pop.dataset.k===b.dataset.gl){ pop.classList.add('hidden'); return; }
  pop.dataset.k=b.dataset.gl; pop.innerHTML=`<b>${esc(g[0])}</b><p>${esc(g[1])}</p><a class="glmore" href="#glossary/${b.dataset.gl}">במילון המונחים ←</a>`; pop.classList.remove('hidden');
  const r=b.getBoundingClientRect(), w=pop.offsetWidth, x=Math.min(Math.max(8, r.left+r.width/2-w/2), document.documentElement.clientWidth-w-8);
  pop.style.left=(x+window.scrollX)+'px'; pop.style.top=(r.bottom+window.scrollY+8)+'px';
}, true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape') $('glPop').classList.add('hidden'); });
/* extra terms for the glossary page (same format: [title, explanation]) */
Object.assign(GLOSS,{
  P_CUP:['ספל עם ידית','תבנית שבה המניה יורדת בהדרגה ועולה בחזרה בצורת U (הספל), ואז יורדת קצת שוב במחזור נמוך (הידית) לפני שהיא עוברת את השיא של הצד השמאלי. הירידה בספל היא בדרך כלל 12%–35%, והתבנית נמשכת לרוב 7 שבועות ומעלה. מחזור נמוך בידית מראה שמעט מוכרים נשארו. היציאה מעל השיא, במחזור גבוה, נקראת פריצה. זה תיאור של צורה בגרף, לא תחזית.'],
  P_FLAT:['בסיס שטוח','המניה נעה בטווח צר (עד כ-15% בין השיא לשפל) במשך 5 שבועות ומעלה, בדרך כלל אחרי עלייה קודמת. המחזור יורד בזמן ההתכנסות. הבסיס נגמר כשהמחיר יוצא מהטווח למעלה או למטה.'],
  P_DBL:['תחתית כפולה','צורת W: המניה יורדת לשפל, מתאוששת, ויורדת שוב לשפל דומה או מעט נמוך יותר, ואז עולה. השפל השני מראה שהקונים חזרו באותו אזור מחיר. נקודת הייחוס היא שיא האמצע של ה-W.'],
  P_BRK:['פריצה במחזור','יום שבו המחיר עובר רמה שעצרה אותו קודם (שיא של בסיס או התנגדות), במחזור גבוה בהרבה מהממוצע, לרוב 40%–50% ויותר מעל ממוצע 50 הימים. מחזור גבוה מראה השתתפות של גופים גדולים. פריצה במחזור נמוך נכשלת לעיתים קרובות יותר.'],
  P_PULL:['חזרה לממוצע נע','אחרי עלייה, המניה יורדת עד ממוצע נע (21 או 50 יום) ונעצרת שם, לרוב במחזור נמוך, ואז ממשיכה. הממוצע משמש כרצפה, כי גופים גדולים קונים באזור. שבירה של הממוצע במחזור גבוה היא סימן הפוך.'],
  P_CLIMAX:['שיא אקלים (Climax top)','אחרי עלייה ארוכה, המניה מאיצה: כמה ימים של עליות חדות במחזור הגבוה ביותר מאז תחילת המהלך, לעיתים עם פער (Gap) כלפי מעלה. לרוב זה סוף המהלך, ולאחריו ירידה חדה. מתואר כאן כדפוס היסטורי, לא כתחזית.'],
  P_RSLEAD:['קו RS מקדים','קו ה-RS (מחיר המניה חלקי S&P 500) מגיע לשיא חדש לפני שהמחיר עצמו מגיע לשיא. זה אומר שהמניה מחזיקה טוב יותר מהשוק גם כשהיא עוד מתחת לשיא. באתר אפשר להדליק את קו ה-RS בגרף של כל מניה.'],
  EPSSTREAK:['רבעונים ברצף עם צמיחת רווח 15%+','כמה רבעונים רצופים, עד הרבעון האחרון, הרווח למניה (EPS) צמח ב-15% או יותר לעומת אותו רבעון שנה קודם. מספר גבוה מראה צמיחה עקבית ולא קפיצה חד-פעמית. 0 אומר שברבעון האחרון הצמיחה הייתה מתחת ל-15%. מחושב מהדוחות לרשות ניירות הערך (GAAP).'],
  EPS4Q:['צמיחת רווח, 4 רבעונים','סכום הרווח למניה (EPS) ב-4 הרבעונים האחרונים, לעומת סכום 4 הרבעונים שלפניהם. מראה את קצב הצמיחה על פני שנה שלמה, ומחליק תנודות של רבעון בודד. מחושב מהדוחות לרשות ניירות הערך (GAAP).'],
  NEXTREP:['הדוח הבא','התאריך שבו החברה צפויה לפרסם את הדוח הרבעוני הבא. "הערכה" אומר שהחברה עוד לא אישרה את התאריך, והוא מבוסס על מועדי הדוחות הקודמים. ביום הדוח המניה זזה לרוב יותר מהרגיל.'],
  STOCK:['מניה','חלק קטן בבעלות על חברה. מי שמחזיק מניה זכאי לחלק מהרווחים (אם החברה מחלקת דיבידנד) ומשתתף בהצבעות של בעלי המניות. המחיר נקבע בכל רגע לפי ההיצע והביקוש בבורסה.'],
  INDEX:['מדד','סל מניות שמייצג חלק מהשוק, ומחושב כמספר אחד. כשאומרים ״השוק עלה״ מתכוונים בדרך כלל למדד S&P 500.'],
  SPX:['S&P 500','מדד של כ-500 החברות הגדולות בארה״ב, משוקלל לפי שווי שוק: לחברה גדולה יותר יש השפעה גדולה יותר. נחשב המדד המייצג של שוק המניות האמריקאי.'],
  NDX:['נאסד״ק','הבורסה השנייה בגודלה בארה״ב, וגם שם המדד של כל המניות שנסחרות בה. יש בו משקל גבוה לחברות טכנולוגיה. נאסד״ק 100 כולל את 100 הגדולות שבהן.'],
  DOW:['דאו ג׳ונס','מדד ותיק של 30 חברות אמריקאיות גדולות. משוקלל לפי מחיר המניה ולא לפי שווי, ולכן מניה במחיר גבוה משפיעה עליו יותר.'],
  RUT:['ראסל 2000','מדד של כ-2,000 חברות קטנות בארה״ב. רגיש יותר לריבית ולמצב הכלכלה המקומית, ולכן משמש מדד למצב החברות הקטנות.'],
  VOL:['נפח מסחר','כמה מניות החליפו ידיים ביום. נפח גבוה מהרגיל מראה שיש עניין מיוחד במניה, למשל אחרי דוח או חדשות. באתר מוצגות רק מניות עם מחזור יומי ממוצע של 500 אלף מניות לפחות.'],
  BULL:['שוק שורי / שוק דובי','שוק שורי: תקופה ארוכה של עליות. שוק דובי: ירידה של 20% ומעלה מהשיא. השמות באים מהדרך שבה השור תוקף (מלמטה למעלה) והדוב (מלמעלה למטה).'],
  CORR:['תיקון','ירידה של 10% עד 20% מהשיא האחרון. קורה בממוצע פעם בשנה-שנתיים, וברוב המקרים לא הופך לשוק דובי.'],
  SURP:['הפתעה (Surprise)','הפער באחוזים בין התוצאה בפועל לצפי האנליסטים. הפתעה חיובית גדולה לא תמיד מעלה את המניה: הרבה תלוי בתחזית להמשך.'],
  GAAPX:['EPS מתואם מול חשבונאי (GAAP)','חשבונאי (GAAP) = לפי כללי החשבונאות, כולל כל ההוצאות. מתואם (Adjusted / Non-GAAP) = בלי הוצאות שהחברה מגדירה כחד-פעמיות ובלי תגמול במניות. האנליסטים משווים בדרך כלל למתואם. באתר, האות G מסמנת נתון חשבונאי.'],
  FY:['רבעון ושנה פיסקלית','השנה החשבונאית של החברה. אצל רוב החברות היא זהה לשנה הקלנדרית, אבל לא אצל כולן: למשל אצל Nvidia השנה הפיסקלית 2027 מתחילה בפברואר 2026. לכן לפעמים כתוב ליד הדוח Q1 FY27.'],
  CALL:['שיחת ועידה (Earnings call)','שיחה שההנהלה מקיימת עם אנליסטים ומשקיעים אחרי הדוח. בה מוסברים המספרים, ניתנת תחזית ועונים לשאלות. דברים שנאמרים בה מזיזים לא פעם את המניה.'],
  MARGIN:['שולי רווח','הרווח כאחוז מההכנסות. שולי רווח גולמי = רווח גולמי חלקי הכנסות. שולי רווח תפעולי ונקי מחושבים באותו אופן. שוליים שעולים מראים שהחברה מרוויחה יותר על כל דולר מכירות.'],
  DEBT:['חוב נטו','החובות של החברה (הלוואות ואג״ח) פחות המזומנים שלה. חוב נטו שלילי = יש לחברה יותר מזומן מחוב.'],
  PE:['מכפיל רווח (P/E)','מחיר המניה חלקי הרווח למניה ב-4 הרבעונים האחרונים. כמה דולרים משלמים היום על כל דולר רווח שנתי. מכפיל גבוה מעיד בדרך כלל על ציפייה לצמיחה.'],
  FPE:['מכפיל רווח עתידי (Forward P/E)','מחיר המניה חלקי הרווח שהאנליסטים צופים ל-12 החודשים הבאים. מראה כמה המניה ״יקרה״ ביחס לרווח הצפוי, ולא לרווח שכבר היה.'],
  PS:['מכפיל מכירות (P/S)','שווי השוק חלקי ההכנסות השנתיות. שימושי לחברות שעדיין לא מרוויחות, שאין להן מכפיל רווח.'],
  PEG:['PEG','מכפיל הרווח חלקי קצב צמיחת הרווח השנתי באחוזים. מנסה להתאים את המכפיל לצמיחה: PEG סביב 1 נחשב מאוזן.'],
  DIV:['דיבידנד ותשואת דיבידנד','דיבידנד = חלק מהרווח שהחברה מחלקת במזומן לבעלי המניות, לרוב פעם ברבעון. תשואת דיבידנד = הדיבידנד השנתי חלקי מחיר המניה.'],
  EVEBITDA:['EV/EBITDA','שווי החברה כולל החוב נטו (EV), חלקי הרווח לפני ריבית, מסים, פחת והפחתות (EBITDA). מאפשר להשוות בין חברות עם מבנה חוב שונה.'],
  OFFHI:['מרחק מהשיא','כמה אחוזים המניה מתחת למחיר הסגירה הגבוה ביותר שלה ב-52 השבועות האחרונים. 0% = המניה בשיא.'],
  CANDLE:['גרף נרות','כל ״נר״ מראה יום מסחר אחד: פתיחה, סגירה, גבוה ונמוך. נר ירוק = נסגר מעל הפתיחה, נר אדום = נסגר מתחתיה. הקווים הדקים מראים את הטווח של היום.'],
  SUPRES:['תמיכה והתנגדות','תמיכה = אזור מחיר שבו המניה נעצרה בעבר בירידות. התנגדות = אזור שבו נעצרה בעליות. אלה רמות שמשקיעים רבים עוקבים אחריהן, לא חוקים.'],
  GAP:['פער (Gap)','כשמניה נפתחת רחוק ממחיר הסגירה של יום קודם, בגלל חדשות או דוח שיצאו כשהבורסה הייתה סגורה. בגרף נראה כרווח ריק בין שני נרות.'],
  SPDR:['קרנות הסל של הסקטורים (SPDR)','סדרת קרנות סל שכל אחת עוקבת אחרי סקטור אחד במדד S&P 500, למשל XLK לטכנולוגיה ו-XLE לאנרגיה. באתר, הביצועים של כל סקטור מחושבים לפי מחיר הקרן שלו.'],
  CEF:['קרן סגורה','קרן השקעות שנסחרת בבורסה כמו מניה, עם מספר יחידות קבוע. המחיר יכול להיות גבוה או נמוך משווי הנכסים שהיא מחזיקה (פרמיה או דיסקאונט). רבות מהן מחלקות הכנסה חודשית.'],
  REIT:['קרן ריט (REIT)','חברה שמחזיקה נדל״ן מניב, כמו משרדים, דירות, מחסנים או מרכזי נתונים. לפי החוק היא חייבת לחלק לפחות 90% מהרווח החייב במס כדיבידנד.'],
  BDC:['BDC – חברה לפיתוח עסקים','חברה שמלווה כסף או משקיעה בחברות פרטיות קטנות ובינוניות. כמו קרן ריט, היא מחלקת את רוב הרווח כדיבידנד.'],
  TNX:['תשואת אג״ח ל-10 שנים','הריבית שממשלת ארה״ב משלמת על הלוואה ל-10 שנים. משמשת בסיס לריבית על משכנתאות והלוואות. כשהיא עולה, מניות צמיחה נוטות להיפגע.'],
  SPLIT:['פיצול מניה','חלוקה של כל מניה לכמה מניות במחיר נמוך יותר. למשל פיצול 1:10 הופך מניה של 1,000 דולר ל-10 מניות של 100 דולר. שווי החברה לא משתנה.'],
  BUYBACK:['רכישה עצמית (Buyback)','כשחברה קונה בחזרה את המניות שלה בבורסה. מספר המניות קטן, ולכן הרווח למניה עולה. דרך נוספת, מלבד דיבידנד, להחזיר כסף לבעלי המניות.'],
  TARGET:['מחיר יעד','המחיר שאנליסט מעריך שהמניה תגיע אליו, בדרך כלל בתוך 12 חודשים. זו הערכה ולא תחזית מדויקת, והיא משתנה לעיתים קרובות.'],
  OPT:['אופציות','חוזה שנותן זכות (לא חובה) לקנות (Call) או למכור (Put) מניה במחיר קבוע עד תאריך מסוים. משמש להגנה על תיק או להימור על כיוון. סיכון גבוה.'],
  SHORT:['שורט (מכירה בחסר)','מכירה של מניה שאולה, מתוך ציפייה לקנות אותה בחזרה בזול יותר. באתר: אחוז השורט = כמה מהמניות הצפות (שנסחרות בפועל) מוחזקות בשורט, לפי הדיווח של הבורסות פעמיים בחודש. ״ימים לכיסוי״ = כמה ימי מסחר ממוצעים צריך כדי שכל השורטיסטים יקנו בחזרה. שורט גבוה יכול להוביל לזינוק חד אם המניה עולה (Short squeeze).'],
  VOLAT:['תנודתיות','כמה מחיר המניה משתנה. מניה תנודתית יכולה לעלות ולרדת בחדות בזמן קצר. מניות קטנות וביוטק בדרך כלל תנודתיות יותר.']
});
/* category, English name, example, where on the site — for the glossary page */
const GLC=[['b','יסודות השוק'],['p','תבניות גרף'],['r','דוחות'],['f','דוחות כספיים'],['v','מכפילים ושווי'],['t','טכני ומומנטום'],['s','סקטורים וקרנות'],['m','מאקרו'],['e','אירועים ומסחר']];
const GLM={
  STOCK:['b','Stock'],INDEX:['b','Index'],SPX:['b','S&P 500','','#','עמוד ראשי'],NDX:['b','Nasdaq'],DOW:['b','Dow Jones'],RUT:['b','Russell 2000'],
  CAP:['b','Market Cap','מחיר ‎$50 × מיליארד מניות = שווי ‎$50B'],VOL:['b','Volume'],PRE:['b','Pre / After market','','#stock/NVDA','תעודת זהות של מניה'],BULL:['b','Bull / Bear'],CORR:['b','Correction'],SCREEN:['b','Screener','','#screener','סורק מניות'],
  EPS:['r','EPS','‎$2.10 בפועל מול צפי ‎$1.80 = עקיפה של 17%','#page/reports','דוחות'],GAAPX:['r','Adjusted / GAAP','','#page/reports','מאגר הדוחות'],REV:['r','Revenue'],BEAT:['r','Beat / Miss'],SURP:['r','Surprise','צפי ‎$1.00, בפועל ‎$1.10 = הפתעה של ‎+10%'],
  GUIDE:['r','Guidance'],P_CUP:['p','Cup with Handle'],P_FLAT:['p','Flat Base'],P_DBL:['p','Double Bottom'],P_BRK:['p','Volume Breakout','מחזור ממוצע 2M, ביום הפריצה 5M = ‎+150%','#mlead','מנהיגות שוק'],P_PULL:['p','Pullback to MA'],P_CLIMAX:['p','Climax Top'],P_RSLEAD:['p','RS Line Leading','','#stock/NVDA','גרף מניה › קו RS'],EPSSTREAK:['r','EPS Streak','4 רבעונים ברצף עם צמיחה של 18%, 25%, 31%, 40% = רצף של 4'],EPS4Q:['r','Trailing 4Q EPS growth','‎$8 ב-4 הרבעונים האחרונים מול ‎$6 לפניהם = ‎+33%'],NEXTREP:['r','Next Earnings Date','','#upcoming','לוח השבוע'],YOY:['r','Year over Year','EPS ‎$1.20 לעומת ‎$1.00 לפני שנה = ‎+20%'],BMO:['r','BMO / AMC','','#upcoming','לוח השבוע'],FY:['r','Fiscal Year'],CALL:['r','Earnings Call'],ANALYST:['r','Analysts'],
  F_Q:['f','Quarterly'],F_REVOP:['f','Revenue / Operating Income'],F_GP:['f','Gross Profit / OpEx'],F_NI:['f','Net Income'],F_EPS:['f','Diluted EPS'],MARGIN:['f','Margins','רווח גולמי ‎$40 מהכנסות ‎$100 = שולי רווח גולמי 40%'],F_BAL:['f','Balance Sheet'],FCF:['f','Free Cash Flow'],DEBT:['f','Net Debt'],ROE:['f','Return on Equity','רווח שנתי ‎$20B / הון עצמי ‎$100B = ROE של 20%'],
  PE:['v','P/E','מחיר ‎$100 / EPS שנתי ‎$5 = מכפיל 20'],FPE:['v','Forward P/E'],PS:['v','P/S'],PEG:['v','PEG','מכפיל 30 / צמיחה של 30% בשנה = PEG 1'],DIV:['v','Dividend Yield','דיבידנד ‎$2 בשנה / מחיר ‎$50 = תשואה 4%'],EVEBITDA:['v','EV/EBITDA'],
  RS:['t','RS Rating','RS 90 = חזקה מ-90% ממניות S&P 500','#themes','טבלת תעשיות'],MA:['t','Moving Average','','#themes','טבלת תעשיות'],HILO:['t','52-week High / Low','','#breadth','רוחב שוק'],OFFHI:['t','Off High','שיא ‎$100, מחיר ‎$80 = ‎-20% מהשיא'],
  BREADTH:['t','Market Breadth','','#breadth','רוחב שוק'],ADV:['t','Advancers / Decliners','','#breadth','רוחב שוק'],MOVE10:['t','10% Movers','','#breadth','רוחב שוק'],CANDLE:['t','Candlestick'],SUPRES:['t','Support / Resistance'],GAP:['t','Gap'],
  SECTOR:['s','Sector / Industry','','#sectors','סקטורים'],ETF:['s','ETF'],SPDR:['s','Sector SPDR','','#sectors','טבלת סקטורים'],CEF:['s','Closed-end Fund'],REIT:['s','REIT'],BDC:['s','BDC'],
  MACRO:['m','Macro','','#macro','מאקרו'],RATE:['m','Fed Funds Rate','','#macro','מאקרו'],FED:['m','FedWatch','','#macro','מאקרו'],CPI:['m','CPI','','#macro','מאקרו'],PPI:['m','PPI'],PCE:['m','PCE'],NFP:['m','Nonfarm Payrolls'],UNEMP:['m','Unemployment Rate'],GDP:['m','GDP'],TNX:['m','10-Year Treasury Yield'],VIX:['m','VIX','','#','עמוד ראשי'],
  IPO:['e','IPO','','#ipos','הנפקות'],LOCK:['e','Lock-up'],SPLIT:['e','Stock Split','פיצול 1:10: מניה של ‎$1,000 = עשר מניות של ‎$100'],BUYBACK:['e','Buyback'],INSIDER:['e','Insider Trading'],TARGET:['e','Price Target'],INST:['e','Institutional Ownership'],OPT:['e','Options'],SHORT:['e','Short Interest','8% שורט = 8 מכל 100 מניות צפות מוחזקות במכירה בחסר'],VOLAT:['e','Volatility']
};
let GLCAT='';
/* ---------- glossary chart-pattern illustrations (schematic, generated; not a real stock) ---------- */
const GLILL={
  P_CUP:{k:[[0,62],[6,80],[10,78],[22,48],[34,40],[46,50],[58,76],[62,74],[66,69],[70,71],[74,70],[78,82],[86,92],[90,96]],v:[[0,.5],[8,.6],[22,.9],[34,.4],[52,.6],[62,.5],[64,.3],[74,.25],[77,1.6],[80,1.2],[90,.7]],m:[[22,'ספל'],[68,'ידית'],[77,'פריצה']],ln:79},
  P_FLAT:{k:[[0,40],[14,72],[18,80],[24,74],[30,79],[36,73],[44,78],[52,72],[60,78],[66,74],[72,80],[78,90],[90,96]],v:[[0,.6],[16,.8],[24,.5],[60,.3],[72,1.5],[78,1.1],[90,.7]],m:[[42,'טווח צר'],[73,'פריצה']],ln:80.5},
  P_DBL:{k:[[0,82],[10,64],[18,46],[26,58],[34,66],[42,52],[48,43],[56,56],[64,66],[70,67],[78,80],[90,88]],v:[[0,.6],[18,1],[30,.5],[48,.8],[64,.5],[69,1.5],[78,1],[90,.6]],m:[[18,'שפל 1'],[48,'שפל 2'],[66,'אמצע ה-W']],ln:66.5},
  P_BRK:{k:[[0,50],[10,60],[20,57],[34,62],[46,58],[58,63],[64,61],[66,72],[76,80],[90,86]],v:[[0,.5],[40,.45],[62,.4],[64,.45],[66,1.9],[68,1.2],[76,.8],[90,.6]],m:[[66,'מחזור פי 3 מהממוצע']],ln:63.5},
  P_PULL:{k:[[0,30],[14,46],[28,62],[38,74],[44,70],[50,64],[54,62],[58,66],[66,78],[78,88],[90,96]],v:[[0,.6],[30,.9],[44,.45],[54,.3],[58,.8],[66,1],[90,.7]],m:[[54,'נגיעה בממוצע']],ma:1},
  P_CLIMAX:{k:[[0,20],[20,36],[40,52],[56,64],[64,74],[68,86],[70,94],[72,90],[76,76],[82,68],[90,62]],v:[[0,.5],[40,.6],[60,.8],[66,1.4],[69,2],[71,1.8],[74,1.2],[82,.9],[90,.7]],m:[[69,'האצה במחזור שיא','l']]},
  P_RSLEAD:{k:[[0,70],[12,84],[22,74],[34,62],[46,68],[58,64],[68,74],[78,78],[90,82]],rs:[[0,40],[12,58],[22,52],[34,46],[46,56],[58,60],[68,66],[78,72],[90,78]],m:[[84,'קו RS בשיא, המחיר עוד לא','l']]},
};
function glInterp(k,n){ const o=[]; for(let i=0;i<=n;i++){ let j=0; while(j<k.length-2&&k[j+1][0]<i) j++; const [x0,y0]=k[j],[x1,y1]=k[j+1], f=Math.min(1,Math.max(0,(i-x0)/((x1-x0)||1))); const w=(1-Math.cos(f*Math.PI))/2; o.push(y0+(y1-y0)*w+Math.sin(i*2.3)*1.1+Math.sin(i*0.9)*0.7); } return o; }
function glIll(k){ const g=GLILL[k]; if(!g) return ''; const n=90, W=320, H=150, top=8, ph=92, vb=H-8, vh=32;
  const p=glInterp(g.k,n), lo=Math.min(...p)-4, hi=Math.max(...p)+4, X=i=>(i/n*(W-8)+4).toFixed(1), Y=v=>(top+(1-(v-lo)/(hi-lo))*ph).toFixed(1);
  const vol=g.v?glInterp(g.v,n).map((v,i)=>Math.max(.15,v+Math.sin(i*1.7)*.08)):null, vmax=vol?Math.max(...vol):1;
  let h=`<svg viewBox="0 0 ${W} ${H}" class="glill" role="img" aria-label="איור להמחשה" style="direction:ltr">`;
  if(vol) h+=vol.map((v,i)=>`<rect x="${(+X(i)-1.2).toFixed(1)}" y="${(vb-v/vmax*vh).toFixed(1)}" width="2.4" height="${(v/vmax*vh).toFixed(1)}" fill="${v/vmax>.6?'#2ea463':'#30363d'}"/>`).join('');
  if(g.ln!=null) h+=`<line x1="4" x2="${W-4}" y1="${Y(g.ln)}" y2="${Y(g.ln)}" stroke="#d29922" stroke-dasharray="4 3" stroke-width="1"/>`;
  if(g.ma){ const m=p.map((_,i)=>{ const w=p.slice(Math.max(0,i-12),i+1); return w.reduce((a,b)=>a+b,0)/w.length-3; }); h+=`<polyline points="${m.map((v,i)=>`${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="#58a6ff" stroke-width="1.2" stroke-dasharray="3 2"/>`; }
  if(g.rs){ const r=glInterp(g.rs,n), rl=Math.min(...r), rh=Math.max(...r), YR=v=>(top+ph*0.55+(1-(v-rl)/(rh-rl))*ph*0.45).toFixed(1); h+=`<polyline points="${r.map((v,i)=>`${X(i)},${YR(v)}`).join(' ')}" fill="none" stroke="#f0f3f6" stroke-width="1.2"/>`; }
  h+=`<polyline points="${p.map((v,i)=>`${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="#2ea463" stroke-width="1.6"/>`;
  let RSY=null; if(g.rs){ const r=glInterp(g.rs,n), rl=Math.min(...r), rh=Math.max(...r); RSY=i=>+(top+ph*0.55+(1-(r[i]-rl)/(rh-rl))*ph*0.45).toFixed(1); }
  (g.m||[]).forEach(([i,t,md])=>{ const x=+X(i), y=RSY?RSY(i):+Y(p[i]);
    if(md==='l'){ const dy=RSY?28:0; h+=`<line x1="${x-12}" x2="${x-3}" y1="${y+dy}" y2="${y+(RSY?3:0)}" stroke="#8b949e" stroke-width=".8"/><text x="${x-15}" y="${y+dy+3.5}" direction="rtl" text-anchor="start" font-size="10" fill="#c9d1d9">${t}</text>`; return; }
    const up=y>top+30, an=x>W-70?'start':x<70?'end':'middle';
    h+=`<line x1="${x}" x2="${x}" y1="${y+(up?-4:4)}" y2="${y+(up?-16:16)}" stroke="#8b949e" stroke-width=".8"/><text x="${x}" y="${y+(up?-20:27)}" direction="rtl" text-anchor="${an}" font-size="10" fill="#c9d1d9">${t}</text>`; });
  return h+`</svg><small class="glillc">איור סכמטי להמחשה, לא מניה אמיתית${g.v?' · עמודות: מחזור מסחר':''}${g.ln!=null?' · קו מקווקו: רמת הפריצה':''}${g.ma?' · כחול: ממוצע נע':''}${g.rs?' · לבן: קו RS':''}</small>`; }
function glCard(k){ const [t,d]=GLOSS[k], m=GLM[k]||[], en=m[1]&&!t.includes(m[1])?m[1]:'';
  return `<div class="glc" id="gl-${k}" data-k="${esc((t+' '+(m[1]||'')+' '+k+' '+d).toLowerCase())}"><div class="glt"><b>${esc(t)}</b>${en?`<span>${esc(en)}</span>`:''}</div><p>${esc(d)}</p>${GLILL[k]?`<div class="glillw">${glIll(k)}</div>`:''}${m[2]?`<div class="glex">${esc(m[2])}</div>`:''}${m[3]?`<a class="glat" href="${m[3]}">איפה באתר: ${esc(m[4])} ←</a>`:''}</div>`; }
function renderGloss(){
  const box=$('glList'); if(!box) return;
  if(!box.dataset.built){
    box.dataset.built=1;
    const keys=[...Object.keys(GLM).filter(k=>GLOSS[k]), ...Object.keys(GLOSS).filter(k=>!GLM[k])];
    box.innerHTML=`<div class="glsr"><input id="glQ" type="search" placeholder="חפש מונח: EPS, מכפיל רווח, ריבית…" aria-label="חיפוש במילון"></div>
      <div class="glch" id="glCh"><button class="on" data-c="">הכול</button>${GLC.map(([c,l])=>`<button data-c="${c}">${l}</button>`).join('')}</div>
      <p class="glnone hidden" id="glNone">לא נמצא מונח מתאים.</p>
      ${GLC.map(([c,l])=>{ const ks=keys.filter(k=>(GLM[k]||['b'])[0]===c); return ks.length?`<div class="glb" data-c="${c}"><h3>${l}</h3><div class="gl">${ks.map(glCard).join('')}</div></div>`:''; }).join('')}`;
    $('glQ').addEventListener('input',glFilter);
    $('glCh').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; GLCAT=b.dataset.c; $('glCh').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); glFilter(); });
    const n=$('glossary').querySelector('.sub'); if(n) n.textContent=`${keys.length} מונחים שחוזרים באתר, בהסבר קצר. בכל מקום באתר שיש סימן ? אפשר ללחוץ ולקבל את ההסבר.`;
  }
  const m=location.hash.match(/^#glossary\/(\w+)/);
  if(m){ const el=document.getElementById('gl-'+m[1]); if(el){ if($('glQ').value||GLCAT){ $('glQ').value=''; GLCAT=''; $('glCh').querySelectorAll('button').forEach((x,i)=>x.classList.toggle('on',i===0)); glFilter(); }
    requestAnimationFrame(()=>{ el.scrollIntoView({block:'center'}); el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),1600); }); } }
}
function glFilter(){ const v=$('glQ').value.trim().toLowerCase(); let any=0;
  document.querySelectorAll('#glList .glb').forEach(b=>{ let n=0; b.querySelectorAll('.glc').forEach(c=>{ const ok=(!GLCAT||b.dataset.c===GLCAT)&&(!v||c.dataset.k.includes(v)); c.classList.toggle('hidden',!ok); if(ok) n++; }); b.classList.toggle('hidden',!n); any+=n; });
  $('glNone').classList.toggle('hidden',!!any); }

/* ---------- "updated X minutes ago" labels ---------- */
function ilNow(){ const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Jerusalem'})); return d; }
function freshTxt(s){
  s=String(s||'').split(' · ממוצע')[0].trim(); if(!s) return '';
  let m=s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s*·?\s*(\d{1,2}):(\d{2})/);
  if(m){ const t=new Date(+m[3],m[2]-1,+m[1],+m[4],+m[5]), min=Math.round((ilNow()-t)/6e4);
    if(min<1) return 'עודכן עכשיו'; if(min<60) return `עודכן לפני ${min} דק׳`; if(min<120) return 'עודכן לפני שעה';
    if(min<24*60) return `עודכן לפני ${Math.round(min/60)} שעות`; return `עודכן ${+m[1]}.${+m[2]} · ${m[4]}:${m[5]}`; }
  m=s.match(/^(\d{4})-(\d\d)-(\d\d)$/); if(m) return `עודכן ${+m[3]}.${+m[2]}`;
  m=s.match(/^(.*?)(\d{1,2})\.(\d{1,2})\.(\d{4})/); if(m) return `${m[1]||'נכון ל-'}${+m[2]}.${+m[3]}`.replace('נכון ל- ','נכון ל-');
  return s;
}
function renderFresh(){
  try{ renderTop(); newsRail(); }catch(e){}
  const pm=FALLBACK.premarket||{};
  const src={brief:OVERVIEW&&OVERVIEW.asOf, sectors:SECTORS&&SECTORS.asOf, themes:THEMES&&THEMES.asOf, breadth:FALLBACK.breadth&&FALLBACK.breadth.asOf,
    ytd:FALLBACK.ytd&&FALLBACK.ytd.asOf&&('נכון לסגירת '+FALLBACK.ytd.asOf), news:NEWS[0]&&NEWS[0].date, movers:(FALLBACK.movers||{}).asOf};
  document.querySelectorAll('[data-fr]').forEach(el=>{ el.textContent=(LIVE_R&&['themes','sectors','breadth'].includes(el.dataset.fr))?(mktOpen()?`לייב · ${liveTm()}`:`נכון לסגירת ${liveDay()}`):freshTxt(src[el.dataset.fr]); });
  if(OVERVIEW&&OVERVIEW.asOf) document.querySelector('.stamp').textContent = freshTxt(OVERVIEW.asOf);
}
setInterval(renderFresh, 60000);


/* ---------- quarterly fundamentals (SEC EDGAR, US filers) ---------- */
function fmtBig(v){ if(v===0) return '$0'; const a=Math.abs(v); const s=v<0?'-':''; return a>=1e12?s+'$'+(a/1e12).toFixed(2)+'T':a>=1e9?s+'$'+(a/1e9).toFixed(a>=1e11?0:1)+'B':a>=1e6?s+'$'+(a/1e6).toFixed(0)+'M':s+'$'+Math.round(a/1e3)+'K'; }
function qLbl(e){ const d=new Date(e+'T00:00:00'); return 'Q'+(Math.floor(d.getMonth()/3)+1)+' '+String(d.getFullYear()).slice(2); }
function fundChart(title,q,series,isEps,gl,lbl){
  const LB=lbl||qLbl;
  const W=340,H=170,L=46,R=6,T=8,B=22, n=q.length, all=series.flatMap(s=>s.v).filter(v=>v!=null);
  if(!all.length) return '';
  let mx=Math.max(0,...all), mn=Math.min(0,...all); if(mx===mn) mx=mn+1;
  const y=v=>T+(mx-v)/(mx-mn)*(H-T-B), gw=(W-L-R)/n, bw=Math.max(2,(gw*0.72)/series.length);
  const ticks=[mn,0,(mx+mn)/2,mx].filter((v,i,a)=>a.indexOf(v)===i&&(v===0||Math.abs(v)>=(mx-mn)*0.15));
  const fmt=v=>isEps==='pct'?(v>0?'+':'')+Math.round(v)+'%':isEps?(v<0?'-$':'$')+Math.abs(v).toFixed(2):fmtBig(v);
  let g=ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="${v===0?'#3a4660':'#1f2a3d'}" stroke-dasharray="${v===0?'':'3 3'}"/><text x="${L-5}" y="${y(v)+3.5}" text-anchor="end">${fmt(v)}</text>`).join('');
  series.forEach((s,si)=>s.v.forEach((v,i)=>{ if(v==null) return; const x=L+i*gw+(gw-bw*series.length)/2+si*bw, y0=y(0), y1=y(v);
    g+=`<rect x="${x.toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="${(bw-0.6).toFixed(1)}" height="${Math.max(0.8,Math.abs(y1-y0)).toFixed(1)}" rx="1" fill="${v<0&&series.length===1?'#ef4444':s.c}"><title>${LB(q[i])} · ${s.n}: ${fmt(v)}</title></rect>`; }));
  q.forEach((e,i)=>{ if(i%4===n%4||i===n-1) g+=`<text x="${(i===n-1?W-R:L+i*gw+gw/2).toFixed(1)}" y="${H-6}" text-anchor="${i===n-1?'end':'middle'}">${LB(e)}</text>`; });
  const meta=esc(JSON.stringify({W,H,L,R,T,B,mx,mn,n,e:isEps==='pct'?2:isEps?1:0,q:q.map(LB),s:series.map(x=>({n:x.n,c:x.c,v:x.v}))}));
  g+=`<g class="xh" style="display:none"><line class="xv" y1="${T}" y2="${H-B}" stroke="#8b97ad" stroke-dasharray="3 3"/><line class="xhz" x1="${L}" x2="${W-R}" stroke="#8b97ad" stroke-dasharray="3 3"/><rect class="xyb" x="0" width="${L-2}" height="15" rx="3" fill="#2a3550"/><text class="xyt" x="${L-5}" text-anchor="end" style="fill:#e8edf6"></text><rect class="xqb" height="15" rx="3" fill="#2a3550"/><text class="xqt" text-anchor="middle" style="fill:#e8edf6"></text></g>`;
  return `<div class="fch"><div class="fct">${title}${gl?gq(gl):''}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}" data-m="${meta}">${g}</svg><div class="fcv"></div><div class="fcl">${series.map(s=>`<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')}${series.length===1&&series[0].v.some(v=>v!=null&&v<0)?`<span><i style="background:#ef4444"></i>${isEps==='pct'?'ירידה':'ערך שלילי'}</span>`:''}</div></div>`;
}
/* crosshair on the quarterly charts: vertical line on the quarter, horizontal line at the finger / mouse, the value on the right */
function fchMove(ev){
  const sv=ev.target.closest&&ev.target.closest('.fch svg'); if(!sv) return;
  const m=JSON.parse(sv.dataset.m), r=sv.getBoundingClientRect(), k=m.W/r.width;
  const px=(ev.clientX-r.left)*k, py=Math.min(m.H-m.B,Math.max(m.T,(ev.clientY-r.top)*k));
  const gw=(m.W-m.L-m.R)/m.n, i=Math.min(m.n-1,Math.max(0,Math.floor((px-m.L)/gw))), cx=m.L+i*gw+gw/2;
  const val=m.mx-(py-m.T)/(m.H-m.T-m.B)*(m.mx-m.mn), fmt=v=>v==null?'—':m.e===2?(v>0?'+':'')+Math.round(v)+'%':m.e?(v<0?'-$':'$')+Math.abs(v).toFixed(2):fmtBig(v);
  const xh=sv.querySelector('.xh'); xh.style.display='';
  xh.querySelector('.xv').setAttribute('x1',cx); xh.querySelector('.xv').setAttribute('x2',cx);
  xh.querySelector('.xhz').setAttribute('y1',py); xh.querySelector('.xhz').setAttribute('y2',py);
  xh.querySelector('.xyb').setAttribute('y',py-7.5); const yt=xh.querySelector('.xyt'); yt.setAttribute('y',py+3.5); yt.textContent=fmt(val);
  const qb=xh.querySelector('.xqb'), qt=xh.querySelector('.xqt'), qx=Math.min(m.W-m.R-24,Math.max(m.L+24,cx));
  qb.setAttribute('x',qx-24); qb.setAttribute('width',48); qb.setAttribute('y',m.H-m.B+2); qt.setAttribute('x',qx); qt.setAttribute('y',m.H-m.B+13); qt.textContent=m.q[i];
  /* year-over-year: the same quarter a year earlier (4 columns back); skipped when that quarter is missing, zero or negative */
  const yoy=x=>{ const a=x.v[i], b=i>=4?x.v[i-4]:null; if(a==null||b==null||b<=0) return ''; const g=(a/b-1)*100; return Math.abs(g)>999?'':` <span class="num ${g>=0?'up':'down'}">${pct(g,Math.abs(g)<10?1:0)}</span> <small>מול ${esc(m.q[i-4])}</small>`; };
  sv.parentElement.querySelector('.fcv').innerHTML=`<b>${esc(m.q[i])}</b>`+m.s.map(x=>` · <span><i style="background:${x.c}"></i>${esc(x.n)} <span class="num">${fmt(x.v[i])}</span>${yoy(x)}</span>`).join('');
}
function fchOut(ev){ const sv=ev.target; if(!(sv instanceof SVGSVGElement)||!sv.closest('.fch')) return; sv.querySelector('.xh').style.display='none'; sv.parentElement.querySelector('.fcv').innerHTML=''; }
document.addEventListener('pointermove',fchMove); document.addEventListener('pointerdown',fchMove);
document.addEventListener('pointerleave',fchOut,true);
/* quarterly growth: EPS and revenue vs the same quarter a year earlier, last 8 quarters (from the filings) */
/* annual view of the quarterly data: each bar = 4 consecutive quarters ending at the labelled quarter (balance sheet: value at that quarter) */
function fundAnnual(f){ const q=f.q||[], n=q.length, k=Math.floor(n/4); if(k<2) return null;
  const E=[]; for(let i=0;i<k;i++) E.push(n-1-4*(k-1-i));
  const ok=e=>(new Date(q[e])-new Date(q[e-3]))/864e5>=240&&(new Date(q[e])-new Date(q[e-3]))/864e5<=300;
  const flow=a=>E.map(e=>{ if(!a||!ok(e)) return null; const v=a.slice(e-3,e+1); return v.every(x=>x!=null)?v.reduce((x,y)=>x+y,0):null; });
  const bal=a=>E.map(e=>a&&ok(e)?(a[e]==null?null:a[e]):null);
  return {q:E.map(e=>q[e]), rev:flow(f.rev), op:flow(f.op), ni:flow(f.ni), fcf:flow(f.fcf), gp:flow(f.gp), opex:flow(f.opex), eps:flow(f.eps), assets:bal(f.assets), liab:bal(f.liab)}; }
function revStrip(f){ const A=fundAnnual(f); if(!A||!A.rev) return ''; const r=A.rev, n=r.length;
  const y=i=>r[i]!=null&&r[i-1]!=null&&r[i-1]>0?r[i]/r[i-1]-1:null, f1=v=>v==null?'—':(v>=0?'+':'')+(v*100).toFixed(1)+'%', cl=v=>v==null?'':v>=0?'up':'dn';
  const ttm=n>=2?y(n-1):null, ys=[n-1,n-2,n-3].filter(i=>i>=1).map(y), avg=ys.length===3&&ys.every(v=>v!=null)?ys.reduce((a,b)=>a+b,0)/3:null;
  const cg=n>=4&&r[n-1]!=null&&r[n-4]!=null&&r[n-4]>0&&r[n-1]>0?Math.pow(r[n-1]/r[n-4],1/3)-1:null;
  if(ttm==null&&avg==null&&cg==null) return '';
  const it=(l,v)=>`<span class="rvs">${l}: <b class="${cl(v)}" dir="ltr">${f1(v)}</b></span>`;
  return `<div class="rvstrip"><span class="rvl">צמיחת הכנסות:</span>${it('TTM',ttm)}${it('ממוצע 3 שנים',avg)}${it('<bdi>CAGR</bdi> 3 שנים',cg)}</div>`; }
function annualCharts(f){ const A=fundAnnual(f); if(!A) return '';
  const lb=e=>'12M '+qLbl(e), yy=a=>a.map((v,i)=>i>=1&&v!=null&&a[i-1]!=null&&a[i-1]>0?Math.round((v/a[i-1]-1)*1000)/10:null).slice(1), qq=A.q.slice(1);
  const g=[fundChart('צמיחה שנתית של רווח למניה (EPS)',qq,[{n:'שינוי מול 12 החודשים הקודמים',c:'#a855f7',v:yy(A.eps)}],'pct','YOY',lb),
           fundChart('צמיחה שנתית של הכנסות',qq,[{n:'שינוי מול 12 החודשים הקודמים',c:'#5b8cff',v:yy(A.rev)}],'pct','YOY',lb)].filter(Boolean);
  const ch=[fundChart('הכנסות ורווח תפעולי',A.q,[{n:'הכנסות',c:'#5b8cff',v:A.rev},{n:'רווח תפעולי',c:'#f59e0b',v:A.op}],false,'F_REVOP',lb),
    fundChart('רווח נקי',A.q,[{n:'רווח נקי',c:'#eab308',v:A.ni}],false,'F_NI',lb),
    fundChart('תזרים מזומנים חופשי',A.q,[{n:'תזרים חופשי',c:'#22b8cf',v:A.fcf}],false,'FCF',lb),
    fundChart('רווח גולמי והוצאות תפעול',A.q,[{n:'רווח גולמי',c:'#5b8cff',v:A.gp},{n:'הוצאות תפעול',c:'#ef4444',v:A.opex}],false,'F_GP',lb),
    fundChart('רווח למניה (EPS)',A.q,[{n:'EPS מדולל',c:'#a855f7',v:A.eps}],true,'F_EPS',lb),
    fundChart('מאזן',A.q,[{n:'נכסים',c:'#2ea463',v:A.assets},{n:'התחייבויות',c:'#ec4899',v:A.liab}],false,'F_BAL',lb)].filter(Boolean);
  if(!ch.length) return '';
  return (g.length?`<h3 class="sph3">צמיחה שנתית${gq('YOY')}</h3><div class="fgrid">${g.join('')}</div>`:'')+`<h3 class="sph3">נתונים שנתיים</h3>${revStrip(f)}<div class="fgrid">${ch.join('')}</div><p class="legend">כל עמודה היא סכום של 4 רבעונים רצופים שמסתיימים ברבעון המסומן (12 חודשים), ובמאזן הערך בסוף אותו רבעון. אלה לא שנות כספים רשמיות, והמקור הוא הדוחות לרשות ניירות הערך (GAAP).</p>`; }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-fv]'); if(!b) return; const w=b.closest('.fvw'); if(!w) return; w.querySelectorAll('[data-fv]').forEach(x=>x.classList.toggle('on',x===b)); w.querySelectorAll('[data-fvb]').forEach(x=>{ x.hidden=x.dataset.fvb!==b.dataset.fv; }); });
function growthChart(f){ const q=f.q||[], n=q.length; if(n<9) return '';
  const yy=a=>a?a.map((v,i)=>i>=4&&v!=null&&a[i-4]!=null&&a[i-4]>0?Math.round((v/a[i-4]-1)*1000)/10:null).slice(4):[];
  const qq=q.slice(4), E=yy(f.eps), R=yy(f.rev);
  const ch=[fundChart('צמיחת רווח למניה (EPS)',qq,[{n:'שינוי מול שנה קודמת',c:'#a855f7',v:E}],'pct','YOY'),
            fundChart('צמיחת הכנסות',qq,[{n:'שינוי מול שנה קודמת',c:'#5b8cff',v:R}],'pct','YOY')].filter(Boolean);
  return ch.length?`<h3 class="sph3">צמיחה רבעונית${gq('YOY')}</h3><div class="fgrid">${ch.join('')}</div><p class="legend">כל עמודה: השינוי לעומת אותו רבעון שנה קודם, לפי הדוחות לרשות ניירות הערך (GAAP). רבעון שהבסיס שלו הפסד לא מוצג.</p>`:''; }
async function loadFund(t,el){   /* el: another container (the quick view) instead of the stock page's #spFund */
  const box=el||$('spFund'); if(!box) return;
  try{
    const r=await fetch('fund/'+encodeURIComponent(t)+'.json',{cache:'no-cache'}); if(!r.ok) return;
    const f=await r.json(); FUNDC[t]=fundFix(t,f); if(el){ if(!el.isConnected) return; } else if(location.hash!=='#stock/'+t && decodeURIComponent(location.hash.slice(7)).toUpperCase()!==t) return;
    const q=f.q;
    const ch=[
      fundChart('הכנסות ורווח תפעולי',q,[{n:'הכנסות',c:'#5b8cff',v:f.rev},{n:'רווח תפעולי',c:'#f59e0b',v:f.op}],false,'F_REVOP'),
      fundChart('רווח נקי',q,[{n:'רווח נקי',c:'#eab308',v:f.ni}],false,'F_NI'),
      fundChart('תזרים מזומנים חופשי',q,[{n:'תזרים חופשי',c:'#22b8cf',v:f.fcf}],false,'FCF'),
      fundChart('רווח גולמי והוצאות תפעול',q,[{n:'רווח גולמי',c:'#5b8cff',v:f.gp},{n:'הוצאות תפעול',c:'#ef4444',v:f.opex}],false,'F_GP'),
      fundChart('רווח למניה (EPS)',q,[{n:'EPS מדולל',c:'#a855f7',v:f.eps}],true,'F_EPS'),
      fundChart('מאזן',q,[{n:'נכסים',c:'#2ea463',v:f.assets},{n:'התחייבויות',c:'#ec4899',v:f.liab}],false,'F_BAL')
    ].filter(Boolean);
    if(!ch.length) return;
    const dmy=d=>{ const p=String(d||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}.${p[0]}`:''; }, lastQ=q[q.length-1], rp0=REPORTS.find(r=>r.t===t);
    const newer=rp0&&rp0.date>lastQ&&rp0.date>(f.asOf||'')?`<br>הדוח האחרון (${esc(rp0.q||'')}, ${dmy(rp0.date)}) עוד לא מופיע כאן: הוא ייכנס אחרי שהחברה תגיש את הדוח המלא לרשות ניירות הערך, בדרך כלל תוך כמה שבועות.`:'';
    const stamp=`<p class="fstamp">הרבעון האחרון בנתונים: ${qLbl(lastQ)} (הרבעון שהסתיים ב-${dmy(lastQ)}) · עודכן ${dmy(f.asOf)}${newer}</p>`;
    const qHtml=growthChart(f).replace('<h3 class="sph3">צמיחה רבעונית',stamp+'<h3 class="sph3">צמיחה רבעונית')+`<h3 class="sph3">נתונים רבעוניים${gq('F_Q')}</h3>${revStrip(f)}<div class="fgrid">${ch.join('')}</div><p class="legend">${q.length} הרבעונים האחרונים, מתוך הדוחות שהחברה הגישה לרשות ניירות הערך האמריקאית (SEC EDGAR). תזרים חופשי = תזרים מפעילות שוטפת פחות השקעות ברכוש קבוע. רבעון רביעי מחושב לפעמים מהדוח השנתי. נתונים בלבד, לא המלצה.</p>`;
    const aHtml=annualCharts(f);
    box.innerHTML=aHtml?`<div class="fvw"><div class="fvsw"><button type="button" data-fv="q" class="on">רבעוני</button><button type="button" data-fv="y">שנתי</button></div><div data-fvb="q">${qHtml}</div><div data-fvb="y" hidden>${aHtml}</div></div>`:qHtml;
    box.insertAdjacentHTML('afterbegin',`<div class="fxl"><button type="button" class="fxcsv" data-fcsv="${esc(t)}">ייצוא ל-Excel</button></div>`);
    if(!el){ try{ rpTidy(); }catch(e){} }
  }catch(e){}
}


/* "השוק ב-30 שניות" index line: live index levels in the session (live.json, every 5 min), pre-market SPY/QQQ before the open, else the last close */
/* "חדשות חשובות" beside the brief (desktop): the latest main news items */
function renderBriefNews(){
  const N=(FALLBACK.news||[]).filter(n=>n.k!=='stock').slice(0,5); if(!$('bnList')) return;
  $('bnList').innerHTML=N.map(n=>`<li><i class="${n.tone==='pos'?'pos':n.tone==='neg'?'neg':''}"></i><div><b>${esc(n.title)}</b><small>${n.time?esc(n.time)+' · ':''}${esc((n.date||'').split('-').reverse().slice(0,2).map(Number).join('.'))}</small></div></li>`).join('');
}
function renderBriefSum(){
  const o=OVERVIEW||{}, sp=(k,d)=>`${k} <span class="num ${d>0?'up':d<0?'down':'flat'}">${pct(d,2)}</span>`;
  const nyDay=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
  const L=LIVE&&LIVE.idx&&LIVE.date===nyDay&&liveOn()?LIVE.idx:null;
  let h='';
  if(L){ const n={'^GSPC':'S&P 500','^IXIC':'נאסד״ק','^DJI':'דאו'};
    h=Object.keys(n).filter(k=>L[k]).map(k=>sp(n[k],L[k][1])).join(' · ')+` <small class="flat">· ${mktOpen()?'לייב '+esc((LIVE.asOf||'').split('·').pop().trim()):'בסגירה'}</small>`; }
  else { const pm=FALLBACK.premarket||{}, il=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jerusalem'});
    if(pm.date===il&&(pm.rows||[]).length&&(pm.rows[0].kind==='pre'))
      h=pm.rows.filter(r=>r.t==='SPY'||r.t==='QQQ').map(r=>sp(r.n.replace(' 100',''),r.c)).join(' · ')+` <small class="flat">· מסחר מקדים ${esc((pm.asOf||'').split('·').pop().trim())}</small>`;
    else if(LIVE&&LIVE.idx&&LIVE.date){ const n={'^GSPC':'S&P 500','^IXIC':'נאסד״ק','^DJI':'דאו'}, dd=String(LIVE.date).split('-');   /* the last finished session, from the live file (not the hand-written overview) */
      h=Object.keys(n).filter(k=>LIVE.idx[k]).map(k=>sp(n[k],LIVE.idx[k][1])).join(' · ')+` <small class="flat">· סגירת ${+dd[2]}.${+dd[1]}</small>`; }
    else h=((o.market||{}).idx||[]).slice(0,3).map(x=>sp(esc(x.k).replace('דאו ג׳ונס','דאו'),x.d)).join(' · '); }
  $('briefSum').innerHTML=h;
}
function renderPremarket(){
  const pm=FALLBACK.premarket||{}, rows=pm.rows||[];
  const il=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Jerusalem'})), day=il.getDay(), mins=il.getHours()*60+il.getMinutes();
  const weekday = day>=1 && day<=5;
  const today = il.getFullYear()+'-'+String(il.getMonth()+1).padStart(2,'0')+'-'+String(il.getDate()).padStart(2,'0');
  let html='';
  if(rows.length && pm.date===today){
    const lbl = (rows[0].kind==='post'?'מסחר מאוחר':'מסחר מקדים')+gq('PRE');
    html=`<span class="pml">${lbl}</span>`+rows.map(r=>`<span class="pmi"><b>${esc(r.n)}</b>${r.kind==='x'?'':` <span class="t">${esc(r.t)}</span>`} <span class="num pmp">$${pxFmt(r.p)}</span> <span class="num ${r.c>0?'up':r.c<0?'down':'flat'}">${pct(r.c,2)}</span></span>`).join('')+`<span class="pmt">עודכן ${esc(pm.asOf||'')} · בעיכוב קל · Yahoo Finance</span>`;
  } else if(false){
    html=`<span class="pml">מסחר מקדים${gq('PRE')}</span><span class="pmi">SPY ו-QQQ יוצגו כאן מ-11:00 (שעון ישראל), כשהמסחר המקדים בארה״ב נפתח, ויתעדכנו כל 15 דקות עד הפתיחה ב-16:30.</span>`;
  }
  $('pmBox').classList.toggle('hidden',!html); $('pmBox').innerHTML=html;
}
renderPremarket();

/* ---------- today's 10%+ movers strip ---------- */
function renderMovers(){
  const N=(FALLBACK.news||[]).filter(n=>n.k!=='stock').slice(0,10), m=FALLBACK.movers||{}, up=m.rows||[], dn=[];
  if(!N.length && !up.length && !dn.length){ $('mvWrap').classList.add('hidden'); return; }
  $('mvWrap').classList.remove('hidden');
  const news=N.map(n=>`<a class="nw" href="#news-all" title="${esc(n.body||'')}"><i class="${n.tone==='pos'?'up':n.tone==='neg'?'down':'flat'}">●</i>${esc(n.title)}</a>`).join('<span class="sep">·</span>');
  const mv=(up.length||dn.length)?`<span class="mvlab">${m.pre?'זינוק במסחר המקדים:':'מניות בתנועה חריגה:'}</span>`+up.map(r=>`<a class="mvt" href="#stock/${encodeURIComponent(r.t)}" title="${esc(r.n)}">${esc(r.t)}<b class="up">+${r.p.toFixed(1)}%</b></a>`).join('')+dn.map(r=>`<a class="mvt" href="#stock/${encodeURIComponent(r.t)}" title="${esc(r.n)}">${esc(r.t)}<b class="down">${r.p.toFixed(1)}%</b></a>`).join(''):'';
  const one=news+(mv?'<span class="sep">|</span>'+mv:'')+'<span class="sep">|</span>';
  $('mvStrip').innerHTML=one+one;
  $('mvStrip').style.setProperty('--dur',Math.max(40,(N.length*9+(up.length+dn.length)*2))+'s');
}
renderMovers();


/* ---------- insider trades (SEC Form 4) ---------- */
const INSC={};
async function loadIns(t){ if(t in INSC) return INSC[t]; try{ const r=await fetch('ins/'+encodeURIComponent(t)+'.json',{cache:'no-cache'}); INSC[t]=r.ok?await r.json():[]; }catch(e){ INSC[t]=[]; } return INSC[t]; }
const fmtUsd=v=>v>=1e9?'$'+(v/1e9).toFixed(1)+'B':v>=1e6?'$'+(v/1e6).toFixed(1)+'M':'$'+Math.round(v/1e3)+'K';
const roleHe=r=>{ const x=(r||'').toLowerCase(); return /chief executive|\bceo\b/.test(x)?'מנכ"ל':/chief financial|\bcfo\b/.test(x)?'סמנכ"ל כספים':/chair/.test(x)?'יו"ר':/president/.test(x)?'נשיא':/director/.test(x)?'דירקטור':/10%/.test(x)?'בעל מניות 10%':/officer|chief|vp|vice/.test(x)?'נושא משרה':(r||''); };
function insRow(r,showT){ const d=r.date.split('-').reverse().slice(0,2).join('.');
  return `<a class="insr" href="${showT?'#stock/'+encodeURIComponent(r.t):esc(r.url)}" ${showT?'':'target="_blank" rel="noopener"'}>
    ${showT?`<b class="num">${esc(r.t)}</b>`:''}<span class="insw"><span dir="auto">${esc(r.who)}</span><small>${esc(roleHe(r.role))}${showT?' · '+esc(r.co):''}</small></span>
    <span class="insv ${r.type==='P'?'up':'down'}">${r.type==='P'?'קנה':'מכר'} ${fmtUsd(r.val)}${r.plan&&r.type==='S'?' <small class="flat">תוכנית</small>':''}</span><span class="insd num">${d}</span></a>`; }
async function renderSpIns(t){ const l=await loadIns(t); const el=$('spIns'); if(!el||!l.length) return;
  const b=l.filter(r=>r.type==='P').reduce((a,r)=>a+r.val,0), sl=l.filter(r=>r.type==='S').reduce((a,r)=>a+r.val,0);
  el.innerHTML=`<h3 class="sph3">מנהלים קונים ומוכרים · 30 יום${gq('INSIDER')}</h3><p class="legend" style="margin-top:0">${b?`קניות <span class="up num">${fmtUsd(b)}</span>`:''}${b&&sl?' · ':''}${sl?`מכירות <span class="down num">${fmtUsd(sl)}</span>`:''}</p><div class="cardx">${l.slice(0,6).map(r=>insRow(r,false)).join('')}</div>`; }


/* ---------- daily recap (after the close, data.recap from the nightly update) ---------- */
function renderRecap(){
  const R=FALLBACK.recap, sec=$('recap'); if(!sec) return; if(!R||!R.text){ sec.classList.add('hidden'); return; } sec.classList.remove('hidden');
  const P=v=>`<span class="num ${v>=0?'up':'down'}">${pct(v,v!=null&&Math.abs(v)<10?2:1)}</span>`;
  const tk=l=>l.map(x=>`<a href="#stock/${encodeURIComponent(x[0]||x.t)}">${esc(x[0]||x.t)} <span class="${(x[1]??x.p)>=0?'up':'down'}">${pct(x[1]??x.p,1)}</span></a>`).join('');
  const rows=(l,f)=>l.map(f).join('');
  $('rcFr').textContent=R.asOf;
  $('rcBody').innerHTML=`<p class="rctx">${esc(R.text||'')}</p>`;
}

/* ---------- screener data (screen.json): P/E, P/S, margin, revenue growth, insider buys, next report, % buy ---------- */
let SCR=null, scrP=null;
function loadScr(){ if(scrP) return scrP;
  scrP=fetch('screen.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{ SCR=(d&&d.x)||{}; try{ renderWatch(); }catch(e){} try{ renderScr(); }catch(e){} }).catch(()=>{ scrP=null; SCR=SCR||{}; });
  return scrP; }
const dm=iso=>{ const p=String(iso||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}`:''; };

/* ---------- watchlists: up to 6 named lists, 60 stocks each. WATCH = the stocks of the list in use (the pages, the floating "my list" and the home section show that list);
   the star on a stock is lit when the stock is in any list. Kept in this browser (wsLists) and, signed in, in the account (unsafeMetadata.lists; "watch" = all lists together, for the alert mails).
   Sync: the side that changed last wins (WLTS); which list is in use stays per device ---------- */
const WL_MAX=6;
function wlClean(a){ const seen=new Set(); return (Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object').slice(0,WL_MAX).map((x,i)=>{ let id=String(x.id||'w'+(i+1)).replace(/[^a-z0-9]/gi,'').slice(0,12)||'w'+(i+1); while(seen.has(id)) id+='x'; seen.add(id);
  return {id,n:String(x.n||'רשימה '+(i+1)).trim().slice(0,24)||'רשימה '+(i+1),L:[...new Set((Array.isArray(x.L)?x.L:[]).filter(t=>typeof t==='string'&&t&&t.length<=10))].slice(0,60)}; }); }
let WL=[], WLA='', WLTS=0;
try{ const o=JSON.parse(localStorage.getItem('wsLists')||'null'); if(o&&Array.isArray(o.l)&&o.l.length){ WL=wlClean(o.l); WLA=String(o.a||''); WLTS=+o.ts||0; } }catch(e){}
if(!WL.length){ let L=[]; try{ L=JSON.parse(localStorage.getItem('wsWatch')||'[]'); }catch(e){} WL=wlClean([{id:'w1',n:'הרשימה שלי',L}]); }   /* the single list from before */
if(!WL.some(x=>x.id===WLA)) WLA=WL[0].id;
function wlCur(){ return WL.find(x=>x.id===WLA)||WL[0]; }
function wlAll(){ return [...new Set([].concat(...WL.map(x=>x.L)))]; }   /* every stock in any list */
let WATCH=wlCur().L.slice();
function wlStore(){ try{ localStorage.setItem('wsLists',JSON.stringify({a:WLA,ts:WLTS,l:WL})); localStorage.setItem('wsWatch',JSON.stringify(WATCH)); }catch(e){} }
function saveWatch(){ wlCur().L=WATCH.slice(0,60); WLTS=Date.now(); wlStore(); try{ accPush(); }catch(e){} }
const inWatch=t=>WATCH.includes(t), inAnyList=t=>WL.some(x=>x.L.includes(t));
function watchBtn(t){ const on=inAnyList(t), many=WL.length>1; return `<button type="button" class="wbtn${on?' w1':''}" data-w="${esc(t)}" aria-pressed="${on}"${many?' aria-haspopup="true"':''} title="${many?'בחירת רשימות מעקב למניה':on?'הסרה ממניות במעקב':'הוספה למניות שלי'}">${on?'★ במעקב':'☆ מעקב'}</button>`; }
function wlBtns(){ document.querySelectorAll('.wbtn[data-w]').forEach(b=>{ b.outerHTML=watchBtn(b.dataset.w); }); }
function wlRefresh(){ WATCH=wlCur().L.slice(); renderWatch(); wlBtns(); const m=$('wlMenu'); if(m&&!m.hidden) wlMenuFill(m.dataset.t); }
function toggleWatch(t){ WATCH=inWatch(t)?WATCH.filter(x=>x!==t):[t,...WATCH].slice(0,60); saveWatch(); renderWatch(); wlBtns(); }
function wlToggle(id,t){ const x=WL.find(y=>y.id===id); if(!x) return; if(x.L.includes(t)) x.L=x.L.filter(y=>y!==t); else { if(x.L.length>=60){ toast(`הרשימה "${x.n}" מלאה (60 מניות)`); return; } x.L=[t,...x.L]; } WLTS=Date.now(); WATCH=wlCur().L.slice(); wlStore(); try{ accPush(); }catch(e){} wlRefresh(); }
function wlUse(id){ if(!WL.some(x=>x.id===id)) return; WLA=id; WATCH=wlCur().L.slice(); wlStore(); wlRefresh(); }   /* the list in use: per device, not a change to the lists */
function wlNew(){ if(WL.length>=WL_MAX){ toast(`אפשר עד ${WL_MAX} רשימות`); return; } WEDIT=1;   /* a new list opens in edit mode: its name is the first thing to set */ let k=WL.length+1; while(WL.some(x=>x.n==='רשימה '+k)) k++; const x={id:'w'+Date.now().toString(36).slice(-7),n:'רשימה '+k,L:[]}; WL.push(x); WLA=x.id; WLTS=Date.now(); WATCH=[]; wlStore(); try{ accPush(); }catch(e){} wlRefresh(); const i=$('wlName'); if(i){ i.focus(); i.select(); } }
function wlRename(id,n){ const x=WL.find(y=>y.id===id); n=String(n||'').trim().slice(0,24); if(!x||!n||n===x.n) return; x.n=n; WLTS=Date.now(); wlStore(); try{ accPush(); }catch(e){} wlRefresh(); }
function wlDel(id){ if(WL.length<2) return; const x=WL.find(y=>y.id===id); if(!x) return; WL=WL.filter(y=>y.id!==id); if(WLA===id) WLA=WL[0].id; WLTS=Date.now(); WATCH=wlCur().L.slice(); wlStore(); try{ accPush(); }catch(e){} wlRefresh(); toast(`הרשימה "${x.n}" נמחקה`); }
/* the lists bar on the watchlist page: a tab per list, a new list, the name of the list in use, delete (asks once more) */
function renderWlBar(){ const el=$('wlBar'); if(!el) return; const c=wlCur(); if(el.contains(document.activeElement)&&document.activeElement.id==='wlName'&&el.dataset.id===c.id) return;   /* typing the name: leave the field alone */
  el.dataset.id=c.id; el.innerHTML=`<div class="wlt" role="group" aria-label="רשימות מעקב">${WL.map(x=>`<button type="button" data-wlu="${x.id}" aria-pressed="${x.id===c.id}" class="${x.id===c.id?'on':''}"><bdi>${esc(x.n)}</bdi><small class="num">${x.L.length}</small></button>`).join('')}${WL.length<WL_MAX?'<button type="button" class="wlnew" data-wlnew>+ רשימה חדשה</button>':''}<button type="button" class="wled${WEDIT?' on':''}" data-wedit aria-pressed="${!!WEDIT}">${WEDIT?'סיום':'עריכה'}</button></div>`+
    (!WEDIT?'':`<div class="wle"><label for="wlName">שם הרשימה</label><input id="wlName" maxlength="24" value="${esc(c.n)}" autocomplete="off">${WL.length>1?`<button type="button" class="tx" data-wldel="${c.id}">מחיקת הרשימה</button>`:''}</div>`); }
/* several lists: the star opens a small menu with a tick per list */
function wlMenuFill(t){ const m=$('wlMenu'); if(!m) return; m.dataset.t=t; m.innerHTML=`<div class="wlmh"><b dir="ltr">${esc(t)}</b><span>ברשימות</span></div>`+WL.map(x=>{ const on=x.L.includes(t); return `<button type="button" aria-pressed="${on}" data-wlt="${x.id}" class="${on?'on':''}"><i aria-hidden="true">${on?'★':'☆'}</i><bdi>${esc(x.n)}</bdi><small class="num">${x.L.length}</small></button>`; }).join('')+`<a href="#watch" class="wlmm">ניהול הרשימות ←</a>`; }
function wlMenu(btn,t){ let m=$('wlMenu'); if(!m){ m=document.createElement('div'); m.id='wlMenu'; m.setAttribute('role','group'); m.setAttribute('aria-label','רשימות מעקב'); m.hidden=true; document.body.appendChild(m); }
  if(!m.hidden&&m.dataset.t===t){ m.hidden=true; return; } wlMenuFill(t); m.hidden=false; const r=btn.getBoundingClientRect(), w=m.offsetWidth, h=m.offsetHeight;
  m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px'; m.style.top=(r.bottom+6+h>innerHeight-8?Math.max(8,r.top-h-6):r.bottom+6)+'px'; }
document.addEventListener('click',e=>{ const m=$('wlMenu'); if(!m||m.hidden) return; const b=e.target.closest&&e.target.closest('[data-wlt]'); if(b){ e.preventDefault(); wlToggle(b.dataset.wlt,m.dataset.t); return; } if(e.target.closest('.wlmm')||!(e.target.closest('#wlMenu')||e.target.closest('.wbtn[data-w]'))) m.hidden=true; });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ const m=$('wlMenu'); if(m&&!m.hidden) m.hidden=true; } });
window.addEventListener('hashchange',()=>{ const m=$('wlMenu'); if(m) m.hidden=true; }); window.addEventListener('scroll',()=>{ const m=$('wlMenu'); if(m&&!m.hidden) m.hidden=true; },{passive:true});
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-wlu],[data-wlnew],[data-wldel]'); if(!c) return; e.preventDefault();
  if(c.dataset.wlu) wlUse(c.dataset.wlu); else if(c.dataset.wlnew!=null) wlNew();
  else if(c.dataset.ok){ wlDel(c.dataset.wldel); } else { c.dataset.ok='1'; c.textContent='למחוק את הרשימה? לחיצה נוספת מוחקת'; c.classList.add('warn'); setTimeout(()=>{ if(c.isConnected){ delete c.dataset.ok; c.textContent='מחיקת הרשימה'; c.classList.remove('warn'); } },4000); } });
document.addEventListener('change',e=>{ if(e.target.id==='wlName') wlRename(wlCur().id,e.target.value); else if(e.target.id==='mpSel') wlUse(e.target.value); });
document.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.id==='wlName'){ e.preventDefault(); e.target.blur(); } });
function watchEvents(t){
  const ev=[], s=stockIndex()[t]||{}, x=(SCR||{})[t]||{}, L=liveQ(t), live=!!(L&&liveOn());
  const ch=live?L[1]:(s.r&&s.r.d!=null?s.r.d:null), now=Date.now();
  if(ch!=null&&Math.abs(ch)>=5) ev.push([ch>=0?'up':'down',`${ch>=0?'עולה':'יורדת'} ${Math.abs(ch).toFixed(1)}% ${live?'היום':'ביום האחרון'}`]);
  const rp=REPORTS.find(r=>r.t===t);
  if(rp&&(now-new Date(rp.date+'T12:00:00'))/864e5<=4){ const rs=resultOf(rp); ev.push([rs==='beat'?'up':rs==='miss'?'down':'amb',`דיווחה ב-${dm(rp.date)}: ${rs==='beat'?'מעל הצפי':rs==='miss'?'מתחת לצפי':'מעורב'}`]); }
  if(x.e){ const dd=Math.round((new Date(x.e+'T12:00:00')-now)/864e5); if(dd>=-1&&dd<=10) ev.push(['',`דוח ב-${dm(x.e)}`]); }
  const y=new Date(now-864e5).toLocaleDateString('en-CA',{timeZone:'America/New_York'});
  const n=(FALLBACK.news||[]).find(n=>(n.t||[]).includes(t)&&n.date>=y); if(n) ev.push(['nw',n.title]);
  if(x.ib) ev.push(['up',`מנהלים קנו ב-${fmtUsd(x.ib)} ב-30 יום`]);
  return {ev,ch,px:live?L[0]:null,live};
}
/* the watchlist as the simplest table: symbol, price, the day's change. A click on a column's name sorts by it (again: the other way; a third time: back to the list's own order).
   The remove buttons show only in edit mode. What is new on a stock (report, headline, insider buying) is in the row's tooltip and in the stock's card */
let WSORT={k:'',d:-1}, WEDIT=0;
function watchRows(lim,plain){
  const ix=stockIndex(); let R=WATCH.map((t,i)=>{ const w=watchEvents(t), L=liveQ(t); return {t,i,w,co:(ix[t]||{}).co||'',px:L&&L[0]?L[0]:null}; });
  if(!plain&&WSORT.k){ const k=WSORT.k, d=WSORT.d, val=r=>k==='t'?r.t:k==='p'?r.px:r.w.ch;
    R.sort((a,b)=>{ const x=val(a), y=val(b); if(x==null) return y==null?a.i-b.i:1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*(k==='t'?-d:d)||a.i-b.i; }); }   /* empty values last; symbols start A to Z */
  const hb=(k,l)=>`<button type="button" data-wsort="${k}" class="${WSORT.k===k?'on':''}" title="מיון לפי ${l}">${l}${WSORT.k===k?`<i aria-hidden="true">${(k==='t'?-WSORT.d:WSORT.d)>0?'▲':'▼'}</i>`:''}</button>`;
  const head=plain?'':`<div class="w2h">${hb('t','סימול')}${hb('p','מחיר')}${hb('c','יום')}</div>`;
  return head+R.slice(0,lim||60).map(({t,w,co,px})=>{ const tip=[co,...w.ev.filter(([c,x])=>!/^(עולה|יורדת) /.test(x)).map(z=>z[1])].filter(Boolean).join(' · ');
    return `<div class="wr w2${!plain&&WEDIT?' ed':''}" data-t="${esc(t)}"><a class="wrm" href="#stock/${encodeURIComponent(t)}"${tip?` title="${esc(tip)}"`:''}><b class="w2t" dir="ltr">${esc(t)}</b><span class="wrp">${px!=null?`<span class="num">$${px>=1000?Math.round(px).toLocaleString('en-US'):px.toFixed(2)}</span>`:'<span class="num">—</span>'}</span>${w.ch!=null?`<b class="num w2c ${w.ch>=0?'up':'down'}" dir="ltr">${w.ch>0?'+':''}${w.ch.toFixed(2)}%</b>`:'<b class="w2c flat">—</b>'}</a>${plain?'':`<button type="button" class="wrx" data-wx="${esc(t)}" title="הסרה מהרשימה" aria-label="הסרת ${esc(t)} מהרשימה">${OC_I.del}</button>`}</div>`; }).join('');
}
/* ---------- the watchlist page on a wide screen is a workspace: the list on one side, the selected stock (price, chart, figures) on the other.
   A click on a row, or the up / down arrows, moves between the stocks; the chart stays in view while the list scrolls. Narrow screens keep the plain list (a row opens the stock card) ---------- */
let WSEL='';
const wsWide=()=>!!(window.matchMedia&&matchMedia('(min-width:1000px)').matches);
function renderWPane(){ const p=$('wPane'); if(!p) return; const on=wsWide()&&WATCH.length>0&&document.body.dataset.pg==='watch'; p.hidden=!on; document.body.classList.toggle('wsws',on); if(!on) return;
  if(!WATCH.includes(WSEL)) WSEL=WATCH[0];
  const t=WSEL, s=stockIndex()[t]||{t,co:t};
  if(!p.firstChild) p.innerHTML='<div class="wsh" id="wsHead"></div><div class="wsst" id="wsSt"></div><div id="wsCd"></div>';
  $('wsHead').innerHTML=`<div class="wshn"><b dir="ltr">${esc(t)}</b><span dir="auto">${esc(s.co||'')}</span>${s.sec?`<small><bdi>${esc(SEC_HE[s.sec]||s.sec)}</bdi>${s.ind?' · <bdi>'+esc(s.ind)+'</bdi>':''}</small>`:''}</div><div class="wshp">${qvPx(t)}</div><a class="wshl" href="#stock/${encodeURIComponent(t)}" data-full>לדף המניה ←</a>`;
  $('wsSt').innerHTML=qvStats(t);
  const box=$('wsCd'); if(box._t!==t) ocMount(box,t,{});
  document.querySelectorAll('#watchBody .wr').forEach(r=>{ const on=r.dataset.t===t; r.classList.toggle('sel',on); const a=r.querySelector('.wrm'); if(a){ if(on) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); } }); }
document.addEventListener('click',e=>{ if(!document.body.classList.contains('wsws')||e.metaKey||e.ctrlKey||e.shiftKey||e.button||!e.target.closest) return;
  const f=e.target.closest('#wPane a[data-full]'); if(f){ e.preventDefault(); location.hash=f.getAttribute('href'); return; }   /* the full page, not the card */
  const a=e.target.closest('#watchBody a.wrm'); if(!a) return; e.preventDefault(); WSEL=a.closest('.wr').dataset.t; renderWPane(); },true);
document.addEventListener('keydown',e=>{ if((e.key!=='ArrowDown'&&e.key!=='ArrowUp')||e.altKey||e.ctrlKey||e.metaKey||!document.body.classList.contains('wsws')) return; const tg=e.target; if(tg&&/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)) return;
  const q=$('qv'); if((q&&q.classList.contains('on'))||document.querySelector('.ocbox.full')) return;
  const R=[...document.querySelectorAll('#watchBody .wr')].map(r=>r.dataset.t), i=R.indexOf(WSEL), j=Math.max(0,Math.min(R.length-1,i+(e.key==='ArrowDown'?1:-1))); e.preventDefault();
  if(j!==i&&R[j]){ WSEL=R[j]; renderWPane(); const el=document.querySelector('#watchBody .wr.sel'); if(el) el.scrollIntoView({block:'nearest'}); } });
window.addEventListener('hashchange',()=>setTimeout(()=>{ try{ renderWPane(); }catch(e){} },0)); window.addEventListener('resize',()=>{ try{ renderWPane(); }catch(e){} });
/* touch: a swipe to the right on a row removes the stock (the row follows the finger; past 90px it goes, otherwise it springs back). The toast offers to undo */
let WSW=null, WSWT=0, WUNDO=null;
function wlRemoved(t){ const c=wlCur(), i=c.L.indexOf(t); if(i<0) return; WUNDO={id:c.id,t,i}; toggleWatch(t);
  let el=$('toast'); if(!el){ toast(''); el=$('toast'); } el.innerHTML=`<span><b dir="ltr">${esc(t)}</b> הוסרה</span> <button type="button" data-wundo>ביטול</button>`; el.classList.add('on','act'); clearTimeout(el._h); el._h=setTimeout(()=>{ el.classList.remove('on','act'); WUNDO=null; },5000); }
document.addEventListener('click',e=>{ if(!(e.target.closest&&e.target.closest('[data-wundo]'))||!WUNDO) return; const u=WUNDO, x=WL.find(y=>y.id===u.id); WUNDO=null; const el=$('toast'); if(el) el.classList.remove('on','act');
  if(x&&!x.L.includes(u.t)){ x.L.splice(Math.min(u.i,x.L.length),0,u.t); WLTS=Date.now(); WATCH=wlCur().L.slice(); wlStore(); try{ accPush(); }catch(_){} wlRefresh(); } });
document.addEventListener('touchstart',e=>{ const r=e.target.closest&&e.target.closest('#watchBody .wr.w2'); if(!r||WEDIT||e.touches.length!==1||e.target.closest('.wrx')) return; const p=e.touches[0]; WSW={r,a:r.querySelector('.wrm'),x:p.clientX,y:p.clientY,on:0,dx:0}; },{passive:true});
document.addEventListener('touchmove',e=>{ if(!WSW) return; const p=e.touches[0], dx=p.clientX-WSW.x, dy=p.clientY-WSW.y;
  if(!WSW.on){ if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){ WSW=null; return; } if(dx>10&&dx>Math.abs(dy)*1.3){ WSW.on=1; WSW.r.classList.add('sw'); } else { if(dx<-10) WSW=null; return; } }
  e.preventDefault(); WSW.dx=Math.max(0,dx); WSW.a.style.transition='none'; WSW.a.style.transform=`translateX(${WSW.dx}px)`; WSW.r.classList.toggle('go',WSW.dx>=90); },{passive:false});
const wswEnd=()=>{ if(!WSW) return; const {r,a,on,dx}=WSW; WSW=null; if(!on) return; WSWT=Date.now(); a.style.transition='transform .18s ease-out';
  if(dx>=90){ a.style.transform='translateX(110%)'; setTimeout(()=>wlRemoved(r.dataset.t),170); } else { a.style.transform=''; setTimeout(()=>{ r.classList.remove('sw','go'); a.style.transition=''; },190); } };
document.addEventListener('touchend',wswEnd); document.addEventListener('touchcancel',wswEnd);
document.addEventListener('click',e=>{ if(Date.now()-WSWT<450&&e.target.closest&&e.target.closest('#watchBody')){ e.preventDefault(); e.stopPropagation(); } },true);   /* the tap that ends a swipe does not open the stock */
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-wsort],[data-wedit]'); if(!b) return; e.preventDefault();
  if(b.dataset.wedit!=null) WEDIT=WEDIT?0:1; else { const k=b.dataset.wsort; if(WSORT.k!==k) WSORT={k,d:-1}; else if(WSORT.d===-1) WSORT.d=1; else WSORT={k:'',d:-1}; }
  renderWatch(); });
/* ---------- email alerts for the watchlist (signed-in users). Settings live in the account (unsafeMetadata.alerts);
   a GitHub Action (scripts/alerts.py) reads them through Clerk's server API after the close and sends one summary mail a day. ---------- */
const AL_DEF={on:0,mv:5,er:1,vb:1,hi:1};
const alGet=()=>Object.assign({},AL_DEF,((CLK&&CLK.user&&CLK.user.unsafeMetadata)||{}).alerts||{});
function renderWAlerts(){ document.querySelectorAll('[data-alw]').forEach(w=>{ const u=CLK&&CLK.user; if(!u||!wlAll().length){ w.innerHTML=''; return; } const A=alGet(), mail=(u.primaryEmailAddress&&u.primaryEmailAddress.emailAddress)||'';
  w.innerHTML=`<details class="alp"${w.dataset.open?' open':''}><summary><span class="ali">${A.on?'🔔':'🔕'}</span> התראות במייל: <b>${A.on?'פעילות':'כבויות'}</b>${A.on&&mail?` <small>· ${esc(mail)}</small>`:''}</summary>
    <div class="alb"><label class="alsw"><input type="checkbox" data-al="on"${A.on?' checked':''}> שלחו לי סיכום במייל אחרי סגירת המסחר, רק בימים שיש מה לדווח על המניות ברשימות שלי</label>
    <div class="alopts${A.on?'':' off'}"><label><input type="checkbox" data-al="mvon"${A.mv?' checked':''}> מניה זזה ב-<select data-al="mv">${[3,5,7,10].map(v=>`<option value="${v}"${(A.mv||5)==v?' selected':''}>${v}%</option>`).join('')}</select> ומעלה ביום</label>
    <label><input type="checkbox" data-al="er"${A.er?' checked':''}> דוח רבעוני: יום לפני ובערב הדוח, עם התוצאות מול הצפי</label>
    <label><input type="checkbox" data-al="vb"${A.vb?' checked':''}> פריצה במחזור (עלייה של 4%+ במחזור כפול מהממוצע)</label>
    <label><input type="checkbox" data-al="hi"${A.hi?' checked':''}> שיא חדש של 52 שבועות</label></div>
    <p class="legend">מייל אחד ביום לכל היותר. מידע עובדתי בלבד, לא המלצה. אפשר לבטל כאן בכל רגע.</p></div></details>`; }); }
let alT=null;
document.addEventListener('change',e=>{ const el=e.target.closest&&e.target.closest('[data-al]'); if(!el||!CLK||!CLK.user) return; const w=el.closest('[data-alw]');
  const A=alGet(), k=el.dataset.al; if(k==='on') A.on=el.checked?1:0; else if(k==='mvon') A.mv=el.checked?(A.mv||5):0; else if(k==='mv') A.mv=+el.value; else A[k]=el.checked?1:0;
  document.querySelectorAll('[data-alw]').forEach(x=>x.dataset.open=x===w?'1':'');
  const u=CLK.user; clearTimeout(alT); alT=setTimeout(()=>u.update({unsafeMetadata:{...u.unsafeMetadata,alerts:A}}).then(renderWAlerts,()=>alert('השמירה נכשלה. נסה שוב.')),300);
  const o=w&&w.querySelector('.alopts'); if(o&&k==='on') o.classList.toggle('off',!A.on); });
/* floating "my list" for signed-in users: a small pill in the corner; opens a panel with the day's summary and the list */
function renderMyFab(){ let f=$('myFab'); const on=accOn()&&wlAll().length>0;   /* the pill stays while any list has stocks (the list in use may be empty) */
  if(!on){ if(f) f.remove(); const p=$('myPanel'); if(p) p.remove(); return; }
  const ix=stockIndex(); let sum=0,n=0; WATCH.forEach(t=>{ const L=liveQ(t), s=ix[t]||{}, ch=L&&liveOn()?L[1]:(s.r&&s.r.d!=null?s.r.d:null); if(ch!=null){ sum+=ch; n++; } });
  const avg=n?sum/n:null;
  if(!f){ f=document.createElement('button'); f.id='myFab'; f.setAttribute('aria-haspopup','dialog'); document.body.appendChild(f); }
  f.innerHTML=`<span class="mfs">★</span><span class="mfl"><bdi>${esc(wlCur().n)}</bdi></span><b class="mfn">${WATCH.length}</b>${avg!=null?`<span class="num ${avg>=0?'up':'down'}" dir="ltr">${avg>0?'+':''}${avg.toFixed(1)}%</span>`:''}`;
  const p=$('myPanel'); if(p&&!p.hidden) fillMyPanel(); }
function fillMyPanel(){ const p=$('myPanel'); if(!p) return; const ix=stockIndex();
  const rows=WATCH.map(t=>{ const s=ix[t]||{}, L=liveQ(t), ch=L&&liveOn()?L[1]:(s.r&&s.r.d!=null?s.r.d:null), px=L&&liveOn()?L[0]:null;
    return `<a class="mpr" href="#stock/${encodeURIComponent(t)}">${mono(t)}<span class="mpn"><b>${esc(t)}</b><small dir="auto">${esc(s.co||'')}</small></span><span class="mpp">${px!=null?`<small class="num">$${px.toFixed(2)}</small>`:''}${ch!=null?`<b class="num ${ch>=0?'up':'down'}" dir="ltr">${ch>0?'+':''}${ch.toFixed(2)}%</b>`:''}</span></a>`; }).join('');
  p.innerHTML=`<div class="mph">${WL.length>1?`<select id="mpSel" aria-label="רשימת מעקב">${WL.map(x=>`<option value="${x.id}"${x.id===WLA?' selected':''}>${esc(x.n)} (${x.L.length})</option>`).join('')}</select>`:`<b><bdi>${esc(wlCur().n)}</bdi> <small>(${WATCH.length})</small></b>`}<span><a href="#watch" class="mpl">ניהול</a><button class="mpx" aria-label="סגירה">✕</button></span></div>${myDayHtml()}<div class="mpb">${rows}</div>`; }
function toggleMyPanel(open){ let p=$('myPanel'); if(!p){ p=document.createElement('div'); p.id='myPanel'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','הרשימה שלי'); p.hidden=true; document.body.appendChild(p); }
  const show=open==null?p.hidden:open; p.hidden=!show; if(show) fillMyPanel(); }
document.addEventListener('click',e=>{ if(e.target.closest('#myFab')){ toggleMyPanel(); return; } if(e.target.closest('.mpx')||e.target.closest('.mpr')||e.target.closest('.mpl')){ toggleMyPanel(false); return; }
  const p=$('myPanel'); if(p&&!p.hidden&&!e.target.closest('#myPanel')&&!e.target.closest('#wlMenu')) toggleMyPanel(false); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ const p=$('myPanel'); if(p&&!p.hidden) toggleMyPanel(false); } });
/* signed-in home: the watchlist goes first, open, with a one-line summary of the day for those stocks */
function myDayHtml(){ const ix=stockIndex(), now=Date.now(); let up=0, dn=0, sum=0, n=0, best=null, worst=null; const reps=[], vb=[];
  WATCH.forEach(t=>{ const L=liveQ(t), live=!!(L&&liveOn()), s=ix[t]||{}, ch=live?L[1]:(s.r&&s.r.d!=null?s.r.d:null);
    if(ch!=null){ n++; sum+=ch; ch>=0?up++:dn++; if(!best||ch>best[1]) best=[t,ch]; if(!worst||ch<worst[1]) worst=[t,ch]; }
    const x=(SCR||{})[t]||{}; if(x.e){ const dd=Math.round((new Date(x.e+'T12:00:00')-now)/864e5); if(dd>=0&&dd<=7) reps.push([t,x.e]); }
    if(LIVE&&LIVE.vb&&LIVE.vb[t]) vb.push(t); });
  if(!n) return '';
  const lk=t=>`<a href="#stock/${encodeURIComponent(t)}"><b>${esc(t)}</b></a>`, pc=v=>`<span class="num ${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(1)}%</span>`;
  const parts=[`<span><span class="up">${up}</span> עולות · <span class="down">${dn}</span> יורדות · ממוצע ${pc(sum/n)}</span>`];
  if(best&&best[1]>0) parts.push(`<span>החזקה ביותר: ${lk(best[0])} ${pc(best[1])}</span>`);
  if(worst&&worst[1]<0) parts.push(`<span>החלשה ביותר: ${lk(worst[0])} ${pc(worst[1])}</span>`);
  if(reps.length) parts.push(`<span>דוחות השבוע: ${reps.sort((a,b)=>a[1]<b[1]?-1:1).map(([t,d])=>`${lk(t)} ${dm(d)}`).join(', ')}</span>`);
  if(vb.length) parts.push(`<span>פריצה במחזור: ${vb.map(lk).join(', ')}</span>`);
  return `<div class="myday">${parts.join('')}</div>`; }
function placeMyHome(){ renderMyFab(); const h=$('homeWatch'); if(!h) return; const me=false, first=document.querySelector('main>section[data-pg="home"]');
  document.body.classList.toggle('mehome',me);
  if(me){ if(first&&first!==h) first.parentNode.insertBefore(h,first); h.classList.remove('fold'); h.classList.add('mine'); const t=h.querySelector('h2'); if(t&&!t.dataset.me){ t.dataset.me=1; t.firstChild.textContent='הרשימה שלי '; } }
  else if(h.classList.contains('mine')){ const m=$('market'); h.classList.remove('mine'); h.classList.add('fold'); const t=h.querySelector('h2'); if(t){ delete t.dataset.me; t.firstChild.textContent='מניות במעקב '; } const ag=$('todayAgenda'); if(ag) ag.parentNode.insertBefore(h,ag); } }
function renderWatch(){
  const b=$('watchBody'); if(!b) return; try{ renderWlBar(); }catch(e){}
  b.innerHTML = WATCH.length ? watchRows() : '<div class="empty">עוד אין מניות ברשימה. אפשר להוסיף כאן למעלה, או ללחוץ על "☆ מעקב" בדף של כל מניה.</div>';
  const h=$('homeWatch'); if(h){ h.classList.toggle('hidden',!WATCH.length); $('hwN').textContent=WATCH.length?(WL.length>1?`· ${wlCur().n} `:'')+`(${WATCH.length})`:''; if(WATCH.length) $('homeWatchBody').innerHTML=watchRows(8,1)+(WATCH.length>8?`<a class="ewmore" href="#watch" style="display:block;padding:10px 14px">לכל ${WATCH.length} המניות ←</a>`:''); }
  try{ placeMyHome(); }catch(e){}
  try{ renderWAlerts(); }catch(e){}
  try{ renderWPane(); }catch(e){}
}
document.addEventListener('click',e=>{
  const w=e.target.closest&&e.target.closest('.wbtn[data-w]'); if(w){ e.preventDefault(); if(WL.length>1) wlMenu(w,w.dataset.w); else toggleWatch(w.dataset.w); return; }
  const x=e.target.closest&&e.target.closest('.wrx[data-wx]'); if(x){ e.preventDefault(); toggleWatch(x.dataset.wx); }
});
document.addEventListener('submit',e=>{ if(e.target.id!=='wAdd') return; e.preventDefault();
  const q=$('wQ').value.trim(); if(!q) return; const ix=stockIndex(), T=q.toUpperCase();
  /* a pasted list (commas, spaces, lines; also "NASDAQ:MRNA" from other sites' exports): every symbol the site knows is added, in the pasted order */
  const P=[...new Set(T.split(/[\s,;|]+/).map(x=>x.replace(/^[A-Z]+:/,'').replace(/[^A-Z0-9.\-]/g,'')).filter(Boolean))];
  if(P.length>1&&P.filter(x=>ix[x]).length>=Math.max(1,P.length/2)){ const ok=P.filter(x=>ix[x]), bad=P.filter(x=>!ix[x]), add=ok.filter(x=>!inWatch(x)), room=60-WATCH.length, put=add.slice(0,Math.max(0,room));
    if(put.length){ WATCH=[...WATCH,...put].slice(0,60); saveWatch(); renderWatch(); wlBtns(); }
    $('wQ').value=''; const msg=(put.length?`נוספו ${put.length} מניות`:'לא נוספו מניות')+(ok.length-add.length?` · ${ok.length-add.length} כבר ברשימה`:'')+(add.length>put.length?` · ${add.length-put.length} לא נכנסו (עד 60 ברשימה)`:'')+(bad.length?` · לא נמצאו: ${bad.slice(0,6).join(', ')}${bad.length>6?' ועוד '+(bad.length-6):''}`:'');
    $('wQ').placeholder=msg; toast(msg); return; }
  const hit=ix[T]?ix[T]:(searchStocks(q).filter(x=>!x.crypto&&!x.etf)[0]||null);
  if(hit){ if(!inWatch(hit.t)) toggleWatch(hit.t); $('wQ').value=''; $('wQ').placeholder='נוספה: '+hit.t+'. אפשר להוסיף עוד'; }
  else { $('wQ').value=''; $('wQ').placeholder='לא מצאנו "'+q+'". נסו סימול, למשל NVDA'; } });

/* ---------- screener ---------- */
const SC={sec:'',cap:'',per:'m',pf:'',g:'',ga:'',pe:'',hi:'',ath:'',bp:'',rs:'',adr:'',m50:'',m200:'',dv:'',pat:'',ib:false,er:false,sort:'cap',dir:-1,lim:10};
const SC_OPT={
  cap:[['','כל הגדלים'],['200','מעל $200B'],['50','$50B–$200B'],['10','$10B–$50B'],['1','$1B–$10B']],
  pf:[['','כל התשואות'],['0+','עלתה'],['10+','עלתה 10%+'],['25+','עלתה 25%+'],['50+','עלתה 50%+'],['0-','ירדה'],['10-','ירדה 10%+'],['25-','ירדה 25%+']],
  g:[['','כל הצמיחות'],['0','הכנסות עולות'],['10','צמיחה 10%+'],['25','צמיחה 25%+'],['50','צמיחה 50%+'],['neg','הכנסות יורדות']],
  ga:[['','כל הצמיחות השנתיות'],['0','הכנסות שנתיות עולות'],['10','צמיחה שנתית 10%+'],['25','צמיחה שנתית 25%+'],['50','צמיחה שנתית 50%+'],['neg','הכנסות שנתיות יורדות']],
  pe:[['','כל המכפילים'],['15','P/E עד 15'],['25','P/E עד 25'],['40','P/E עד 40'],['pos','רווחית'],['neg','לא רווחית']],
  hi:[['','כל המרחקים מהשיא'],['5','עד 5% מהשיא'],['10','עד 10% מהשיא'],['20','עד 20% מהשיא'],['far','30%+ מתחת לשיא']],
  ath:[['','כל המרחקים מ-ATH'],['1','בשיא כל הזמנים (עד 1%)'],['3','עד 3% מ-ATH'],['5','עד 5% מ-ATH'],['10','עד 10% מ-ATH'],['25','עד 25% מ-ATH']],
  rs:[['','כל ה-RS'],['90','RS 90 ומעלה'],['80','RS 80 ומעלה'],['70','RS 70 ומעלה'],['low','RS עד 30']],
  m50:[['','כל המיקומים מול ממוצע 50'],['above','מעל ממוצע 50 יום'],['below','מתחת לממוצע 50 יום']],
  m200:[['','כל המיקומים מול ממוצע 200'],['above','מעל ממוצע 200 יום'],['below','מתחת לממוצע 200 יום']],
  dv:[['','כל המחזורים'],['1000','מחזור יומי מעל $1B'],['500','מחזור יומי מעל $500M'],['100','מחזור יומי מעל $100M'],['50','מחזור יומי מעל $50M'],['10','מחזור יומי מעל $10M']],
  pat:[['','כל תבניות המחיר'],['ch','Cup & Handle'],['bull','Bull Flag']],
  adr:[['','כל ה-ADR%'],['3','ADR 3% ומעלה'],['5','ADR 5% ומעלה'],['8','ADR 8% ומעלה'],['low','ADR עד 2%']],
  bp:[['','כל הדירוגים'],['70','70%+ ממליצים קנייה'],['90','90%+ ממליצים קנייה'],['low','פחות מ-40% קנייה']]};
const SC_PRE=[['RS 90 ומעלה',{rs:'90',sort:'rs'}],['צמיחה 25%+ וקרוב לשיא',{g:'25',hi:'10'}],['P/E עד 15',{pe:'15'}],['עד 5% מהשיא השנתי',{hi:'5'}],['דוח ב-14 הימים הקרובים',{er:true}],['ירדה 25%+ בחודש',{per:'m',pf:'25-'}]];
/* advanced filters (formerly the separate screener): applied to the same rows as the chips */
function scPass(r){ const x=r.x||{}, rr=r.rr||{}, cb=r.cn/1e9, pf=rr[SC.per], hi=r.hi;
  if(SC.cap){ const lo=+SC.cap, up={200:1e9,50:200,10:50,1:10}[SC.cap]; if(cb<lo||cb>=up) return false; }
  if(SC.pf){ if(pf==null) return false; const v=parseFloat(SC.pf); if(SC.pf.endsWith('+')?(v===0?pf<=0:pf<v):(v===0?pf>=0:pf>-v)) return false; }
  if(SC.g){ if(x.g==null) return false; if(SC.g==='neg'?x.g>=0:(SC.g==='0'?x.g<=0:x.g<+SC.g)) return false; }
  if(SC.ga){ if(x.ga==null) return false; if(SC.ga==='neg'?x.ga>=0:(SC.ga==='0'?x.ga<=0:x.ga<+SC.ga)) return false; }
  if(SC.pe){ if(SC.pe==='neg'){ if(x.pe!=null||x.ps==null) return false; } else if(x.pe==null||(SC.pe!=='pos'&&x.pe>+SC.pe)) return false; }
  if(SC.hi){ if(hi==null) return false; if(SC.hi==='far'?hi>-30:hi<-(+SC.hi)) return false; }
  if(SC.ath){ const v=r.ath; if(v==null||v<-(+SC.ath)) return false; }
  if(SC.bp){ if(x.bp==null) return false; if(SC.bp==='low'?x.bp>=40:x.bp<+SC.bp) return false; }
  if(SC.rs){ const v=r.rs; if(v==null) return false; if(SC.rs==='low'?v>30:v<+SC.rs) return false; }
  if(SC.adr){ const v=r.adr; if(v==null) return false; if(SC.adr==='low'?v>2:v<+SC.adr) return false; }
  if(SC.dv){ const v=rr.dv; if(v==null||v<+SC.dv) return false; }
  for(const [k,f] of [['m50','a50'],['m200','a200']]) if(SC[k]){ const v=rr[f]; if(v==null) return false; if(SC[k]==='above'?v<=0:v>=0) return false; }
  if(SC.pat&&!rr[{ch:'cup',bull:'bull',flat:'flat',dbl:'dbl'}[SC.pat]]) return false;
  if(SC.ib&&!x.ib) return false;
  if(SC.er){ if(!x.e) return false; const dd=(new Date(x.e+'T12:00:00')-Date.now())/864e5; if(dd<-1||dd>14) return false; }
  return true; }
function renderScr(){
  const F=$('scF'); if(!F) return;
  if(!F.dataset.ok){
    /* grouped fields, each with a short label; the empty option is "הכל" */
    const sel=(k,opts)=>`<select data-sc="${k}" aria-label="${k}">${opts.map(([v,l],i)=>`<option value="${esc(v)}">${esc(i===0&&v===''?'הכל':l)}</option>`).join('')}</select>`;
    const fld=(k,lbl,opts)=>`<label class="scfl" data-k="${k}"><span>${lbl}</span>${sel(k,opts)}</label>`;
    const dv=Object.values(stockIndex()).some(s=>s.r&&s.r.dv!=null);
    const grp=(h,body)=>`<div class="scg"><div class="scgh">${h}</div><div class="scgb">${body}</div></div>`;
    F.innerHTML = grp('גודל ותשואה', fld('cap','שווי שוק',SC_OPT.cap)+`<label class="scfl" data-k="pf"><span>תשואה</span><span class="scpf">${sel('per',PER.map(([k,l])=>[k,l]))}${sel('pf',SC_OPT.pf)}</span></label>`+(dv?fld('dv','מחזור יומי',SC_OPT.dv):''))
      +grp('צמיחה ושווי', fld('g','צמיחת הכנסות (רבעון)',SC_OPT.g)+fld('ga','צמיחת הכנסות (שנה)',SC_OPT.ga)+fld('pe','מכפיל רווח',SC_OPT.pe)+fld('bp','המלצות אנליסטים',SC_OPT.bp))
      +grp('מחיר וטכני', fld('hi','מרחק מהשיא השנתי',SC_OPT.hi)+(Object.values(stockIndex()).some(s=>s.r&&s.r.ath!=null)?fld('ath','מרחק משיא כל הזמנים (ATH)',SC_OPT.ath):'')+fld('rs','חוזק יחסי (RS)',SC_OPT.rs)+fld('adr','תנודתיות (ADR%)',SC_OPT.adr)+fld('m50','ממוצע 50 יום',SC_OPT.m50)+fld('m200','ממוצע 200 יום',SC_OPT.m200)+fld('pat','תבנית מחיר',SC_OPT.pat))
      +grp('אירועים', `<label class="sck"><input type="checkbox" data-sc="er"><span>דוח ב-14 יום</span></label>`)
      +`<div class="scft"><span id="scN"></span><button type="button" class="scrst" id="scReset">ניקוי כל המסננים</button></div>`;
    $('scPre').innerHTML='<span class="scph">מוכנים:</span>'+SC_PRE.map(([l],i)=>`<button type="button" data-pre="${i}">${esc(l)}</button>`).join('');
    F.dataset.ok='1';
  }
  F.querySelectorAll('[data-sc]').forEach(el=>{ if(el.type==='checkbox') el.checked=!!SC[el.dataset.sc]; else el.value=SC[el.dataset.sc]; });
  F.querySelectorAll('.scfl').forEach(l=>l.classList.toggle('on',!!SC[l.dataset.k])); F.querySelectorAll('.sck').forEach(l=>l.classList.toggle('on',!!l.querySelector('input').checked));
  const n=['cap','pf','g','ga','pe','hi','ath','bp','rs','adr','m50','m200','dv','ib','er'].filter(k=>SC[k]).length, sm=$('scD')&&$('scD').querySelector('summary'); if(sm) sm.textContent='סינון מתקדם'+(n?' ('+n+')':''); const sn=$('scN'); if(sn) sn.textContent=n?`${n} מסננים פעילים`:'אין מסננים פעילים'; const rb=$('scReset'); if(rb) rb.hidden=!n;
  hubLazy();
}
document.addEventListener('change',e=>{ const el=e.target; if(!el.dataset||!el.dataset.sc||!el.closest('#scF')) return; SC[el.dataset.sc]=el.type==='checkbox'?el.checked:el.value; HUB.lim=40; if(el.dataset.sc==='pf'&&el.value) { HUB.sort=SC.per; HUB.dir=el.value.endsWith('-')?1:-1; } renderScr(); });
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('#scD button'); if(!t) return;
  if(t.id==='scReset'||t.dataset.pre!=null){ Object.assign(SC,{sec:'',cap:'',per:'m',pf:'',g:'',ga:'',pe:'',hi:'',ath:'',bp:'',rs:'',adr:'',m50:'',m200:'',dv:'',pat:'',ib:false,er:false}); HUB.f='all'; HUB.ind=''; HUB.sec=''; HUB.lim=40; const hs=$('hubSec'); if(hs) hs.value='';
    if(t.dataset.pre!=null){ const P=SC_PRE[+t.dataset.pre][1]; Object.assign(SC,P); if(P.sort) HUB.sort=P.sort, HUB.dir=-1; else if(SC.pf){ HUB.sort=SC.per; HUB.dir=SC.pf.endsWith('-')?1:-1; } else if(SC.g){ HUB.sort='g'; HUB.dir=-1; } delete SC.sort; }
    renderScr(); } });

/* ---------- last 4 quarters on the stock page (s/T.json "eh": EPS vs estimate from Finnhub, revenue + year-over-year from SEC files) ---------- */
function ehBlock(det){
  const H=(det||{}).eh; if(!H||!H.length) return '';
  const py=q=>String(q||'').replace(/(\d{2})$/,m=>String(+m-1).padStart(2,'0'));
  const ch=(v,g)=>typeof v==='number'?`<span class="num ${v>0?'up':v<0?'down':'flat'}" dir="ltr">${v>0?'+':''}${v}%${g?'*':''}</span>`:'<span class="flat">—</span>';
  const cell=(v,q,cur,br)=>`<td class="ehv${cur?' cur':''}${br?' br':''}"><b class="num" dir="ltr">${v}</b><i dir="ltr">${esc(q)}</i></td>`;
  const anyG=H.some(r=>r.g);
  const rows=H.map((r,k)=>{ const pq=py(r.q);
    const cur=r.g&&typeof r.ga==='number'?r.ga:r.a, gs=r.g&&typeof r.ga==='number'?'*':'';   /* a GAAP figure carries the same mark as its growth */
    const pe=typeof r.pa==='number'?eps(r.pa)+gs:typeof r.a==='number'&&typeof r.ay==='number'&&!r.g&&r.ay>-100?eps(r.a/(1+r.ay/100)):'—';
    const pr=typeof r.pr==='number'?money(r.pr):typeof r.r==='number'&&typeof r.ry==='number'&&r.ry>-100?money(r.r/(1+r.ry/100)):'—';
    return `<tr class="${k?'':'last'}">${cell(pe,pq,0)}${cell(typeof cur==='number'?eps(cur)+gs:'—',r.q,1)}<td class="ehc">${ch(r.ay,r.g)}</td>${cell(pr,pq,0,1)}${cell(typeof r.r==='number'?money(r.r):'—',r.q,1)}<td class="ehc">${ch(r.ry)}</td></tr>`; }).join('');
  return `<h3 class="sph3">${H.length} הרבעונים האחרונים</h3><div class="eh2"><table><colgroup><col style="width:17%"><col style="width:17%"><col style="width:14%"><col style="width:19%"><col style="width:19%"><col style="width:14%"></colgroup>
    <thead><tr><th colspan="3">רווח למניה (EPS)</th><th colspan="3" class="br">מכירות</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="legend">כל שורה: רבעון מול אותו רבעון שנה קודם, לפי שנת הכספים של החברה. רווח למניה: Finnhub, לרוב הרווח המתואם. בחלק מהחברות זהו הרווח החשבונאי (GAAP), ולכן ייתכן הבדל מכרטיס הדוח. מכירות: הדוחות הרשמיים ל-SEC. ${anyG?' * רווח חשבונאי (GAAP) בשני הרבעונים, כי הרווח המתואם של השנה הקודמת לא זמין.':''}</p>`;
}
/* ---------- reports tab: summary tiles (latest quarter, revenue, beat record, next report) ---------- */
/* פיננסים: the latest report in one card (EPS and revenue vs estimates, guidance, next date, beat history) */
function repCard(t,det,rep,reps){
  det=det||{}; const eh=det.eh||[], nx=(det.an||{}).next, today=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
  const L=(eh[0]&&typeof eh[0].a==='number'?eh[0]:null)||(rep&&typeof rep.epsAct==='number'?{q:rep.q,a:rep.epsAct,e:typeof rep.epsEst==='number'?rep.epsEst:null,ay:typeof rep.epsYoy==='number'?Math.round(rep.epsYoy):null,r:typeof rep.revAct==='number'?rep.revAct:null,ry:typeof rep.revYoy==='number'?Math.round(rep.revYoy):null}:null);
  if(!L) return '';
  const same=rep&&(!L.q||!rep.q||String(rep.q).replace(/\s|FY/g,'').slice(-4)===String(L.q).replace(/\s|FY/g,'').slice(-4)||eh.length===0);
  const res=rep&&same?resultOf(rep):(typeof L.e==='number'?(L.a>L.e?'beat':L.a<L.e?'miss':'mix'):null);
  const vd={beat:['up','מעל הצפי'],miss:['down','מתחת לצפי'],mix:['amb','מעורב']}[res]||null;
  const sp=typeof L.e==='number'&&L.e?(L.a-L.e)/Math.abs(L.e)*100:null, sg=(v,d)=>`<span class="num ${v>0?'up':v<0?'down':'flat'}" dir="ltr">${v>0?'+':''}${v.toFixed(d)}%</span>`;
  const revE=rep&&same&&typeof rep.revEst==='number'?rep.revEst*1e9:null, revA=typeof L.r==='number'?L.r*1e9:null;
  const dmy=d=>{ const p=String(d||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}.${p[0]}`:''; };
  const meta=[rep&&same&&rep.date?`פורסם ${dmy(rep.date)}`:'', nx&&nx.d>=today?`הדוח הבא ${dmy(nx.d)}${nx.h==='bmo'?' (לפני הפתיחה)':nx.h==='amc'?' (אחרי הסגירה)':''}`:''].filter(Boolean).join(' · ');
  const box=(l,v,e,sub)=>`<div class="rcb"><small>${l}</small><div><b class="num">${v}</b>${e?` <span class="rce">צפי <span class="num">${e}</span></span>`:''}</div>${sub?`<div class="rcs">${sub}</div>`:''}</div>`;
  const epsSub=[sp!=null?`${sg(sp,Math.abs(sp)<10?1:0)} ${sp>=0?'מעל ה':'מתחת ל'}צפי`:'', typeof L.ay==='number'&&L.a>0?(L.g?`רווח חשבונאי (GAAP) ${sg(L.ay,0)} משנה שעברה`:`${sg(L.ay,0)} משנה שעברה`):''].filter(Boolean).join(' · ');   /* growth on a GAAP basis is said so: it does not belong to the adjusted EPS above it */
  const revSub=[revE&&revA?`${sg((revA/revE-1)*100,1)} ${revA>=revE?'מעל ה':'מתחת ל'}צפי`:'', typeof L.ry==='number'?`${sg(L.ry,0)} משנה שעברה`:''].filter(Boolean).join(' · ');
  const g=rep&&same&&rep.guide&&GUIDE[rep.guide]&&rep.guide!=='none'?GUIDE[rep.guide][1]+'.':'';
  const cmp=eh.length?eh.filter(r=>typeof r.e==='number').slice(0,8):(reps||[]).filter(r=>typeof r.epsAct==='number'&&typeof r.epsEst==='number').slice(0,8).map(r=>({a:r.epsAct,e:r.epsEst,q:r.q}));
  const bt=cmp.filter(r=>r.a>r.e).length;
  return `<div class="rcard"><div class="rch"><b>הדוח האחרון${L.q?` · <bdi dir="ltr">${esc(L.q)}</bdi>`:''}</b>${vd?`<span class="${vd[0]}">${vd[1]}</span>`:''}</div>${meta?`<div class="rcm">${meta}</div>`:''}
    <div class="rcg">${box('רווח למניה (EPS)',eps(L.a),typeof L.e==='number'?eps(L.e):'',epsSub)}${revA?box('הכנסות',money(L.r),revE?money(rep.revEst):'',revSub):''}</div>
    ${g||rep?`<div class="rcf">${g?esc(g)+' ':''}${rep?`<a href="#" data-rcfull>לדוח המלא ←</a>`:''}</div>`:''}
    ${cmp.length>=2?`<div class="rcbt">עקפה את צפי הרווח ב-${bt} מ-${cmp.length} הדוחות האחרונים <span>${[...cmp].reverse().map(r=>`<i class="${r.a>r.e?'bu':r.a<r.e?'se':'ho'}" title="${esc(r.q||'')}"></i>`).join('')}</span></div>`:''}</div>`;
}
document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('[data-rcfull]'); if(!a) return; e.preventDefault(); const d=document.querySelector('.sptab[data-st="rp"] details.mdet'); if(d){ d.open=true; d.scrollIntoView({behavior:'smooth',block:'start'}); } });
function repTiles(det,rep,reps){
  det=det||{}; const eh=det.eh||[], nx=(det.an||{}).next, today=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
  const L=(eh[0]&&typeof eh[0].a==='number'?eh[0]:null)||(rep&&typeof rep.epsAct==='number'?{q:rep.q,a:rep.epsAct,e:typeof rep.epsEst==='number'?rep.epsEst:null,ay:typeof rep.epsYoy==='number'?Math.round(rep.epsYoy):null,r:typeof rep.revAct==='number'?rep.revAct:null,ry:typeof rep.revYoy==='number'?Math.round(rep.revYoy):null,cur:rep.revCur}:null);
  const cmp=eh.length?eh.filter(r=>typeof r.e==='number'):(reps||[]).filter(r=>typeof r.epsAct==='number'&&typeof r.epsEst==='number').slice(0,8).map(r=>({a:r.epsAct,e:r.epsEst})), bt=cmp.filter(r=>r.a>r.e).length;
  const T=(l,v,sub,c)=>`<div class="mt"><small>${l}</small><b class="${c||''}">${v}</b>${sub.filter(Boolean).map(x=>`<i>${x}</i>`).join('')}</div>`, sg=(v,d)=>`<span class="num ${v>0?'up':v<0?'down':'flat'}">${pct(v,d)}</span>`;
  const out=[];
  if(L){ const sp=typeof L.e==='number'&&L.e?(L.a-L.e)/Math.abs(L.e)*100:null;
    out.push(T(`הדוח האחרון${L.q?' · <bdi dir="ltr">'+esc(L.q)+'</bdi>':''}`,`<span class="num">${eps(L.a)}</span>`,[typeof L.e==='number'?`צפי <span class="num">${eps(L.e)}</span>${sp!=null?' · '+sg(sp,Math.abs(sp)<10?1:0):''}`:'', typeof L.ay==='number'&&L.a>0?`${sg(L.ay,0)}${L.g?'*':''} מול שנה שעברה`:''],''));
    if(typeof L.r==='number') out.push(T('הכנסות',`<span class="num">${L.cur?money(L.r).replace('$','')+' '+esc(L.cur):money(L.r)}</span>`,[typeof L.ry==='number'?`${sg(L.ry,0)} מול שנה שעברה`:''],'')); }
  if(cmp.length>=2) out.push(T('מול צפי הרווח',`${bt} מתוך ${cmp.length}`,['רבעונים שעקפה את הצפי'],bt*2>cmp.length?'up':bt*2<cmp.length?'down':''));
  if(nx&&nx.d>=today) out.push(T('הדוח הבא',`<span class="num">${dm(nx.d)}.${nx.d.slice(0,4)}</span>`,[nx.h==='bmo'?'לפני הפתיחה':nx.h==='amc'?'אחרי הסגירה':'', nx.eps!=null||nx.rev!=null?`צפי: ${nx.eps!=null?'EPS <span class="num">'+eps(nx.eps)+'</span>':''}${nx.eps!=null&&nx.rev!=null?' · ':''}${nx.rev!=null?'הכנסות <span class="num">'+money(nx.rev)+'</span>':''}`:''],''));
  const F=det.f||{};
  if(F.roe&&typeof F.roe.v==='number') out.push(T(`ROE · תשואה להון${gq('ROE')}`,`<span class="num ${F.roe.v>0?'':'down'}">${F.roe.v.toFixed(1)}%</span>`,[`4 רבעונים עד ${dm(F.roe.q)}`,'מדוחות ה-SEC']));
  if(typeof F.inst==='number') out.push(T(`החזקת מוסדיים${gq('INST')}`,`<span class="num">${F.inst.toFixed(1)}%</span>`,['מהמניות','קרנות, בנקים וקרנות פנסיה (דיווחי 13F)']));
  if(typeof F.si==='number') out.push(T(`שורט${gq('SHORT')}`,`<span class="num">${F.si.toFixed(1)}%</span>`,['מהמניות הצפות',typeof F.sr==='number'?`<span class="num">${F.sr}</span> ימים לכיסוי`:'',F.sid?`נכון ל-${dm(F.sid)}`:'']));
  return out.length?`<div class="mtg">${out.join('')}</div>`:'';
}
/* legends of the reports tab go into one folded "sources" block; on phones the quarterly charts show one at a time */
function rpTidy(){
  const tab=document.querySelector('.sptab[data-st="rp"]'), src=$('rpSrc'); if(!tab||!src) return;
  tab.querySelectorAll(':scope > p.legend:not(.keep), #spFund > p.legend').forEach(p=>src.appendChild(p));
  src.style.display=src.querySelector('p')?'':'none';
  const g=tab.querySelector('#spFund .fgrid');
  if(g&&!tab.querySelector('.ftabs')){ const it=[...g.children]; if(it.length>1){ const tb=document.createElement('div'); tb.className='tabs ftabs';
    tb.innerHTML=it.map((e,i)=>`<button type="button" data-fi="${i}" class="${i?'':'on'}">${esc(((e.querySelector('.fct')||{}).childNodes||[{textContent:''}])[0].textContent.trim())}</button>`).join('');
    g.before(tb); g.classList.add('one'); it[0].classList.add('on'); } }
}
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.ftabs button'); if(!b) return; const g=b.parentElement.nextElementSibling;
  b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); [...g.children].forEach((c,i)=>c.classList.toggle('on',i===+b.dataset.fi)); });
/* ---------- analysts block on the stock page (Finnhub: recommendation trends + next-report consensus) + beat history ---------- */
function anBlock(t,det,reps){
  const an=(det||{}).an||{}, nx=an.next, rc=an.rec, today=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'}); let h='';
  if(false&&nx&&nx.d>=today){ h+=`<div class="anr"><span>הדוח הבא</span><b>${dm(nx.d)}.${nx.d.slice(0,4)}${nx.h==='bmo'?' · לפני הפתיחה':nx.h==='amc'?' · אחרי הסגירה':''}</b></div>`;
    if(nx.eps!=null||nx.rev!=null) h+=`<div class="anr"><span>צפי האנליסטים${nx.q?` ל-${esc(nx.q)}`:''}</span><b>${nx.eps!=null?`רווח למניה <span class="num">${eps(nx.eps)}</span>`:''}${nx.eps!=null&&nx.rev!=null?' · ':''}${nx.rev!=null?`הכנסות <span class="num">${money(nx.rev)}</span>`:''}</b></div>`; }
  if(rc&&rc.now){ const [sb,b,hd,sl,ss]=rc.now, tot=sb+b+hd+sl+ss, buy=sb+b, sell=sl+ss;
    if(tot){ h+=`<div class="anr anrec"><span>דירוג האנליסטים${rc.p?` (${esc(rc.p.split('-').reverse().join('.'))})`:''}</span><b>${tot} אנליסטים</b><div class="anbar" role="img" aria-label="${buy} קנייה, ${hd} החזק, ${sell} מכירה"><i class="bu" style="flex:${buy}"></i><i class="ho" style="flex:${hd}"></i><i class="se" style="flex:${sell}"></i></div><small><span class="up">${buy} קנייה</span> · ${hd} החזק · <span class="down">${sell} מכירה</span></small></div>`;
      if(rc.old){ const ot=rc.old.reduce((a,x)=>a+x,0), ob=rc.old[0]+rc.old[1]; if(ot) h+=`<div class="anr"><span>לפני 3 חודשים</span><b>${ob} קנייה מתוך ${ot} (${Math.round(ob/ot*100)}%) · היום ${Math.round(buy/tot*100)}%</b></div>`; } } }
  const hist=(reps||[]).filter(r=>typeof r.epsAct==='number'&&typeof r.epsEst==='number').slice(0,8);
  if(hist.length>=2&&!((det||{}).eh||[]).length){ const bt=hist.filter(r=>r.epsAct>r.epsEst).length;
    h+=`<div class="anr"><span>היסטוריית עקיפות</span><b>עקפה את צפי הרווח ב-${bt} מתוך ${hist.length} הדוחות האחרונים</b><div class="ansq">${[...hist].reverse().map(r=>`<i class="${r.epsAct>r.epsEst?'bu':r.epsAct<r.epsEst?'se':'ho'}" title="${esc(r.q||'')}: ${eps(r.epsAct)} מול צפי ${eps(r.epsEst)}"></i>`).join('')}</div></div>`; }
  return h?`<h3 class="sph3">אנליסטים ותחזיות${gq('ANALYST')}</h3><div class="cardx anb">${h}</div><p class="legend">${an.asOf?`מקור: Finnhub, עודכן ${dm(an.asOf)}. `:''}הדירוגים הם של האנליסטים בבתי ההשקעות ואינם המלצה של האתר.</p>`:'';
}
/* ---------- auto-refresh live data (sectors, breadth) every 5 min while page is visible ---------- */
async function refreshLive(){
  if (document.hidden || location.protocol==='file:') return;
  try {
    let nv=''; try{ const v=await (await fetch('corev.json',{cache:'no-cache'})).json(); nv=(v&&v.v)||''; }catch(e){}
    if(nv&&nv===CORE_V){ await loadIntra(); renderFresh(); return; }   /* tiny file: the same core data -> skip core.json, but the intraday tables (pre-market, sectors, breadth, movers) still refresh */
    const r = await fetch('core.json', {cache:'no-cache'}); if(!r.ok) return; if(nv) CORE_V=nv;   /* ETag: unchanged file = 304, no download */
    const d = await r.json(), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    if (d.sectors && !same(d.sectors,SECTORS)) { SECTORS={...d.sectors, mem:d.sectors.mem||(SECTORS||{}).mem, pyDates:d.sectors.pyDates||(SECTORS||{}).pyDates}; renderSec(); }
    if (d.breadth && !same(d.breadth,FALLBACK.breadth)) { FALLBACK.breadth=d.breadth; loadBrL(); }
    if (d.overview && (d.overview.rev||0) > ((OVERVIEW||{}).rev||0)) { OVERVIEW=d.overview; renderOverview(); }
    if (d.news) { const before=FALLBACK.news.length; mergeNews(d.news); if(FALLBACK.news.length!==before||!same(d.news.slice(0,3),NEWS.slice(0,3))){ sortNews(); renderNews(); try{ renderBriefNews(); }catch(e){} } }
    if (d.reports && !same(d.reports,FALLBACK.reports)) { const byId=new Map(REPORTS.map(x=>[x.id,x])); d.reports.forEach(x=>byId.set(x.id,x)); FALLBACK.reports=d.reports;
      REPORTS=[...byId.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))); fillSectors(); renderEarn(); renderTop(); }
    if (d.calendar && (d.calendar.rev||0) >= ((CAL||{}).rev||0) && !same(d.calendar,CAL)) { CAL=d.calendar; renderCal(); renderAgenda(); }
    if (d.ipos && !same(d.ipos,IPOS)) { IPOS=d.ipos; renderIpos(); }
    if (d.premarket) { FALLBACK.premarket=d.premarket; renderPremarket(); }
    if (d.movers || d.news) { if(d.movers) FALLBACK.movers=d.movers; renderMovers(); hubLazy(); renderHomeMovers(); }
    if (d.themes && d.themes.asOf && THEMES && (d.themes.asOf!==THEMES.asOf || !same(d.themes.check,THEMES.check))) {   /* rows get live numbers on the page, so compare the nightly stamp */
      const keep={stocks:THEMES.stocks,ex:THEMES.ex}; THEMES=Object.assign(d.themes,keep); FALLBACK.themes=THEMES; renderThemes(); loadStocks(true); }
    if (d.gainers && !same(d.gainers,FALLBACK.gainers)) { FALLBACK.gainers=d.gainers; renderG(); }
    if (d.recap && !same(d.recap,FALLBACK.recap)) { FALLBACK.recap=d.recap; renderRecap(); }
    if (d.ytd && !same(d.ytd,FALLBACK.ytd)) { FALLBACK.ytd=d.ytd; try{ renderYtd(); }catch(e){} }
    if (d.ts) FALLBACK.ts=d.ts;
    await loadIntra();
    renderFresh();
  } catch(e) {}
}
/* intraday tables (sectors, breadth, movers, pre-market) live on the `intra` branch, refreshed every 10 min in the session;
   used while they are newer than core.json (the nightly update) */
const INTRA_URL='https://raw.githubusercontent.com/sagirozio/wallstreet-he/intra/intra.json';
let INTRA_L=null;
async function loadIntra(){
  try{ const r=await ghLive('intra','intra.json',INTRA_URL); if(!r.ok) return;
    const j=await r.json();
    if(j.premkt){ PREMKT=j.premkt; const t0=$('spBody')&&$('spBody').dataset.t; if(CURPG==='stock'&&t0&&$('spDay')) $('spDay').innerHTML=spDayHtml(t0,stockIndex()[t0]); try{ ocLiveTick(); }catch(e){} }   /* pre-market prices: always the freshest */
    if(!j.ts || j.ts <= (FALLBACK.ts||0)) { INTRA_L=null; return; }
    if(j.sectors){ SECTORS={...j.sectors, mem:j.sectors.mem||(SECTORS||{}).mem, pyDates:j.sectors.pyDates||(SECTORS||{}).pyDates}; renderSec(); }
    if(j.crypto){ FALLBACK.crypto=j.crypto; try{ renderIdx(); }catch(e){} if(CURPG==='stock'&&CRYPTO[decodeURIComponent(location.hash.slice(7)).toUpperCase()]&&$('crPerf')) $('crPerf').outerHTML=cryptoPerf(decodeURIComponent(location.hash.slice(7)).toUpperCase()); }
    if(j.breadth){ FALLBACK.breadth=j.breadth; INTRA_L=j.brL||null; if(brL&&INTRA_L) Object.assign(brL,INTRA_L);
      renderBreadth(); }
    if(j.premarket){ FALLBACK.premarket=j.premarket; renderPremarket(); try{ renderBriefSum(); }catch(e){} }
    if(j.movers){ FALLBACK.movers=j.movers; renderMovers(); hubLazy(); renderHomeMovers(); }
  }catch(e){}
}
setInterval(refreshLive, 3*60*1000);
setTimeout(refreshLive, 1500);   // a cached copy of the page picks up fresh data right after load (304 when nothing changed)
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) refreshLive(); });

/* ---------- sectors ---------- */
const PER = [['d','1D'],['w','5D'],['m','1M'],['q','3M'],['h','6M'],['ytd','YTD'],['y','1Y']];
let secKey = 'm', secOpen=new Set();
const PL=Object.fromEntries(PER); PL.rs='RS';
const WIDE=matchMedia('(min-width:901px)');
const cols3 = k => WIDE.matches ? PER.map(p=>p[0]) : [k,...PER.map(p=>p[0]).filter(x=>x!==k).slice(0,2)];
const pc = (v,big) => v==null ? '<span class="n flat">—</span>' : `<span class="n ${big?'big ':''}${v>0?'up':v<0?'down':'flat'}">${pct(v,1)}</span>`;
const hd2 = (lbl,c,key) => `<div class="rw2 hd2"><span>${lbl}</span>${c.map(k=>`<span class="n${k===key?' on':''}" data-sk="${k}">${PL[k]}${k===key?' ▾':''}</span>`).join('')}</div>`;
/* "consistent trend": in the top quarter of the list both over 1 month and over 3 months, and up in both */
function trendSet(rows,frac){ const n=Math.max(1,Math.round(rows.length*frac)), top=k=>new Set([...rows].filter(r=>r[k]!=null).sort((a,b)=>b[k]-a[k]).slice(0,n).map(r=>r.en||r.t));
  const M=top('m'), Q=top('q'); return new Set(rows.filter(r=>M.has(r.en||r.t)&&Q.has(r.en||r.t)&&r.m>0&&r.q>0).map(r=>r.en||r.t)); }
const TRB='<span class="trb" title="מגמה עקבית: בין החזקות גם בחודש וגם ב-3 חודשים">↑↑</span>';
/* ---------- market tables: shared pieces (period columns, RS, 3-month sparkline, industry rows) ---------- */
function spark(a,q){ if(!a||a.length<2) return '<span class="n flat">—</span>';
  const mn=Math.min(...a), mx=Math.max(...a), W=46, H=18, pts=a.map((v,i)=>`${(i/(a.length-1)*W).toFixed(1)},${(H-2-(mx>mn?(v-mn)/(mx-mn):.5)*(H-4)).toFixed(1)}`).join(' ');
  return `<span class="spk"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${(q!=null?q>=0:a[a.length-1]>=a[0])?'var(--green)':'var(--red)'}" stroke-width="1.5"/></svg></span>`; }
const rsCell=(v,on)=>v==null?'<span class="n flat">—</span>':`<span class="n rsn ${on?'big ':''}${v>=80?'up':v<=20?'down':''}">${v}</span>`;
const mCols=key=>WIDE.matches?PER.map(p=>p[0]):[key==='rs'?'m':key];   /* phones: one period + RS + sparkline */
const mHead=(lbl,c,key)=>`<div class="rw2 hd2 mx"><span>${lbl}</span>${c.map(k=>`<span class="n${k===key?' on':''}" data-sk="${k}">${PL[k]}${k===key?' ▾':''}</span>`).join('')}<span class="n${key==='rs'?' on':''}" data-sk="rs">RS${key==='rs'?' ▾':''}</span><span class="n a5c">מעל ממוצע 50</span><span class="n">גרף YTD</span></div>`;
const a5Cell=x=>x&&x.a50!=null?`<span class="n a5c ${x.a50>=60?'up':x.a50<=40?'down':''}" title="${x.c50} מתוך ${x.n} מניות מעל ממוצע 50 יום">${x.a50}% <i>${x.c50}/${x.n}</i></span>`:'<span class="n a5c flat">—</span>';
function mktStrip(){ const r=((FALLBACK.breadth||{}).rows||[])[0]; if(!r||r.ma50==null) return ''; const n=r.up!=null&&r.dn!=null?Math.max(500,r.up+r.dn):503, c=v=>Math.round(v/100*n);
  return `<a class="mstrip" href="#breadth"><span>מניות S&P 500 מעל ממוצע 50: <b class="${r.ma50>=60?'up':r.ma50<=40?'down':''}">${c(r.ma50)} מתוך ${n}</b> (${r.ma50}%)</span>${r.ma200!=null?`<span>מעל ממוצע 200: <b>${c(r.ma200)}</b> (${r.ma200}%)</span>`:''}<span class="flat">${esc(r.d||'')} · לרוחב השוק ←</span></a>`; }
const thCnt=r=>r.cnt??(((THEMES||{}).stocks||{})[r.en]||[]).length;
const thRows=()=>((THEMES||{}).rows||[]).map(r=>LIVE_IND?{...r,d:LIVE_IND[r.en]??null}:r);
const byKey=k=>(a,b)=>(b[k]??-1e9)-(a[k]??-1e9);
function indRow(r,rk,c,key,sub,TS){
  const T=THEMES, st=(T.stocks||{})[r.en], op=thOpen.has(r.en), x=((T.x||{}).ind||{})[r.en]||{}, n=thCnt(r);
  const mv=x.rk?`<span class="${x.rk>0?'up':'down'}" title="שינוי בדירוג החודשי מול לפני 5 ימי מסחר">${x.rk>0?'▲':'▼'} ${Math.abs(x.rk)}</span> · `:'';
  return `<div class="rw2 mx ${st?'has':''} ${sub?'isub':''} ${op?'open':''}" data-th="${esc(r.en)}"><div class="nm2 nmk"><span class="rkn">${rk||''}</span>${st&&st.length?`<button class="thcp" data-thcp="${esc(r.en)}" title="העתק את כל הסימולים בתעשייה" aria-label="העתק סימולים"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button>`:''}<b><bdi>${esc(r.en)}</bdi></b><small>${st?'<span class="car">▾</span>':''}${esc(r.n)}${mv?' · '+mv.replace(/ · $/,''):''}<span class="cn"> · ${n===1?'מניה אחת':n+' מניות'}</span>${TS&&TS.has(r.en)?' '+TRB:''}</small></div>${c.map(k=>pc(r[k],k===key)).join('')}${rsCell(r.rs,key==='rs')}${a5Cell(x)}${spark(x.sp,r.ytd)}</div>`+
    (st&&op?`<div class="thsub"><div class="stks">${thStocks(st,key).map(([tk,co,mc,ch])=>`<a class="stk2 tlink" href="#stock/${encodeURIComponent(tk)}"><span class="tk">${esc(tk)}</span><span class="co" title="${esc(co)}">${esc(co)}</span><span class="mc">${esc(mc)}</span><span class="ch ${ch==null?'flat':key==='rs'?(ch>=80?'up':ch<=20?'down':'flat'):ch>=0?'up':'down'}">${ch==null?'—':key==='rs'?'RS '+ch:pct(ch,1)}</span></a>`).join('')}</div><div class="stknote">${st.length&&typeof st[0][3]==='object'?`המניות המובילות בקבוצה (${PL[key]}).`:'המניות הגדולות בקבוצה.'} רק חברות מעל מיליארד דולר. <a href="#ind/${encodeURIComponent(r.en)}">לעמוד התעשייה ←</a></div></div>`:'');
}
const evUse=t=>`<details class="evu"><summary>איך משתמשים בזה</summary><p>${t}</p></details>`;
function renderEv(){
  const b=$('evBody'); if(!b) return; const E=FALLBACK.evidence||{};
  if(!E.asOf){ b.innerHTML='<div class="empty">הנתונים יופיעו אחרי העדכון הלילי.</div>'; return; }
  const dmy=d=>{ const p=String(d||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}.${p[0].slice(2)}`:''; };
  const spark=(a,ref,col)=>{ if(!a||a.length<3) return ''; const mn=Math.min(...a,ref??Infinity), mx=Math.max(...a,ref??-Infinity), W=300,H=56, X=i=>i/(a.length-1)*W, Y=v=>4+(1-(v-mn)/((mx-mn)||1))*(H-8);
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="evsp">${ref!=null?`<line x1="0" x2="${W}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="#7d8590" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`:''}<polyline points="${a.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`; };
  const cards=[];
  /* 1. fear / greed */
  if(E.fg){ const F=E.fg, P=F.parts||{}, c=F.s<40?'var(--red)':F.s>60?'var(--green)':'var(--fgmid)';
    const names={mom:['מומנטום','S&P 500 מול ממוצע 125 יום',v=>pct(v,1)],vix:['תנודתיות','VIX מול הטווח השנתי',v=>v.toFixed(1)],hy:['מרווח אשראי','מול הטווח השנתי',v=>v.toFixed(2)+'%'],br:['רוחב שוק','מניות מעל ממוצע 50',v=>Math.round(v)+'%'],hl:['שיאים מול שפלים','52 שבועות, S&P 500',v=>`${v[0]} / ${v[1]}`]};
    cards.push(`<div class="evc"><h3>מד פחד וחמדנות</h3><div class="evfg"><b style="color:${c}">${F.s}</b><span>${esc(F.lbl)}</span></div>
      <div class="evg"><i style="right:${F.s}%"></i></div><div class="evgl"><span>פחד קיצוני</span><span>ניטרלי</span><span>חמדנות קיצונית</span></div>
      <div class="evp">${Object.entries(names).filter(([k])=>P[k]).map(([k,[n,sub,f]])=>`<div><span><b>${n}</b><small>${sub}</small></span><span class="num">${f(P[k].v)}</span><span class="evpb"><i style="width:${P[k].s??0}%;background:${(P[k].s??50)<40?'var(--red)':(P[k].s??50)>60?'var(--green)':'#d29922'}"></i></span></div>`).join('')}</div>
      <p class="evn">ממוצע של 5 רכיבים, כל אחד 0–100 (50 = רגיל). חישוב שלנו, לפי נתוני השוק.</p>${evUse('משקיעים רבים משתמשים במד הזה כאינדיקטור הפוך: פחד קיצוני (מתחת ל-20) מופיע לרוב קרוב לשפלים, כשרוב המוכרים כבר מכרו, וחמדנות קיצונית (מעל 80) קרוב לשיאים. הוא לא אומר מתי השוק יתהפך. כדאי לבדוק איזה רכיב מושך למטה או למעלה, ולהסתכל על המגמה לאורך כמה שבועות, לא על יום אחד.')}</div>`); }
  /* sentiment survey (AAII) */
  if(E.aaii){ const A=E.aaii, sp=A.bu-A.be, ex=(o,lbl,cls)=>o&&o.n?`<p class="evt">מאז ${A.since}, ${lbl} <b>${o.n}</b> פעמים. שנה אחרי, ה-S&P 500 ${o.avg12>=0?'עלה':'ירד'} בממוצע <b class="num ${o.avg12>=0?'up':'down'}">${pct(o.avg12,1)}</b>, ועלה ב-<b>${o.pos12}%</b> מהמקרים.</p>`:'';
    cards.push(`<div class="evc"><h3>סקר הסנטימנט (AAII)</h3><p class="evn">משקיעים פרטיים בארה״ב עונים כל שבוע: לאן השוק ילך ב-6 החודשים הקרובים. נכון ל-${dmy(A.date)}.</p>
      <div class="evaa"><i class="bu" style="width:${A.bu}%">${A.bu.toFixed(0)}%</i><i class="ne" style="width:${A.ne}%">${A.ne.toFixed(0)}%</i><i class="be" style="width:${A.be}%">${A.be.toFixed(0)}%</i></div>
      <div class="evaal"><span><b class="up">שוריים</b> ${A.bu.toFixed(1)}% <small>(ממוצע ${A.avgBu}%)</small></span><span><b>ניטרליים</b> ${A.ne.toFixed(1)}%</span><span><b class="down">דוביים</b> ${A.be.toFixed(1)}% <small>(ממוצע ${A.avgBe}%)</small></span></div>
      <p class="evt">הפער בין שוריים לדוביים: <b class="num ${sp>=0?'up':'down'}">${sp>0?'+':''}${sp.toFixed(1)}</b> נקודות.</p>
      ${spark(A.line,0,'#bc8cff')}<p class="evn">הפער שוריים פחות דוביים ב-52 השבועות האחרונים. מתחת לקו המקווקו = יותר דוביים.</p>
      ${ex(A.bear50,'שיעור הדוביים הגיע ל-50% ומעלה')}${ex(A.bull55,'שיעור השוריים הגיע ל-55% ומעלה')}
      ${evUse('הסקר נחשב אינדיקטור הפוך: כשרוב המשקיעים הפרטיים פסימיים, הרבה מהם כבר מכרו, ונשאר פחות לחץ מכירות. כשרובם אופטימיים, נשארו פחות קונים חדשים. שווה להסתכל על הקצוות (דוביים מעל 50% או שוריים מעל 55%) ועל ההשוואה לממוצע ההיסטורי, ולא על שבוע רגיל. מדגם הסקר קטן, ולכן הוא תנודתי משבוע לשבוע.')}
      <p class="evn">מקור: AAII Investor Sentiment Survey.</p></div>`); }
  /* 2. VIX term structure */
  if(E.vix){ const V=E.vix;
    cards.push(`<div class="evc"><h3>עקום התנודתיות (VIX)</h3><div class="evrow"><span class="evpill ${V.inv?'neg':'pos'}">${V.inv?'הפוך':'רגיל'}</span><span>VIX ‏<b class="num">${V.v}</b> · VIX3M ‏<b class="num">${V.v3}</b></span></div>
      <p class="evt">${V.inv?'הפחד לטווח הקצר (30 יום) גבוה מהפחד ל-3 חודשים. מצב כזה מופיע בדרך כלל בזמן פאניקה.':'הפחד לטווח הקצר נמוך מהפחד ל-3 חודשים. זה המצב הרגיל ברוב הזמן.'}</p>
      ${spark(V.line,1,'#58a6ff')}<p class="evn">היחס VIX / VIX3M בשנה האחרונה. מעל הקו המקווקו (1.0) = עקום הפוך.</p>
      ${V.n?`<p class="evt">מאז 2007 העקום התהפך <b>${V.n}</b> פעמים (אחרי 20 ימים לפחות במצב רגיל). חצי שנה אחרי, ה-S&P 500 עלה בממוצע <b class="num ${V.avg6>=0?'up':'down'}">${pct(V.avg6,1)}</b>, ועלה ב-<b>${V.pos6}%</b> מהמקרים.</p>
      <div class="evtb"><div class="hd"><span>תאריך</span><span>VIX</span><span>חודש</span><span>3 חודשים</span><span>6 חודשים</span></div>${V.ev.slice(0,6).map(e=>`<div><span>${dmy(e.d)}</span><span class="num">${e.vix}</span>${['m1','m3','m6'].map(k=>`<span class="num ${e[k]==null?'':e[k]>=0?'up':'down'}">${e[k]==null?'—':pct(e[k],1)}</span>`).join('')}</div>`).join('')}</div>`:''}${evUse('עקום רגיל = שוק רגוע. עקום הפוך = פחד חריף לטווח הקצר, ולרוב בזמן ירידות חדות. היסטורית, רוב ההתהפכויות הופיעו קרוב לשפל של המהלך, ולכן משקיעים בודקים אותו כסימן לפאניקה שהגיעה לשיא. בדרך כלל מחכים שהעקום יחזור למצב רגיל לפני שמסיקים שהלחץ עבר. בטבלה רואים שיש גם מקרים שבהם השוק המשיך לרדת.')}</div>`); }
  /* 3. credit spread */
  if(E.hy){ const H=E.hy, pos=H.hi>H.lo?(H.v-H.lo)/(H.hi-H.lo)*100:50;
    cards.push(`<div class="evc"><h3>מרווח אשראי (High Yield)</h3><div class="evrow"><b class="evbig num">${H.v.toFixed(2)}%</b>${H.m1!=null?`<span class="num ${H.m1<=0?'up':'down'}">${H.m1>0?'+':''}${H.m1.toFixed(2)} בחודש</span>`:''}</div>
      <p class="evt">כמה ריבית נוספת משלמות חברות בדירוג נמוך מעל אג״ח ממשלתיות. מרווח שעולה מראה שהמשקיעים חוששים מכשלים. מרווח שיורד מראה ביטחון.</p>
      <div class="evr"><span class="num">${H.lo.toFixed(2)}%</span><span class="evrb"><i style="right:${pos.toFixed(0)}%"></i></span><span class="num">${H.hi.toFixed(2)}%</span></div><p class="evn">הטווח בשנה האחרונה. נמוך מ-${H.pct}% מהימים מאז ${H.since}.</p>
      ${spark(H.line,null,'#d29922')}<p class="evn">מקור: ICE BofA US High Yield OAS דרך FRED, נכון ל-${dmy(H.date)}.</p>${evUse('שוק האג״ח נחשב לרוב מקדים את שוק המניות. מרווח שעולה מהר (למשל חצי אחוז ויותר בחודש) מראה שהמשקיעים דורשים יותר פיצוי על סיכון, וזה הופיע לפני חלק מהירידות הגדולות. מרווח נמוך ויציב מלווה בדרך כלל שוק עולה. כדאי להסתכל על הכיוון והקצב, ולא רק על המספר.')}</div>`); }
  /* 4. seasonality */
  if(E.season){ const S=E.season, mx=Math.max(...S.t.map(x=>Math.abs(x.avg))), MN=['ינו','פבר','מרץ','אפר','מאי','יונ','יול','אוג','ספט','אוק','נוב','דצמ'];
    const now=S.t.find(x=>x.m===S.now)||{};
    cards.push(`<div class="evc"><h3>עונתיות של S&amp;P 500</h3><p class="evt">${MN[S.now-1]}: ממוצע <b class="num ${now.avg>=0?'up':'down'}">${pct(now.avg,2)}</b>, וסיים בעלייה ב-<b>${now.pos}%</b> מהשנים מאז ${S.since}.</p>
      <div class="evs">${S.t.map(x=>`<div class="${x.m===S.now?'on':''}"><span class="evsb"><i class="${x.avg>=0?'pos':'neg'}" style="height:${(Math.abs(x.avg)/mx*100).toFixed(0)}%"></i></span><small>${MN[x.m-1]}</small><small class="num">${x.avg>0?'+':''}${x.avg.toFixed(1)}</small></div>`).join('')}</div>
      <p class="evn">התשואה החודשית הממוצעת של המדד בכל חודש מאז ${S.since}.</p>${evUse('עונתיות היא נטייה סטטיסטית, לא חוק. היא שימושית כרקע, למשל לדעת שספטמבר היה היסטורית החודש החלש ונובמבר–דצמבר החזקים, אבל בכל שנה בודדת אירועים, דוחות וריבית חשובים יותר. אחוז השנים החיוביות חשוב לא פחות מהממוצע, כי ממוצע יכול להיות מושפע משנה קיצונית אחת.')}</div>`); }
  const tl=[]; const T=(id,k,v,sub,cls)=>tl.push(`<a class="evtile" href="#ev-${id}" data-evgo="${id}"><span class="k">${k}</span><b class="num ${cls||''}">${v}</b><span class="s">${sub}</span></a>`);
  if(E.fg) T('fg','פחד וחמדנות',E.fg.s,esc(E.fg.lbl),E.fg.s<40?'down':E.fg.s>60?'up':'');
  if(E.aaii) T('aaii','סקר AAII',(E.aaii.bu-E.aaii.be>0?'+':'')+(E.aaii.bu-E.aaii.be).toFixed(1),'שוריים פחות דוביים');
  if(E.vix) T('vix','עקום VIX',E.vix.r!=null?E.vix.r.toFixed(2):'—',E.vix.inv?'הפוך (מעל 1.0)':'רגיל (מתחת ל-1.0)',E.vix.inv?'down':'');
  if(E.hy) T('hy','מרווח אשראי',E.hy.v.toFixed(2)+'%',E.hy.m1!=null?`${E.hy.m1>0?'+':''}${E.hy.m1.toFixed(2)} בחודש`:'');
  if(E.season){ const MN=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'], n=E.season.t.find(x=>x.m===E.season.now)||{}; T('season','עונתיות',pct(n.avg,1),`ממוצע ${MN[E.season.now-1]} מאז ${E.season.since}`); }
  const ids=[E.fg&&'fg',E.aaii&&'aaii',E.vix&&'vix',E.hy&&'hy',E.season&&'season'].filter(Boolean);
  cards.forEach((c,k)=>{ if(ids[k]) cards[k]=c.replace('<div class="evc">',`<div class="evc" id="ev-${ids[k]}">`); });
  b.innerHTML=`<div class="evtiles">${tl.join('')}</div><div class="evgrid">${cards.join('')}</div><p class="legend">כל הנתונים הם היסטוריה ותיאור של המצב היום, לא תחזית ולא המלצה. מתעדכן כל לילה (${dmy(E.asOf)}).</p>`;
}
function renderSnap(){
  const b=$('snapBody'); if(!b) return; const T=THEMES||{}, he={}; (T.rows||[]).forEach(r=>he[r.en]=r.n);
  const sec=[...(SECTORS.rows||[])].filter(r=>r.m!=null).sort(byKey('m')), ind=(T.rows||[]).filter(r=>thCnt(r)>=3&&r.m!=null).sort(byKey('m'));
  const row=(n,v,href,sub)=>`<a class="snr" href="${href}"><span>${n}${sub?`<small>${sub}</small>`:''}</span><b class="num ${v>0?'up':v<0?'down':'flat'}">${pct(v,1)}</b></a>`;
  const t5=(T.x||{}).top5, nm=l=>l.map(k=>`<a class="snl" href="#ind/${encodeURIComponent(k)}"><bdi>${esc(k)}</bdi></a>`).join(', '), EN=Object.fromEntries(Object.entries(SEC_HE).map(([e,h])=>[h,e]));
  const r2=(n,v,href,sub,rk)=>`<a class="snr2" href="${href}">${rk?`<span class="rk">${rk}</span>`:''}<span class="nm"><b>${n}</b>${sub?`<small>${sub}</small>`:''}</span><span class="num ${v>0?'up':v<0?'down':'flat'}">${pct(v,1)}</span></a>`, chip=(k,c)=>`<a class="sncp ${c}" href="#ind/${encodeURIComponent(k)}"><bdi>${esc(k)}</bdi></a>`;
  const S=r=>r2(esc(r.name),r.m,'#sector/'+encodeURIComponent(EN[r.name]||r.name),'');
  b.innerHTML=`<div class="sng2"><div class="snc2"><h3>סקטורים</h3><div class="snsl">החזקים</div>${sec.slice(0,3).map(S).join('')}<div class="snsl">החלשים</div>${sec.slice(-3).reverse().map(S).join('')}</div>
    <div class="snc2"><h3>תעשיות חזקות</h3>${ind.slice(0,5).map((r,i)=>r2(`<bdi>${esc(r.n||r.en)}</bdi>`,r.m,'#ind/'+encodeURIComponent(r.en),r.rs!=null?`RS ${r.rs}`:'',i+1)).join('')}</div>
    <div class="snc2"><h3>שינויים בחמישייה <small>5 ימים</small></h3>${t5?((t5.in||[]).length||(t5.out||[]).length?`${(t5.in||[]).length?`<div class="snsl">נכנסו</div><div class="sncs">${t5.in.map(k=>chip(k,'in')).join('')}</div>`:''}${(t5.out||[]).length?`<div class="snsl">יצאו</div><div class="sncs">${t5.out.map(k=>chip(k,'out')).join('')}</div>`:''}`:'<p class="snn">אין שינוי בחמישייה ב-5 ימי המסחר האחרונים.</p>'):'<p class="snn">יתעדכן אחרי העדכון הלילי.</p>'}</div></div>`;
}
/* ---------- sector / industry page: returns, RS, breadth, its industries (sector), stocks ranked by YTD ---------- */
let GISORT='ytd', GSORT='ytd', GLIM=25, GSPK=null, gspkP=null;
function loadGSpark(){ if(gspkP) return gspkP; gspkP=fetch(PX_BASE+'_spark.json',{cache:'default'}).then(r=>r.ok?r.json():null).then(j=>{ GSPK=j&&j.d||{}; return GSPK; }).catch(()=>{ gspkP=null; return null; }); return gspkP; }
/* one-line explanation per sector (by its SPDR ETF) */
var SEC_DESC={
  XLK:'חברות תוכנה, שבבים, חומרה ושירותי מחשוב. הסקטור הגדול ביותר במדד S&P 500, ונשלט בידי ענקיות כמו Nvidia, Apple ו-Microsoft.',
  XLC:'חברות מדיה, רשתות חברתיות, חיפוש, בידור ותקשורת. כולל את Alphabet, Meta, Netflix וחברות הסלולר.',
  XLY:'מוצרים ושירותים שהצרכן יכול לוותר עליהם: קמעונאות, רכב, מסעדות, מלונות ונסיעות. רגיש למצב הכלכלה ולהוצאות משקי הבית. כולל את Amazon ו-Tesla.',
  XLP:'מוצרים שקונים בכל מצב: מזון, משקאות, מוצרי ניקיון וטואלטיקה, ורשתות שיווק. נחשב סקטור יציב יחסית.',
  XLV:'תרופות, ביוטכנולוגיה, ציוד רפואי, ביטוח בריאות ובתי חולים.',
  XLF:'בנקים, חברות ביטוח, ניהול השקעות, בורסות וחברות כרטיסי אשראי. רגיש לריבית ולמצב האשראי.',
  XLI:'תעופה וביטחון, מכונות, הובלה ולוגיסטיקה, בנייה ושירותים עסקיים.',
  XLE:'חברות נפט וגז: הפקה, זיקוק, צנרת ושירותי קידוח. נע בעיקר עם מחירי האנרגיה.',
  XLB:'כימיקלים, מתכות וכרייה, חומרי בניין ואריזה. רגיש למחירי הסחורות ולצמיחה העולמית.',
  XLU:'חברות חשמל, גז ומים. הכנסות מפוקחות ויציבות יחסית, ורגישות לריבית.',
  XLRE:'קרנות ריט שמחזיקות נדל״ן מניב: משרדים, מרכזי נתונים, מגורים, מחסנים ומגדלי תקשורת. רגיש לריבית.'
};
async function renderGroup(kind,en){
  const box=$('grBody'); if(!box) return; box.innerHTML=skRows(8,44);
  await loadStocks(); if(CURPG!=='group') return;
  try{ liveReturns(); }catch(e){}
  if(!GSPK) loadGSpark().then(()=>{ if(CURPG==='group'&&GSPK) renderGroup(kind,en); });
  const T=THEMES||FALLBACK.themes||{}, ix=stockIndex(), X=T.x||{}, isSec=kind==='sector';
  let he='', row=null, x={}, rs=null, etf='', parent='', inds=[];
  if(isSec){ he=SEC_HE[en]||en; row=(SECTORS.rows||[]).find(r=>r.name===he)||null; etf=row&&row.t||''; x=(X.sec||{})[en]||{}; rs=(T.secRs||{})[etf]??null;
    inds=(T.rows||[]).filter(r=>(T.indSector||{})[r.en]===en&&thCnt(r)>=1); }
  else { row=(T.rows||[]).find(r=>r.en===en)||null; he=row?row.n:en; x=(X.ind||{})[en]||{}; rs=row?row.rs:null; parent=(T.indSector||{})[en]||''; }
  const mem=Object.values(ix).filter(s=>s.r&&(isSec?s.sec===en:s.ind===en));
  if(!row&&!mem.length){ box.innerHTML=`<div class="empty">לא נמצא ${isSec?'סקטור':'תעשייה'} בשם <bdi>${esc(en)}</bdi>.</div>`; return; }
  document.title=`${en} | Wallstreeter`;
  const E=(LIVE&&LIVE.etf&&liveOn())?LIVE.etf:null, e=E&&etf?E[etf]:null;
  if(isSec&&row&&etf){ const fr=((FALLBACK.sectors||{}).rows||[]).find(r=>r.t===etf)||{};
    const [py,pd]=row.py&&SECTORS.pyDates&&row.py.length===SECTORS.pyDates.length?[row.py,SECTORS.pyDates]:[fr.py,(FALLBACK.sectors||{}).pyDates];
    delete PXE[etf]; delete PXF[etf];
    if(py&&pd&&py.length===pd.length){ PXC[etf]=py; PXDT[etf]=pd; } else { delete PXC[etf]; delete PXDT[etf]; } }
  const tile=(l,v)=>`<div><small>${l}</small><b class="num ${v==null?'flat':v>=0?'up':'down'}">${v==null?'—':pct(v,1)}</b></div>`;
  const gpx=e?e[0]:(isSec&&row&&row.px)||null, gd=e?e[1]:(row?row.d:null);
  const perf=row?`<div class="spperf">${gpx?`<div><small>מחיר <bdi>${esc(etf)}</bdi></small><b class="num">$${gpx.toFixed(2)}</b></div>`:''}${tile('1D',gd)}${PER.filter(([k])=>k!=='d').map(([k,l])=>tile(l,row[k])).join('')}${rs!=null?`<div><small>RS${gq('RS')}</small><b class="num ${rs>=80?'up':rs<=20?'down':''}">${rs}</b></div>`:''}</div>`:'';
  const ranked=(T.rows||[]).filter(r=>thCnt(r)>=3&&r.ytd!=null).sort(byKey('ytd')), rk=!isSec&&row?ranked.findIndex(r=>r.en===en)+1:0;
  const facts=[`${mem.length} מניות באתר`, rk?`מקום ${rk} מתוך ${ranked.length} תעשיות מתחילת השנה`:'', etf?`קרן סל: <span class="num">${esc(etf)}</span>`:''].filter(Boolean);
  const key=GSORT, val=s=>key==='cap'?capNum(s.cap):(s.r||{})[key];
  const list=mem.filter(s=>val(s)!=null).sort((a,b)=>val(b)-val(a));
  const P=v=>v==null?'<span class="n flat">—</span>':`<span class="n ${v>=0?'up':'down'}">${pct(v,1)}</span>`;
  const hd=(k,l,c='')=>`<span class="n ${c}${key===k?' on':''}" data-gs="${k}">${l}${key===k?' ▾':''}</span>`;
  const stocks=`<div class="tb2 gtb"><div class="gtr ghd"><span>מניה</span>${hd('ytd','YTD')}${hd('m','1M')}${hd('q','3M','gw')}${hd('y','1Y','gw')}${hd('rs','RS')}${hd('cap','שווי שוק','gw')}<span class="n">מתחילת השנה</span></div>${list.slice(0,GLIM).map((s,i)=>`<a class="gtr" href="#stock/${encodeURIComponent(s.t)}"><span class="gnm"><span class="rkn">${i+1}</span>${mono(s.t)}<span><b>${esc(s.t)}</b><small dir="auto">${esc(s.co||'')}${!isSec||!s.ind?'':` · ${esc(s.indHe||s.ind)}`}</small></span></span>${P(s.r.ytd)}${P(s.r.m)}<span class="gw">${P(s.r.q)}</span><span class="gw">${P(s.r.y)}</span>${s.r.rs==null?'<span class="n flat">—</span>':`<span class="n rsn ${s.r.rs>=80?'up':s.r.rs<=20?'down':''}">${s.r.rs}</span>`}<span class="n gw flat">${s.cap?'$'+esc(s.cap):'—'}</span>${GSPK&&GSPK[s.t]?spark(GSPK[s.t].filter(v=>v!=null),s.r.ytd):'<span class="n flat">'+(GSPK?'—':'')+'</span>'}</a>`).join('')}</div>${list.length>GLIM?`<button class="ewmore" id="grMore" style="display:block;margin:12px auto 0">הצג את כל ${list.length} המניות</button>`:''}`;
  /* sector page: performance table of its industry groups (all periods, RS, 3-month line), sortable */
  const ik=GISORT, iv=r=>r[ik], cols=[['d','1D'],['w','5D'],['m','1M'],['q','3M'],['h','6M'],['ytd','YTD'],['y','1Y']];
  const ihd=(k,l,c='')=>`<span class="n ${c}${ik===k?' on':''}" data-gis="${k}">${l}${ik===k?' ▾':''}</span>`, wideCol=k=>['ytd','m'].includes(k)?'':'giw';
  const indTbl=isSec&&inds.length?`<h3 class="sph3">ביצועי התעשיות בסקטור</h3><div class="tb2 gitb"><div class="gir2 ghd"><span>תעשייה</span>${cols.map(([k,l])=>ihd(k,l,wideCol(k))).join('')}${ihd('rs','RS')}<span class="n">גרף YTD</span></div>${inds.filter(r=>iv(r)!=null).sort(byKey(ik)).map((r,n)=>{ const xi=(X.ind||{})[r.en]||{}; return `<a class="gir2" href="#ind/${encodeURIComponent(r.en)}"><span class="nm2"><b><bdi>${esc(r.en)}</bdi></b><small>${esc(r.n)} · ${thCnt(r)} מניות</small></span>${cols.map(([k])=>`<span class="${wideCol(k)}">${P(r[k])}</span>`).join('')}${r.rs==null?'<span class="n flat">—</span>':`<span class="n rsn ${r.rs>=80?'up':r.rs<=20?'down':''}">${r.rs}</span>`}${spark(xi.sp,r.ytd)}</a>`; }).join('')}</div>`:'';
  box.innerHTML=`<a class="back" href="#${isSec?'sectors':'themes'}">→ ${isSec?'לכל הסקטורים':'לכל התעשיות'}</a>
    <div class="grh"><h2><bdi>${esc(en)}</bdi>${etf?` <span class="grtk">${esc(etf)}</span>`:''}</h2><div class="grs">${esc(he)}${!isSec&&parent?` · סקטור: <a href="#sector/${encodeURIComponent(parent)}"><bdi>${esc(parent)}</bdi></a>`:''}</div></div>
    ${isSec&&SEC_DESC[etf]?`<p class="grdesc">${SEC_DESC[etf]}</p>`:''}
    ${perf}<div class="lvsw">${liveStamp()}</div><div class="spchips">${facts.map(f=>`<span>${f}</span>`).join('')}</div>
    ${isSec&&etf&&PXDT[etf]?`<div id="spPx" class="grpx">${pxChart(etf)}</div>`:(row&&row.sp)||x.sp?`<div class="grsp">${spark((row&&row.sp)||x.sp,row&&row.ytd)}<small>מתחילת השנה</small></div>`:''}
    ${indTbl}
    <h3 class="sph3">המניות המובילות${key==='ytd'?' מתחילת השנה':''}</h3>${stocks}
    <p class="legend">תשואות לפי מחירי הסגירה האחרונים. ${isSec?'תשואות הסקטור: שינוי המחיר של קרן הסל של הסקטור, כמו ב-Google Finance וב-TradingView. ':'תשואת התעשייה: ממוצע פשוט של המניות בה. '}RS = דירוג 1 עד 99 מול מניות S&P 500. רק חברות מעל מיליארד דולר. נתונים בלבד, לא המלצה.</p>`;
}
document.addEventListener('click',e=>{ const ih=e.target.closest&&e.target.closest('.ghd [data-gis]'); if(ih){ e.preventDefault(); GISORT=ih.dataset.gis; renderGroup('sector', decodeURIComponent(location.hash.replace(/^#sector\//,''))); } });
document.addEventListener('click',e=>{ const h=e.target.closest&&e.target.closest('.ghd [data-gs]'); if(h){ GSORT=h.dataset.gs; renderGroup(location.hash.startsWith('#sector/')?'sector':'ind', decodeURIComponent(location.hash.replace(/^#(sector|ind)\//,''))); return; }
  if(e.target.id==='grMore'){ GLIM=1e4; renderGroup(location.hash.startsWith('#sector/')?'sector':'ind', decodeURIComponent(location.hash.replace(/^#(sector|ind)\//,''))); } });
window.addEventListener('hashchange',()=>{ if(/^#(sector|ind)\//.test(location.hash)){ GLIM=25; GSORT='ytd'; } });
function renderSec(){
  /* an open sector lists stocks: if the stock list has not arrived yet (or its download failed), fetch it and draw again */
  if(!STK_OK&&(secOpen.size||thOpen.size)&&!renderSec.w){ renderSec.w=1; loadStocks(true).then(()=>{ renderSec.w=0; if(STK_OK) renderSec(); },()=>{ renderSec.w=0; }); }
  const SEC_EN=Object.fromEntries(Object.entries(SEC_HE).map(([e,h])=>[h,e]));
  $('secTabs').innerHTML = [...PER,['rs','RS']].map(([k,l])=>`<button data-k="${k}" class="${k===secKey?'on':''}">${PL[k]}</button>`).join('');
  const T=THEMES||{}, X=(T.x||{}).sec||{}, SR=T.secRs||{};   /* sector RS: the sector's own returns against the S&P 500 stocks (build.py) */
  const c=mCols(secKey), TS=trendSet(SECTORS.rows||[],0.27), E=(LIVE&&LIVE.etf&&liveOn())?LIVE.etf:null;
  const rows=[...(SECTORS.rows||[])].map(r=>{ const en=SEC_EN[r.name]||''; return {...r, en, d:E&&E[r.t]?E[r.t][1]:r.d, rs:SR[r.t]??null}; }).sort(byKey(secKey));
  const ranked=thRows().filter(r=>thCnt(r)>=3).sort(byKey(secKey)), rank=new Map(ranked.map((r,i)=>[r.en,i+1])), TSI=trendSet((T.rows||[]).filter(r=>thCnt(r)>=3),0.25);
  $('secTable').innerHTML = mHead('סקטור / תעשייה',c,secKey)+rows.map(r=>{ const op=secOpen.has(r.t), x=X[r.en]||{}, e=E&&E[r.t];
    const ix=stockIndex(), mem=op?((SECTORS.mem||{})[r.t]||[]).filter(tk=>ix[tk]&&ix[tk].r).map(tk=>[tk,ix[tk].co,ix[tk].cap?'$'+ix[tk].cap:'',ix[tk].r]):[];
    const top=op?thStocks(mem,secKey):[], PLs=(PL[secKey]||'').replace(/<[^>]+>/g,'');
    return `<div class="rw2 mx has sec ${op?'open':''}" data-sec="${esc(r.t||'')}"><div class="nm2"><b><bdi>${esc(r.en||r.name)}</bdi>${r.t?`<span class="sxt">${esc(r.t)}</span>`:''}</b><small><span class="car">▾</span>${esc(r.name)}${r.t?``:''}${TS.has(r.t)?' '+TRB:''}</small>${(e||r.px)?`<span class="sxq"><span class="num sxp">$${(e?e[0]:r.px).toFixed(2)}</span>${r.d!=null?` <span class="num sxd ${r.d>=0?'up':'down'}">${pct(r.d,2)}</span>`:''}</span>`:''}</div>${c.map(k=>pc(r[k],k===secKey)).join('')}${rsCell(r.rs,secKey==='rs')}${a5Cell(x)}${spark(r.sp||x.sp,r.ytd)}</div>`+
      (op&&!STK_OK?`<div class="thsub">${skRows(4,34)}</div>`:op?`<div class="thsub"><div class="stks">${top.map(([tk,co,mc,ch])=>`<a class="stk2 tlink" href="#stock/${encodeURIComponent(tk)}"><span class="tk">${esc(tk)}</span><span class="co" title="${esc(co)}">${esc(co)}</span><span class="mc">${esc(mc)}</span><span class="ch ${ch==null?'flat':secKey==='rs'?(ch>=80?'up':ch<=20?'down':'flat'):ch>=0?'up':'down'}">${ch==null?'—':secKey==='rs'?'RS '+ch:pct(ch,1)}</span></a>`).join('')}</div><div class="stknote">${top.length} המניות החזקות בסקטור מתוך ${mem.length} מניות ה-S&P 500 שבו, לפי ${secKey==='rs'?'RS':'תשואת '+esc(PLs)}. <a href="#sector/${encodeURIComponent(r.en)}">לכל המניות בסקטור ←</a></div></div>`:''); }).join('');
  $('secSub').textContent = `תשואת 11 הסקטורים של השוק האמריקאי, נכון ל-${SECTORS.asOf||''}.${E?` עמודת "היום" מתעדכנת במהלך המסחר (עודכנה ב-${liveTm()}).`:''} אפשר ללחוץ על טווח זמן כדי למיין לפיו.`;
  try{ renderSnap(); }catch(e){} try{ renderEv(); }catch(e){}
}
document.addEventListener('click',e=>{ const k=e.target.dataset&&e.target.dataset.k; if(k && e.target.closest('#sectors')){ secKey=k; renderSec(); return; }
  const rw=e.target.closest&&e.target.closest('#secTable .rw2.has'); if(rw&&!e.target.closest('a')){ if(rw.dataset.th){ const k=rw.dataset.th; thOpen.has(k)?thOpen.delete(k):thOpen.add(k); } else { const t=rw.dataset.sec; secOpen.has(t)?secOpen.delete(t):secOpen.add(t); } renderSec(); } });

/* ---------- gainers ---------- */
const G = {
  large:{head:["מניה","שם","שינוי בנובמבר","שווי שוק"],warn:false,rows:[
    ["APP","AppLovin",79.04,"$135.5B"],["U","Unity Software",40.08,"$23.4B"],
    ["FISV","Fiserv",27.51,"$33.9B"],["PCOR","Procore Technologies",26.46,"$11.6B"]]},
  all:{head:["מניה","שם","שינוי בנובמבר","שווי שוק"],warn:true,rows:[
    ["APP","AppLovin",79.04,"$135.5B"],["LFTO","Liftoff Mobile",65.25,"$4.1B"],["XERS","Xeris Biopharma",55.56,"$3.0B"],
    ["FUN","Six Flags Entertainment",54.41,"$1.2B"],
    ["CLVT","Clarivate",41.21,"$1.5B"],
    ["FLY","Firefly Aerospace",40.56,"$4.3B"],["U","Unity Software",40.08,"$23.4B"],["FRVO","Fervo Energy",39.09,"$3.4B"],
    ["RIOT","Riot Platforms",36.77,"$6.6B"],["MGNI","Magnite",36.30,"$4.2B"],["TTD","The Trade Desk",27.58,"$7.4B"]]},
};
function gRows(rows, lbl){
  const max=Math.max(...rows.map(r=>r.p),1);
  return `<div class="grw hd2"><span>#</span><span>מניה</span><span class="n">שווי שוק</span><span class="n on">${lbl}</span></div>`+
    rows.map((r,i)=>`<a class="grw" href="#stock/${encodeURIComponent(r.t)}"><span class="gi">${i+1}</span><div class="nm2"><b>${esc(r.t)}</b><small dir="auto">${r.il?'🇮🇱 ':''}${esc(r.n)}</small>${secLine(r.t)}<div class="bar2" style="width:${Math.max(3,Math.sqrt(r.p/max)*100).toFixed(0)}%"></div></div><span class="n gcap">${esc(r.cap)}</span><span class="n big up">+${r.p.toFixed(1)}%</span></a>`).join('');
}
let gK='all';
function renderG(k){
  gK=k||gK; const D=FALLBACK.gainers;
  if(D&&D.rows&&D.rows.length){
    const rows=(gK==='large'?D.large:D.rows)||[];
    $('gtable').innerHTML=gRows(rows.map(r=>({t:r.t,n:r.n,p:r.p,cap:capFmt(r.cap),il:r.il})),'בחודש');
    $('gSub').textContent=`המניות שעלו הכי חזק ב-21 ימי המסחר האחרונים, נכון לסגירת ${D.asOf}. רק חברות בשווי שוק מעל מיליארד דולר ועם מחזור מסחר ממוצע של יותר מ-800 אלף מניות ביום. מתעדכן אוטומטית כל ערב.`;
  } else { const g=G[gK]; $('gtable').innerHTML=gRows(g.rows.map(r=>({t:r[0],n:r[1],p:r[2],cap:r[3]})),'בנובמבר'); }
  $('gwarn').classList.toggle('hidden',gK!=='all');
}
$('gtabs').addEventListener('click',e=>{ if(e.target.tagName!=='BUTTON')return;
  [...e.currentTarget.children].forEach(b=>b.classList.toggle('on',b===e.target)); renderG(e.target.dataset.t); });


/* ---------- ytd doublers ---------- */
let yK='all', yAll=false; const Y_LIM=20;
function capFmt(b){ return b>=1000?`$${(b/1000).toFixed(2)}T`:b>=10?`$${Math.round(b)}B`:`$${b.toFixed(2)}B`; }
function renderYtd(){
  const Y=FALLBACK.ytd||{rows:[]}, allR=Y.rows.filter(r=>yK==='all'||r.cap>=10), rows=yAll?allR:allR.slice(0,Y_LIM);
  $('ytable').innerHTML=gRows(rows.map(r=>({t:r.t,n:r.n,p:r.p,cap:capFmt(r.cap),il:r.il})),'YTD');
  $('ywarn').classList.toggle('hidden',yK!=='all');
  const b=$('ymore'); b.classList.toggle('hidden',allR.length<=Y_LIM); b.textContent=yAll?'הצג פחות':`הצג את כולן (${allR.length})`;
}
$('ymore').addEventListener('click',()=>{ yAll=!yAll; renderYtd(); if(!yAll) $('ytd').scrollIntoView(); });
$('ytabs').addEventListener('click',e=>{ if(e.target.tagName!=='BUTTON')return;
  [...e.currentTarget.children].forEach(b=>b.classList.toggle('on',b===e.target)); yK=e.target.dataset.t; renderYtd(); });
renderYtd();

/* ---------- overview ---------- */
let OVERVIEW = FALLBACK.overview;
function macroGl(t){ t=String(t||'');
  return /PCE/.test(t)?'PCE':/CPI|מחירים לצרכן/.test(t)?'CPI':/PPI|ליצרן/.test(t)?'PPI':/אבטלה/.test(t)?'UNEMP':/משרות|תעסוקה|NFP/.test(t)?'NFP':/GDP|צמיחה|תוצר/.test(t)?'GDP':/ריבית|פד/.test(t)?'RATE':''; }
/* "when was this figure updated": u = release/update date set by the run (DD.MM.YYYY or DD.MM); without it, the date of the last run that checked it */
function macroU(u){ const o=OVERVIEW||{}, d=String(u||'').trim(), chk=!d, t=d||String(o.asOf||'').split(' ')[0]; if(!t) return ''; const sh=t.split('.').slice(0,2).join('.'); return `<span class="mcu">${chk?'נבדק':'עודכן'} ${esc(sh)}</span>`; }
function renderOverview(){
  const o = OVERVIEW||{}, m=o.macro||{};
  const one = (o.strip||[]).map(s=>`<span class="it"><span class="k">${esc(s.k)}</span><span class="v num">${esc(s.v)}</span>${
    typeof s.c==='number'?`<span class="num ${s.c>0?'up':s.c<0?'down':'flat'}">${pct(s.c,2)}</span>`:''}${s.n?`<span class="n">${esc(s.n)}</span>`:''}</span>`).join('');
  let row = one; while (row && (row.match(/class="it"/g)||[]).length < 10) row += one;   /* fill wide screens */
  $('strip').innerHTML = row + row;                                                        /* two equal halves = seamless loop */
  $('strip').style.setProperty('--dur', Math.max(20, (row.match(/class="it"/g)||[]).length*4) + 's');
  renderVix(); renderMarket();
  $('briefList').innerHTML = (o.brief||[]).slice(0,3).map(b=>{ const x=briefItem(b);
    return `<li><i class="${x.tone==='pos'?'pos':x.tone==='neg'?'neg':''}"></i><div><b>${esc(x.h)}</b>${x.t?`<span>${esc(x.t)}</span>`:''}</div></li>`; }).join('');
  renderBriefSum();
  try{ renderAgenda(); }catch(e){}
  try{ renderBriefNews(); }catch(e){}
  renderFresh();
  $('mRate').textContent = m.rate||''; $('mRateNote').textContent = m.rateNote||''; $('mMeet').textContent = m.meeting||'';
  try{ const mm=String(m.meeting||'').match(/(\d+)\.(\d+)\.(\d{4})\s*$/); if(mm){ const dd=Math.ceil((new Date(+mm[3],+mm[2]-1,+mm[1])-new Date())/864e5); $('mMeetIn').textContent=dd>1?`בעוד ${dd} ימים`:dd===1?'מחר':dd===0?'היום':''; } }catch(e){}
  $('mRateU').innerHTML = macroU(m.rateU); $('mFedU').innerHTML = macroU(m.fedU);
  const parts=[['hold','ללא שינוי','#8a97ae'],['hike25','העלאה של 0.25%','#f5b942'],['hike50','העלאה של 0.5%','#ef4444']].filter(p=>m[p[0]]>0);
  $('mProb').innerHTML = parts.map(p=>`<span style="width:${m[p[0]]}%;background:${p[2]}"></span>`).join('');
  $('mProbLg').innerHTML = [['hold','ללא שינוי','#8a97ae'],['hike25','העלאה של 0.25%','#f5b942'],['hike50','העלאה של 0.5%','#ef4444']]
    .filter(p=>m[p[0]]>0).map(p=>`<span><i style="background:${p[2]}"></i>${p[1]}: <b class="num" style="color:var(--text)">${(m[p[0]]||0).toFixed(1)}%</b></span>`).join('');
  $('mCards').innerHTML = (m.cards||[]).map(c=>{ const kk=String(c.k).split(' · '); return `<div class="mxr"><div class="mxrk"><b>${esc(kk[0])}${macroGl(c.k)?gq(macroGl(c.k)):''}</b>${kk[1]?`<small>${esc(kk.slice(1).join(' · '))}</small>`:''}</div><div class="mxrv num">${esc(c.v)}</div><div class="mxrs">${esc(c.s)}${c.n?`<small>${esc(c.n)}</small>`:''}</div></div>`; }).join('')+`<div class="mxu">${macroU((m.cards||[])[0]&&(m.cards||[])[0].u)}</div>`;
  $('mCal').innerHTML = (m.calendar||[]).map(c=>`<li><span class="mxd num">${esc(c.d)}</span><span><b>${esc(c.e)}</b>${macroGl(c.e)?gq(macroGl(c.e)):''}${c.n?`<small>${esc(c.n)}</small>`:''}</span></li>`).join('');
}

/* ---------- calendar + vix ---------- */
let CAL = FALLBACK.calendar;
const MONO_COLORS=['#3f5bdb','#0b7a6b','#c2410c','#7c3aed','#be185d','#0369a1','#15803d','#8a5508','#6d28d9','#b91c1c'];
function mono(t){ const s=String(t||'?'); let h=0; for(const ch of s) h=(h*31+ch.charCodeAt(0))>>>0;
  return `<span class="mono" style="background:${MONO_COLORS[h%MONO_COLORS.length]}" aria-hidden="true">${esc(s.slice(0,s.length>3?4:3))}</span>`; }
const calOpen=new Set();
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.ewmore[data-cal]'); if(b){ const k=+b.dataset.cal; calOpen.has(k)?calOpen.delete(k):calOpen.add(k); renderCal(); } });
const TIME = {bmo:'☀️ לפני הפתיחה', amc:'🌙 אחרי הסגירה'};
let calDay=null;
function renderCal(){
  const c = CAL||{days:[]}, days=c.days||[];
  $('calSub').textContent = `השבוע ${c.week||''}. ${String(c.note||'').replace(', לפי Finnhub','')}`;   /* the data sources are credited in the page footer */
  if(!days.length){ $('week').innerHTML='<div class="empty">אין לוח דוחות לשבוע הזה.</div>'; return; }
  const il=ilNow(), key=(d,m)=>m*100+d, tk=key(il.getDate(),il.getMonth()+1);
  const parse=x=>{ const m=String(x||'').match(/(\d{1,2})\.(\d{1,2})/); return m?key(+m[1],+m[2]):0; };
  if(calDay==null||calDay>=days.length){ calDay=days.findIndex(x=>parse(x.d)>=tk); if(calDay<0) calDay=days.length-1; }
  const day=days[calDay], its=day.items||[], ix=stockIndex();
  const row=i=>`<a class="cwr${capNum((ix[i.t]||{}).cap)>=1e11||i.star?' hl':''}" href="#stock/${encodeURIComponent(i.t)}"><div><b>${i.il?'🇮🇱 ':''}${esc(i.t)}${i.sec?'<span class="csec" title="התאריך והשעה אומתו מול הדוח ל-SEC (8-K)" aria-label="אומת מול SEC">✓</span>':''}</b><small dir="auto">${esc(i.co||'')}</small></div><span class="n${typeof i.eps==='number'?'':' flat'}">${typeof i.eps==='number'?eps(i.eps):'—'}</span><span class="n${typeof i.rev==='number'?'':' flat'}">${typeof i.rev==='number'?money(i.rev):'—'}</span></a>`;
  const grp=(list,lbl)=>list.length?`<div class="csh">${lbl}</div><div class="cwr ch"><span></span><span>צפי EPS</span><span>צפי מכירות</span></div>${list.map(row).join('')}`:'';
  const bmo=its.filter(i=>i.time==='bmo'), amc=its.filter(i=>i.time==='amc'), oth=its.filter(i=>i.time!=='bmo'&&i.time!=='amc');
  $('week').innerHTML = `<div class="cdays">${days.map((x,k)=>{ const [dn,dd]=(x.d||'').split(' '); return `<button data-cd="${k}" class="${k===calDay?'on':''}${parse(x.d)===tk?' today':''}"><b>${esc(dn||'')}</b><span>${parse(x.d)===tk?'היום':esc(dd||'')}</span></button>`; }).join('')}</div>
    <div class="cardx cwk">${grp(bmo,`לפני הפתיחה · ${ilTime(9,30)}`)}${grp(amc,`אחרי הסגירה · ${ilTime(16,0)}`)}${grp(oth,'שעה תפורסם')||''}
    ${!its.length?'<div class="empty">אין דוחות בולטים ביום הזה.</div>':''}${day.econ?`<div class="cev">מאקרו: ${esc(day.econ)}</div>`:''}</div>`;
}
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-cd]'); if(b){ calDay=+b.dataset.cd; renderCal(); } });
function renderMarket(){
  const m=(OVERVIEW||{}).market||{};
  $('marketNote').textContent = m.note || (OVERVIEW&&OVERVIEW.asOf ? 'נכון ל-'+OVERVIEW.asOf : '');
  if($('idxCards')) $('idxCards').innerHTML = (m.idx||[]).map(x=>`<div class="card"><div class="name">${esc(x.k)}</div><div class="val num">${esc(x.v)}</div><div class="chg"><span>יומי <b class="num ${x.d<0?'down':'up'}">${pct(x.d,2)}</b></span>${typeof x.w==='number'?`<span>שבועי <b class="num ${x.w<0?'down':'up'}">${pct(x.w,2)}</b></span>`:''}</div></div>`).join('');
}
function renderVix(){
  const v=(OVERVIEW||{}).vix; if(!v||!$('vixCard')){ return; }
  const lvl = v.v<15?['רגוע','up']:v.v<20?['רגיל','up']:v.v<30?['לחץ','down']:['פחד','down'];
  const pos = Math.min(Math.max(v.v,10),40); const left = (pos-10)/30*100;
  $('vixCard').innerHTML = `<div class="name">VIX · מדד הפחד${gq('VIX')}</div><div class="val num">${v.v.toFixed(2)}</div>
    <div class="chg"><span>יומי <b class="num ${v.c>0?'down':'up'}">${pct(v.c,2)}</b></span><span>שבועי <b class="num ${v.week>0?'down':'up'}">${pct(v.week,1)}</b></span></div>
    <div class="vixg"><i style="right:calc(${left}% - 2px)"></i></div><div class="vixl"><span>רגוע &lt;15</span><span>רגיל</span><span>לחץ 20+</span><span>פחד 30+</span></div>
    <div class="chg" style="margin-top:6px"><span>מצב: <b class="${lvl[1]}">${lvl[0]}</b></span></div>`;
}

/* ---------- alerts ---------- */
let ALERTS = [], firstAlerts=true;
let lastSeen = 0; try { lastSeen = Number(localStorage.getItem('wsSeen')||0); } catch(e) {}
const AL_ICON = {earnings:'📊', move:'⚡', guide:'🔭', reminder:'⏰', macro:'🏛️'};
function fmtTs(ts){ const d=new Date(ts); if(isNaN(d)) return ''; 
  return d.toLocaleString('he-IL',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'}); }
function alHtml(a, isNew){
  return `<div class="al ${isNew?'new':''}"><div class="top"><span>${AL_ICON[a.kind]||'🔔'} ${a.t?mono(a.t):''}</span><span class="tm">${esc(fmtTs(a.ts))}</span></div>
    <div class="ttl">${esc(a.title)}</div>${a.body?`<div class="bd">${esc(a.body)}</div>`:''}</div>`;
}
function renderAlerts(){
  $('alList').innerHTML = ALERTS.map(a=>alHtml(a, Date.parse(a.ts)>lastSeen)).join('') || '<div class="empty">אין התראות כרגע.</div>';
  const unread = ALERTS.filter(a=>Date.parse(a.ts)>lastSeen).length;
  $('bellCnt').textContent = unread; $('bellCnt').classList.toggle('hidden', !unread);
}
function alToast(a){   /* a new alert, bottom corner (the short text messages are toast()) */
  const el=document.createElement('div'); el.className='toast'; el.innerHTML=alHtml(a,false).replace('class="al','class="al" style="background:none;border:0;padding:0" data-x="');
  el.onclick=()=>{ openDrawer(); el.remove(); }; $('toasts').appendChild(el); setTimeout(()=>el.remove(), 9000);
}
function openDrawer(){ $('drawer').classList.add('open'); $('scrim').classList.add('open'); renderAlerts();
  lastSeen = Date.now(); try{ localStorage.setItem('wsSeen', String(lastSeen)); }catch(e){} setTimeout(renderAlerts, 1500); }
function closeDrawer(){ $('drawer').classList.remove('open'); $('scrim').classList.remove('open'); renderAlerts(); }
$('bellBtn').addEventListener('click', openDrawer); $('drawerX').addEventListener('click', closeDrawer); $('scrim').addEventListener('click', closeDrawer);
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeDrawer(); });

/* ---------- Tom Lee ---------- */
let TL = FALLBACK.tomlee;
function renderTL(){ if(!document.getElementById('tomlee')) return;
  const o=TL||{items:[]};
  const prog = o.target&&o.spx ? Math.min(o.spx/o.target*100,100) : 0;
  const gap = o.target&&o.spx ? (o.target/o.spx-1)*100 : null;
  $('tlTarget').innerHTML = `<div class="tag">היעד שלו ל-S&amp;P 500 לסוף 2026</div><div class="big num">${(o.target||0).toLocaleString('en-US')}</div>
    <div class="tbar"><span style="width:${prog.toFixed(1)}%"></span></div>
    <div class="chg"><span>המדד כעת: <b class="num">${(o.spx||0).toLocaleString('en-US',{maximumFractionDigits:2})}</b></span>${gap!==null?`<span>${gap>0?'נותרו':'מעל היעד ב-'} <b class="num ${gap>0?'':'up'}">${pct(Math.abs(gap),1).replace('+','')}</b>${gap>0?' עד היעד':''}</span>`:''}</div>
    <div class="legend">נכון ל-${esc(o.asOf||'')}</div>`;
  $('tlList').innerHTML = (o.items||[]).map(i=>`<div class="q"><div class="d">${esc(i.d)}</div><p>${esc(i.text)}</p>${/^https:\/\//.test(i.url||'')?`<a href="${esc(i.url)}" target="_blank" rel="noopener">מקור: ${esc(i.src)} ↗</a>`:''}</div>`).join('') || '<div class="empty">אין עדיין אמירות.</div>';
}

/* ---------- init + live database ---------- */
// ===== Breadth =====
let BREADTH = FALLBACK.breadth;
let brL=null, brOpen=new Set(), brMore=new Set(), brLoading=false, brTouched=false, brAll=false;
async function loadBrL(force){ if(brLoading) return; brLoading=true;
  try{ const d=await (await fetch('breadth.json?v='+Math.floor(Date.now()/60000))).json(); brL={}; (d.rows||[]).forEach(r=>brL[r.d]=r.L);
    if(INTRA_L) Object.assign(brL,INTRA_L);
    renderBreadth(); }catch(e){ brL=brL||{}; } brLoading=false; }
document.addEventListener('click',e=>{ const g=e.target.closest('[data-evgo]'); if(g){ e.preventDefault(); const c=$('ev-'+g.dataset.evgo); if(c){ c.scrollIntoView({behavior:'smooth',block:'start'}); c.classList.add('evhl'); setTimeout(()=>c.classList.remove('evhl'),1400); } } });
document.addEventListener('click',e=>{ const m=e.target.closest('#brTable .bmo'); if(m){ brMore.add(m.dataset.k); renderBreadth(); return; }
  if(e.target.closest('#brTable [data-brall]')){ brAll=!brAll; renderBreadth(); return; }
  const r=e.target.closest('#brTable tr.has'); if(r){ brTouched=true; const d=r.dataset.d; brOpen.has(d)?brOpen.delete(d):brOpen.add(d); renderBreadth(); } });
const BRCOLS = [
 {k:'up',h:'עלו<br>היום',ty:'up'},{k:'dn',h:'ירדו<br>היום',ty:'dn'},
 {k:'ma50',h:'מעל ממוצע<br>50 יום (S5FI)',ty:'pct'},{k:'ma200',h:'מעל ממוצע<br>200 יום (S5TH)',ty:'pct'},
 {k:'hi',h:'שיא<br>52 שבועות',ty:'up'},{k:'lo',h:'שפל<br>52 שבועות',ty:'dn'},
 {k:'up10',h:'עלו 10%+<br>בחודש',ty:'up'},{k:'dn10',h:'ירדו 10%+<br>בחודש',ty:'dn'},
];
/* market monitor: counts of big moves per session (scripts/mmon.py, MMON.json on the ohlc branch), merged into the breadth table. Counts only, no names */
let MMON=null, mmP=null;
const mmLoad=()=>{ if(!mmP) mmP=fetch(OC_URL('MMON'),{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{ MMON=j&&j.rows?j:{rows:[]}; renderBreadth(); }).catch(()=>{ MMON={rows:[]}; }); };
function renderBreadth(){ if(!MMON) mmLoad();
  const b=FALLBACK.breadth||{rows:[]}, rows=b.rows||[], last=rows[0]||{};
  const prev=k=>{ for(let i=1;i<rows.length;i++) if(rows[i][k]!=null) return rows[i]; return null; };
  const N=(v,cls,suf='')=>v==null?'<span class="bv flat">—</span>':`<span class="bv ${cls}">${v}${suf}</span>`;
  const c50=v=>v==null?'flat':v>=50?'up':'down';
  const gauge=(k,lbl,code,gl)=>{ const v=last[k], p=prev(k);
    return `<div class="brc"><div class="lb">${lbl}${gq(gl)}</div>${N(v==null?null:v.toFixed(1),c50(v),'%')}
      <div class="trk"><div class="fil" style="width:${v||0}%"></div><div class="mid"></div></div>
      <div class="sc"><span>${code}</span>${p?`<span>ב-<bdi>${esc(p.d)}</bdi>: <span class="num">${p[k].toFixed(1)}%</span></span>`:''}</div></div>`; };
  const up=last.up, dn=last.dn, tot=(up||0)+(dn||0), pu=tot?Math.round(up/tot*100):null;
  $('brKpi').innerHTML =
    `<div class="brc wide"><div class="lb">${last.d?esc(last.d)+': ':''}כמה מניות עלו וכמה ירדו${gq('ADV')}</div>
      <div class="br2">${N(up,'up')}<span class="sm">עלו</span><span style="margin-inline-start:auto"></span>${N(dn,'down')}<span class="sm">ירדו</span></div>
      ${pu!=null?`<div class="trk"><div class="fil" style="width:${pu}%"></div><div class="mid"></div></div><div class="sc"><span>${pu}% עלו</span><span>${100-pu}% ירדו</span></div>`:''}</div>`+
    gauge('ma50','מעל ממוצע 50 יום','S5FI','MA')+gauge('ma200','מעל ממוצע 200 יום','S5TH','MA')+
    `<div class="brc"><div class="lb">שיא / שפל שנתי${gq('HILO')}</div><div class="br2">${N(last.hi,'up')}<span class="sm">/</span>${N(last.lo,'down')}</div><div class="sm">נגעו היום בשיא / בשפל של 52 שבועות</div></div>`+
    `<div class="brc"><div class="lb">זזו 10%+ בחודש${gq('MOVE10')}</div><div class="br2">${N(last.up10,'up')}<span class="sm">/</span>${N(last.dn10,'down')}</div><div class="sm">עלו / ירדו לפחות 10% בחודש</div></div>`;
  const pc2=v=>v==null?'<span class="n flat">—</span>':`<span class="n"><span class="brp ${v>=60?'g3':v>=50?'g2':v>=40?'y1':'r1'}">${v.toFixed(1)}%</span></span>`;
  const ud=(a,b)=>a==null&&b==null?'<span class="n l flat">—</span>':`<span class="n l"><span class="up">${a??'—'}</span> / <span class="down">${b??'—'}</span></span>`;
  const spc=r=>r.sp==null?'<span class="n spc flat">—</span>':`<span class="n spc">${r.sp.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}${r.spd!=null?`<small class="${r.spd>=0?'up':'down'}">${r.spd>0?'+':''}${r.spd.toFixed(2)}%</small>`:''}</span>`;
  const BL=brL||{}, has=r=>!!BL[r.d];
  const LK=[['hi','שיא 52 שבועות','up'],['lo','שפל 52 שבועות','down'],['u','עלו 10%+ בחודש','up'],['n','ירדו 10%+ בחודש','down']];
  const inL=(i,k,t)=>{ const r=rows[i], L=r&&BL[r.d]; return !!(L&&L[k]&&L[k].some(x=>x[0]===t)); };
  const lim=innerWidth<=640?6:10;
  const grp=(i,k,h,cls)=>{ const l=(BL[rows[i].d][k])||[], key=rows[i].d+k, all=brMore.has(key), sh=all?l:l.slice(0,lim);
    const chip=([t,p])=>{ let st=1; while(inL(i+st,k,t)) st++; const nw=rows[i+1]&&BL[rows[i+1].d]&&!inL(i+1,k,t);
      return `<a class="bch" href="#stock/${esc(t)}">${nw?'<i class="bnw" title="חדש ברשימה"></i>':''}<b>${esc(t)}</b><span class="num ${p>=0?'up':'down'}">${p>0?'+':''}${p.toFixed(1)}%</span>${st>1?`<span class="bst">${st} ימים</span>`:''}</a>`; };
    return `<div class="bgp"><div class="bgh"><span class="${cls}">●</span>${h} <span class="num ${cls}">${l.length}</span></div>${l.length?sh.map(chip).join('')+(l.length>sh.length?`<button class="bmo" data-k="${esc(key)}">+ עוד ${l.length-sh.length}</button>`:''):'<span class="sm flat">אין</span>'}</div>`; };
  /* one table: the S&P 500 breadth of each session (data.json breadth) and the market monitor of the site's stocks (MMON), joined by date */
  const MR=(MMON&&MMON.rows)||[], mk=d=>{ const m=String(d||'').match(/^\d{4}-(\d\d)-(\d\d)$/); return m?(+m[2])+'.'+m[1]:String(d||''); }, MB={}; MR.forEach(m=>{ MB[mk(m.d)]=m; });
  /* today, during and after the session: the monitor counted live from the live quotes (live.json q) and each stock's windows (MMON ref).
     The 4% count has no volume rule until the close (the day's volume is not complete); the ratios add today's live count to the previous days */
  try{ const Q=LIVE&&LIVE.q, RF=MMON&&MMON.ref; if(Q&&RF&&LIVE.date&&LIVE.date>MMON.refD&&LIVE.state!=='PRE'){ const k=mk(LIVE.date);
      if(!MB[k]){ const m={lv:1,n:0,u4:0,d4:0,uq:0,dq:0,um:0,dm:0,um50:0,dm50:0};
        for(const t in RF){ const q=Q[t]; if(!q||q[0]==null) continue; const p=q[0], c=q[1], f=RF[t]; m.n++;
          if(c>=4) m.u4++; if(c<=-4) m.d4++;
          const lq=Math.min(f[0],p), hq=Math.max(f[1],p), lm=Math.min(f[2],p), hm=Math.max(f[3],p);
          if(p/lq>=1.25) m.uq++; if(p/hq<=.75) m.dq++; if(p/lm>=1.25) m.um++; if(p/hm<=.75) m.dm++; if(p/lm>=1.5) m.um50++; if(p/hm<=.5) m.dm50++; }
        if(m.n>500){ const sm=(n,f)=>MR.slice(0,n).reduce((a,r)=>a+(r[f]||0),0), u5=m.u4+sm(4,'u4'), d5=m.d4+sm(4,'d4'), u10=m.u4+sm(9,'u4'), d10=m.d4+sm(9,'d4');
          m.r5=d5?+(u5/d5).toFixed(2):null; m.r10=d10?+(u10/d10).toFixed(2):null; MB[k]=m; } } } }catch(e){}
  const BB={}; rows.forEach((r,i)=>{ BB[r.d]=i; });
  const keys=[...rows.map(r=>r.d)]; MR.forEach(m=>{ const k=mk(m.d); if(!(k in BB)) keys.push(k); });
  const ud2=(a,b)=>a==null&&b==null?'<td class="flat">—</td>':`<td class="ud"><span class="up${a>b?' b':''}">${a??'—'}</span> / <span class="down${b>a?' b':''}">${b??'—'}</span></td>`;
  const rt=v=>v==null?'<td class="flat">—</td>':`<td class="num ${v>=1?'up':'down'}">${(+v).toFixed(2)}</td>`;
  const td=h=>`<td>${h}</td>`, ncol=13, shown=keys.slice(0,brAll?keys.length:5);
  const nSP=new Set([].concat(...Object.values((FALLBACK.sectors||{}).mem||{}))).size, nAll=MR[0]?MR[0].n:null;
  $('brTable').innerHTML = `<p class="brU"><span><b>מניות S&amp;P 500:</b> ${nSP?nSP.toLocaleString('en-US')+' מניות (500 חברות; לחלקן יותר מסוג מניה אחד), ':''}לפי הרכב המדד היום.</span><span><b>כל מניות האתר:</b> ${nAll?nAll.toLocaleString('en-US')+' מניות, ':''}בשווי שוק מעל מיליארד דולר ובמחזור מסחר ממוצע מעל 500 אלף מניות ביום.</span></p><div class="brtw"><table class="brt"><thead><tr class="g"><th rowspan="2" class="dt">תאריך</th><th colspan="6" class="gs">מניות S&amp;P 500</th><th colspan="6" class="gm">כל מניות האתר</th></tr>`+
    `<tr><th>S&amp;P 500</th><th>עלו / ירדו</th><th>מעל ממוצע 50</th><th>מעל ממוצע 200</th><th>שיא / שפל</th><th>10%+ בחודש</th><th class="y">4%+ היום</th><th class="y">יחס 5 ימים</th><th class="y">יחס 10 ימים</th><th>25%+ ברבעון</th><th>25%+ בחודש</th><th>50%+ בחודש</th></tr></thead><tbody>`+
    shown.map((k,n)=>{ const i=BB[k], m=MB[k], r=i==null?(m&&m.s?{d:k,...m.s}:null):rows[i], H=i!=null&&has(r), o=H&&brOpen.has(r.d);   /* older days: the S&P 500 part from the candles (MMON s), without the lists of names */
      const S=r?(spc(r).replace(/^<span class="n spc( flat)?">/,'').replace(/<\/span>$/,'')):'—';
      return `<tr class="${H?'has':''}${o?' open':''}${n?'':' today'}" data-d="${esc(k)}"><td class="dt">${esc(k)}${H?' <span class="car">▾</span>':''}</td><td class="spx">${S}</td>`+
        (r?ud2(r.up,r.dn)+td(r.ma50==null&&!n?'<span class="flat">בסגירה</span>':pc2(r.ma50))+td(r.ma200==null&&!n?'<span class="flat">בסגירה</span>':pc2(r.ma200))+ud2(r.hi,r.lo)+ud2(r.up10,r.dn10):'<td class="flat">—</td>'.repeat(5))+
        (m?(m.lv?ud2(m.u4,m.d4).replace('<td class="ud"','<td class="ud lv" title="חי: בלי תנאי הווליום עד הסגירה"'):ud2(m.u4,m.d4))+rt(m.r5)+rt(m.r10)+ud2(m.uq,m.dq)+ud2(m.um,m.dm)+ud2(m.um50,m.dm50):'<td class="flat">—</td>'.repeat(6))+`</tr>`+
        (o?`<tr class="brxr"><td colspan="${ncol}"><div class="brx"><div class="bg4">${LK.map(([kk,h,c])=>grp(i,kk,h,c)).join('')}</div></div></td></tr>`:''); }).join('')+`</tbody></table></div>`+
    (keys.length>5?`<button type="button" class="brall" data-brall>${brAll?'הצג פחות ↑':`עוד ${keys.length-5} ימים ↓`}</button>`:'')+
    (Object.keys(BL).length?`<div class="blg"><span><i class="bnw"></i> חדש ברשימה באותו יום</span><span><span class="bst">5 ימים</span> = ימי מסחר ברציפות ברשימה</span><span>לחיצה על שורה עם ▾ פותחת את המניות</span></div>`:'')+
    `<p class="legend keep">מניות S&amp;P 500: כמה מ-500 המניות עלו וירדו, האחוז מעל הממוצעים, שיא ושפל של 52 שבועות, ומי זז 10%+ בחודש. כל מניות האתר${MR[0]?` (${MR[0].n.toLocaleString('en-US')} מניות: שווי מעל מיליארד דולר, מחזור ממוצע מעל 500 אלף)`:''}: 4%+ היום = שינוי של 4% ומעלה מהסגירה הקודמת בווליום גבוה מזה של היום הקודם (בשורה של היום, בזמן המסחר, הספירה חיה ובלי תנאי הווליום, מסומנת *; אחרי הסגירה היא מתחלפת בחישוב המלא). יחס 5 / 10 ימים = סך העולות 4%+ חלקי סך היורדות 4%+ באותם ימים (מעל 1 = יותר עליות). 25%+ ברבעון = הסגירה 25% ומעלה מעל הנמוכה (או מתחת לגבוהה) ב-65 ימי המסחר האחרונים; בחודש = ב-20 ימי מסחר. הנתון הגדול בכל זוג מודגש.</p>`;
  { const w=$('brTable').clientWidth; $('brTable').querySelectorAll('.brxr .brx').forEach(x=>{ x.style.width=w+'px'; }); }   /* the open lists stay the width of the screen, not of the wide table */
  if(!brL) loadBrL();
  $('brSub').textContent = `רוחב השוק בתוך ה-S&P 500, נכון ל${b.asOf}. כמה מתוך 500 המניות באמת משתתפות בתנועה: המדד יכול לעלות בזכות כמה ענקיות בזמן שרוב המניות יורדות.`;
  $('brLegend').textContent = 'האחוז מעל הממוצעים מחושב פעם ביום, אחרי הסגירה. ירוק = יותר מ-50% מהמניות מעל הממוצע (רוב השוק משתתף בעלייה), אדום = פחות מ-50%. הקו באמצע הפס הוא 50%. חישוב עצמי מנתוני Yahoo Finance: בזמן המסחר כל 10 דקות (שיא ושפל לפי הגבוה והנמוך של היום עד עכשיו), ובערב חישוב מלא אחרי הסגירה. "—" = אין נתון לאותו יום.';
  renderFresh();
}
// ===== IPOs =====
let IPOS = FALLBACK.ipos;
function renderIpos(){
  const d = IPOS; if(!d || !d.items) return;
  const groups = [['upcoming','נכנסות למסחר בקרוב'],['recent','הונפקו לאחרונה'],['event','סיום תקופת חסימה ואירועים'],['pipeline','הגישו בקשה']];
  const it = x => `<div class="ipr"><div class="ipt"><b>${esc(x.co)}</b>${x.tk||x.t?`<span class="num flat">${esc(x.tk||x.t)}</span>`:''}<span class="ipd ${x.g==='pipeline'?'flat':'amb'}">${esc(x.date||'')}</span></div>`+
    (x.kv&&x.kv.length?`<div class="ipkv">${x.kv.slice(0,3).map(([k,v])=>`<span>${esc(k)} <b><bdi>${esc(v)}</bdi></b></span>`).join('')}</div>`:'')+
    (x.desc?`<p>${esc(x.desc)}</p>`:'')+`</div>`;
  $('ipoBody').innerHTML = `<div class="cardx">`+groups.map(([g,h])=>{ const l=d.items.filter(x=>x.g===g); return l.length?`<div class="csh">${h}</div>${l.map(it).join('')}`:''; }).join('')+`</div>`;
  $('ipoSub').textContent = `מעודכן ל-${d.asOf}. ההנפקות המעניינות בוול סטריט: מה נכנס למסחר בקרוב, מי כבר הגישה בקשה, ואירועים שיכולים להזיז מניות שהונפקו לאחרונה.`;
}
// ===== Theme tracker =====
let thOpen=new Set();
let THEMES = FALLBACK.themes, thKey='m', thAll=false, thQ='';
function thStocks(st,key){ key=key||thKey;
  if(!st.length||typeof st[0][3]!=='object') return st;
  const ix=stockIndex(), val=s=>{ if(key==='d'&&LIVE_IND){ const q=liveQ(s[0]); return q?q[1]:null; } const x=ix[s[0]]; return (x&&x.r?x.r:s[3])[key]; };   /* "today": live change, like the industry row */
  return st.filter(s=>val(s)!=null).sort((a,b)=>val(b)-val(a)).slice(0,8).map(s=>[s[0],s[1],s[2],val(s)]);
}
function renderThemes(){
  const T=THEMES; if(!T||!T.rows) return;
  PL.d = '1D';
  $('thTabs').innerHTML = [...PER,['rs','RS']].map(([k,l])=>`<button data-tk="${k}" class="${k===thKey?'on':''}">${PL[k]}</button>`).join('');
  const c=mCols(thKey), q=thQ.trim().toLowerCase(), cnt=thCnt;
  /* groups with fewer than 3 stocks are left out of the ranking (one stock would decide the result); search still finds them */
  let rows=thRows().filter(r=>q||cnt(r)>=3).sort(byKey(thKey));
  const rank=new Map(rows.map((r,i)=>[r.en,i+1]));
  const TS=trendSet(T.rows.filter(r=>cnt(r)>=3),0.25);
  if(q) rows=rows.filter(r=>r.n.toLowerCase().includes(q)||r.en.toLowerCase().includes(q));
  const shown=(thAll||q)?rows:rows.slice(0,15);
  $('thTable').innerHTML = mktStrip()+mHead('תעשייה',c,thKey)+(shown.length?shown.map(r=>indRow(r,rank.get(r.en),c,thKey,false,TS)).join(''):`<div class="empty">לא נמצאה תעשייה בשם הזה</div>`);
  $('thMore').style.display = q ? 'none' : '';
  $('thMore').textContent = thAll ? 'הצג רק את 15 המובילות' : `הצג את כל ${T.rows.length} התעשיות`;
  $('thSub').textContent = `15 קבוצות התעשייה המובילות בתקופה שנבחרה, מתוך ${T.rows.filter(r=>(r.cnt??3)>=3).length} קבוצות עם 3 מניות ומעלה בשוק האמריקאי, נכון ל${T.asOf}. קבוצות קטנות יותר לא מדורגות, אבל אפשר למצוא אותן בחיפוש.${LIVE_IND?` עמודת "היום" חיה ומתעדכנת כל 3 דקות (עודכנה ב-${liveTm()}).`:` עמודת "יום אחרון" היא השינוי ביום המסחר האחרון (${closeLbl()}); בזמן המסחר היא הופכת ל"היום" ומתעדכנת כל 3 דקות.`} זו הדרך לראות לאן הכסף זורם, ברזולוציה גבוהה יותר מהסקטורים. ↑↑ = מגמה עקבית: ברבע העליון גם בחודש וגם ב-3 חודשים.`;
  $('thLegend').innerHTML = `▲/▼ ליד מספר המניות = כמה מקומות התעשייה עלתה או ירדה בדירוג החודשי מול לפני 5 ימי מסחר. הגרף הקטן = מהלך התעשייה מתחילת השנה. RS (חוזק יחסי) = דירוג מ-1 עד 99 של ביצועי התעשייה ב-12 החודשים האחרונים מול מניות מדד S&P 500, כש-3 החודשים האחרונים נספרים כפול. 90 = חזקה מ-90% ממניות המדד. ◀ = אפשר ללחוץ על תעשייה כדי לראות את המניות המובילות בה. ירוק = עלייה, אדום = ירידה. הדירוג (#) הוא לפי התקופה שנבחרה. התשואה של כל תעשייה היא ממוצע פשוט של כל המניות בה (כל מניה באותו משקל), ולכן בקבוצה קטנה מניה אחת יכולה להזיז אותה.${T.check&&T.check.hist?` מחירי הסגירה של ${T.check.hist.toLocaleString('en-US')} מניות מגיעים ממאגר מבוקר (Massive) עד ${esc(T.check.histTo||'')}; ימים מאוחרים יותר מ-Yahoo, עד שהם מאומתים בבוקר.`:''} כשיש בקבוצה מעט מניות, הנתון פחות מייצג. המידע הוא נתונים בלבד ואינו המלצה.${T.src?` מקור: ${esc(T.src)}.`:''}`;
  try{ renderSnap(); }catch(e){} try{ renderEv(); }catch(e){}
}
document.addEventListener('click',e=>{ const sk=e.target.dataset&&e.target.dataset.sk; if(!sk) return;   /* click on a period header = sort by it */
  if(e.target.closest('#secTable')){ secKey=sk; renderSec(); } else if(e.target.closest('#thTable')){ thKey=sk; renderThemes(); } });
WIDE.addEventListener&&WIDE.addEventListener('change',()=>{ try{ renderSec(); renderThemes(); }catch(e){} });
document.addEventListener('click',e=>{
  const k=e.target.dataset&&e.target.dataset.tk;
  if(k && e.target.closest('#themes')){ thKey=k; renderThemes(); return; }
  const rw=e.target.closest && e.target.closest('#thTable .rw2.has'); if(rw){ const k2=rw.dataset.th; thOpen.has(k2)?thOpen.delete(k2):thOpen.add(k2); renderThemes(); return; }
  if(e.target.id==='thMore'){ thAll=!thAll; renderThemes(); if(!thAll) $('themes').scrollIntoView(); }
});
document.addEventListener('input',e=>{ if(e.target.id==='thQ'){ thQ=e.target.value; renderThemes(); } });
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('#secChips button'); if(b){ $('fSector').value=b.dataset.sec; renderEarn(); } });
renderNews(); try{ renderIdx(); }catch(e){} renderTop(); fillSectors(); renderThemes(); renderBreadth(); renderIpos(); renderEarn(); renderSec(); renderG('all'); renderOverview(); renderCal(); renderAlerts(); renderGloss(); renderHub(); renderFresh(); renderMktStatus(); renderHomeMovers(); renderAgenda(); renderRecap(); renderWatch(); renderScr();

/* ---------- accounts: sign-in with Clerk (Google + email); the watchlist follows the account ----------
   Off until CLK_PK is filled in (the publishable key is public by design). Clerk's scripts load only on a click,
   or on later visits once this browser has signed in. Watchlist: user.unsafeMetadata.watch (the user's own field);
   a paid plan, later, goes in publicMetadata, which only the server can write. */
var CLK_PK='pk_live_Y2xlcmsud2FsbHN0cmVldGVyLmNvLmlsJA', CLK_LIVE=true;   /* CLK_LIVE=false: the button shows only in a browser that opened the site with ?login=1 (testing while DNS settles) */
var CLK=null, CLKP=null;
const clkFapi=()=>{ try{ return atob(CLK_PK.split('_')[2]).replace(/\$$/,''); }catch(e){ return ''; } };
function clkScript(src,attrs){ return new Promise((ok,no)=>{ const e=document.createElement('script'); e.src=src; e.crossOrigin='anonymous'; e.async=true; Object.entries(attrs||{}).forEach(([k,v])=>e.setAttribute(k,v)); e.onload=ok; e.onerror=no; document.head.appendChild(e); }); }
function clkLoad(){ if(CLKP) return CLKP; const f=clkFapi();
  CLKP=Promise.all([clkScript(`https://${f}/npm/@clerk/ui@1/dist/ui.browser.js`), clkScript(`https://${f}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`,{'data-clerk-publishable-key':CLK_PK}),
      import('https://cdn.jsdelivr.net/npm/@clerk/localizations@4/dist/he-IL.mjs').then(m=>m.heIL).catch(()=>undefined)])
    .then(async ([,,heIL])=>{ await window.Clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor}, afterSignOutUrl:'/join', localization:heIL,
        appearance:{variables:{colorPrimary:'#2f81f7',colorPrimaryForeground:'#ffffff',colorBackground:'#161b22',colorForeground:'#e6edf3',colorText:'#e6edf3',colorMutedForeground:'#9aa4af',colorTextSecondary:'#9aa4af',colorNeutral:'#e6edf3',colorInput:'#0d1117',colorInputBackground:'#0d1117',colorInputForeground:'#e6edf3',colorInputText:'#e6edf3',colorBorder:'#30363d',colorShimmer:'rgba(255,255,255,.06)',borderRadius:'10px',fontFamily:'Heebo, system-ui, sans-serif'},elements:{cardBox:{border:'1px solid #30363d',boxShadow:'0 24px 80px rgba(0,0,0,.7)'},socialButtonsBlockButton:{border:'1px solid #30363d',backgroundColor:'#0d1117',color:'#e6edf3',boxShadow:'none','&:hover':{backgroundColor:'#1c2330'}},formFieldInput:{border:'1px solid #30363d',backgroundColor:'#0d1117',color:'#e6edf3',boxShadow:'none'},dividerLine:{backgroundColor:'#30363d'},lastAuthenticationStrategyBadge:{backgroundColor:'#161b22',color:'#9aa4af',border:'1px solid #30363d'},footerActionLink:{color:'#58a6ff'}}}});
      CLK=window.Clerk; let was=null; CLK.addListener(({user})=>{ const id=user&&user.id||null; if(id!==was){ was=id; authRender(); if(id) clkSyncIn(); try{ applyGate(); }catch(e){} try{ renderWatch(); }catch(e){} } }); authRender(); try{ applyGate(); }catch(e){} return CLK; })
    .catch(e=>{ CLKP=null; console.log('clerk',e); }); return CLKP; }
function authRender(){ const b=$('authBox'); if(!b) return; b.classList.remove('hidden');
  if(CLK&&CLK.user){ if(!b.querySelector('.cl-userButtonBox, .cl-rootBox')){ b.innerHTML='<div id="authUB"></div>'; CLK.mountUserButton($('authUB')); } try{ localStorage.setItem('clkOn','1'); }catch(e){} return; }
  b.innerHTML=`<button class="authbtn" id="authIn" aria-label="התחברות"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/></svg><span>התחברות</span></button>`;
  if(CLK&&!CLK.user){ try{ localStorage.removeItem('clkOn'); }catch(e){} window.LPOK=0; try{ lpOut(true); }catch(e){} } }   /* no session (signed out / expired): back to the landing page */
/* one writer at a time for the account field: every save reads the field as it is at that moment (the lists, the chart and the alert settings share it) */
let ACCQ=Promise.resolve();
function accMeta(fn){ ACCQ=ACCQ.then(()=>{ const u=CLK&&CLK.user; if(!u) return; return u.update({unsafeMetadata:{...u.unsafeMetadata,...fn(u)}}); }).catch(e=>{ console.log('account save',e); }); return ACCQ; }
async function clkSyncIn(){ const u=CLK&&CLK.user; if(!u) return; try{ const M=u.unsafeMetadata||{}, R=M.lists;
    if(R&&Array.isArray(R.l)&&R.l.length){ const rts=+R.ts||0;
      if(rts>WLTS){ const first=!WLTS?WL[0].L.slice():[]; WL=wlClean(R.l);   /* a browser that never edited its list under the lists model: its stocks join the account's first list */
        if(first.length){ const m=[...new Set([...WL[0].L,...first])].slice(0,60); if(m.length!==WL[0].L.length){ WL[0].L=m; WLTS=Date.now(); wlStore(); accPush(); } else WLTS=rts; } else WLTS=rts;
        if(!WL.some(x=>x.id===WLA)) WLA=WL[0].id; WATCH=wlCur().L.slice(); wlStore(); try{ wlRefresh(); }catch(e){} }
      else if(WLTS>rts) accPush(); }
    else { const remote=Array.isArray(M.watch)?M.watch.filter(x=>typeof x==='string'):[], c=WL[0], m=[...new Set([...c.L,...remote])].slice(0,60), ch=m.length!==c.L.length;   /* an account from before the lists: its single list joins this browser's first list */
      c.L=m; if(!WLTS) WLTS=Date.now(); WATCH=wlCur().L.slice(); wlStore(); if(wlAll().length) accPush(); if(ch){ try{ wlRefresh(); }catch(e){} } } }catch(e){ console.log('sync',e); }
  try{ ocSyncIn(); }catch(e){} }
let clkPushT=null; function accPush(){ if(!(CLK&&CLK.user)) return; clearTimeout(clkPushT); clkPushT=setTimeout(()=>accMeta(()=>({watch:wlAll().slice(0,60),lists:{ts:WLTS,l:WL}})),800); }
document.addEventListener('click',async e=>{ if(e.target.closest('#authIn')){ const c=await clkLoad(); if(!c){ alert('ההתחברות עוד לא זמינה. נסה שוב מאוחר יותר.'); return; } if(!c.user) c.openSignIn({forceRedirectUrl:location.href}); } });

/* ---------- members-only tools: a sign-in wall in the page (the data files stay public; this is a nudge, not protection) ---------- */
const GATED={leaders:'מובילים',etfs:'תעודות סל',evidence:'מחקר מבוסס ראיות',screener:'סורק מניות',compare:'השוואת גרפים',sectors:'סקטורים',themes:'תעשיות',groupPage:'סקטורים ותעשיות',breadth:'רוחב שוק',macro:'מאקרו',earnings:'דוחות',upcoming:'לוח השבוע'};
function accOn(){ if(CLK) return !!CLK.user; try{ return localStorage.getItem('clkOn')==='1'; }catch(e){ return false; } }
const gateOn=()=>!!(CLK_PK&&CLK_LIVE);
function gateBox(sec,g){ if(!sec.querySelector(':scope>.gate')){ const d=document.createElement('div'); d.className='gate'; d.innerHTML=`<div class="gatei"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/></svg></div><h2>${g}: למשתמשים רשומים</h2><p>ההרשמה חינם ולוקחת כמה שניות, עם חשבון Google או מייל. אחרי ההתחברות נפתחים כל הכלים, ורשימת המעקב נשמרת בכל מכשיר.</p><button class="gatebtn" data-gin>התחברות / הרשמה חינם</button>`; sec.prepend(d); } sec.classList.add('gated'); }
function applyGate(){ if(!gateOn()) return; const on=accOn();
  if(on){ const tabs=document.querySelectorAll('.sptab.gated'); tabs.forEach(t=>{ t.classList.remove('gated'); const g=t.querySelector(':scope>.gate'); if(g) g.remove(); }); if(tabs.length&&CURPG==='stock'&&SPT&&SPT!=='ov') spTab(SPT); }
  document.querySelectorAll('main>section').forEach(sec=>{ const g=GATED[sec.id]; const was=sec.querySelector(':scope>.gate');
    if(!g||on||!sec.classList.contains('on')){ if(was){ was.remove(); sec.classList.remove('gated'); } return; }
    gateBox(sec,g); }); }
document.addEventListener('click',async e=>{ if(e.target.closest('[data-gin]')){ const c=await clkLoad(); if(!c){ alert('ההתחברות עוד לא זמינה. נסה שוב מאוחר יותר.'); return; } if(!c.user) c.openSignIn({forceRedirectUrl:location.href}); } });
try{ if(/[?&]login=1/.test(location.search)) localStorage.setItem('clkBeta','1'); }catch(e){}
const clkShow=()=>{ if(CLK_LIVE) return true; try{ return localStorage.getItem('clkBeta')==='1'; }catch(e){ return false; } };
if(CLK_PK&&clkShow()){ authRender(); let on=false; try{ on=localStorage.getItem('clkOn')==='1'; }catch(e){} if(on||window.CLKGO||/__clerk|clerk_|sso-callback/.test(location.search+location.hash)||/(?:^|; )__client_uat=[1-9]/.test(document.cookie)) clkLoad(); }
route(); loadLive();
/* the stock universe (stocks.json) is needed for search and the tables: pages that need it load it right away (route); otherwise it loads once the first screen is drawn */
(window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>loadStocks(),{timeout:3000});
/* "add to the home screen" hint, phones only: from the second visit, shown once (closing it = never again), not when the site already runs as an app.
   Android / Chrome: the browser's own install prompt (beforeinstallprompt). iPhone: there is no such prompt, so the hint says where the button is */
(function(){ let ev=null; const st=()=>{ try{ return localStorage.getItem('a2hs')||''; }catch(e){ return 'x'; } }, set=v=>{ try{ localStorage.setItem('a2hs',v); }catch(e){} };
  const app=()=>!!((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true), touch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches), ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
  let n=0; try{ n=+localStorage.getItem('a2n')||0; if(!sessionStorage.getItem('a2v')){ sessionStorage.setItem('a2v','1'); n++; localStorage.setItem('a2n',String(n)); } }catch(e){}
  function show(){ if(document.querySelector('.a2hs')||st()==='x'||app()||!touch||n<2||(!ev&&!ios)||document.documentElement.classList.contains('ocfull')) return;
    const el=document.createElement('div'); el.className='a2hs'; el.setAttribute('role','region'); el.setAttribute('aria-label','הוספה למסך הבית');
    el.innerHTML=`<img src="icon-192.png" alt="" width="38" height="38"><div class="tx"><b>וולסטריטר במסך הבית</b><span>${ev?'נפתח בלחיצה אחת, כמו אפליקציה.':'ב-Safari: כפתור השיתוף <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4l4 4M5 11v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/></svg> ואז "הוסף למסך הבית".'}</span></div>${ev?'<button class="go" type="button">התקנה</button>':''}<button class="x" type="button" aria-label="סגירה">×</button>`;
    el.addEventListener('click',e=>{ if(e.target.closest('.x')){ set('x'); el.remove(); } else if(e.target.closest('.go')&&ev){ const p=ev; ev=null; p.prompt(); Promise.resolve(p.userChoice).then(()=>{ set('x'); el.remove(); }).catch(()=>{ el.remove(); }); } });
    document.body.appendChild(el); }
  window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); ev=e; setTimeout(show,2500); });
  window.addEventListener('appinstalled',()=>{ set('x'); const el=document.querySelector('.a2hs'); if(el) el.remove(); });
  if(ios) setTimeout(show,6000);
})();
if ('serviceWorker' in navigator && location.protocol==='https:') window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
(async () => {
  let db = null;
  try {
    for (let i=0; i<40 && !(window.claude && window.claude.use); i++) await new Promise(r=>setTimeout(r,250));
    if (window.claude && window.claude.use) db = await window.claude.use("db");
  } catch(e) {}
  if (!db) { $('src').textContent = ''; return; }
  $('bellBtn').classList.remove('hidden');
  const timer = setTimeout(()=>{ $('src').textContent = 'המאגר עוד לא נטען, מוצג עותק מקומי'; }, 10000);
  db.collection("reports").onSnapshot(snap => {
    if (!snap.metadata.fromCache) clearTimeout(timer);
    if (snap.empty) { $('src').textContent = 'המאגר ריק, מוצג עותק מקומי'; return; }
    const fromDb = new Map(snap.docs.map(d => [d.id, {id:d.id, ...d.data()}]));
    FALLBACK.reports.forEach(r => { if (!fromDb.has(r.id)) fromDb.set(r.id, r); });
    REPORTS = [...fromDb.values()].sort((a,b) => String(b.date).localeCompare(String(a.date)));
    fillSectors(); renderEarn(); renderTop();
    $('src').textContent = `✓ מחובר למאגר${snap.metadata.fromCache?' (עותק שמור)':''}`;
  }, () => { clearTimeout(timer); $('src').textContent = 'אין חיבור למאגר, מוצג עותק מקומי'; });
  db.doc("market/overview").onSnapshot(s => {
    if (s.exists) { const d=s.data(); if (d && Array.isArray(d.brief) && (d.rev||0) >= (OVERVIEW.rev||0)) { OVERVIEW=d; renderOverview(); } }
  }, () => {});
  db.collection("alerts").orderBy("ts","desc").limit(40).onSnapshot(snap => {
    const fresh = [];
    if (!firstAlerts) snap.docChanges().forEach(ch => { if (ch.type==='added') fresh.push({id:ch.doc.id, ...ch.doc.data()}); });
    ALERTS = snap.docs.map(d => ({id:d.id, ...d.data()}));
    if (!snap.metadata.fromCache) firstAlerts = false;
    renderAlerts();
    fresh.slice(0,3).forEach(alToast);
  }, () => {});
  db.doc("market/tomlee").onSnapshot(s => {
    if (s.exists) { const d=s.data(); if (d && Array.isArray(d.items)) { TL=d; renderTL(); } }
  }, () => {});
  db.doc("market/calendar").onSnapshot(s => {
    if (s.exists) { const d=s.data(); if (d && Array.isArray(d.days) && (d.rev||0) >= (CAL.rev||0)) { CAL=d; renderCal(); renderToday(); } }
  }, () => {});
  db.doc("market/sectors").onSnapshot(s => {
    if (s.exists) { const d=s.data(); if (d && Array.isArray(d.rows) && d.rows.length) { SECTORS=d; renderSec(); } }
  }, () => {});
})();
try{ window.__unboot&&window.__unboot(); }catch(e){}   /* the page is drawn: show it (see the boot script in <head>) */
