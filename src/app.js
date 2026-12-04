{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,cls='')=>`<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ST={on:['On time','on-time'],late:['Late','late'],dis:['Disrupted','disrupted'],nd:['No recent data','no-data']};
const badge=(s,text)=>`<span class="badge ${s}">${ic('status-'+ST[s][1])}${esc(text||ST[s][0])}</span>`;
const COL={on:'#2f8f6b',late:'#9a6400',dis:'#c2412d',nd:'#8a8f98'};
const app=$('#app'), view=$('#view');

/* ---------- state ---------- */
let scen='normal'; try{ scen=localStorage.getItem('orrery-scenario')||'normal'; }catch(e){}
if(!SCENARIOS[scen]) scen='normal';
const sent={}; // customer -> time
const S=()=>SCENARIOS[scen];

/* ---------- helpers ---------- */
const portName=p=>PORTS[p].name;
function crumbs(items){ $('#crumbs').innerHTML=items.map((it,i)=>{ const last=i===items.length-1; return `<li>${i?ic('chevron-right'):''}${last?`<span aria-current="page">${esc(it[0])}</span>`:`<a href="${it[1]}">${esc(it[0])}</a>`}</li>`; }).join(''); }
function staleBanner(){ if(!S().stale) return ''; return `<div class="banner" role="status">${badge('nd','Live updates stopped')}<span>3 operators haven’t sent data since 10:12 UTC. Everything below is the last known picture and may be out of date.</span><button class="btn" data-act="retry">Try again</button></div>`; }
function disBanner(code){ if(scen!=='disrupted'||S().status[code]!=='dis') return ''; return `<div class="banner dis" role="status">${badge('dis','Disrupted')}<span>Port Said is closed for about 24 hours after a storm. Ships on this route are holding at sea.</span><a class="lk" href="#/port/PSD">See everything it affects ${ic('arrow-right')}</a></div>`; }
function routeTrips(code){ if(code==='FEN') return ['FEN-0412','FEN-0415','FEN-0409'].map(id=>({id,...TRIPS[id]})).concat(onTimeTrips('FEN',8,0)); return onTimeTrips(code,ROUTES[code].trips,ROUTE_ORDER.indexOf(code)*3); }
function findTrip(id){ if(TRIPS[id]) return {id,...TRIPS[id]}; const code=id.split('-')[0]; if(!ROUTES[code]) return null; return routeTrips(code).find(t=>t.id===id)||null; }

/* ---------- network drawing ---------- */
function routeStyle(s){ if(s==='on') return {w:2,glow:0,dash:''}; if(s==='nd') return {w:4,glow:0,dash:'5 5'}; return {w:5,glow:14,dash:''}; }
const PH=matchMedia('(max-width:900px)');
function routeGroups(dOf,st){ const order=ROUTE_ORDER.slice().sort((a,b)=>(st[a]==='on'?0:1)-(st[b]==='on'?0:1)); let g='';
  for(const code of order){ const d=dOf(code), s=st[code], y=routeStyle(s), c=COL[s];
    g+=`<g class="route" data-route="${code}" tabindex="0" role="link" aria-label="${code}, ${esc(ROUTES[code].name)}: ${ST[s][0].toLowerCase()}. Open the route." style="--hw:${s==='on'?3.5:6.5}">
      <path class="hit" d="${d}"/><path class="ring" d="${d}"/>
      ${y.glow?`<path d="${d}" stroke="${c}" stroke-opacity=".18" stroke-width="${y.glow}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:''}
      <path class="vis" d="${d}" stroke="${c}" stroke-width="${y.w}" ${y.dash?`stroke-dasharray="${y.dash}"`:''} fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`; }
  return g; }
function drawDiagram(){
  const st=S().status, hot=new Set(S().problems), v=PH.matches;
  /* phones: the same diagram turned vertical (Shanghai top, Hamburg bottom), y squeezed to 75% */
  const T=v?(x,y)=>[y,x*.75]:(x,y)=>[x,y];
  let g=v?`<g transform="matrix(0 .75 1 0 0 0)">${routeGroups(c=>ROUTES[c].d,st)}</g>`:routeGroups(c=>ROUTES[c].d,st);
  g+=`<g fill="#fff" stroke="#17181a" stroke-width="1.5" pointer-events="none">`+ROUTE_ORDER.flatMap(c=>ROUTES[c].dots.map(([x,y])=>{const [a,b]=T(x,y); return `<circle cx="${a}" cy="${b}" r="3.5"/>`;})).join('')+(()=>{const [a,b]=T(552.5,242.5); return `<circle cx="${a}" cy="${b}" r="13" stroke-width="2"/>`;})()+`</g>`;
  const L=v?{SHA:[428,34,'start'],NGB:[428,101,'start'],SIN:[428,199,'start'],CMB:[428,297,'start'],JEA:[222,418,'end'],PSD:[428,537,'start'],ALG:[428,612,'start'],RTM:[250,642,'middle'],ANT:[330,686,'middle'],HAM:[204,720,'start']}
    :{SHA:[15,442],NGB:[111,442],SIN:[232,438],CMB:[324,383],JEA:[528,212],PSD:[687,430],ALG:[785,430],ANT:[900,331],RTM:[803,253],HAM:[909,172]};
  g+=Object.entries(L).map(([p,[x,y,a]])=>`<text class="lbl${hot.has(p)?' hot':''}" x="${x}" y="${y}"${a?` text-anchor="${a}"`:''}>${portName(p)}</text>`).join('');
  const mp={CMB:T(392,407),PSD:T(710,403)};
  g+=marker(S().marker,mp,1);
  return `<svg class="net${v?' v':''}" viewBox="${v?'156 8 350 722':'0 150 968 420'}" role="group" aria-label="Network diagram of the main Asia–Europe routes">${g}</svg>`;
}
function drawMap(){
  const st=S().status, v=PH.matches, k=v?2.4:1, P=GEO.ports;
  let g=`<path d="${GEO.dots}" stroke="#dededa" stroke-width="${v?6:3.4}" stroke-linecap="round" fill="none"/>`+routeGroups(c=>GEO.lanes[c],st);
  const lab=v?{SHA:[915,236,'end'],SIN:[814,500,'middle'],CMB:[649,458,'middle'],JEA:[477,250,'middle'],PSD:[320,208,'middle'],ALG:[50,256,'start'],RTM:[200,104,'start']}
    :Object.fromEntries(Object.entries({SHA:[-62,-4],NGB:[-48,14],SIN:[-20,22],CMB:[-58,18],JEA:[-66,8],PSD:[-30,-12],ALG:[-10,22],RTM:[-72,-2],ANT:[-14,22],HAM:[8,-8]}).map(([p,[dx,dy]])=>[p,[P[p][0]+dx,P[p][1]+dy]]));
  g+=Object.keys(P).map(p=>`<circle cx="${P[p][0]}" cy="${P[p][1]}" r="${4*k}" fill="#fff" stroke="#17181a" stroke-width="1.5" vector-effect="non-scaling-stroke" pointer-events="none"/>`).join('');
  g+=Object.entries(lab).map(([p,[x,y,a]])=>`<text class="lbl${S().problems.includes(p)?' hot':''}" x="${x}" y="${y}"${a?` text-anchor="${a}"`:''}>${portName(p)}</text>`).join('');
  g+=marker(S().marker,{CMB:P.CMB,PSD:P.PSD},k);
  return `<svg class="net${v?' m':''}" viewBox="${v?'30 40 940 480':'0 0 968 640'}" role="group" aria-label="Map of the main Asia–Europe routes">${g}</svg>`;
}
function marker(m,pos,k=1){ if(!m) return ''; const [x,y]=pos[m.port], c=COL[m.kind], name=portName(m.port), K=n=>+(n*k).toFixed(1);
  const shape=m.kind==='late'?`<path d="M${x} ${y-K(7)}L${x+K(6.5)} ${y+K(5)}H${x-K(6.5)}Z" fill="${c}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`
    :`<path d="M${x} ${y-K(8)}L${x+K(8)} ${y}L${x} ${y+K(8)}L${x-K(8)} ${y}Z" fill="${c}" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  return `<g class="hold" tabindex="0" role="button" aria-expanded="false" aria-controls="hold-callout" aria-label="${name}: ${m.kind==='late'?'hold-up':'closed'}. Show what it affects.">
    <circle class="pulse" cx="${x}" cy="${y}" r="${K(14)}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${K(16)}" fill="${c}" opacity=".14"/>
    <circle class="hold-hit" cx="${x}" cy="${y}" r="${K(22)}" fill="transparent"/>${shape}</g>`; }
function callout(){ const m=S().marker; if(!m) return ''; const pos='';
  if(m.port==='CMB') return `<div class="callout" id="hold-callout" ${pos}><div class="t">${badge('late')}<b>FEN</b></div><h3>Far East–North Europe</h3><p>3 of this route’s 11 trips are running late. The hold-up starts at Colombo.</p><a class="lk" href="#/route/FEN">See the 3 late trips ${ic('arrow-right')}</a></div>`;
  return `<div class="callout" id="hold-callout" ${pos}><div class="t">${badge('dis')}<b>3 routes</b></div><h3>Port Said is closed</h3><p>Closed for about 24 hours after a storm. FEN, AMX and GEX can’t get through; their ships are holding at sea.</p><a class="lk" href="#/port/PSD">See everything it affects ${ic('arrow-right')}</a></div>`; }
/* ---------- views ---------- */
function vNetwork(q){
  const mode=q.get('view')==='map'?'map':'diagram'; crumbs([['Network']]);
  const st=S().status, counts={on:0,late:0,dis:0,nd:0}; ROUTE_ORDER.forEach(c=>counts[st[c]]++);
  const att=ROUTE_ORDER.filter(c=>st[c]!=='on');
  const attLines={late:{FEN:['+2 days','3 of 11 trips late · hold-up at Colombo']},dis:{FEN:['held','Can’t pass Port Said · also delayed at Colombo'],AMX:['held','Can’t pass Port Said · 4 ships holding'],GEX:['held','Can’t pass Port Said · 2 ships holding']},nd:{NEX:['6 h ago','No update from one operator for 6 hours, so we can’t tell if it’s on time.']}};
  const attHtml=att.map(c=>{ const s=st[c], l=(attLines[s]||{})[c]||['','']; return `<a class="att ${s}" href="#/route/${c}"><div class="r1">${badge(s)}<small>${l[0]}</small></div><div class="nm"><b>${c}</b>${esc(ROUTES[c].name)}</div><p>${l[1]}</p></a>`; }).join('');
  const okN=counts.on;
  const probs=S().problems.map(p=>{ const I=PORT_ISSUES[p]; return `<div style="margin-top:10px">${badge(I.kind,portName(p))}<p class="empty" style="font-size:12px;margin:8px 0">${esc(I.short)}</p><a class="lk" href="#/port/${p}">See everything it affects ${ic('arrow-right')}</a></div>`; }).join('')||`<p class="empty">No port problems right now.</p>`;
  return `${staleBanner()}
  <div class="head"><div><h1>Network</h1><div class="meta">Main Asia–Europe routes · ${S().stale?'last updated ':'updated '}${S().updated}</div></div><div class="sum">${esc(S().summary)}</div></div>
  <div class="grid">
    <section class="card" aria-labelledby="map-h">
      <div class="card-h"><h2 id="map-h">Routes, coloured by status</h2><span class="note">${S().stale?'Last known picture · 10:12 UTC':'10 of 40 ports'}</span>
        <nav class="toggle" aria-label="View"><a href="#/network" ${mode==='diagram'?'aria-current="page"':''}>Diagram</a><a href="#/network?view=map" ${mode==='map'?'aria-current="page"':''}>Map</a></nav></div>
      <p class="swipe">${S().marker?'Tap the pulsing marker for details.':''}</p><div class="mapwrap ${S().stale?'stale':''}"><div class="netscroll">${mode==='map'?drawMap():drawDiagram()}</div>${callout()}<div class="rtip" aria-hidden="true"></div></div>
      <div class="legend">${badge('on','On time · '+counts.on)}${badge('late','Late · '+counts.late)}${badge('dis','Disrupted · '+counts.dis)}${badge('nd','No recent data · '+counts.nd)}<span class="hint">${S().marker?`<span class="hint-hold">${matchMedia('(hover:hover)').matches?'Hover':'Tap'} the pulsing marker for details. </span>`:''}${mode==='map'?'Real geography. Switch to Diagram to compare stops.':'Thin = on time. A dot on a line = that route stops there; no dot = it sails past.'}</span></div>
    </section>
    <aside class="col">
      <section class="card"><div class="card-h"><h2>Needs attention</h2><span class="note">${att.length}</span></div>${attHtml}
        <div class="att on" style="display:flex;gap:8px;align-items:center">${badge('on','+'+okN+' routes')}<small>${att.length?'all on time':'all on time · nothing needs attention'}</small></div></section>
      <section class="card"><div class="card-h"><h2>Ports with problems</h2></div>${probs}</section>
    </aside>
  </div>`;
}
function axisHtml(code,hold){ const r=ROUTES[code]; return `<div class="label" style="margin-top:4px">Stops on this route</div><div class="axis">${r.stops.map((p,i)=>`<span class="${p===hold?'hold':''}" style="left:${(i/(r.stops.length-1)*100).toFixed(2)}%">${portName(p)}</span>`).join('')}</div>`; }
function vRoute(code){
  const r=ROUTES[code]; if(!r) return vMissing('route',code); const s=S().status[code];
  crumbs([['Network','#/network'],['Route']]);
  const trips=routeTrips(code), late=trips.filter(t=>t.s==='late'), ok=trips.filter(t=>t.s!=='late');
  const sumTxt=late.length?`${late.length} of ${trips.length} trips late`:s==='nd'?'No update for 6 hours':`All ${trips.length} trips on time`;
  const tripRow=t=>`<div class="trip late"><div><div class="id">${t.id} ${badge('late','Late · '+t.chg)}</div><div class="ship">${t.ship}</div><small>${t.line2}</small><small>${t.line3.replace(/now (.+)$/,'now <b>$1</b>')}</small><a class="lk" href="#/trip/${t.id}">Open trip ${ic('arrow-right')}</a></div><div><div class="bar" style="--s:${Math.round(t.pos*100)}%"><i></i></div><div class="bar-l">${t.where}</div></div></div>`;
  const okList=`<ul class="ontime" id="okl" ${late.length?'hidden':''}>${ok.map(t=>`<li><a href="#/trip/${t.id}"><b>${t.id}</b></a><span>${t.ship} · ${t.where}</span>${badge(s==='nd'?'nd':'on',s==='nd'?'No recent data':'On time')}</li>`).join('')}</ul>`;
  const rail = code==='FEN' ? `<section class="card why"><div class="card-h"><h2>Why it’s late</h2></div>${badge('late','Colombo')}<p>Too many ships waiting to unload. Ships arriving now wait about 2 extra days for a berth.</p><a class="lk" href="#/port/CMB">See everything it affects ${ic('arrow-right')}</a></section>
     <section class="card"><div class="card-h"><h2>Impact on this route</h2></div><dl class="kv"><dt>Late trips</dt><dd>3 of 11</dd><dt>Containers on them</dt><dd>2,447</dd><dt>Customers to warn</dt><dd>2</dd><dt>Biggest delay</dt><dd>+2 days</dd></dl></section>`
   : s==='nd' ? `<section class="card why"><div class="card-h"><h2>Why we can’t tell</h2></div>${badge('nd')}<p>${ROUTE_NOTES.NEX.why}</p></section>`
   : `<section class="card"><div class="card-h"><h2>Nothing needs attention</h2></div><p class="empty">Every trip on ${code} is on time. Orrery will show this route here again if that changes.</p></section>`;
  return `${staleBanner()}${disBanner(code)}
  <div class="head"><div><a class="back" href="#/network">${ic('arrow-left')}Network</a><h1><span class="code">${code}</span>${esc(r.name)}</h1>
    <div class="meta"><span class="nw">${portName(r.stops[0])} ${ic('arrow-right')}<span class="sr">to</span> ${portName(r.stops.at(-1))}</span> · ${r.stops.length} stops · ${trips.length} trips under way · updated ${S().updated}</div></div>
    <div class="sum">${badge(late.length?'late':s==='nd'?'nd':s==='dis'?'dis':'on')}<span class="sub">${sumTxt}</span></div></div>
  <div class="grid"><section class="card"><div class="card-h"><h2>Trips on this route</h2><span class="note">${late.length?'Late trips first, then by departure':'By departure'}</span></div>
    ${axisHtml(code,late.length?'CMB':null)}
    ${late.map(tripRow).join('')}
    ${late.length?`<div class="more">${badge('on','+'+ok.length+' trips')}all on time · next arrival Hamburg 6 Dec<button class="lk" data-act="more" aria-expanded="false" aria-controls="okl">Show all ${trips.length} ${ic('chevron-down')}</button></div>`:''}
    ${okList}
    ${late.length?`<div class="leg2"><span><i></i>Sailed</span><span><i class="todo"></i>Still to sail</span><span><i class="ship" style="background:var(--text)"></i>Ship now</span><span><i class="late"></i>Late from here</span><span>${ic('status-late')}Where the hold-up is</span></div>`:''}
  </section><aside class="col">${rail}</aside></div>`;
}
function vTrip(id){
  const t=findTrip(id); if(!t) return vMissing('trip',id); const r=ROUTES[t.route];
  crumbs([['Network','#/network'],['Route','#/route/'+t.route],['Trip']]);
  if(t.s!=='late'){ return `${staleBanner()}<div class="head"><div><a class="back" href="#/route/${t.route}">${ic('arrow-left')}${t.route} · ${esc(r.name)}</a><h1><span class="code">${t.id}</span>${t.ship}</h1><div class="meta">${t.where} · next: ${t.next} · updated ${S().updated}</div></div><div class="sum">${badge('on')}<span class="sub">No delays on this trip</span></div></div>
    <div class="grid"><section class="card"><div class="card-h"><h2>Stops, in order</h2></div><table class="stops"><thead><tr><th>Stop</th><th>What’s happening</th><th>Planned</th><th>Expected now</th><th>Change</th></tr></thead><tbody>${r.stops.map((p,i)=>`<tr><td><b>${portName(p)}</b></td><td>On schedule</td><td class="num">${3+i*3} Dec</td><td class="num"><b>${3+i*3} Dec</b></td><td>${badge('on','On time')}</td></tr>`).join('')}</tbody></table></section>
    <aside class="col"><section class="card"><div class="card-h"><h2>Nothing needs attention</h2></div><p class="empty">This trip is on time at every stop.</p></section></aside></div>`; }
  const hold=t.hold;
  return `${staleBanner()}${disBanner(t.route)}
  <div class="head"><div><a class="back" href="#/route/${t.route}">${ic('arrow-left')}${t.route} · ${esc(r.name)}</a><h1><span class="code">${t.id}</span>${t.ship}</h1><div class="meta">${t.left} · ${t.boxes} containers on board · updated ${S().updated}</div></div>
    <div class="sum">${badge('late','Late · '+t.chg)}<span class="sub">Delay starts at ${portName(hold)}</span></div></div>
  <div class="grid"><section class="card"><div class="card-h"><h2>Stops, in order</h2><span class="note">Dates are arrival dates, ship’s local time</span></div>
    <div class="more" style="margin:0 0 8px">${badge('on','+'+t.sailed.split(', ').length+' stops')}${t.sailed} · all on time</div>
    <table class="stops"><thead><tr><th>Stop</th><th>What’s happening</th><th>Planned</th><th>Expected now</th><th>Change</th></tr></thead><tbody>
    ${t.stops.map(x=>`<tr class="${x.here?'here':''}"><td><b>${portName(x.p)}</b>${x.tag?`<small>${x.tag}</small>`:''}</td><td>${x.what}</td><td class="num">${x.plan}</td><td class="num"><b>${x.now}</b></td><td>${badge('late',x.chg)}</td></tr>`).join('')}
    </tbody></table>
    <div class="leg2"><span><i></i>Sailed</span><span><i class="ship" style="background:var(--late)"></i>Ship is here</span><span><i class="todo"></i>Still to come</span><span>${ic('status-late')}Where the hold-up is</span></div></section>
  <aside class="col"><section class="card why"><div class="card-h"><h2>Why it’s late</h2></div>${badge('late',portName(hold))}<p>${t.why}</p><a class="lk" href="#/port/${hold}">See everything it affects ${ic('arrow-right')}</a></section>
    <section class="card"><div class="card-h"><h2>Containers to look at</h2><span class="note">${t.boxes}</span></div>
      ${t.containers.length?`<p class="empty">All ${t.boxes} are ${t.chg.replace('+','')} late. These belong to customers who need a warning:</p><ul class="clist">${t.containers.map(c=>{const C=CONTAINERS[c]; return `<li><a href="#/container/${c}"><b>${C.id}</b><span>${C.customer} · ${portName(C.dest)}${sent[C.customer]?' · notice sent':''}</span></a></li>`;}).join('')}</ul>`:`<p class="empty">No customer on this trip has a delivery due before the new dates.</p>`}
      ${findField('Find a container number…')}</section></aside></div>`;
}
function findField(ph){ return `<form class="find" data-act="find" role="search" style="margin-top:8px">${ic('search')}<label class="sr" for="f-${ph.length}">Find a container</label><input id="f-${ph.length}" name="q" placeholder="${ph}" autocomplete="off" style="width:100%"></form>`; }
function vContainer(key){
  const C=CONTAINERS[key]; if(!C) return vNoFind(key); const t=findTrip(C.trip), r=ROUTES[t.route];
  crumbs([['Network','#/network'],['Route','#/route/'+t.route],['Trip','#/trip/'+t.id],['Container']]);
  const n=sent[C.customer];
  return `${staleBanner()}
  <div class="head"><div><a class="back" href="#/trip/${t.id}">${ic('arrow-left')}${t.id} · ${t.ship}</a><h1 class="mono">${C.id} ${badge('late','Late · +2 days')}</h1>
    <div class="meta">${C.size.startsWith('40')?'40 ft container':'Container'} · ${C.customer} · ${C.from} ${ic('arrow-right')}<span class="sr">to</span> ${portName(C.dest)} · updated ${S().updated}</div></div>
    ${findField('Find another container number…')}</div>
  <div class="grid"><div class="col">
    <section class="card" aria-labelledby="ans-h"><div class="card-h"><h2 id="ans-h" class="label" style="font-weight:500">The short answer</h2><button class="btn" data-act="copy" style="margin-left:auto">${ic('copy')}<span>Copy answer for the customer</span></button></div>
      <p class="answer" id="answer">${C.answer}</p>
      <div class="facts">${C.facts.map(f=>`<div>${f[0]}<b>${f[1]}</b>${f[2]}</div>`).join('')}</div></section>
    <section class="card"><div class="card-h"><h2>This container’s journey</h2></div><ol class="journey">${C.journey.map(j=>`<li class="${j[2]==='here'?'here':j[2]==='done'?'':'todo'}">${j[0]}<small>${j[1]}${j[2]!=='done'&&j[2]!=='here'?` <i>${j[2]}</i>`:j[2]==='here'?' <i>· here now</i>':''}</small></li>`).join('')}</ol></section>
    <section class="card"><div class="card-h"><h2>What happens next</h2></div><p class="empty" style="font-size:13px;margin:0">${C.next}</p></section></div>
  <aside class="col">
    <section class="card"><div class="card-h"><h2>Customer</h2></div><div style="font-weight:600;font-size:15px">${C.customer}</div><p class="empty" style="font-size:12px;margin:4px 0">Collecting at ${portName(C.dest)} · ${C.boxesForCustomer} containers on this trip</p>
      <p class="empty" style="font-size:12px;margin:0 0 12px" id="notice-state">${n?`<span class="sent">${ic('check')}Delay notice sent at ${n}</span>`:'No delay notice sent yet'}</p>
      <button class="btn ${n?'':'primary'} wide" data-act="notify" data-who="${esc(C.customer)}" data-key="${key}">${n?'Send an update':'Send delay notice'}</button></section>
    <section class="card"><div class="card-h"><h2>Container details</h2></div><dl class="kv"><dt>Size</dt><dd>${C.size}</dd><dt>Contents</dt><dd>${C.contents}</dd><dt>Booking ref</dt><dd class="mono" style="font-weight:500">${C.ref}</dd><dt>Weight</dt><dd>${C.weight}</dd></dl></section>
    <section class="card"><div class="card-h"><h2>Same trip</h2></div><p class="empty" style="font-size:13px;margin:0 0 10px">${t.boxes-1} other containers on ${t.id} are also 2 days late.</p><a class="lk" href="#/trip/${t.id}">Open the trip ${ic('arrow-right')}</a></section>
  </aside></div>`;
}
function vPort(p){
  const I=PORT_ISSUES[p]; if(!I||!S().problems.includes(p)) return vPortOk(p);
  crumbs([['Network','#/network'],['Port: '+portName(p),'#/port/'+p],['Everything it affects']]);
  const cust=I.customers, pending=cust.filter(c=>!sent[c.name]);
  return `${staleBanner()}
  <div class="head"><div><a class="back" href="#/network">${ic('arrow-left')}Network</a><h1>${portName(p)} ${badge(I.kind,I.badge)}</h1><div class="meta">Port, ${PORTS[p].country} · ${I.headline} · updated ${S().updated}</div></div><div class="sum">${I.reaches}</div></div>
  <section class="card"><div class="card-h"><h2>What the ${portName(p)} ${I.kind==='dis'?'closure':'hold-up'} reaches</h2><span class="note">Read left to right</span></div>
    <div class="reach">
      <div><span class="label">The port</span>${badge(I.kind,portName(p))}<p class="empty" style="font-size:13px;margin:8px 0 12px">${I.detail}</p><div class="stat"><span>Ships waiting</span><b>${I.waiting}</b></div><div class="stat"><span>Expected to clear</span><b>${I.clear}</b></div></div>
      <div><span class="label">Routes that stop here</span>${I.routes.map(r=>`<a class="ritem" href="#/route/${r.code}"><div class="top2"><b>${r.code}</b>${badge(r.s)}</div><div class="nm">${esc(ROUTES[r.code].name)}</div><p>${r.line}</p></a>`).join('')}</div>
      <div><span class="label">Trips through ${portName(p)}</span>${I.trips.map(t=>{ const real=findTrip(t.id); const inner=`<div class="top2"><b>${t.id}</b>${badge(I.kind==='dis'?'dis':'late',t.chg)}</div><p>${t.where}</p>`; return real?`<a class="ritem" href="#/trip/${t.id}">${inner}</a>`:`<div class="ritem">${inner}</div>`; }).join('')}<div class="ritem"><div class="top2">${badge(I.kind==='dis'?'dis':'on',I.tripsMore.label)}</div><p>${I.tripsMore.line}</p></div></div>
      <div><span class="label">Customers to warn</span>${cust.map(c=>`${c.container?`<a class="ritem" href="#/container/${c.container}">`:'<div class="ritem">'}<div class="nm" style="margin:0">${c.name}</div><p>${c.line}</p><p>${sent[c.name]?`<span class="sent">${ic('check')}Notice sent at ${sent[c.name]}</span>`:'No delay notice sent yet'}</p>${c.container?'</a>':'</div>'}`).join('')}
        ${pending.length?`<button class="btn primary wide" style="margin-top:12px" data-act="notify-all" data-port="${p}">Warn ${pending.length===2?'both':pending.length===cust.length?'all '+pending.length:pending.length} customer${pending.length>1?'s':''}</button>`:`<p class="sent" style="margin-top:12px">${ic('check')}Every customer has been warned</p>`}
        <p class="empty" style="font-size:12px;margin-top:10px">${I.note}</p></div>
    </div>
    <div class="na"><span><span class="label">Not affected</span><br>${I.notAffected}</span><a class="lk" href="#/network">Show on the network ${ic('arrow-right')}</a></div>
  </section>`;
}
function vPortOk(p){ if(!PORTS[p]) return vMissing('port',p); crumbs([['Network','#/network'],['Port: '+portName(p)]]);
  return `<div class="head"><div><a class="back" href="#/network">${ic('arrow-left')}Network</a><h1>${portName(p)} ${badge('on','Running normally')}</h1><div class="meta">Port, ${PORTS[p].country} · updated ${S().updated}</div></div></div><section class="card"><p class="empty">Nothing at ${portName(p)} is holding up any route right now.</p><a class="lk" href="#/network">Back to the network ${ic('arrow-right')}</a></section>`; }
function vNoFind(q){ crumbs([['Network','#/network'],['Search']]);
  return `<div class="nofind">${ic('search')}<h1>No container “${esc(q)}”</h1><p>Check the number for a missing digit. In this prototype, try <a href="#/container/ORRU2047193">ORRU 204719 3</a> or <a href="#/container/ORRU3118520">ORRU 311852 0</a>.</p>${findField('Find a container number…')}</div>`; }
function vMissing(kind,id){ crumbs([['Network','#/network'],['Not found']]); return `<div class="nofind">${ic('search')}<h1>No ${kind} “${esc(id)}”</h1><p><a href="#/network">Back to the network</a></p></div>`; }

/* ---------- router ---------- */
function parse(){ const h=location.hash.replace(/^#/,'')||'/network'; const [path,qs]=h.split('?'); return {parts:path.split('/').filter(Boolean),q:new URLSearchParams(qs||'')}; }
let lastKey='';
function render(){ const {parts,q}=parse(); const [a,b]=parts; let html,title;
  if(a==='route'){ html=vRoute(b); title=`${b} route`; }
  else if(a==='trip'){ html=vTrip(b); title=`Trip ${b}`; }
  else if(a==='container'){ html=vContainer(b); title=`Container ${b}`; }
  else if(a==='port'){ html=vPort(b); title=`Port ${b}`; }
  else if(a==='search'){ html=vNoFind(decodeURIComponent(b||'')); title='Search'; }
  else { html=vNetwork(q); title='Network'; }
  view.innerHTML=html; document.title=`${title} · Orrery`;
  const key=parts.join('/'); if(key!==lastKey){ window.scrollTo(0,0); const h=$('h1',view); if(h&&lastKey){ h.tabIndex=-1; h.focus({preventScroll:true}); } lastKey=key; }
  bindView(); syncProto();
}
window.addEventListener('hashchange',render);
PH.addEventListener('change',()=>render());

/* ---------- interactions ---------- */
function bindView(){
  const wrap=$('.mapwrap',view); if(!wrap) return; const tip=$('.rtip',wrap); let last=0;
  const hold=$('.hold',wrap), co=$('#hold-callout',wrap); let hideT;
  if(hold&&co){
    const placeCo=()=>{ const w=wrap.getBoundingClientRect(), h=$('.hold-hit',hold).getBoundingClientRect(), cw=co.offsetWidth, ch=co.offsetHeight;
      const cx=h.left+h.width/2-w.left, top=h.top-w.top, bot=h.bottom-w.top, above=top-ch-6>=0;
      const l=Math.max(0,Math.min(w.width-cw,cx-cw/2)); co.style.left=l+'px'; co.style.top=(above?top-ch-6:bot+6)+'px';
      co.style.transformOrigin=`${cx-l}px ${above?'100%':'0'}`; co.classList.toggle('below',!above); };
    const open=()=>{ clearTimeout(hideT); placeCo(); co.classList.add('show'); hold.setAttribute('aria-expanded','true'); hide(); };
    const close=(now)=>{ clearTimeout(hideT); hideT=setTimeout(()=>{ co.classList.remove('show'); hold.setAttribute('aria-expanded','false'); },now?0:160); };
    const canHover=matchMedia('(hover:hover) and (pointer:fine)').matches;
    if(canHover){ hold.addEventListener('mouseenter',open); hold.addEventListener('mouseleave',()=>close()); co.addEventListener('mouseenter',open); co.addEventListener('mouseleave',()=>close()); }
    hold.addEventListener('focus',open); hold.addEventListener('blur',e=>{ if(!co.contains(e.relatedTarget)) close(); });
    co.addEventListener('focusout',e=>{ if(e.relatedTarget!==hold&&!co.contains(e.relatedTarget)) close(); });
    let wasOpen=false; hold.addEventListener('pointerdown',()=>{ wasOpen=co.classList.contains('show'); });
    hold.addEventListener('click',()=>{ wasOpen&&!canHover?close(true):open(); wasOpen=co.classList.contains('show'); });
    hold.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); $('a',co).focus(); } if(e.key==='Escape'){ e.stopPropagation(); close(true); } });
    co.addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); close(true); hold.focus(); } });
    document.addEventListener('pointerdown',e=>{ if(co.classList.contains('show')&&!co.contains(e.target)&&!hold.contains(e.target)) close(true); });
  }
  const place=(x,y)=>{ const w=wrap.getBoundingClientRect(), tw=tip.offsetWidth, th=tip.offsetHeight;
    let l=x-w.left-tw/2, t=y-w.top-th-14; if(t<0) t=y-w.top+18;
    tip.style.left=Math.max(0,Math.min(w.width-tw,l))+'px'; tip.style.top=t+'px'; };
  const show=(g,ev)=>{ const c=g.dataset.route, s=S().status[c]; tip.innerHTML=`${badge(s)}<b>${c}</b>${esc(ROUTES[c].name)}`;
    if(ev&&ev.clientX!=null) place(ev.clientX,ev.clientY);
    else { const p=g.querySelector('.vis'), pt=p.getPointAtLength(p.getTotalLength()/2), m=p.getScreenCTM(); place(pt.x*m.a+m.e, pt.y*m.d+m.f); }
    tip.classList.toggle('instant',tip.classList.contains('show')||Date.now()-last<300); tip.classList.add('show'); };
  const hide=()=>{ tip.classList.remove('show'); last=Date.now(); };
  $$('.route',wrap).forEach(g=>{ g.addEventListener('mouseenter',e=>show(g,e)); g.addEventListener('mousemove',e=>place(e.clientX,e.clientY)); g.addEventListener('focus',()=>show(g)); g.addEventListener('mouseleave',hide); g.addEventListener('blur',hide);
    g.addEventListener('click',()=>location.hash='#/route/'+g.dataset.route); g.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); location.hash='#/route/'+g.dataset.route; } }); });
}
const live=$('#live');
function toast(msg){ const old=$('.toast'); if(old) old.remove(); const t=document.createElement('div'); t.className='toast'; t.innerHTML=`${ic('check')}${esc(msg)}`; document.body.appendChild(t); live.textContent=msg; setTimeout(()=>t.remove(),2800); }
const now=()=>{ const d=new Date(Date.UTC(2026,10,30,10,44)); return '10:44 UTC'; };
function openNotify(names,msg){ const prev=document.activeElement;
  const sc=document.createElement('div'); sc.className='scrim'; sc.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-h"><h2 id="m-h">Send delay notice</h2><p>To ${esc(names.join(' and '))}. They’ll get it by email; you can edit it first.</p><label for="m-t">Message</label><textarea id="m-t">${esc(msg)}</textarea><div class="acts"><button class="btn" data-m="cancel">Cancel</button><button class="btn primary" data-m="send">Send notice</button></div></div>`;
  document.body.appendChild(sc); const ta=$('#m-t',sc); ta.focus(); ta.setSelectionRange(ta.value.length,ta.value.length);
  const close=()=>{ sc.remove(); prev&&prev.focus&&prev.focus(); };
  sc.addEventListener('click',e=>{ if(e.target===sc||e.target.dataset.m==='cancel') close(); if(e.target.dataset.m==='send'){ names.forEach(n=>sent[n]=now()); close(); render(); toast(`Delay notice sent to ${names.join(' and ')}`); } });
  sc.addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); close(); } if(e.key==='Tab'){ const f=$$('textarea,button',sc); const i=f.indexOf(document.activeElement); if(e.shiftKey&&i===0){ e.preventDefault(); f.at(-1).focus(); } else if(!e.shiftKey&&i===f.length-1){ e.preventDefault(); f[0].focus(); } } });
}
document.addEventListener('click',async e=>{
  const a=e.target.closest('[data-act]'); if(!a) return; const act=a.dataset.act;
  if(act==='more'){ const l=$('#okl'); const open=l.hidden; l.hidden=!open; a.setAttribute('aria-expanded',String(open)); a.innerHTML=open?`Show fewer ${ic('arrow-up')}`:`Show all ${$$('li',l).length+3} ${ic('chevron-down')}`; }
  if(act==='copy'){ const txt=$('#answer').textContent; try{ await navigator.clipboard.writeText(txt); }catch(err){} const sp=$('span',a), u=$('use',a); sp.textContent='Copied'; u.setAttribute('href','#i-check'); live.textContent='Answer copied'; setTimeout(()=>{ sp.textContent='Copy answer for the customer'; u.setAttribute('href','#i-copy'); },2000); }
  if(act==='notify'){ const C=CONTAINERS[a.dataset.key]; openNotify([a.dataset.who],`Hello ${a.dataset.who},\n\n${C.answer}\n\nWe’ll tell you straight away if that date changes again.`); }
  if(act==='notify-all'){ const I=PORT_ISSUES[a.dataset.port]; const names=I.customers.filter(c=>!sent[c.name]).map(c=>c.name); openNotify(names,`Hello,\n\nYour containers are on ships affected by a ${I.kind==='dis'?'closure':'hold-up'} at ${portName(a.dataset.port)}. ${I.kind==='dis'?'Ships are holding at sea until the port reopens, expected '+I.clear+'.':'They are now expected about 2 days later than planned.'} We’ll send exact new dates for each container as soon as they’re confirmed.`); }
  if(act==='retry'){ a.disabled=true; a.textContent='Checking…'; setTimeout(()=>{ setScenario('normal'); toast('Live updates are back'); },900); }
});
document.addEventListener('submit',e=>{ const f=e.target.closest('[data-act="find"]'); if(!f) return; e.preventDefault(); const raw=f.q.value.trim(); if(!raw) return; const key=raw.toUpperCase().replace(/\s+/g,''); location.hash=CONTAINERS[key]?'#/container/'+key:'#/search/'+encodeURIComponent(raw); });
document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||$('.scrim')) return; if(e.target.matches('input,textarea')) return; const {parts}=parse(); const [a,b]=parts;
  if(a==='container'){ location.hash='#/trip/'+CONTAINERS[b]?.trip; } else if(a==='trip'){ const t=findTrip(b); location.hash='#/route/'+(t?t.route:''); } else if(a==='route'||a==='port'||a==='search'){ location.hash='#/network'; } });
$('#top-find').addEventListener('submit',e=>{});

/* ---------- prototype controls ---------- */
const pb=$('#proto-btn'), pm=$('#proto-menu');
pm.innerHTML=`<fieldset><legend>Prototype · scenario</legend>${Object.entries(SCENARIOS).map(([k,v])=>`<label><input type="radio" name="scen" value="${k}">${v.label}</label>`).join('')}</fieldset><p class="fine">Switch to see how each screen handles it. All data is invented.</p>`;
pb.addEventListener('click',()=>{ const open=pm.hidden; pm.hidden=!open; pb.setAttribute('aria-expanded',String(open)); if(open) $('input:checked',pm)?.focus(); });
pm.addEventListener('change',e=>{ setScenario(e.target.value); });
document.addEventListener('click',e=>{ if(!pm.hidden&&!e.target.closest('.proto')){ pm.hidden=true; pb.setAttribute('aria-expanded','false'); } });
pm.addEventListener('keydown',e=>{ if(e.key==='Escape'){ pm.hidden=true; pb.setAttribute('aria-expanded','false'); pb.focus(); e.stopPropagation(); } });
function setScenario(k){ scen=k; try{ localStorage.setItem('orrery-scenario',k); }catch(e){} render(); }
function syncProto(){ $('#proto-label').textContent=S().label; $$('input',pm).forEach(i=>i.checked=i.value===scen); }

render();
}
