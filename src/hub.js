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
  stg:{l:'שלב (Stage Analysis)',s:'שלב',g:'טכני',t:'stg',q:'stage שלב שלבים מגמה בסיס פסגה weinstein ממוצע 30 שבועות'},
  hi:{l:'מרחק מהשיא השנתי',s:'משיא שנתי',g:'טכני',u:'%',v:r=>r.hi,pre:[-3,-5,-10,-25],q:'שיא 52 high'},
  dm50:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 50',g:'טכני',u:'%',v:r=>r.rr.a50,pre:[-5,0,5,10,20],q:'מרחק מהממוצע אחוז מעל הממוצע מתיחה extension distance sma ma ממוצע נע'},
  dm5:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 5',g:'טכני',u:'%',v:r=>r.rr.a5,pre:[-5,0,5,10,20],q:''},
  dm8:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 8',g:'טכני',u:'%',v:r=>r.rr.a8,pre:[-5,0,5,10,20],q:''},
  dm10:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 10',g:'טכני',u:'%',v:r=>r.rr.a10,pre:[-5,0,5,10,20],q:''},
  dm20:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 20',g:'טכני',u:'%',v:r=>r.rr.a20,pre:[-5,0,5,10,20],q:''},
  dm21:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 21',g:'טכני',u:'%',v:r=>r.rr.a21,pre:[-5,0,5,10,20],q:''},
  dm65:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 65',g:'טכני',u:'%',v:r=>r.rr.a65,pre:[-5,0,5,10,20],q:''},
  dm100:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 100',g:'טכני',u:'%',v:r=>r.rr.a100,pre:[-5,0,5,10,20],q:''},
  dm150:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 150',g:'טכני',u:'%',v:r=>r.rr.a150,pre:[-5,0,5,10,20],q:''},
  dm200:{l:'מרחק מממוצע נע (%)',s:'מרחק מ-SMA 200',g:'טכני',u:'%',v:r=>r.rr.a200,pre:[-5,0,5,10,20],q:''},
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
const CF_GRP=[{keys:CF_PFL,l:'ביצועים (%)',s:'ביצועים',def:'h'},{keys:[['dv10','10 ימים'],['dv','3 חודשים']],l:'מחיר × ווליום ממוצע (מיליון $)',s:'מחיר×ווליום',def:'dv10'},{keys:[['av10','10 ימים'],['av','3 חודשים']],l:'ווליום ממוצע (מיליון מניות)',s:'ווליום ממוצע',def:'av10'},{keys:[5,8,10,20,21,50,65,100,150,200].map(n=>['dm'+n,'SMA '+n]),l:'מרחק מממוצע נע (%)',s:'מרחק מממוצע',kl:'ממוצע',def:'dm50'}];   /* the price's distance from a simple average, in %: the figures a5 .. a200 of scripts/themes.py */
const cfGrp=k=>CF_GRP.find(g=>g.keys.some(x=>x[0]===k));
const cfHas=k=>{ const q=/^dm\d+$/.test(k)?'a'+k.slice(2):k; return Object.values(stockIndex()).some(s=>s.r&&s.r[q]!=null); };   /* a period appears once the nightly data has it */   /* performance is one parameter: the period is chosen in its editor */
const CF_STG=['בסיס אחרי ירידה','מגמת עלייה','פסגה אחרי עלייה','מגמת ירידה'];   /* stages 1-4 (scripts/stage.py) */
let CF=[];
let _cfMa=null; const cfMaOk=()=>_cfMa&&_cfMa.length>2?_cfMa:(_cfMa=CF_MA.filter(n=>Object.values(stockIndex()).some(s=>s.r&&s.r['a'+n]!=null)));   /* 20 / 150 appear once the nightly data has them */   /* [{k, op:'gt'|'lt'|'bt', a, b}] or {k:'ma', op:'above'|'below', n} */
const cfNum=v=>{ const n=parseFloat(String(v).replace(',','.')); return isFinite(n)?n:null; };
function cfPass(r){ for(const f of CF){ if(f.k==='mx'){ const va=r.rr['a'+f.a], vb=r.rr['a'+f.b]; if(va==null||vb==null||!(va<vb)) return false; continue; }   /* the data holds the price's distance from each average: the average the price is less far above is the higher one */
    if(f.k==='stg'){ if(r.rr.stg!==f.n) return false; continue; }
    if(f.k==='ma'){ const v=r.rr['a'+f.n]; if(v==null) return false; if(f.op==='above'?v<=0:v>=0) return false; continue; }
    const D=CFD[f.k]; if(!D) continue; const v=D.v(r); if(v==null) return false;
    if(f.op==='gt'&&v<f.a) return false; if(f.op==='lt'&&v>f.a) return false; if(f.op==='bt'&&(v<Math.min(f.a,f.b)||v>Math.max(f.a,f.b))) return false; } return true; }
function cfTxt(f){ if(f.k==='stg') return ['שלב '+f.n,CF_STG[f.n-1]]; if(f.k==='mx') return ['ממוצעים',`SMA ${f.a} > SMA ${f.b}`]; if(f.k==='ma') return [f.op==='above'?'מחיר מעל':'מחיר מתחת',`SMA ${f.n}`]; const G=cfGrp(f.k), D=G?{...CFD[f.k],s:G.s+' '+((G.keys.find(x=>x[0]===f.k)||[])[1]||'')}:CFD[f.k], u=D.u==='%'?'%':D.u==='$'?'':D.u==='MS'?'M':D.u?D.u:'', p=D.u==='$'?'$':D.u==='B'||D.u==='M'?'$':'', n=x=>p+x+u;
  return [D.s, f.op==='gt'?'> '+n(f.a):f.op==='lt'?'< '+n(f.a):n(f.a)+'–'+n(f.b)]; }
function cfSer(){ return CF.map(f=>f.k==='stg'?`stg.${f.n}`:f.k==='mx'?`mx.${f.a}.${f.b}`:f.k==='ma'?`ma.${f.op}.${f.n}`:[f.k,f.op,f.a,f.op==='bt'?f.b:''].filter(x=>x!=='').join('.')).join(','); }
function cfParse(t){ CF=[]; String(t||'').split(',').slice(0,12).forEach(x=>{ const p=x.split('.'); if(p[0]==='stg'){ if([1,2,3,4].includes(+p[1])) CF.push({k:'stg',n:+p[1]}); return; } if(p[0]==='mx'){ if(CF_MA.includes(+p[1])&&CF_MA.includes(+p[2])&&+p[1]!==+p[2]) CF.push({k:'mx',a:+p[1],b:+p[2]}); return; } if(p[0]==='ma'){ if((p[1]==='above'||p[1]==='below')&&CF_MA.includes(+p[2])) CF.push({k:'ma',op:p[1],n:+p[2]}); return; }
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
function cfOpenEdit(i,k,anchor){ const p=cfPop(), G=cfGrp(k), isPf=!!G, D0=CFD[k], f=i>=0?CF[i]:k==='mx'?(M=>({k,a:M.includes(10)?10:M[0],b:M.includes(10)&&M.includes(20)?20:M[1]}))(cfMaOk()):k==='stg'?{k,n:2}:(k==='ma'?{k,op:'above',n:50}:{k,op:'gt',a:D0.pre[Math.floor(D0.pre.length/2)]});
  const st={...f}; p.setAttribute('aria-label','הגדרת מסנן '+(G?G.l:D0.l));
  const draw=()=>{ const seg=(name,opts,cur)=>`<div class="cfo" role="group">${opts.map(([v,l])=>`<button type="button" data-${name}="${v}" aria-pressed="${String(cur)===String(v)}" class="${String(cur)===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
    const D=CFD[st.k]||D0;
    p.innerHTML=`<div class="cfh">${esc(G?G.l:D.l)}</div>`+(G?`<div class="cfpl2">${G.kl||'טווח זמן'}</div>`+seg('cfpf',G.keys.filter(x=>CF_PF.includes(x[0])||x[0]===st.k||cfHas(x[0])),st.k):'')+(k==='mx'
      ? `<div class="cfpl2">הממוצע</div>`+seg('cfxa',cfMaOk().map(n=>[n,'SMA '+n]),st.a)+`<div class="cfpl2">נמצא מעל הממוצע</div>`+seg('cfxb',cfMaOk().map(n=>[n,'SMA '+n]),st.b)+(st.a===st.b?`<div class="cfpl2" style="color:var(--red)">צריך לבחור שני ממוצעים שונים</div>`:'')
      : k==='stg'
      ? seg('cfsg',CF_STG.map((l,j)=>[j+1,(j+1)+' · '+l]),st.n)+`<div class="cfpl2">לפי ממוצע 30 שבועות והכיוון שלו. שלב 2 = מחיר מעל ממוצע עולה. <a href="#glossary/STAGE">ההסבר המלא</a></div>`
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
    if(b.dataset.cfma){ st.n=+b.dataset.cfma; draw(); return; } if(b.dataset.cfsg){ st.n=+b.dataset.cfsg; draw(); return; }
    if(b.dataset.cfxa){ st.a=+b.dataset.cfxa; draw(); return; } if(b.dataset.cfxb){ st.b=+b.dataset.cfxb; draw(); return; }
    if(b.dataset.cfpf){ rd(); st.k=b.dataset.cfpf; draw(); return; }
    if(b.dataset.cfv){ const A=p.querySelector('[data-cfa]'); if(A) A.value=b.dataset.cfv; return; }
    if(b.hasAttribute('data-cfdel')){ CF.splice(i,1); cfClose(); cfApply(); return; }
    if(b.hasAttribute('data-cfok')){ if(k==='stg'){ const nf={k,n:st.n}; if(i>=0) CF[i]=nf; else CF.push(nf); cfClose(); cfApply(); return; } if(k==='mx'){ if(st.a===st.b) return; const nf={k,a:st.a,b:st.b}; if(i>=0) CF[i]=nf; else CF.push(nf); cfClose(); cfApply(); return; }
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
const HUB_F=[['all','הכל'],['big','ענקיות'],['up','זינקו היום'],['x4','4%+ בווליום'],['top','הכי חזקות'],['dbl','הכפילו ב-2026'],['hi','קרוב לשיא'],['ath','קרוב ל-ATH'],['rs','RS 90+'],['er','מדווחות השבוע']];
/* the "strongest" preset: the top 2% of all the site's stocks by the return of the chosen period (the cut is taken before any other filter) */
const HUB_TOP=.02, HUB_TPL={m:'1M',q:'3M',h:'6M'};
function hubTopCut(ix,k){ const v=Object.values(ix).filter(s=>s.cap&&s.r&&s.r[k]!=null).map(s=>s.r[k]).sort((a,b)=>b-a); return v.length?v[Math.max(0,Math.ceil(v.length*HUB_TOP)-1)]:null; }
/* the "4%+ on volume" preset, Stockbee's expansion day: up 4% or more from the previous close, on volume above the previous session's and above 100,000 shares.
   In a session newer than the nightly candles the rule runs on the live quotes and the volume so far (live.json, every 3 minutes) against the previous session's
   volume (MMON.ref[t][4], scripts/mmon.py), so a stock joins once its volume has passed all of yesterday's; otherwise the names mmon.py saved for the last session
   by the same rule on daily candles. A Set of tickers, empty until MMON.json arrives (mmLoad then redraws the table).
   shortcut: a page left open over a nightly update compares with an older session's volume, reload MMON.json with the nightly data if that is ever seen */
function hubX4(){ if(!MMON){ mmLoad(); return new Set(); } const o=new Set();
  if(liveOn()&&LIVE.q&&LIVE.date>MMON.refD){ const V=LIVE.vol||{}; for(const t in MMON.ref||{}){ const q=LIVE.q[t], v=V[t]&&V[t][0], v1=MMON.ref[t][4]; if(q&&q[1]>=4&&v1>0&&v>v1&&v>1e5) o.add(t); } }
  else (((MMON.mv||{})[MMON.refD]||{}).u||[]).forEach(x=>o.add(x[0]));
  return o; }
function hubRows(){ const ix=stockIndex(), cut=HUB.f==='top'?hubTopCut(ix,HUB.tp):null, x4=HUB.f==='x4'?hubX4():null, now=Date.now(), wk=new Date(now+7*864e5).toISOString().slice(0,10), td=new Date(now-864e5).toISOString().slice(0,10);
  return Object.values(ix).filter(s=>s.cap&&s.r).map(s=>{ const L=liveQ(s.t), d=L&&liveOn()?L[1]:s.r.d, x=(SCR||{})[s.t]||{};
    return {t:s.t,co:s.co,en:s.co,cap:s.cap,cn:capNum(s.cap),px:L?L[0]:null,d,m:s.r.m,q:s.r.q,h:s.r.h,ytd:s.r.ytd,rs:s.r.rs,hi:s.r.hi,ath:s.r.ath,adr:s.r.adr,sec:s.sec,ind:s.ind,e:x.e,g:x.g,ga:x.ga,pe:x.pe,x,rr:s.r}; })
   .filter(r=>{ if(HUB.sec&&r.sec!==HUB.sec) return false; if(HUB.ind&&r.ind!==HUB.ind) return false; if(!scPass(r)) return false; if(CF.length&&!cfPass(r)) return false; switch(HUB.f){
     case 'big': return r.cn>=2e11; case 'up': return r.d!=null&&r.d>=10; case 'x4': return x4.has(r.t); case 'dbl': return r.ytd!=null&&r.ytd>=100; case 'top': return cut!=null&&r[HUB.tp]!=null&&r[HUB.tp]>=cut;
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
  /* bar size by room: daily while a candle gets at least 4px, else weekly (5 sessions), else monthly (21): a year of daily bars in a 330px card is a smear */
  const pw=Math.max(220,Math.round(box.clientWidth||300))-50, nb=n-a, step=pw/nb>=4?1:pw/(nb/5)>=4?5:21;
  let C=[];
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
  g+=`<line x1="0" x2="${W-AX}" y1="${Y(lc.c).toFixed(1)}" y2="${Y(lc.c).toFixed(1)}" stroke="${upd?'#2ea463':'#ef4444'}" stroke-dasharray="2 3" opacity=".35"/><rect x="${W-AX+1}" y="${(yl-8).toFixed(1)}" width="${AX-2}" height="16" rx="3" fill="${upd?'#16a34a':'#dc2626'}"/><text x="${W-AX/2}" y="${(yl+4).toFixed(1)}" class="lp" text-anchor="middle">${f(lc.c)}</text>`;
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
  $('hubChips').innerHTML=HUB_F.filter(([k])=>k!=='ath'||HUB.f==='ath'||Object.values(stockIndex()).some(s=>s.r&&s.r.ath!=null)).map(([k,l])=>`<button data-hf="${k}" class="${HUB.f===k?'on':''}"${k==='top'?' title="2% המניות עם התשואה הגבוהה ביותר בתקופה, מתוך כל מניות האתר"':k==='x4'?' title="עלו 4% ומעלה מהסגירה הקודמת, בווליום גבוה משל יום המסחר הקודם ומעל 100 אלף מניות. בזמן המסחר: מתעדכן כל 3 דקות, ומניה נכנסת כשהווליום שלה עובר את של אתמול"':''}>${l}</button>`+(k==='top'&&HUB.f==='top'?`<span class="hxp" role="group" aria-label="תקופה">${Object.entries(HUB_TPL).map(([p,pl])=>`<button data-htp="${p}" class="${HUB.tp===p?'on':''}" aria-pressed="${HUB.tp===p}">${pl}</button>`).join('')}</span>`:'')).join('');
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
  const f=e.target.closest&&e.target.closest('[data-hf]'); if(f){ HUB.f=f.dataset.hf; HUB.lim=40; if(HUB.f==='top'){ HUB.sort=HUB.tp; HUB.dir=-1; } else if(HUB.f==='up'||HUB.f==='x4'){ HUB.sort='d'; HUB.dir=-1; } else if(HUB.f==='dbl'){ HUB.sort='ytd'; HUB.dir=-1; } else if(HUB.f==='rs'){ HUB.sort='rs'; HUB.dir=-1; } else if(HUB.f==='all'||HUB.f==='big'){ HUB.sort='cap'; HUB.dir=-1; } if(HUB.f==='er') loadScr().then(renderHub); renderHub(); return; }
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
const qvZoom=()=>{ const b=$('qv')&&$('qv').querySelector('.qvoc.ocbox'); if(b&&b._n&&!qvIsEtf(b._t)) QV.n=Math.max(15,Math.round(b._n*OC_TF[b._tf||'D'][1])); };   /* the span on screen, in trading days, before the chart is replaced */
function qvTab(k){ qvZoom(); QV.tab=k; const p=$('qv'), t=QV.L[QV.i]; if(!p||!t) return;
  if(qvIsEtf(t)){ qvTabEtf(k,t); return; }
  p.querySelectorAll('.qvtabs button').forEach(b=>b.classList.toggle('on',b.dataset.qt===k));
  const box=$('qvBody'); if(!box) return;
  if(k==='ch'){ box.innerHTML='<div class="qvoc"></div>'; ocMount(box.firstChild,t,{n:QV.n||126});   /* the window opens on six months (QV.n, in trading days); a zoom the reader makes inside it stays while paging and switching tabs (qvZoom) */ box.insertAdjacentHTML('beforeend','<div class="cupq"></div>'); cupInto(box.querySelector('.cupq'),t); return; }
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
/* one strip of figures: a figure the stock does not have is left out (no dashes), ADR sits with the rest, and the sector and industry close the strip */
function qvStats(t){ const s=stockIndex()[t]||{}, r=s.r||{}, x=(SCR||{})[t]||{}, p1=v=>`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(1)}%</span>`, c=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`;
  return (r.rs!=null?c('RS',r.rs):'')+(r.ytd!=null?c('YTD',p1(r.ytd)):'')+(r.m!=null?c('חודש',p1(r.m)):'')+(s.cap?c('שווי שוק','$'+esc(s.cap)):'')+(r.hi!=null?c('מהשיא',p1(r.hi)):'')+(x.pe!=null?c('P/E',x.pe.toFixed(1)):'')+(r.adr!=null?c('ADR',r.adr.toFixed(1)+'%'):'')+(x.e?c('דוח הבא',dm(x.e)):'')+
    (s.sec||s.ind?`<div class="q2sx"><small>סקטור · תעשייה</small><span dir="ltr">${s.sec?`<a href="#sector/${encodeURIComponent(s.sec)}">${esc(s.sec)}</a>`:''}${s.sec&&s.ind?' · ':''}${s.ind?`<a href="#ind/${encodeURIComponent(s.ind)}">${esc(s.ind)}</a>`:''}${r.adr!=null?`<i class="q2sa"> · ADR ${r.adr.toFixed(1)}%</i>`:''}</span></div>`:''); }
/* a fund in the window: the list was opened as funds, or the symbol is a fund and not a stock (a fund link on an index page, a mixed list) */
const qvIsEtf=t=>QV.etf||(!stockIndex()[t]&&!!etfRow(t));
function qvShow(){
  const t=QV.L[QV.i], p=$('qv'); if(!t||!p) return; qvZoom();
  if(qvIsEtf(t)){ qvShowEtf(t,p); return; }
  const ix=stockIndex(), s=ix[t]||{t,co:t}, r=s.r||{}, L=liveQ(t), px=L?L[0]:null, d=L&&liveOn()?L[1]:r.d, x=(SCR||{})[t]||{};
  const pc=v=>v==null?'—':`<span class="${v>=0?'up':'down'}" dir="ltr">${v>0?'+':''}${v.toFixed(2)}%</span>`;
  const tile=(l,v)=>`<div><small>${l}</small><b class="num">${v}</b></div>`, n=QV.L.length;
  p.innerHTML=`<div class="q2h">
      <div class="q2id"><span class="q2lg" aria-hidden="true">${esc(t.slice(0,4))}</span><div><div class="q2nm"><span class="q2tk" dir="ltr"><b class="num">${esc(t)}</b><button class="q2cp" data-qclip="${esc(t)}" title="העתק סימול והוסף לרשימות" aria-label="העתק סימול">⧉</button></span><small dir="auto">${esc(s.co||'')}</small></div><span class="q2sub">${n>1?`<bdi class="num">${QV.i+1}</bdi> מתוך <bdi class="num">${n}</bdi> ברשימה · `:''}<span class="ocCl"></span></span></div></div>
      <div class="q2px" id="qvPx">${qvPx(t)}</div>
      <span class="q2ic">${n>1?`<button data-qn="-1" aria-label="המניה הקודמת" ${QV.i?'':'disabled'}>›</button><button data-qn="1" aria-label="המניה הבאה" ${QV.i<n-1?'':'disabled'}>‹</button>`:''}${watchBtn(t)}<button class="qvx" aria-label="סגירה">✕</button></span></div>
    <div class="q2st" id="qvSt">${qvStats(t)}</div>
    <p class="q2d" id="qvDesc" dir="rtl">${esc(((SDET[t]||{}).p||{}).desc||'')}</p>
    <div class="q2tb qvtabs" role="tablist"><button data-qt="ch">גרף</button><button data-qt="rp">פיננסים</button><button data-qt="nw">חדשות</button></div>
    <div class="qvb" id="qvBody"></div>
    <div class="q2f"><span>מידע בלבד, לא ייעוץ השקעות</span><a class="qvgo" href="#stock/${encodeURIComponent(t)}">לדף המניה המלא ←</a></div>`;
  qvTab(QV.tab); try{ ocClock(); }catch(e){}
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
  if(!etf&&!stockIndex()[t]&&!etfRow(t)){ location.hash='#stock/'+encodeURIComponent(t); return; }   /* the window has no header for it (an index fund like SPY, a sector fund, an index, crypto): its full page opens */
  let p=$('qv'); if(!p){ p=document.createElement('aside'); p.id='qv'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.setAttribute('aria-label','תצוגה מהירה'); document.body.appendChild(p); const bg=document.createElement('div'); bg.id='qvBg'; document.body.appendChild(bg); bg.addEventListener('click',qvClose); }
  QV.L=(list&&list.length?list:[t]).filter(x=>x===t||etf||stockIndex()[x]||etfRow(x)); QV.i=Math.max(0,QV.L.indexOf(t));   /* ‹ › skip what the window cannot show */ QV.tab='ch'; QV.etf=!!etf; QV.n=126;
  qvShow(); p.classList.add('on'); $('qvBg').classList.add('on'); document.body.classList.add('qvon'); qvNear();
}
function qvFrom(el,sel,tk){   /* the list around the clicked stock (its table / list / section) becomes the ‹ › sequence */
  const scope=el.closest('.mlc, #hubTable, .ethw, table, .hxt, ul, ol, section')||document;   /* .mlc: one industry's symbols in the "highs by industry" list, so the sequence is that group only */
  { const sec=el.closest('section'), h=sec&&sec.querySelector('h2'), et=el.closest('.ethw'), er=et&&et.previousElementSibling; QV.name=(er&&er.dataset.et?er.dataset.et+' · אחזקות':'')||(h?h.textContent.trim():'רשימה'); }
  { const mc=el.closest('.mlc'), row=mc&&(mc.closest('tr')||mc.parentElement&&mc.parentElement.parentElement), ia=row&&row.querySelector('a[href^="#ind/"]'); if(ia) QV.name=ia.textContent.trim(); }
  const list=[...new Set([...scope.querySelectorAll(sel)].map(tk).filter(Boolean))];
  qvOpen(tk(el),list);
}
function qvStep(k){ const j=QV.i+k; if(j<0||j>=QV.L.length) return; QV.i=j; qvShow(); qvNear(); }
function qvNear(){ try{ const L=QV.L, i=QV.i, N=[1,-1,2,3,-2,4,5].map(k=>L[i+k]).filter(Boolean); ocWarm(N); N.slice(0,2).forEach(t=>{ if(stockIndex()[t]) loadDet(t); }); }catch(e){} }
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
  { let ht=''; try{ ht=decodeURIComponent(a.getAttribute('href').slice(7)).split('/')[0]; if((IDX_PG[ht]||CRYPTO[ht])&&!stockIndex()[ht]) return; }catch(x){} }   /* an index or crypto page (SPX, NDX, DXY, S5FI, BTC-USD) opens in full: the quick view has no header for it */
  e.preventDefault(); qvFrom(a,sel,x=>decodeURIComponent(x.getAttribute('href').slice(7)).split('/')[0]);
});
document.addEventListener('keydown',e=>{ const p=$('qv'); if(!p||!p.classList.contains('on')) return;
  if(e.key==='Escape'){ if(!document.querySelector('.ocbox.full')) qvClose(); } else if(e.key==='ArrowLeft'){ e.preventDefault(); qvStep(1); } else if(e.key==='ArrowRight'){ e.preventDefault(); qvStep(-1); } });
window.addEventListener('hashchange',qvClose);

