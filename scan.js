/* Rough Cut 2: scanners. Ported from the classic version (classic.html) with a new shell. */
const MODS=[
 {k:'fame',p:'pt-hatch',n:'Fame Radar',d:'People whose Wikipedia traffic just exploded, before their early stuff is repriced',
  long:'People whose Wikipedia traffic just jumped (a breakout, a viral moment, a call-up, a casting) while their early items haven\'t been repriced yet: yearbooks, first records, college programs, rookie cards, early signed items.',
  play:'Open "cheapest now" and compare it with "sold". If listings sit below recent sales, or nobody has listed the early items yet, you\'re early. Tap Why now? to see what happened and whether it will last.'},
 {k:'screen',p:'pt-dots',n:'Page to Screen',d:'Books with a film or show coming, while first editions are still cheap',
  long:'Books with a film or TV adaptation coming out, or just released. First editions of the source book often jump when the trailer or show lands.',
  play:'Buy true first printings, best signed or with a dust jacket, while the release is still months away. Sell into the hype.'},
 {k:'pros',p:'pt-vert',n:'Prospect Pulse',d:'Minor leaguers raking at AA and AAA before their call-up',
  long:'Minor leaguers 23 and under putting up big numbers at AA and AAA who haven\'t debuted in MLB yet. Their 1st Bowman cards are cheapest before the call-up.',
  play:'Target "1st Bowman" base, chrome or refractor cards in the offseason or early spring. The call-up is usually the moment to sell.'},
 {k:'res',p:'pt-cross',n:'Resolution Watch',d:'Polymarket markets whose answer may already be known',
  long:'Polymarket markets where the deadline has passed or an outcome has been proposed but the price hasn\'t reached 100%, plus markets in their final 48 hours with a strong favorite.',
  play:'Open the resolution source and check it yourself. Read the fine print before every trade: rules can have traps, results can be disputed, and settlement can take days. Size small. Kalshi blocks outside apps, so check Kalshi by hand.'},
 {k:'ref',p:'pt-brick',n:'Refund Gap',d:'Recalls where the refund is worth more than a used unit',
  long:'New U.S. product recalls (CPSC) where the maker refunds owners. When used units sell for less than the refund, the gap is the profit.',
  play:'Only count it if the refund terms allow it: some need a receipt or are limited to original buyers. Never resell a recalled item; claim the refund and dispose of it as instructed.'},
 {k:'press',p:'pt-ring',n:'First Pressing',d:'Tell an original record from a cheap reissue by its run-out codes',
  long:'Look up any album. See every pressing in order, the first pressing\'s matrix and run-out codes, and the price gap between originals and reissues.',
  play:'At thrift stores and on listings, read the letters etched in the run-out groove (the smooth part near the label) and type them into "Check a record".'},
 {k:'roy',p:'pt-dash',n:'Royalty Hunter',d:'Local musicians who may have royalties waiting unclaimed',
  long:'Musicians from your area who\'ve released music but show no songwriter ID (IPI) or ISNI in MusicBrainz. That often means they never registered, so royalties may be piling up unclaimed.',
  play:'Check them on SoundExchange and the MLC. If money is waiting, offer a flat-fee "I\'ll get you registered and paid" service. Be upfront that registering is free and they can do it themselves.'},
 {k:'dom',p:'pt-solid',n:'Backlink Graveyard',d:'Dead domains that Wikipedia still links to',
  long:'Wikipedia cites thousands of websites. When those sites die, their domains often go unregistered while the links keep pointing at them, which SEO buyers pay for.',
  play:'Register "available" domains for about $10 and resell them, or build a site on them. Never pose as the old organization or reuse its brand.'},
 {k:'esc',p:'pt-dots',n:'Escheat Auctions',d:'Unclaimed safe-deposit contents the state auctions off',
  long:'When safe-deposit boxes go unclaimed, states take the contents and auction off coins, stamps, jewelry, watches and stock certificates, often in vague lots few bidders understand.',
  play:'Find your state\'s next auction, browse the lots, and price them on eBay sold before bidding.'},
 {k:'lab',p:'pt-vert',n:'Lab Salvage',d:'Surplus lab gear that resells for far more',
  long:'Universities, hospitals and government labs dump working equipment for pennies. The same gear resells to labs, schools and hobbyists for hundreds to thousands.',
  play:'Check the surplus searches weekly. Before bidding, open the model\'s sold search to confirm resale value. Brand plus exact model number is everything.'}
];
const EXTRA={hunch:{p:'pt-dots',n:'Hunch',long:'Describe something you think is about to get valuable. Rough Cut checks two years of Wikipedia attention for the topics that would rise if you\'re right, and tells you whether you\'re early, late or imagining it.',play:'The AI picks the topics and reads the trend. Without AI you can pick the Wikipedia articles yourself and still get the numbers.'},
 assay:{p:'pt-cross',n:'Assay',long:'Photograph something at a thrift store, estate sale or in a listing. The AI says what it is, which versions are worth money, and asks you to check the exact spots that tell them apart.',play:'Answer its questions by looking at the item, then tap Narrow it down for sold searches matched to your version. It never guesses a price; the sold listings do that.'}};
const ALLK=[...MODS.map(m=>m.k),'hunch','assay'];
const VIEWS=['home','leads','settings',...ALLK];

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
async function J(u){const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
const spin=t=>`<div class="wait"><span class="drill"></span>${esc(t)}</div>`;
const pad=n=>String(n).padStart(2,'0');
const enc=encodeURIComponent;
async function pool(items,n,fn){const res=[];let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const j=i++;try{res[j]=await fn(items[j])}catch(e){res[j]=null}}}));return res}

/* ---------- hunt links ---------- */
const ebayNow=q=>`https://www.ebay.com/sch/i.html?_nkw=${enc(q)}&_sop=15`;
const ebaySold=q=>`https://www.ebay.com/sch/i.html?_nkw=${enc(q)}&LH_Sold=1&LH_Complete=1&_sop=13`;
const ebayNew=q=>`https://www.ebay.com/sch/i.html?_nkw=${enc(q)}&_sop=10`;
function hunts(list){if(!list.length)return'';return '<div class="hunts">'+list.map(h=>`<a${h.sold?' class="sold"':''} href="${esc(h.u)}" target="_blank" rel="noopener">${esc(h.t)}</a>`).join('')+'</div>'}
function pair(label,q){return[{t:label+': cheapest now',u:ebayNow(q)},{t:label+': sold',u:ebaySold(q),sold:1}]}

/* ---------- leads store ---------- */
const LEADS=()=>store.get('rc.leads',[]);
const CARDS={};let cardN=0;
const MODKEY={Fame:'fame',Screen:'screen',Prospect:'pros',Refund:'ref',Resolution:'res',Pressing:'press',Royalty:'roy',Domain:'dom',Hunch:'hunch',Assay:'assay'};
function leadCard(o){const id='c'+(cardN++);CARDS[id]=o;const k=MODKEY[o.mod]||'lab';const M=MODS.find(m=>m.k===k)||{p:'pt-solid'};
 const sc=o.score!=null?Math.max(4,Math.min(100,o.score)):0;
 const ai=o.ai?`<button class="btn ai sm" data-ai="${id}">${esc(o.ai.label)}</button>`:'';
 return `<article class="rc" style="--m:var(--${k})" id="${id}"><div class="core" aria-hidden="true"><i class="${M.p}" style="height:${sc}%"></i></div><div>
  <div class="hd">${o.img?`<img class="th" src="${esc(o.img)}" alt="" loading="lazy" onerror="this.remove()">`:''}<div class="nm"><h4>${esc(o.title)}</h4><div class="sub">${o.sub||''}</div></div>
  ${o.score!=null?`<div class="sc ${o.score>=70?'hot':''}"><b>${o.score}</b><span>${esc(o.scoreLbl||'score')}</span></div>`:''}</div>
  <div class="tags">${o.tags||''}</div>${o.body||''}${hunts(o.hunts||[])}
  <div class="acts">${ai}<button class="btn ghost sm" data-save="${id}">Save lead</button></div></div></article>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(!b)return;const o=CARDS[b.dataset.save];if(!o)return;
 const L=LEADS();if(L.some(x=>x.key===o.key)){b.textContent='Already saved';return}
 L.unshift({key:o.key,mod:o.mod,title:o.title,sub:(o.sub||'').replace(/<[^>]+>/g,''),hunts:o.hunts,status:'watch',cost:'',sold:'',note:'',date:new Date().toISOString().slice(0,10)});
 store.set('rc.leads',L);b.textContent='Saved';b.disabled=true;hdr()});
function hdr(){const L=LEADS();const p=L.filter(l=>l.status==='sold').reduce((a,l)=>a+((+l.sold||0)-(+l.cost||0)),0);$('#tLeads').textContent=L.length;$('#tProfit').textContent=(p<0?'-':'')+'$'+Math.abs(p).toFixed(0)}

/* ---------- WIKIDATA helper ---------- */
async function sparql(q){const d=await J('https://query.wikidata.org/sparql?format=json&query='+enc(q));return d.results.bindings}
const v=(b,k)=>b[k]?.value||'';

/* ---------- FAME RADAR ---------- */
const SKIP=/^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Template:|Category:|Talk:|User:|List_of|Deaths_in|\d{4}_in_|Cleopatra|XXX|Pornhub|Google|YouTube|Facebook|ChatGPT|Instagram|Wikipedia|Bible)/i;
function ymdParts(d){return[d.getUTCFullYear(),pad(d.getUTCMonth()+1),pad(d.getUTCDate())]}
async function topDay(d){const[y,m,dd]=ymdParts(d);const r=await J(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${y}/${m}/${dd}`);return r.items[0].articles}
$('#fGo').onclick=async()=>{const out=$('#fOut');out.innerHTML=spin('Reading Wikipedia traffic…');
 try{
  const y=new Date(Date.now()-864e5*1.2);const back=+$('#fDays').value;const b=new Date(y.getTime()-back*864e5);
  const [now,then,mid]=await Promise.all([topDay(y),topDay(b),topDay(new Date(y.getTime()-864e5))]);
  const thenMap=Object.fromEntries(then.map(a=>[a.article,a.views]));const floor=Math.min(...then.map(a=>a.views));
  const midMap=Object.fromEntries(mid.map(a=>[a.article,a.views]));
  let cands=now.filter(a=>!SKIP.test(a.article)).map(a=>{const before=thenMap[a.article]||floor*0.6;return{art:a.article,views:a.views,before,ratio:a.views/before,isNew:!thenMap[a.article],twoDay:!!midMap[a.article]}})
   .filter(a=>a.ratio>=3).sort((a,b)=>b.ratio-a.ratio).slice(0,180);
  out.innerHTML=spin(`Checking who's a real person among ${cands.length} risers…`);
  const people=[];let fails=0,tries=0;
  for(let i=0;i<cands.length;i+=60){tries++;const chunk=cands.slice(i,i+60);
   const vals=chunk.map(c=>`<https://en.wikipedia.org/wiki/${encodeURI(c.art).replace(/[()'!*,]/g,ch=>'%'+ch.charCodeAt(0).toString(16).toUpperCase())}>`).join(' ');
   const q=`SELECT ?a ?p ?pLabel ?pDescription ?birth ?death ?img ?links (GROUP_CONCAT(DISTINCT ?occL;separator="|") AS ?occs) (GROUP_CONCAT(DISTINCT ?schL;separator="|") AS ?schools) WHERE {
    VALUES ?a { ${vals} } ?a schema:about ?p. ?p wdt:P31 wd:Q5.
    OPTIONAL{?p wikibase:sitelinks ?links} OPTIONAL{?p wdt:P569 ?birth} OPTIONAL{?p wdt:P570 ?death} OPTIONAL{?p wdt:P18 ?img}
    OPTIONAL{?p wdt:P106 ?occ. ?occ rdfs:label ?occL FILTER(lang(?occL)='en')}
    OPTIONAL{?p wdt:P69 ?sch. ?sch rdfs:label ?schL FILTER(lang(?schL)='en')}
    SERVICE wikibase:label{bd:serviceParam wikibase:language "en".} } GROUP BY ?a ?p ?pLabel ?pDescription ?birth ?death ?img ?links`;
   try{for(const r of await sparql(q)){const art=decodeURIComponent(v(r,'a').split('/wiki/')[1]||'');const c=chunk.find(x=>x.art===art)||chunk.find(x=>decodeURIComponent(x.art)===art);if(!c)continue;
    if(people.some(p=>p.art===c.art))continue;
    people.push({...c,links:+v(r,'links')||0,name:decodeURIComponent(c.art).replace(/_/g,' ').replace(/\s*\(.*\)$/,''),desc:v(r,'pDescription'),birth:v(r,'birth').slice(0,4),death:v(r,'death'),img:v(r,'img'),occs:v(r,'occs').split('|').filter(Boolean),schools:v(r,'schools').split('|').filter(Boolean),qid:v(r,'p').split('/').pop()})}}catch(e){fails++}
  }
  if(!people.length&&fails===tries)throw new Error('Wikidata did not answer');
  const fm=p=>p.links>80?0.25:p.links>45?0.5:p.links>20?0.8:1.15;
  const list=people.filter(p=>!$('#fLiving').checked||!p.death).sort((a,b)=>Math.min(b.ratio,40)*fm(b)-Math.min(a.ratio,40)*fm(a)).slice(0,40);
  const needBp=list.filter(p=>p.birth&&!p.schools.some(s=>/high school|academy|preparatory|prep\b/i.test(s))&&p.qid);
  if(needBp.length){try{const rows=await sparql(`SELECT ?p (SAMPLE(?town) AS ?t) WHERE { VALUES ?p { ${needBp.map(p=>'wd:'+p.qid).join(' ')} } ?p wdt:P19 ?bp. OPTIONAL{?bp wdt:P31 wd:Q16917. ?bp wdt:P131 ?c. ?c rdfs:label ?cl FILTER(lang(?cl)='en')} OPTIONAL{?bp rdfs:label ?bl FILTER(lang(?bl)='en')} BIND(COALESCE(?cl,?bl) AS ?town) } GROUP BY ?p`);
   for(const r of rows){const q=v(r,'p').split('/').pop();const pp=needBp.find(x=>x.qid===q);if(pp&&v(r,'t'))pp.bplace=v(r,'t')}}catch(e){}}
  if(!list.length){out.innerHTML='<div class="note">No person risers found right now. Try a longer comparison window.</div>';return}
  out.innerHTML=`<div class="note">${list.length} people whose traffic jumped ${back} days → yesterday. Score = traffic jump, discounted for people who were already world-famous. The best diamonds are "barely known before".</div>`+list.map(p=>{
   const occ=p.occs.join(' ').toLowerCase();const age=p.birth?new Date().getFullYear()-p.birth:'';
   const ath=/player|athlete|footballer|baseball|basketball|hockey|boxer|wrestler|racing|golfer|tennis|swimmer|fighter|quarterback/.test(occ);
   const mus=/singer|rapper|musician|songwriter|guitarist|drummer|composer|dj/.test(occ);
   const act=/actor|actress|comedian|television|presenter|model|influencer|youtuber|streamer/.test(occ);
   const aut=/writer|author|novelist|poet|journalist/.test(occ);
   const pol=/politician|lawyer|judge|businessperson|entrepreneur|executive/.test(occ);
   const H=[];
   const hs=p.schools.filter(s=>/high school|academy|preparatory|prep\b/i.test(s));const col=p.schools.filter(s=>/university|college/i.test(s));
   if(p.birth&&(hs[0]||p.bplace))H.push(...pair('Yearbook',hs[0]?`${hs[0]} yearbook ${+p.birth+17}`:`${p.bplace.split(',')[0]} high school yearbook ${+p.birth+17}`));
   if(hs[0])H.push({t:`"${p.name}" + school`,u:ebayNow(`${p.name} ${hs[0]}`)});
   if(col[0])H.push({t:`${col[0].split(' ').slice(0,4).join(' ')} items`,u:ebayNow(`${p.name} ${col[0]}`)});
   if(ath)H.push(...pair('Rookie / 1st cards',`${p.name} rookie card`),{t:'Signed',u:ebayNow(`${p.name} signed autograph`)});
   if(mus)H.push(...pair('Early records',`${p.name} vinyl first press`),{t:'Signed',u:ebayNow(`${p.name} signed`)});
   if(act)H.push(...pair('Signed photos',`${p.name} signed photo`),{t:'Early/rare',u:ebayNow(`${p.name} rare early`)});
   if(aut)H.push(...pair('Signed 1st editions',`${p.name} signed first edition`));
   if(pol)H.push(...pair('Signed / campaign',`${p.name} signed`));
   if(!ath&&!mus&&!act&&!aut&&!pol)H.push(...pair('Signed',`${p.name} signed`));
   H.push({t:'Newly listed',u:ebayNew(p.name)});
   const fameMult=p.links>80?0.25:p.links>45?0.5:p.links>20?0.8:1.15;const score=Math.max(3,Math.min(99,Math.round(Math.min(p.ratio,40)*3*fameMult)));p.score=score;
   return leadCard({key:'fame:'+p.art,mod:'Fame',ai:{label:'Why now?',kind:'why',art:p.art,name:p.name,desc:p.desc,ratio:p.ratio,views:p.views,occs:p.occs,birth:p.birth},title:p.name,sub:`${esc(p.desc)}${age&&!p.death?` · age ${age}`:''}`,img:p.img?p.img.replace('http://','https://')+'?width=160':'',
    score,scoreLbl:'× '+p.ratio.toFixed(0),
    tags:`<span class="tag c">${p.views.toLocaleString()} views yesterday</span>${p.links<=20?'<span class="tag r">barely known before</span>':p.links>80?'<span class="tag">already world-famous</span>':''}${p.isNew?'<span class="tag c">new to top 1000</span>':''}${p.twoDay?'<span class="tag a">2+ days hot</span>':''}${p.schools.slice(0,2).map(s=>`<span class="tag">${esc(s)}</span>`).join('')}`,
    hunts:H})}).join('');markRun('fame',list.length);editStorms(list.slice(0,15));
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}). Try again in a minute.</div>`}};

/* ---------- PAGE TO SCREEN ---------- */
$('#sGo').onclick=async()=>{const out=$('#sOut');out.innerHTML=spin('Searching upcoming film & TV adaptations…');
 const t=new Date();const from=new Date(t.getTime()-60*864e5).toISOString().slice(0,10),to=new Date(t.getTime()+540*864e5).toISOString().slice(0,10);
 const q=`SELECT ?w ?wLabel ?date ?typeLabel ?b ?bLabel ?bDesc (SAMPLE(?aL) AS ?author) (MIN(?pub) AS ?bpub) (SAMPLE(?img) AS ?pic) WHERE {
  VALUES ?type { wd:Q11424 wd:Q5398426 wd:Q1259759 wd:Q24856 wd:Q202866 }
  ?w wdt:P31 ?type; wdt:P144 ?b; wdt:P577 ?date.
  FILTER(?date >= "${from}T00:00:00Z"^^xsd:dateTime && ?date <= "${to}T00:00:00Z"^^xsd:dateTime)
  ?b wdt:P31 ?bt. VALUES ?bt { wd:Q7725634 wd:Q8261 wd:Q47461344 wd:Q571 wd:Q1667921 wd:Q49084 wd:Q725377 wd:Q14406742 wd:Q1004 wd:Q21198342 }
  OPTIONAL{?b wdt:P50 ?a. ?a rdfs:label ?aL FILTER(lang(?aL)='en')} OPTIONAL{?b wdt:P577 ?pub} OPTIONAL{?w wdt:P18 ?img}
  OPTIONAL{?b schema:description ?bDesc FILTER(lang(?bDesc)='en')}
  SERVICE wikibase:label{bd:serviceParam wikibase:language "en".} } GROUP BY ?w ?wLabel ?date ?typeLabel ?b ?bLabel ?bDesc LIMIT 300`;
 try{const rows=await sparql(q);const seen=new Set();const items=[];
  for(const r of rows){const k=v(r,'b');if(seen.has(k)||/^Q\d+$/.test(v(r,'bLabel')))continue;seen.add(k);if(/^Q\d+$/.test(v(r,'wLabel')))r.wLabel={value:'untitled adaptation'};
   const rel=new Date(v(r,'date'));const days=Math.round((rel-t)/864e5);const pubY=v(r,'bpub').slice(0,4);
   const age=pubY?t.getFullYear()-+pubY:null;
   // score: sweet spot is 2-9 months before release; older books = scarcer first printings
   let s=days<0?35:days<60?60:days<270?90:days<400?70:50;if(age!=null)s+=age>=20?10:age>=8?5:age<=2?-15:0;s=Math.max(5,Math.min(99,s));
   items.push({r,days,pubY,score:s})}
  items.sort((a,b)=>b.score-a.score||a.days-b.days);
  if(!items.length){out.innerHTML='<div class="note">No adaptations found in the window.</div>';return}
  out.innerHTML=`<div class="note">${items.length} source books. Score favors releases 2–9 months out and older books, where true first printings are scarcer. Release dates come from Wikidata and can shift.</div>`+items.map(({r,days,pubY,score})=>{
   const book=v(r,'bLabel'),au=v(r,'author');const qb=`${book} ${au}`.trim();
   const when=days<0?`released ${-days} days ago`:`releases in ${days} days`;
   return leadCard({key:'screen:'+v(r,'b'),mod:'Screen',title:book,sub:`${esc(au?'by '+au:'')}${pubY?' · first published '+pubY:''}<br>→ ${esc(v(r,'typeLabel'))}: <b>${esc(v(r,'wLabel'))}</b> · ${v(r,'date').slice(0,10)}`,
    img:v(r,'pic')?v(r,'pic').replace('http://','https://')+'?width=160':'',score,scoreLbl:days<0?'OUT':days+'D',
    tags:`<span class="tag ${days<0?'r':days<270?'c':''}">${esc(when)}</span>${pubY&&t.getFullYear()-pubY>=20?'<span class="tag a">older book: scarce 1sts</span>':''}`,
    hunts:[...pair('1st edition',`${qb} first edition`),{t:'Signed',u:ebayNow(`${qb} signed`)},{t:'AbeBooks 1st eds',u:`https://www.abebooks.com/servlet/SearchResults?tn=${enc(book)}&an=${enc(au)}&fe=on&sortby=1`},{t:'Newly listed',u:ebayNew(`${qb} first edition`)}]})}).join('');markRun('screen',items.length);
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}). Wikidata may be busy; try again in a minute.</div>`}};

/* ---------- PROSPECTS ---------- */
const nowY=new Date().getFullYear(),nowM=new Date().getMonth()+1;$('#pSeason').value=nowM<4?nowY-1:nowY;
$('#pGo').onclick=async()=>{const out=$('#pOut');out.innerHTML=spin('Pulling AA & AAA stats…');const yr=+$('#pSeason').value||nowY;
 try{const base=`https://statsapi.mlb.com/api/v1/stats?stats=season&season=${yr}&sportIds=11,12&playerPool=All&limit=600`;
  const [hit,pit]=await Promise.all([J(base+'&group=hitting&sortStat=onBasePlusSlugging&order=desc'),J(base+'&group=pitching&sortStat=strikeoutsPer9Inn&order=desc')]);
  const H=(hit.stats?.[0]?.splits||[]).filter(s=>s.stat.age<=23&&s.stat.plateAppearances>=150&&+s.stat.ops>=.820).map(s=>({s,kind:'bat',val:+s.stat.ops}));
  const P=(pit.stats?.[0]?.splits||[]).filter(s=>s.stat.age<=23&&parseFloat(s.stat.inningsPitched)>=50&&+s.stat.strikeoutsPer9Inn>=9.5&&+s.stat.era<=3.6).map(s=>({s,kind:'arm',val:+s.stat.strikeoutsPer9Inn}));
  let all=[...H,...P];const byId={};for(const x of all){const id=x.s.player.id;if(!byId[id]||x.s.sport?.id===11)byId[id]=x}all=Object.values(byId);
  out.innerHTML=spin(`Checking which of ${all.length} haven't debuted yet…`);
  const ids=all.map(x=>x.s.player.id);const ppl={};
  for(let i=0;i<ids.length;i+=80){try{const d=await J('https://statsapi.mlb.com/api/v1/people?personIds='+ids.slice(i,i+80).join(','));for(const p of d.people||[])ppl[p.id]=p}catch(e){}}
  const list=all.filter(x=>!ppl[x.s.player.id]?.mlbDebutDate).map(x=>{const st=x.s.stat;const age=st.age;
   const lvl=x.s.sport?.id===11?'AAA':'AA';
   let score=x.kind==='bat'?Math.round((+st.ops-.75)*220):Math.round((+st.strikeoutsPer9Inn-8)*14+(3.6-+st.era)*12);
   score+= (23-age)*6 + (lvl==='AAA'?8:0);score=Math.max(5,Math.min(99,score));return{...x,age,lvl,score}}).sort((a,b)=>b.score-a.score).slice(0,40);
  if(!list.length){out.innerHTML='<div class="note">No qualifying prospects found for that season.</div>';return}
  out.innerHTML=`<div class="note">${list.length} prospects, 23 and under, at AA/AAA in ${yr}, with no MLB debut yet. Score blends performance, youth and level.</div>`+list.map(x=>{
   const st=x.s.stat,n=x.s.player.fullName,p=ppl[x.s.player.id]||{};
   const line=x.kind==='bat'?`${st.avg}/${st.obp}/${st.slg} · ${st.homeRuns} HR · ${st.stolenBases} SB · ${st.plateAppearances} PA`:`${st.era} ERA · ${st.strikeoutsPer9Inn} K/9 · ${st.inningsPitched} IP · WHIP ${st.whip}`;
   return leadCard({key:'pros:'+x.s.player.id,mod:'Prospect',title:n,sub:`${esc(p.primaryPosition?.abbreviation||'')} · ${esc(x.s.team?.name||'')} (${x.lvl}) · age ${x.age}<br><span style="font-family:ui-monospace,monospace">${esc(line)}</span>`,
    img:`https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/${x.s.player.id}/headshot/milb/current`,score:x.score,scoreLbl:x.lvl,
    tags:`<span class="tag ${x.age<=21?'c':''}">age ${x.age}</span><span class="tag a">no MLB debut</span>`,
    hunts:[...pair('1st Bowman',`${n} 1st Bowman`),{t:'1st Bowman Chrome auto',u:ebaySold(`${n} 1st Bowman Chrome auto`),sold:1},{t:'Refractors',u:ebayNow(`${n} 1st Bowman refractor`)},{t:'Newly listed',u:ebayNew(`${n} Bowman`)}]})}).join('');markRun('pros',list.length);
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}).</div>`}};

/* ---------- REFUND GAP ---------- */
$('#rGo').onclick=async()=>{const out=$('#rOut');out.innerHTML=spin('Reading CPSC recalls…');
 const start=new Date(Date.now()-(+$('#rDays').value)*864e5).toISOString().slice(0,10);
 try{const d=await J('https://www.saferproducts.gov/RestWebServices/Recall?format=json&RecallDateStart='+start);
  const items=d.filter(r=>(r.Remedies||[]).some(m=>/refund/i.test(m.Name))).map(r=>{
   const rem=(r.Remedies||[]).map(m=>m.Name).join(' ');const sold=(r.Retailers||[]).map(x=>x.Name).join(' ');
   const prices=(sold.match(/\$\s?[\d,]+(?:\.\d+)?/g)||[]).map(x=>+x.replace(/[$,\s]/g,'')).filter(Boolean);
   const hi=prices.length?Math.max(...prices):0,lo=prices.length?Math.min(...prices):0;
   const units=((r.Products?.[0]?.NumberOfUnits||'').match(/[\d,]+/)||['0'])[0].replace(/,/g,'');
   const needsReceipt=/receipt|proof of purchase/i.test(rem);const full=/full refund/i.test(rem);const prorated=/pro-?rated|partial/i.test(rem);
   const resale=/amazon|walmart|target|ebay|wayfair|temu|shein|costco|home depot|lowe/i.test(sold);
   let score=Math.round(Math.min(40,hi/5)+Math.min(25,Math.log10((+units)||1)*5)+(full?15:0)-(needsReceipt?25:0)-(prorated?15:0)+(resale?10:0)+15);score=Math.max(3,Math.min(99,score));
   return{r,rem,sold,hi,lo,units:+units,needsReceipt,full,prorated,score}}).sort((a,b)=>b.score-a.score);
  if(!items.length){out.innerHTML='<div class="note">No refund recalls in this window.</div>';return}
  out.innerHTML=`<div class="note">${items.length} recalls offering refunds. Score favors pricier items, more units in circulation, full refunds, and no receipt needed.</div>`+items.map(x=>{
   const r=x.r,name=r.Products?.[0]?.Name||r.Title;
   return leadCard({key:'ref:'+r.RecallID,mod:'Refund',ai:{label:'Read the fine print',kind:'fine-ref',name,rem:x.rem,sold:x.sold,date:r.RecallDate,desc:(r.Description||'').slice(0,1200),url:r.URL},title:name,sub:`Recalled ${r.RecallDate.slice(0,10)} · ${x.units?x.units.toLocaleString()+' units':''}${x.hi?` · sold for ${x.lo!==x.hi?'$'+x.lo+'–':''}$${x.hi}`:''}`,
    img:r.Images?.[0]?.URL||'',score:x.score,scoreLbl:x.needsReceipt?'RECEIPT':'GAP',
    tags:`${x.full?'<span class="tag c">full refund</span>':''}${x.needsReceipt?'<span class="tag r">needs receipt</span>':'<span class="tag">no receipt mentioned</span>'}${x.prorated?'<span class="tag r">prorated</span>':''}`,
    body:`<details style="margin-top:8px"><summary class="muted" style="cursor:pointer;min-height:32px">Remedy terms & where it was sold</summary><p class="muted">${esc(x.rem)}</p><p class="muted">${esc(x.sold)}</p></details>`,
    hunts:[{t:'Used on eBay',u:ebayNow(name)},{t:'FB Marketplace',u:`https://www.facebook.com/marketplace/search/?query=${enc(name)}`},{t:'Craigslist (CT)',u:`https://hartford.craigslist.org/search/sss?query=${enc(name)}`},{t:'Recall notice',u:r.URL}]})}).join('');markRun('ref',items.length);
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}).</div>`}};

/* ---------- RESOLUTION WATCH ---------- */
const PJ=s=>{try{return typeof s==='string'?JSON.parse(s):s||[]}catch(e){return[]}};
$('#resGo').onclick=async()=>{const out=$('#resOut');out.innerHTML=spin('Reading Polymarket…');
 const now=new Date(),iso=d=>d.toISOString();
 const G='https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=500';
 try{const[past,soon]=await Promise.all([
   J(`${G}&end_date_min=${iso(new Date(now-30*864e5))}&end_date_max=${iso(now)}`),
   J(`${G}&end_date_min=${iso(now)}&end_date_max=${iso(new Date(+now+48*36e5))}`)]);
  const seen=new Set();const rows=[];
  for(const[m,kind]of[...past.map(m=>[m,'past']),...soon.map(m=>[m,'soon'])]){
   if(seen.has(m.id))continue;seen.add(m.id);
   const outs=PJ(m.outcomes),pr=PJ(m.outcomePrices).map(Number);if(outs.length<2||pr.length!==outs.length)continue;
   const i=pr.indexOf(Math.max(...pr)),p=pr[i];const liq=+m.liquidityNum||0;
   const proposed=/propos/i.test(m.umaResolutionStatus||'');
   if(p<0.80||p>0.985||liq<(kind==='past'?300:1000))continue;
   const ask=outs.length===2?(i===0?+m.bestAsk:1-(+m.bestBid)):p;const buy=ask>0&&ask<1?ask:p;
   const ret=(1-buy)/buy*100;if(ret<1)continue;
   const end=new Date(m.endDate);const hrs=(end-now)/36e5;
   let score=Math.round(ret*4+(kind==='past'?25:0)+(proposed?25:0)+Math.min(15,Math.log10(liq+1)*3));score=Math.max(3,Math.min(99,score));
   rows.push({m,kind,outs,i,p,buy,ret,liq,hrs,proposed,score})}
  rows.sort((a,b)=>b.score-a.score);
  if(!rows.length){out.innerHTML='<div class="note">Nothing fits right now. Check again later; these show up around news events and deadlines.</div>';return}
  out.innerHTML=`<div class="note">${rows.length} markets. Score blends the return left on the table, whether the deadline has passed or an outcome has been proposed, and liquidity.</div>`+rows.slice(0,60).map(x=>{
   const m=x.m,ev=(m.events||[])[0]||{};const desc=m.description||ev.description||'';
   const src=m.resolutionSource||ev.resolutionSource||((desc.match(/https?:\/\/[^\s)"']+/)||[''])[0]);
   const when=x.hrs<0?`deadline passed ${Math.round(-x.hrs)}h ago`:`ends in ${x.hrs<1?Math.round(x.hrs*60)+' min':Math.round(x.hrs)+'h'}`;
   const H=[{t:'Open on Polymarket',u:`https://polymarket.com/event/${ev.slug||m.slug}`}];if(src)H.push({t:'Resolution source',u:src,sold:1});
   H.push({t:'News search',u:`https://www.google.com/search?q=${enc(m.question)}&tbm=nws`});
   return leadCard({key:'res:'+m.id,mod:'Resolution',ai:{label:'Read the fine print',kind:'fine-res',q:m.question,lead:x.outs[x.i],price:x.buy,end:m.endDate,proposed:x.proposed,rules:desc.slice(0,4000),src},title:m.question,img:m.icon||m.image||'',
    sub:`Leader: <b>${esc(x.outs[x.i])}</b> at ${(x.buy*100).toFixed(1)}¢ → pays $1 · <b style="color:var(--cit)">+${x.ret.toFixed(1)}%</b> if right`,
    score:x.score,scoreLbl:'+'+x.ret.toFixed(0)+'%',
    tags:`<span class="tag ${x.kind==='past'?'r':'c'}">${esc(when)}</span>${x.proposed?'<span class="tag a">outcome proposed</span>':''}<span class="tag">$${Math.round(x.liq).toLocaleString()} liquidity</span>`,
    body:`<details style="margin-top:8px"><summary class="muted" style="cursor:pointer;min-height:32px">Rules (read before buying)</summary><p class="muted" style="white-space:pre-wrap">${esc(desc.slice(0,1800))}</p></details>`,
    hunts:H})}).join('');markRun('res',rows.length);
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}).</div>`}};

/* ---------- FIRST PRESSING ---------- */
const DG='https://api.discogs.com';
const norm=t=>String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
$('#prGo').onclick=async()=>{const q=$('#prQ').value.trim();if(!q)return;$('#prOut').innerHTML='';$('#prPick').innerHTML=spin('Searching Discogs…');
 try{const d=await JR(`${DG}/database/search?type=master&per_page=8&q=${enc(q)}`);const r=d.results||[];
  if(!r.length){$('#prPick').innerHTML='<div class="note">No album found. Try artist + album title.</div>';return}
  $('#prPick').innerHTML='<div><h3 class="sec">Which one?</h3>'+r.map(x=>`<button class="btn ghost" style="width:100%;justify-content:flex-start;text-align:left;margin:6px 0;border-radius:12px;min-height:60px;padding:8px 12px" data-m="${x.id}"><img src="${esc(x.thumb)}" style="width:44px;height:44px;border-radius:6px;object-fit:cover" alt="">${esc(x.title)} (${esc(x.year||'?')})</button>`).join('')+'</div>';
  document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>pressings(b.dataset.m));
 }catch(e){$('#prPick').innerHTML=`<div class="note">Discogs search failed (${esc(e.message)}). Wait a minute; Discogs allows about 25 lookups per minute.</div>`}};
let PRESS=[];
async function pressings(mid){$('#prPick').innerHTML='';const out=$('#prOut');out.innerHTML=spin('Loading every pressing…');
 try{const m=await JR(`${DG}/masters/${mid}`);const v=await JR(`${DG}/masters/${mid}/versions?per_page=100&sort=released&sort_order=asc`);
  let vs=(v.versions||[]).filter(x=>(x.major_formats||[]).includes('Vinyl')&&/^\d{4}/.test(x.released||''));
  if(!vs.length){out.innerHTML='<div class="note">No dated vinyl pressings found for this album.</div>';return}
  const firstYear=+vs[0].released.slice(0,4);
  const early=vs.filter(x=>+x.released.slice(0,4)<=firstYear+1).slice(0,6);
  let late=vs.filter(x=>+x.released.slice(0,4)>=firstYear+10).slice(-3);
  if(late.length<3){try{const v2=await JR(`${DG}/masters/${mid}/versions?per_page=60&sort=released&sort_order=desc`);late=(v2.versions||[]).filter(x=>(x.major_formats||[]).includes('Vinyl')&&+String(x.released||'').slice(0,4)>=firstYear+10).slice(0,3)}catch(e){}}
  const pick=[...early,...late];PRESS=[];let n=0;
  for(const x of pick){out.innerHTML=spin(`Reading pressing details ${++n}/${pick.length}…`);
   try{const r=await JR(`${DG}/releases/${x.id}`);PRESS.push({v:x,r,first:+x.released.slice(0,4)<=firstYear+1,mx:(r.identifiers||[]).filter(i=>/matrix|runout/i.test(i.type)).map(i=>i.value+(i.description?` (${i.description})`:'')),raw:(r.identifiers||[]).filter(i=>/matrix|runout/i.test(i.type)).map(i=>i.value)})}catch(e){}}
  const firsts=PRESS.filter(p=>p.first&&p.r.lowest_price),reis=PRESS.filter(p=>!p.first&&p.r.lowest_price);
  const fLow=firsts.length?Math.min(...firsts.map(p=>p.r.lowest_price)):0,rLow=reis.length?Math.min(...reis.map(p=>p.r.lowest_price)):0;
  const artist=(m.artists||[]).map(a=>a.name.replace(/\s*\(\d+\)$/,'')).join(' ');const title=m.title;
  const gap=fLow&&rLow?fLow-rLow:0;
  const head=leadCard({key:'press:'+mid,mod:'Pressing',title:`${artist} — ${title}`,img:m.images?.[0]?.uri150||'',sub:`First released ${firstYear} · ${(v.pagination?.items||vs.length).toLocaleString()} versions on Discogs`,
   score:gap>0?Math.max(5,Math.min(99,Math.round(gap))):null,scoreLbl:'$ GAP',
   tags:`${fLow?`<span class="tag c">1st press from $${fLow.toFixed(0)}</span>`:''}${rLow?`<span class="tag">reissues from $${rLow.toFixed(0)}</span>`:''}`,
   body:`<p class="muted">Score = dollars between the cheapest first pressing and the cheapest reissue. Bigger gap = a mislabeled original is worth more.</p>`,
   hunts:[{t:'eBay: listed as reissue',u:ebayNow(`${artist} ${title} vinyl reissue`)},{t:'eBay: newly listed',u:ebayNew(`${artist} ${title} vinyl`)},{t:'eBay: original sold',u:ebaySold(`${artist} ${title} original first press vinyl`),sold:1},{t:'Discogs marketplace',u:`https://www.discogs.com/sell/list?master_id=${mid}&format=Vinyl`}]});
  markRun('press',PRESS.length);out.innerHTML=head+`<div class="panel"><h3 class="sec" style="margin-top:0">Check a record</h3><p class="muted">Type the letters/numbers etched in the run-out groove (any part works):</p><div class="row"><input id="prRun" placeholder="e.g. BSK-3010-A" style="flex:1"><button class="btn" id="prRunGo">Match</button></div><div id="prRunOut"></div></div>
   <div><h3 class="sec">Pressings, first ones on top</h3>${PRESS.map(p=>`<div class="lead"><div class="top"><div class="nm"><b>${esc(p.v.released)} · ${esc(p.v.country||'')} · ${esc(p.v.label||'')} ${esc(p.v.catno||'')}</b>
    <div>${p.first?'<span class="tag c">first-era pressing</span>':'<span class="tag">later reissue</span>'}<span class="tag a">${p.r.num_for_sale||0} for sale</span>${p.r.lowest_price?`<span class="tag">from $${p.r.lowest_price.toFixed(2)}</span>`:''}</div>
    <div class="mono muted" style="margin-top:6px">${p.mx.length?p.mx.map(esc).join('<br>'):'no matrix codes listed'}</div></div></div>
    ${hunts([{t:'Discogs page',u:p.r.uri},{t:'eBay by cat #',u:ebayNow(`${artist} ${p.v.catno||''}`)}])}</div>`).join('')}</div>`;
  $('#prRunGo').onclick=()=>{const t=norm($('#prRun').value);if(t.length<3)return;
   const hits=PRESS.map(p=>{let best=0;for(const m of p.raw){const nm=norm(m);if(nm.includes(t)||t.includes(nm))best=Math.max(best,Math.min(nm.length,t.length));else{let k=0;for(let L=Math.min(t.length,nm.length);L>=4;L--){for(let i=0;i+L<=t.length;i++)if(nm.includes(t.slice(i,i+L))){k=L;break}if(k)break}best=Math.max(best,k)}}return{p,best}}).filter(h=>h.best>=4).sort((a,b)=>b.best-a.best);
   $('#prRunOut').innerHTML=hits.length?hits.slice(0,3).map(h=>`<div class="how">${h.p.first?'<b>Matches a first-era pressing</b>':'Matches a later reissue'}: ${esc(h.p.v.released)} ${esc(h.p.v.country||'')} ${esc(h.p.v.label||'')}${h.p.r.lowest_price?` · cheapest copy $${h.p.r.lowest_price.toFixed(2)}`:''}</div>`).join(''):'<p class="muted">No match among the loaded pressings. Check the Discogs master page for all versions.</p>'};
 }catch(e){out.innerHTML=`<div class="note">Couldn't load pressings (${esc(e.message)}). Discogs allows about 25 lookups a minute; wait a moment and retry.</div>`}}

/* ---------- ROYALTY HUNTER ---------- */
function jsonp(url){return new Promise((res,rej)=>{const cb='dz'+Math.random().toString(36).slice(2);const sc=document.createElement('script');
 const done=()=>{clearTimeout(t);try{delete window[cb]}catch(e){}sc.remove()};const t=setTimeout(()=>{done();rej(new Error('timeout'))},10000);
 window[cb]=d=>{done();res(d)};sc.onerror=()=>{done();rej(new Error('load'))};sc.src=url+(url.includes('?')?'&':'?')+'output=jsonp&callback='+cb;document.head.appendChild(sc)})}
async function popularity(name){try{const d=await jsonp('https://api.deezer.com/search/artist?limit=5&q='+enc(name));
 const a=(d.data||[]).find(x=>x.name.toLowerCase()===name.toLowerCase());if(!a)return null;
 const t=await jsonp(`https://api.deezer.com/artist/${a.id}/top?limit=3`);const rank=Math.max(0,...(t.data||[]).map(x=>x.rank||0));
 return{rank,fans:a.nb_fan,link:a.link}}catch(e){return null}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function JR(u,tries=4){for(let i=0;i<tries;i++){const r=await fetch(u);if(r.ok)return r.json();if(r.status!==503&&r.status!==429)throw new Error('HTTP '+r.status);await sleep(1500*(i+1))}throw new Error('busy, try again in a minute')}
$('#ryGo').onclick=async()=>{const out=$('#ryOut');const area=$('#ryArea').value.trim()||'Connecticut',from=+$('#ryFrom').value||2005;
 out.innerHTML=spin('Finding musicians…');
 try{const q=`(area:"${area}" OR beginarea:"${area}") AND begin:[${from} TO ${new Date().getFullYear()}]`;
  const d=await JR(`https://musicbrainz.org/ws/2/artist?fmt=json&limit=100&query=${enc(q)}`);
  const cands=(d.artists||[]).filter(a=>!(a.ipis||[]).length&&!(a.isnis||[]).length&&!a['life-span']?.ended).slice(0,35);
  const rows=[];let n=0;
  for(const a of cands){out.innerHTML=spin(`Checking releases ${++n}/${cands.length} (MusicBrainz allows 1 per second)…`);
   try{const x=await JR(`https://musicbrainz.org/ws/2/artist/${a.id}?fmt=json&inc=release-groups+url-rels`);
    const rg=(x['release-groups']||[]);if(!rg.length){await sleep(1050);continue}
    const latest=rg.map(g=>g['first-release-date']||'').sort().pop()||'';
    const links=(x.relations||[]).filter(r=>r.url).map(r=>({t:r.type,u:r.url.resource}));
    rows.push({a,rg,latest,links})}catch(e){}
   await sleep(1050)}
  n=0;for(const r of rows){out.innerHTML=spin(`Measuring streaming popularity ${++n}/${rows.length}…`);r.pop=await popularity(r.a.name)}
  rows.forEach(r=>{const recent=+r.latest.slice(0,4)||0;const rk=r.pop?.rank||0;
   const band=rk>500000?{s:12,t:'big: likely has a label/team',c:''}:rk>150000?{s:85,t:'sweet spot: real plays, likely no team',c:'c'}:rk>50000?{s:70,t:'solid plays',c:'c'}:rk>15000?{s:40,t:'small plays',c:''}:{s:15,t:r.pop?'very few plays':'not on Deezer',c:''};
   r.band=band;r.score=Math.max(3,Math.min(99,band.s+(recent>=new Date().getFullYear()-2?10:0)+Math.min(5,r.rg.length)))});
  rows.sort((a,b)=>b.score-a.score);
  if(!rows.length){out.innerHTML='<div class="note">No unregistered-looking musicians with releases found. Try an earlier year or a bigger area.</div>';return}
  out.innerHTML=`<div class="note">${rows.length} ${esc(area)} acts with releases but no IPI/ISNI on file. Score targets the sweet spot: enough streams to earn real royalties, but small enough that there's likely no label or manager handling registration. Big acts score low because their team almost certainly registered them. Popularity is matched by name, so confirm it's the same act before reaching out.</div>`+rows.map(r=>{const a=r.a;
   const soc=r.links.filter(l=>/instagram|facebook|twitter|x\.com|bandcamp|official|homepage|youtube|tiktok/i.test(l.u+l.t)).slice(0,4).map(l=>({t:l.t||'link',u:l.u}));
   return leadCard({key:'roy:'+a.id,mod:'Royalty',title:a.name,sub:`${esc(a.type||'Artist')} · ${esc(a.area?.name||'')}${a['life-span']?.begin?' · since '+esc(a['life-span'].begin.slice(0,4)):''}<br>${r.rg.length} releases · latest ${esc(r.latest||'?')}`,
    score:r.score,scoreLbl:'LEAD',tags:'<span class="tag r">no IPI / ISNI on file</span>'+`<span class="tag ${r.band.c}">${esc(r.band.t)}</span>`+(r.pop?`<span class="tag a">popularity ${Math.round(r.pop.rank/1000)}/1000</span>`:''),
    hunts:[{t:'SoundExchange check',u:`https://www.google.com/search?q=${enc('site:soundexchange.com '+a.name)}`},{t:'MLC public search',u:'https://portal.themlc.com/search'},{t:'Spotify',u:`https://open.spotify.com/search/${enc(a.name)}`},...soc,{t:'MusicBrainz',u:`https://musicbrainz.org/artist/${a.id}`}]})}).join('');markRun('roy',rows.length);
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}).</div>`}};

/* ---------- EXPIRED DOMAINS ---------- */
const BIGD=/(wikipedia|wikimedia|wikidata|archive\.org|doi\.org|google|youtube|facebook|twitter|x\.com|instagram|amazon|nytimes|bbc|cnn|jstor|worldcat|imdb|linkedin|apple|microsoft|github|reddit|yahoo|washingtonpost|theguardian|reuters|apnews|nih\.gov|census\.gov|\.gov$|\.mil$|\.edu$|books\.google|isni|viaf|loc\.gov|ghostarchive|webcitation|archive\.today|archive\.ph)/i;
const SLD2=/\.(co|com|org|net|ac|gov|edu)\.[a-z]{2}$/i;
function regDomain(h){h=h.toLowerCase().replace(/^www\d?\./,'');const p=h.split('.');if(p.length<2)return'';return SLD2.test(h)?p.slice(-3).join('.'):p.slice(-2).join('.')}
let RDAPB=null;
async function rdapBase(tld){if(!RDAPB){const d=await J('https://data.iana.org/rdap/dns.json');RDAPB={};for(const[tl,urls]of d.services)for(const t of tl)RDAPB[t]=urls[0]}return RDAPB[tld]}
$('#dmGo').onclick=async()=>{const t=$('#dmQ').value.trim();if(!t)return;const out=$('#dmOut');out.innerHTML=spin('Collecting cited websites…');
 try{const base='https://en.wikipedia.org/w/api.php?format=json&origin=*&redirects=1&action=query&prop=extlinks&ellimit=max';
  const counts={},from={};const add=(pages)=>{for(const p of Object.values(pages||{}))for(const l of p.extlinks||[]){let u=l['*']||l.url||'';if(u.startsWith('//'))u='https:'+u;try{const h=new URL(u).hostname;const dmn=regDomain(h);if(!dmn||BIGD.test(dmn))continue;counts[dmn]=(counts[dmn]||0)+1;(from[dmn]=from[dmn]||new Set()).add(p.title)}catch(e){}}};
  const d1=await JR(base+'&titles='+enc(t));add(d1.query?.pages);
  if($('#dmDeep').checked){try{const d2=await J(base+'&generator=links&gplnamespace=0&gpllimit=25&titles='+enc(t));add(d2.query?.pages)}catch(e){}}
  const doms=Object.keys(counts).slice(0,250);if(!doms.length){out.innerHTML='<div class="note">No outside links found. Check the article title spelling.</div>';return}
  const dead=[];let n=0;
  await pool(doms,8,async dm=>{const r=await J(`https://dns.google/resolve?name=${enc(dm)}&type=NS`);n++;if(n%20===0)out.innerHTML=spin(`Testing ${n}/${doms.length} domains…`);if(r.Status===3)dead.push(dm)});
  out.innerHTML=spin(`${dead.length} dead domains, checking which are registrable…`);
  const res=[];
  await pool(dead,4,async dm=>{const tld=dm.split('.').pop();const b=await rdapBase(tld);if(!b){res.push({dm,st:'unknown'});return}
   const r=await fetch(b.replace(/\/?$/,'/')+'domain/'+dm);if(r.status===404){res.push({dm,st:'available'});return}
   if(r.ok){const j=await r.json();const exp=(j.events||[]).find(e=>e.eventAction==='expiration')?.eventDate||'';res.push({dm,st:'registered',exp,status:(j.status||[]).join(', ')});return}
   res.push({dm,st:'unknown'})});
  res.forEach(r=>{const c=counts[r.dm];r.score=Math.max(5,Math.min(99,(r.st==='available'?50:r.st==='registered'&&/pending ?delete|redemption/i.test(r.status||'')?35:10)+c*6+(/\.(com|org|net)$/.test(r.dm)?10:0)+(from[r.dm].size>1?10:0)))});
  res.sort((a,b)=>b.score-a.score);
  markRun('dom',res.filter(r=>r.st==='available').length);out.innerHTML=`<div class="note">Scanned ${doms.length} cited domains → ${dead.length} no longer resolve → <b class="ok">${res.filter(r=>r.st==='available').length} available to register</b>.</div>`+(res.length?res.map(r=>leadCard({key:'dom:'+r.dm,mod:'Domain',title:r.dm,
   sub:`Cited ${counts[r.dm]}× on: ${esc([...from[r.dm]].slice(0,3).join(', '))}${from[r.dm].size>3?' …':''}${r.exp?`<br>Registration expires ${esc(r.exp.slice(0,10))}`:''}`,
   score:r.score,scoreLbl:r.st==='available'?'OPEN':r.st==='registered'?'TAKEN':'?',
   tags:r.st==='available'?'<span class="tag c">AVAILABLE</span>':r.st==='registered'?`<span class="tag r">registered, but dead</span>${/pending ?delete|redemption/i.test(r.status||'')?'<span class="tag a">dropping soon</span>':''}`:'<span class="tag">status unknown</span>',
   hunts:[{t:'Register / price',u:`https://www.namecheap.com/domains/registration/results/?domain=${enc(r.dm)}`},{t:'What it was (Wayback)',u:`https://web.archive.org/web/2015*/${r.dm}`},{t:'Backlinks',u:`https://ahrefs.com/backlink-checker?input=${enc(r.dm)}&mode=subdomains`},{t:'Comparable sales',u:`https://namebio.com/?s=${enc(r.dm.split('.')[0])}`,sold:1}]})).join(''):'<div class="note">Every cited site still resolves. Try a different or broader topic.</div>');
 }catch(e){out.innerHTML=`<div class="note">Scan failed (${esc(e.message)}).</div>`}};

/* ---------- LAB SALVAGE ---------- */
const G=q=>`https://www.google.com/search?q=${enc(q)}`;
$('#labWhere').innerHTML=hunts([
 {t:'New England university surplus',u:G('university surplus property sale lab equipment (Connecticut OR Massachusetts OR "Rhode Island")')},
 {t:'UConn surplus',u:G('UConn surplus property sale')},{t:'Yale surplus',u:G('Yale surplus equipment sale')},
 {t:'GovDeals: lab equipment',u:'https://www.govdeals.com/en/search?kWord=laboratory%20equipment'},
 {t:'GovDeals: microscope',u:'https://www.govdeals.com/en/search?kWord=microscope'},
 {t:'GSA Auctions: lab',u:'https://gsaauctions.gov/auctions/auctions-list?searchType=KEYWORD&searchKeyword=laboratory'},
 {t:'Hospital surplus auctions',u:G('hospital surplus auction medical lab equipment Connecticut')},
 {t:'HiBid: lab equipment',u:'https://hibid.com/lots?q=laboratory%20equipment'},
 {t:'eBay: lab lots, auction ending',u:'https://www.ebay.com/sch/i.html?_nkw=lab+equipment+lot&LH_Auction=1&_sop=1'}]);
const LABDEF=['Eppendorf 5424 centrifuge','Bio-Rad T100 thermal cycler','Bio-Rad CFX96','Thermo NanoDrop','Olympus BX microscope','Nikon Eclipse microscope','Leica DM microscope','Agilent 1260 HPLC','Mettler Toledo analytical balance','Branson sonifier','Thermo Heracell incubator','Zeiss Axio microscope'];
function renderLab(){const L=store.get('rc.lab',LABDEF);$('#labList').innerHTML=L.map((m,i)=>`<div class="lead"><div class="top"><div class="nm"><b>${esc(m)}</b></div><button class="x" data-ld="${i}">×</button></div>${hunts(pair('eBay',m))}</div>`).join('');
 document.querySelectorAll('[data-ld]').forEach(b=>b.onclick=()=>{const L=store.get('rc.lab',LABDEF);L.splice(+b.dataset.ld,1);store.set('rc.lab',L);renderLab()})}
$('#labAddGo').onclick=()=>{const v=$('#labAdd').value.trim();if(!v)return;const L=store.get('rc.lab',LABDEF);L.unshift(v);store.set('rc.lab',L);$('#labAdd').value='';renderLab()};
renderLab();

/* ---------- ESCHEAT ---------- */
const STATES='Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',');
$('#escState').innerHTML=STATES.map(s=>`<option${s==='Connecticut'?' selected':''}>${s}</option>`).join('');
function renderEsc(){const st=$('#escState').value;
 $('#escLinks').innerHTML=hunts([{t:`${st}: auction page`,u:G(`${st} treasurer unclaimed property auction safe deposit box`)},{t:`${st}: next auction date`,u:G(`${st} unclaimed property auction ${new Date().getFullYear()}`)+'&tbs=qdr:y'},{t:`${st}: auction house used`,u:G(`"${st}" "unclaimed property" auction coins stamps jewelry lots`)}]);
}
$('#escState').onchange=renderEsc;renderEsc();
$('#escAll').innerHTML=hunts([
 {t:'HiBid: unclaimed property',u:'https://hibid.com/lots?q=unclaimed%20property'},{t:'HiBid: safe deposit',u:'https://hibid.com/lots?q=safe%20deposit%20box'},
 {t:'LiveAuctioneers: unclaimed',u:'https://www.liveauctioneers.com/search/?keyword=unclaimed%20property'},
 {t:'eBay: safe deposit box contents',u:ebayNow('safe deposit box contents')},{t:'eBay sold: safe deposit',u:ebaySold('safe deposit box contents'),sold:1},
 {t:'Old stock certificates sold',u:ebaySold('uncancelled stock certificate'),sold:1}]);

/* ---------- LEADS ---------- */
let lf='all';
document.querySelectorAll('#lSeg button').forEach(b=>b.onclick=()=>{lf=b.dataset.f;document.querySelectorAll('#lSeg button').forEach(x=>x.classList.toggle('on',x===b));renderLeads()});
function renderLeads(){const L=LEADS();
 const spent=L.filter(l=>l.status==='bought'||l.status==='sold').reduce((a,l)=>a+(+l.cost||0),0);
 const prof=L.filter(l=>l.status==='sold').reduce((a,l)=>a+((+l.sold||0)-(+l.cost||0)),0);
 $('#lSpent').textContent='$'+spent.toFixed(0);$('#lProfit').textContent=(prof>=0?'+$':'-$')+Math.abs(prof).toFixed(0);$('#lProfit').style.color=prof>=0?'var(--gem)':'var(--ruby)';
 const show=L.map((l,i)=>({l,i})).filter(x=>lf==='all'||x.l.status===lf);
 $('#lOut').innerHTML=show.length?show.map(({l,i})=>`<div class="lead"><div class="top"><div class="nm"><span class="tag a">${esc(l.mod)}</span> <b class="t">${esc(l.title)}</b><div class="muted">${esc(l.sub)}</div><div class="muted">saved ${esc(l.date)}</div></div><button class="x" data-del="${i}" aria-label="Delete">×</button></div>
  <div class="grid"><div><label>Status</label><select data-i="${i}" data-k="status">${['watch','bought','sold','pass'].map(s=>`<option value="${s}"${l.status===s?' selected':''}>${{watch:'Watching',bought:'Bought',sold:'Sold',pass:'Passed'}[s]}</option>`).join('')}</select></div>
  <div><label>Paid $</label><input data-i="${i}" data-k="cost" inputmode="decimal" value="${esc(l.cost)}"></div></div>
  <div class="grid"><div><label>Sold for $ (after fees)</label><input data-i="${i}" data-k="sold" inputmode="decimal" value="${esc(l.sold)}"></div><div><label>Note</label><input data-i="${i}" data-k="note" value="${esc(l.note)}"></div></div>
  ${hunts(l.hunts||[])}</div>`).join(''):'<div class="note">No leads here yet. Tap Save lead on anything worth watching.</div>';
 document.querySelectorAll('#lOut [data-k]').forEach(el=>el.onchange=()=>{const L=LEADS();L[+el.dataset.i][el.dataset.k]=el.value;store.set('rc.leads',L);renderLeads();hdr()});
 document.querySelectorAll('#lOut [data-del]').forEach(b=>b.onclick=()=>{if(!confirm('Delete this lead?'))return;const L=LEADS();L.splice(+b.dataset.del,1);store.set('rc.leads',L);renderLeads();hdr()});
}
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('#lCsv').onclick=()=>{const c=['date','mod','title','status','cost','sold','note'];dl('rough-cut-leads.csv',[c.join(',')].concat(LEADS().map(l=>c.map(k=>'"'+String(l[k]??'').replace(/"/g,'""')+'"').join(','))).join('\n'),'text/csv')};
$('#lBak').onclick=()=>dl('rough-cut-backup.json',JSON.stringify(LEADS()),'application/json');
$('#lRes').onclick=()=>$('#lFile').click();
$('#lFile').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(Array.isArray(d)){store.set('rc.leads',d);renderLeads();hdr()}}catch(err){alert('Not a valid backup file')}};


/* ---------- shell: router, column, page heads ---------- */
function ago(t){const s=(Date.now()-t)/1e3;return s<3600?Math.max(1,Math.round(s/60))+' min ago':s<86400?Math.round(s/3600)+' h ago':Math.round(s/86400)+' d ago'}
function markRun(k,n){const L=store.get('rc.last',{});L[k]={n,at:Date.now()};store.set('rc.last',L)}
function renderColumn(){const L=store.get('rc.last',{});
 $('#column').innerHTML=MODS.map(m=>{const l=L[m.k];return `<button class="stratum" data-go="${m.k}" style="--m:var(--${m.k})"><span class="rock ${m.p}"></span><span class="txt"><span class="n">${esc(m.n)}</span><span class="d">${esc(m.d)}</span></span><span class="last">${l?`<b>${l.n}</b>${ago(l.at)}`:(m.k==='lab'||m.k==='esc'?'links':'not run')}</span></button>`}).join('')}
function pageHead(k){const m=MODS.find(x=>x.k===k)||EXTRA[k];const sec=$('#v-'+k);if(!m||sec.dataset.head)return;sec.dataset.head=1;
 sec.style.setProperty('--m',`var(--${k})`);
 sec.insertAdjacentHTML('afterbegin',`<button class="back" data-go="home"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg>Scanners</button>
 <div class="phead"><div class="rock ${m.p}"></div><div><h2>${esc(m.n)}</h2><p>${esc(m.long)}</p><div class="play"><strong>How to use it.</strong> ${esc(m.play)}</div></div></div>`)}
let CUR='home';
function go(v,push=true){if(!VIEWS.includes(v))v='home';CUR=v;if(typeof closeSheet==='function')closeSheet();
 document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!=='v-'+v);
 const dockK=['hunch','assay','leads'].includes(v)?v:'home';
 document.querySelectorAll('.dock button').forEach(b=>b.classList.toggle('on',b.dataset.go===dockK));
 if(ALLK.includes(v))pageHead(v);
 if(v==='home'){renderColumn();hdr()}
 if(v==='leads')renderLeads();
 if(v==='settings'&&typeof fillSettings==='function')fillSettings();
 if(v==='hunch'&&typeof renderHunches==='function')renderHunches();
 try{if(push&&location.hash.slice(1)!==v)history.pushState(null,'','#'+v)}catch(e){}
 window.scrollTo(0,0)}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(!g)return;e.preventDefault();go(g.dataset.go)});
window.addEventListener('popstate',()=>go(location.hash.slice(1)||'home',false));

/* ---------- Wikipedia edit activity (free signal for Fame Radar) ---------- */
function artTitle(a){try{a=decodeURIComponent(a)}catch(e){}return a.replace(/_/g,' ')}
async function wikiRevs(art){const d=await J(`https://en.wikipedia.org/w/api.php?action=query&prop=revisions&titles=${enc(artTitle(art))}&rvprop=timestamp|user|comment|size&rvlimit=80&redirects=1&format=json&origin=*`);
 const pg=Object.values(d.query?.pages||{})[0]||{};const rv=pg.revisions||[];const cut=Date.now()-72*36e5;
 const recent=rv.filter(r=>Date.parse(r.timestamp)>=cut);const older=rv.find(r=>Date.parse(r.timestamp)<cut);
 return{recent,users:new Set(recent.map(r=>r.user)).size,grow:rv[0]&&older?rv[0].size-older.size:null,title:pg.title||artTitle(art)}}
async function editStorms(list){await pool(list,3,async p=>{const id=Object.keys(CARDS).find(k=>CARDS[k].key==='fame:'+p.art);if(!id)return;
 const rv=await wikiRevs(p.art);CARDS[id].ai.revs=rv;const n=rv.recent.length;const el=document.querySelector('#'+id+' .tags');if(!el)return;
 el.insertAdjacentHTML('beforeend',n>=8?`<span class="tag r">edit storm: ${n} edits by ${rv.users} people in 3 days</span>`:!n?"":`<span class="tag">${n} edit${n===1?'':'s'} in 3 days</span>`)})}

hdr();
