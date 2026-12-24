/* ---------- rotation map (#rotation): where every sector ETF and industry stands against the S&P 500.
   x = its 3-month return (63 sessions) minus SPY's, y = the same over 1 month (21 sessions), in percentage points, every price = the average of 5 closes;
   the tail = the same point every 5 sessions. Data: THEMES.x.rmap = {asOf, sec:{ETF:[x0,y0,x1,y1,...]}, ind:{name:[...]}}
   oldest point first (scripts/stage.py, nightly). The four corners are named by where the point is now. ---------- */
const RM_Q=[['מובילים','חזקים מהמדד ב-3 חודשים וגם בחודש האחרון','var(--green)','var(--green-bg)'],['נחלשים','חזקים מהמדד ב-3 חודשים, חלשים ממנו בחודש האחרון','var(--amber)','var(--amber-bg)'],
  ['חלשים','חלשים מהמדד ב-3 חודשים וגם בחודש האחרון','var(--red)','var(--red-bg)'],['משתפרים','חלשים מהמדד ב-3 חודשים, חזקים ממנו בחודש האחרון','var(--accent)','var(--blue-bg)']];
const rmQuad=(x,y)=>x>=0?(y>=0?0:1):(y>=0?3:2), rmSg=v=>(v>0?'+':'')+v.toFixed(1), rmCl=v=>v>0?'up':v<0?'down':'';
let RMV='sec', RMW=4, RMS=null, RMF=-1, RMSO=['x',-1], RMP=0, RMSC='', RMIN='', RMST={}, RMB='grp';   /* three levels: sectors, the industries of sector RMSC, the stocks of industry RMIN (RMST = their points, computed here from the candles); the level comes from the address #rotation/<sector>/<industry>. RMB: below the top level, measure against the group ('grp': the sector's ETF / the median of the shown stocks) or against the S&P 500 ('spx') */
const rmHash=(sc,ind)=>'#rotation'+(sc?'/'+encodeURIComponent(sc)+(ind?'/'+encodeURIComponent(ind):''):''), rmNav=(sc,ind)=>{ const h=rmHash(sc,ind); if(location.hash===h) renderRotMap(); else location.hash=h; };   /* view (sec / ind), tail weeks, last draw (for the hover layer), corner shown in the table (-1 = all), table sort, player timer */
function rmItems(){ const M=((THEMES||{}).x||{}).rmap||{}, sec=RMV==='sec', he={}, en={}, cnt={}; (THEMES.rows||[]).forEach(r=>{ he[r.en]=r.n; cnt[r.en]=r.cnt||3; }); Object.entries(SEC_TK).forEach(([k,v])=>en[v]=k);
  return Object.entries((sec?M.sec:M.ind)||{}).filter(([,p])=>Array.isArray(p)&&p.length>=4).map(([k,p])=>{ const n=p.length, x=p[n-2], y=p[n-1];
    return {k,p,x,y,dx:+(x-p[n-4]).toFixed(1),q:rmQuad(x,y),pq:rmQuad(p[n-4],p[n-3]),cnt:cnt[k]||1,sc:sec?'':(THEMES.indSector||{})[k]||'',nm:sec?(en[k]||k):k,tk:sec?k:'',he:sec?(((SECTORS||{}).rows||[]).find(r=>r.t===k)||{}).name||'':he[k]||'',href:sec?'#sector/'+encodeURIComponent(en[k]||''):'#ind/'+encodeURIComponent(k)}; }); }
const RM_MAX=40;   /* stocks drawn for one industry: the largest by market cap (every stock is a candle file to load) */
function rmStocks(ind){ const all=((THEMES.stocks||{})[ind]||[]), st=all.slice(0,RM_MAX), N=13, need=5*(N-1)+63+5;
  return Promise.all([ocEnsure('SPY'),...st.map(s=>ocEnsure(s[0]))]).then(([spy,...cs])=>{ if(!spy||!spy.d||spy.d.length<need) return {ind,items:[],total:all.length};
    const D=spy.d.slice(-need), sm=(a,i)=>(a[i]+a[i-1]+a[i-2]+a[i-3]+a[i-4])/5, ret=(a,i,n)=>sm(a,i)/sm(a,i-n)-1, B=spy.c.slice(-need), items=[];
    cs.forEach((j,x)=>{ if(!j||!j.d) return; const m=new Map(); for(let i=Math.max(0,j.d.length-need-10);i<j.d.length;i++) m.set(j.d[i],j.c[i]);
      const a=[]; let miss=0; for(const d of D){ let v=m.get(d); if(v==null){ miss++; v=a[a.length-1]; } a.push(v); } if(miss>3||a.some(v=>!(v>0))) return;   /* a stock without the full span is left out, like in the nightly figures */
      const p=[]; for(let k=N-1;k>=0;k--){ const i=need-1-5*k; for(const n of [63,21]) p.push(+((ret(a,i,n)-ret(B,i,n))*100).toFixed(1)); }
      const n=p.length, t=st[x][0]; items.push({k:t,p,x:p[n-2],y:p[n-1],dx:+(p[n-2]-p[n-4]).toFixed(1),q:rmQuad(p[n-2],p[n-1]),pq:rmQuad(p[n-4],p[n-3]),cnt:1,sc:'',nm:t,tk:'',he:st[x][1]||'',href:'#stock/'+encodeURIComponent(t)}); });
    return {ind,items,total:all.length,asOf:D[D.length-1]}; }); }
function rmTicks(a,b){ const st=[1,2,5,10,20,50,100].find(s=>(b-a)/s<=7)||200, o=[]; for(let v=Math.ceil(a/st)*st;v<=b;v+=st) o.push(v); return o; }
function rmStop(){ clearInterval(RMP); RMP=0; const b=document.querySelector('[data-rmplay]'); if(b){ b.textContent='▶ נגן'; b.setAttribute('aria-pressed','false'); } }
/* the page's frame: controls, corner counts, chart beside the table, folded method note */
function renderRotMap(){ const B=$('rmBody'); if(!B) return; rmStop();
  { const a=location.hash.split('/').slice(1).map(x=>{ try{ return decodeURIComponent(x); }catch(e){ return ''; } }); RMSC=a[0]||''; RMIN=a[1]||''; RMV=RMIN?'stk':RMSC?'ind':'sec'; }
    const M=((THEMES||{}).x||{}).rmap; let A=M?rmItems():[]; const scs=RMV==='sec'?[]:[...new Set(A.map(o=>o.sc).filter(Boolean))].sort();
  if(RMV!=='sec'&&!scs.includes(RMSC)){ RMV='sec'; RMIN=''; A=M?rmItems():[]; }   /* industries are shown one sector at a time: without a sector, back to the sectors */
  const stk=RMV==='stk'; RMS=null;
  if(stk&&RMST.ind!==RMIN){ const ind=RMIN; B.innerHTML='<div class="empty">טוען את מניות התעשייה…</div>'; const go=()=>rmStocks(ind).then(r=>{ RMST=r; if(location.hash===rmHash(RMSC,ind)&&CURPG==='market'&&MSUB==='rotation') renderRotMap(); });
    if((THEMES.stocks||{})[ind]) go(); else loadStocks().then(go); return; }
  const sec=RMV==='sec', unit=stk?'מניה':sec?'סקטור':'תעשייה', sibs=sec?[]:A.filter(o=>o.sc===RMSC); let L=stk?RMST.items:sec?A:sibs;
  /* against the group: an industry minus its sector's ETF, a stock minus the median of the shown stocks (both already minus SPY, so SPY cancels) */
  const med=a=>{ const b=a.slice().sort((u,v)=>u-v), m=b.length>>1; return b.length%2?b[m]:(b[m-1]+b[m])/2; }, grp=!sec&&RMB==='grp';
  const base=!grp||!L.length?null:stk?L[0].p.map((_,i)=>med(L.map(o=>o.p[i]))):(M.sec||{})[SEC_TK[RMSC]]||null, bn=grp&&base?(stk?'חציון התעשייה':'סקטור '+(SEC_HE[RMSC]||RMSC)):'S&P 500';
  if(base) L=L.map(o=>{ const p=o.p.map((v,i)=>+(v-base[i]).toFixed(1)), n=p.length; return Object.assign({},o,{p,x:p[n-2],y:p[n-1],dx:+(p[n-2]-p[n-4]).toFixed(1),q:rmQuad(p[n-2],p[n-1]),pq:rmQuad(p[n-4],p[n-3])}); });
  if(stk&&!L.length){ B.innerHTML=`<div class="rmsec"><button type="button" class="rmbk" data-rmsc="${esc(RMSC)}">${esc(SEC_HE[RMSC]||RMSC)} ›</button></div><div class="empty">אין מספיק היסטוריה למניות התעשייה הזו.</div>`; return; }
  if(!L.length){ B.innerHTML='<div class="empty">המפה תתמלא אחרי העדכון הלילי הבא.</div>'; return; }
  const N=L[0].p.length/2, wk=[4,8,12].filter(w=>w<N); if(!wk.includes(RMW)) RMW=wk[0]||N-1;
  const d=String((stk?RMST.asOf:M.asOf)||'').split('-'), asOf=d.length===3?`סגירת ${+d[2]}.${+d[1]}.${d[0]}`:'', inn=L.filter(o=>o.q===0&&o.pq!==0).length, out=L.filter(o=>o.q!==0&&o.pq===0).length;
  B.innerHTML=(stk?`<div class="rmsec" role="group" aria-label="חזרה"><button type="button" class="rmbk" data-rmv="sec">כל הסקטורים ›</button><button type="button" class="rmbk" data-rmsc="${esc(RMSC)}">${esc(SEC_HE[RMSC]||RMSC)} ›</button><span class="rmcr">${RMST.total>L.length?`${L.length} מתוך ${RMST.total} מניות`:`${L.length} מניות`}</span></div><div class="rmsec" role="group" aria-label="תעשיות הסקטור">${sibs.map(o=>`<button type="button" data-rmin="${esc(o.k)}" class="${o.k===RMIN?'on':''}" aria-pressed="${o.k===RMIN}"><bdi>${esc(o.k)}</bdi></button>`).join('')}</div>`:!sec&&scs.length?`<div class="rmsec" role="group" aria-label="סינון לפי סקטור"><button type="button" class="rmbk" data-rmv="sec">כל הסקטורים ›</button>${scs.map(c=>`<button type="button" data-rmsc="${esc(c)}" class="${RMSC===c?'on':''}" aria-pressed="${RMSC===c}">${esc(SEC_HE[c]||c)}</button>`).join('')}</div>`:'')+`<div class="rmbar"><span class="rmbl">זנב</span><div class="rmseg" role="group" aria-label="אורך הזנב">${wk.map(w=>`<button type="button" data-rmw="${w}" class="${w===RMW?'on':''}" aria-pressed="${w===RMW}">${w} שבועות</button>`).join('')}</div>
      <button type="button" class="rmplay" data-rmplay aria-pressed="false">▶ נגן</button><button type="button" class="rmplay rmshot" data-rmshot title="צילום המפה: מועתק, ואפשר לשתף או להוריד" aria-label="צילום המפה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg> צילום</button>${sec?'':`<span class="rmbl">מול</span><div class="rmseg" role="group" aria-label="מדד הייחוס"><button type="button" data-rmb="grp" class="${RMB==='grp'?'on':''}" aria-pressed="${RMB==='grp'}">${stk?'התעשייה':'הסקטור'}</button><button type="button" data-rmb="spx" class="${RMB==='spx'?'on':''}" aria-pressed="${RMB==='spx'}">S&P 500</button></div>`}<span class="rmas" id="rmAs">${asOf}</span></div>
    <div class="rmsum" role="group" aria-label="סינון הטבלה לפי רבע">${RM_Q.map((Q,i)=>`<button type="button" data-rmf="${i}" class="${RMF===i?'on':''}" aria-pressed="${RMF===i}" title="${Q[1]}"><i style="background:${Q[2]}"></i>${Q[0]} <b>${L.filter(o=>o.q===i).length}</b></button>`).join('')}
      <span class="rmio">ב-5 ימי המסחר האחרונים: ${inn} נכנסו למובילים, ${out} יצאו</span></div>
    <div class="rmgrid"><div class="rmL"><div id="rmInfo" class="rminfo" aria-live="polite"></div>
        <div id="rmChart"></div>
        <div class="rmax"><span>ימינה = חזק מ${bn==='S&P 500'?'המדד':bn} ב-3 חודשים · למעלה = חזק בחודש האחרון</span><span>נקודות אחוז מול ${bn}</span></div></div>
      <div class="rmR"><input type="search" id="rmQ" class="rmsr" placeholder="חיפוש ${unit}" aria-label="חיפוש ${unit}" autocomplete="off"><div id="rmTbl"></div></div></div>
    <details class="rmhow"><summary>איך זה מחושב</summary><p class="legend">הציר האופקי = תשואת 3 חודשים (63 ימי מסחר) פחות תשואת S&P 500 (קרן הסל SPY) באותם ימים, בנקודות אחוז. הציר האנכי = אותו חישוב לחודש האחרון (21 ימי מסחר). כל מחיר בחישוב הוא ממוצע של 5 סגירות (היום ו-4 הימים שלפניו), כדי שיום חריג אחד לא יקפיץ את הנקודה. לכן המספרים קרובים לטבלאות הסקטורים והתעשיות אבל לא זהים להן. סקטור = שינוי המחיר של קרן הסל שלו, בלי דיבידנדים. תעשייה = חציון המניות שלה באתר (3 מניות ומעלה, רק מניות עם היסטוריה מלאה לתקופה). הזנב = אותה נקודה כל 5 ימי מסחר. "שבוע" בטבלה = השינוי בציר האופקי ב-5 ימי המסחר האחרונים. מתחת לרמת הסקטורים אפשר למדוד מול הקבוצה במקום מול S&P 500: תעשייה מול קרן הסל של הסקטור שלה, ומניה מול חציון המניות המוצגות של התעשייה. במפת המניות של תעשייה כל נקודה היא המניה עצמה, עד 40 המניות הגדולות בתעשייה, לפי הנרות היומיים של האתר (התאריך שלהם יכול להיות יום אחד אחרי או לפני שאר המפה). המפה מתארת את העבר ואינה חוזה את ההמשך. מידע בלבד, לא ייעוץ השקעות.</p></details>`;
  RMS={L,N,sec,stk,unit,bn,ttl:stk?RMIN:sec?'סקטורים':'התעשיות של '+(SEC_HE[RMSC]||RMSC),e:N-1,as:asOf,hint:stk?'לחיצה על עיגול פותחת את הגרף של המניה. עמידה עליו מציגה כאן את המספרים שלה.':sec?'לחיצה על עיגול פותחת את מפת התעשיות של הסקטור. עמידה עליו מציגה כאן את המספרים שלו.':'התעשיות של '+(SEC_HE[RMSC]||RMSC)+'. לחיצה על עיגול פותחת את מפת המניות של התעשייה.'}; rmChart(); rmTable(); }
/* the chart at tail point e (the latest unless the player is running) */
function rmChart(){ const S=RMS, box=$('rmChart'); if(!S||!box) return; const {L,N,sec,stk}=S, e=S.e, s=Math.max(0,N-1-RMW);
  const W=Math.max(300,box.clientWidth||700), H=W<560?Math.round(W*.95):Math.min(560,Math.round(W*.6)), ml=36, mr=10, mt=10, mb=24;
  const xs=[], ys=[]; L.forEach(o=>{ for(let i=s;i<N;i++){ xs.push(o.p[2*i]); ys.push(o.p[2*i+1]); } });   /* one scale for the whole tail span: the axes stay still while the player runs */
  const many=L.length>40, few=!sec&&L.length<=(stk?14:40), pc=(a,q)=>{ const b=a.slice().sort((u,v)=>u-v); return b[Math.round(q*(b.length-1))]; };   /* a crowd: the axes cover the middle 92% of the points, the few far ones sit on the edge as rings */
  let x0=Math.min(0,many?pc(xs,.04):Math.min(...xs)), x1=Math.max(0,many?pc(xs,.96):Math.max(...xs)), y0=Math.min(0,many?pc(ys,.04):Math.min(...ys)), y1=Math.max(0,many?pc(ys,.96):Math.max(...ys)); const px=(x1-x0)*.07||1, py=(y1-y0)*.07||1; x0-=px; x1+=px; y0-=py; y1+=py;
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)), sx=v=>ml+(cl(v,x0,x1)-x0)/(x1-x0)*(W-ml-mr), sy=v=>mt+(1-(cl(v,y0,y1)-y0)/(y1-y0))*(H-mt-mb), off=o=>o.p[2*e]<x0||o.p[2*e]>x1||o.p[2*e+1]<y0||o.p[2*e+1]>y1, f=v=>v.toFixed(1), X0=sx(0), Y0=sy(0), R=W-mr, Bt=H-mb;
  const tint=[[X0,mt,R-X0,Y0-mt],[X0,Y0,R-X0,Bt-Y0],[ml,Y0,X0-ml,Bt-Y0],[ml,mt,X0-ml,Y0-mt]].map((r,i)=>`<rect x="${f(r[0])}" y="${f(r[1])}" width="${f(r[2])}" height="${f(r[3])}" fill="${RM_Q[i][3]}"/>`).join('');
  const corner=[[R-8,mt+18,'end'],[R-8,Bt-9,'end'],[ml+8,Bt-9,'start'],[ml+8,mt+18,'start']].map((c,i)=>`<text x="${c[0]}" y="${c[1]}" text-anchor="${c[2]}" font-size="13" font-weight="700" fill="${RM_Q[i][2]}">${RM_Q[i][0]}</text>`).join('');
  const grid=rmTicks(x0,x1).map(v=>`<line x1="${f(sx(v))}" x2="${f(sx(v))}" y1="${mt}" y2="${Bt}" stroke="var(--${v?'line':'muted'})" stroke-opacity="${v?1:.7}"/><text x="${f(sx(v))}" y="${H-7}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${v>0?'+':''}${v}</text>`).join('')
    +rmTicks(y0,y1).map(v=>`<line x1="${ml}" x2="${R}" y1="${f(sy(v))}" y2="${f(sy(v))}" stroke="var(--${v?'line':'muted'})" stroke-opacity="${v?1:.7}"/><text x="${ml-5}" y="${f(sy(v)+3.5)}" text-anchor="end" font-size="10.5" fill="var(--muted)">${v>0?'+':''}${v}</text>`).join('');
  const pts=o=>{ const P=[]; for(let i=s;i<=e;i++) P.push([sx(o.p[2*i]),sy(o.p[2*i+1])]); return P; };
  const rad=o=>sec?5.5:many?Math.max(2.6,Math.min(5,1.8+Math.sqrt(o.cnt)*.5)):Math.max(3.5,Math.min(7.5,2.4+Math.sqrt(o.cnt)*.8)), qAt=o=>rmQuad(o.p[2*e],o.p[2*e+1]);
  /* a tail that fades toward its old end, and a small arrow ahead of the head in the direction of the last step */
  const tail=(o,P,w,a0)=>{ const c=RM_Q[qAt(o)][2], n=P.length-1, g=i=>P[Math.max(0,Math.min(n,i))]; let h='';   /* a smooth curve through the weekly points (Catmull-Rom), one piece per week so it can fade */
    for(let i=0;i<n;i++){ const a=g(i-1), b=g(i), d=g(i+1), e2=g(i+2); h+=`<path d="M${f(b[0])} ${f(b[1])}C${f(b[0]+(d[0]-a[0])/6)} ${f(b[1]+(d[1]-a[1])/6)} ${f(d[0]-(e2[0]-b[0])/6)} ${f(d[1]-(e2[1]-b[1])/6)} ${f(d[0])} ${f(d[1])}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${(a0+(1-a0)*(i+1)/n).toFixed(2)}"/>`; }
    if(n>0){ const [ax,ay]=P[n-1], [bx,by]=P[n], dx=bx-ax, dy=by-ay, len=Math.hypot(dx,dy); if(len>3){ const ux=dx/len, uy=dy/len, r=rad(o)+2, t=[bx+ux*(r+6),by+uy*(r+6)], m=[bx+ux*r,by+uy*r];
      h+=`<path d="M${f(t[0])} ${f(t[1])}L${f(m[0]-uy*3.6)} ${f(m[1]+ux*3.6)}L${f(m[0]+uy*3.6)} ${f(m[1]-ux*3.6)}Z" fill="${c}"/>`; } } return h; };
  const heads=L.map(o=>[sx(o.p[2*e]),sy(o.p[2*e+1])]), taken=[], hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  /* labels: beside the head, on the first side that covers no other head or label; a label with no free side is left out in the industries view */
  const label=(o,i,txt,cw,fs,must)=>{ const [hx,hy]=heads[i], w=txt.length*cw+4, g=rad(o)+4, opts=[[hx+g,hy-7],[hx-g-w,hy-7],[hx-w/2,hy-g-14],[hx-w/2,hy+g]];
    const ok=opts.find(([x,y])=>{ const b=[x,y,x+w,y+14]; return x>=ml&&x+w<=R&&y>=mt&&y+14<=Bt&&!taken.some(t=>hit(b,t))&&!heads.some((h,j)=>j!==i&&hit(b,[h[0]-5,h[1]-5,h[0]+5,h[1]+5])); })||(must?opts[0]:null);
    if(!ok) return ''; taken.push([ok[0],ok[1],ok[0]+w,ok[1]+14]); return `<text x="${f(ok[0]+2)}" y="${f(ok[1]+11)}" font-size="${fs}" font-weight="600" fill="var(--text)" stroke="var(--panel)" stroke-width="3" paint-order="stroke">${esc(txt)}</text>`; };
  const marks=L.map((o,i)=>(sec||few?tail(o,pts(o),1.7,.1):'')+(off(o)?`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${f(rad(o))}" fill="var(--panel)" stroke="${RM_Q[qAt(o)][2]}" stroke-width="1.5"/>`:`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${f(rad(o))}" fill="${RM_Q[qAt(o)][2]}" fill-opacity="${many?.8:1}" stroke="var(--panel)" stroke-width="${many?1:2}"/>`)).join('');
  const far=new Set(); if(!sec) [0,1,2,3].forEach(q=>L.map((o,i)=>[i,o]).filter(([,o])=>qAt(o)===q).sort((a,b)=>Math.abs(b[1].p[2*e])+Math.abs(b[1].p[2*e+1])-Math.abs(a[1].p[2*e])-Math.abs(a[1].p[2*e+1])).slice(0,many?2:99).forEach(([i])=>far.add(i)));
  const cut=t=>t.length>24?t.slice(0,23)+'…':t, labels=L.map((o,i)=>sec?label(o,i,o.k,7.2,11.5,1):far.has(i)?(stk?label(o,i,o.k,6.6,10.5,0):label(o,i,cut(o.nm),5.7,10.5,0)):'').join('');
  const hits=L.map((o,i)=>`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${sec?14:10}" fill="transparent" data-rmk="${esc(o.k)}" style="cursor:pointer"><title>${esc(o.nm)}</title></circle>`).join('');
  box.innerHTML=''; const inf=$('rmInfo'); if(inf) inf.textContent=S.hint;
  box.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="מפת רוטציה: ${stk?'מניות':sec?'סקטורים':'תעשיות'} לפי חוזק ב-3 חודשים ומומנטום בחודש האחרון מול ${S.bn}. הטבלה שלצד הגרף מציגה את אותם נתונים.">${tint}${grid}${corner}<g class="rmm">${marks}${labels}</g><g id="rmHot"></g>${hits}</svg>`);
  Object.assign(S,{pts,tail,heads,rad,qAt,W,H});
  const as=$('rmAs'); if(as) as.textContent=e<N-1?`לפני ${N-1-e} שבועות`:S.as; }
/* one table for the same figures: search, sort by any column, one corner at a time */
function rmTable(){ const S=RMS, T=$('rmTbl'); if(!S||!T) return; const q=(($('rmQ')||{}).value||'').trim().toLowerCase(), [k,dir]=RMSO;
  const l=S.L.filter(o=>(RMF<0||o.q===RMF)&&(!q||(o.nm+' '+o.tk+' '+o.he).toLowerCase().includes(q))).sort((a,b)=>k==='nm'?dir*a.nm.localeCompare(b.nm):dir*(a[k]-b[k])||b.x-a.x);
  const th=(key,lbl,ttl)=>`<button type="button" data-rmso="${key}" class="${k===key?'on':''}" title="${ttl}" aria-label="מיון לפי ${ttl}">${lbl}${k===key?(dir<0?' ▾':' ▴'):''}</button>`;
  T.innerHTML=`<div class="rmr rmhd">${th('nm',S.unit,'שם')}${th('q','רבע','רבע במפה')}${th('x','3M','3 חודשים מול '+S.bn)}${th('y','1M','חודש אחרון מול '+S.bn)}${th('dx','שבוע','שינוי ב-3M ב-5 ימי המסחר האחרונים')}</div>`
    +(l.map(o=>`<a class="rmr" href="${o.href}" data-rmk="${esc(o.k)}"><span><b><bdi>${esc(o.nm)}</bdi>${o.tk?` <span class="num">${esc(o.tk)}</span>`:''}</b><small>${esc(o.he)}</small></span><span class="rmqc"><i style="background:${RM_Q[o.q][2]}"></i>${RM_Q[o.q][0]}</span><span class="num ${rmCl(o.x)}">${rmSg(o.x)}</span><span class="num ${rmCl(o.y)}">${rmSg(o.y)}</span><span class="num ${rmCl(o.dx)}">${rmSg(o.dx)}</span></a>`).join('')||'<p class="rmno">אין תוצאות.</p>'); }
/* hover layer: everything else dims, the chosen point shows its path, and the line above the chart gives its figures and a link (a floating card hid the chart) */
function rmHot(k){ const S=RMS, g=$('rmHot'), inf=$('rmInfo'), svg=document.querySelector('#rmChart svg'); if(!S||!g||!inf||!svg||S.hot===k) return; S.hot=k; const i=S.L.findIndex(o=>o.k===k), o=S.L[i];
  const was=document.querySelector('#rmTbl a.rmr.hot'); if(was) was.classList.remove('hot'); svg.classList.toggle('dim',!!o);
  if(!o){ g.innerHTML=''; inf.textContent=S.hint; return; }
  const q=S.qAt(o), c=RM_Q[q][2], [hx,hy]=S.heads[i], f=v=>v.toFixed(1), e=S.e, x=o.p[2*e], y=o.p[2*e+1], s=Math.max(0,S.N-1-RMW);
  g.innerHTML=S.tail(o,S.pts(o),2.4,.25)+`<circle cx="${f(hx)}" cy="${f(hy)}" r="${f(S.rad(o)+1.5)}" fill="${c}" stroke="var(--text)" stroke-width="2"/>`;
  const a=[...document.querySelectorAll('#rmTbl a.rmr')].find(a=>a.dataset.rmk===k); if(a) a.classList.add('hot');
  inf.innerHTML=`<i style="background:${c}"></i><b><bdi>${esc(o.nm)}</bdi>${o.tk?` <span class="num">${esc(o.tk)}</span>`:''}</b><span>${RM_Q[q][0]}</span><span>3M <span class="num ${rmCl(x)}">${rmSg(x)}</span></span><span>1M <span class="num ${rmCl(y)}">${rmSg(y)}</span></span><span title="3 חודשים / חודש">לפני ${S.N-1-s} שבועות <span class="num">${rmSg(o.p[2*s])} / ${rmSg(o.p[2*s+1])}</span></span><a href="${o.href}">${S.stk?'לעמוד המניה':S.sec?'לעמוד הסקטור':'לעמוד התעשייה'} ←</a>`; }
/* one step down: a sector opens its industries, an industry its stocks, a stock its chart window */
function rmGo(k){ const S=RMS, o=S&&S.L.find(o=>o.k===k); if(!o) return false;
  if(S.stk){ qvOpen(k,S.L.map(o=>o.k)); return true; }
  if(S.sec){ if(!Object.values(THEMES.indSector||{}).includes(o.nm)) return false; RMF=-1; rmNav(o.nm); } else { RMF=-1; rmNav(RMSC,k); }
  return true; }
document.addEventListener('click',e=>{ const t=e.target; if(!t.closest) return; let b=t.closest('[data-rmv]'); if(b){ RMF=-1; rmNav(); return; }
  if((b=t.closest('[data-rmsc]'))){ RMF=-1; rmNav(b.dataset.rmsc); return; }
  if((b=t.closest('[data-rmin]'))){ RMF=-1; rmNav(RMSC,b.dataset.rmin); return; }
  if((b=t.closest('[data-rmb]'))){ RMB=b.dataset.rmb; renderRotMap(); return; }
  if(t.closest('[data-rmshot]')){ rmShot(); return; }
  if(!RMS) return; const S=RMS;
  if((b=t.closest('#rmTbl a.rmr'))){ if(rmGo(b.dataset.rmk)) e.preventDefault(); return; }
  if((b=t.closest('[data-rmw]'))){ RMW=+b.dataset.rmw; renderRotMap(); return; }
  if((b=t.closest('[data-rmf]'))){ RMF=RMF===+b.dataset.rmf?-1:+b.dataset.rmf; document.querySelectorAll('[data-rmf]').forEach(x=>{ const on=+x.dataset.rmf===RMF; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on); }); rmTable(); return; }
  if((b=t.closest('[data-rmso]'))){ const k=b.dataset.rmso; RMSO=[k,RMSO[0]===k?-RMSO[1]:k==='nm'?1:-1]; rmTable(); return; }
  if((b=t.closest('[data-rmplay]'))){ if(RMP){ rmStop(); S.e=S.N-1; rmChart(); return; }
    S.e=Math.max(0,S.N-1-RMW); rmChart(); b.textContent='■ עצור'; b.setAttribute('aria-pressed','true');
    RMP=setInterval(()=>{ if(RMS!==S||!(CURPG==='market'&&MSUB==='rotation')){ rmStop(); return; } S.e++; rmChart(); if(S.e>=S.N-1) rmStop(); },750); return; }
  if(t.closest('#rmInfo')) return; const h=t.closest('#rmChart [data-rmk]');
  if(h&&rmGo(h.dataset.rmk)) return;
  rmHot(h?h.dataset.rmk:''); });
/* a picture of the map as it is on screen (level, tail, benchmark, the chosen point's path): the chart's SVG with the theme's colours written in, under a title line */
function rmShotBlob(){ return new Promise((res,rej)=>{ const S=RMS, svg=document.querySelector('#rmChart svg'); if(!S||!svg) return rej(new Error('no map'));
  const cs=getComputedStyle(document.documentElement), v=n=>cs.getPropertyValue(n).trim(), font=getComputedStyle(document.body).fontFamily, W=S.W, H=S.H, top=58, bot=52, k=2;
  const c=svg.cloneNode(true); c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.setAttribute('width',W); c.setAttribute('height',H); c.setAttribute('font-family',font);
  c.querySelectorAll('title').forEach(t=>t.remove());
  const src=new XMLSerializer().serializeToString(c).replace(/var\((--[a-z0-9-]+)\)/gi,(m,n)=>v(n)||'#888'), img=new Image();
  img.onerror=()=>rej(new Error('svg')); img.onload=()=>{ const cv=document.createElement('canvas'); cv.width=W*k; cv.height=(H+top+bot)*k; const x=cv.getContext('2d'); x.scale(k,k);
    x.fillStyle=v('--bg')||'#0c0d10'; x.fillRect(0,0,W,H+top+bot); x.fillStyle=v('--panel')||'#15171c'; x.fillRect(0,top,W,H); x.drawImage(img,0,top,W,H);
    const tx=(t,px,py,f,col,al)=>{ x.font=f; x.fillStyle=col; x.textAlign=al; x.direction='rtl'; x.fillText(t,px,py); }, T=v('--text')||'#fff', M=v('--muted')||'#999';
    tx('מפת רוטציה · '+S.ttl,W-12,24,'700 17px '+font,T,'right'); tx('מול '+S.bn+' · זנב '+RMW+' שבועות'+(S.as?' · '+S.as:''),W-12,45,'13px '+font,M,'right');
    tx('ימינה = חזק ב-3 חודשים · למעלה = חזק בחודש האחרון · נקודות אחוז',W-12,top+H+20,'12px '+font,M,'right'); tx('מידע בלבד, לא ייעוץ השקעות · wallstreeter.co.il',W/2,top+H+41,'11px '+font,M,'center');
    cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'); };
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src); }); }
function rmShot(){ const pb=rmShotBlob(); let cp=null;
  try{ if(navigator.clipboard&&window.ClipboardItem) cp=navigator.clipboard.write([new ClipboardItem({'image/png':pb})]).then(()=>true,()=>false); }catch(e){ cp=null; }   /* started inside the click, so Safari allows it */
  pb.then(blob=>Promise.resolve(cp).then(ok=>ocShotUI({_t:'rotation'},blob,!!ok,{name:'rotation',alt:'צילום של מפת הרוטציה',label:'צילום מפת הרוטציה',title:'מפת רוטציה'}))).catch(()=>ocToast('לא הצלחתי ליצור את הצילום.')); }
document.addEventListener('mouseover',e=>{ const h=RMS&&!RMP&&e.target.closest&&e.target.closest('#rmBody [data-rmk]'); if(h) rmHot(h.dataset.rmk); });
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='rmQ') rmTable(); });
addEventListener('resize',()=>{ clearTimeout(renderRotMap.t); renderRotMap.t=setTimeout(()=>{ if(CURPG==='market'&&MSUB==='rotation'&&!RMP) rmChart(); },150); });
