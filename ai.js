/* Rough Cut 2: AI layer (your own OpenRouter key, monthly limit, answers saved on device) and the new tools:
   Hunch, Why now, Fine print, Assay. Every scanner works without any of this. */
const DEMO=/[?&]demo=1/.test(location.search);
const DEFAULT_MODEL='google/gemini-3.8-flash';
const AIC={get(){return Object.assign({key:'',model:DEFAULT_MODEL,cap:2},store.get('rc.ai',{}))},set(c){store.set('rc.ai',c)}};
const month=()=>new Date().toISOString().slice(0,7);
const spent=()=>store.get('rc.spend',{})[month()]||0;
function addSpend(c){if(!(c>0))return;const s=store.get('rc.spend',{});s[month()]=(s[month()]||0)+c;store.set('rc.spend',s)}
function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
const CK='rc.aicache';
function cacheGet(k){return(store.get(CK,{})[k]||{}).v}
function cachePut(k,v){const c=store.get(CK,{});c[k]={v,t:Date.now()};let ks=Object.keys(c).sort((a,b)=>c[a].t-c[b].t);while(ks.length>150)delete c[ks.shift()];
 while(!store.set(CK,c)&&ks.length>1){for(const x of ks.splice(0,Math.ceil(ks.length/2)))delete c[x]}}
const aiReady=()=>DEMO||!!AIC.get().key;
class AIError extends Error{}
function parseJSON(t){t=String(t||'').replace(/```(?:json)?/gi,'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<=a)return null;try{return JSON.parse(t.slice(a,b+1))}catch(e){return null}}
function estCost(u,model){const M=store.get('rc.models',{}).list||[];const m=M.find(x=>x.id===model);if(!u||!m)return 0;return(u.prompt_tokens||0)*m.pin+(u.completion_tokens||0)*m.pout}

async function askAI({task,system,user,images=[],maxTokens=1500}){
 const cfg=AIC.get();const key=task+':'+fnv(cfg.model+'|'+system+'|'+user+'|'+images.map(fnv).join(','));
 const hit=cacheGet(key);if(hit)return{...hit,_cached:true};
 if(DEMO){await sleep(600);return{...DEMO_ANS[task],_demo:true}}
 if(!cfg.key)throw new AIError('nokey');
 if(spent()>=cfg.cap)throw new AIError(`You've reached your monthly AI limit of $${(+cfg.cap).toFixed(2)}. You can raise it in Settings, or it resets next month.`);
 const content=images.length?[{type:'text',text:user},...images.map(u=>({type:'image_url',image_url:{url:u}}))]:user;
 const body={model:cfg.model,messages:[{role:'system',content:system+'\nAnswer with one JSON object only. No markdown.'},{role:'user',content}],max_tokens:maxTokens,response_format:{type:'json_object'},usage:{include:true},reasoning:{effort:'low'}};
 let r;try{r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+cfg.key,'Content-Type':'application/json','HTTP-Referer':location.origin+location.pathname,'X-Title':'Rough Cut'},body:JSON.stringify(body)})}
 catch(e){throw new AIError('Could not reach OpenRouter. Check your connection, and check the key in Settings.')}
 const d=await r.json().catch(()=>({}));
 if(!r.ok){const m=d.error?.message||('error '+r.status);throw new AIError(r.status===401?'OpenRouter did not accept the key. Check it in Settings.':r.status===402?'Your OpenRouter account is out of credit.':/image|vision|modalit/i.test(m)?'This model can\'t read photos. Pick one marked "sees photos" in Settings.':'OpenRouter said: '+m)}
 const cost=+(d.usage?.cost)||estCost(d.usage,cfg.model);addSpend(cost);
 const v=parseJSON(d.choices?.[0]?.message?.content);
 if(!v)throw new AIError('The model answered in a form Rough Cut could not read. Try again, or pick another model in Settings.');
 v._cost=cost;cachePut(key,v);return v}

/* ---------- sheet ---------- */
const sheetRoot=$('#sheetRoot');
function closeSheet(){sheetRoot.innerHTML=''}
function sheet(title,m,html){sheetRoot.innerHTML=`<div class="scrim" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" style="--m:var(--${m})"><div class="grab"></div><div class="closebar"><h3>${esc(title)}</h3><button class="x" data-close aria-label="Close">×</button></div><div id="sb">${html}</div></div>`}
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
const waitH=t=>`<div class="wait"><span class="drill"></span>${esc(t)}</div>`;
const noKey=()=>`<div class="note">This part uses AI on your own OpenRouter key. Add it in <a href="#settings" data-go="settings">Settings</a>. Everything above works without it.</div>`;
const errH=e=>e.message==='nokey'?noKey():`<div class="note bad">${esc(e.message)}</div>`;
const costH=v=>`<div class="cost">${v._demo?'Demo answer (made up, for preview).':v._cached?'Saved answer, opened for free.':`Cost about $${(v._cost||0).toFixed(4)}. Saved on this device.`}</div>`;
const L=a=>Array.isArray(a)?a:[];
const ul=a=>L(a).length?`<ul>${L(a).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
function checklist(key,items){const C=store.get('rc.checks',{})[key]||[];return `<ul class="cl">${L(items).map((x,i)=>`<li><input type="checkbox" data-ck="${esc(key)}" data-ci="${i}"${C.includes(i)?' checked':''} aria-label="Done"><span>${esc(x)}</span></li>`).join('')}</ul>`}
document.addEventListener('change',e=>{const c=e.target.closest('[data-ck]');if(!c)return;const S=store.get('rc.checks',{});const a=new Set(S[c.dataset.ck]||[]);c.checked?a.add(+c.dataset.ci):a.delete(+c.dataset.ci);S[c.dataset.ck]=[...a];store.set('rc.checks',S)});
function saveLead(o){const Ls=LEADS();if(Ls.some(x=>x.key===o.key))return false;Ls.unshift({status:'watch',cost:'',sold:'',note:'',date:new Date().toISOString().slice(0,10),...o});store.set('rc.leads',Ls);hdr();return true}

/* card buttons */
document.addEventListener('click',e=>{const b=e.target.closest('[data-ai]');if(!b)return;const c=CARDS[b.dataset.ai];if(!c||!c.ai)return;
 if(c.ai.kind==='why')whyNow(c);else if(c.ai.kind==='fine-res')fineRes(c);else if(c.ai.kind==='fine-ref')fineRef(c)});

/* ---------- WHY NOW (Fame Radar) ---------- */
const WHY_SYS=`You help a collector-reseller judge whether a sudden spike in public attention to a person will create lasting demand for their early collectibles (yearbooks, rookie cards, first pressings, signed items, first editions, programs). Work only from the facts given: the Wikipedia summary, the edit summaries from the last few days, and the traffic numbers. Edit summaries are the best clue to what just happened. If the cause isn't clear from them, say that plainly. Never invent events.
JSON shape: {"cause":"1-2 sentences on what most likely happened","evidence":["short paraphrase of an edit summary or fact that shows it"],"durability":"lasting|fading|unclear","durability_why":"one sentence","window":"how long before prices likely catch up, e.g. days, a few weeks, months","buy":[{"item":"specific early item","why":"one sentence","search":"eBay search words"}],"avoid":"one sentence on the trap or what not to buy","confidence":"low|medium|high"}. Up to 4 buy items.`;
async function whyNow(c){const o=c.ai;sheet(`Why is ${o.name} rising?`,'fame',waitH('Reading the last three days of Wikipedia edits…'));
 let rv=o.revs;try{if(!rv)rv=o.revs=await wikiRevs(o.art)}catch(e){rv=null}
 let sum='';try{sum=(await J('https://en.wikipedia.org/api/rest_v1/page/summary/'+enc(artTitle(o.art).replace(/ /g,'_')))).extract||''}catch(e){}
 const n=rv?rv.recent.length:0;
 const free=`<div class="kv"><span>Traffic yesterday</span><b>${(+o.views).toLocaleString()} views, ${Math.round(o.ratio)}× normal</b></div>
  ${rv?`<div class="kv"><span>Edits in the last 3 days</span><b>${n} by ${rv.users} ${rv.users===1?'person':'people'}</b></div>${rv.grow!=null?`<div class="kv"><span>Article grew by</span><b>${rv.grow>=0?'+':''}${rv.grow.toLocaleString()} characters</b></div>`:''}
  ${n?`<h4>What editors changed</h4><div class="edits">${rv.recent.filter(r=>r.comment).slice(0,8).map(r=>`<div>${esc(r.timestamp.slice(5,16).replace('T',' '))} ${esc(r.comment.replace(/\/\*\s*(.*?)\s*\*\//g,'[$1]').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').slice(0,140))}</div>`).join('')||'<div>No edit summaries written.</div>'}</div>`:''}`:'<p class="small">Couldn\'t read the edit history right now.</p>'}`;
 $('#sb').innerHTML=free+`<div id="wnAI">${aiReady()?waitH('Working out the cause and whether it lasts…'):noKey()}</div>`;
 if(!aiReady())return;
 const user=`Person: ${o.name}\nDescription: ${o.desc||'?'}\nOccupations: ${L(o.occs).join(', ')||'?'}\nBorn: ${o.birth||'?'}\nWikipedia views yesterday: ${o.views}, about ${Math.round(o.ratio)}x their usual level.\nEdits in last 72h: ${n} by ${rv?rv.users:'?'} editors; article size change ${rv&&rv.grow!=null?rv.grow:'?'} characters.\nRecent edit summaries (newest first):\n${rv?rv.recent.slice(0,40).map(r=>`${r.timestamp} | ${r.comment||'(none)'}`).join('\n'):'(unavailable)'}\n\nWikipedia summary:\n${sum.slice(0,1600)}`;
 try{const v=await askAI({task:'why',system:WHY_SYS,user});const d=v.durability||'unclear';
  $('#wnAI').innerHTML=`<div class="verdict"><div class="v ${d==='lasting'?'v-early':d==='fading'?'v-fading':'v-noise'}">${d==='lasting'?'Likely to last':d==='fading'?'Likely to fade':'Hard to say'}</div><p>${esc(v.cause)}</p><p class="small">${esc(v.durability_why||'')}${v.window?` Window: ${esc(v.window)}.`:''} Confidence: ${esc(v.confidence||'?')}.</p></div>
  ${L(v.buy).length?`<h4>What to look for</h4>${L(v.buy).map(b=>`<div class="q"><b>${esc(b.item)}</b><div class="look">${esc(b.why)}</div>${hunts(pair('eBay',b.search||b.item))}</div>`).join('')}`:''}
  ${v.avoid?`<h4>Watch out</h4><p class="muted">${esc(v.avoid)}</p>`:''}${L(v.evidence).length?`<h4>Based on</h4>${ul(v.evidence)}`:''}${costH(v)}`}
 catch(e){$('#wnAI').innerHTML=errH(e)}}

/* ---------- FINE PRINT (Resolution Watch, Refund Gap) ---------- */
const RES_SYS=`You read prediction-market rules the way a careful lawyer would, for someone deciding whether buying the leading side near the end is safe. Work only from the rules and facts given. Point out specific traps: which source decides, time zones and cutoffs, ambiguous words, catch-all or "other" clauses, early-resolution clauses, what happens if the event is delayed or cancelled, dispute risk. Don't claim to know the real-world outcome.
JSON shape: {"verdict":"looks clean|check carefully|avoid","summary":"1-2 sentences","traps":["specific risk in the rules"],"check":["short concrete thing to verify yourself before buying"],"decider":"the exact source or rule that settles it"}`;
async function fineRes(c){const o=c.ai;sheet('Fine print','res',aiReady()?waitH('Reading the rules…'):`<p class="muted">${esc(o.q)}</p>`+noKey());if(!aiReady())return;
 const user=`Market: ${o.q}\nLeading outcome: ${o.lead} at ${(o.price*100).toFixed(1)} cents\nEnd date: ${o.end}\nOutcome proposed already: ${o.proposed?'yes':'no'}\nResolution source: ${o.src||'(not given)'}\nRules:\n${o.rules||'(none given)'}`;
 try{const v=await askAI({task:'fine-res',system:RES_SYS,user});fineRender(v,c.key,o.q,v.decider?`<div class="kv"><span>Decided by</span><b style="text-align:right;max-width:60%">${esc(v.decider)}</b></div>`:'')}catch(e){$('#sb').innerHTML=errH(e)}}
const REF_SYS=`You read U.S. product-recall remedy terms for someone who buys used units cheaply and then claims the refund. Be strict and honest. If the terms limit refunds to original purchasers, require a receipt or registration, pay pro-rated amounts, or offer a repair or replacement instead of money, say so clearly. Never suggest reselling a recalled product or misrepresenting who bought it. Work only from the text given.
JSON shape: {"verdict":"workable|check carefully|not workable","summary":"1-2 sentences","refund":"what the refund is, as the text states it","used_buyer":"yes|no|unclear","used_buyer_why":"one sentence","receipt":"needed|not mentioned|not needed","traps":["specific limit or risk"],"check":["short concrete thing to verify before buying any units"]}`;
async function fineRef(c){const o=c.ai;sheet('Fine print','ref',aiReady()?waitH('Reading the remedy terms…'):`<p class="muted">${esc(o.name)}</p>`+noKey());if(!aiReady())return;
 const user=`Product: ${o.name}\nRecall date: ${o.date}\nRemedy: ${o.rem}\nSold at / price: ${o.sold}\nDescription: ${o.desc}`;
 try{const v=await askAI({task:'fine-ref',system:REF_SYS,user});
  fineRender(v,c.key,o.name,`<div class="kv"><span>Refund</span><b style="text-align:right;max-width:62%">${esc(v.refund||'?')}</b></div><div class="kv"><span>Can a used buyer claim it?</span><b>${esc(v.used_buyer||'?')}</b></div><div class="kv"><span>Receipt</span><b>${esc(v.receipt||'?')}</b></div>${v.used_buyer_why?`<p class="small">${esc(v.used_buyer_why)}</p>`:''}`)}catch(e){$('#sb').innerHTML=errH(e)}}
function fineRender(v,key,title,extra){const vd=String(v.verdict||'check carefully');const cls=/clean|workable$/.test(vd)&&!/not/.test(vd)?'v-early':/avoid|not/.test(vd)?'v-fading':'v-heating';
 $('#sb').innerHTML=`<p class="muted">${esc(title)}</p><div class="verdict"><div class="v ${cls}">${esc(vd[0].toUpperCase()+vd.slice(1))}</div><p>${esc(v.summary||'')}</p></div>${extra||''}
 ${L(v.traps).length?`<h4>Traps in the wording</h4>${ul(v.traps)}`:''}${L(v.check).length?`<h4>Check before you act</h4>${checklist(key,v.check)}`:''}${costH(v)}`}

/* ---------- HUNCH ---------- */
const PLAN_SYS=`You turn a collector-reseller's hunch about what will become valuable into a test using Wikipedia attention data. Pick 4 to 6 English Wikipedia article titles whose page views would rise if the hunch is right. Use exact titles of articles that exist. Prefer specific product, model, genre or person articles over broad ones. Also give 3 to 5 eBay search phrases for the things to buy.
JSON shape: {"thesis":"the hunch as a testable claim, one sentence","articles":[{"title":"exact Wikipedia title","why":"short reason"}],"searches":[{"q":"eBay words","why":"short reason"}],"first_sign":"what would show up first if the hunch is right"}`;
const VERD_SYS=`You judge whether public-attention data supports a resale hunch. You get monthly Wikipedia views for each article over the last 24 months, with year-over-year and 3-month changes. Decide whether interest is rising early, heating up, already peaked, fading, or just noise. Be honest: flat or mixed data means noise. Cite the numbers.
JSON shape: {"verdict":"early|heating|peaked|fading|noise","headline":"one sentence","reasoning":["2-4 short points citing the numbers"],"buy_now":["up to 3 specific things"],"sell_when":"one sentence on the signal to sell","confidence":"low|medium|high"}`;
const VTXT={early:'Early',heating:'Heating up',peaked:'Peaked',fading:'Fading',noise:'No clear signal'};
const ymd=d=>`${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}`;
async function resolveTitles(ts){ts=[...new Set(ts.map(t=>t.trim()).filter(Boolean))].slice(0,8);if(!ts.length)return[];
 const d=await J('https://en.wikipedia.org/w/api.php?action=query&redirects=1&format=json&origin=*&titles='+enc(ts.join('|')));
 const q=d.query||{};const map={};for(const n of q.normalized||[])map[n.from]=n.to;for(const r of q.redirects||[])map[r.from]=r.to;
 const ok=new Set(Object.values(q.pages||{}).filter(p=>!('missing' in p)&&!('invalid' in p)).map(p=>p.title));
 return ts.map(t=>{let f=map[t]||t;f=map[f]||f;return{asked:t,title:ok.has(f)?f:null}})}
async function monthly(title){const n=new Date();const end=new Date(Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),0));const start=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-23,1));
 const d=await J(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${enc(title.replace(/ /g,'_'))}/monthly/${ymd(start)}/${ymd(end)}`);
 const by={};for(const it of d.items||[])by[it.timestamp.slice(0,6)]=it.views;const out=[];for(let i=0;i<24;i++){const m=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+i,1));out.push({m:`${m.getUTCFullYear()}-${pad(m.getUTCMonth()+1)}`,v:by[`${m.getUTCFullYear()}${pad(m.getUTCMonth()+1)}`]||0})}return out}
const avg=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length);
function trendStats(arr){const v=arr.map(x=>x.v);const last3=avg(v.slice(21)),prev3=avg(v.slice(18,21)),yr3=avg(v.slice(9,12));const peak=Math.max(...v);
 return{last3,yoy:yr3?last3/yr3-1:null,mom:prev3?last3/prev3-1:null,atPeak:peak?v[23]/peak:0,peakM:arr[v.indexOf(peak)].m}}
function spark(arr){const v=arr.map(x=>x.v),mx=Math.max(1,...v),w=124,h=40;const pts=v.map((x,i)=>`${(i/(v.length-1)*w).toFixed(1)},${(h-3-x/mx*(h-6)).toFixed(1)}`);
 return `<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Monthly views, last 24 months"><rect x="${(21/23*w).toFixed(1)}" y="0" width="${(w-21/23*w).toFixed(1)}" height="${h}" fill="var(--s2)"/><polyline points="${pts.join(' ')}" fill="none" stroke="var(--m)" stroke-width="2" stroke-linejoin="round"/></svg>`}
const pct=x=>x==null?'n/a':`<span class="${x>=0?'up':'dn'}">${x>=0?'+':''}${Math.round(x*100)}%</span>`;
function freeVerdict(S){const ys=S.map(s=>s.yoy).filter(x=>x!=null),ms=S.map(s=>s.mom).filter(x=>x!=null);const Y=ys.length?ys.sort((a,b)=>a-b)[ys.length>>1]:0,M=ms.length?ms.sort((a,b)=>a-b)[ms.length>>1]:0;
 const k=Y>=.25&&M>=.1?'heating':Y>=.1&&M>=0?'early':Y<=-.15||M<=-.2?'fading':'noise';
 return{verdict:k,headline:`Typical article: ${Math.round(Y*100)}% vs a year ago, ${Math.round(M*100)}% vs the 3 months before.`,_free:true}}
function verdictH(v){const k=VTXT[v.verdict]?v.verdict:'noise';return `<div class="verdict"><div class="v v-${k}">${VTXT[k]}</div><p>${esc(v.headline||'')}</p>${ul(v.reasoning)}${L(v.buy_now).length?`<p class="small" style="margin-top:10px">Buy now: ${L(v.buy_now).map(esc).join('; ')}</p>`:''}${v.sell_when?`<p class="small">Sell when: ${esc(v.sell_when)}</p>`:''}${v.confidence?`<p class="small">Confidence: ${esc(v.confidence)}</p>`:''}${v._free?'<p class="small">Rule-of-thumb reading, no AI. Add a key in Settings for a written verdict.</p>':''}</div>`}
let HUNCH=null;
async function runHunch(text,manual){const out=$('#hOut');out.innerHTML=waitH(manual?'Checking the articles…':'Picking topics that would rise if you\'re right…');
 try{let plan={thesis:text,articles:[],searches:text?[{q:text.split(/[.,]/)[0].slice(0,80)}]:[]};
  if(manual)plan.articles=manual.split(/[,\n]/).map(t=>({title:t.trim(),why:''})).filter(a=>a.title);
  else{if(!aiReady()){out.innerHTML=noKey().replace('Everything above works without it.','You can also pick the Wikipedia articles yourself, below the button, for free.');return}
   plan={...plan,...await askAI({task:'hunch-plan',system:PLAN_SYS,user:'Hunch: '+text})}}
  const R=await resolveTitles(L(plan.articles).map(a=>a.title));const why=Object.fromEntries(L(plan.articles).map(a=>[a.title,a.why]));
  const found=R.filter(r=>r.title),miss=R.filter(r=>!r.title).map(r=>r.asked);
  if(!found.length){out.innerHTML=`<div class="note">None of those Wikipedia articles exist${miss.length?` (${esc(miss.join(', '))})`:''}. Check the spelling, or try different topics.</div>`;return}
  out.innerHTML=waitH('Pulling two years of monthly views…');
  const series=await pool(found,4,async r=>({...r,why:why[r.asked]||'',arr:await monthly(r.title)}));
  const S=series.filter(Boolean).map(s=>({...s,...trendStats(s.arr)}));
  if(!S.length){out.innerHTML='<div class="note">Wikipedia\'s view counts didn\'t load. Try again in a minute.</div>';return}
  HUNCH={text:text||manual,plan,S};
  out.innerHTML=`${plan.thesis?`<div class="note">${esc(plan.thesis)}</div>`:''}<div id="hVerd">${aiReady()&&!manual?waitH('Reading the trend…'):verdictH(freeVerdict(S))}</div>
   <div class="panel"><h3 class="sec" style="margin-top:0">Attention, last 24 months</h3><p class="small">Shaded: the last 3 months. Year: last 3 months vs the same 3 a year ago. Recent: vs the 3 months before.</p>
   ${S.map(s=>`<div class="trend"><div><h5>${esc(s.title)}</h5><div class="nums">${Math.round(s.last3).toLocaleString()}/mo, year ${pct(s.yoy)}, recent ${pct(s.mom)}</div></div>${spark(s.arr)}${s.why?`<div class="why">${esc(s.why)}</div>`:''}</div>`).join('')}
   ${miss.length?`<p class="small">Not on Wikipedia, skipped: ${esc(miss.join(', '))}</p>`:''}</div>
   ${L(plan.searches).length?`<div class="panel"><h3 class="sec" style="margin-top:0">Price it</h3>${L(plan.searches).map(q=>`<div class="q"><b>${esc(q.q)}</b>${q.why?`<div class="look">${esc(q.why)}</div>`:''}${hunts(pair('eBay',q.q))}</div>`).join('')}</div>`:''}
   <div class="row"><button class="btn" id="hSave">Save this hunch</button></div>${plan._cost!=null||plan._cached||plan._demo?costH(plan):''}`;
  $('#hSave').onclick=()=>{const H=store.get('rc.hunches',[]);H.unshift({id:Date.now(),text:HUNCH.text,titles:S.map(s=>s.title),searches:L(plan.searches).map(q=>q.q),at:new Date().toISOString().slice(0,10),snap:Object.fromEntries(S.map(s=>[s.title,Math.round(s.last3)])),verdict:HUNCH.verdict||''});store.set('rc.hunches',H);
   saveLead({key:'hunch:'+H[0].id,mod:'Hunch',title:HUNCH.text.slice(0,90),sub:'Hunch saved '+H[0].at,hunts:L(plan.searches).slice(0,3).flatMap(q=>pair(q.q.slice(0,28),q.q))});$('#hSave').textContent='Saved';$('#hSave').disabled=true;renderHunches()};
  if(aiReady()&&!manual){try{const tbl=S.map(s=>`${s.title}: ${s.arr.map(x=>x.v).join(',')} | year ${s.yoy==null?'n/a':Math.round(s.yoy*100)+'%'} | recent ${s.mom==null?'n/a':Math.round(s.mom*100)+'%'} | peak ${s.peakM}`).join('\n');
   const v=await askAI({task:'hunch-verdict',system:VERD_SYS,user:`Hunch: ${text}\nMonths: ${S[0].arr[0].m} to ${S[0].arr[23].m}\n${tbl}`});HUNCH.verdict=v.verdict;$('#hVerd').innerHTML=verdictH(v)+costH(v)}
   catch(e){$('#hVerd').innerHTML=verdictH(freeVerdict(S))+errH(e)}}
  else HUNCH.verdict=freeVerdict(S).verdict;
 }catch(e){out.innerHTML=errH(e.message?e:new Error('Something went wrong. Try again.'))}}
$('#hGo').onclick=()=>{const t=$('#hText').value.trim();if(!t){$('#hText').focus();return}runHunch(t,'')};
$('#hFree').onclick=()=>{const a=$('#hArts').value.trim();if(!a){$('#hArts').focus();return}runHunch($('#hText').value.trim(),a)};
function renderHunches(){const H=store.get('rc.hunches',[]);$('#hSavedH').hidden=!H.length;
 $('#hSaved').innerHTML=H.map((h,i)=>`<div class="lead"><div class="top"><div class="nm"><b>${esc(h.text)}</b><div class="small">Saved ${esc(h.at)}${h.verdict?`, read as ${esc((VTXT[h.verdict]||h.verdict).toLowerCase())}`:''}</div></div><button class="x" data-hdel="${i}" aria-label="Delete hunch">×</button></div><div id="hr${i}"></div><div class="row"><button class="btn ghost sm" data-hre="${i}">Recheck</button></div></div>`).join('')}
document.addEventListener('click',async e=>{const d=e.target.closest('[data-hdel]');if(d){const H=store.get('rc.hunches',[]);H.splice(+d.dataset.hdel,1);store.set('rc.hunches',H);renderHunches();return}
 const r=e.target.closest('[data-hre]');if(!r)return;const i=+r.dataset.hre,h=store.get('rc.hunches',[])[i];const box=$('#hr'+i);box.innerHTML=waitH('Rechecking…');
 try{const S=(await pool(h.titles,4,async t=>({title:t,arr:await monthly(t)}))).filter(Boolean).map(s=>({...s,...trendStats(s.arr)}));
  box.innerHTML=S.map(s=>{const was=h.snap[s.title];const ch=was?s.last3/was-1:null;return `<div class="trend"><div><h5>${esc(s.title)}</h5><div class="nums">${Math.round(s.last3).toLocaleString()}/mo now, ${pct(ch)} since you saved it</div></div>${spark(s.arr)}</div>`}).join('')+verdictH(freeVerdict(S))}
 catch(err){box.innerHTML='<div class="note">Couldn\'t reach Wikipedia. Try again.</div>'}});

/* ---------- ASSAY ---------- */
const AS1_SYS=`You are a sharp appraiser coaching a reseller who is standing in front of an item. From the photos and note, identify the item as precisely as the evidence allows. Don't give prices: say which versions of it sell high and how to tell them apart. Then ask 3 to 5 questions the person can answer by looking at, touching or measuring the item, the ones that most change what it's worth (maker's marks, stamps, codes, materials, size, edition or printing lines, labels, serial numbers). Say what you actually see in the photos; if a photo is unclear, say so.
JSON shape: {"item":"what it is","confidence":"low|medium|high","maker":"","era":"","seen":["detail you can see in the photos that supports this"],"versions":[{"name":"version","worth":"common|better|the money one","tell":"how to recognise it"}],"questions":[{"q":"question","look_at":"exactly where to look","why":"what the answer changes"}],"search":"eBay search words for this item"}`;
const AS2_SYS=`You are a sharp appraiser coaching a reseller. You already gave a first look; now you get the person's answers to your questions and maybe a close-up photo. Narrow it down honestly. Don't give prices; give exact eBay search words so sold listings can price it.
JSON shape: {"verdict":"likely the valuable version|likely a common version|still unclear","item":"most precise identification","reasoning":["2-4 points tied to the answers"],"searches":[{"label":"short name","q":"exact eBay words for this version"}],"next_step":"one practical step","red_flags":["fakes, reproductions or condition problems to check"]}`;
let AIMG=[],ASSAY=null;
function shrink(file,max=1024){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',.82))};img.onerror=()=>rej(new Error('That file isn\'t a photo Rough Cut can read.'));img.src=URL.createObjectURL(file)})}
$('#aFile').onchange=async e=>{for(const f of [...e.target.files].slice(0,3-AIMG.length)){try{AIMG.push(await shrink(f))}catch(err){}}e.target.value='';drawThumbs()};
function drawThumbs(){$('#aThumbs').innerHTML=AIMG.map((u,i)=>`<button class="x" style="padding:0;width:auto;height:auto" data-arm="${i}" aria-label="Remove photo"><img src="${u}" alt=""></button>`).join('');$('#aGo').disabled=!AIMG.length;$('.drop b').textContent=AIMG.length?(AIMG.length<3?'Add another photo':'3 photos added'):'Add photos of the find'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-arm]');if(!b)return;AIMG.splice(+b.dataset.arm,1);drawThumbs()});
$('#aGo').onclick=async()=>{const out=$('#aOut');if(!aiReady()){out.innerHTML=noKey().replace(' Everything above works without it.',' Assay needs it because it reads your photos.');return}
 out.innerHTML=waitH('Looking closely…');const note=$('#aNote').value.trim();
 try{const v=await askAI({task:'assay1',system:AS1_SYS,user:`Note from the person: ${note||'(none)'}`,images:AIMG,maxTokens:1800});ASSAY={v,note,imgs:AIMG.slice(),answers:{}};
  out.innerHTML=`<div class="panel"><h3 class="sec" style="margin-top:0">${esc(v.item||'Unknown item')}</h3><p class="small">${[v.maker,v.era].filter(Boolean).map(esc).join(', ')}${v.confidence?` Confidence: ${esc(v.confidence)}.`:''}</p>
   ${L(v.seen).length?`<p class="small" style="margin-top:8px">Seen in your photos: ${L(v.seen).map(esc).join('; ')}</p>`:''}
   ${L(v.versions).length?`<h3 class="sec">Where the money is</h3><ul class="variants">${L(v.versions).map(x=>`<li><b>${esc(x.name)}</b><span>${esc(x.worth||'')}</span><div class="small">${esc(x.tell||'')}</div></li>`).join('')}</ul>`:''}
   ${v.search?hunts(pair('eBay',v.search)):''}</div>
   <div class="panel"><h3 class="sec" style="margin-top:0">Check these on the item</h3>${L(v.questions).map((q,i)=>`<div class="q"><b>${esc(q.q)}</b><div class="look">Look at: ${esc(q.look_at||'')}</div><div class="seg" data-qi="${i}"><button data-a="yes">Yes</button><button data-a="no">No</button><button data-a="can't tell">Can't tell</button></div><input data-qt="${i}" placeholder="Or type what you see"></div>`).join('')}
   <label class="drop" for="aFile2" style="min-height:80px;margin-top:12px"><div><b>Add a close-up (optional)</b>A mark, code or label you were asked about.</div></label><input type="file" id="aFile2" accept="image/*" hidden><div class="thumbs" id="aThumbs2"></div>
   <button class="btn full" id="aGo2" style="margin-top:14px">Narrow it down</button></div><div id="aOut2"></div>${costH(v)}`;
  $('#aFile2').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{ASSAY.close=await shrink(f);$('#aThumbs2').innerHTML=`<img src="${ASSAY.close}" alt="">`}catch(err){}};
  $('#aGo2').onclick=assay2}
 catch(e){out.innerHTML=errH(e)}};
document.addEventListener('click',e=>{const b=e.target.closest('.seg[data-qi] button');if(!b||!ASSAY)return;const s=b.parentElement;s.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));ASSAY.answers[s.dataset.qi]=b.dataset.a});
async function assay2(){const v=ASSAY.v,box=$('#aOut2');box.innerHTML=waitH('Narrowing it down…');
 const ans=L(v.questions).map((q,i)=>{const t=(document.querySelector(`[data-qt="${i}"]`)||{}).value||'';return `Q: ${q.q}\nA: ${[ASSAY.answers[i],t].filter(Boolean).join('; ')||'(not answered)'}`}).join('\n');
 try{const r=await askAI({task:'assay2',system:AS2_SYS,user:`First look: ${JSON.stringify({item:v.item,maker:v.maker,era:v.era,versions:v.versions})}\nPerson's note: ${ASSAY.note||'(none)'}\nAnswers:\n${ans}`,images:ASSAY.close?[ASSAY.close]:[],maxTokens:1200});
  const vd=String(r.verdict||'still unclear');const cls=/valuable/.test(vd)?'v-early':/common/.test(vd)?'v-fading':'v-noise';
  const H=L(r.searches).flatMap(s=>[{t:`${s.label||'This version'}: sold`,u:ebaySold(s.q),sold:1},{t:`${s.label||'This version'}: for sale`,u:ebayNow(s.q)}]);
  box.innerHTML=`<div class="verdict"><div class="v ${cls}">${esc(vd[0].toUpperCase()+vd.slice(1))}</div><p>${esc(r.item||'')}</p>${ul(r.reasoning)}</div>
   <div class="panel"><h3 class="sec" style="margin-top:0">Price it on sold listings</h3>${hunts(H)}${r.next_step?`<p class="muted" style="margin-top:12px">Next: ${esc(r.next_step)}</p>`:''}${L(r.red_flags).length?`<h3 class="sec">Before you pay</h3>${ul(r.red_flags)}`:''}
   <div class="row"><button class="btn" id="aSave">Save lead</button></div></div>${costH(r)}`;
  $('#aSave').onclick=()=>{saveLead({key:'assay:'+Date.now(),mod:'Assay',title:r.item||v.item||'Assayed item',sub:vd+(ASSAY.note?'. '+ASSAY.note:''),hunts:H});$('#aSave').textContent='Saved';$('#aSave').disabled=true}}
 catch(e){box.innerHTML=errH(e)}}

/* ---------- SETTINGS ---------- */
async function loadModels(force){const c=store.get('rc.models',{});if(!force&&c.list&&Date.now()-c.at<864e5)return c.list;
 const d=await J('https://openrouter.ai/api/v1/models');
 const list=(d.data||[]).filter(m=>/^(google\/gemini|anthropic\/claude|openai\/gpt|x-ai\/grok|deepseek\/|qwen\/|mistralai\/|meta-llama\/llama-4)/.test(m.id)&&!/:free|preview-0|audio|image-gen|embed|tts|realtime|search/i.test(m.id)&&+m.pricing?.prompt>=0)
  .map(m=>({id:m.id,name:m.name,pin:+m.pricing.prompt,pout:+m.pricing.completion,vis:(m.architecture?.input_modalities||[]).includes('image')}))
  .sort((a,b)=>a.id.localeCompare(b.id)).slice(0,120);
 store.set('rc.models',{at:Date.now(),list});return list}
async function fillSettings(){const c=AIC.get();$('#kKey').value=c.key;$('#kCap').value=c.cap;$('#kSpent').textContent='$'+spent().toFixed(2);$('#kCached').textContent=Object.keys(store.get(CK,{})).length;
 const sel=$('#kModel');sel.innerHTML=`<option value="${esc(c.model)}">${esc(c.model)}</option>`;
 try{const list=await loadModels();let ids=list.map(m=>m.id);let cur=c.model;if(!ids.includes(cur)&&cur===DEFAULT_MODEL){const f=list.find(m=>/gemini.*flash/.test(m.id)&&!/lite/.test(m.id)&&m.vis);if(f)cur=f.id}
  sel.innerHTML=list.map(m=>`<option value="${esc(m.id)}"${m.id===cur?' selected':''}>${esc(m.name)}, $${(m.pin*1e6).toFixed(2)} per million words in${m.vis?', sees photos':''}</option>`).join('');if(!ids.includes(cur))sel.insertAdjacentHTML('afterbegin',`<option selected>${esc(cur)}</option>`)}
 catch(e){$('#kModelNote').textContent='Couldn\'t load the model list right now. The saved model still works.'}}
$('#kSave').onclick=()=>{const cap=Math.max(0,parseFloat($('#kCap').value)||0);AIC.set({key:$('#kKey').value.trim(),model:$('#kModel').value,cap});$('#kMsg').textContent='Saved.';$('#kMsg').className='small ok'};
$('#kCheck').onclick=async()=>{const k=$('#kKey').value.trim();if(!k){$('#kMsg').textContent='Paste a key first.';return}$('#kMsg').textContent='Checking…';$('#kMsg').className='small';
 try{const r=await fetch('https://openrouter.ai/api/v1/key',{headers:{Authorization:'Bearer '+k}});const d=await r.json();if(!r.ok)throw new Error(d.error?.message||r.status);
  const x=d.data||{};$('#kMsg').textContent=`Key works. Used so far on OpenRouter: $${(+x.usage||0).toFixed(2)}${x.limit!=null?` of a $${x.limit} key limit`:''}.`;$('#kMsg').className='small ok'}
 catch(e){$('#kMsg').textContent='OpenRouter did not accept this key.';$('#kMsg').className='small bad'}};
$('#kClear').onclick=()=>{store.set(CK,{});$('#kCached').textContent='0'};

/* ---------- demo answers (?demo=1 only; made up, for previewing the screens) ---------- */
const DEMO_ANS={
 why:{cause:'Demo: the edits show a new signing announced two days ago, with editors adding the contract and team.',evidence:['Edit: "signed with new club, updated infobox"','Edit: "added transfer fee source"'],durability:'lasting',durability_why:'A signing keeps them in the news all season, unlike a one-day viral clip.',window:'a few weeks',buy:[{item:'Early autographed photos',why:'Cheap now and first to move.',search:'signed photo'},{item:'High school yearbook',why:'Scarce and rarely listed.',search:'high school yearbook'}],avoid:'Mass-produced recent cards; supply is huge.',confidence:'medium'},
 'fine-res':{verdict:'check carefully',summary:'Demo: the rules settle on an official announcement, but say nothing about delays.',traps:['Resolves on the official site, not news reports','Cutoff is 11:59 PM Eastern, not UTC'],check:['Open the named source and find the official result','Confirm the result is dated before the cutoff'],decider:'The official announcement page'},
 'fine-ref':{verdict:'not workable',summary:'Demo: refunds go only to the original purchaser with proof of purchase.',refund:'Full purchase price',used_buyer:'no',used_buyer_why:'The remedy names original purchasers only.',receipt:'needed',traps:['Original purchasers only','Receipt required'],check:['Read the full notice on the CPSC page']},
 'hunch-plan':{thesis:'Demo: interest in early 2000s compact digital cameras is rising among younger buyers.',articles:[{title:'Canon PowerShot',why:'The most-collected line'},{title:'Point-and-shoot camera',why:'Broad interest'},{title:'Y2K aesthetic',why:'The trend behind it'},{title:'Digital camera',why:'Control: the whole category'}],searches:[{q:'Canon PowerShot SD1000',why:'Popular model'},{q:'Sony Cyber-shot DSC-W',why:'Cheaper entry'}],first_sign:'Rising views on specific camera lines before the broad article.'},
 'hunch-verdict':{verdict:'heating',headline:'Demo: specific camera articles are up while the broad category is flat.',reasoning:['Demo point one','Demo point two'],buy_now:['Boxed Canon PowerShot ELPH models'],sell_when:'When views flatten for two months in a row.',confidence:'low'},
 assay1:{item:'Demo: stoneware crock',confidence:'medium',maker:'Unknown maker',era:'Late 1800s',seen:['Salt-glaze texture','Cobalt decoration'],versions:[{name:'Plain, no mark',worth:'common',tell:'No stamp near the rim'},{name:'Maker-stamped with cobalt bird',worth:'the money one',tell:'Impressed name near the rim and a drawn bird'}],questions:[{q:'Is there a stamped name near the rim?',look_at:'Just under the rim on the front',why:'A maker stamp multiplies value'},{q:'Any cracks or chips?',look_at:'Run a finger along the rim and base',why:'Damage cuts value sharply'}],search:'salt glaze stoneware crock cobalt'},
 assay2:{verdict:'likely the valuable version',item:'Demo: maker-stamped salt-glaze crock with cobalt bird',reasoning:['You found a stamp near the rim','No cracks reported'],searches:[{label:'Stamped bird crock',q:'stamped stoneware crock cobalt bird'}],next_step:'Compare the stamp with sold examples before paying.',red_flags:['Modern reproductions with painted, not impressed, stamps']}};
if(DEMO){const b=$('#banner');b.hidden=false;b.textContent='Demo mode: AI answers are made up so you can preview the screens.'}

go(location.hash.slice(1)||'home',false);
