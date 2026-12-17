/* Israel housing in plain words (housing.json from scripts/housing.py, CBS). Everything is by quarter: the dwellings index (the two two-month periods that start
   in the quarter), rent and CPI (three months), the average wage (three months). Shekel values: the CBS average price and average rent of the anchor quarter, moved
   to the other quarters by the indices (an estimate; the page says so). Charts are drawn at the host's real width, so their text stays readable on a phone */
let HS=null, HSQ=null, HSR='10Y', HSD={}, HSH=null, HSIV=null; const HSC={}, HSI={ltv:50,yrs:null,rate:null}; let HSTB='now';   /* HSTB: the open topic of the housing page */
function hsQuarters(D){ const dw=new Map(D.dw), rt=new Map(D.rent), cp=new Map(D.cpi), wg=new Map(D.wage), out=[], p2=n=>String(n).padStart(2,'0');
  for(let y=+D.wage[0][0].slice(0,4); y<=+D.asOf.slice(0,4); y++) for(let q=1;q<=4;q++){ const m=(q-1)*3+1, k=i=>`${y}-${p2(m+i)}`, av=(M,ks)=>ks.every(x=>M.has(x))?ks.reduce((a,x)=>a+M.get(x),0)/ks.length:null;
    const r={q:`${y}-Q${q}`,dw:av(dw,[k(0),k(1)]),rent:av(rt,[k(0),k(1),k(2)]),cpi:av(cp,[k(0),k(1),k(2)]),wage:av(wg,[k(0),k(1),k(2)])}; if(r.dw!=null&&r.rent!=null&&r.cpi!=null&&r.wage!=null) out.push(r); }
  return out; }
const hsQn=q=>`רבעון ${q[6]}, ${q.slice(0,4)}`;
/* a line chart: S = [{n,c,v:[[quarter,value],…],dash}], o = {fmt, tf (axis), base (dashed reference), area, end (value at the line's end), marks:[{i,t}], band:{i0,i1,t}, lab} */
function hsChart(id,S,o){ const host=$(id); if(!host||!host.clientWidth||!S.length||S[0].v.length<2) return; o=o||{};
  const W=Math.max(280,Math.round(host.clientWidth)), small=W<480, H=small?210:250, pt=o.band||o.marks?28:14, pb=22, n=S[0].v.length;
  const A=S.flatMap(z=>z.v.map(x=>x[1])); let lo=Math.min(...A), hi=Math.max(...A); if(o.base!=null){ lo=Math.min(lo,o.base); hi=Math.max(hi,o.base); }
  const pad=(hi-lo)*.12||1, y0=lo-pad, y1=hi+pad, f=o.fmt||(v=>String(Math.round(v))), tk=ocTicks(y0,y1,4), pl=Math.max(30,12+Math.max(...(tk.v||[0]).map(v=>String((o.tf||f)(v)).length))*6.6), pr=o.end===false?12:14+Math.max(...S.map(z=>String(f(z.v[n-1][1])).length))*7.6, X=i=>pl+(W-pl-pr)*i/(n-1), Y=v=>pt+(y1-v)/(y1-y0)*(H-pt-pb), R=v=>v.toFixed(1);
  let g=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(S.map(z=>z.n).join(', '))}">`;
  if(o.band&&o.band.i0>=0){ const xa=X(o.band.i0-.5), xb=X(o.band.i1+.5); g+=`<rect x="${R(xa)}" y="${pt}" width="${R(xb-xa)}" height="${H-pt-pb}" fill="var(--muted)" opacity=".1"/><text x="${R((xa+xb)/2)}" y="${pt-8}" font-size="10.5" fill="var(--muted)" text-anchor="middle">${o.band.t}</text>`; }
  (tk.v||[]).forEach(v=>{ const yy=Y(v); if(yy<pt-2||yy>H-pb+2) return; g+=`<line x1="${pl}" x2="${W-pr}" y1="${R(yy)}" y2="${R(yy)}" stroke="var(--line)"/><text x="${pl-7}" y="${R(yy+4)}" font-size="11" fill="var(--muted)" text-anchor="end">${(o.tf||f)(v)}</text>`; });
  if(o.base!=null) g+=`<line x1="${pl}" x2="${W-pr}" y1="${R(Y(o.base))}" y2="${R(Y(o.base))}" stroke="var(--muted)" stroke-dasharray="2 3" opacity=".7"/>`;
  const yrs=[]; S[0].v.forEach((x,i)=>{ const t=o.xt?o.xt(x[0],i):(String(x[0]).endsWith('Q1')?x[0].slice(0,4):null); if(t!=null) yrs.push([i,t]); });   /* x labels: years, or the chart's own (o.xt) */ const stp=Math.max(1,Math.ceil(yrs.length*40/(W-pl-pr)));
  yrs.forEach(([i,y],k)=>{ if((yrs.length-1-k)%stp) return; g+=`<text x="${R(X(i))}" y="${H-5}" font-size="11" fill="var(--muted)" text-anchor="middle">${y}</text>`; });
  S.forEach((z,k)=>{ const pts=z.v.map((x,i)=>R(X(i))+','+R(Y(x[1]))).join(' ');
    if(o.area&&!k) g+=`<polygon points="${R(X(0))},${H-pb} ${pts} ${R(X(n-1))},${H-pb}" fill="${z.c}" opacity=".1"/>`;
    g+=`<polyline fill="none" stroke="${z.c}" stroke-width="${z.dash?1.4:2}"${z.dash?' stroke-dasharray="4 4"':''} stroke-linejoin="round" stroke-linecap="round" points="${pts}"/>`; });
  if(o.end!==false){ const E=S.map(z=>({c:z.c,v:z.v[n-1][1],y:Y(z.v[n-1][1])})).sort((a,b)=>a.y-b.y); for(let i=1;i<E.length;i++) if(E[i].y-E[i-1].y<14) E[i].y=E[i-1].y+14;   /* end values that would overlap move apart */
    E.forEach(d=>{ g+=`<circle cx="${R(X(n-1))}" cy="${R(Y(d.v))}" r="3.5" fill="${d.c}" stroke="var(--panel)" stroke-width="1.5"/><text x="${R(X(n-1)+8)}" y="${R(d.y+4)}" font-size="12" font-weight="700" fill="var(--text)">${f(d.v)}</text>`; }); }
  (o.marks||[]).forEach(m=>{ const v=S[0].v[m.i][1], x=Math.max(pl+36,Math.min(W-pr-36,X(m.i))), y=Y(v); g+=`<circle cx="${R(X(m.i))}" cy="${R(y)}" r="3.5" fill="${S[0].c}" stroke="var(--panel)" stroke-width="1.5"/><text x="${R(x)}" y="${R(y-10)}" font-size="11.5" font-weight="600" fill="var(--text)" text-anchor="middle" paint-order="stroke" stroke="var(--panel)" stroke-width="4">${m.t}</text>`; });
  g+=`<g class="hsh" style="display:none"><line y1="${pt}" y2="${H-pb}" stroke="var(--muted)" stroke-dasharray="2 3"/>${S.map(z=>`<circle r="4" fill="${z.c}" stroke="var(--panel)" stroke-width="1.5"/>`).join('')}</g></svg><div class="hstip" hidden></div>`;
  host.innerHTML=g; HSC[id]={S,X,Y,n,W,pl,pr,f,lab:o.lab||hsQn}; }
function hsDraw(){ Object.entries(HSD).forEach(([id,x])=>hsChart(id,x.S,x.o)); }
/* hover or touch: a line on the nearest quarter and a small box with every series' value */
document.addEventListener('pointermove',e=>{ const h=e.target.closest&&e.target.closest('.hsw'); if(HSH&&HSH!==h){ const g=HSH.querySelector('.hsh'), t=HSH.querySelector('.hstip'); if(g) g.style.display='none'; if(t) t.hidden=true; HSH=null; }
  const c=h&&HSC[h.id]; if(!c) return; const g=h.querySelector('.hsh'), tp=h.querySelector('.hstip'); if(!g||!tp) return; HSH=h;
  const x=e.clientX-h.getBoundingClientRect().left, i=Math.max(0,Math.min(c.n-1,Math.round((x-c.pl)/(c.W-c.pl-c.pr)*(c.n-1)))), xx=c.X(i), ln=g.querySelector('line');
  g.style.display=''; ln.setAttribute('x1',xx); ln.setAttribute('x2',xx); g.querySelectorAll('circle').forEach((ci,k)=>{ ci.setAttribute('cx',xx); ci.setAttribute('cy',c.Y(c.S[k].v[i][1])); });
  tp.hidden=false; tp.innerHTML=`<b>${c.lab(c.S[0].v[i][0])}</b>`+c.S.map(z=>`<span><i style="background:${z.c}"></i>${z.n}<em dir="ltr">${c.f(z.v[i][1])}</em></span>`).join(''); const tw=tp.offsetWidth; tp.style.left=Math.max(4,Math.min(c.W-tw-4,xx>c.W/2?xx-tw-12:xx+12))+'px'; });
let HSRT=0; window.addEventListener('resize',()=>{ clearTimeout(HSRT); HSRT=setTimeout(()=>{ if($('hsC1')&&$('hsC1').offsetParent) hsDraw(); },150); });
async function renderHousing(){ const el=$('hsBody'); if(!el) return;
  if(!HS){ try{ HS=await (await fetch('housing.json',{cache:'no-cache'})).json(); HSQ=hsQuarters(HS); }catch(e){ HS=null; el.innerHTML='<div class="mut">הנתונים לא נטענו.</div>'; return; } }
  const Q=HSQ, n=Q.length, A=HS.anchor||{}, aq=Q.find(r=>r.q===A.q); if(n<8||!aq){ el.innerHTML='<div class="mut">אין מספיק נתונים.</div>'; return; }
  const L=Q[n-1], P=Q[n-5], T=n>40?Q[n-41]:null, price=r=>A.price*r.dw/aq.dw, rent=r=>A.rent*r.rent/aq.rent, ratio=r=>price(r)/r.wage, share=r=>rent(r)/r.wage*100;
  const pc=(a,b)=>(a/b-1)*100, d1={dw:pc(L.dw,P.dw),rent:pc(L.rent,P.rent),wage:pc(L.wage,P.wage)}, N=v=>Math.round(v).toLocaleString('en-US'), ab=v=>Math.abs(v).toFixed(1)+'%', sg=v=>(v>=0?'+':'')+Math.round(v)+'%';
  const MT=HS.mort&&HS.mort.rate>0?HS.mort:null, ym=d=>{ const [y,m]=d.split('-'); return `${+m}.${y}`; }; if(HSI.rate==null) HSI.rate=MT?Math.round(MT.rate*10)/10:4.5;
  HSIV={price:price(L),rent:rent(L)};
  const RL=HS.real&&HS.real.ltv>0&&HS.real.yrs>0?HS.real:null, HH=HS.hh&&HS.hh.net>0?HS.hh:null, wY=HH?Q.filter(r=>r.q.startsWith(HH.y+'-')):[], hhN=HH&&wY.length===4?HH.net*L.wage/(wY.reduce((t,r)=>t+r.wage,0)/4):null;   /* the household's net income today: the survey year's figure moved by the average wage (an estimate) */
  if(HSI.yrs==null) HSI.yrs=RL?Math.round(RL.yrs):25;
  const est=L.q!==A.q, rN=Math.round(ratio(L)), dN=rN-Math.round(ratio(P)), iR=Q.reduce((m,r,i)=>ratio(r)>ratio(Q[m])?i:m,0), iS=Q.reduce((m,r,i)=>share(r)>share(Q[m])?i:m,0), sN=share(L);
  const i20=Q.findIndex(r=>r.q==='2020-Q2'), i21=Q.findIndex(r=>r.q==='2021-Q1'), band=i20>=0&&i21>=0?{i0:i20,i1:i21,t:'קורונה'}:null;
  const tile=(k,v,u,d,sub)=>`<div class="hsti"><span class="k">${k}</span><div class="v"><b dir="ltr">${v}</b><span>${u}</span></div><div class="d">${typeof d==='string'?d:`<em dir="ltr">${d>=0?'▲':'▼'} ${ab(d)}</em> בשנה האחרונה`}</div><small>${sub}</small></div>`, MD=HS.median&&HS.median.v>0?HS.median:null;
  const cov=band?'<p class="hscap">האזור המסומן הוא תקופת הקורונה. עובדים בשכר נמוך יצאו לחל"ת, והמשכורת הממוצעת קפצה זמנית. לכן המספר שם נראה נמוך מהמציאות.</p>':'';
  const srcT=est?'אומדן לפי מדד הלמ"ס · '+hsQn(L.q):'הלמ"ס · '+hsQn(L.q), cmp=L=>`<ul class="hscmp">${L.filter(Boolean).map(([k,v,c])=>`<li${c?` class="${c}"`:''}>${k}<b dir="ltr">${v}</b></li>`).join('')}</ul>`;
  /* the range of the "what rose more" part */
  const i0=Math.max(0,HSR==='5Y'?n-21:HSR==='10Y'?n-41:0), B=Q[i0], rgT=HSR==='ALL'||i0===0?`מאז ${B.q.slice(0,4)}`:`ב-${Math.round((n-1-i0)/4)} השנים האחרונות`;
  const IT=[['מחירי דירות','#5b8cff','dw'],['משכורת ממוצעת','#a855f7','wage'],['שכר דירה','#f59e0b','rent'],['מחירים במשק (אינפלציה)','#8b949e','cpi']].map(([nm,c,k])=>({nm,c,k,v:pc(L[k],B[k])})), mx=Math.max(...IT.map(x=>x.v),1), gv=k=>IT.find(x=>x.k===k).v, rel=(a,b,nm,nn)=>Math.abs(a-b)<3?'בערך כמו '+nn:(a>b?'יותר ':'פחות ')+nm;   /* under 3 points apart: 'about the same' */
  /* new or second-hand, and the supply of new dwellings: CBS counts by month and by quarter (original data). Sales and construction are shown as a 12-month sum, so the season does not show */
  const mn=d=>new Date(+d.slice(0,4),+d.slice(5)-1,1).toLocaleDateString('he-IL',{month:'long',year:'numeric'}), m2=d=>{ const y=+d.slice(0,4), m=+d.slice(5), f=k=>new Date(2001,k-1,1).toLocaleDateString('he-IL',{month:'long'}); return m===12?`${f(12)} ${y}–${f(1)} ${y+1}`:`${f(m)}–${f(m+1)} ${y}`; },   /* an index month is a two-month period */
    xy=d=>d.slice(5)==='01'?d.slice(0,4):null, roll=(a,k)=>a.map((x,i)=>i<k-1?null:[x[0],a.slice(i-k+1,i+1).reduce((t,y)=>t+y[1],0)]).filter(Boolean), lg=L=>`<div class="hslg">${L.map(([nm,c])=>`<span><i style="background:${c}"></i>${nm}</span>`).join('')}</div>`, s1=v=>`<bdi dir="ltr">${(v>=0?'+':'')+v.toFixed(1)}%</bdi>`, up=v=>(v>=0?'עלו':'ירדו')+' ב-'+Math.abs(Math.round(v))+'%', X2={};
  let secNS='', secSP='', subT='';
  if(HS.new&&HS.old&&HS.dwn&&HS.new.length>24&&HS.new.length===HS.old.length&&HS.new[0][0]===HS.old[0][0]){ const rn=roll(HS.new,12), ro=roll(HS.old,12), a=rn[rn.length-1][1], b=ro[ro.length-1][1], to=rn[rn.length-1][0], sbL=(HS.sub||[]).slice(-12), sb=sbL.length===12&&sbL[11][0]===to?sbL.reduce((t,x)=>t+x[1],0):0, i12=Math.max(0,rn.findIndex(x=>x[0]>='2012-01'));
    const dA=new Map(HS.dw), DN=HS.dwn.filter(x=>x[0]>='2019-01'&&dA.has(x[0])), ln=DN.length;
    if(ln>13){ const b0=DN[0], pn=DN.map(x=>[x[0],pc(x[1],b0[1])]), pa=DN.map(x=>[x[0],pc(dA.get(x[0]),dA.get(b0[0]))]), yN=pc(DN[ln-1][1],DN[ln-13][1]), yA=pc(dA.get(DN[ln-1][0]),dA.get(DN[ln-13][0]));
      if(sb) subT=` מתוך הדירות החדשות שנמכרו ב-12 החודשים האחרונים, ${Math.round(sb/a*100)}% נמכרו בסבסוד ממשלתי.`;
      secNS=`<div class="hsk"><h3>דירות חדשות או יד שנייה?</h3><p class="hsl">דירה חדשה קונים מקבלן. דירה יד שנייה קונים מבעלים קודמים.</p>
      <div class="hsg2"><div><h4>מה קונים יותר?</h4><p class="hsl">ב-12 החודשים האחרונים נמכרו <b>${N(a)}</b> דירות חדשות (${Math.round(a/(a+b)*100)}%) ו-<b>${N(b)}</b> יד שנייה.</p><div class="hsct">דירות שנמכרו, סכום של 12 חודשים</div><div class="hsw" id="hsC5"></div>${lg([['חדשות','#14b8a6'],['יד שנייה','#94a3b8']])}</div>
      <div><h4>מה התייקר יותר?</h4><p class="hsl">מאז תחילת ${b0[0].slice(0,4)} מחירי הדירות החדשות ${up(pn[ln-1][1])}, ומחירי כלל הדירות ${up(pa[ln-1][1])}.</p><div class="hsct">שינוי במחיר מאז תחילת ${b0[0].slice(0,4)}</div><div class="hsw" id="hsC6"></div>${lg([['דירות חדשות','#14b8a6'],['כלל הדירות','#5b8cff']])}</div></div></div>`;
      X2.hsC5={S:[{n:'חדשות',c:'#14b8a6',v:rn.slice(i12)},{n:'יד שנייה',c:'#94a3b8',v:ro.slice(i12)}],o:{fmt:N,xt:xy,lab:d=>'12 חודשים עד '+mn(d)}};
      X2.hsC6={S:[{n:'דירות חדשות',c:'#14b8a6',v:pn},{n:'כלל הדירות',c:'#5b8cff',v:pa}],o:{base:0,fmt:sg,xt:xy,lab:m2}}; } }
  if(HS.unsold&&HS.msup&&HS.st&&HS.dn&&HS.act&&HS.unsold.length>13&&HS.msup.length===HS.unsold.length){ const U=HS.unsold, MS=HS.msup, u=U[U.length-1], uP=U[U.length-13], m=MS[MS.length-1], mP=MS[MS.length-13], iM=MS.reduce((k,x,i)=>x[1]>MS[k][1]?i:k,0), qn=d=>`${d.slice(0,4)}-Q${Math.ceil(+d.slice(5)/3)}`, r4=a=>roll(a,4).map(x=>[qn(x[0]),x[1]]).filter(x=>x[0]>='2012'), rs=r4(HS.st), rd=r4(HS.dn), ok=rs.length>8&&rs.length===rd.length&&rs[0][0]===rd[0][0], s4=rs[rs.length-1], d4=rd[rd.length-1], ac=HS.act[HS.act.length-1];
    secSP=`<div class="hsk"><h3>כמה דירות חדשות מחכות לקונה?</h3><div class="hskg"><div><div class="hsbig s"><b>${N(u[1])}</b><span>דירות</span></div>
      <p class="hsl">דירות חדשות שהקבלנים עוד לא מכרו, בסוף ${mn(u[0])}. בקצב המכירות של היום ייקח <b>${m[1].toFixed(1)} חודשים</b> (${+(m[1]/12).toFixed(1)===2?'כשנתיים':'כ-'+(+(m[1]/12).toFixed(1))+' שנים'}) למכור את כולן.</p>
      ${cmp([['לפני שנה',N(uP[1])],[`בתחילת ${U[0][0].slice(0,4)}`,N(U[0][1])],['חודשים למכירה, לפני שנה',mP[1].toFixed(1)]])}</div>
      <div><div class="hsw" id="hsC7"></div></div></div></div>
      ${ok?`<div class="hsk"><h3>כמה בונים?</h3><p class="hsl">בשנה שהסתיימה ב${hsQn(s4[0])} התחילו לבנות <b>${N(s4[1])}</b> דירות וסיימו לבנות <b>${N(d4[1])}</b>. בסוף הרבעון היו <b>${N(ac[1])}</b> דירות בבנייה.</p><div class="hsw" id="hsC9"></div>${lg([['התחילו לבנות','#38bdf8'],['סיימו לבנות','#84cc16']])}</div>`:''}`;
    X2.hsC7={S:[{n:'נותרו למכירה',c:'#14b8a6',v:U}],o:{fmt:N,xt:xy,lab:mn}};
    if(ok) X2.hsC9={S:[{n:'התחילו לבנות',c:'#38bdf8',v:rs},{n:'סיימו לבנות',c:'#84cc16',v:rd}],o:{fmt:N,lab:q=>'שנה עד '+hsQn(q)}}; }
  let secR='';
  if(RL){ const loan=price(L)*RL.ltv/100, eq=price(L)-loan, rt=MT?MT.rate:4.6, r=rt/1200, nn=Math.round(RL.yrs*12), pay=loan*r/(1-Math.pow(1+r,-nn));
    secR=`<div class="hsk"><h3>איך קונים דירה בפועל?</h3><p class="hsl">עם הון עצמי גדול ומשכנתה ארוכה. כך זה נראה בדירה ממוצעת, לפי הממוצעים של בנק ישראל:</p>
      <div class="hsg2"><div><div class="hssp" dir="rtl" role="img" aria-label="מחיר הדירה: ${100-RL.ltv}% הון עצמי, ${RL.ltv}% משכנתה"><span class="eq" style="width:${100-RL.ltv}%"><b dir="ltr">₪${N(eq)}</b><small>הון עצמי ${100-RL.ltv}%</small></span><span class="ln" style="width:${RL.ltv}%"><b dir="ltr">₪${N(loan)}</b><small>משכנתה ${RL.ltv}%</small></span></div>
        <p class="hsl">משכנתה ל-${Math.round(RL.yrs)} שנה, בריבית של ${rt}%: החזר של <b><bdi dir="ltr">₪${N(pay)}</bdi> בחודש</b>.</p></div>
      <div>${cmp([[`משכנתה ממוצעת בפועל (${RL.loanAsOf})`,'₪'+N(RL.loan)],[`החזר חודשי ראשון בפועל (${RL.payAsOf})`,'₪'+N(RL.pay)],hhN&&['ההחזר מתוך ההכנסה נטו של משק בית ממוצע',(pay/hhN*100).toFixed(0)+'%'],hhN&&['ההון העצמי, בשנות הכנסה נטו של משק בית',(eq/hhN/12).toFixed(1)],RL.pti30&&[`משכנתאות שבהן ההחזר מעל 30% מההכנסה (${RL.payAsOf})`,RL.pti30+'%']])}</div></div></div>`; }
  const covS=band?'<p class="hscap">קורונה: עובדים בשכר נמוך יצאו לחל"ת, והמשכורת הממוצעת קפצה זמנית.</p>':'';
  const T5=[['now','בקיצור'],['buy','קנייה'],['rent','שכירות'],(secSP||secNS)&&['mkt','היצע'],['inv','השקעה']].filter(Boolean); if(!T5.some(t=>t[0]===HSTB)) HSTB='now';
  const pane=(k,h)=>`<div data-hstp="${k}"${HSTB===k?'':' hidden'}>${h}</div>`;
  el.innerHTML=`<div class="hstb" role="group" aria-label="נושאים בעמוד">${T5.map(([k,l])=>`<button type="button" data-hstb="${k}" aria-pressed="${HSTB===k}" class="${HSTB===k?'on':''}">${l}</button>`).join('')}</div>
    ${pane('now',`<div class="hssum"><span class="tag">בשורה אחת · ${hsQn(L.q)}</span>דירה ממוצעת עולה <b>${(price(L)/1e6).toFixed(2)} מיליון ₪</b>, שהם <b>${rN} משכורות ממוצעות</b>.${RL?` בפועל קונים אותה עם כ-${100-RL.ltv}% הון עצמי ומשכנתה לכ-${Math.round(RL.yrs)} שנה.`:''}</div>
    <div class="hst${MD?' q4':''}">${tile('דירה ממוצעת',(price(L)/1e6).toFixed(2),'מיליון ₪',d1.dw,srcT)}${tile('שכירות ממוצעת',N(rent(L)),'₪ לחודש',d1.rent,srcT)}${tile('משכורת ממוצעת',N(L.wage),'₪ לחודש, ברוטו',d1.wage,'הלמ"ס · '+hsQn(L.q))}${MD?tile('משכורת חציונית',N(MD.v),'₪ לחודש, ברוטו','חצי מהשכירים מרוויחים פחות','ביטוח לאומי · '+MD.period):''}</div>
    ${secR}`)}
    ${pane('buy',`<div class="hsk"><h3>כמה משכורות צריך כדי לקנות דירה?</h3><div class="hskg"><div><div class="hsbig"><b>${rN}</b><span>משכורות</span></div>
      <p class="hsl">כלומר <b>${(ratio(L)/12).toFixed(1)} שנות עבודה</b> של אדם אחד, אם כל המשכורת (ברוטו) הולכת לדירה.${hhN?` לפי ההכנסה נטו של משק בית ממוצע: <b>${(price(L)/hhN/12).toFixed(1)} שנים</b>.`:''}</p><p class="hsfx" dir="ltr">₪${N(price(L))} ÷ ₪${N(L.wage)} = ${rN}</p>
      ${cmp([['לפני שנה',Math.round(ratio(P))],T&&['לפני 10 שנים',Math.round(ratio(T))],[`השיא (${Q[iR].q.slice(0,4)})`,Math.round(ratio(Q[iR]))],MD&&['לפי המשכורת החציונית',Math.round(price(L)/MD.v),'md']])}</div><div><div class="hsw" id="hsC1"></div>${covS}</div></div></div>
    <div class="hsk"><div class="hskt"><h3>מה התייקר יותר ${rgT}?</h3><div class="hsrg" role="group" aria-label="טווח">${[['5Y','5 שנים'],['10Y','10 שנים'],['ALL','מ-'+Q[0].q.slice(0,4)]].map(([k,l])=>`<button data-hsr="${k}" class="${HSR===k?'on':''}">${l}</button>`).join('')}</div></div>
      <p class="hsl">המשכורת הממוצעת עלתה ${rel(gv('wage'),gv('dw'),'ממחירי הדירות','מחירי הדירות')}, ו${rel(gv('wage'),gv('rent'),'משכר הדירה','שכר הדירה')}.</p>
      <div class="hsbars">${[...IT].sort((a,b)=>b.v-a.v).map(x=>`<div class="hsbr"><span>${x.nm}</span><div class="t"><i style="width:${Math.max(1.5,x.v/mx*100).toFixed(1)}%;background:${x.c}"></i></div><b dir="ltr">${sg(x.v)}</b></div>`).join('')}</div>
      <div class="hsw" id="hsC3"></div><div class="hslg">${IT.map(x=>`<span><i style="background:${x.c}"></i>${x.nm}</span>`).join('')}</div></div>`)}
    ${pane('rent',`<div class="hsk"><h3>כמה מהמשכורת הולך על שכירות?</h3><div class="hskg"><div><div class="hsbig"><b>${Math.round(sN)}%</b><span>מהמשכורת</span></div>
      <p class="hsl">שכר דירה ממוצע מול משכורת ממוצעת אחת, ברוטו.${hhN?` מההכנסה נטו של משק בית ממוצע: <b>${Math.round(rent(L)/hhN*100)}%</b>.`:''}</p><p class="hsfx" dir="ltr">₪${N(rent(L))} ÷ ₪${N(L.wage)} = ${sN.toFixed(1)}%</p>
      ${cmp([['לפני שנה',share(P).toFixed(1)+'%'],T&&['לפני 10 שנים',share(T).toFixed(1)+'%'],[`השיא (${Q[iS].q.slice(0,4)})`,share(Q[iS]).toFixed(1)+'%'],MD&&['לפי המשכורת החציונית',(rent(L)/MD.v*100).toFixed(1)+'%','md']])}</div><div><div class="hsw" id="hsC2"></div>${covS}</div></div>
      ${RL&&RL.rentPaid?`<p class="hscap">${RL.rent}% ממשקי הבית גרים בשכירות. בפועל הם שילמו בממוצע <bdi dir="ltr">₪${N(RL.rentPaid)}</bdi> בחודש ב-${RL.rentPaidAsOf}, לפי סקר הוצאות משק הבית של הלמ"ס. זה סקר אחר ושנה אחרת מהשכירות הממוצעת שכאן.</p>`:''}</div>`)}
    ${secSP||secNS?pane('mkt',secSP+secNS):''}
    ${pane('inv',`<div class="hsk"><h3>דירה להשקעה: האם השכירות מכסה את המשכנתה?</h3><p class="hsl">קונים דירה ממוצעת, לווים חלק מהמחיר מהבנק ומשכירים אותה בשכירות ממוצעת. האם השכירות מכסה את ההחזר החודשי?</p>
      <div class="hsin"><label><span>כמה לווים מהבנק<b data-hsiv="ltv"></b></span><input type="range" min="10" max="50" step="5" value="${HSI.ltv}" data-hsi="ltv" aria-label="שיעור המימון"><small>מתוך מחיר הדירה. עד 50% לדירה להשקעה</small></label>
        <label><span>לכמה שנים<b data-hsiv="yrs"></b></span><input type="range" min="10" max="30" step="1" value="${HSI.yrs}" data-hsi="yrs" aria-label="תקופת המשכנתה בשנים"><small>עד 30 שנה</small></label>
        <label><span>ריבית בשנה<b data-hsiv="rate"></b></span><input type="range" min="2" max="8" step="0.1" value="${HSI.rate}" data-hsi="rate" aria-label="ריבית שנתית"><small>${MT?`ממוצע לפי בנק ישראל: ${MT.rate}% (${ym(MT.asOf)})`:''}</small></label></div>
      <div class="hskg w2"><div id="hsInvOut"></div><div><div class="hsct">ההחזר החודשי לבנק, לפי החלק מהמחיר שלווים (10% עד 50%)</div><div class="hsw" id="hsC4"></div><div class="hslg"><span><i style="background:#ec4899"></i>החזר לבנק</span><span><i style="background:#f59e0b"></i>שכירות</span></div><p class="hscap" id="hsC4n"></p></div></div></div>`)}
    <details class="hsdt"><summary>איך זה מחושב, ומאיפה הנתונים</summary><ul>
      <li><b>ברוטו ונטו:</b> ברוטו הוא המשכורת לפני מס, ביטוח לאומי ופנסיה. הסכום שנכנס לבנק (נטו) נמוך יותר.</li>
      <li><b>דירה ממוצעת:</b> מחיר העסקה הממוצע בשוק החופשי (בלי דירות בסבסוד ממשלתי) שפרסמה הלמ"ס ל${hsQn(A.q)}: ₪${N(A.price)}. לשאר הרבעונים המחיר הזה מוזז לפי מדד מחירי הדירות של הלמ"ס, ולכן הם אומדן.</li>
      <li><b>שכירות ממוצעת:</b> שכר הדירה הממוצע בשכירות חופשית שפרסמה הלמ"ס ל${hsQn(A.q)}: ₪${N(A.rent)} לחודש. לשאר הרבעונים הוא מוזז לפי סעיף שכר הדירה במדד המחירים לצרכן.</li>
      <li><b>משכורת ממוצעת:</b> שכר חודשי ממוצע ברוטו למשרת שכיר, מנוכה עונתיות, ממוצע של שלושת חודשי הרבעון (הלמ"ס, לפי נתוני הביטוח הלאומי).</li>
      ${MD?`<li><b>משכורת חציונית:</b> חצי מהשכירים מרוויחים פחות ממנה. משכורות גבוהות מאוד מושכות את הממוצע למעלה, ולכן החציונית קרובה יותר למשכורת של עובד רגיל. ₪${N(MD.v)} לשכיר, לפי דוח השכר של הביטוח הלאומי ל${MD.period}. זה הנתון האחרון שפורסם. הוא ישן יותר ממחירי הדירות שכאן, ולכן המספרים שלפיו יוצאים מעט גבוהים.</li>`:''}
      <li><b>במציאות:</b> ממוצעי המשכנתאות הם נתוני בנק ישראל, כפי שפורסמו בדוח מבקר המדינה על שוק המשכנתאות (יוני 2026) ובעיתונות הכלכלית. הם מעודכנים ידנית ולא כולם מאותה תקופה, והתקופה כתובה ליד כל מספר. הדוגמה מחשבת החזר חודשי קבוע (שפיצר) בריבית הממוצעת במסלול קבועה לא צמודה.</li>
      ${HH?`<li><b>משק בית ממוצע:</b> משק בית הוא כל מי שגר יחד בדירה. הכנסה כספית נטו לחודש (אחרי מס, מכל המקורות) של כלל משקי הבית, מסקר הוצאות משק הבית של הלמ"ס ל-${HH.y}: ₪${N(HH.net)} (ברוטו ₪${N(HH.gross)}, ${HH.earn} מפרנסים בממוצע). הסכום להיום הוא אומדן: הנתון מוזז לפי השינוי בשכר הממוצע מאז ${HH.y}.</li>`:''}
      <li><b>משכורות לדירה:</b> מחיר הדירה חלקי המשכורת. בלי מס, בלי משכנתא ובלי הוצאות מחיה.</li>
      <li><b>דירה להשקעה:</b> החזר חודשי קבוע (שפיצר) בריבית קבועה לכל התקופה.${MT?` ריבית ברירת המחדל היא הממוצע במשכנתאות חדשות במסלול קבועה לא צמודה לפי בנק ישראל (${MT.rate}%, ${ym(MT.asOf)}).`:''} בנק ישראל מגביל משכנתה לדירה להשקעה ל-50% ממחיר הדירה ול-30 שנה. החישוב לא כולל מס רכישה, מס על השכירות, תחזוקה, ביטוחים ותקופות בלי שוכר.</li>
      <li><b>חדשות ויד שנייה:</b> מספר הדירות שנמכרו בכל חודש לפי הלמ"ס, נתונים מקוריים, בסכום של 12 חודשים. מדד מחירי הדירות החדשות של הלמ"ס זמין מסוף 2018 וכולל גם דירות בסבסוד ממשלתי. הלמ"ס לא מפרסמת מדד נפרד לדירות יד שנייה.${subT} הנתונים של החודשים האחרונים מתעדכנים בדיעבד.</li>
      <li><b>דירות שנותרו למכירה:</b> דירות חדשות שלא נמכרו עד סוף החודש, נתונים מקוריים. "חודשים למכירה" הוא "חודשי היצע" של הלמ"ס: כמה חודשים יידרשו למכור את כל המלאי בקצב המכירות האחרון. זה חישוב על נתוני מגמה, בהנחה שלא נוספות דירות חדשות למלאי.</li>
      <li><b>התחלות וגמר בנייה:</b> דירות לפי רבעון, בסכום של ארבעה רבעונים. הנתונים מתפרסמים באיחור של כמה חודשים ומתעדכנים בדיעבד.</li>
      <li><b>אחוזי השינוי:</b> לפי המדדים של הלמ"ס, שמנכים שינויים בהרכב ובאיכות הדירות. לכן הם שונים מעט מהשינוי במחיר הממוצע.</li>
      <li><b>קורונה (2020–2021):</b> עובדים בשכר נמוך יצאו לחל"ת, והמשכורת הממוצעת קפצה זמנית. היחסים למשכורת בתקופה הזו נראים נמוכים מהמציאות.</li>
      <li>הנתונים עודכנו ב-${HS.asOf.split('-').reverse().map(Number).join('.')}. מידע בלבד, לא ייעוץ השקעות.</li></ul></details>`;
  HSD={hsC1:{S:[{n:'משכורות לדירה',c:'#5b8cff',v:Q.map(r=>[r.q,ratio(r)])}],o:{band,marks:iR<n-3?[{i:iR,t:'שיא: '+Math.round(ratio(Q[iR]))}]:[]}},
    hsC2:{S:[{n:'שכירות מתוך המשכורת',c:'#f59e0b',v:Q.map(r=>[r.q,share(r)])}],o:{band,fmt:v=>v.toFixed(1)+'%',tf:v=>Math.round(v)+'%'}},
    hsC3:{S:IT.map(x=>({n:x.nm,c:x.c,dash:x.k==='cpi',v:Q.slice(i0).map(r=>[r.q,pc(r[x.k],B[x.k])])})),o:{base:0,fmt:sg,band:band&&band.i1-i0>=0?{i0:Math.max(0,band.i0-i0),i1:band.i1-i0,t:band.t}:null}}};
  Object.assign(HSD,X2); hsDraw(); hsInv(); }
/* an investment apartment: the monthly payment of a fixed-rate mortgage (equal payments) on the average apartment against the average rent, for the chosen terms */
function hsInv(){ const out=$('hsInvOut'); if(!out||!HSIV) return; const {price,rent}=HSIV, N=v=>Math.round(v).toLocaleString('en-US'), r=HSI.rate/1200, n=HSI.yrs*12, fac=r>0?r/(1-Math.pow(1+r,-n)):1/n;
  const loan=price*HSI.ltv/100, pay=loan*fac, gap=rent-pay, mx=Math.max(rent,pay), be=rent/fac/price*100, xs=[]; for(let k=10;k<=50;k++) xs.push(k);
  document.querySelectorAll('[data-hsiv]').forEach(b=>{ const k=b.dataset.hsiv; b.textContent=k==='ltv'?HSI.ltv+'%':k==='yrs'?HSI.yrs+' שנים':HSI.rate.toFixed(1)+'%'; });
  const bar=(nm,v,c)=>`<div class="hsbr"><span>${nm}</span><div class="t"><i style="width:${(v/mx*100).toFixed(1)}%;background:${c}"></i></div><b dir="ltr">₪${N(v)}</b></div>`;
  out.innerHTML=`<div class="hsbars hsvs">${bar('שכירות בחודש',rent,'#f59e0b')}${bar('החזר לבנק בחודש',pay,'#ec4899')}</div>
    <p class="hsl"><b>השכירות מכסה ${Math.round(rent/pay*100)}% מההחזר.</b> ${gap>=0?`נשארים <bdi dir="ltr">₪${N(gap)}</bdi> בחודש אחרי ההחזר.`:`חסרים <bdi dir="ltr">₪${N(-gap)}</bdi> בכל חודש, שמשלמים מהכיס.`}</p>
    <ul class="hscmp"><li>מחיר הדירה<b dir="ltr">₪${N(price)}</b></li><li>כסף עצמי, "הון עצמי" (${100-HSI.ltv}%)<b dir="ltr">₪${N(price-loan)}</b></li><li>הלוואה מהבנק, משכנתה (${HSI.ltv}%)<b dir="ltr">₪${N(loan)}</b></li><li>השכירות מספיקה להחזר אם לווים עד<b dir="ltr">${be>=50?'50%':Math.floor(be)+'%'}</b></li><li>שכירות של שנה מתוך המחיר (תשואה)<b dir="ltr">${(rent*12/price*100).toFixed(1)}%</b></li></ul>
    <p class="hscap">החישוב לא כולל מס רכישה, מס על השכירות, תחזוקה, ביטוחים וחודשים בלי שוכר.</p>`;
  const cn=$('hsC4n'); if(cn) cn.textContent=be>=50?'בתנאים האלה השכירות מספיקה להחזר גם בהלוואה של 50% מהמחיר.':be<10?'בתנאים האלה השכירות לא מספיקה להחזר גם בהלוואה של 10% מהמחיר.':`הקווים נפגשים בהלוואה של בערך ${Math.floor(be)}% מהמחיר. עד שם השכירות מספיקה להחזר. מעבר לזה מוסיפים כסף מהכיס בכל חודש.`;
  HSD.hsC4={S:[{n:'החזר לבנק',c:'#ec4899',v:xs.map(k=>[k,price*k/100*fac])},{n:'שכירות',c:'#f59e0b',dash:1,v:xs.map(k=>[k,rent])}],o:{fmt:v=>'₪'+N(v),xt:v=>v%10===0?v+'%':null,lab:v=>'הלוואה של '+v+'% מהמחיר',marks:HSI.ltv<50?[{i:HSI.ltv-10,t:'₪'+N(pay)}]:[]}};
  hsChart('hsC4',HSD.hsC4.S,HSD.hsC4.o); }
document.addEventListener('input',e=>{ const k=e.target&&e.target.dataset&&e.target.dataset.hsi; if(!k) return; HSI[k]=+e.target.value; hsInv(); });
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-hsr]'); if(!b) return; HSR=b.dataset.hsr; renderHousing(); });
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-hstb]'); if(!b) return; HSTB=b.dataset.hstb;
  document.querySelectorAll('[data-hstb]').forEach(x=>{ const on=x===b; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on); });
  document.querySelectorAll('[data-hstp]').forEach(p=>{ p.hidden=p.dataset.hstp!==HSTB; }); hsDraw(); });
