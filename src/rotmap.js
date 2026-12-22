/* ---------- rotation map (#rotation): where every sector ETF and industry stands against the S&P 500.
   x = its 3-month return (63 sessions) minus SPY's, y = the same over 1 month (21 sessions), in percentage points;
   the tail = the same point every 5 sessions, 5 weeks back. Data: THEMES.x.rmap = {asOf, sec:{ETF:[x0,y0,x1,y1,...]}, ind:{name:[...]}}
   oldest point first (scripts/stage.py, nightly). The four corners are named by where the point is now. ---------- */
const RM_Q=[['מובילים','חזקים מהמדד ב-3 חודשים וגם בחודש האחרון','var(--green)','var(--green-bg)'],['נחלשים','חזקים מהמדד ב-3 חודשים, חלשים ממנו בחודש האחרון','var(--amber)','var(--amber-bg)'],
  ['חלשים','חלשים מהמדד ב-3 חודשים וגם בחודש האחרון','var(--red)','var(--red-bg)'],['משתפרים','חלשים מהמדד ב-3 חודשים, חזקים ממנו בחודש האחרון','var(--accent)','var(--blue-bg)']];
const rmQuad=(x,y)=>x>=0?(y>=0?0:1):(y>=0?3:2), rmSg=v=>(v>0?'+':'')+v.toFixed(1), rmCl=v=>v>0?'up':v<0?'down':'';
let RMV='sec', RMS=null;   /* the view (sec / ind) and what the last draw needs for the hover layer */
function rmItems(){ const M=((THEMES||{}).x||{}).rmap||{}, sec=RMV==='sec', he={}, en={}; (THEMES.rows||[]).forEach(r=>he[r.en]=r.n); Object.entries(SEC_TK).forEach(([k,v])=>en[v]=k);
  return Object.entries((sec?M.sec:M.ind)||{}).filter(([,p])=>Array.isArray(p)&&p.length>=4).map(([k,p])=>{ const n=p.length, x=p[n-2], y=p[n-1];
    return {k,p,x,y,q:rmQuad(x,y),pq:rmQuad(p[n-4],p[n-3]),nm:sec?(en[k]||k):k,tk:sec?k:'',he:sec?(((SECTORS||{}).rows||[]).find(r=>r.t===k)||{}).name||'':he[k]||'',href:sec?'#sector/'+encodeURIComponent(en[k]||''):'#ind/'+encodeURIComponent(k)}; }); }
function rmTicks(a,b){ const st=[1,2,5,10,20,50,100].find(s=>(b-a)/s<=7)||200, o=[]; for(let v=Math.ceil(a/st)*st;v<=b;v+=st) o.push(v); return o; }
function renderRotMap(){ const B=$('rmBody'); if(!B) return;
  document.querySelectorAll('#rmTabs [data-rmv]').forEach(b=>{ const on=b.dataset.rmv===RMV; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  const M=((THEMES||{}).x||{}).rmap, L=M?rmItems():[], sec=RMV==='sec'; RMS=null;
  if(!L.length){ B.innerHTML='<div class="empty">המפה תתמלא אחרי העדכון הלילי הבא.</div>'; return; }
  const W=Math.max(300,B.clientWidth||700), H=W<560?Math.round(W*.95):Math.min(560,Math.round(W*.6)), ml=36, mr=10, mt=10, mb=24;
  const xs=L.flatMap(o=>o.p.filter((_,i)=>i%2===0)), ys=L.flatMap(o=>o.p.filter((_,i)=>i%2===1));
  let x0=Math.min(0,...xs), x1=Math.max(0,...xs), y0=Math.min(0,...ys), y1=Math.max(0,...ys); const px=(x1-x0)*.07||1, py=(y1-y0)*.07||1; x0-=px; x1+=px; y0-=py; y1+=py;
  const sx=v=>ml+(v-x0)/(x1-x0)*(W-ml-mr), sy=v=>mt+(1-(v-y0)/(y1-y0))*(H-mt-mb), f=v=>v.toFixed(1), X0=sx(0), Y0=sy(0), R=W-mr, Bt=H-mb;
  const tint=[[X0,mt,R-X0,Y0-mt],[X0,Y0,R-X0,Bt-Y0],[ml,Y0,X0-ml,Bt-Y0],[ml,mt,X0-ml,Y0-mt]].map((r,i)=>`<rect x="${f(r[0])}" y="${f(r[1])}" width="${f(r[2])}" height="${f(r[3])}" fill="${RM_Q[i][3]}"/>`).join('');
  const corner=[[R-8,mt+18,'end'],[R-8,Bt-9,'end'],[ml+8,Bt-9,'start'],[ml+8,mt+18,'start']].map((c,i)=>`<text x="${c[0]}" y="${c[1]}" text-anchor="${c[2]}" font-size="13" font-weight="700" fill="${RM_Q[i][2]}">${RM_Q[i][0]}</text>`).join('');
  const grid=rmTicks(x0,x1).map(v=>`<line x1="${f(sx(v))}" x2="${f(sx(v))}" y1="${mt}" y2="${Bt}" stroke="var(--${v?'line':'muted'})" stroke-opacity="${v?1:.7}"/><text x="${f(sx(v))}" y="${H-7}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${v>0?'+':''}${v}</text>`).join('')
    +rmTicks(y0,y1).map(v=>`<line x1="${ml}" x2="${R}" y1="${f(sy(v))}" y2="${f(sy(v))}" stroke="var(--${v?'line':'muted'})" stroke-opacity="${v?1:.7}"/><text x="${ml-5}" y="${f(sy(v)+3.5)}" text-anchor="end" font-size="10.5" fill="var(--muted)">${v>0?'+':''}${v}</text>`).join('');
  const tail=o=>{ const P=[]; for(let i=0;i<o.p.length;i+=2) P.push([sx(o.p[i]),sy(o.p[i+1])]); return P; };
  /* sector labels: beside the head, on the first side that covers no other head or label */
  const heads=L.map(o=>[sx(o.x),sy(o.y)]), taken=[], hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  const label=(o,i)=>{ const [hx,hy]=heads[i], w=o.k.length*7.2+4, opts=[[hx+9,hy-7],[hx-9-w,hy-7],[hx-w/2,hy-22],[hx-w/2,hy+9]];
    const ok=opts.find(([x,y])=>{ const b=[x,y,x+w,y+14]; return x>=ml&&x+w<=R&&y>=mt&&y+14<=Bt&&!taken.some(t=>hit(b,t))&&!heads.some((h,j)=>j!==i&&hit(b,[h[0]-6,h[1]-6,h[0]+6,h[1]+6])); })||opts[0];
    taken.push([ok[0],ok[1],ok[0]+w,ok[1]+14]); return `<text x="${f(ok[0]+2)}" y="${f(ok[1]+11)}" font-size="11.5" font-weight="600" fill="var(--text)">${esc(o.k)}</text>`; };
  const marks=L.map((o,i)=>{ const c=RM_Q[o.q][2], P=tail(o), [hx,hy]=heads[i];
    return (sec?`<polyline points="${P.map(p=>f(p[0])+','+f(p[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="1.4" stroke-opacity=".4" stroke-linejoin="round" stroke-linecap="round"/>`+P.slice(0,-1).map(p=>`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="1.8" fill="${c}" fill-opacity=".45"/>`).join(''):'')
      +`<circle cx="${f(hx)}" cy="${f(hy)}" r="${sec?5.5:4}" fill="${c}" stroke="var(--panel)" stroke-width="${sec?2:1.5}"/>`; }).join('')+(sec?L.map(label).join(''):'');
  const hits=L.map((o,i)=>`<circle cx="${f(heads[i][0])}" cy="${f(heads[i][1])}" r="${sec?14:10}" fill="transparent" data-rmk="${esc(o.k)}" style="cursor:pointer"><title>${esc(o.nm)}</title></circle>`).join('');
  const row=o=>`<a class="rmr" href="${o.href}" data-rmk="${esc(o.k)}"><span><b><bdi>${esc(o.nm)}</bdi>${o.tk?` <span class="num">${esc(o.tk)}</span>`:''}</b><small>${esc(o.he)}</small></span><span class="num ${rmCl(o.x)}">${rmSg(o.x)}</span><span class="num ${rmCl(o.y)}">${rmSg(o.y)}</span></a>`;
  const ord=[(a,b)=>b.x+b.y-a.x-a.y,(a,b)=>a.y-b.y,(a,b)=>a.x+a.y-b.x-b.y,(a,b)=>b.y-a.y];
  const lists=RM_Q.map((Q,i)=>{ const l=L.filter(o=>o.q===i).sort(ord[i]), top=l.slice(0,8), rest=l.slice(8);
    return `<div class="rmq"><h3><i style="background:${Q[2]}"></i>${Q[0]} <span>(${l.length})</span></h3><p class="rmqd">${Q[1]}</p>${l.length?`<div class="rmr rmhd"><span>${sec?'סקטור':'תעשייה'}</span><span class="num">3M</span><span class="num">1M</span></div>`:'<p class="rmqd">אין כרגע.</p>'}${top.map(row).join('')}${rest.length?`<details><summary>עוד ${rest.length}</summary>${rest.map(row).join('')}</details>`:''}</div>`; }).join('');
  const nm=l=>l.slice(0,6).map(o=>`<a href="${o.href}"><bdi>${esc(o.nm)}</bdi></a>`).join(', ')+(l.length>6?` ועוד ${l.length-6}`:''), inn=L.filter(o=>o.q===0&&o.pq!==0), out=L.filter(o=>o.q!==0&&o.pq===0);
  const chg=inn.length||out.length?(inn.length?`<b>נכנסו למובילים</b> ב-5 ימי המסחר האחרונים (${inn.length}): ${nm(inn)}. `:'')+(out.length?`<b>יצאו מהמובילים</b> ב-5 ימי המסחר האחרונים (${out.length}): ${nm(out)}.`:''):'אין כניסות או יציאות מרבע המובילים ב-5 ימי המסחר האחרונים.';
  const d=String(M.asOf||'').split('-'), asOf=d.length===3?`${+d[2]}.${+d[1]}.${d[0]}`:'';
  B.innerHTML=`<div class="rmax"><span>למעלה = חזק מהמדד בחודש האחרון</span><span>${asOf?'סגירת '+asOf+' · ':''}${sec?'זנב = 5 שבועות אחורה':'עמידה על נקודה מציגה את הזנב שלה'}</span></div>
    <div id="rmChart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="מפת רוטציה: ${sec?'סקטורים':'תעשיות'} לפי חוזק ב-3 חודשים ומומנטום בחודש האחרון מול S&P 500. הרשימות שמתחת מציגות את אותם נתונים.">${tint}${grid}${corner}${marks}<g id="rmHot"></g>${hits}</svg><div id="rmTip" hidden></div></div>
    <div class="rmax"><span>ימינה = חזק מהמדד ב-3 חודשים</span><span>הצירים: נקודות אחוז מול S&P 500</span><span>שמאלה = חלש מהמדד ב-3 חודשים</span></div>
    <p class="rmch">${chg}</p><div class="rmls">${lists}</div>
    <p class="legend">איך זה מחושב: הציר האופקי = תשואת 3 חודשים (63 ימי מסחר) פחות תשואת S&P 500 (קרן הסל SPY) באותם ימים, בנקודות אחוז. הציר האנכי = אותו חישוב לחודש האחרון (21 ימי מסחר). סקטור = שינוי המחיר של קרן הסל שלו, בלי דיבידנדים. תעשייה = חציון המניות שלה באתר (3 מניות ומעלה). הזנב = אותה נקודה כל 5 ימי מסחר, 5 שבועות אחורה. בטבלת הסקטורים התקופות קלנדריות, ולכן המספרים שם שונים מעט. מניה שנכנסה לאתר לאחרונה נספרת כאן רק אחרי שנצברה לה היסטוריה מלאה, ולכן בתעשייה שלה המספר יכול להיות שונה מטבלת התעשיות. המפה מתארת את העבר ואינה חוזה את ההמשך. מידע בלבד, לא ייעוץ השקעות.</p>`;
  RMS={L,tail,heads,W,H,sec}; }
/* hover layer: the tail and the name of one point, and a small card with its figures and a link to its page */
function rmHot(k){ const S=RMS, g=$('rmHot'), tip=$('rmTip'); if(!S||!g||!tip) return; const i=S.L.findIndex(o=>o.k===k), o=S.L[i];
  document.querySelectorAll('#rmBody a.rmr.hot').forEach(a=>a.classList.remove('hot'));
  if(!o){ g.innerHTML=''; tip.hidden=true; return; }
  const c=RM_Q[o.q][2], P=S.tail(o), [hx,hy]=S.heads[i], f=v=>v.toFixed(1), n=o.p.length;
  g.innerHTML=`<polyline points="${P.map(p=>f(p[0])+','+f(p[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`+P.slice(0,-1).map(p=>`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="2.6" fill="${c}"/>`).join('')+`<circle cx="${f(hx)}" cy="${f(hy)}" r="7" fill="${c}" stroke="var(--text)" stroke-width="2"/>`;
  const a=[...document.querySelectorAll('#rmBody a.rmr')].find(a=>a.dataset.rmk===k); if(a) a.classList.add('hot');
  tip.innerHTML=`<b><bdi>${esc(o.nm)}</bdi>${o.tk?` <span class="num">${esc(o.tk)}</span>`:''}</b><small>${esc(o.he)}${o.he?' · ':''}${RM_Q[o.q][0]}</small>
    <div><span>3 חודשים מול S&P 500</span><span class="num ${rmCl(o.x)}">${rmSg(o.x)}</span></div><div><span>חודש אחרון מול S&P 500</span><span class="num ${rmCl(o.y)}">${rmSg(o.y)}</span></div>
    <div><span title="3 חודשים / חודש">לפני ${(n/2-1)} שבועות</span><span class="num">${rmSg(o.p[0])} / ${rmSg(o.p[1])}</span></div><a href="${o.href}">${S.sec?'לעמוד הסקטור':'לעמוד התעשייה'} ←</a>`;
  tip.hidden=false; const box=$('rmChart'), k2=box.clientWidth/S.W, tw=tip.offsetWidth, th=tip.offsetHeight; let x=hx*k2+14, y=hy*k2+14;
  if(x+tw>box.clientWidth-4) x=hx*k2-14-tw; if(x<4) x=4; if(y+th>box.clientHeight-4) y=Math.max(4,hy*k2-14-th);
  tip.style.left=x+'px'; tip.style.top=y+'px'; }
document.addEventListener('click',e=>{ const t=e.target; if(!t.closest) return; const b=t.closest('[data-rmv]'); if(b){ RMV=b.dataset.rmv; renderRotMap(); return; }
  if(!RMS||t.closest('#rmTip')) return; const h=t.closest('#rmChart [data-rmk]'); rmHot(h?h.dataset.rmk:''); });
document.addEventListener('mouseover',e=>{ const h=RMS&&e.target.closest&&e.target.closest('#rmBody [data-rmk]'); if(h) rmHot(h.dataset.rmk); });
addEventListener('resize',()=>{ clearTimeout(renderRotMap.t); renderRotMap.t=setTimeout(()=>{ if(CURPG==='market'&&MSUB==='rotation') renderRotMap(); },150); });
