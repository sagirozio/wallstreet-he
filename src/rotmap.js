/* ---------- rotation map (#rotation): where every sector ETF and industry stands against the S&P 500.
   x = its 3-month return (63 sessions) minus SPY's, y = the same over 1 month (21 sessions), in percentage points, every price = the average of 5 closes;
   the tail = the same point every 5 sessions. Data: THEMES.x.rmap = {asOf, sec:{ETF:[x0,y0,x1,y1,...]}, ind:{name:[...]}}
   oldest point first (scripts/stage.py, nightly). The four corners are named by where the point is now. ---------- */
const RM_Q=[['מובילים','חזקים מהמדד ב-3 חודשים וגם בחודש האחרון','var(--green)','var(--green-bg)'],['נחלשים','חזקים מהמדד ב-3 חודשים, חלשים ממנו בחודש האחרון','var(--amber)','var(--amber-bg)'],
  ['חלשים','חלשים מהמדד ב-3 חודשים וגם בחודש האחרון','var(--red)','var(--red-bg)'],['משתפרים','חלשים מהמדד ב-3 חודשים, חזקים ממנו בחודש האחרון','var(--accent)','var(--blue-bg)']];
const rmQuad=(x,y)=>x>=0?(y>=0?0:1):(y>=0?3:2), rmSg=v=>(v>0?'+':'')+v.toFixed(1), rmCl=v=>v>0?'up':v<0?'down':'';
let RMV='sec', RMW=4, RMS=null, RMF=-1, RMSO=['x',-1], RMP=0, RMSC='';   /* RMSC: industries of one sector only ('' = all) */   /* view (sec / ind), tail weeks, last draw (for the hover layer), corner shown in the table (-1 = all), table sort, player timer */
function rmItems(){ const M=((THEMES||{}).x||{}).rmap||{}, sec=RMV==='sec', he={}, en={}, cnt={}; (THEMES.rows||[]).forEach(r=>{ he[r.en]=r.n; cnt[r.en]=r.cnt||3; }); Object.entries(SEC_TK).forEach(([k,v])=>en[v]=k);
  return Object.entries((sec?M.sec:M.ind)||{}).filter(([,p])=>Array.isArray(p)&&p.length>=4).map(([k,p])=>{ const n=p.length, x=p[n-2], y=p[n-1];
    return {k,p,x,y,dx:+(x-p[n-4]).toFixed(1),q:rmQuad(x,y),pq:rmQuad(p[n-4],p[n-3]),cnt:cnt[k]||1,sc:sec?'':(THEMES.indSector||{})[k]||'',nm:sec?(en[k]||k):k,tk:sec?k:'',he:sec?(((SECTORS||{}).rows||[]).find(r=>r.t===k)||{}).name||'':he[k]||'',href:sec?'#sector/'+encodeURIComponent(en[k]||''):'#ind/'+encodeURIComponent(k)}; }); }
function rmTicks(a,b){ const st=[1,2,5,10,20,50,100].find(s=>(b-a)/s<=7)||200, o=[]; for(let v=Math.ceil(a/st)*st;v<=b;v+=st) o.push(v); return o; }
function rmStop(){ clearInterval(RMP); RMP=0; const b=document.querySelector('[data-rmplay]'); if(b){ b.textContent='▶ נגן'; b.setAttribute('aria-pressed','false'); } }
/* the page's frame: controls, corner counts, chart beside the table, folded method note */
function renderRotMap(){ const B=$('rmBody'); if(!B) return; rmStop();
  document.querySelectorAll('#rmTabs [data-rmv]').forEach(b=>{ const on=b.dataset.rmv===RMV; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  const M=((THEMES||{}).x||{}).rmap, A=M?rmItems():[], sec=RMV==='sec', scs=sec?[]:[...new Set(A.map(o=>o.sc).filter(Boolean))].sort(); if(!scs.includes(RMSC)) RMSC='';
  const L=RMSC?A.filter(o=>o.sc===RMSC):A; RMS=null;
  if(!L.length){ B.innerHTML='<div class="empty">המפה תתמלא אחרי העדכון הלילי הבא.</div>'; return; }
  const N=L[0].p.length/2, wk=[4,8,12].filter(w=>w<N); if(!wk.includes(RMW)) RMW=wk[0]||N-1;
  const d=String(M.asOf||'').split('-'), asOf=d.length===3?`סגירת ${+d[2]}.${+d[1]}.${d[0]}`:'', inn=L.filter(o=>o.q===0&&o.pq!==0).length, out=L.filter(o=>o.q!==0&&o.pq===0).length;
  B.innerHTML=(scs.length?`<div class="rmsec" role="group" aria-label="סינון לפי סקטור"><button type="button" data-rmsc="" class="${RMSC?'':'on'}" aria-pressed="${!RMSC}">כל הסקטורים</button>${scs.map(c=>`<button type="button" data-rmsc="${esc(c)}" class="${RMSC===c?'on':''}" aria-pressed="${RMSC===c}">${esc(SEC_HE[c]||c)}</button>`).join('')}</div>`:'')+`<div class="rmbar"><span class="rmbl">זנב</span><div class="rmseg" role="group" aria-label="אורך הזנב">${wk.map(w=>`<button type="button" data-rmw="${w}" class="${w===RMW?'on':''}" aria-pressed="${w===RMW}">${w} שבועות</button>`).join('')}</div>
      <button type="button" class="rmplay" data-rmplay aria-pressed="false">▶ נגן</button><span class="rmas" id="rmAs">${asOf}</span></div>
    <div class="rmsum" role="group" aria-label="סינון הטבלה לפי רבע">${RM_Q.map((Q,i)=>`<button type="button" data-rmf="${i}" class="${RMF===i?'on':''}" aria-pressed="${RMF===i}" title="${Q[1]}"><i style="background:${Q[2]}"></i>${Q[0]} <b>${L.filter(o=>o.q===i).length}</b></button>`).join('')}
      <span class="rmio">ב-5 ימי המסחר האחרונים: ${inn} נכנסו למובילים, ${out} יצאו</span></div>
    <div class="rmgrid"><div class="rmL"><div class="rmax"><span>למעלה = חזק מהמדד בחודש האחרון</span><span>${sec||RMSC?'הקו = מאיפה הגיע. עמידה על נקודה מציגה את המסלול המלא':'טבעת ריקה = מחוץ לטווח הגרף. בחירת סקטור מציגה שמות וקווים'}</span></div>
        <div id="rmChart"><div id="rmTip" hidden></div></div>
        <div class="rmax"><span>ימינה = חזק מהמדד ב-3 חודשים</span><span>נקודות אחוז מול S&P 500</span><span>שמאלה = חלש מהמדד</span></div></div>
      <div class="rmR"><input type="search" id="rmQ" class="rmsr" placeholder="${sec?'חיפוש סקטור':'חיפוש תעשייה'}" aria-label="${sec?'חיפוש סקטור':'חיפוש תעשייה'}" autocomplete="off"><div id="rmTbl"></div></div></div>
    <details class="rmhow"><summary>איך זה מחושב</summary><p class="legend">הציר האופקי = תשואת 3 חודשים (63 ימי מסחר) פחות תשואת S&P 500 (קרן הסל SPY) באותם ימים, בנקודות אחוז. הציר האנכי = אותו חישוב לחודש האחרון (21 ימי מסחר). כל מחיר בחישוב הוא ממוצע של 5 סגירות (היום ו-4 הימים שלפניו), כדי שיום חריג אחד לא יקפיץ את הנקודה. לכן המספרים קרובים לטבלאות הסקטורים והתעשיות אבל לא זהים להן. סקטור = שינוי המחיר של קרן הסל שלו, בלי דיבידנדים. תעשייה = חציון המניות שלה באתר (3 מניות ומעלה, רק מניות עם היסטוריה מלאה לתקופה). הזנב = אותה נקודה כל 5 ימי מסחר. "שבוע" בטבלה = השינוי בציר האופקי ב-5 ימי המסחר האחרונים. המפה מתארת את העבר ואינה חוזה את ההמשך. מידע בלבד, לא ייעוץ השקעות.</p></details>`;
  RMS={L,N,sec,e:N-1,as:asOf}; rmChart(); rmTable(); }
/* the chart at tail point e (the latest unless the player is running) */
function rmChart(){ const S=RMS, box=$('rmChart'); if(!S||!box) return; const {L,N,sec}=S, e=S.e, s=Math.max(0,N-1-RMW);
  const W=Math.max(300,box.clientWidth||700), H=W<560?Math.round(W*.95):Math.min(600,Math.round(W*.74)), ml=36, mr=10, mt=10, mb=24;
  const xs=[], ys=[]; L.forEach(o=>{ for(let i=s;i<N;i++){ xs.push(o.p[2*i]); ys.push(o.p[2*i+1]); } });   /* one scale for the whole tail span: the axes stay still while the player runs */
  const many=L.length>40, few=!sec&&!many, pc=(a,q)=>{ const b=a.slice().sort((u,v)=>u-v); return b[Math.round(q*(b.length-1))]; };   /* a crowd: the axes cover the middle 92% of the points, the few far ones sit on the edge as rings */
  let x0=Math.min(0,many?pc(xs,.04):Math.min(...xs)), x1=Math.max(0,many?pc(xs,.96):Math.max(...xs)), y0=Math.min(0,many?pc(ys,.04):Math.min(...ys)), y1=Math.max(0,many?pc(ys,.96):Math.max(...ys)); const px=(x1-x0)*.07||1, py=(y1-y0)*.07||1; x0-=px; x1+=px; y0-=py; y1+=py;
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)), sx=v=>ml+(cl(v,x0,x1)-x0)/(x1-x0)*(W-ml-mr), sy=v=>mt+(1-(cl(v,y0,y1)-y0)/(y1-y0))*(H-mt-mb), off=o=>o.p[2*e]<x0||o.p[2*e]>x1||o.p[2*e+1]<y0||o.p[2*e+1]>y1, f=v=>v.toFixed(1), X0=sx(0), Y0=sy(0), R=W-mr, Bt=H-mb;
  const tint=[[X0,mt,R-X0,Y0-mt],[X0,Y0,R-X0,Bt-Y0],[ml,Y0,X0-ml,Bt-Y0],[ml,mt,X0-ml,Y0-mt]].map((r,i)=>`<rect x="${f(r[0])}" y="${f(r[1])}" width="${f(r[2])}" height="${f(r[3])}" fill="${RM_Q[i][3]}"/>`).join('');
  const corner=[[R-8,mt+18,'end'],[R-8,Bt-9,'end'],[ml+8,Bt-9,'start'],[ml+8,mt+18,'start']].map((c,i)=>`<text x="${c[0]}" y="${c[1]}" text-anchor="${c[2]}" font-size="13" font-weight="700" fill="${RM_Q[i][2]}">${RM_Q[i][0]}</text>`).join('');
  const grid=rmTicks(x0,x1).map(v=>`<line x1="${f(sx(v))}" x2="${f(sx(v))}" y1="${mt}" y2="${Bt}" stroke="var(--${v?'line':'muted'})" stroke-opacity="${v?1:.7}"/><text x="${f(sx(v))}" y="${H-7}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${v>0?'+':''}${v}</text>`).join('')
    +rmTicks(y0,y1).map(v=>`<line x1="${ml}" x2="${R}" y1="${f(sy(v))}" y2="${f(sy(v))}" stroke="var(--${v?'line':'muted'})" stroke-opacity="${v?1:.7}"/><text x="${ml-5}" y="${f(sy(v)+3.5)}" text-anchor="end" font-size="10.5" fill="var(--muted)">${v>0?'+':''}${v}</text>`).join('');
  const pts=o=>{ const P=[]; for(let i=s;i<=e;i++) P.push([sx(o.p[2*i]),sy(o.p[2*i+1])]); return P; };
  const rad=o=>sec?5.5:many?Math.max(2.6,Math.min(5,1.8+Math.sqrt(o.cnt)*.5)):Math.max(3.5,Math.min(7.5,2.4+Math.sqrt(o.cnt)*.8)), qAt=o=>rmQuad(o.p[2*e],o.p[2*e+1]);
  /* a tail that fades toward its old end, and a small arrow ahead of the head in the direction of the last step */
  const tail=(o,P,w,a0)=>{ const c=RM_Q[qAt(o)][2], n=P.length-1; let h=''; for(let i=0;i<n;i++) h+=`<line x1="${f(P[i][0])}" y1="${f(P[i][1])}" x2="${f(P[i+1][0])}" y2="${f(P[i+1][1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${(n===1?.5:a0+(1-a0)*(i+1)/n).toFixed(2)}"/>`;
    if(n>0){ const [ax,ay]=P[n-1], [bx,by]=P[n], dx=bx-ax, dy=by-ay, len=Math.hypot(dx,dy); if(len>3){ const ux=dx/len, uy=dy/len, r=rad(o)+2, t=[bx+ux*(r+6),by+uy*(r+6)], m=[bx+ux*r,by+uy*r];
      h+=`<path d="M${f(t[0])} ${f(t[1])}L${f(m[0]-uy*3.6)} ${f(m[1]+ux*3.6)}L${f(m[0]+uy*3.6)} ${f(m[1]-ux*3.6)}Z" fill="${c}"/>`; } } return h; };
  const heads=L.map(o=>[sx(o.p[2*e]),sy(o.p[2*e+1])]), taken=[], hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  /* labels: beside the head, on the first side that covers no other head or label; a label with no free side is left out in the industries view */
  const label=(o,i,txt,cw,fs,must)=>{ const [hx,hy]=heads[i], w=txt.length*cw+4, g=rad(o)+4, opts=[[hx+g,hy-7],[hx-g-w,hy-7],[hx-w/2,hy-g-14],[hx-w/2,hy+g]];
    const ok=opts.find(([x,y])=>{ const b=[x,y,x+w,y+14]; return x>=ml&&x+w<=R&&y>=mt&&y+14<=Bt&&!taken.some(t=>hit(b,t))&&!heads.some((h,j)=>j!==i&&hit(b,[h[0]-5,h[1]-5,h[0]+5,h[1]+5])); })||(must?opts[0]:null);
    if(!ok) return ''; taken.push([ok[0],ok[1],ok[0]+w,ok[1]+14]); return `<text x="${f(ok[0]+2)}" y="${f(ok[1]+11)}" font-size="${fs}" font-weight="600" fill="var(--text)" stroke="var(--panel)" stroke-width="3" paint-order="stroke">${esc(txt)}</text>`; };
  const net=o=>{ const P=pts(o); return P.length>1?[P[0],P[P.length-1]]:P; };   /* in the map itself: one straight line from where the point was to where it is; the full path shows on hover, 11 full paths were a tangle */
  const marks=L.map((o,i)=>(sec||few?tail(o,net(o),1.7,.3):'')+(off(o)?`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${f(rad(o))}" fill="var(--panel)" stroke="${RM_Q[qAt(o)][2]}" stroke-width="1.5"/>`:`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${f(rad(o))}" fill="${RM_Q[qAt(o)][2]}" fill-opacity="${many?.8:1}" stroke="var(--panel)" stroke-width="${many?1:2}"/>`)).join('');
  const far=new Set(); if(!sec) [0,1,2,3].forEach(q=>L.map((o,i)=>[i,o]).filter(([,o])=>qAt(o)===q).sort((a,b)=>Math.abs(b[1].p[2*e])+Math.abs(b[1].p[2*e+1])-Math.abs(a[1].p[2*e])-Math.abs(a[1].p[2*e+1])).slice(0,few?99:2).forEach(([i])=>far.add(i)));
  const cut=t=>t.length>24?t.slice(0,23)+'…':t, labels=L.map((o,i)=>sec?label(o,i,o.k,7.2,11.5,1):far.has(i)?label(o,i,cut(o.nm),5.7,10.5,0):'').join('');
  const hits=L.map((o,i)=>`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${sec?14:10}" fill="transparent" data-rmk="${esc(o.k)}" style="cursor:pointer"><title>${esc(o.nm)}</title></circle>`).join('');
  const tip=$('rmTip'), old=box.querySelector('svg'); if(old) old.remove();
  box.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="מפת רוטציה: ${sec?'סקטורים':'תעשיות'} לפי חוזק ב-3 חודשים ומומנטום בחודש האחרון מול S&P 500. הטבלה שלצד הגרף מציגה את אותם נתונים.">${tint}${grid}${corner}<g class="rmm">${marks}${labels}</g><g id="rmHot"></g>${hits}</svg>`);
  if(tip) tip.hidden=true; Object.assign(S,{pts,tail,heads,rad,qAt,W,H});
  const as=$('rmAs'); if(as) as.textContent=e<N-1?`לפני ${N-1-e} שבועות`:S.as; const tb=$('rmTbl'); if(tb) tb.style.maxHeight=innerWidth>=1100?Math.round(box.clientWidth/W*H)+'px':''; }
/* one table for the same figures: search, sort by any column, one corner at a time */
function rmTable(){ const S=RMS, T=$('rmTbl'); if(!S||!T) return; const q=(($('rmQ')||{}).value||'').trim().toLowerCase(), [k,dir]=RMSO;
  const l=S.L.filter(o=>(RMF<0||o.q===RMF)&&(!q||(o.nm+' '+o.tk+' '+o.he).toLowerCase().includes(q))).sort((a,b)=>k==='nm'?dir*a.nm.localeCompare(b.nm):dir*(a[k]-b[k])||b.x-a.x);
  const th=(key,lbl,ttl)=>`<button type="button" data-rmso="${key}" class="${k===key?'on':''}" title="${ttl}" aria-label="מיון לפי ${ttl}">${lbl}${k===key?(dir<0?' ▾':' ▴'):''}</button>`;
  T.innerHTML=`<div class="rmr rmhd">${th('nm',S.sec?'סקטור':'תעשייה','שם')}${th('q','רבע','רבע במפה')}${th('x','3M','3 חודשים מול S&P 500')}${th('y','1M','חודש אחרון מול S&P 500')}${th('dx','שבוע','שינוי ב-3M ב-5 ימי המסחר האחרונים')}</div>`
    +(l.map(o=>`<a class="rmr" href="${o.href}" data-rmk="${esc(o.k)}"><span><b><bdi>${esc(o.nm)}</bdi>${o.tk?` <span class="num">${esc(o.tk)}</span>`:''}</b><small>${esc(o.he)}</small></span><span class="rmqc"><i style="background:${RM_Q[o.q][2]}"></i>${RM_Q[o.q][0]}</span><span class="num ${rmCl(o.x)}">${rmSg(o.x)}</span><span class="num ${rmCl(o.y)}">${rmSg(o.y)}</span><span class="num ${rmCl(o.dx)}">${rmSg(o.dx)}</span></a>`).join('')||'<p class="rmno">אין תוצאות.</p>'); }
/* hover layer: everything else dims, the chosen point shows its full tail, and a small card gives its figures and a link to its page */
function rmHot(k){ const S=RMS, g=$('rmHot'), tip=$('rmTip'), svg=document.querySelector('#rmChart svg'); if(!S||!g||!tip||!svg) return; const i=S.L.findIndex(o=>o.k===k), o=S.L[i];
  document.querySelectorAll('#rmBody a.rmr.hot').forEach(a=>a.classList.remove('hot')); svg.classList.toggle('dim',!!o);
  if(!o){ g.innerHTML=''; tip.hidden=true; return; }
  const q=S.qAt(o), c=RM_Q[q][2], [hx,hy]=S.heads[i], f=v=>v.toFixed(1), e=S.e, x=o.p[2*e], y=o.p[2*e+1], s=Math.max(0,S.N-1-RMW);
  g.innerHTML=S.tail(o,S.pts(o),2.4,.25)+`<circle cx="${f(hx)}" cy="${f(hy)}" r="${f(S.rad(o)+1.5)}" fill="${c}" stroke="var(--text)" stroke-width="2"/>`;
  const a=[...document.querySelectorAll('#rmBody a.rmr')].find(a=>a.dataset.rmk===k); if(a) a.classList.add('hot');
  tip.innerHTML=`<b><bdi>${esc(o.nm)}</bdi>${o.tk?` <span class="num">${esc(o.tk)}</span>`:''}</b><small>${esc(o.he)}${o.he?' · ':''}${RM_Q[q][0]}${S.sec?'':' · '+o.cnt+' מניות'}</small>
    <div><span>3 חודשים מול S&P 500</span><span class="num ${rmCl(x)}">${rmSg(x)}</span></div><div><span>חודש אחרון מול S&P 500</span><span class="num ${rmCl(y)}">${rmSg(y)}</span></div>
    <div><span title="3 חודשים / חודש">לפני ${S.N-1-s} שבועות</span><span class="num">${rmSg(o.p[2*s])} / ${rmSg(o.p[2*s+1])}</span></div><a href="${o.href}">${S.sec?'לעמוד הסקטור':'לעמוד התעשייה'} ←</a>`;
  tip.hidden=false; const box=$('rmChart'), k2=box.clientWidth/S.W, tw=tip.offsetWidth, th=tip.offsetHeight; let tx=hx*k2+14, ty=hy*k2+14;
  if(tx+tw>box.clientWidth-4) tx=hx*k2-14-tw; if(tx<4) tx=4; if(ty+th>box.clientHeight-4) ty=Math.max(4,hy*k2-14-th);
  tip.style.left=tx+'px'; tip.style.top=ty+'px'; }
document.addEventListener('click',e=>{ const t=e.target; if(!t.closest) return; let b=t.closest('[data-rmv]'); if(b){ RMV=b.dataset.rmv; RMF=-1; renderRotMap(); return; }
  if(!RMS) return; const S=RMS;
  if((b=t.closest('[data-rmsc]'))){ RMSC=b.dataset.rmsc; RMF=-1; renderRotMap(); return; }
  if((b=t.closest('[data-rmw]'))){ RMW=+b.dataset.rmw; renderRotMap(); return; }
  if((b=t.closest('[data-rmf]'))){ RMF=RMF===+b.dataset.rmf?-1:+b.dataset.rmf; document.querySelectorAll('[data-rmf]').forEach(x=>{ const on=+x.dataset.rmf===RMF; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on); }); rmTable(); return; }
  if((b=t.closest('[data-rmso]'))){ const k=b.dataset.rmso; RMSO=[k,RMSO[0]===k?-RMSO[1]:k==='nm'?1:-1]; rmTable(); return; }
  if((b=t.closest('[data-rmplay]'))){ if(RMP){ rmStop(); S.e=S.N-1; rmChart(); return; }
    S.e=Math.max(0,S.N-1-RMW); rmChart(); b.textContent='■ עצור'; b.setAttribute('aria-pressed','true');
    RMP=setInterval(()=>{ if(RMS!==S||!(CURPG==='market'&&MSUB==='rotation')){ rmStop(); return; } S.e++; rmChart(); if(S.e>=S.N-1) rmStop(); },750); return; }
  if(t.closest('#rmTip')) return; const h=t.closest('#rmChart [data-rmk]'); rmHot(h?h.dataset.rmk:''); });
document.addEventListener('mouseover',e=>{ const h=RMS&&!RMP&&e.target.closest&&e.target.closest('#rmBody [data-rmk]'); if(h) rmHot(h.dataset.rmk); });
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='rmQ') rmTable(); });
addEventListener('resize',()=>{ clearTimeout(renderRotMap.t); renderRotMap.t=setTimeout(()=>{ if(CURPG==='market'&&MSUB==='rotation'&&!RMP) rmChart(); },150); });
