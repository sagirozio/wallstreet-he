/* ---------- our own price chart (candles or line; daily / weekly / monthly; SMA / EMA; volume + volume average; trend lines, horizontal lines and price alerts).
   It is the chart of the stock page, the floating card and the ETF card (the crypto pages keep the TradingView chart: a 24/7 market).
   Data: <SYMBOL>.json on the `ohlc` branch (scripts/ohlc.py, nightly, 5 years of daily bars).
   One instance per container (.ocbox); the state of an instance lives on its container element, so several charts can be open at once.
   Kept in this browser (localStorage): ocMA = moving averages, ocPref = chart type / volume / bar size / zoom, ocDr = drawings and alerts per symbol. ---------- */
const OC={}, OCF={};
const OC_TF={H:['שעתי',1/7,21],D:['יומי',1,15],W:['שבועי',5,10],M:['חודשי',21,6]};   /* H: 7 bars a session */   /* bar size: label, trading days per bar, fewest bars on screen */
const OC_URL=t=>'https://raw.githubusercontent.com/sagirozio/wallstreet-he/ohlc/'+encodeURIComponent(t)+'.json';
/* A stock's candles come from memory, then from the browser's own store (a stock seen on any earlier visit draws at once), then from the network.
   A stored file is shown first and checked against the server behind it, once per symbol per visit; the charts showing it redraw if it changed
   (a new session, a split). The store keeps the last 300 symbols or so. No store (private window, old browser): the network, as before */
let OCC=null; const ocStore=()=>OCC||(OCC=(async()=>{ try{ const C=await caches.open('oc1'); C.keys().then(K=>{ if(K.length>400) K.slice(0,K.length-300).forEach(r=>C.delete(r)); }).catch(()=>{}); return C; }catch(e){ return null; } })());
const ocOk=j=>!!(j&&j.d&&j.d.length>1&&j.c&&j.v), ocSig=j=>j.d.length+'|'+j.d[j.d.length-1]+'|'+j.c.reduce((a,b)=>a+b,0).toFixed(1)+'|'+j.v[j.v.length-1];
function ocNet(t){ return fetch(OC_URL(t),{cache:'no-cache'}).then(r=>{ if(!r.ok) return null; const c=r.clone(); return r.json().then(j=>{ if(ocOk(j)) ocStore().then(C=>C&&C.put(OC_URL(t),c)).catch(()=>{}); return j; }); }).catch(()=>null); }
function ocEnsure(t){ if(OC[t]) return Promise.resolve(OC[t]); const done=v=>{ delete OCF[t]; return v; };
  return OCF[t]||(OCF[t]=ocStore().then(C=>C?C.match(OC_URL(t)).then(r=>r?r.json():null).catch(()=>null):null).then(j=>{
    if(ocOk(j)){ OC[t]=j; ocNet(t).then(n=>{ if(ocOk(n)&&ocSig(n)!==ocSig(j)){ OC[t]=n; ocEach(b=>{ if(b._t===t) ocDraw(b); }); } }); return j; }
    return ocNet(t).then(n=>{ if(ocOk(n)) OC[t]=n; return OC[t]||null; }); }).then(done,()=>done(null))); }
/* loading ahead, four at a time: the list beside the chart, the neighbours in the quick window. A new call replaces the queue */
let OCWQ=[], OCWN=0;
function ocWarm(L){ try{ if(navigator.connection&&navigator.connection.saveData) return; }catch(e){}
  OCWQ=[...new Set(L||[])].filter(t=>t&&!OC[t]&&!OCNO.has(t)).slice(0,80); const go=()=>{ const t=OCWQ.shift(); if(!t){ OCWN--; return; } ocEnsure(t).then(go,go); }; while(OCWN<4&&OCWQ.length){ OCWN++; go(); } }
/* a stock link under the pointer, or touched: its candles and details are on the way before the click lands */
{ let ht=0; const pre=a=>{ try{ const t=decodeURIComponent(a.getAttribute('href').slice(7)).split('/')[0]; if(t&&stockIndex()[t]){ ocEnsure(t); loadDet(t); } }catch(e){} };
  document.addEventListener('pointerover',e=>{ if(e.pointerType==='touch') return; const a=e.target.closest&&e.target.closest('a[href^="#stock/"]'); clearTimeout(ht); if(a) ht=setTimeout(()=>pre(a),50); },{passive:true});
  document.addEventListener('touchstart',e=>{ const a=e.target.closest&&e.target.closest('a[href^="#stock/"]'); if(a) pre(a); },{passive:true}); }
/* moving averages: as many as wanted, each with its own period, kind (SMA / EMA), bar size, colour, opacity and line width */
const OCMA_DEF=[{n:50,c:'#58a6ff',o:100,w:1.5,on:1,u:'D',k:'s'},{n:200,c:'#f5b942',o:100,w:1.5,on:1,u:'D',k:'s'}], OCMA_PAL=['#58a6ff','#f5b942','#c084fc','#34d399','#f472b6','#fb923c','#22d3ee','#a3e635','#f87171','#e5e7eb'];
let OCMA=(()=>{ try{ const a=JSON.parse(localStorage.getItem('ocMA')||'null'); if(Array.isArray(a)) return a.filter(m=>m&&m.n>=2).slice(0,12).map(m=>({n:Math.round(+m.n),c:/^#[0-9a-f]{6}$/i.test(m.c)?m.c:'#58a6ff',o:Math.max(10,Math.min(100,+m.o||100)),w:Math.max(.5,Math.min(5,+m.w||1.5)),on:m.on?1:0,u:['D','W','M'].includes(m.u)?m.u:'D',k:m.k==='e'?'e':'s'})); }catch(e){} return OCMA_DEF.map(m=>({...m})); })();
const ocMaSave=()=>{ try{ localStorage.setItem('ocMA',JSON.stringify(OCMA)); }catch(e){} try{ ocSyPrefCh(); }catch(e){} };
/* chart type, volume bars, volume average, bar size and zoom: one choice for every chart */
/* look: bg = background ('' = the site's); wm = watermark on, wmw = its weight 1-3, wmo = its strength in %; gh / gv = horizontal / vertical grid lines on, ghn / gvn = how dense 1-3 */
const OC_LOOK={dh:1,nm:1,eg:1,pm:1,bg:'',wm:1,wmw:2,wmo:6,gh:1,ghn:2,gv:0,gvn:2,cu:'#2ea463',cd:'#ef4444',lc:'',lw:1.7,bu:'',bd:'',co:100};   /* co: opacity of the candle bodies, 10 to 100 (set in the colour picker of the candle colours) */
/* lg = logarithmic price scale; mg = strong magnet (a drawing point always takes the bar's nearest open / high / low / close); vx = highlight unusual volume (2x the 50-bar average or more); cmp = the symbol compared on the chart ('' = none) */
const OC_CMC='#c084fc', OCBAD={}, OCEQ={};
let OCPREF=(()=>{ const d={v:1,ty:'c',tf:'D',n:0,lg:0,mg:0,vx:1,cmp:'',vma:{on:0,n:50,c:'#f5b942'},ax:{on:0,a:14,m:50,x:10},...OC_LOOK};   /* the look of the chart, see OC_LOOK */ try{ const p=Object.assign(d,JSON.parse(localStorage.getItem('ocPref')||'{}')); p.vma=Object.assign({on:0,n:50,c:'#f5b942'},p.vma||{}); if(!OC_TF[p.tf]) p.tf='D'; return p; }catch(e){ return d; } })();
let ocPrefT=0; const ocPrefFlush=()=>{ clearTimeout(ocPrefT); ocPrefT=0; try{ localStorage.setItem('ocPref',JSON.stringify(OCPREF)); }catch(e){} try{ ocSyPrefCh(); }catch(e){} }, ocPrefSave=()=>{ clearTimeout(ocPrefT); ocPrefT=setTimeout(ocPrefFlush,250); };
window.addEventListener('pagehide',()=>{ if(ocPrefT) ocPrefFlush(); });
/* drawings per symbol: {id, k:'t' trend line | 'h' horizontal line, a:{d,x,p}, b:{d,x,p}, c, ext, al:{on,dir,ct,hit}}.
   A point = the date of its bar (d), bars past the last bar in trading days (x), and the price (p): it stays on its candle in every zoom and bar size */
let OCDR=(()=>{ try{ const o=JSON.parse(localStorage.getItem('ocDr')||'{}'); if(!o||typeof o!=='object'||Array.isArray(o)) return {};
  Object.values(o).forEach(L=>Array.isArray(L)&&L.forEach(d=>{ if(d&&d.f==='H'){ d.fh='H'; delete d.f; } else if(d&&d.f==='') delete d.f; }));   /* drawings of 12.12.2026 kept the hourly flag in f, a rectangle's fill */
  return o; }catch(e){ return {}; } })();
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
    if(rpt>lpt&&R.p&&typeof R.p==='object'){ const keep={n:OCPREF.n,tf:OCPREF.tf,sp:OCPREF.sp}; Object.assign(OCPREF,R.p,keep); OCPREF.vma=Object.assign({on:0,n:50,c:'#f5b942'},OCPREF.vma||{}); OCPREF.ax=Object.assign({on:0,a:14,m:50,x:10},OCPREF.ax||{});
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
const OC_I={ calc:OC_CALC, mor:ocIc(`<circle cx="4" cy="9" r="1.4" fill="currentColor"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><circle cx="14" cy="9" r="1.4" fill="currentColor"/>`), fill:ocIc(`<path d="M4 9.5L9 4.5l5 5-5 5z" ${ocSt}/><path d="M15 12.5c.8 1 1.2 1.7 1.2 2.2a1.2 1.2 0 0 1-2.4 0c0-.5.4-1.2 1.2-2.2z" fill="currentColor"/>`), box:ocIc(`<rect x="3" y="4.5" width="12" height="9" rx="1" ${ocSt}/>`), crv:ocIc(`<path d="M3 14.5C5 5 13 5 15 14.5" ${ocSt}/><circle cx="3" cy="14.5" r="1.3" fill="currentColor"/><circle cx="15" cy="14.5" r="1.3" fill="currentColor"/>`), rng:ocIc(`<path d="M9 15.5V3M5.6 6.4L9 3l3.4 3.4M6 15.5h6" ${ocSt}/>`), br:ocIc(`<path d="M14.5 3.5l-7 7M6.5 10.5c-1.6 0-2.6 1-2.6 2.4 0 1-.5 1.6-1.4 1.9 2.6.7 5.4-.3 5.4-2.9" ${ocSt}/>`), lst:ocIc(`<path d="M3 5h8M3 9h8M3 13h8M14 5h1M14 9h1M14 13h1" ${ocSt}/>`), txt:ocIc(`<path d="M4 5V4h10v1M9 4v10M7 14h4" ${ocSt}/>`), mag:ocIc(`<path d="M4 3v6a5 5 0 0 0 10 0V3M4 6h3M11 6h3M7 3v6a2 2 0 0 0 4 0V3" ${ocSt}/>`), cmp:ocIc(`<path d="M2 12l4-4 3 2 6-6" ${ocSt}/><path d="M2 15l5-2 4 1 5-3" ${ocSt} stroke-dasharray="2 2.4"/>`,16), cur:ocIc(`<path d="M4 2.5l9.5 5.6-4.3 1.1-2 4.3z" ${ocSt}/>`), tl:ocIc(`<path d="M5 12.5L13 5.5" ${ocSt}/><circle cx="3.6" cy="13.8" r="1.9" ${ocSt}/><circle cx="14.4" cy="4.2" r="1.9" ${ocSt}/>`),
  hl:ocIc(`<path d="M1.5 9h5M11.5 9h5" ${ocSt}/><circle cx="9" cy="9" r="2.1" ${ocSt}/>`), al:ocIc(`<path d="${OC_BELL}" ${ocSt}/><path d="M14 1.5v4M12 3.5h4" ${ocSt}/>`), bell:ocIc(`<path d="${OC_BELL}" ${ocSt}/>`,16),
  eye:ocIc(`<path d="M1.5 9s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z" ${ocSt}/><circle cx="9" cy="9" r="2.1" ${ocSt}/>`), del:ocIc(`<path d="M3.5 5h11M7 5V3.2h4V5M5.2 5l.6 9.8h6.4l.6-9.8M7.6 7.5v5M10.4 7.5v5" ${ocSt}/>`,16),
  ang:ocIc(`<path d="M2.5 14.5h13M2.5 14.5L12 4" ${ocSt}/><path d="M8.6 14.5a6 6 0 0 0-1.9-4.4" ${ocSt}/>`,16),
  pen:ocIc(`<path d="M3.2 14.8l.9-3.6 8.3-8.3 2.7 2.7-8.3 8.3z" ${ocSt}/>`,16),
  fib:ocIc(`<path d="M2 3.5h14M2 7h14M2 10h14M2 14.5h14" stroke="currentColor" stroke-width="1.3"/><path d="M3 14.5L15 3.5" stroke="currentColor" stroke-width="1.1" stroke-dasharray="1.6 1.6"/>`),
  scn:ocIc(`<path d="M2.5 3h13l-5 6v5l-3 1.5V9z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`),
  mv:ocIc(`<rect x="2.5" y="2.5" width="5.6" height="5.6" rx="1.2" ${ocSt}/><rect x="9.9" y="2.5" width="5.6" height="5.6" rx="1.2" ${ocSt}/><rect x="2.5" y="9.9" width="5.6" height="5.6" rx="1.2" ${ocSt}/><rect x="9.9" y="9.9" width="5.6" height="5.6" rx="1.2" ${ocSt}/>`),
  nws:ocIc(`<path d="M2.5 4h9.5v9.2a1.3 1.3 0 0 0 1.3 1.3H4a1.5 1.5 0 0 1-1.5-1.5z" ${ocSt}/><path d="M12 7h3.5v6.2a1.3 1.3 0 0 1-2.6 0" ${ocSt}/><path d="M5 7h4.5M5 9.6h4.5M5 12.2h2.6" ${ocSt}/>`),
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
    try{ if(full&&de.requestFullscreen&&!document.fullscreenElement&&!/Mac/.test(navigator.platform||'')){   /* a Mac in browser full screen drops its menu bar over the chart's toolbar when the pointer goes up: there the chart fills the window only */ OCFS=1; de.requestFullscreen({navigationUI:'hide'}).catch(()=>{ OCFS=0; }); } else if(!any&&OCFS&&document.fullscreenElement){ OCFS=0; document.exitFullscreen().catch(()=>{}); } }catch(e){} }
  try{ ocLsRender(box); }catch(e){}
  if(box._g) ocDraw(box); if(!full&&!on) try{ box.scrollIntoView({block:'nearest'}); }catch(_){}
  if(!full&&box.id==='ocFly'){ box.remove(); OCFL=null; return; }   /* the flip-through chart lives only while it is open */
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
function ocLiveTick(){ try{ ocAlertsCheck(); }catch(e){} if(OCD) return; ocEach(ocDraw); ocEach(b=>{ const el=b.querySelector('.ocls .lsd'); if(el&&b.classList.contains('lsdock')) el.innerHTML=ocLsData(b._t); }); }   /* after every live.json refresh */
/* averages. A moving average is computed on its own bar size and mapped onto the bars on screen: each bar takes the value of the last MA bar up to its date */
function ocMaOf(A,n,kind){ const M=A._ma||(A._ma={}), key=(kind||'s')+n; if(M[key]) return M[key]; const r=new Array(A.length).fill(null); let s=0;
  if(kind==='e'){ const a=2/(n+1); let e=0; for(let i=0;i<A.length;i++){ if(i<n){ s+=A[i].c; if(i===n-1){ e=s/n; r[i]=e; } } else { e=A[i].c*a+e*(1-a); r[i]=e; } } }
  else for(let i=0;i<A.length;i++){ s+=A[i].c; if(i>=n) s-=A[i-n].c; if(i>=n-1) r[i]=s/n; }
  return M[key]=r; }
function ocMaVals(t,m,B){ const C=B._mv||(B._mv={}), k=(m.u||'D')+(m.k||'s')+m.n; if(C[k]) return C[k]; const U=B.length&&B[0].tm&&!(m.u&&m.u!=='D')?B:ocAgg(ocData(t),m.u||'D'), v=ocMaOf(U,m.n,m.k); if(U===B) return C[k]=v;   /* on the hourly chart an average counts hours (MA50 = 50 hours), like the bars on screen: a daily MA200 sits far from the price and squeezes the scale */
  const r=new Array(B.length).fill(null); let j=-1; for(let i=0;i<B.length;i++){ while(j+1<U.length&&U[j+1].d<=B[i].d) j++; if(j>=0) r[i]=v[j]; } return C[k]=r; }
/* stretch above the average, in units of the stock's own daily range ("ATR% multiple from the 50-MA"): A = ATR / close, B = close / SMA - 1, the multiple = B / A.
   ATR is Wilder's (the first value a plain average of the true ranges, then smoothed), as charting packages count it. Returns per bar [multiple, B %, A %, the multiple at the bar's high] or null.
   The dot marks a bar whose HIGH reached the threshold (checked against the TradingView script on IRWD, 2.12.2026: 9.64 at the close, 11.06 at the high, and it is marked there) */
function ocAxVals(A,a,m){ const C=A._ax||(A._ax={}), k=a+'.'+m; if(C[k]) return C[k]; const r=new Array(A.length).fill(null); let atr=null, ts=0, s=0;
  for(let i=0;i<A.length;i++){ const x=A[i], pc=i?A[i-1].c:null, tr=pc==null?x.h-x.l:Math.max(x.h-x.l,Math.abs(x.h-pc),Math.abs(x.l-pc));
    if(i<a){ ts+=tr; if(i===a-1) atr=ts/a; } else atr=(atr*(a-1)+tr)/a;
    s+=x.c; if(i>=m) s-=A[i-m].c;
    if(atr>0&&i>=m-1&&x.c>0){ const ma=s/m, B=(x.c/ma-1)*100, P=atr/x.c*100; r[i]=[B/P,B,P,(x.h/ma-1)*100/P]; } }
  return C[k]=r; }
function ocVma(A,n){ const M=A._vm||(A._vm={}); if(M[n]) return M[n]; const r=new Array(A.length).fill(null), q=[]; let s=0;   /* a bar without volume (today's live candle) keeps the last value */
  for(let i=0;i<A.length;i++){ const v=A[i].v; if(!v){ r[i]=i?r[i-1]:null; continue; } q.push(v); s+=v; if(q.length>n) s-=q.shift(); if(q.length>=n) r[i]=s/n; } return M[n]=r; }
const ocMaL=m=>(m.k==='e'?'E':'')+m.n+(m.u&&m.u!=='D'?m.u:'');
function ocMaChips(box){ const el=box.querySelector('.ocMaC'); if(!el) return; el.innerHTML=`<button class="mac set" data-ocmset title="ממוצעים נעים: הוספה ועריכה (תקופה, SMA או EMA, צבע, עובי) וממוצע נע לנפח"><span class="mab">MA</span></button>`+OCMA.map((m,i)=>`<button class="mac${m.on?'':' off'}" data-ocmt="${i}" title="לחיצה: הצגה או הסתרה של ממוצע ${ocMaL(m)}"><i style="background:${m.c};opacity:${m.o/100}"></i><bdi>${ocMaL(m)}</bdi></button>`).join(''); }
function ocMaPanel(box){ const el=box.querySelector('.ocMaP'); if(!el) return; const sel=(k,v,a)=>`<select data-ocm="${k}" aria-label="${k}">${a.map(([x,l])=>`<option value="${x}"${String(v)===String(x)?' selected':''}>${l}</option>`).join('')}</select>`, vm=OCPREF.vma;
  el.innerHTML=`<div class="mah"><b>ממוצעים נעים</b><span class="mhs">על מחירי הסגירה · נשמר בדפדפן הזה</span><button data-ocmset class="mx" aria-label="סגירה">×</button></div><div class="mhd"><span></span><span>צבע</span><span>תקופה</span><span>סוג</span><span>נר</span><span>שקיפות</span><span>עובי</span><span></span></div>`+
    (OCMA.length?OCMA.map((m,i)=>`<div class="mar" data-i="${i}"><input type="checkbox" data-ocm="on"${m.on?' checked':''} aria-label="הצגה"><input type="color" data-ocm="c" value="${m.c}" aria-label="צבע"><input type="number" data-ocm="n" min="2" max="700" step="1" value="${m.n}" inputmode="numeric" aria-label="תקופה">${sel('k',m.k||'s',[['s','SMA'],['e','EMA']])}${sel('u',m.u||'D',[['D','יומי'],['W','שבועי'],['M','חודשי']])}<span class="mapc"><input type="number" data-ocm="o" min="5" max="100" step="5" value="${m.o}" inputmode="numeric" aria-label="שקיפות באחוזים"><i>%</i></span><input type="number" data-ocm="w" min="0.5" max="8" step="0.5" value="${m.w}" inputmode="decimal" aria-label="עובי הקו"><button data-ocmdel title="מחיקה" aria-label="מחיקת ממוצע ${ocMaL(m)}">×</button></div>`).join(''):'<div class="mar mnone">אין ממוצעים.</div>')+
    `<div class="maf">${OCMA.length<12?'<button data-ocmadd>+ הוסף ממוצע</button>':'<span>עד 12 ממוצעים</span>'}${OCMA.length>1?'<button data-ocmtone title="צובע את כל הממוצעים בגוונים של כחול: הקצר בהיר, הארוך כהה">גוון אחד לכולם</button>':''}</div>`+
    `<div class="mvr"><label><input type="checkbox" data-ocvm="on"${vm.on?' checked':''}> ממוצע נע לנפח</label><input type="number" data-ocvm="n" min="2" max="300" step="1" value="${vm.n}" inputmode="numeric" aria-label="תקופת ממוצע הנפח"><input type="color" data-ocvm="c" value="${vm.c}" aria-label="צבע ממוצע הנפח"></div>`+
    `<div class="mvr mxa"><label title="המרחק של המחיר מהממוצע, מחולק בתנודה היומית הרגילה של המניה (ATR באחוזים). נקודה מעל כל נר שעבר את הסף, ושלושת המספרים של הנר האחרון בפינת הגרף"><input type="checkbox" data-ocax="on"${OCPREF.ax.on?' checked':''}> מתיחה מהממוצע (ATR)</label><span class="mxl">ממוצע</span><input type="number" data-ocax="m" min="2" max="300" step="1" value="${OCPREF.ax.m}" inputmode="numeric" aria-label="תקופת הממוצע"><span class="mxl">ATR</span><input type="number" data-ocax="a" min="2" max="100" step="1" value="${OCPREF.ax.a}" inputmode="numeric" aria-label="תקופת ה-ATR"><span class="mxl">סף</span><input type="number" data-ocax="x" min="1" max="30" step="0.5" value="${OCPREF.ax.x}" inputmode="decimal" aria-label="מכפיל ה-ATR שמעליו מסומנת נקודה"></div>`; }
/* the figures line above the chart: market cap, ADR, RS, distance from the 52-week high (stocks only) */
function ocFx(t){ let s; try{ s=stockIndex()[t]; }catch(e){} if(!s||!s.r) return ''; const r=s.r, P=[]; if(s.cap) P.push(['Mkt cap','$'+s.cap]); if(r.adr!=null) P.push(['ADR',r.adr.toFixed(1)+'%']); if(r.rs!=null) P.push(['RS',r.rs]);
  if(r.hi!=null) P.push(['Off high<small class="ocfw">52W</small>',r.hi.toFixed(0)+'%']); return P.map(([k,v])=>`<span>${k} <b>${esc(String(v))}</b></span>`).join(''); }
/* ---------- full-screen chart: a list of stocks beside it (desktop). A click, or the up / down arrows, swaps the chart to that stock.
   The lists: the one the chart was opened from, the visitor's watchlists, the screener's results, the leadership list, saved symbol lists ---------- */
let OCLS=(()=>{ try{ const o=JSON.parse(localStorage.getItem('ocLs')||'null'); if(o&&typeof o==='object') return {on:o.on?1:0,src:String(o.src||''),so:['a','d','r'].includes(o.so)?o.so:'',dr:Array.isArray(o.dr)&&o.dr.length===2?[+o.dr[0]||0,+o.dr[1]||0]:null,sz:Array.isArray(o.sz)&&o.sz.length===2&&o.sz[0]>0&&o.sz[1]>0?[+o.sz[0],+o.sz[1]]:null,dock:o.dock===0?0:1}; }catch(e){} return {on:1,src:'',so:'',dr:null,sz:null,dock:1}; })();   /* dock: 1 = a fixed column beside the chart (list above, the stock's figures below); 0 = a panel that floats over the chart */   /* so: sort ('' the list's own order, a = A-Z, d = change, r = RS); dr: where the panel was dragged to */
const ocLsStore=()=>{ try{ localStorage.setItem('ocLs',JSON.stringify(OCLS)); }catch(e){} };
let OCFL=null;   /* the list a page handed to "flip through the charts": {n: its name, L: the symbols} */
function ocFlip(L,n){ const ix=stockIndex(); L=[...new Set(L||[])].filter(t=>ix[t]||etfRow(t)).slice(0,300); if(!L.length){ toast('אין ברשימה מניות עם גרף'); return; }
  const old=$('ocFly'); if(old) old.remove(); const box=document.createElement('div'); box.id='ocFly'; document.body.appendChild(box);
  OCFL={n:n||'רשימה',L}; OCLS.on=1; ocMount(box,L[0]); box._ls='x'; ocBig(box,true); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-ocflip]'); if(!b) return; const k=b.dataset.ocflip; let L=[], n='';
  try{ if(k==='hub'){ L=HUB.last||[]; n='תוצאות הסורק'; } else if(k==='w'){ L=WATCH; n='מעקב: '+wlCur().n; }
    else { let el=b.parentElement; while(el&&!el._t) el=el.parentElement; L=el?el._t:[]; const sec=b.closest('section'), tab=sec&&sec.querySelector('.mltb button.on'), h2=sec&&sec.querySelector('h2'); n=((tab||h2||{}).textContent||'').trim(); } }catch(x){}
  b.blur();   /* or the Space that flips to the next stock would press this button again */
  ocFlip(L,n); });
function ocLsSrc(box){ const S=[];
  if(OCFL&&box.id==='ocFly') S.push(['x',OCFL.n,OCFL.L]);
  try{ if(box.closest('#qv')&&QV.L&&QV.L.length>1) S.push(['q','הרשימה הנוכחית',QV.L]); }catch(e){}
  try{ WL.forEach(l=>{ if(l.L&&l.L.length) S.push(['w:'+l.id,'מעקב: '+l.n,l.L]); }); }catch(e){}
  try{ if(HUB.last&&HUB.last.length>1) S.push(['s','תוצאות הסורק',HUB.last.slice(0,300)]); }catch(e){}
  try{ const T=($('mlBody')||{})._t||[]; if(T.length>1) S.push(['m','מובילות',T]); }catch(e){}
  try{ CLIP.forEach((c,i)=>{ if(c&&c.L&&c.L.length>1) S.push(['c:'+i,String(c.n||'רשימה'),c.L]); }); }catch(e){}
  try{ if(ML&&ML.L){ const mk=(ML.L.mkt||[]).map(r=>r[0]), gp=[...new Set((ML.L.gap||[]).filter(r=>r[1]===ML.asOf).map(r=>r[0]))];   /* the jumps of the last session, the market-leaders list */
      if(mk.length) S.push(['k','מובילות שוק',mk]); if(gp.length) S.push(['g','קפיצות · יום אחרון',gp]); }
    else if(!box._mlw){ box._mlw=1; mlLoad().then(()=>{ if(ML&&box.isConnected) ocLsRender(box); }); } }catch(e){}
  return S; }
/* a list the reader owns (a watch list, a symbol list) takes "+ add" and "x"; the others are read-only */
const ocLsEd=k=>/^[wc]:/.test(k||'');
function ocLsEdit(box,t,add){ const k=box._ls||''; try{
    if(k.startsWith('w:')){ const x=WL.find(y=>y.id===k.slice(2)); if(x&&x.L.includes(t)!==add) wlToggle(x.id,t); }
    else if(k.startsWith('c:')){ const c=CLIP[+k.slice(2)]; if(c){ c.L=add?[t,...c.L.filter(y=>y!==t)]:c.L.filter(y=>y!==t); clipSave(); } }
  }catch(e){} ocLsRender(box); }
/* the docked column's lower part: the stock's name, sector and industry, its price and change (the chart's last candle, so the two always agree),
   the pre-market / after-hours price while there is one, and the stocks of its industry that moved 2% or more the same way in the same session. This part is in English (the owner's choice), like the names above it.
   The others' change is live.json's (one session for all of them: LIVE.date); with no live file, the nightly figures */
function ocLsData(t){ let ix={}; try{ ix=stockIndex()||{}; }catch(e){} const s0=ix[t], D=ocData(t), n=D.length; if(!s0&&n<2) return '';
  const pc=v=>(v>0?'+':'')+v.toFixed(2)+'%', cl=v=>v>0?'up':v<0?'down':'', lq=!!(LIVE&&LIVE.q), chg=x=>{ try{ const L=liveQ(x); return L?L[1]:lq?null:((ix[x]||{}).r||{}).d; }catch(e){ return null; } };
  const px=n?D[n-1].c:null, d=n>1&&D[n-2].c>0?(px/D[n-2].c-1)*100:null, x=ocExt(t), day=n?D[n-1].d:'';
  let h=s0?`<strong dir="auto">${esc(s0.co||t)}</strong>${s0.sec||s0.ind?`<em>${esc([s0.sec,s0.ind].filter(Boolean).join(' · '))}</em>`:''}`:'';
  if(px!=null) h+=`<div class="lsp"><b>${px.toFixed(px>=1?2:4)}</b>${d!=null?`<span class="${cl(d)}">${pc(d)}</span>`:''}</div>`;
  if(x&&x.v&&x.v[0]) h+=`<div class="lse">${x.k==='pre'?'Pre-market':'After hours'} ${(+x.v[0]).toFixed(2)}${x.v[1]!=null?` <b class="${cl(x.v[1])}">${pc(+x.v[1])}</b>`:''}</div>`;
  if(s0&&s0.ind&&d!=null&&(!lq||LIVE.date===day)){ const up=d>=0, P=Object.values(ix).filter(y=>y.ind===s0.ind&&y.t!==t).map(y=>[y.t,chg(y.t),y.co]).filter(y=>y[1]!=null), M=P.filter(y=>up?y[1]>=2:y[1]<=-2).sort((a,b)=>up?b[1]-a[1]:a[1]-b[1]);
    h+=`<div class="lsq">Industry movers · ${day===nyToday()?'today':dm(day)}<br>${M.length} of ${P.length} ${up?'up':'down'} 2%+</div>`+
      M.slice(0,6).map(y=>`<div class="lsr"><button type="button" data-ocls="${esc(y[0])}" title="${esc(y[2]||'')}"><b>${esc(y[0])}</b><span class="${cl(y[1])}">${pc(y[1])}</span></button></div>`).join(''); }
  return h; }
function ocLsRender(box){ const el=box.querySelector('.ocls'); if(!el) return; const S=ocLsSrc(box), wide=innerWidth>=900, on=!!(OCLS.on&&box._full&&S.length&&wide);
  el.hidden=!on; box.classList.toggle('lson',on); box.classList.toggle('lsdock',on&&!!OCLS.dock); const bt=box.querySelector('[data-oclst]'); if(bt){ bt.classList.toggle('on',on); bt.disabled=!S.length; } if(!on){ el.innerHTML=''; box._lsL=null; return; }
  const cur=S.find(x=>x[0]===box._ls)||S.find(x=>x[0]===OCLS.src)||S[0]; box._ls=cur[0]; let ix={}; try{ ix=stockIndex()||{}; }catch(e){}
  const chg=t=>{ try{ const L=liveQ(t); return L?L[1]:((ix[t]||{}).r||{}).d; }catch(e){ return null; } }, rsv=t=>((ix[t]||{}).r||{}).rs, so=OCLS.so, ed=ocLsEd(cur[0]);
  const hi=f=>(a,b)=>{ const x=f(a), y=f(b); return (x==null)-(y==null)||(y||0)-(x||0); };   /* high to low, no value last */
  const Ls=so==='a'?[...cur[2]].sort():so==='d'?[...cur[2]].sort(hi(chg)):so==='r'?[...cur[2]].sort(hi(rsv)):cur[2]; box._lsL=Ls;   /* the arrows follow the order shown */
  el.innerHTML=`<div class="lsg" title="גרירה מזיזה את הרשימה · הפינה למטה משנה את הגודל · לחיצה כפולה מחזירה למקום ולגודל ההתחלתיים" aria-hidden="true"></div><div class="lsw"><div class="lsh"><select data-oclss aria-label="בחירת רשימה" dir="rtl">${S.map(x=>`<option value="${esc(x[0])}"${x===cur?' selected':''}>${esc(x[1])} (${x[2].length})</option>`).join('')}</select><select data-oclsso class="lsso${so?' on':''}" dir="rtl" aria-label="סדר הרשימה" title="סדר הרשימה">${[['','סדר הרשימה'],['a','א-ב'],['d','שינוי %'],['r','RS']].map(([k,l])=>`<option value="${k}"${so===k?' selected':''}>${l}</option>`).join('')}</select><button type="button" class="lspin${OCLS.dock?' on':''}" data-oclsdock aria-pressed="${!!OCLS.dock}" title="${OCLS.dock?'שחרור: רשימה צפה שאפשר להזיז על הגרף':'נעיצה: עמודה קבועה לצד הגרף, עם נתוני המניה'}" aria-label="נעיצת הרשימה לצד הגרף"><svg viewBox="0 0 24 24" aria-hidden="true" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg></button></div>
    <div class="lsb" role="listbox" aria-label="מניות ברשימה">${Ls.map(t=>{ const d=chg(t), r=so==='r'?rsv(t):null;
    return `<div class="lsr"><button type="button" role="option" data-ocls="${esc(t)}" class="${t===box._t?'on':''}" aria-selected="${t===box._t}" title="${esc((ix[t]||{}).co||'')}"><b>${esc(t)}</b>${r!=null?`<i>RS ${r}</i>`:''}<span class="${d==null?'':d>=0?'up':'down'}">${d==null?'':(d>0?'+':'')+d.toFixed(2)+'%'}</span></button>${ed?`<button type="button" class="lsx" data-oclsrm="${esc(t)}" title="הסרה מהרשימה" aria-label="הסרת ${esc(t)} מהרשימה">×</button>`:''}</div>`; }).join('')}</div>
    ${ed&&box._t&&!cur[2].includes(box._t)&&stockIndex()[box._t]?`<button type="button" class="lsa" data-oclsadd title="הוספת ${esc(box._t)} לרשימה" aria-label="הוספת ${esc(box._t)} לרשימה">+</button>`:''}<small class="lsk" dir="rtl">רווח או ↓ ↑: המניה הבאה · +: למעקב</small><div class="lsd" dir="ltr">${ocLsData(box._t)}</div></div>`;
  if(OCLS.sz){ el.style.width=OCLS.sz[0]+'px'; el.style.height=OCLS.sz[1]+'px'; el.classList.add('sz'); }
  if(!el._ro&&window.ResizeObserver){ let h=0; el._ro=new ResizeObserver(()=>{ if(!el.style.height||el.hidden) return; const w=Math.round(el.offsetWidth), hh=Math.round(el.offsetHeight); if(!w||!hh||(OCLS.sz&&OCLS.sz[0]===w&&OCLS.sz[1]===hh)) return;   /* an inline height = the reader pulled the corner */
      el.classList.add('sz'); OCLS.sz=[w,hh]; clearTimeout(h); h=setTimeout(ocLsStore,250); }); el._ro.observe(el); }
  if(OCLS.dr&&!el._dr){ el._dr=OCLS.dr; el.style.transform=`translate(${el._dr[0]}px,${el._dr[1]}px)`; }
  if(el._dr){ const r=el.getBoundingClientRect(), R=(el.offsetParent||el).getBoundingClientRect(), dx=Math.min(0,R.right-r.right)+Math.max(0,R.left-Math.min(r.left,r.left+R.right-r.right)), dy=Math.min(0,R.bottom-r.bottom)+Math.max(0,R.top-Math.min(r.top,r.top+R.bottom-r.bottom));
    if(dx||dy){ el._dr=OCLS.dr=[el._dr[0]+dx,el._dr[1]+dy]; el.style.transform=`translate(${el._dr[0]}px,${el._dr[1]}px)`; } }   /* a longer list or a smaller window: the panel slides back inside the chart */
  ocLsNear(box); ocLsDim(box);
  const b=el.querySelector('.lsb'), c=b.querySelector('.on'); if(box._lsY!=null) b.scrollTop=box._lsY; if(c){ const y=c.offsetTop; if(y<b.scrollTop||y+c.offsetHeight>b.scrollTop+b.clientHeight) b.scrollTop=Math.max(0,y-b.clientHeight/2); } }
function ocLsMark(box,sy){ const lb=box.querySelector('.ocls .lsb'); if(!lb) return; let c=null; lb.querySelectorAll('[data-ocls]').forEach(b=>{ const on=b.dataset.ocls===sy; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); if(on) c=b; });
  if(c){ const y=c.offsetTop, hh=c.offsetHeight; if(y<lb.scrollTop) lb.scrollTop=Math.max(0,y-hh*2); else if(y+hh>lb.scrollTop+lb.clientHeight) lb.scrollTop=y+hh*3-lb.clientHeight; } }
function ocLsNear(box){ const L=box._lsL; if(!L) return; const i=L.indexOf(box._t); if(i<0){ ocWarm(L); return; } [i+1,i+2,i+3,i-1,i-2].forEach(k=>{ const t=L[k]; if(t&&!OCNO.has(t)) try{ ocEnsure(t).then(j=>{ if(!j){ OCNO.add(t); ocLsDim(box); } }); }catch(e){} });
  ocWarm([...L.slice(i+4),...L.slice(0,Math.max(0,i-2)).reverse()]); }
const ocLsDim=box=>box.querySelectorAll('.ocls .lsb [data-ocls]').forEach(b=>{ const no=OCNO.has(b.dataset.ocls); b.classList.toggle('no',no); if(no) b.title='אין נתוני גרף למניה הזו'; });
/* the next index in a list in one direction, past the symbols that have no chart; -1 at the end */
function ocLsStep(L,i,dir){ for(let k=i+dir;k>=0&&k<L.length;k+=dir) if(!OCNO.has(L[k])) return k; return -1; }   /* the next and previous stocks load ahead, so an arrow press draws at once */
function ocLsGo(box,sym,dir){ const lb=box.querySelector('.lsb'); box._lsY=lb?lb.scrollTop:null; ocSwap(box,sym,dir); }
document.addEventListener('dblclick',e=>{ const g=e.target.closest&&e.target.closest('.ocls .lsg'), el=g&&g.closest('.ocls'); if(!el) return; OCLS.sz=OCLS.dr=null; el._dr=null; el.style.width=el.style.height=el.style.transform=''; el.classList.remove('sz'); ocLsStore(); });   /* back to the first size and corner */
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-oclsdock]'), box=c&&c.closest('.ocbox'); if(!box) return; OCLS.dock=OCLS.dock?0:1; ocLsStore(); ocLsRender(box); if(box._g) ocDraw(box); });
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-oclsrm],[data-oclsadd]'), box=c&&c.closest('.ocbox'); if(!box) return;
  if(c.hasAttribute('data-oclsrm')){ const lb=box.querySelector('.lsb'); box._lsY=lb?lb.scrollTop:null; ocLsEdit(box,c.dataset.oclsrm,false); }
  else ocLsEdit(box,box._t,true); });
document.addEventListener('click',e=>{ const r=e.target.closest&&e.target.closest('[data-ocls]'); if(r){ const box=r.closest('.ocbox'); if(box){ OCNO.delete(r.dataset.ocls); ocLsGo(box,r.dataset.ocls); } return; }   /* a click tries again, also on a dimmed row */
  const bt=e.target.closest&&e.target.closest('[data-oclst]'); if(bt){ const box=bt.closest('.ocbox'); if(!box) return; OCLS.on=OCLS.on?0:1; ocLsStore(); ocLsRender(box); if(box._g) ocDraw(box); } });
document.addEventListener('change',e=>{ if(e.target&&e.target.matches&&e.target.matches('[data-ocbf]')){ OCPREF.bf=e.target.checked?1:0; ocPrefSave(); e.target.blur(); ocEach(ocDraw); return; }   /* the brush's "fades after 3 seconds" box */
  const so=e.target&&e.target.matches&&e.target.matches('[data-oclsso]')?e.target:null; if(so){ const box=so.closest('.ocbox'); if(box){ OCLS.so=so.value; ocLsStore(); box._lsY=0; so.blur(); ocLsRender(box); } return; }
  const sl=e.target&&e.target.matches&&e.target.matches('[data-oclss]')?e.target:null; if(!sl) return; const box=sl.closest('.ocbox'); if(!box) return; box._ls=sl.value; OCLS.src=sl.value; ocLsStore(); box._lsY=0; sl.blur(); ocLsRender(box); });
function ocLsKey(dir){ const fb=document.querySelector('.ocbox.full.lson'); if(!fb||!fb._lsL) return false; const L=fb._lsL, i=L.indexOf(fb._want||fb._t), j=i<0?ocLsStep(L,-1,1):ocLsStep(L,i,dir); if(j>=0&&L[j]!==(fb._want||fb._t)) ocLsGo(fb,L[j],dir); return true; }
document.addEventListener('keydown',e=>{ if((e.key!=='ArrowDown'&&e.key!=='ArrowUp')||e.altKey||e.ctrlKey||e.metaKey) return; const tg=e.target; if(tg&&/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)) return;
  if(ocLsKey(e.key==='ArrowDown'?1:-1)) e.preventDefault(); });
document.addEventListener('keydown',e=>{ if((e.key!=='+'&&e.key!=='=')||e.altKey||e.ctrlKey||e.metaKey) return; const tg=e.target; if(tg&&/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)) return;
  const fb=document.querySelector('.ocbox.full'), t=fb&&fb._t; if(!t||!stockIndex()[t]) return; e.preventDefault(); const nm=wlCur().n;
  if(inWatch(t)) toast(`${t} כבר ברשימה "${nm}"`); else if(WATCH.length>=60) toast(`הרשימה "${nm}" מלאה (60 מניות)`); else { toggleWatch(t); toast(`${t} נוספה לרשימה "${nm}"`); try{ ocLsRender(fb); }catch(x){} } });
/* ocMount(container, symbol, {clock:false, label}) */
function ocMount(box,t,opt){ if(!box) return; opt=opt||{}; setTimeout(()=>{ try{ ocFullSync(); }catch(e){} },0); ocKinStop(box); box._ms=null; if(!opt.keep){ box._home=null; if(box._full) ocBig(box,false); box._big=false; }   /* keep: the symbol was typed inside the full-screen chart, which stays open */ box.classList.add('ocbox'); box._want=null; box._tmp=null; box._br=null; box._t=t; box._opt=opt; box._id=box._id||('oc'+(++OCSEQ)); box._g=null; box._off=0; box._y=null; box._tf=OC_TF[OCPREF.tf]?OCPREF.tf:'D'; box._tool=''; box._sel=null; box._pend=null; box._hv=null; box._trk=0; box._ss='';
  box.innerHTML='<div class="ocd"><div class="sk ocsk" role="status" aria-label="טוען גרף"></div></div>';
  ocEnsure(t).then(j=>{ if(box._t!==t||!document.body.contains(box)) return;
    if(!j){ box.innerHTML='<div class="ocd"><div class="ocld">אין כרגע נתוני גרף לסימול הזה.</div></div>'; return; }
    const tb=(a,ic,ti)=>`<button ${a} title="${ti}" aria-label="${ti}">${ic}</button>`;
    box.innerHTML=`<div class="ocd" dir="rtl"><div class="oh tvb" dir="ltr"><b data-ocsy role="button" tabindex="0" title="חיפוש מניה: לחיצה כאן, או פשוט להקליד במסך המלא" aria-label="חיפוש מניה אחרת">${esc(opt.label||t)}</b><i class="sp"></i><span class="seg" role="group" aria-label="גודל הנר">${Object.keys(OC_TF).map(k=>`<button data-octf="${k}" title="כל נר: ${k==='H'?'שעה (3 החודשים האחרונים, עד הסגירה האחרונה)':k==='D'?'יום מסחר':k==='W'?'שבוע':'חודש'}">1${k}</button>`).join('')}</span><i class="sp"></i><span class="seg" role="group" aria-label="סוג הגרף">${tb('data-octy="c"',OC_I.cnd,'נרות')}${tb('data-octy="b"',OC_I.bar,'ברים (OHLC)')}${tb('data-octy="l"',OC_I.lin,'קו')}</span><i class="sp"></i><span class="macs ocMaC"></span><i class="sp"></i><label class="vol" title="עמודות נפח המסחר"><input type="checkbox" data-oc="v"${OCPREF.v?' checked':''}> Vol</label><span class="rg"><button data-oclst title="רשימת מניות בצד הגרף: לחיצה או חיצים למעלה ולמטה מחליפים מניה" aria-label="רשימת מניות בצד הגרף">${OC_I.lst}<span class="tl">רשימה</span></button><button data-occmp title="השוואה: קו של סימול אחר על הגרף (SPY, QQQ או כל סימול)" aria-label="השוואה לסימול אחר">${OC_I.cmp}<span class="tl">השוואה</span></button><button data-ocmv title="שני גרפים של אותה מניה, כל אחד בגודל נר אחר" aria-label="שני גרפים של אותה מניה בטווחי זמן שונים">${OC_I.mv}<span class="tl">שני גרפים</span></button><button data-ocstp title="מראה הגרף: רקע, סימן מים, קווי רשת" aria-label="מראה הגרף">${OC_I.cfg}<span class="tl">מראה</span></button><i class="sp"></i><button data-ocnw title="חדשות אחרונות על הסימול" aria-label="חדשות אחרונות">${OC_I.nws}<sup class="nwc"></sup><span class="tl">חדשות</span></button><button data-ocalp title="התראות מחיר" aria-label="התראות מחיר">${OC_I.bell}<sup class="alc"></sup><span class="tl">התראות</span></button><button data-ocscn title="תנאי על הגרף: מסמן כל יום שבו התנאי התקיים, ומה קרה אחריו" aria-label="תנאי על הגרף">${OC_I.scn}<span class="tl">תנאי</span></button><button data-ocps title="מחשבון פוזיציה: כמה מניות לקנות לפי הסיכון והסטופ" aria-label="מחשבון פוזיציה">${OC_I.calc}<span class="tl">מחשבון</span></button><button data-ocshot title="צילום הגרף: העתקה, שיתוף או שמירה" aria-label="צילום הגרף">${OC_I.cam}<span class="tl">צילום</span></button><i class="sp"></i><button data-ocnow title="חזרה לנר האחרון" aria-label="חזרה לנר האחרון" style="display:none">${OC_I.now}</button><button data-ocau title="סקלת מחיר אוטומטית" aria-label="סקלת מחיר אוטומטית">A</button><button data-ocdraw class="ocq" title="כלי ציור" aria-label="כלי ציור" aria-expanded="false">${OC_I.tl}</button><button data-ocmo title="כל הכלים: מה מופיע בסרגל ומה לא" aria-label="כל הכלים" aria-expanded="false">${OC_I.mor}<span class="tl">עוד</span></button><button data-ocbig title="מסך מלא או חזרה (Esc)" aria-label="הגדלת הגרף או חזרה">${OC_I.big}<span class="xx">✕</span></button></span></div>`+
      `<div class="map ocMaP" hidden></div><div class="map ocAlP" hidden></div><div class="map ocStP" hidden></div><div class="map ocCmP" hidden></div><div class="map ocPsP" hidden></div><div class="map ocNwP" hidden></div><div class="map ocScP" hidden></div><div class="map ocMoP" hidden></div><div class="oi ocI"></div><div class="ocfx" dir="ltr">${ocFx(t)}</div>`+
      `<div class="ocw" dir="ltr"><div class="oct" role="toolbar" aria-label="כלי ציור">${tb('data-octool=""',OC_I.cur,'סמן (Esc)')}${tb('data-octool="t"',OC_I.tl,'קו מגמה: לחיצה על נקודה ראשונה ואז על נקודה שנייה (Alt+T)')}${tb('data-octool="h"',OC_I.hl,'קו אופקי: לחיצה על מחיר (Alt+H)')}${tb('data-octool="x"',OC_I.txt,'הערת טקסט עם קו: לחיצה על הנקודה שמצביעים עליה, ואז על המקום של הטקסט. שתי לחיצות באותו מקום = טקסט בלי קו (Alt+X)')}${tb('data-octool="r"',OC_I.rng,'טווח מחיר: לחיצה על מחיר ההתחלה, ואז על מחיר היעד. חץ אנכי עם השינוי באחוזים (Alt+R)')}${tb('data-octool="q"',OC_I.box,'מלבן: לחיצה על פינה אחת ואז על הפינה הנגדית. מסמן אזור מחיר וזמן (Alt+G)')}${tb('data-octool="g"',OC_I.fib,'פיבונאצ׳י: לחיצה על תחילת התנועה (שפל או שיא) ואז על סופה. רמות התיקון 23.6%, 38.2%, 50%, 61.8% ו-78.6%')}${tb('data-octool="v"',OC_I.crv,'קשת: לחיצה על נקודת ההתחלה ואז על נקודת הסוף. גרירת הנקודה האמצעית מכופפת את הקשת (Alt+C)')}${tb('data-octool="b"',OC_I.br,'מברשת: ציור חופשי בגרירה (Alt+B)')}${tb('data-octool="a"',OC_I.al,'התראת מחיר: לחיצה על המחיר הרצוי (Alt+A)')}${tb('data-octool="m"',OC_I.rul,'מדידה בין שתי נקודות: שינוי במחיר, באחוזים, מספר נרות וימים (Alt+M, או Shift וגרירה)')}${tb('data-ocmg aria-pressed="false"',OC_I.mag,'מגנט: נקודות הקו נצמדות לגבוה, לנמוך, לפתיחה או לסגירה של הנר')}<i class="sp"></i>${tb('data-ochide',OC_I.eye,'הצגה או הסתרה של הקווים')}${tb('data-ocdelall',OC_I.del,'מחיקת כל הקווים וההתראות של הסימול')}${tb('data-ocundo',OC_I.und,'ביטול הפעולה האחרונה בקווים (Ctrl+Z)')}${tb('data-ocmo',OC_I.mor,'כל הכלים: מה מופיע בסרגל ומה לא')}</div><div class="ocp">${opt.clock===false?'':'<span class="occl ocCl" role="status" dir="rtl"></span>'}<svg class="ocS" role="img" aria-label="גרף מחיר של ${esc(t)}"></svg><div class="ocsel" dir="rtl" hidden></div><label class="ocbfx" dir="rtl" hidden><input type="checkbox" data-ocbf> סמן לייזר · נעלם אחרי 3 שניות</label></div><aside class="ocls" dir="ltr" hidden></aside></div>`+
      `<div class="ocrb" role="group" aria-label="טווח הזמן על המסך">${[['63','3M','3 חודשים'],['126','6M','חצי שנה'],['252','1Y','שנה'],['1260','5Y','5 שנים'],['all','All','כל הנתונים']].map(([v,l,ti])=>`<button data-ocrg="${v}" title="${ti} על המסך">${l}</button>`).join('')}<i class="sp"></i><button data-oclg aria-pressed="false" title="סקאלה לוגריתמית: מרחק שווה על הציר = שינוי שווה באחוזים">log</button></div>`+
      `<div class="on2">הנתונים עד סגירת ${pxD((ocData(t).slice(-1)[0]||{}).d||j.d[j.d.length-1])}. ${(IDX_PG[t]||{}).pc&&!stockIndex()[t]?'חישוב של האתר, אחוזים.':IDX_PG[t]&&!stockIndex()[t]?(/=F$/.test(IDX_PG[t].lv)?'החוזה העתידי הקרוב (רציף).':'ערכי המדד.'):'מחיר מותאם לפיצולים, בלי דיבידנדים.'} מידע בלבד, לא ייעוץ השקעות.<details><summary>איך משתמשים בגרף</summary><span class="ocds">גלגלת: זום · גרירה: הזזה בזמן, וסקאלת המחיר מתאימה את עצמה · גרירה או גלגלת על ציר המחיר ועל ציר הזמן: סקלה נפרדת · אחרי מתיחה של ציר המחיר הגרירה מזיזה לכל כיוון · A או לחיצה כפולה על ציר המחיר: סקלה אוטומטית. קו מגמה: בוחרים את הכלי, לוחצים על נקודה ראשונה ואז על שנייה. לחיצה על קו בוחרת אותו: גרירה מזיזה, העיגולים משנים קצה, Delete מוחק, Ctrl+Z מבטל פעולה, Esc מבטל כלי. סרגל המדידה (או Shift וגרירה) מראה שינוי במחיר, באחוזים, נרות וימים בין שתי נקודות. חיצים במקלדת: ימינה ושמאלה מזיזים. + ו-− זום. במסך מלא: מקלידים סימול ו-Enter כדי לעבור למניה אחרת. מתחת לגרף: טווחים מהירים (3M עד All) וסקאלה לוגריתמית (log). כפתור ההשוואה מוסיף קו של SPY או של סימול אחר. המגנט שבכלי הציור מצמיד נקודות לנר. הצבע, העובי והשקיפות האחרונים של כל כלי נשמרים לקו הבא. הפעמון על קו או הכלי "התראת מחיר" יוצרים התראה. ההתראות נבדקות כשהאתר פתוח.</span><span class="ocmb">גרירה לצדדים: הזזה · צביטה: זום · לחיצה ארוכה: צלב שקורא את נתוני הנרות. הוא נשאר גם אחרי שמרימים את האצבע: גרירה בכל מקום בגרף מזיזה אותו, ונגיעה קצרה מסירה אותו · ⤢ מסך מלא: אפשר לסובב את הטלפון, ואחרי מתיחה של ציר המחיר אצבע אחת מזיזה לכל כיוון. קו מגמה: בוחרים את הכלי וגוררים מנקודה לנקודה. נגיעה בקו בוחרת אותו, ואז אפשר לגרור, לשנות צבע, להוסיף התראה או למחוק. סרגל המדידה: גוררים מנקודה לנקודה. החץ המעוגל מבטל את הפעולה האחרונה. במסך מלא, מתחת לגרף: טווחים מהירים וסקאלה לוגריתמית (log). ההתראות נבדקות כשהאתר פתוח.</span></details></div></div>`;
    ocTbApply(box); box._n=(opt.n&&Math.max(15,Math.round(opt.n/OC_TF[OC_TF[OCPREF.tf]?OCPREF.tf:'D'][1])))||OCPREF.n||(box.clientWidth<520?63:126);   /* opt.n: a span in trading days for this mount only (the quick-view window opens on six months) */ ocMaChips(box); ocClock(); try{ ocLsRender(box); }catch(e){} ocDraw(box);
    try{ ocNwBadge(box); if(OCNW&&box.clientWidth>=700){ const p=box.querySelector('.ocNwP'); p.hidden=false; ocNwPanel(box); } }catch(e){} }); }
/* latest news inside the chart: the stock's own items (stockNews), or the market's latest for an index and for a stock that has none. The number on
   the button counts the stock's items from today. OCNW keeps the window open while moving between stocks (wide charts only, it would cover a phone's chart) */
/* two charts of the same stock on one screen, each with its own bar size (daily beside weekly, hourly beside daily). The two bar sizes are kept for
   the next time; a symbol picked in one pane changes both. The panes do not touch the visitor's saved bar size */
function ocMvOpen(t){ ocMvClose(); if(innerWidth<761||!t) return;   /* shortcut: wide screens only, a phone's panes are too small for the chart's toolbar; upgrade if phones ask for it */
  let tf=[]; try{ tf=JSON.parse(localStorage.getItem('ocMvT')||'[]'); }catch(e){} if(!Array.isArray(tf)||tf.length!==2||!tf.every(k=>OC_TF[k])) tf=['D','W'];
  const ov=document.createElement('div'); ov.id='ocMv'; ov.innerHTML=`<div class="mvh" dir="rtl"><b>שני טווחי זמן</b><button data-ocmvx aria-label="סגירה" title="סגירה (Esc)">×</button></div><div class="mvg"></div>`;
  document.body.appendChild(ov); document.documentElement.classList.add('ocmv');
  const g=ov.querySelector('.mvg'); tf.forEach(k=>{ const b=document.createElement('div'); b._mv=1; b.className='mv'; g.appendChild(b); ocMount(b,t,{clock:false}); b._tf=b._mvtf=k; }); }   /* _mvtf: the bar size picked for the pane; it stays when a symbol has no hourly bars */
function ocMvClose(){ const ov=$('ocMv'); if(!ov) return; try{ localStorage.setItem('ocMvT',JSON.stringify([...ov.querySelectorAll('.ocbox')].map(b=>b._mvtf||b._tf||'D'))); }catch(e){} ov.remove(); document.documentElement.classList.remove('ocmv'); try{ ocEach(ocDraw); }catch(e){} }
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-ocmv],[data-ocmvx]'); if(!c) return;
  if(c.dataset.ocmvx!=null) ocMvClose(); else { const box=ocBox(c); if(box&&box._t) ocMvOpen(box._t); } });
document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||!$('ocMv')) return; if([...document.querySelectorAll('#ocMv .ocbox')].some(b=>b._pend||b._tool||b._sel||b._ms||b.querySelector('.ocsy,.map:not([hidden])'))) return;   /* Esc first ends a tool, a search or a window inside a pane */
  e.stopImmediatePropagation(); e.preventDefault(); ocMvClose(); },true);
window.addEventListener('hashchange',ocMvClose);
/* ---- a condition on the chart: up to 3 parts that must all hold on a daily bar (the daily bars also when the chart shows hours, weeks or months).
   "first day only" marks the day a condition starts to hold, not every day of a long run. The panel counts the marks and what the stock did 5 and 20
   trading days later, next to the same figures for all days: a description of this stock's past, not a test of a strategy */
const OC_SCK={cab:['סגירה מעל ממוצע','ימים',50],cbl:['סגירה מתחת לממוצע','ימים',50],vol:['נפח לעומת ממוצע 50','פי',2],up:['עלייה ביום של לפחות','%',4],dn:['ירידה ביום של לפחות','%',4],gap:['פער פתיחה למעלה של לפחות','%',3],hi:['סגירה בשיא של','ימים',252],mx:['ממוצע 50 מעל ממוצע 200','',0]};
const OCSCC={};
function ocScan(t){ const S=OCPREF.sc; if(!S||!Array.isArray(S.c)||!S.c.length) return null; const D=ocData(t); if(!D||D.length<30) return null;
  const key=t+'|'+D.length+'|'+D[D.length-1].c+'|'+JSON.stringify(S.c)+'|'+(S.x?1:0); if(OCSCC.k===key) return OCSCC.r;
  const n=D.length, c=D.map(x=>x.c), ma=(len,f)=>{ const r=new Array(n).fill(null); let s0=0; for(let i=0;i<n;i++){ s0+=f(i); if(i>=len) s0-=f(i-len); if(i>=len-1) r[i]=s0/len; } return r; }, MC={}, M=(k,f)=>MC[k]||(MC[k]=ma(k.split(':')[1]|0,f));
  const ok=(p,i)=>{ const v=+p.v; if(p.k==='cab'||p.k==='cbl'){ const m=M('c:'+Math.max(2,Math.min(400,v|0)),j=>c[j])[i]; return m!=null&&(p.k==='cab'?c[i]>m:c[i]<m); }
    if(p.k==='vol'){ const m=M('v:50',j=>D[j].v||0)[i-1]; return i>50&&m>0&&(D[i].v||0)>=m*v; }
    if(p.k==='up') return i>0&&(c[i]/c[i-1]-1)*100>=v; if(p.k==='dn') return i>0&&(c[i]/c[i-1]-1)*100<=-v;
    if(p.k==='gap') return i>0&&(D[i].o/c[i-1]-1)*100>=v;
    if(p.k==='hi'){ const L0=Math.max(2,Math.min(1000,v|0)); if(i<L0) return false; for(let j=i-L0;j<i;j++) if(c[j]>=c[i]) return false; return true; }
    if(p.k==='mx'){ const a=M('c:50',j=>c[j])[i], b=M('c:200',j=>c[j])[i]; return a!=null&&b!=null&&a>b; } return false; };
  const sig=D.map((x,i)=>S.c.every(p=>OC_SCK[p.k]&&ok(p,i))), m=[]; sig.forEach((v,i)=>{ if(v&&(!S.x||!sig[i-1])) m.push(i); });
  const fw=h=>{ const R=m.filter(i=>i+h<n).map(i=>(c[i+h]/c[i]-1)*100), A=[]; for(let i=0;i+h<n;i++) A.push((c[i+h]/c[i]-1)*100); const avg=a=>a.length?a.reduce((s1,v)=>s1+v,0)/a.length:null;
    return {n:R.length,avg:avg(R),up:R.length?R.filter(v=>v>0).length/R.length*100:null,all:avg(A),allUp:A.length?A.filter(v=>v>0).length/A.length*100:null}; };
  const r={m:m.map(i=>D[i].d),f5:fw(5),f20:fw(20),from:D[0].d}; OCSCC.k=key; OCSCC.r=r; return r; }
function ocScStats(box){ const el=box.querySelector('.ocScP .scres'); if(!el) return; const r=ocScan(box._t), pc=v=>v==null?'—':`<bdi dir="ltr">${v>=0?'+':''}${v.toFixed(1)}%</bdi>`;
  if(!r){ el.innerHTML='<p>אין מספיק נתונים.</p>'; return; }
  const row=(h,f)=>`<tr><td>${h} ימים</td><td>${f.n?pc(f.avg):'—'}</td><td>${f.n?Math.round(f.up)+'%':'—'}</td><td>${pc(f.all)}</td><td>${Math.round(f.allUp)}%</td></tr>`;
  el.innerHTML=`<p><b>${r.m.length}</b> ${r.m.length===1?'פעם':'פעמים'} מ-${r.from.slice(0,4)}${r.m.length?`, האחרונה ב-${dm(r.m[r.m.length-1])}.${r.m[r.m.length-1].slice(2,4)}`:''}.</p>
    ${r.m.length?`<table><tr><th rowspan="2">אחרי</th><th colspan="2">אחרי התנאי</th><th colspan="2">כל הימים</th></tr><tr><th>ממוצע</th><th>עלתה</th><th>ממוצע</th><th>עלתה</th></tr>${row(5,r.f5)}${row(20,r.f20)}</table>`:''}
    <p class="scn">${r.m.length&&r.f20.n<10?'מעט מקרים, אין מכאן מסקנה. ':''}שינוי ממוצע של מניה אחת, בלי עמלות. תיאור של העבר ולא בדיקה של אסטרטגיה.</p>`; }
function ocScPanel(box){ const el=box.querySelector('.ocScP'); if(!el) return; const S=OCPREF.sc;
  el.innerHTML=`<div class="mah"><b>תנאי על הגרף</b><span class="mhs"></span><button data-ocscn class="mx" aria-label="סגירה">×</button></div><div class="scb">
    ${S.c.map((p,i)=>{ const K=OC_SCK[p.k]||OC_SCK.vol; return `<div class="scrw"><select data-scsel="${i}" aria-label="תנאי ${i+1}">${Object.entries(OC_SCK).map(([k,v])=>`<option value="${k}"${k===p.k?' selected':''}>${v[0]}</option>`).join('')}</select>${K[1]?`<input type="number" data-scv="${i}" value="${p.v}" min="0" step="${p.k==='vol'?0.5:1}" aria-label="ערך"><span>${K[1]}</span>`:'<span></span><span></span>'}<button data-scdel="${i}" title="הסרת התנאי" aria-label="הסרת התנאי">×</button></div>`; }).join('')}
    ${S.c.length<3?'<button class="tx" data-scadd>+ ועוד תנאי (וגם)</button>':''}
    <label><input type="checkbox" data-scx${S.x?' checked':''}> רק היום הראשון שבו הכל מתקיים</label><label><input type="checkbox" data-scon${S.on?' checked':''}> סימון על הגרף</label>
    <div class="scres"></div></div>`; ocScStats(box); }
function ocScSet(box,f){ f(OCPREF.sc); ocPrefSave(); ocEach(ocDraw); ocScStats(box); }
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-ocscn],[data-scadd],[data-scdel]'), box=c&&ocBox(c); if(!box) return;
  if(c.dataset.ocscn!=null){ const p=box.querySelector('.ocScP'); p.hidden=!p.hidden; if(p.hidden) return; if(!OCPREF.sc||!Array.isArray(OCPREF.sc.c)) OCPREF.sc={on:1,x:1,c:[{k:'vol',v:2},{k:'up',v:4}]}; else OCPREF.sc.on=1;
    ocPrefSave(); ocPanels(box,'.ocScP'); ocScPanel(box); ocEach(ocDraw); return; }
  if(c.dataset.scadd!=null&&OCPREF.sc.c.length<3) OCPREF.sc.c.push({k:'cab',v:50}); else if(c.dataset.scdel!=null) OCPREF.sc.c.splice(+c.dataset.scdel,1);
  ocPrefSave(); ocScPanel(box); ocEach(ocDraw); });
document.addEventListener('change',e=>{ const c=e.target, box=c.closest&&c.closest('.ocScP')&&ocBox(c); if(!box) return;
  if(c.dataset.scsel!=null){ const k=c.value; ocScSet(box,S=>{ S.c[+c.dataset.scsel]={k,v:OC_SCK[k][2]}; }); ocScPanel(box); }
  else if(c.dataset.scx!=null) ocScSet(box,S=>{ S.x=c.checked?1:0; }); else if(c.dataset.scon!=null) ocScSet(box,S=>{ S.on=c.checked?1:0; }); });
document.addEventListener('input',e=>{ const c=e.target; if(!c.dataset||c.dataset.scv==null) return; const box=ocBox(c), v=+c.value; if(!box||!(v>=0)) return; ocScSet(box,S=>{ const p=S.c[+c.dataset.scv]; if(p) p.v=v; }); });
let OCNW=0, OCNMC={}, OCNMQ=0;
const ocNwList=t=>{ const s=stockIndex()[t]; return s?stockNews(t,s):[]; };
/* the days with news tagged with the stock: date -> number of items (from the items in memory; the full archive is fetched once, on a wide screen, when the page is idle) */
function ocNmMap(t){ const c=OCNMC[t]; if(c&&c.n===NEWS.length) return c.m; const m=new Map(); if(stockIndex()[t]) NEWS.forEach(n=>{ if(n.date&&Array.isArray(n.t)&&n.t.includes(t)) m.set(n.date,(m.get(n.date)||0)+1); }); OCNMC[t]={n:NEWS.length,m};
  if(!NEWS_ALL&&!OCNMQ&&innerWidth>=761){ OCNMQ=1; (window.requestIdleCallback||setTimeout)(()=>{ const pr=loadNews(); if(pr&&pr.then) pr.then(()=>ocEach(b=>{ ocDraw(b); ocNwBadge(b); })); },{timeout:4000}); }
  return m; }
let OCNMD=null; document.addEventListener('pointerdown',e=>{ OCNMD=[e.clientX,e.clientY]; },true);
document.addEventListener('click',e=>{ if(!e.target.closest||!e.target.closest('.ocS')||(OCNMD&&Math.hypot(e.clientX-OCNMD[0],e.clientY-OCNMD[1])>5)) return;   /* the chart captures the pointer, so the click lands on the svg: the mark is looked up by position. A drag that ends on a mark is not a click */
  const hit=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.closest&&x.closest('.ocnm')), g=hit&&hit.closest('.ocnm'), box=g&&ocBox(g); if(!box) return;   /* the crosshair is drawn above the mark */ const p=box.querySelector('.ocNwP'); if(!p) return; box._nwd=g.dataset.d.split(','); p.hidden=false; ocPanels(box,'.ocNwP'); ocNwPanel(box); },true);
function ocNwBadge(box){ const s=box.querySelector('.nwc'); if(s) s.textContent=ocNwList(box._t).filter(n=>n.date===nyToday()).length||''; }
function ocNwPanel(box){ const el=box.querySelector('.ocNwP'); if(!el) return; const t=box._t, day=box._nwd&&box._nwd.length?box._nwd:null, own=day?NEWS.filter(n=>Array.isArray(n.t)&&n.t.includes(t)&&day.includes(n.date)):ocNwList(t), L=(own.length?own:NEWS.slice(0,8)).slice().sort((a,b)=>((b.date||'')+(b.time||'')).localeCompare((a.date||'')+(a.time||'')));   /* newest first, by the hour too */
  el.innerHTML=`<div class="mah"><b>${day?'חדשות '+day.map(d=>+d.slice(8)+'.'+ +d.slice(5,7)).join(', '):'חדשות אחרונות'}${own.length?` · <bdi>${esc(t)}</bdi>`:''}</b><span class="mhs"></span><button data-ocnw class="mx" aria-label="סגירה">×</button></div>`+
    (!own.length&&stockIndex()[t]?`<div class="nwn">אין אצלנו חדשות על <bdi>${esc(t)}</bdi>. אלה חדשות השוק האחרונות:</div>`:'')+
    (L.length?L.map(n=>{ const [y,m,d]=String(n.date||'').split('-'); return `<details class="nwi ${n.tone==='pos'?'pos':n.tone==='neg'?'neg':''}"><summary><small>${+d}.${+m}${n.time?' · '+esc(n.time):''}${n.tag?' · '+esc(n.tag):''}</small><b>${esc(n.title)}</b></summary>${n.body?`<p>${esc(n.body)}</p>`:''}${n.url?`<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.src||'לכתבה')}</a>`:''}</details>`; }).join(''):'<div class="nwn">אין חדשות להצגה כרגע.</div>')+
    `<div class="nwf">${day?`<button class="tx" data-ocnwa>כל החדשות על <bdi>${esc(t)}</bdi></button> · `:''}<a href="#newsArchive">לכל החדשות</a></div>`;
  if(day) el.querySelectorAll('.nwi').forEach((d,i)=>{ if(i<2) d.open=true; }); }
/* live quote of a stock or an ETF [price, change %, high, low, open] */
function ocQuote(t){ try{ if(!LIVE||!liveOn()) return null; return (LIVE.q&&LIVE.q[t])||(LIVE.etf&&LIVE.etf[t])||null; }catch(e){ return null; } }
/* extended hours: pre-market 04:00-09:30 New York (live.json pre, date extD) and after-hours until 20:00 (live.json post); [price, % from the regular close]. Outside these hours: nothing */
function ocExt(t){ try{ if(!LIVE) return null; const m=nyMin(), td=nyToday(), dow=nyNow().getDay(); if(dow<1||dow>5||NYSE_OFF.includes(td)) return null; const end=NYSE_HALF.includes(td)?780:960;
    if(m>=end&&m<1200&&LIVE.date===td&&LIVE.post&&LIVE.post[t]) return {k:'post',v:LIVE.post[t]};
    const P=preQ(t); if(P) return {k:'pre',v:P.v}; }catch(e){} return null; }
function ocPriceNow(t){ const x=ocExt(t); if(x&&x.v[0]) return x.v[0]; const q=ocQuote(t); return q&&q[0]?q[0]:null; }   /* the most current price we have */
function ocData(t){ const j=OC[t]; if(!j) return []; let q=null; try{ q=LIVE&&((LIVE.q&&LIVE.q[t])||(LIVE.etf&&LIVE.etf[t]))||null; }catch(e){}   /* the quote of live.json's session (LIVE.date), also after the close and on the weekend: it fills that day's candle when the nightly file does not have it yet */
  let cq=null; if(CRYPTO[t]){ try{ const r=((FALLBACK.crypto||{}).rows||{})[t]; cq=(LIVE&&LIVE.idx&&LIVE.idx[t])||(r&&r.p?[r.p,r.d]:null); }catch(e){} }   /* [price, % against the day before] */
  let iq=null; try{ const k=IDX_PG[t]&&IDX_PG[t].lv; iq=(k&&LIVE&&LIVE.idx&&LIVE.idx[k])||null; }catch(e){}   /* an index, the dollar, oil, gold: [level, % against the day before, and from the live job also the day's open, high, low] */
  const key=(q?LIVE.asOf:'')+'|'+j.d.length+(cq?'|'+cq[0]:'')+(iq?'|'+LIVE.date+iq[0]:''); if(j._A&&j._k===key) return j._A;
  const A=j.d.map((d,i)=>({d,o:j.o[i],h:j.h[i],l:j.l[i],c:j.c[i],v:j.v[i]}));
  if(cq&&cq[0]>0){ const td=new Date().toISOString().slice(0,10), lz=A[A.length-1];   /* crypto's day is the UTC day. A day the file has not got yet opens at the close before it (the quote's own change), with no wicks: only the price is known */
    if(td>lz.d){ const o=cq[1]!=null?cq[0]/(1+cq[1]/100):lz.c; A.push({d:td,o,h:Math.max(o,cq[0]),l:Math.min(o,cq[0]),c:cq[0],v:0,lv:1}); }
    else if(td===lz.d) A[A.length-1]={d:lz.d,o:lz.o,h:Math.max(lz.h,cq[0]),l:Math.min(lz.l,cq[0]),c:cq[0],v:lz.v,lv:1};
    j._A=A; j._k=key; return A; }
  /* the candle of the live session (until the nightly file covers that day). Needs the day's range */
  const last=A[A.length-1];
  /* an index has no row in live.json's quotes: its level comes from live.json idx. The session the nightly file has not got yet is added as a candle, so the chart ends at the price the page shows.
     Without the day's range (an older live file) the candle opens at the close before it and has no wicks */
  if(iq&&iq[0]>0&&LIVE.date>last.d){ const o=iq[2]>0?iq[2]:iq[1]!=null?iq[0]/(1+iq[1]/100):last.c; A.push({d:LIVE.date,o,h:Math.max(iq[3]||0,o,iq[0]),l:Math.min(iq[4]>0?iq[4]:o,o,iq[0]),c:iq[0],v:0,lv:1}); }
  if(q&&q[0]&&q.length>=4&&LIVE.date>=last.d){ const nw=LIVE.date>last.d, o=q[4]||(nw?last.c:last.o), lvv=LIVE.vol&&LIVE.vol[t]&&LIVE.vol[t][0], c={d:LIVE.date,o,h:Math.max(q[2]||q[0],q[0],o),l:Math.min(q[3]||q[0],q[0],o),c:q[0],v:lvv||(nw?0:last.v),lv:1};   /* the live volume so far (live.json vol) */
    if(nw) A.push(c); else A[A.length-1]=c; }
  j._A=A; j._k=key; return A; }
/* weekly / monthly bars from the daily ones */
function ocBars(box){ return box._tf==='H'&&OCHR[box._t]?OCHR[box._t]:ocAgg(ocData(box._t),box._tf||'D'); }
/* hourly bars (the last 3 months, regular session, up to the last finished session): h/<T>.json in the ohlc branch, fetched when 1H is picked. Each bar
   carries its day in d, like a daily bar, and its hour in tm, so the code that looks a date up finds the day's first bar (report marks, news marks,
   positions, lines drawn on the daily chart). A line drawn on the hourly chart is kept by its day. OCHR[t]: the bars, or false when the symbol has none */
const OCHR={}, OCHF={}, OCH_URL=t=>'https://raw.githubusercontent.com/sagirozio/wallstreet-he/ohlc/h/'+encodeURIComponent(t)+'.json';
function ocHourGet(t){ if(OCHR[t]!=null) return Promise.resolve(OCHR[t]);
  return OCHF[t]||(OCHF[t]=fetch(OCH_URL(t),{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{ delete OCHF[t]; const ok=j&&Array.isArray(j.d)&&j.d.length>13&&Array.isArray(j.t)&&Array.isArray(j.c)&&j.c.length===j.d.length;
    return OCHR[t]=ok?j.d.map((d,i)=>({d,tm:j.t[i]||'',o:j.o[i],h:j.h[i],l:j.l[i],c:j.c[i],v:(j.v&&j.v[i])||0})):false; })); }
function ocHourWant(box){ const t=box._t; box._hw=1; ocHourGet(t).then(B=>{ if(box._t!==t||!box._hw||!document.body.contains(box)) return; box._hw=0;
  if(!B){ ocToast('אין נתונים שעתיים ל-'+esc(t)+'.'); return; }
  if(box._tf!=='H'){ const k=OC_TF[box._tf||'D'][1]/OC_TF.H[1]; box._n=Math.min(140,Math.round((box._n||63)*k)); box._off=0; box._y=null; box._tf='H';   /* opens on the last 4 weeks at most: 3 months of hours are too dense to read */ box._pend=null; box._ms=null; box._uz=1; } ocDraw(box); }); }
function ocAgg(A,tf){ if(tf==='D'||tf==='H') return A; const C=A._agg||(A._agg={}); if(C[tf]) return C[tf]; const R=[]; let key=null, cur=null;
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
  const d=ocSty({id:ocId(),fh:box._tf==='H'?'H':'',k:'t',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),c:OC_DRC[0],ext:0},'t'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); }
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
  const a=ocIdxPt(A,tfd,b.i0,b.p0), d=ocSty({id:ocId(),fh:box._tf==='H'?'H':'',k:'p',a,pts:P.map(([i,p])=>[+((i-b.i0)*tfd).toFixed(1),+(p/a.p).toFixed(4)]),c:OC_DRC[0],w:2},'p');
  { const L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length<60){ ocSnap(box._t); L.push(d); box._hide=0; ocDrSave(); } }
  ocDraw(box); }
/* the laser trail is alive: redraw about 30 times a second while any part of it is still on the screen (every point carries the time it was drawn) */
function ocLzTick(box){ clearTimeout(box._tmT); if(!document.body.contains(box)) return; const now=Date.now(); if(box._tmp) box._tmp=box._tmp.filter(x=>x.P.length&&now-x.P[x.P.length-1][2]<OC_BRT);
  const live=!!(box._br&&OCPREF.bf); if(live){ const P=box._br.P; while(P.length>2&&now-P[0][2]>=OC_BRT) P.shift(); } ocReq(box); if(live||(box._tmp&&box._tmp.length)) box._tmT=setTimeout(()=>ocLzTick(box),33); }
/* a text note (k:'x'): a = the point it refers to, b = where the text sits; a thin line joins them. The same point twice = text without a line.
   The text is typed in a small field on the chart; an empty text removes the note */
function ocAddText(box,a,b){ box._pend=null; const A=box._A, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const d=ocSty({id:ocId(),fh:box._tf==='H'?'H':'',k:'x',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),c:OC_DRC[0],w:1,tx:''},'x'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDraw(box); ocTxtEdit(box,d,1); }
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
  const d=ocSty({id:ocId(),fh:box._tf==='H'?'H':'',k:'r',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,a.i,b.p),c:OC_DRC[0],w:1},'r'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocDraw(box); }
/* curve (k:'v'): a smooth arc from a to b through m (m = the point in the middle of the arc; the Bezier control point is worked out from it on the screen) */
function ocAddCurve(box,a,b){ box._pend=null; if(a.i===b.i&&a.p===b.p) return; const A=box._A, g=box._g, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const ya=ocYv(g,a.p), yb=ocYv(g,b.p), my=ocCrvY(a.i*g.cw,ya,b.i*g.cw,yb);
  const d=ocSty({id:ocId(),fh:box._tf==='H'?'H':'',k:'v',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),m:ocIdxPt(A,tfd,Math.round((a.i+b.i)/2),ocVy(g,Math.min(g.pt+g.ph,my))),c:OC_DRC[0],w:2},'v'); ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocDraw(box); }
const ocCrvY=(xa,ya,xb,yb)=>Math.max(ya,yb)+Math.max(10,Math.hypot(xb-xa,yb-ya)*.16);   /* the default bend: the middle of the arc a little under the lower end (a rounded bottom), as the preview shows it */
const ocCrv=(xa,ya,xm,ym,xb,yb)=>({cx:2*xm-(xa+xb)/2,cy:2*ym-(ya+yb)/2});
/* rectangle (k:'q'): a box between two corners, a thin border and a faint fill in the same colour */
function ocAddRect(box,a,b){ box._pend=null; if(a.i===b.i||a.p===b.p) return; const A=box._A, tfd=OC_TF[box._tf||'D'][1], L=OCDR[box._t]||(OCDR[box._t]=[]); if(L.length>=60) return;
  const fb=box._tool==='g', F=ocFibDef(), d=ocSty({id:ocId(),fh:box._tf==='H'?'H':'',k:'q',a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p),c:fb?'#787b86':OC_DRC[0],w:1,...(fb?{fb:1,lv:{...F.lv},tl:F.tl,ex:F.ex}:{})},fb?'g':'q');   /* fb: Fibonacci levels from a (the start of the move) to b (its end) */ ocSnap(box._t); L.push(d); box._sel=d.id; OCSELB=box; box._tool=''; box._hide=0; ocDrSave(); ocDraw(box); }
function ocPendDone(box,a,b){ if(box._tool==='q'||box._tool==='g'){ ocAddRect(box,a,b); return; } if(box._tool==='v'){ ocAddCurve(box,a,b); return; } if(box._tool==='r'){ ocAddRange(box,a,b); return; } if(box._tool==='x'){ ocAddText(box,a,b); return; } if(box._tool!=='m'){ ocAddLine(box,a,b); return; } const A=box._A, tfd=OC_TF[box._tf||'D'][1]; box._pend=null; box._tool=''; box._ms=(a.i===b.i&&a.p===b.p)?null:{a:ocIdxPt(A,tfd,a.i,a.p),b:ocIdxPt(A,tfd,b.i,b.p)}; }
function ocAddH(box,p,alert){ const D=ocData(box._t), L=OCDR[box._t]||(OCDR[box._t]=[]); if(!D.length||!(p>0)||L.length>=60) return null;
  const d={id:ocId(),fh:box._tf==='H'?'H':'',k:'h',a:{d:D[D.length-1].d,x:0,p:+(+p).toFixed(p>=1?2:4)},c:alert?OC_DRC[1]:OC_DRC[0]}; if(alert) d.s='d'; ocSty(d,alert?'a':'h'); if(alert){ ocArm(box._t,d); ocAskNote(); }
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
/* The glide after a flick follows the method of TradingView's Lightweight Charts (Apache License 2.0, (c) TradingView, Inc., https://github.com/tradingview/lightweight-charts):
   its figures and formulas, written again for this chart. The speed loses 0.3% every millisecond, and the place at each frame is computed from the time that passed
   (not summed frame by frame), so a late frame lands where it should. It ends when one bar of the way is left. v = bars per ms at the release */
const OC_KD=.997, OC_KL=Math.log(OC_KD);
function ocKin(box,v){ ocKinStop(box); const t0=performance.now(), o0=box._off||0, dur=Math.log(OC_KL/-Math.abs(v))/OC_KL; if(!(dur>0)) return;
  const step=now=>{ box._kin=0; if(!document.body.contains(box)) return; const t=Math.max(0,Math.min(now-t0,dur)), o=ocClamp(box,o0+v*(Math.pow(OC_KD,t)-1)/OC_KL), edge=t>0&&o===box._off;   /* edge: the end of the data stopped it */
    box._off=o; ocDraw(box); if(t<dur&&!edge) box._kin=requestAnimationFrame(step); }; box._kin=requestAnimationFrame(step); }
/* back to the last bar in 400ms at an even pace (scrollToRealTime in Lightweight Charts). It runs in the glide's frame slot, so a press, the wheel or a key stops it the same way;
   no animation for a reader who asked the system for less motion */
function ocToLast(box){ ocKinStop(box); const o0=box._off||0, t0=performance.now(); if(Math.abs(o0)<.5||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){ box._off=0; ocDraw(box); return; }
  const step=now=>{ box._kin=0; if(!document.body.contains(box)) return; const k=Math.max(0,Math.min(1,(now-t0)/400)); box._off=o0*(1-k); ocDraw(box); if(k<1) box._kin=requestAnimationFrame(step); }; ocDraw(box); box._kin=requestAnimationFrame(step); }
/* touch: after a long press the crosshair stays when the finger lifts (the "tracking mode" of Lightweight Charts): box._trk is on, a drag anywhere on the chart moves the
   crosshair by the finger's own movement (so the finger need not cover it), and a touch that does not move ends it. ocTrkOff = the chart is clean again */
function ocTrkOff(box){ if(!box) return; box._trk=0; box._hv=null; const c=box.firstElementChild, s=box.querySelector('.ocS'), x=s&&s.querySelector('.ocC'); if(c) c.classList.remove('hold'); if(x) x.style.display='none'; if(s) s.style.touchAction=(box._tool||box._sel)?'none':''; ocInfo(box); }
/* the speed of a flick at the release, in bars per ms (same source): up to the last three stretches of the drag (a point is kept every 15px), each capped at 7px per ms,
   a longer stretch counts more, and a stretch against the direction of the last one ends the count. No glide when the chart last moved more than 50ms before the release
   or slower than 0.2px per ms. s = [[time, offset in bars], ...], px = pixels per bar */
function ocKinV(s,now,px){ const n=s.length; if(n<2||now-s[n-1][0]>50) return 0; const cap=7/px, sp=i=>{ const v=(s[i][1]-s[i-1][1])/(s[i][0]-s[i-1][0]); return Math.sign(v)*Math.min(Math.abs(v),cap); }, v1=sp(n-1);
  let tot=0, acc=0; for(let i=n-1;i>=1&&i>=n-3;i--){ const v=sp(i); if(Math.sign(v)!==Math.sign(v1)) break; const d=s[i][1]-s[i-1][1]; tot+=d; acc+=d*v; }
  const v=tot?acc/tot:0; return Math.abs(v)<.2/px?0:v; }
/* undo for the lines and alerts of a symbol (this visit only): a copy of the list is kept before every add, delete and move */
const OCUN=[];
function ocSnap(t,v){ OCUN.push({t,v:v||JSON.stringify(OCDR[t]||[])}); if(OCUN.length>40) OCUN.shift(); }
function ocUndo(box){ const t=box._t; for(let i=OCUN.length-1;i>=0;i--) if(OCUN[i].t===t){ let L=[]; try{ L=JSON.parse(OCUN.splice(i,1)[0].v)||[]; }catch(_){} if(L.length) OCDR[t]=L; else delete OCDR[t]; box._sel=null; box._pend=null; ocDrSave(); ocAlRefresh(); ocEach(ocDraw); return true; } return false; }
/* the last colour, opacity, width and style chosen for a tool (trend line / horizontal line / alert) are what its next line starts with, on every symbol */
/* the text of a note (x) or a box (q): size ts, weight tb (1 = bold), position tp. Note: '' beside the point, away from the line; r / l / u / d = right, left, above, below the point.
   Box: two letters, row t / m / b and column l / c / r (default tl). Returns where to draw it and its box, for drawing and for grabbing */
const OC_TS=[8,10,11,12.5,14,16,18,20,22,24,28,32,40];
function ocTxAt(d,x0,y0,x1,y1,lf,one){ const fs=d.ts||12.5, tw=String(d.tx||'').length*fs*.58+8, tp=d.tp||'';
  let x,y,an;
  if(d.k==='q'){ const q=tp||'tl', L=Math.min(x0,x1), Rr=Math.max(x0,x1), T=Math.min(y0,y1), B=Math.max(y0,y1);
    an=q[1]==='l'?'start':q[1]==='r'?'end':'middle'; x=q[1]==='l'?L+6:q[1]==='r'?Rr-6:(L+Rr)/2; y=q[0]==='t'?T+fs+3:q[0]==='b'?B-6:(T+B)/2+fs*.36; }
  else { const k=tp||(one?'r':lf?'l':'r'); an=k==='l'?'end':k==='r'?'start':'middle'; x=k==='l'?x1-6:k==='r'?x1+(one&&!tp?0:6):x1; y=k==='u'?y1-8:k==='d'?y1+fs+5:y1+fs*.36; }
  const bx=an==='start'?x:an==='end'?x-tw:x-tw/2; return {x,y,an,fs,fw:d.tb?700:(d.k==='q'?600:500),bx,bw:tw,by:y-fs,bh:fs+4}; }
/* the lines shown on a chart: all of the symbol's, or on the hourly chart only those drawn there when the visitor switched the daily ones off (fh: 'H' = drawn on the hourly chart) */
/* Fibonacci: the levels a visitor can switch on, each with its own colour (lv: level -> colour, only the ones shown); tl: the dashed line between the
   two points; ex: extend the levels to the right (r), left (l) or both (b). A new Fibonacci takes the settings of the last one changed */
const OC_FIBL=[0,.236,.382,.5,.618,.786,1,1.272,1.618,2.618], OC_FIBD={lv:{'0.382':'#787b86','0.5':'#787b86','0.618':'#4caf50','0.786':'#787b86'},tl:1,ex:''};
const ocFibDef=()=>{ const f=OCPREF.fib; return f&&f.lv&&typeof f.lv==='object'?f:OC_FIBD; };
function ocFibPop(d){ const lv=d.lv||OC_FIBD.lv, col=l=>lv[String(l)]||(l===.618?'#4caf50':'#787b86');
  return `<div class="pfib" dir="ltr">${OC_FIBL.map(l=>`<label><input type="checkbox" data-ocfl="${l}"${lv[String(l)]?' checked':''}><bdi>${l}</bdi><input type="color" data-ocflc="${l}" value="${col(l)}" aria-label="צבע הרמה ${l}"></label>`).join('')}</div>
    <div class="pfo" dir="rtl"><label><input type="checkbox" data-ocftl${d.tl===0?'':' checked'}> קו מגמה</label><label>הארכה <select data-ocfex aria-label="הארכת הרמות">${[['','בלי'],['r','ימינה'],['l','שמאלה'],['b','לשני הצדדים']].map(([k,t])=>`<option value="${k}"${(d.ex||'')===k?' selected':''}>${t}</option>`).join('')}</select></label></div>`; }
const ocFibKeep=d=>{ OCPREF.fib={lv:{...(d.lv||OC_FIBD.lv)},tl:d.tl===0?0:1,ex:d.ex||''}; ocPrefSave(); };
document.addEventListener('change',e=>{ const t=e.target, ds=t.dataset||{}; if(ds.ocfl==null&&ds.ocflc==null&&ds.ocftl==null&&ds.ocfex==null) return; const box=ocBox(t), d=box&&(OCDR[box._t]||[]).find(x=>x.id===box._sel); if(!d||!d.fb) return;
  if(!d.lv) d.lv={...OC_FIBD.lv}; box._lock=0;
  if(ds.ocfl!=null){ const row=t.closest('label'), c=row&&row.querySelector('[data-ocflc]'); if(t.checked) d.lv[ds.ocfl]=c?c.value:'#787b86'; else delete d.lv[ds.ocfl]; }
  else if(ds.ocflc!=null){ if(d.lv[ds.ocflc]==null){ d.lv[ds.ocflc]=t.value; const k=t.closest('label').querySelector('[data-ocfl]'); if(k) k.checked=true; } else d.lv[ds.ocflc]=t.value; }
  else if(ds.ocftl!=null) d.tl=t.checked?1:0; else d.ex=t.value;
  ocFibKeep(d); ocDrSave(); ocDraw(box); });
document.addEventListener('input',e=>{ const t=e.target; if(!t.dataset||t.dataset.ocflc==null) return; const box=ocBox(t), d=box&&(OCDR[box._t]||[]).find(x=>x.id===box._sel); if(!d||!d.fb||!d.lv||d.lv[t.dataset.ocflc]==null) return; d.lv[t.dataset.ocflc]=t.value; box._lock=1; ocDraw(box); });   /* the colour follows the picker live; saved on change */
const ocDrL=box=>{ const L=OCDR[box._t]||[]; return box._tf==='H'&&OCPREF.dh===0?L.filter(d=>d.fh==='H'):L; };
function ocSty(d,k){ const y=(OCPREF.ds||{})[k]; if(y){ if(y.c) d.c=y.c; if(y.w) d.w=y.w; if(y.s) d.s=y.s; if(y.o&&y.o>=40) d.o=y.o; } return d; }   /* a very faint opacity is not carried over: a new line or alert must be visible */
function ocStyKeep(d){ if(!d) return; (OCPREF.ds||(OCPREF.ds={}))[d.k==='x'?'x':d.k==='p'?'p':d.k==='r'?'r':d.k==='v'?'v':d.k==='q'?(d.fb?'g':'q'):d.k==='t'?'t':d.al?'a':'h']={c:d.c,w:d.w,s:d.s,o:d.o}; ocPrefSave(); }
/* round price steps for the price axis (1 / 2 / 5 x a power of ten), about n of them */
function ocTicks(lo,hi,n){ const r=hi-lo; if(!(r>0)) return {v:[],dec:2}; const raw=r/n, pw=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/pw, st=(f<1.5?1:f<3.5?2:f<7.5?5:10)*pw, dec=st>=1?0:Math.min(4,Math.ceil(-Math.log10(st)-1e-9)), v=[];
  for(let x=Math.ceil(lo/st-1e-9)*st; x<=hi+st*1e-9; x+=st) v.push(+x.toFixed(6)); return {v,dec}; }
const OC_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/* calendar marks for the time axis: days, weeks, months or years by the zoom, at most cap of them. A mark sits on the first bar of its period, so it moves with the chart and never jumps */
function ocXTicks(A,V,nn,tf,cap){ const bpt=tf==='H'?[['d',1,7],['d',2,14],['w',1,35],['w',2,70],['m',1,147],['m',2,294]]:tf==='D'?[['b',1,1],['b',2,2],['w',1,5],['w',2,10],['m',1,21],['m',2,42],['m',3,63],['m',6,126],['m',12,252],['m',24,504],['m',60,1260]]:tf==='W'?[['b',1,1],['b',2,2],['m',1,4.35],['m',2,8.7],['m',3,13],['m',6,26],['m',12,52],['m',24,104],['m',60,260]]:[['m',1,1],['m',2,2],['m',3,3],['m',6,6],['m',12,12],['m',24,24],['m',60,60]];
  const lv=bpt.find(x=>nn/x[2]<=cap)||bpt[bpt.length-1], wk=d=>Math.floor((Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))/864e5+3)/7), T=[]; let lm='';   /* lm = the month of the previous mark: the first mark of a new month (or year) carries its name */
  V.forEach(x=>{ if(x.k<0||x.k>nn-1||x.a<1) return; const d=x.d, pd=A[x.a-1].d, ny=d.slice(0,4)!==pd.slice(0,4), nm=ny||d.slice(5,7)!==pd.slice(5,7), mo=+d.slice(0,4)*12+(+d.slice(5,7)-1);
    const ok=lv[0]==='d'?(d!==pd&&(lv[1]===1||+d.slice(8,10)%2===0)):lv[0]==='b'?x.a%lv[1]===0:lv[0]==='w'?(wk(d)!==wk(pd)&&wk(d)%lv[1]===0):(nm&&mo%lv[1]===0); if(!ok) return;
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
function ocHit(box,xx,yy,tol){ if(box._hide) return null; const g=box._g, A=box._A, tfd=OC_TF[box._tf||'D'][1], DR=ocDrL(box), Xi=i=>g.pl+g.cw*(i-g.s0+.5), Y=v=>ocYv(g,v);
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
    if(d.k==='x'){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p), one=xa===xb&&ya===yb, lf=!one&&xb<xa, T=ocTxAt(d,xa,ya,xb,yb,lf,one);   /* the text: grabbing it moves the text end (or the whole note when it has no line) */
      if((xx>=T.bx-4&&xx<=T.bx+T.bw+4&&yy>=T.by-tol/2&&yy<=T.by+T.bh+tol/2)||Math.hypot(xx-xb,yy-yb)<=tol+3) return {d,part:one?'m':'b'};
      if(one) continue; if(Math.hypot(xx-xa,yy-ya)<=tol+3) return {d,part:'a'};
      const dx=xb-xa, dy=yb-ya, l2=dx*dx+dy*dy||1, u=Math.max(0,Math.min(1,((xx-xa)*dx+(yy-ya)*dy)/l2)); if(Math.hypot(xx-(xa+u*dx),yy-(ya+u*dy))<=tol) return {d,part:'m'}; continue; }
    const x1=Xi(ocPtIdx(A,tfd,d.a)), y1=Y(d.a.p), x2=Xi(ocPtIdx(A,tfd,d.b)), y2=Y(d.b.p);
    if(Math.hypot(xx-x1,yy-y1)<=tol+3) return {d,part:'a'}; if(Math.hypot(xx-x2,yy-y2)<=tol+3) return {d,part:'b'};
    const dx=x2-x1, dy=y2-y1, l2=dx*dx+dy*dy||1; let u=((xx-x1)*dx+(yy-y1)*dy)/l2; u=Math.max(d.ext&&x2<x1?-1e6:0,Math.min(d.ext&&x2>=x1?1e6:1,u));
    if(Math.hypot(xx-(x1+u*dx),yy-(y1+u*dy))<=tol) return {d,part:'m'}; }
  return null; }
document.addEventListener('wheel',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg) return; e.preventDefault();
  const box=ocBox(svg), g=box&&box._g; if(!g||!box._L) return; ocKinStop(box); const q=ocZone(svg,e,g), f=Math.max(0,Math.min(1,(q.xx-g.pl)/(g.W-g.pl-g.pr))), pv=ocVy(g,Math.max(g.pt,Math.min(g.pt+g.ph,q.yy)));
  /* one feel for a mouse wheel and a trackpad: the zoom follows the size of the scroll, up to a tenth of the bar width per event (a trackpad sends many small steps; a wheel a few big ones),
     a sideways swipe (or Shift + wheel) moves the chart in time, and a trackpad pinch (Ctrl + wheel) zooms a little faster */
  const u=e.deltaMode===1?16:e.deltaMode===2?400:1, dx=(e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX)*u, dy=(e.shiftKey?0:e.deltaY)*u;
  if(Math.abs(dx)>Math.abs(dy)&&q.z!=='y'){ const r=svg.getBoundingClientRect(), pxb=Math.max(.5,r.width/g.W*g.cw); box._off=ocClamp(box,(box._off||0)-dx/pxb); ocReq(box); return; }
  if(!dy) return; const dz=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?120:1), k=e.ctrlKey?Math.exp(Math.max(-.35,Math.min(.35,dy*.01))):1/(1-Math.sign(dz)*Math.min(1,Math.abs(dz)/100)/10);   /* a full notch changes the width of a bar by a tenth (the step of Lightweight Charts); a trackpad pinch zooms by its own size */
  if(q.z==='y'){ ocZoomY(box,pv,k); ocDraw(box); } else { box._zf=(box._zf||1)*k; const nn=box._n*box._zf; if(Math.round(nn)!==box._n){ ocZoomX(box,f,box._zf); box._zf=1; } ocReq(box); } },{passive:false});
/* Space held = move the chart, whatever drawing tool is on (as in TradingView). Not while typing, and only with a chart on the page */
let OCSPC=0, OCSPT=0, OCSPM=0;   /* OCSPT: when Space went down; OCSPM: the pointer was used while it was held (a move of the chart, not a tap) */
document.addEventListener('pointerdown',()=>{ if(OCSPC) OCSPM=1; },true);
document.addEventListener('keydown',e=>{ if(e.code!=='Space'||e.ctrlKey||e.metaKey||e.altKey) return; const t=e.target; if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||(t.tagName==='BUTTON'&&!t.closest('.ocbox')))) return;   /* a focused chart button (the tool just picked) does not take the Space */
  const b=OCHB&&document.body.contains(OCHB)?OCHB:document.querySelector('.ocbox.full'); if(!b||!b._g) return; e.preventDefault(); if(!OCSPC){ OCSPC=1; OCSPT=performance.now(); OCSPM=0; document.documentElement.classList.add('ocspc'); } },true);
const ocSpcOff=()=>{ if(OCSPC){ OCSPC=0; document.documentElement.classList.remove('ocspc'); } };
document.addEventListener('keyup',e=>{ if(e.code==='Space'&&OCSPC){ e.preventDefault(); const tap=!OCSPM&&performance.now()-OCSPT<300; ocSpcOff(); if(tap) ocLsKey(e.shiftKey?-1:1); } },true); window.addEventListener('blur',ocSpcOff);
document.addEventListener('pointerdown',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg||(e.pointerType==='mouse'&&e.button!==0)) return; const box=ocBox(svg), g=box&&box._g; if(!g) return;
  const q=ocZone(svg,e,g), touch=e.pointerType==='touch'; box._pop=''; box._lock=0; ocKinStop(box);
  if(touch&&box._trk){ if(!box._hv||box._tool) ocTrkOff(box); else if(q.z==='b'){ OCD={box,svg,mode:'trk',x:e.clientX,y:e.clientY,hx:box._hv.xx,hy:box._hv.yy,touch:true}; try{ svg.setPointerCapture(e.pointerId); }catch(_){} return; } }   /* the axes still scale the chart */
  if(box._ms&&!box._pend){ box._ms=null; ocReq(box); }   /* the next click clears the measurement */
  if(q.z==='b'&&!box._tool&&!touch&&e.shiftKey) box._tool='m';   /* Shift + drag = measure */
  if(q.z==='b'&&box._tool&&!OCSPC){   /* a drawing tool is on: the click places a point instead of moving the chart (holding Space moves the chart with any tool) */
    if(box._tool==='b'){ ocBrStart(box,svg,e,q); ocDraw(box); return; }
    const pt=ocPt(box,q.xx,q.yy,!(box._tool==='x'&&box._pend));
    if(box._tool==='t'||box._tool==='m'||box._tool==='x'||box._tool==='r'||box._tool==='v'||box._tool==='q'||box._tool==='g'){ if(!box._pend){ box._pend={a:pt,cur:pt,x:e.clientX,y:e.clientY,down:1}; OCPEND=box; try{ svg.setPointerCapture(e.pointerId); }catch(_){} } else ocPendDone(box,box._pend.a,pt); }
    else ocAddH(box,pt.p,box._tool==='a');
    ocDraw(box); return; }
  if(q.z==='b'){ const h=ocHit(box,q.xx,q.yy,touch?14:7);   /* a click on a line selects it and starts dragging it (an end, or the whole line) */
    if(h&&h.d.k==='x'){ const now=Date.now(), c=box._xc; box._xc={id:h.d.id,t:now};   /* a second press on the same note within a moment (double click / double tap) opens its text */
      if(c&&c.id===h.d.id&&now-c.t<450){ box._xc=null; box._sel=h.d.id; OCSELB=box; ocDraw(box); ocTxtEdit(box,h.d); return; } }
    if(h){ const A=box._A, tfd=OC_TF[box._tf||'D'][1]; box._sel=h.d.id; OCSELB=box;
      OCD={box,svg,mode:'dr',snap:JSON.stringify(OCDR[box._t]||[]),d:h.d,part:h.part,x:e.clientX,y:e.clientY,p0:ocPt(box,q.xx,q.yy,false),a0:{...h.d.a},b0:h.d.b?{...h.d.b}:null,m0:h.d.m?{...h.d.m}:null,ia:ocPtIdx(A,tfd,h.d.a),ib:h.d.b?ocPtIdx(A,tfd,h.d.b):0,im:h.d.m?ocPtIdx(A,tfd,h.d.m):0};
      try{ svg.setPointerCapture(e.pointerId); }catch(_){} ocDraw(box); return; }
    if(box._sel){ box._sel=null; ocDraw(box); } }
  OCD={box,svg,mode:'pan',x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,z:q.z,off:box._off||0,n:box._n,lo:g.lo,hi:g.hi,hold:0,free:!touch||!!box._full,man:!!box._y,touch,lock:touch&&!box._full&&q.z==='b'?'':'h'}; try{ svg.setPointerCapture(e.pointerId); }catch(_){}
  /* mouse, and a finger in full screen: dragging the chart body moves it in time, and in price too once the price scale is manual (an automatic scale keeps fitting the bars on screen, as in TradingView).
     A finger in the page: a drag pans the time axis and the page still scrolls vertically.
     Touch, press and hold without moving: the crosshair takes over, and the drag then reads the bars' figures without moving the chart */
  if(q.z==='b'){ svg.style.cursor='grabbing'; if(touch) OCD.t=setTimeout(()=>{ if(!OCD||OCD.mode!=='pan'||OCD.mv) return; OCD.hold=1; box._trk=1; svg.style.touchAction='none'; box.firstElementChild.classList.add('hold'); { const r=svg.getBoundingClientRect(), g=box._g; if(g){ box._hv={xx:(OCD.lx-r.left)/r.width*g.W,yy:(OCD.ly-r.top)/r.height*g.H}; ocCross(box); } }   /* the crosshair appears where the finger rests */ try{ navigator.vibrate&&navigator.vibrate(15); }catch(_){} },350); } });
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
  if(OCD.mode==='trk'){ if(!OCD.mv){ if(Math.hypot(e.clientX-OCD.x,e.clientY-OCD.y)<5) return; OCD.mv=1; OCD.x=e.clientX; OCD.y=e.clientY; return; }   /* under 5px it is still a tap */
    box._hv={xx:Math.max(g.pl,Math.min(g.W-g.pr,OCD.hx+(e.clientX-OCD.x)/r.width*g.W)),yy:Math.max(g.pt,Math.min(g.H-g.pb,OCD.hy+(e.clientY-OCD.y)/r.height*g.H))}; ocCross(box); return; }
  OCD.lx=e.clientX; OCD.ly=e.clientY;
  if(!OCD.hold&&OCD.t&&Math.hypot(e.clientX-OCD.x,e.clientY-OCD.y)>6){ clearTimeout(OCD.t); OCD.t=0; }
  if(OCD.hold){ box._hv={xx:(e.clientX-r.left)/r.width*g.W,yy:(e.clientY-r.top)/r.height*g.H}; ocCross(box); return; }
  /* a finger in the page: the first few pixels decide. Mostly sideways = the chart (and from then on the page does not scroll, so a slightly diagonal swipe keeps moving the chart); mostly up / down = the page scrolls and the chart lets go */
  if(OCD.touch&&!OCD.lock){ const ax=Math.abs(e.clientX-OCD.x), ay=Math.abs(e.clientY-OCD.y); if(Math.max(ax,ay)<7) return;
    if(ax>ay*1.15) OCD.lock='h'; else { clearTimeout(OCD.t); OCD.svg.style.cursor=''; OCD=null; return; } }
  const dx=e.clientX-OCD.x, dy=(e.clientY-OCD.y)/r.height*g.H;
  if(OCD.z==='y'){ const k=Math.exp(dy/200); if(g.lg){ const c=(Math.log(OCD.lo)+Math.log(OCD.hi))/2, h=(Math.log(OCD.hi)-Math.log(OCD.lo))/2*k; box._y=[Math.exp(c-h),Math.exp(c+h)]; } else { const c=(OCD.lo+OCD.hi)/2, h=(OCD.hi-OCD.lo)/2*k; box._y=[c-h,c+h]; } }
  else if(OCD.z==='x'){ const R=r.left+(g.W-g.pr)/g.W*r.width, a=Math.max(24,R-OCD.x), c=Math.max(24,R-e.clientX), nn=Math.max(box._min||15,Math.min(ocMaxN(box._L,box),OCD.n*a/c)); box._n=nn; box._off=ocClamp(box,OCD.off); box._uz=1; }   /* the date under the pointer follows it: the bars widen by the ratio of the distances from the right edge */
  else { if(!OCD.mv){ if(Math.hypot(dx,e.clientY-OCD.y)<3) return; OCD.mv=1; OCD.x=e.clientX; OCD.y=e.clientY; OCD.vs=[[e.timeStamp,box._off||0]]; return; }   /* the drag starts from where the pointer is now, so the chart does not jump by the first pixels */
      OCD.px=px; box._off=ocClamp(box,OCD.off+dx/px); { const v=OCD.vs, z=v[v.length-1]; if(z[0]===e.timeStamp) z[1]=box._off; else if(Math.abs(box._off-z[1])*px>=15){ v.push([e.timeStamp,box._off]); if(v.length>4) v.shift(); } }   /* the points the glide's speed is read from */
      if(OCD.free&&OCD.man){   /* the price moves with the drag only when its scale is manual; an automatic scale keeps fitting the bars on screen */ if(g.lg){ const d=Math.exp(dy/g.ph*Math.log(OCD.hi/OCD.lo)); box._y=[OCD.lo*d,OCD.hi*d]; } else { const d=dy/g.ph*(OCD.hi-OCD.lo); box._y=[OCD.lo+d,OCD.hi+d]; } } }
  ocReq(box); });
const ocEnd=e=>{
  if(OCBR){ const b=OCBR; OCBR=null; ocBrEnd(b); }
  if(OCPEND){ const b=OCPEND, p=b._pend; if(p&&p.down){ p.down=0; if(e&&e.type==='pointerup'&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>8){ ocPendDone(b,p.a,p.cur); ocDraw(b); } } if(!b._pend) OCPEND=null; }   /* press, drag, release = a line; a short click waits for the second click */
  if(OCD){ clearTimeout(OCD.t); OCD.svg.style.cursor=''; const b=OCD.box, c=b.firstElementChild; if(OCD.mode==='trk'&&!OCD.mv&&e&&e.type==='pointerup') ocTrkOff(b); if(c&&!b._trk) c.classList.remove('hold');
    if(OCD.mode==='dr'&&OCD.mv){ const d=OCD.d; ocSnap(b._t,OCD.snap); if(d.al&&d.al.on) ocArm(b._t,d); ocDrSave(); ocAlRefresh(); }
    if(b._rq) ocDraw(b);
    /* a flick: the chart keeps moving. Only when the pointer was still moving at the release (a stop before letting go = no glide) */
    if(OCD.mode==='pan'&&OCD.z==='b'&&OCD.mv&&!OCD.hold&&!PIN&&e&&e.type==='pointerup'&&OCD.vs&&OCD.px>0){ const v=ocKinV(OCD.vs,e.timeStamp,OCD.px); if(v) ocKin(b,v); }
    OCD=null; } };
document.addEventListener('pointerup',ocEnd); document.addEventListener('pointercancel',ocEnd);
document.addEventListener('touchmove',e=>{ if((OCD&&(OCD.hold||OCD.mode==='dr'||OCD.mode==='trk'||(OCD.mode==='pan'&&OCD.touch&&OCD.lock==='h')))||PIN||OCPEND||OCBR) e.preventDefault(); },{passive:false});   /* the chart owns the gesture: no page scroll under it */
document.addEventListener('dblclick',e=>{ const svg=e.target.closest&&e.target.closest('.ocS'); if(!svg) return; const box=ocBox(svg), g=box&&box._g; if(!g) return; const q=ocZone(svg,e,g); if(q.z==='y'){ box._y=null; ocDraw(box); return; }
  { const hx=!box._tool&&ocHit(box,q.xx,q.yy,7); if(hx&&hx.d.k==='x'){ box._sel=hx.d.id; OCSELB=box; ocTxtEdit(box,hx.d); return; } }
  if(box._tool||ocHit(box,q.xx,q.yy,7)) return; box._y=null; ocToLast(box); });   /* double click on the chart: back to the latest bar with an automatic price scale */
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
/* in the quick-view window the chart takes the height the window leaves: the time axis and the volume are never cut off and no empty band is left under it (240 to 760px) */
function ocFitQv(svg,h){ try{ const q=svg.closest('.qvb'); if(!q) return h; const top=svg.getBoundingClientRect().top-q.getBoundingClientRect().top+q.scrollTop, cs=getComputedStyle(q);
  const d=svg.closest('.ocd'), w=svg.closest('.ocw'), tail=d&&w?Math.max(0,d.getBoundingClientRect().bottom-w.getBoundingClientRect().bottom):60;   /* what sits under the chart inside its box: the range buttons, the note, the box's own padding */
  return Math.max(240,Math.min(760,Math.round(q.clientHeight-parseFloat(cs.paddingBottom||0)-top-tail-6))); }catch(e){ return h; } }
function ocDraw(box){ const svg=box.querySelector('.ocS'), t=box._t; if(box._rq){ cancelAnimationFrame(box._rq); box._rq=0; } if(!svg||!OC[t]) return;
  if(box._tf==='H'&&!OCHR[t]){ const k=OC_TF.H[1]; box._tf='D'; box._n=Math.max(15,Math.round((box._n||441)*k)); box._off=(box._off||0)*k; box._uz=1; if(OCHR[t]!==false) ocHourWant(box); }   /* the hourly bars of this symbol are not here yet (a new symbol, a new visit): daily until they arrive */
  const tf=box._tf||'D', TF=OC_TF[tf], tfd=TF[1], A=ocBars(box), L=A.length, mn=Math.min(TF[2],L), cv=!!OCPREF.v, line=OCPREF.ty==='l', ohlc=OCPREF.ty==='b';
  const nn=Math.max(mn,Math.min(ocMaxN(L,box),box._n||63)); box._n=nn;   /* the number of bars on screen may be fractional: zoom is continuous, not bar by bar */ box._L=L; box._min=mn; box._off=ocClamp(box,box._off||0); box._A=A;
  if(box._mv) box._uz=0; else if(box._uz||OCPREF.tf!==tf){ if(box._uz) OCPREF.n=Math.round(Math.min(nn,L)); OCPREF.tf=tf; box._uz=0; ocPrefSave(); }   /* the zoom and the bar size carry over to the next chart */
  box.querySelectorAll('[data-octf]').forEach(b=>b.classList.toggle('on',b.dataset.octf===tf)); box.querySelectorAll('[data-octy]').forEach(b=>b.classList.toggle('on',b.dataset.octy===(OCPREF.ty==='l'||OCPREF.ty==='b'?OCPREF.ty:'c')));
  box.querySelectorAll('[data-octool]').forEach(b=>b.classList.toggle('on',b.dataset.octool===(box._tool||'')));
  const DRA=ocDrL(box), Q=s=>box.querySelector(s), au=Q('[data-ocau]'), nw=Q('[data-ocnow]'), bg=Q('[data-ocbig]'), hd=Q('[data-ochide]'), da=Q('[data-ocdelall]'), ac=Q('.alc');
  if(au) au.classList.toggle('on',!box._y); if(nw) nw.style.display=Math.abs(box._off||0)>.5?'':'none'; if(bg) bg.classList.toggle('on',!!box._big);
  { const bfl=Q('.ocbfx'), bfb=Q('[data-ocbf]'); if(bfl) bfl.hidden=box._tool!=='b'; if(bfb) bfb.checked=!!OCPREF.bf; }   /* the brush's option, shown on the chart while the brush is the tool */
  { const lgb=Q('[data-oclg]'), mgb=Q('[data-ocmg]'), cmb=Q('[data-occmp]'); if(lgb){ lgb.classList.toggle('on',!!OCPREF.lg); lgb.setAttribute('aria-pressed',OCPREF.lg?'true':'false'); } if(mgb){ mgb.classList.toggle('on',!!OCPREF.mg); mgb.setAttribute('aria-pressed',OCPREF.mg?'true':'false'); } if(cmb) cmb.classList.toggle('cmon',!!OCPREF.cmp&&OCPREF.cmp!==t);
    box.querySelectorAll('[data-ocrg]').forEach(b=>{ const v=b.dataset.ocrg, n=v==='all'?L:Math.max(mn,Math.min(L,Math.ceil(+v/tfd))); b.classList.toggle('on',Math.abs(nn-n)<.5&&Math.abs(box._off||0)<.5&&(v==='all'||n<L)); }); }
  if(hd){ hd.classList.toggle('on',!!box._hide); hd.disabled=!DRA.length; } if(da) da.disabled=!DRA.length; const un=Q('[data-ocundo]'); if(un) un.disabled=!OCUN.some(u=>u.t===t); if(ac) ac.textContent=DRA.filter(d=>d.al&&d.al.on).length||'';
  svg.style.touchAction=(box._tool||box._sel||box._trk)?'none':'';
  const s0=L-nn-box._off, V=[];   /* the offset is fractional, so the chart moves smoothly and not bar by bar */
  for(let a=Math.max(0,Math.ceil(s0-1)); a<=Math.min(L-1,Math.floor(s0+nn)); a++){ const x=A[a]; V.push({d:x.d,tm:x.tm,o:x.o,h:x.h,l:x.l,c:x.c,v:x.v,k:a-s0,a}); } if(!V.length) return; box._V=V;
  /* sharpness: every straight edge (candles, wicks, volume, grid, price lines) is put on the screen's own pixel grid. DPR = device pixels per CSS pixel;
     ox / oy = where the drawing starts inside a device pixel (the chart can sit at a fractional position on the page); the drawing's width is the exact width on screen,
     so one unit is one CSS pixel. SN = the centre of a line n device pixels thick, SX / SY = an edge, both on the grid */
  const r0=svg.getBoundingClientRect(), DPR=Math.max(1,Math.min(4,window.devicePixelRatio||1)), cw0=svg.clientWidth||0, exact=cw0>0&&Math.abs(r0.width-cw0)<1, fr=v=>v-Math.floor(v+1e-6),
    ox=exact?fr(r0.left*DPR)/DPR:0, oy=exact?fr(r0.top*DPR)/DPR:0, SN=(v,o,n)=>(Math.round((v+o)*DPR-n/2)+n/2)/DPR-o, SX=v=>Math.round((v+ox)*DPR)/DPR-ox, SY=v=>Math.round((v+oy)*DPR)/DPR-oy,
    F=v=>+v.toFixed(3), N1=Math.max(1,Math.round(DPR)), GN=Math.max(1,Math.round(DPR*.6)), CE=' shape-rendering="crispEdges"';
  const full=!!box._full||!!box._mv, W=Math.max(260,exact?+r0.width.toFixed(2):Math.round(cw0||box.clientWidth||680)), sm=W<520, TB=full?null:box.querySelector('.oct'), tbh=TB&&TB.lastElementChild&&TB.offsetWidth<80?Math.ceil(TB.lastElementChild.getBoundingClientRect().bottom-TB.getBoundingClientRect().top):0,   /* the tools column beside the chart: the chart is never shorter than it (no empty band under the time axis) */
    H0=Math.max(tbh,ocFitQv(svg,sm?330:Math.round(Math.min(460,W*.53)))), H=full?Math.max(170,svg.parentElement.clientHeight):box._big?Math.max(H0,Math.min(780,Math.round(innerHeight*.78))):H0, pl=sm?4:8, pr=sm?46:54, pt=10, pb=22, vh=full?Math.max(36,Math.round(H*.15)):sm?52:Math.round(H*.16), ph=H-pt-pb-(cv?vh+8:0);   /* full screen: the height the screen leaves */
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.style.height=H+'px';
  { const bw=box.clientWidth, wd=bw>=1000&&!box._mv&&!(box._wdNo>=bw); if(wd!==box.classList.contains('wd')){ box.classList.toggle('wd',wd); const tv=wd&&box.querySelector('.tvb'); if(tv&&tv.scrollWidth>tv.clientWidth+1){ box._wdNo=bw; box.classList.remove('wd'); } } }   /* a word beside each icon of the top bar, only while the bar still fits in one row */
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
  const cw=(W-pl-pr)/nn, X=i=>pl+cw*(i+.5), Xi=i=>pl+cw*(i-s0+.5), Y=LG?v=>pt+(lhi-Math.log(v>0?v:lo))/(lhi-llo)*ph:v=>pt+(hi-v)/(hi-lo)*ph, UP=/^#[0-9a-f]{6}$/i.test(OCPREF.cu||'')?OCPREF.cu:'#2ea463', DN=/^#[0-9a-f]{6}$/i.test(OCPREF.cd||'')?OCPREF.cd:'#ef4444', CO=+OCPREF.co>=10&&+OCPREF.co<100?` fill-opacity="${(+OCPREF.co/100).toFixed(2)}"`:'', R=v=>v.toFixed(2);
  box._g={W,H,pl,pr,pt,pb,ph,cw,lo,hi,s0,vh:0,vmx:0,lg:LG,dpr:DPR,ox,oy,gn:GN,ex:exact};
  /* look: background colour, watermark, horizontal / vertical grid lines (the visitor's choice); the text and grid colours follow a light or a dark background */
  /* the quick-view window is one surface in the site's own colour: the background the reader chose for the chart applies on the stock page and in full screen, not inside the window (a black chart in a dark-grey window, or the whole window turned black, both read as too heavy) */
  const BG=box.classList.contains('qvoc')&&!box._full?'':OCPREF.bg||'', dark=BG?ocLum(BG)<.55:!document.documentElement.classList.contains('light'), GR=dark?'#24272e':'#e3e6eb', TX=dark?'#7d8590':'#5b6470', INK=dark?'#e6edf3':'#111827';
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
  { const ax=OCPREF.ax; if(ax&&ax.on&&!line){ const av=ocAxVals(A,ax.a,ax.m); let dd='';   /* a dot over every bar whose high was at least `x` ATRs above its average */
      V.forEach(x=>{ const v=av[x.a]; if(v&&v[3]>=ax.x&&x.k>=0&&x.k<=nn-1) dd+=`<circle cx="${R(X(x.k))}" cy="${R(Math.max(pt+4,Y(x.h)-7))}" r="${cw<5?1.6:2.4}"/>`; });
      if(dd) o+=`<g class="ocax" fill="#f5b942">${dd}</g>`; } }
  if(vm){ let d=''; V.forEach(x=>{ const v=vm[x.a]; if(v!=null) d+=(d?'L':'M')+R(X(x.k))+' '+R(H-pb-v*m/mv*vh); }); if(d) o+=`<path d="${d}" fill="none" stroke="${OCPREF.vma.c}" stroke-width="1.3" stroke-linejoin="round"/>`; }
  if(line) o+=`<path d="${lp1}" fill="none" stroke="${/^#[0-9a-f]{6}$/i.test(OCPREF.lc||'')?OCPREF.lc:INK}" stroke-width="${Math.max(.5,Math.min(8,+OCPREF.lw||1.7))}" stroke-linejoin="round" stroke-linecap="round"/>`;
  else if(ohlc){ const bwid=F(OW/DPR), hx=c=>/^#[0-9a-f]{6}$/i.test(c||''), BU=hx(OCPREF.bu)?OCPREF.bu:UP, BDC=hx(OCPREF.bd)?OCPREF.bd:DN; if(wu) o+=`<path class="cu" d="${wu}" fill="none" stroke="${BU}" stroke-width="${bwid}"${CE}/>`; if(wd) o+=`<path class="cd" d="${wd}" fill="none" stroke="${BDC}" stroke-width="${bwid}"${CE}/>`; }
  else { if(wu) o+=`<path d="${wu}" fill="${UP}"${CE}/><path class="cu" d="${pu}" fill="${UP}"${CO}${CE}/>`; if(wd) o+=`<path d="${wd}" fill="${DN}"${CE}/><path class="cd" d="${pd}" fill="${DN}"${CO}${CE}/>`; }
  MAS.forEach(m=>{ let d=''; V.forEach(x=>{ const v=m.v[x.a]; if(v!=null) d+=(d?'L':'M')+R(X(x.k))+' '+R(Y(v)); }); if(d) o+=`<path class="ma" d="${d}" fill="none" stroke="${m.c}" stroke-opacity="${m.o/100}" stroke-width="${m.w}" stroke-linejoin="round" stroke-linecap="round"/>`; });
  if(CM){ let d=''; CM.P.forEach(([k,v])=>{ d+=(d?'L':'M')+R(X(k))+' '+R(Y(v)); }); o+=`<path class="cmp" d="${d}" fill="none" stroke="${OC_CMC}" stroke-width="1.6" stroke-linejoin="round"/>`; }
  /* report days: an "E" at the bottom of the chart on each past report candle (the session that reacted: "ed" in s/T.json), hollow for the next report (the calendar) */
  { const det=SDET[t]; if(!det&&!OCEQ[t]){ OCEQ[t]=1; try{ if(stockIndex()[t]) loadDet(t).then(()=>{ if(box._t===t) ocReq(box); }); }catch(e){} }
    const ey=H-pb-9, EC='#3b82f6', em=(x,fut,tip)=>{ if(x<pl+7||x>W-pr-7) return; o+=`<g class="oce"><title>${esc(tip)}</title><circle cx="${R(x)}" cy="${ey}" r="7" fill="${fut?(BG||(dark?'#0c0d10':'#fff')):EC}" stroke="${EC}" stroke-width="1.2"/><text x="${R(x)}" y="${R(ey+3.2)}" font-size="9" font-weight="700" text-anchor="middle" fill="${fut?EC:'#fff'}">E</text></g>`; };
    if(det&&cw*63/tfd>=14) (det.ed||[]).forEach((d,k)=>{ if(d<A[0].d||d>A[L-1].d) return; const q=(det.eh||[])[k], x=Xi(ocIdxOf(A,d)), di=ocIdxOf(D,d), rc=di>0&&D[di].d===d?(D[di].c/D[di-1].c-1)*100:null;   /* rc: the close of the session that reacted against the close before it (daily bars, whatever the bar size on screen) */
      em(x,0,'דוח רבעוני '+dm(d)+'.'+d.slice(2,4)+(q&&q.q?' · '+q.q:'')+(rc!=null?' · תגובת המניה '+(rc>=0?'+':'')+rc.toFixed(1)+'%':''));
      if(rc!=null&&OCPREF.eg!==0&&cw*63/tfd>=38&&x>=pl+16&&x<=W-pr-16) o+=`<text x="${R(x)}" y="${ey-11}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${rc>=0?UP:DN}" paint-order="stroke" stroke="${BG||(dark?'#0c0d10':'#fff')}" stroke-width="2.5">${(rc>=0?'+':'')+rc.toFixed(rc>=10||rc<=-10?0:1)}%</text>`; });   /* zoomed far out the marks would touch: not drawn */
    const nx=det&&det.e; if(nx&&nx.d&&nx.d>dl.d){ let n=0; const x=new Date(dl.d+'T12:00:00Z'); for(let g=0;g<200;g++){ x.setUTCDate(x.getUTCDate()+1); const sd=x.toISOString().slice(0,10); if(sd>nx.d) break; const w=x.getUTCDay(); if(w&&w<6&&!NYSE_OFF.includes(sd)) n++; }   /* trading days from the last bar to the report */
      if(n&&n<130) em(Xi(L-1+n/tfd),1,'הדוח הבא '+dm(nx.d)+(nx.est?' (משוער)':'')); } }
  /* the visitor's condition (ocScan): a small amber triangle over each bar where it held */
  if(OCPREF.sc&&OCPREF.sc.on&&cw*(tf==='H'?7:1)>=2){ const R0=ocScan(t); if(R0&&R0.m.length){ const seen={};
      R0.m.forEach(d=>{ if(d<A[0].d||d>A[L-1].d) return; const i=ocIdxOf(A,d); if(seen[i]) return; seen[i]=1; const x=Xi(i); if(x<pl+3||x>W-pr-3) return; const y=Math.max(pt+6,Y(A[i].h)-7);
        o+=`<path d="M${R(x-3.6)} ${R(y-5)}L${R(x+3.6)} ${R(y-5)}L${R(x)} ${R(y)}Z" fill="#f59e0b" stroke="${BG||(dark?'#0c0d10':'#fff')}" stroke-width=".8"><title>התנאי התקיים · ${dm(d)}.${d.slice(2,4)}</title></path>`; }); } }
  /* news days: a small dot under the candle of each day that has a news item tagged with this stock. A click opens that day's items in the news window */
  if(OCPREF.nm!==0&&cw*(tf==='H'?7:1)>=3.2){ const M=ocNmMap(t), by={}; if(M.size){ M.forEach((n,d)=>{ if(d<A[0].d||d>A[L-1].d) return; const i=ocIdxOf(A,d); (by[i]=by[i]||[]).push(d); });
      Object.keys(by).forEach(k=>{ const i=+k, x=Xi(i); if(x<pl+4||x>W-pr-4) return; const ds=by[k], n=ds.reduce((a,d)=>a+M.get(d),0), y=Math.min(Y(A[i].l)+10,H-pb-24);
        o+=`<g class="ocnm" data-d="${ds.join(',')}"><title>${n===1?'ידיעה אחת':n+' ידיעות'} · ${dm(ds[ds.length-1])}. לחיצה פותחת</title><circle cx="${R(x)}" cy="${R(y)}" r="7" fill="transparent"/><circle cx="${R(x)}" cy="${R(y)}" r="${n>1?3.4:2.8}" fill="#a78bfa" stroke="${BG||(dark?'#0c0d10':'#fff')}" stroke-width="1"/></g>`; }); } }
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
    else if(d.k==='q'&&d.fb){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p), ex=d.ex||'', x0=ex==='l'||ex==='b'?pl:Math.min(xa,xb), x1=ex==='r'||ex==='b'?W-pr:Math.max(xa,xb), dp=d.b.p-d.a.p, pv=l=>d.b.p-dp*l, LV=d.lv||OC_FIBD.lv;   /* level 0 at the end of the move, 100% at its start, as in TradingView */
      if(d.tl!==0) o+=`<line x1="${R(xa)}" y1="${R(ya)}" x2="${R(xb)}" y2="${R(yb)}" stroke="${col}" stroke-width="1" stroke-opacity="${(op*.8).toFixed(2)}" stroke-dasharray="4 4"/>`;
      Object.keys(LV).map(Number).sort((a,b)=>a-b).forEach(l=>{ const p=pv(l), y=+R(Y(p)), c=LV[String(l)], tx=`${(l*100).toFixed(2)}% (${ocP(p)})`, tw=tx.length*5.6, rt=x1+6+tw<=W-pr;   /* the label after the line's right end, or before its left end when there is no room */
        o+=`<line class="dr" x1="${R(x0)}" x2="${R(x1)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/><text x="${R(rt?x1+6:x0-6)}" y="${y+3.5}" font-size="10.5" text-anchor="${rt?'start':'end'}" fill="${c}" fill-opacity="${op}" direction="ltr" stroke="${BG||'#0c0d10'}" stroke-width="2.5" paint-order="stroke">${tx}</text>`; });
      if(sel){ o+=hdl(xa,ya,col)+hdl(xb,yb,col); } }
    else if(d.k==='q'){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p);
      const x0=Math.min(xa,xb), y0=Math.min(ya,yb), xm=(xa+xb)/2, ym=(ya+yb)/2, fo=d.f==='none'?0:(d.fo==null?14:d.fo)/100;
      o+=`<rect class="dr" x="${R(x0)}" y="${R(y0)}" width="${R(Math.abs(xb-xa))}" height="${R(Math.abs(yb-ya))}" fill="${d.f&&d.f!=='none'&&d.f!=='H'?d.f:col}" fill-opacity="${(op*fo).toFixed(3)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/>`;
      if(d.tx){ const T=ocTxAt(d,xa,ya,xb,yb); o+=`<text class="drx" x="${R(T.x)}" y="${R(T.y)}" font-size="${T.fs}" font-weight="${T.fw}" text-anchor="${T.an}" fill="${col}" fill-opacity="${op}" direction="ltr" stroke="${BG||'#0c0d10'}" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${esc(d.tx)}</text>`; }
      if(sel){ o+=hdl(xa,ya,col)+hdl(xb,yb,col)+hdl(xa,yb,col)+hdl(xb,ya,col)+hdl(xa,ym,col)+hdl(xb,ym,col)+hdl(xm,ya,col)+hdl(xm,yb,col); } }
    else if(d.k==='v'&&d.m){ const xa=Xi(ocPtIdx(A,tfd,d.a)), ya=Y(d.a.p), xb=Xi(ocPtIdx(A,tfd,d.b)), yb=Y(d.b.p), xm=Xi(ocPtIdx(A,tfd,d.m)), ym=Y(d.m.p), C=ocCrv(xa,ya,xm,ym,xb,yb);
      o+=`<path class="dr" d="M${R(xa)} ${R(ya)}Q${R(C.cx)} ${R(C.cy)} ${R(xb)} ${R(yb)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round"${dash}/>`;
      if(sel){ o+=hdl(xa,ya,col)+hdl(xm,ym,col)+hdl(xb,yb,col); } }
    else if(d.k==='p'){ o+=brP(brD(d),col,sw+.4,op,dash); if(sel&&d.pts&&d.pts.length){ const ia=ocPtIdx(A,tfd,d.a); o+=hdl(Xi(ia+d.pts[0][0]/tfd),Y(d.a.p*d.pts[0][1]),col); } }
    else if(d.k==='x'){ const x1=Xi(ocPtIdx(A,tfd,d.a)), y1=Y(d.a.p), x2=Xi(ocPtIdx(A,tfd,d.b)), y2=Y(d.b.p), one=x1===x2&&y1===y2, lf=!one&&x2<x1;   /* text note: a thin line from the point to the text */
      if(!one) o+=`<line class="dr" x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}"${dash}/><circle cx="${R(x1)}" cy="${R(y1)}" r="2.6" fill="${col}" fill-opacity="${op}"/>`;
      if(d.tx){ const T=ocTxAt(d,x1,y1,x2,y2,lf,one); o+=`<text class="drx" x="${R(T.x)}" y="${R(T.y)}" font-size="${T.fs}" font-weight="${T.fw}" fill="${col}" fill-opacity="${op}" text-anchor="${T.an}" stroke="${BG||'#0c0d10'}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke" direction="ltr">${esc(d.tx)}</text>`; }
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
    else if(box._tool==='q'||box._tool==='g'){ const xc=Xi(p.cur.i), yc=Y(p.cur.p); o+=`<rect x="${R(Math.min(xa,xc))}" y="${R(Math.min(ya,yc))}" width="${R(Math.abs(xc-xa))}" height="${R(Math.abs(yc-ya))}" fill="${OC_DRC[0]}" fill-opacity=".14" stroke="${OC_DRC[0]}" stroke-width="1.2"/>`+hdl(xa,ya,OC_DRC[0]); }
    else o+=`<line x1="${R(xa)}" y1="${R(ya)}" x2="${R(box._tool==='r'?xa:Xi(p.cur.i))}" y2="${R(Y(p.cur.p))}" stroke="${OC_DRC[0]}" stroke-width="1.6"/>`+hdl(xa,ya,OC_DRC[0]); }
  o+='</g>';
  { const ax=OCPREF.ax; if(ax&&ax.on){ const v=ocAxVals(A,ax.a,ax.m)[V[V.length-1].a];   /* the three figures of the last bar on screen; red once the multiple reaches the threshold */
      if(v){ const hot=v[0]>=ax.x, c=hot?DN:TX, hl=`paint-order="stroke" stroke="${BG||(dark?'#0c0d10':'#fff')}" stroke-width="3"`, rows=[['ATR× from MA'+ax.m,v[0].toFixed(2)],['From MA'+ax.m,(v[1]>0?'+':'')+v[1].toFixed(1)+'%'],['ATR',v[2].toFixed(2)+'%']];
        o+=`<g class="ocaxt" font-size="${sm?10:11}" text-anchor="end">`+rows.map((r,i)=>`<text x="${W-pr-8}" y="${R(pt+ph-8-(rows.length-1-i)*(sm?13:15))}" fill="${i?TX:c}" ${hl}>${r[0]} <tspan font-weight="700" fill="${i?INK:hot?DN:INK}">${r[1]}</tspan></text>`).join('')+'</g>'; } } }
  const ly=SN(Y(lp),oy,N1), lc=lup?UP:DN, lin=lp>=lo&&lp<=hi;   /* the latest price stays on the axis even when the chart is panned away; hidden when outside the visible price range */
  if(lin) o+=`<line x1="${pl}" x2="${W-pr}" y1="${F(ly)}" y2="${F(ly)}" stroke="${lc}" stroke-width="${F(N1/DPR)}" stroke-dasharray="4 4"${CE}/>`;
  o+=tags;
  if(CM){ const lv=CM.P[CM.P.length-1], cy=Y(lv[1]); if(cy>=pt&&cy<=pt+ph&&X(lv[0])>=pl){ const ty=lin&&Math.abs(cy-ly)<19?ly+(cy>=ly?19:-19):cy; o+=`<rect x="${W-pr+1}" y="${R(ty-9)}" width="${pr-2}" height="18" rx="3" fill="${OC_CMC}"/><text x="${W-pr+pr/2}" y="${R(ty+4)}" font-size="${CM.s.length>4?9:11}" font-weight="600" fill="#0c0d10" text-anchor="middle">${esc(CM.s)}</text>`; } }   /* the compared symbol's name on the axis, at the end of its line */
  if(lin) o+=`<rect x="${W-pr+1}" y="${F(SY(ly-9))}" width="${pr-2}" height="18" rx="3" fill="${lc}"/><text x="${W-pr+pr/2}" y="${F(SY(ly-9)+13)}" font-size="11" font-weight="600" fill="#fff" text-anchor="middle">${ocP(lp)}</text>`;
  if(EX&&EX.v[0]>=lo&&EX.v[0]<=hi){ const ay=SN(Y(EX.v[0]),oy,N1), pre=EX.k==='pre', AC=pre?OC_PRE:OC_POST, ty=Math.abs(ay-ly)<19&&lin?ly+(ay>=ly?19:-19):ay;   /* pre-market (orange) / after-hours (blue): second dashed line + price tag; the tag steps aside when it would cover the price tag */
    o+=`<line class="ext ${EX.k}" x1="${pl}" x2="${W-pr}" y1="${F(ay)}" y2="${F(ay)}" stroke="${AC}" stroke-width="${F(N1/DPR)}" stroke-dasharray="2 4"${CE}/><rect x="${W-pr+1}" y="${F(SY(ty-9))}" width="${pr-2}" height="18" rx="3" fill="${AC}"/><text x="${W-pr+pr/2}" y="${F(SY(ty-9)+13)}" font-size="11" fill="${pre?'#0c0d10':'#fff'}" text-anchor="middle">${ocP(EX.v[0])}</text>`; }
  /* an open position of the journal on this stock: a thin line from its entry day to the price axis at the entry price and at the stop (the moved stop, if there is one),
     each with its price on the axis, and a small arrow under the entry day's candle. An entry day left of the screen: the lines start at the edge */
  try{ (OCPREF.pm===0?[]:JR).filter(t=>!t.del&&t.s===box._t&&t.q-t.x.reduce((a,x)=>a+x.q,0)>1e-9).slice(0,3).forEach(t=>{ const bgc=BG||(dark?'#0e1014':'#ffffff'); let x0=pl, ar='', py=null;   /* setting pm: off = no marks */
      if(t.d>=A[0].d&&t.d<=A[L-1].d){ const i=ocIdxOf(A,t.d), b=A[i], x=Xi(i); if(x>W-pr) return; if(b&&x>pl+6){ x0=x; if(b.l>=lo&&b.l<=hi) ar=`<g class="ocpos ocpe"><title>כניסה ${dm(t.d)} · ${ocP(t.e)}</title><path d="M${R(x)} ${R(Y(b.l)+4)}l3 5h-6z" fill="${INK}" stroke="${bgc}" stroke-width=".75"/></g>`; } }
      else if(t.d>A[L-1].d){ const x=Xi(L-1); if(x>W-pr) return; if(x>pl+6) x0=x; }   /* entered after the last candle on file: the lines start at that candle, with no arrow */
      [[t.e,INK,bgc,'כניסה'],[t.sl||t.st,'#f0616d','#fff','סטופ']].forEach(([v,c,tc,lb])=>{ if(!v||v<lo||v>hi) return; const y=Y(v); let ty=lin&&Math.abs(y-ly)<16?ly+(y>=ly?16:-16):y; if(py!=null&&Math.abs(ty-py)<14) ty=py+14; py=ty;   /* the tag moves off the last price's tag, and the stop's tag off the entry's: neither is hidden */
        o+=`<g class="ocpos"><title>${lb} ${ocP(v)}</title><line x1="${R(x0)}" x2="${W-pr}" y1="${F(y)}" y2="${F(y)}" stroke="${c}" stroke-width="${F(N1/DPR)}" opacity=".7"${CE}/><rect x="${W-pr+1}" y="${F(SY(ty-6.5))}" width="${pr-2}" height="13" rx="2.5" fill="${c}"/><text x="${W-pr+pr/2}" y="${F(SY(ty-6.5)+9.5)}" font-size="9.5" fill="${tc}" text-anchor="middle">${ocP(v)}</text></g>`; });
      o+=ar; }); }catch(e){}
  o+=`<g class="ocC" style="display:none"><line class="ocX" y1="${pt}" y2="${H-pb}" stroke="#7d8590" stroke-width="${F(GN/DPR)}" stroke-dasharray="3 3"${CE}/><line class="ocY" x1="${pl}" x2="${W-pr}" stroke="#7d8590" stroke-width="${F(GN/DPR)}" stroke-dasharray="3 3"${CE}/><rect class="ocB" x="${W-pr+1}" width="${pr-2}" height="18" rx="3" fill="#c5cbd3"/><text class="ocT" x="${W-pr+pr/2}" font-size="11" fill="#0c0d10" text-anchor="middle"></text><rect class="ocDB" y="${H-pb+2}" width="68" height="18" rx="3" fill="#c5cbd3"/><text class="ocDT" y="${H-pb+15}" font-size="11" fill="#0c0d10" text-anchor="middle"></text></g>`;
  svg.innerHTML=o; ocSelBar(box); if(box._hv) ocCross(box); else ocInfo(box);
  { const pp=box.querySelector('.ocPsP'); if(pp&&!pp.hidden){ if(box._psT!==box._t) ocPsPanel(box); else ocPsOut(box); } } }   /* the open position calculator follows the live price, the day's low and a change of stock */
const ocLum=h=>{ const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
const OC_BGS=['','#000000','#0b1220','#131722','#1e222d','#ffffff'];
const ocWho=()=>{ let n=''; try{ const u=CLK&&CLK.user; n=u?(u.fullName||u.firstName||u.username||''):''; }catch(e){} return String(n).trim().slice(0,30); };   /* the signed-in visitor's name (printed small on screenshots) */
/* the moving-averages and chart-look windows float over the chart, just under the toolbar (they no longer push the chart down) */
function ocFloat(box,p){ try{ if(p._dr){ const r=p.getBoundingClientRect(), R=(p.offsetParent||p).getBoundingClientRect(); if(r.left<R.left-1||r.right>R.right+1||r.top<R.top-1||r.bottom>R.bottom+1){ p._dr=null; p.style.transform=''; } }   /* a moved panel that no longer fits (resize, full screen) goes back to its place */
  if(box._full){ p.style.top=''; return; } const h=box.querySelector('.oh'), d=p.offsetParent; if(!h||!d) return; p.style.top=Math.round(h.getBoundingClientRect().bottom-d.getBoundingClientRect().top+4)+'px'; }catch(e){} }
/* the chart's panels (calculator, settings, compare, averages) move by dragging their title bar, and the full-screen stock list by its grip, inside the chart; the phone's bottom sheet stays put */
document.addEventListener('pointerdown',e=>{ const h=e.target.closest&&e.target.closest('.map :is(.s2h,.mah),.ocls .lsg'); if(!h||e.button||e.target.closest('button,input,select,a,label')||!ocBox(h)) return; const p=h.closest('.map,.ocls'), par=p.offsetParent; if(!par||getComputedStyle(p).position!=='absolute') return;
  const o=p._dr||[0,0], x0=e.clientX-o[0], y0=e.clientY-o[1], r=p.getBoundingClientRect(), R=par.getBoundingClientRect(), lo=[R.left-r.left+o[0],R.top-r.top+o[1]], hi=[R.right-r.right+o[0],R.bottom-r.bottom+o[1]], cl=(v,i)=>Math.max(Math.min(lo[i],hi[i]),Math.min(hi[i],v));
  const mv=ev=>{ p._dr=[cl(ev.clientX-x0,0),cl(ev.clientY-y0,1)]; p.style.transform=`translate(${p._dr[0]}px,${p._dr[1]}px)`; }, up=()=>{ ['pointermove','pointerup','pointercancel'].forEach((k,i)=>removeEventListener(k,i?up:mv)); if(p.classList.contains('ocls')){ OCLS.dr=p._dr||null; ocLsStore(); } };
  addEventListener('pointermove',mv); addEventListener('pointerup',up); addEventListener('pointercancel',up); e.preventDefault(); });
const ocPanels=(box,keep)=>['.ocMaP','.ocAlP','.ocStP','.ocCmP','.ocPsP','.ocNwP','.ocScP','.ocMoP'].forEach(c=>{ const p=box.querySelector(c); if(p&&c!==keep) p.hidden=true; });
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
function ocSyOpen(box,ch){ let el=box.querySelector('.ocsy'); const host=box.querySelector('.ocp'); if(!host) return; if(!el){ el=document.createElement('div'); el.className='ocsy'; el.innerHTML='<input aria-label="מעבר לסימול אחר" placeholder="סימול או שם חברה" autocomplete="off" spellcheck="false" maxlength="24"><div class="l" role="listbox"></div><small>Enter: מעבר לסימול · Esc: ביטול</small>'; host.appendChild(el);
    const I=el.querySelector('input'); I.addEventListener('input',()=>ocSyList(box)); I.addEventListener('blur',()=>setTimeout(()=>{ if(el.isConnected&&document.activeElement!==I) el.remove(); },180));
    I.addEventListener('keydown',e=>{ e.stopPropagation(); const B=[...el.querySelectorAll('.l button')], i=B.findIndex(b=>b.classList.contains('on'));
      if(e.key==='Escape'){ e.preventDefault(); el.remove(); }
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(B.length){ const n=(i+(e.key==='ArrowDown'?1:-1)+B.length)%B.length; B.forEach((b,k)=>b.classList.toggle('on',k===n)); } }
      else if(e.key==='Enter'){ e.preventDefault(); const pick=(B[i]||B[0]), sy=pick?pick.dataset.ocsyt:I.value.trim().replace(/[\u05d0-\u05ea]/g,c=>OC_HEK[c]||'').toUpperCase(); if(sy) ocSyGo(box,sy); } });
    el.addEventListener('pointerdown',e=>{ const b=e.target.closest('[data-ocsyt]'); if(b){ e.preventDefault(); ocSyGo(box,b.dataset.ocsyt); } }); }
  const I=el.querySelector('input'); I.value=ch||''; I.focus(); ocSyList(box); }
/* a pick in the search: the full-screen chart swaps in place; a chart inside a page belongs to that page's stock, so the picked stock opens (the window, or its page) */
function ocSyGo(box,sy){ if(box._mv){ document.querySelectorAll('#ocMv .ocbox').forEach(b=>{ if(b._mvtf) b._tf=b._mvtf; ocSwap(b,sy); }); return; } if(box._full){ ocSwap(box,sy); return; } const el=box.querySelector('.ocsy'); if(el) el.remove(); if(sy===box._t) return; if(box.closest('#qv')) qvOpen(sy); else location.hash='#stock/'+encodeURIComponent(sy); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-ocsy]'), box=b&&ocBox(b); if(box) ocSyOpen(box,''); });
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-ocsy]')){ e.preventDefault(); const box=ocBox(e.target); if(box) ocSyOpen(box,''); } });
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
      box._t=sy; box._tmp=null; box._br=null; box._opt={...o0,label:'',keep:1}; box._off=0; box._y=null; box._tool=''; box._sel=null; box._pend=null; box._hv=null; box._trk=0; box._ms=null; box._pop='';
      const lb=box.querySelector('.oh>b'); if(lb) lb.textContent=sy; const fx=box.querySelector('.ocfx'); if(fx) fx.innerHTML=ocFx(sy); { const ld=box.querySelector('.ocls .lsd'); if(ld) ld.innerHTML=ocLsData(sy); } sv.setAttribute('aria-label','גרף מחיר של '+sy);
      box.querySelectorAll('.map').forEach(m=>{ m.hidden=true; }); try{ ocMaChips(box); }catch(e){} ocDraw(box);
      try{ box._nwd=null; ocNwBadge(box); if(OCNW&&box.clientWidth>=700){ const p=box.querySelector('.ocNwP'); p.hidden=false; ocNwPanel(box); } }catch(e){} }
    else ocMount(box,sy,{...o0,label:'',keep:1});
    box._home=home; box._opt0=o0; ocLsMark(box,sy); ocLsNear(box); }); }
/* the position calculator: account and risk % (in OCPREF.ps, so they travel with the visitor's account like the rest of the chart's settings), entry (the last price until typed) and stop -> shares, position value, risk.
   "stop at the day's low" takes the low of the chart's last daily bar and follows it while the panel is open. Long only */
const ocPsS=()=>{ const p=OCPREF.ps||{}; const n=(v,d,hi)=>v>0&&v<=hi&&isFinite(v)?+v:d; return {acc:p.acc>0&&isFinite(p.acc)?+p.acc:10000,risk:p.risk>0&&p.risk<=100?+p.risk:1,low:p.low===0?0:1,heat:n(p.heat,6,100),mx:Math.round(n(p.mx,10,100)),ml:n(p.ml,6,100)}; };   /* heat / mx / ml: the journal's limits (open risk %, positions, monthly loss %) */   /* read through a check: the values also arrive from the account */
try{ if(!OCPREF.ps){ const p=JSON.parse(localStorage.getItem('ocPos')||'null'); if(p&&typeof p==='object') OCPREF.ps={acc:+p.acc,risk:+p.risk,low:p.low===0?0:1}; } }catch(e){}   /* the first version kept them on the device only */
function ocPsCalc(box){ const OCPS=ocPsS(), D=ocData(box._t), l=D[D.length-1]||{}, S=box._ps||{}, en=S.en>0?S.en:l.c, st=OCPS.low?l.l:S.st, dist=en>0&&st>0?en-st:0;   /* long only: the stop is under the entry */
  if(!(dist>0)||!(OCPS.acc>0)||!(OCPS.risk>0)) return {en,st,ok:false}; const sh=Math.floor(OCPS.acc*OCPS.risk/100/dist); return {en,st,ok:true,sh,val:sh*en,rk:sh*dist,dp:dist/en*100}; }
function ocPsOut(box){ const o=box.querySelector('.ocPsP .psO'); if(!o) return; const OCPS=ocPsS(), r=ocPsCalc(box), m=v=>'$'+v.toLocaleString('en-US',{minimumFractionDigits:v<1000?2:0,maximumFractionDigits:v<1000?2:0}), row=(l,c)=>`<div class="s2r"><span class="s2l">${l}</span><span class="s2c">${c}</span></div>`;
  const si=box.querySelector('.ocPsP [data-ocpsi="st"]'), ei=box.querySelector('.ocPsP [data-ocpsi="en"]'); if(si&&OCPS.low&&r.st>0) si.value=+r.st.toFixed(4); if(ei&&!((box._ps||{}).en>0)&&document.activeElement!==ei&&r.en>0) ei.value=+r.en.toFixed(4);
  o.innerHTML=r.ok?row('מספר מניות',`<b class="num">${r.sh.toLocaleString('en-US')}</b>`)+row('שווי הפוזיציה',`<b class="num">${m(r.val)}</b> <span class="s2t num">${(r.val/OCPS.acc*100).toFixed(0)}% מהתיק</span>`)+row('הסיכון בעסקה',`<b class="num">${m(r.rk)}</b>`)+row('מרחק לסטופ',`<b class="num">${r.dp.toFixed(1)}%</b>`)+(r.val>OCPS.acc?'<div class="psw">הפוזיציה גדולה מהתיק: הסטופ קרוב מאוד לכניסה.</div>':'')+(r.sh>0?'<div class="psw"><button type="button" class="mlcp" data-ocpsadd>הוספה ליומן המסחר</button></div>':'')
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
  const row=(l,c)=>`<div class="s2r"><span class="s2l">${l}</span><span class="s2c">${c}</span></div>`, sw=(k,v,lbl)=>`<input type="color" class="s2w" data-ocst="${k}"${k==='cu'||k==='cd'?` data-cpko="${+P.co>=10&&+P.co<=100?+P.co:100}"`:''} value="${v}" aria-label="${lbl}">`;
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
    row('פוזיציה פתוחה',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocst="pm"${P.pm!==0?' checked':''}> סימון כניסה וסטופ</label>`)+
    row('ציורים',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocst="dh"${P.dh!==0?' checked':''}> קווים מהגרף היומי גם בשעתי</label>`)+
    row('',`<button type="button" class="tx s2del" data-ocdall>מחיקת כל הציורים בכל הגרפים</button>`)+
    row('חדשות',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocst="nm"${P.nm!==0?' checked':''}> נקודה מתחת לנר ביום עם ידיעה</label>`)+
    row('דוחות',`<label class="s2t" style="display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ocst="eg"${P.eg!==0?' checked':''}> תגובת המניה ליד סימון הדוח</label>`)+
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
/* a table as a picture, laid out like the table on the site: a panel, the name cell on the right (ticker chip, name, second name, price), the columns right to left in the site's order,
   coloured figures with no cell fill, the sorted column bigger, and the small YTD line on the far left when the rows have one */
function tblShotBlob(o){ return new Promise((res,rej)=>{ (async()=>{
  const light=document.documentElement.classList.contains('light'), BG=light?'#ffffff':'#121418', INK=light?'#111827':'#e6edf3', MUT=light?'#5b6470':'#8b949e', LN=light?'#e3e6eb':'#24272e', GRN=light?'#12733a':'#2ea463', RED=light?'#c41d1d':'#ef4444';
  const PN=(getComputedStyle(document.documentElement).getPropertyValue('--panel')||'').trim()||(light?'#f7f8fa':'#16191f');
  const F='Heebo, Arial, Helvetica, sans-serif', M='"JetBrains Mono", ui-monospace, Menlo, monospace', W=1000, P=20, IN=14, nc=o.cols.length, cw=62, HH=36, RH=40, n=o.rows.length, SPW=o.rows.some(r=>r.sp&&r.sp.length>2)?66:0, TOP=56+64, H=TOP+HH+n*RH+44;
  const lg=document.querySelector('.logo .lgi'), lc=lg?lg.cloneNode(true):null; if(lc){ lc.setAttribute('width',64); lc.setAttribute('height',64); lc.removeAttribute('class'); }
  const logo=await new Promise(r=>{ if(!lc) return r(null); const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(lc)); });
  let S=Math.max(2,Math.min(6,Math.ceil(2800/W))); while(S>2&&W*S*H*S>15.5e6) S--;
  const cv=document.createElement('canvas'); cv.width=W*S; cv.height=Math.round(H*S); const x=cv.getContext('2d'); x.scale(S,S); x.fillStyle=BG; x.fillRect(0,0,W,H); x.textBaseline='alphabetic';
  const tx=(str,xx,yy,font,col,al,dir)=>{ x.font=font; x.fillStyle=col; x.textAlign=al||'left'; x.direction=dir||'ltr'; x.fillText(str,xx,yy); return x.measureText(str).width; };
  const rr=(a,b,w,h,r)=>{ x.beginPath(); if(x.roundRect) x.roundRect(a,b,w,h,r); else x.rect(a,b,w,h); }, he=t=>/[֐-׿]/.test(t)?'rtl':'ltr';
  let rx=W-14; if(logo){ x.drawImage(logo,rx-30,12,30,30); rx-=38; } tx('Wallstreeter',rx,28,'700 17px '+F,INK,'right'); tx('wallstreeter.co.il',rx,42,'11px '+F,MUT,'right');
  const dd=String(nyToday()).split('-'); tx(dd.length===3?`${+dd[2]}.${+dd[1]}.${dd[0]}`:'',14,28,'12px '+F,MUT);
  x.strokeStyle=LN; x.lineWidth=1; x.beginPath(); x.moveTo(0,56.5); x.lineTo(W,56.5); x.stroke();
  tx(o.title,W-P,56+32,'800 22px '+F,INK,'right','rtl'); if(o.sub) tx(o.sub,W-P,56+52,'12.5px '+F,MUT,'right','rtl');
  /* the panel */
  const PH=HH+n*RH; x.fillStyle=PN; rr(P,TOP,W-2*P,PH,10); x.fill(); x.strokeStyle=LN; rr(P+.5,TOP+.5,W-2*P-1,PH-1,10); x.stroke();
  /* columns: the first one sits next to the names, the last one next to the small line (or the left edge) */
  const X0=P+IN+SPW, cx=k=>X0+(nc-1-k)*cw+cw/2, NR=W-P-IN, NL=X0+nc*cw+10;
  tx(o.head||'',NR,TOP+23,'11.5px '+F,MUT,'right','rtl'); o.cols.forEach((c,k)=>tx(c+(k===o.on?' ▾':''),cx(k),TOP+23,(k===o.on?'700 ':'500 ')+'11.5px '+M,k===o.on?INK:MUT,'center'));
  if(SPW) tx('גרף YTD',P+IN+SPW/2-4,TOP+23,'11px '+F,MUT,'center','rtl');
  o.rows.forEach((r,i)=>{ const yy=TOP+HH+i*RH, by=yy+25; x.strokeStyle=LN; x.beginPath(); x.moveTo(P,yy+.5); x.lineTo(W-P,yy+.5); x.stroke();
    r.v.forEach((v,k)=>{ if(v==null){ tx('—',cx(k),by,'12px '+M,MUT,'center'); return; } const isRs=(o.rs||[])[k], pos=isRs?v>=80:v>0, neg=isRs?v<=20:v<0, on=k===o.on;
      tx(isRs?String(v):(v>0?'+':'')+v.toFixed(Math.abs(v)>=100?0:1)+'%',cx(k),by,(on||isRs?'700 ':'600 ')+(on?'14px ':'12.5px ')+M,pos?GRN:neg?RED:(isRs?INK:MUT),'center'); });
    /* the name cell, from the right: chip, name, second name, price. What does not fit is left out, the name is cut last */
    let xr=NR; if(r.tk){ x.font='600 11px '+M; const w=x.measureText(r.tk).width+14; x.strokeStyle=LN; rr(xr-w+.5,yy+10.5,w-1,RH-21,5); x.stroke(); tx(r.tk,xr-w/2,by-1,'600 11px '+M,MUT,'center'); xr-=w+10; }
    x.font='12px '+M; const pw=r.px!=null?x.measureText(r.px).width+10:0; x.font='12.5px '+F; const bw=r.b?x.measureText(r.b).width+12:0;
    let a=String(r.a||''); x.font='700 14px '+F; let showB=!!r.b, showP=r.px!=null; const fit=()=>x.measureText(a).width+(showB?bw:0)+(showP?pw:0)<=xr-NL;
    if(!fit()) showB=false; if(!fit()) showP=false; while(a.length>4&&!fit()) a=a.slice(0,-2).trimEnd()+'…';
    xr-=tx(a,xr,by,'700 14px '+F,INK,'right',he(a)); if(showB){ xr-=12; xr-=tx(r.b,xr,by,'12.5px '+F,MUT,'right',he(r.b)); } if(showP) tx(r.px,xr-10,by,'12px '+M,INK,'right');
    if(SPW&&r.sp&&r.sp.length>2){ const A=r.sp, mn=Math.min(...A), mx=Math.max(...A), sx=P+IN, sw=46, sh=18, sy=yy+(RH-sh)/2; x.beginPath(); A.forEach((v,q)=>{ const px=sx+q/(A.length-1)*sw, py=sy+1+(1-(v-mn)/((mx-mn)||1))*(sh-2); q?x.lineTo(px,py):x.moveTo(px,py); });
      x.strokeStyle=(r.up!=null?r.up:A[A.length-1]>=A[0])?GRN:RED; x.lineWidth=1.3; x.lineJoin='round'; x.stroke(); x.lineWidth=1; } });
  tx((o.note?o.note+' · ':'')+'מידע בלבד, לא ייעוץ השקעות · wallstreeter.co.il',W/2,H-16,'11px '+F,MUT,'center','rtl');
  cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); })().catch(rej); }); }
function tblShotData(kind){
  if(kind==='etf'){ const E=FALLBACK.etfs||{}, C=[['d','1D'],['w','5D'],['m','1M'],['q','3M'],['ytd','YTD'],['y','1Y'],['rs','RS']];
    const rows=(E.rows||[]).map(etfLive).filter(r=>!ETF.g||r.g===ETF.g).sort((a,b)=>{ const k=ETF.sort; if(k==='n') return a.n.localeCompare(b.n,'he')*ETF.dir; const p=a[k],q=b[k]; if(p==null) return 1; if(q==null) return -1; return (p-q)*ETF.dir; }), tot=rows.length; if(!ETF.all) rows.length=Math.min(10,tot);   /* the picture shows what the table shows: the first 10, or all after "show more" */
    return {title:'תעודות סל'+(ETF.g?' · '+ETF.g:''), sub:`${rows.length<tot?`${rows.length} הראשונות מתוך ${tot} קרנות`:`${tot} קרנות לפי נושא`} · ממוין לפי ${ETF.sort==='n'?'שם':(C.find(c=>c[0]===ETF.sort)||[,'YTD'])[1]}${E.asOf?' · סגירת '+dm(E.asOf):''}`, cols:C.map(c=>c[1]), on:C.findIndex(c=>c[0]===ETF.sort), rs:C.map(c=>c[0]==='rs'), mono:1,
      head:'קרן', rows:rows.map(r=>({tk:r.t,a:r.n,v:C.map(c=>r[c[0]]??null)})), name:'etfs', label:'צילום טבלת תעודות הסל'}; }
  const SR=(THEMES||{}).secRs||{}, E=(LIVE&&LIVE.etf&&liveOn())?LIVE.etf:null, C=[...PER.map(p=>[p[0],String(PL[p[0]]).replace(/<[^>]+>/g,'')]),['rs','RS']];
  const SEC_EN=Object.fromEntries(Object.entries(SEC_HE).map(([e,h])=>[h,e])), XS=((THEMES||{}).x||{}).sec||{}, rows=[...(SECTORS.rows||[])].map(r=>({...r,en:SEC_EN[r.name]||'',d:E&&E[r.t]?E[r.t][1]:r.d,rs:SR[r.t]??null})).sort(byKey(secKey));
  return {title:'סקטורים', sub:`11 הסקטורים של השוק האמריקאי · ממוין לפי ${(C.find(c=>c[0]===secKey)||[,''])[1]}${SECTORS.asOf?' · '+SECTORS.asOf:''}`, cols:C.map(c=>c[1]), on:C.findIndex(c=>c[0]===secKey), rs:C.map(c=>c[0]==='rs'),
    head:'סקטור', rows:rows.map(r=>{ const e=E&&E[r.t], px=e?e[0]:r.px; return {tk:r.t,a:r.en||r.name,b:r.en?r.name:'',px:px!=null?'$'+px.toFixed(2):null,sp:r.sp||(XS[r.en]||{}).sp,up:r.ytd!=null?r.ytd>=0:null,v:C.map(c=>r[c[0]]??null)}; }), name:'sectors', label:'צילום טבלת הסקטורים'}; }
function tblShot(kind){ let o; try{ o=tblShotData(kind); }catch(e){ o=null; } if(!o||!o.rows.length){ toast('אין נתונים לצילום.'); return; }
  const pb=tblShotBlob(o); let cp=null; try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:o.name},blob,!!ok,{name:o.name,alt:o.label,label:o.label,title:o.title}))).catch(()=>toast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-tshot]'); if(b){ e.preventDefault(); e.stopPropagation(); tblShot(b.dataset.tshot); } });

/* ---------- a short toolbar. OC_TB lists the buttons that may leave the bars: [key, selector, group, label, in the bar by default]. The "all tools" panel (the ⋯ button) lists them by group;
   a row presses the real button (so every tool has one code path), its pin puts the button in the bar or takes it out. The choice is OCPREF.tb ({key: 1 / 0}; a missing key = the default)
   and travels with the rest of the chart's look. A tool that is in use shows in its bar even when it is not pinned, and so does the price-scale "A" while the scale is manual ---------- */
const OC_TB=[['ty:c','[data-octy="c"]','v','נרות',0],['ty:b','[data-octy="b"]','v','ברים (OHLC)',0],['ty:l','[data-octy="l"]','v','גרף קו',0],['lst','[data-oclst]','v','רשימת מניות',1],['cmp','[data-occmp]','v','השוואה לסימול אחר',0],['mv','[data-ocmv]','v','שני גרפים',0],['stp','[data-ocstp]','v','מראה הגרף',1],['au','[data-ocau]','v','סקלת מחיר אוטומטית',0],
  ['nw','[data-ocnw]','d','חדשות',1],['alp','[data-ocalp]','d','התראות מחיר',1],['scn','[data-ocscn]','d','תנאי על הגרף',0],['ps','[data-ocps]','d','מחשבון פוזיציה',0],['shot','[data-ocshot]','d','צילום',1],
  ['t:t','[data-octool="t"]','p','קו מגמה',1],['t:h','[data-octool="h"]','p','קו אופקי',1],['t:x','[data-octool="x"]','p','טקסט',1],['t:q','[data-octool="q"]','p','מלבן',1],['t:m','[data-octool="m"]','p','מדידה',1],['t:r','[data-octool="r"]','p','טווח מחיר',0],['t:g','[data-octool="g"]','p','פיבונאצ׳י',0],
  ['t:v','[data-octool="v"]','p','קשת',0],['t:b','[data-octool="b"]','p','מברשת',0],['t:a','[data-octool="a"]','p','התראת מחיר על הגרף',0],['mg','[data-ocmg]','p','מגנט',0],['hide','[data-ochide]','p','הסתרת הקווים',0],['del','[data-ocdelall]','p','מחיקת כל הקווים',0],['undo','[data-ocundo]','p','ביטול פעולה',1]];
const OC_TBG={v:'תצוגה',d:'נתונים ושיתוף',p:'ציור'}, ocTbBtn=(box,sel)=>box.querySelector('.tvb '+sel+',.oct '+sel);
const ocTbOn=k=>{ const p=OCPREF.tb; if(p&&p[k]!=null) return !!p[k]; const r=OC_TB.find(x=>x[0]===k); return !!(r&&r[4]); };
function ocTbApply(box){ OC_TB.forEach(([k,sel])=>{ const b=ocTbBtn(box,sel); if(b) b.classList.toggle('tbx',!ocTbOn(k)); });
  box.querySelectorAll('.tvb .seg').forEach(g=>{ const any=[...g.children].some(b=>!b.classList.contains('tbx')), sp=g.nextElementSibling; g.style.display=any?'':'none'; if(sp&&sp.classList.contains('sp')) sp.style.display=any?'':'none'; });   /* a group with nothing left in it leaves the bar with its divider */
  box._wdNo=0; box.classList.remove('wd'); const p=box.querySelector('.ocMoP'); if(p&&!p.hidden) ocMoPanel(box); if(box._g) ocReq(box); }
function ocMoPanel(box){ const el=box.querySelector('.ocMoP'); if(!el) return; let g='';
  const pin='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/></svg>';
  el.innerHTML=`<div class="s2h"><b>כל הכלים</b><button data-ocmo class="s2x" aria-label="סגירה">×</button></div><p class="mon">לחיצה על שורה מפעילה את הכלי. הנעץ קובע אם הכפתור מופיע בסרגל.</p>`+OC_TB.map(([k,sel,gr,l])=>{ const b=ocTbBtn(box,sel); if(!b) return ''; const on=ocTbOn(k), sv=b.querySelector('svg'), hd=gr!==g?`<div class="s2g">${OC_TBG[gr]}</div>`:''; g=gr;
    return hd+`<div class="mor"><button type="button" class="moa${b.classList.contains('on')&&k!=='au'?' on':''}" data-ocmoa="${k}"><i>${sv?sv.outerHTML:esc(b.textContent.trim().slice(0,2))}</i><span>${l}</span></button><button type="button" class="mop${on?' on':''}" data-ocmop="${k}" aria-pressed="${on}" title="${on?'בסרגל. לחיצה מסירה':'לא בסרגל. לחיצה מוסיפה'}" aria-label="${l}: ${on?'הסרה מהסרגל':'הוספה לסרגל'}">${pin}</button></div>`; }).join('')+
    `<div class="s2f"><button class="tx" data-ocmorst>חזרה לברירת המחדל</button><span>${CLK&&CLK.user?'נשמר בחשבון שלך':'נשמר בדפדפן הזה'}</span></div>`; }
document.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('[data-ocmo],[data-ocmoa],[data-ocmop],[data-ocmorst]'), box=c&&c.closest('.ocbox'), p=box&&box.querySelector('.ocMoP'); if(!p) return;
  if(c.dataset.ocmoa!=null){ const r=OC_TB.find(x=>x[0]===c.dataset.ocmoa), b=r&&ocTbBtn(box,r[1]); p.hidden=true; if(b) b.click(); return; }
  if(c.dataset.ocmop!=null){ const k=c.dataset.ocmop; OCPREF.tb={...(OCPREF.tb||{}),[k]:ocTbOn(k)?0:1}; ocPrefSave(); document.querySelectorAll('.ocbox').forEach(b=>{ if(b._t) ocTbApply(b); }); return; }
  if(c.dataset.ocmorst!=null){ delete OCPREF.tb; ocPrefSave(); document.querySelectorAll('.ocbox').forEach(b=>{ if(b._t) ocTbApply(b); }); return; }
  p.hidden=!p.hidden; box.querySelectorAll('[data-ocmo]:not(.s2x)').forEach(b=>b.setAttribute('aria-expanded',!p.hidden)); if(!p.hidden){ ocPanels(box,'.ocMoP'); ocMoPanel(box); try{ ocFloat(box,p); }catch(x){} } });

/* settings: delete every drawing on every chart (the account's 8KB fills up with old ones). Two clicks: the first shows what will go, the second deletes.
   The deleted set stays in this browser under 'ocDrBak' until the next mass delete, as a way back. */
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-ocdall]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  const ts=Object.keys(OCDR).filter(t=>(OCDR[t]||[]).length), n=ts.reduce((a,t)=>a+OCDR[t].length,0), al=ts.reduce((a,t)=>a+OCDR[t].filter(d=>d.al).length,0);
  if(!n){ ocToast('אין ציורים למחוק.'); return; }
  if(!b.dataset.arm){ b.dataset.arm='1'; b.classList.add('arm'); b.textContent=`למחוק ${n} ציורים ב-${ts.length} מניות${al?`, כולל ${al} התראות מחיר`:''}? לחיצה נוספת מוחקת`; clearTimeout(b._t); b._t=setTimeout(()=>{ if(b.isConnected){ delete b.dataset.arm; b.classList.remove('arm'); b.textContent='מחיקת כל הציורים בכל הגרפים'; } },6000); return; }
  clearTimeout(b._t); try{ localStorage.setItem('ocDrBak',JSON.stringify(OCDR)); }catch(x){}
  ts.forEach(t=>{ OCDR[t]=[]; }); ocDrSave(); ocEach(x=>{ x._sel=null; x._pop=''; ocDraw(x); });
  delete b.dataset.arm; b.classList.remove('arm'); b.textContent='מחיקת כל הציורים בכל הגרפים'; ocToast(`נמחקו ${n} ציורים ב-${ts.length} מניות.`); });
