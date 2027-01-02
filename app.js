import {openStore,isStaff,markStaff,files} from './store.js';

const $=i=>document.getElementById(i),app=$('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROUTES={nomad:'Digital nomad',self:'Self-employed',investor:'Investor'};
const FORMS={unsure:'Not sure yet',sole:'Sole trader (person fizik)',company:'Limited company (sh.p.k.)'};
const CITIES=['Not decided yet','Berat','Durrës','Elbasan','Fier','Gjirokastër','Himarë','Korçë','Kukës','Lezhë','Lushnjë','Pogradec','Sarandë','Shkodër','Tirana','Vlorë','Another place'];
const regions=new Intl.DisplayNames(['en'],{type:'region'});
const PLACES='AF93 AL355 DZ213 AD376 AO244 AG1268 AR54 AM374 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 BZ501 BJ229 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CR506 CI225 HR385 CU53 CY357 CZ420 DK45 DJ253 DM1767 DO1809 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FJ679 FI358 FR33 GA241 GM220 GE995 DE49 GH233 GR30 GD1473 GT502 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IL972 IT39 JM1876 JP81 JO962 KZ7 KE254 KI686 XK383 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MR222 MU230 MX52 FM691 MD373 MC377 MN976 ME382 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NZ64 NI505 NE227 NG234 KP850 MK389 NO47 OM968 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 QA974 RO40 RU7 RW250 KN1869 LC1758 VC1784 WS685 SM378 ST239 SA966 SN221 RS381 SC248 SL232 SG65 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 TN216 TR90 TM993 TV688 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VA39 VE58 VN84 YE967 ZM260 ZW263'.split(' ').map(x=>({id:x.slice(0,2),dial:x.slice(2),name:regions.of(x.slice(0,2))})).sort((a,b)=>a.name.localeCompare(b.name,'en'));
const COUNTRIES=[...PLACES.map(c=>c.name),'Stateless or other'];
const place=id=>PLACES.find(c=>c.id===id);
const flag=id=>String.fromCodePoint(...[...id].map(c=>c.charCodeAt(0)+127397));
const code=id=>id?flag(id)+' +'+place(id).dial:'Code';
// Countries that keep the first 0 when dialled from abroad.
const KEEP0=['IT','SM','VA','CI','CG','BJ'];
// Splits a pasted or autofilled +number into country and local number.
function splitPhone(a){
 const t=String(a.num).trim();if(!/^(\+|00)/.test(t))return;
 const n=digits(t),hits=PLACES.filter(c=>n.startsWith(c.dial)).sort((x,y)=>y.dial.length-x.dial.length);
 const same=hits.filter(c=>c.dial===hits[0].dial),hit=same.find(c=>c.id===a.cc)||same.find(c=>['US','RU','IT'].includes(c.id))||same[0];
 if(hit){a.cc=hit.id;a.num=n.slice(hit.dial.length)}
}
const fullPhone=a=>{const n=digits(a.num);return a.cc&&n?'+'+place(a.cc).dial+(KEEP0.includes(a.cc)?n:n.replace(/^0/,'')):''};
const ISO=/^\d{4}-\d\d-\d\d$/;
const today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
const longDate=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})};
const PERMIT='Permit',BIZ='Business registration';
const COMMON=['Copy of your valid passport','Photo taken in the last 6 months, 47 x 36 mm','Proof of housing in Albania: certificate or lease contract'];
const EXTRA={
 nomad:['Work contract with an employer registered outside Albania, showing job, salary, length and no fixed workplace. Apostilled, translated and notarised','Proof of the qualification your contract asks for','Proof from a bank in Albania that your salary is paid there','Proof of health insurance in Albania','Criminal record from your home country, from the last 6 months. Legalised, translated and notarised (first application only)'],
 self:['Proof that your business is registered with the National Business Center (QKB)'],
 investor:['Proof that your business is registered with the National Business Center (QKB)','Financial report on how the business is doing']};
const VISA_FREE=new Set(('AL AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB US CA AU NZ '+
 'AD MC SM VA BA ME MK RS XK MD UA GE AM AZ TR IL AE JP KR SG MY BN HK MO TW CN AG BS BB KN MU SC '+
 'AR BR CL CO CR SV GT HN MX NI PA PY PE UY VE').split(' '));
const VISA_D='Visa D (long-stay visa)';
const FIRM=['Immigration payment slip','Diploma related to the business you have opened','Bank statement with a balance of at least €5,000'];
const COMPANY=['Application form','Passport or ID of the person applying','Passport or ID of each founder and the administrator','Authorisation letter, if someone else files for you','Company statute and founding deed'];
const STAGES=[
 ['Initial review','Check the answers and confirm the permit route.'],
 ['Agreement','Client signs the engagement letter and agrees the fee.'],
 ['Documents','Collect and approve everything on the list.'],
 ['Sent online','If something is wrong, the migration officer writes within 5 days. You then have up to 30 days to send it again.'],
 ['Papers posted','After the acceptance email, post within 7 days: two photos, fee payment slip, passport copy and the signed form with photo.'],
 ['Decided','Record the result. Note the permit end date below so the renewal is not missed.']];
const STATUS=['Missing','Received','Approved'];
const FIELDS=[['Route','route'],['Name','name'],['WhatsApp','phone'],['Email','email'],['Nationality','nat'],['City in Albania','city'],['Planned move','when'],['Accommodation','housing'],['Budget (€)','budget'],['Minimum bedrooms','beds'],['Business type','form'],['Business name','biz'],['What it does','activity']];
const blank=()=>({route:'',name:'',cc:'',num:'',phone:'',email:'',nat:'',city:'',when:'',housing:'',budget:'',beds:'',form:'unsure',biz:'',activity:''});
let S={step:0,big:'',a:blank(),open:null,add:false,sure:false};
let uploads={},moved=false,db=null,cases=null,firm='',dbErr='',pending=false,q=Promise.resolve();
const view=()=>/^\/admin(\/(entries|settings))?\/?$/.test(location.pathname)?'firm':'client';
const section=()=>location.pathname.split('/')[2]||'home';
const digits=p=>String(p||'').replace(/\D/g,'').replace(/^00/,'');
const wa=(p,t)=>'https://wa.me/'+digits(p)+'?text='+encodeURIComponent(t);
// Keep the original document text as the key for saved checkmarks and uploads.
const SOLE='Sole trader papers: your lawyer will confirm the list';
const UNSURE='Business type: your lawyer will confirm it, then the list';
const documentNames=new Map([
 [COMMON[0],'Passport copy'],
 [COMMON[1],'Passport photo'],
 [COMMON[2],'Proof of accommodation'],
 [EXTRA.nomad[0],'Employment contract'],
 [EXTRA.nomad[1],'Proof of qualifications'],
 [EXTRA.nomad[2],'Proof of salary deposits'],
 [EXTRA.nomad[3],'Health insurance'],
 [EXTRA.nomad[4],'Criminal record certificate'],
 [EXTRA.self[0],'Business registration certificate'],
 [EXTRA.investor[1],'Financial report'],
 [COMPANY[1],'Applicant passport or ID'],
 [COMPANY[2],'Founder and administrator passports or IDs'],
 [COMPANY[3],'Authorisation letter'],
 [FIRM[1],'Diploma'],
 [FIRM[2],'Bank statement'],
 [VISA_D,'Visa D'],
 [SOLE,'Sole trader documents'],
 [UNSURE,'Business documents']
]);
const documentName=d=>d.n??documentNames.get(d.t)??d.t;
const documentNotes=new Map([
 [VISA_D,'This is the long-stay visa for Albania.'],
 [COMMON[0],'Your passport must be valid.'],
 [COMMON[1],'The photo must be 47 x 36 mm and taken in the last 6 months.'],
 [COMMON[2],'This can be a housing certificate or a lease contract.'],
 [EXTRA.nomad[0],'Your employer must be registered outside Albania, and the contract must be apostilled, translated and notarised.'],
 [EXTRA.nomad[1],'The proof must match what your contract asks for.'],
 [EXTRA.nomad[2],'A bank in Albania must confirm that your salary is paid there.'],
 [EXTRA.nomad[3],'The insurance must cover you in Albania.'],
 [EXTRA.nomad[4],'You need this for a first application, and it must be from the last 6 months.'],
 [EXTRA.self[0],'The certificate is issued by the National Business Center (QKB).'],
 [EXTRA.investor[1],'The report must show how your business is performing.'],
 [FIRM[0],'We provide the slip, and you pay it at the bank.'],
 [FIRM[1],'The diploma must relate to your business.'],
 [FIRM[2],'The statement must show a balance of at least €5,000.'],
 [COMPANY[0],'This form is for registering your company.'],
 [COMPANY[1],'This is for the person submitting the form.'],
 [COMPANY[2],'We need one for each founder and for the administrator.'],
 [COMPANY[3],'You need this if someone else files for you.'],
 [COMPANY[4],'These documents set up your company.'],
 [SOLE,'We will confirm which documents you need.'],
 [UNSURE,'We will confirm which documents you need.']
]);
const documentNote=d=>{const t=d.n?'The contract must be for your home in Albania.':documentNotes.get(d.t);return t?`<small>${t}</small>`:''};
const isBusiness=a=>a.route==='self'||a.route==='investor';
const needsVisa=a=>!!a.nat&&!VISA_FREE.has(PLACES.find(c=>c.name===a.nat)?.id);
const list=a=>[...[...(needsVisa(a)?[VISA_D]:[]),...COMMON,...(EXTRA[a.route]||[]),...(isBusiness(a)?FIRM:[])].map(t=>({t,g:PERMIT,s:0,...(isBusiness(a)&&t===COMMON[2]?{n:'Rental contract'}:{})})),
 ...(a.route==='nomad'?[]:a.form==='company'?COMPANY.map(t=>({t,g:BIZ,s:0})):[{t:a.form==='sole'?SOLE:UNSURE,g:BIZ,s:0}])];
const val=(k,a)=>k==='route'?ROUTES[a.route]:k==='form'?(a.route==='nomad'?'':FORMS[a.form]):k==='when'&&ISO.test(a.when||'')?longDate(a.when):a[k];
const summary=()=>'New visa and permit enquiry\n'+FIELDS.map(([l,k])=>[l,String(val(k,S.a)||'').replace(/\s+/g,' ').trim()]).filter(x=>x[1]).map(x=>x.join(': ')).join('\n');
let tt;const toast=t=>{$('toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',3500)};
const save=f=>q=q.then(f).then(()=>true,()=>{toast('Not saved. Check your connection and try again.');return false});
const keep=()=>{try{localStorage.setItem('intake-draft',JSON.stringify({step:S.step,big:S.big,a:S.a,eid:S.eid}))}catch{}};
const inp=(k,l,x='')=>`<label for="f-${k}">${l}<input id="f-${k}" data-k="${k}" value="${esc(S.a[k])}" ${x}></label>`;
const pick=(k,l,o,x='')=>`<label for="f-${k}">${l}<select id="f-${k}" data-k="${k}" ${x}><option value="">Choose</option>${o.map(v=>`<option${S.a[k]===v?' selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const groups=(docs,row)=>[PERMIT,BIZ,'Added by lawyer'].map(g=>{const d=docs.map((x,i)=>({...x,i})).filter(x=>x.g===g);return d.length?`<section><h3>${g}</h3><ul>${d.map(row).join('')}</ul></section>`:''}).join('');

const FLD={
 housing:a=>housingFields(a),
 name:a=>inp('name','Full name, as in your passport','required maxlength="120" autocomplete="name"'),
 phone:a=>`<div class="field"><label for="f-num">Phone number</label><div class="phone"><span class="code"><span id="code">${code(a.cc)}</span><select id="f-cc" data-k="cc" aria-label="Country code" required><option value="">Choose a country</option>${PLACES.map(c=>`<option value="${c.id}"${c.id===a.cc?' selected':''}>${esc(c.name)} +${c.dial}</option>`).join('')}</select></span><input id="f-num" data-k="num" value="${esc(a.num)}" required type="tel" autocomplete="tel" maxlength="30"></div></div>`,
 email:a=>inp('email','Email','type="email" autocomplete="email" maxlength="120"'),
 nat:a=>pick('nat','Nationality',COUNTRIES,'required autocomplete="country-name"'),
 city:a=>pick('city','City in Albania',CITIES),
 when:a=>inp('when','Move date',`type="date" min="${today()}"`),
 biz:a=>inp('biz',a.route==='nomad'?'Employer name':'Business name, if you have one','maxlength="120"'),
 activity:a=>inp('activity',a.route==='nomad'?'What is your job?':'What will the business do?','required maxlength="250"'),
 form:a=>`<label for="f-form">Business type<select id="f-form" data-k="form">${Object.entries(FORMS).map(([k,v])=>`<option value="${k}"${a.form===k?' selected':''}>${v}</option>`).join('')}</select></label>`,
 route:a=>`<label for="f-route">Permit<select id="f-route" data-k="route">${Object.entries(ROUTES).map(([k,v])=>`<option value="${k}"${a.route===k?' selected':''}>${v}</option>`).join('')}</select></label>`};
function sharePreference(settings=false){
 const description=settings
  ? '<span>Real estate enquiries<small id="sharing-note">Allow Vlora’s real estate team to receive my contact details and housing preferences.</small></span>'
  : '<span>I agree to share my contact details and housing preferences with Vlora’s real estate team. (Optional)</span>';
 const input=`<input type="checkbox" id="share-home" ${settings?'role="switch" aria-describedby="sharing-note"':''} ${S.a.shareHome?'checked':''}>`;
 return `<label class="${settings?'setting':'tick housing-consent'}" for="share-home">${settings?description+input:input+description}</label>`;
}

const housingOptions=['I have accommodation','Looking to rent','Looking to buy','Still deciding'];
const seeking=a=>housingOptions.slice(1,3).includes(a.housing);
const renting=a=>a.housing===housingOptions[1];
const housingFields=a=>pick('housing','Have you arranged accommodation in Albania?',housingOptions)+
 (seeking(a)?`<div class="row">${inp('budget',renting(a)?'Monthly budget (€)':'Purchase budget (€)','type="number" min="1" max="999999999"')}${pick('beds','Minimum bedrooms',['1','2','3','4','5'])}</div>`:'');
const findHome=d=>d.t===COMMON[2]&&S.a.housing!==housingOptions[0]&&!d.s&&!uploads[d.g+d.t]?
 ' <a class="find-home" href="/dashboard/properties">Find a property →</a>':'';
const propertySite='https://vloralegaladvice.com';
const catalog=new Map();
let loading=false,failed=false,loaded=false,filter='Matches',limit=6;
const currentClient=()=>cases?.find(c=>c.id===S.eid);
const CLIENT_STATUS=['Pending','Received','Approved'];
const clientDocs=()=>{
 const saved=currentClient()?.docs||[],docs=list(S.a);
 return [...docs.map(d=>({...d,s:saved.find(x=>x.g===d.g&&x.t===d.t)?.s||0})),...saved.filter(x=>x.g==='Added by lawyer')];
};
const statusIcon=d=>`<svg class="s${d.s}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${d.s===2?'<path d="M7.5 12.5l3 3 6-6.5"/>':''}</svg>`;
const preferences=()=>view()==='firm'?cur():S.a;
const propertyRecord=()=>view()==='firm'?cur():currentClient();
const normalizeCity=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/vlore/g,'vlora');
function matches(p,a){
 if(seeking(a)){
  if(p.status.slug!==(renting(a)?'for-rent':'for-sale'))return false;
  if(a.budget&&(!p.price_eur||+p.price_eur>+a.budget))return false;
  if(a.beds&&!(p.bedrooms>=+a.beds))return false;
 }
 return !a.city||a.city===CITIES[0]||a.city==='Another place'||normalizeCity((p.area?.label||'')+' '+(p.address||'')).includes(normalizeCity(a.city));
}
function shortlistReady(){
 const record=currentClient();
 if(view()==='firm'||!record)return false;
 const pinned=[...(record.saved||[]),...(record.recommended||[])];
 return pinned.every(id=>catalog.has(id))&&[...catalog.values()].filter(p=>matches(p,S.a)).length>=4;
}
async function loadCatalog(){
 if(loading||loaded)return;
 loading=true;failed=false;
 const page=async n=>{
  const r=await fetch(propertySite+'/wp-json/vlora/v1/properties?per_page=24&page='+n,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error();
  const data=await r.json();
  return data;
 };
 const add=data=>{
  for(const p of data.properties){
   if(!Number.isInteger(p.id)||!p.url?.startsWith(propertySite+'/property/')||!['for-rent','for-sale'].includes(p.status?.slug))continue;
   if(['land','commercial','industrial','store'].includes(p.type?.slug))continue;
   catalog.set(String(p.id),p);
  }
 };
 try{
  const first=await page(1);
  catalog.clear();add(first);refreshListings();
  for(let n=2;n<=first.pagination.pages;n+=3){
   if(shortlistReady())return;
   const batch=await Promise.allSettled([n,n+1,n+2].filter(i=>i<=first.pagination.pages).map(page));
   for(const result of batch)if(result.status==='fulfilled')add(result.value);else failed=true;
   refreshListings();
  }
  loaded=!failed;
 }catch{failed=true}finally{loading=false;refreshListings()}
}
function housingPanel(a,staff=false){
 const c=propertyRecord(),status=c?.housingStatus||'';
 return `<section class="stack housing">
 ${staff?`<h3>Properties</h3><label>Property status<select id="housing-status">${['','Searching','Viewing scheduled','Offer made','Accommodation arranged'].map(s=>`<option value="${s}"${s===status?' selected':''}>${s||'Choose'}</option>`).join('')}</select></label>`:
 `<div class="search-summary"><strong>${esc([a.housing,a.city,seeking(a)&&a.budget?(renting(a)?'Up to €'+a.budget+'/month':'Up to €'+a.budget):'',seeking(a)&&a.beds?a.beds+'+ bedrooms':''].filter(Boolean).join(' · ')||'Housing preferences')}</strong>
 ${status?`<span>${esc(status)}</span>`:''}<a href="/dashboard/profile">Edit preferences</a></div>`}
 <div id="listings">Loading properties…</div>
 <a target="_blank" rel="noopener" href="${propertySite}/properties/">Browse all properties on Vlora Legal ↗</a></section>`;
}
function refreshListings(){
 const el=$('listings');if(!el)return;
 const c=propertyRecord(),staff=view()==='firm',saved=c?.saved||[],recommended=c?.recommended||[];
 const selected=staff?recommended:saved;
 const ids=filter==='Saved'?saved:filter==='Recommended'?recommended:null;
 const results=[...catalog.values()].filter(p=>ids?ids.includes(String(p.id)):(staff&&filter==='All')||matches(p,preferences()));
 const items=!staff&&filter==='Matches'?results.slice(0,4):results;
 const focus=el.contains(document.activeElement)?document.activeElement.id:'';
 el.innerHTML=`<div class="filters">${['Matches',...(staff?['All']:[]),'Saved','Recommended'].map(k=>`<button type="button" class="small" id="filter-${k}" data-act="filter" data-v="${k}" aria-pressed="${filter===k}">${k}${k==='Saved'?' ('+saved.length+')':k==='Recommended'?' ('+recommended.length+')':''}</button>`).join('')}</div>
 ${failed?'<p>Some listings could not load. <button class="plain" data-act="retry">Retry</button></p>':''}
 ${!items.length?`<p role="status">${loading?'Loading properties…':filter==='Saved'?'No saved properties available.':filter==='Recommended'?'No recommendations available.':'No matching properties. Try changing your preferences.'}</p>`:''}
 <div class="property-grid">${items.slice(0,limit).map(p=>{
 const id=String(p.id),on=selected.includes(id),title=esc(p.title);
 const message=staff?'Hi '+c.name+', here is a property we recommend. '+p.url:'Hello, I’m interested in '+p.property_id+'. Is it available? '+p.url;
 return `<article class="property">
 <a target="_blank" rel="noopener" href="${esc(p.url)}">${p.cover?.url?.startsWith(propertySite+'/')?`<img src="${esc(p.cover.url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<span>${esc(p.status.label)}</span><h3>${title}</h3></a>
 <p>${esc(p.address||p.area?.label)}${p.bedrooms?' · '+Number(p.bedrooms)+' bed':''}</p><strong>${esc(p.price?.display||'Price on request')}</strong>
 <div class="acts"><button id="property-${id}" class="small" data-act="property" data-v="${id}" aria-pressed="${on}" ${c?'':'disabled'}>${staff?(on?'Recommended':'Recommend'):(on?'Saved':'Save')}</button>
 <a class="small btn main" target="_blank" rel="noopener" href="${esc(wa(staff?c.phone:firm||'355695149265',message))}">${staff?'Share':'Enquire'} on WhatsApp</a></div></article>`;
 }).join('')}</div>
 ${items.length>limit?'<button type="button" data-act="more">Show more</button>':''}`;
 if(focus)$(focus)?.focus({preventScroll:true});
}
const tabs=(label,items)=>`<nav class="tabs" aria-label="${label}">${items.map(([k,h,t])=>`<a href="${h}"${section()===k?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
const clientNav=()=>tabs('Dashboard',[['home','/dashboard','Overview'],['documents','/dashboard/documents','Documents'],['properties','/dashboard/properties','Properties'],['profile','/dashboard/profile','Profile'],['settings','/dashboard/settings','Settings']]);
const size=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1)+' MB';
function profile(){
 const a=S.a,keys=['route','name','phone','email','nat','city','when','housing',...(a.route==='nomad'?[]:['form']),'biz','activity'];
 return clientNav()+`<form class="stack">${keys.map(k=>FLD[k](a)).join('')}<button class="main">Save</button></form>`;
}
function clientSettings(){
 return clientNav()+`<section class="preferences" aria-label="Privacy and security">
 ${sharePreference(true)}
 <section class="settings-info"><h3>Data requests</h3>${$('page-requests').innerHTML}</section>
 </section>`;
}
function documents(){
 const a=S.a;
 return clientNav()+`<div class="stack"><p class="mute">You can upload PDF, JPG or PNG files of up to 10 MB each. Files are saved only in this browser and are not sent to us.</p>
 <ul class="rows">${clientDocs().map((d,i)=>{const k=d.g+d.t,f=uploads[k];return `<li class="item"><span>${esc(documentName(d))}<b class="s${d.s}">${CLIENT_STATUS[d.s]}</b>${documentNote(d)}${findHome(d)}${f?`<small>${esc(f.name)}, ${size(f.size)}</small>`:''}</span><span class="acts">${f?`<button type="button" class="small" data-act="viewf" data-v="${esc(k)}" aria-label="View ${esc(documentName(d))}">View</button><button type="button" class="small" data-act="delf" data-v="${esc(k)}" aria-label="Remove ${esc(documentName(d))}">Remove</button>`:`<label class="btn small up">Upload<input type="file" id="u${i}" data-up="${esc(k)}" accept=".pdf,.jpg,.jpeg,.png" aria-label="Upload ${esc(documentName(d))}"></label>`}</span></li>`}).join('')}</ul></div>`;
}
function client(){
 const a=S.a,bar=`<div class="bar" role="img" aria-label="Step ${S.step+1} of 3"><i style="width:${(S.step+1)/3*100}%"></i></div>`;
 const back='<button type="button" data-act="back">Back</button>';
 const p=(act,v,on,b,s)=>`<button type="button" class="pick" data-act="${act}" data-v="${v}" aria-pressed="${on}"><b>${b}</b><span>${s}</span></button>`;
 if(S.step===0)return `<div class="stack">${bar}<h2>Why are you moving?</h2>
 ${p('big','nomad',S.big==='nomad','Digital nomad','I work online for an employer outside Albania.')}
 ${p('big','business',S.big==='business','Business','I want to run or invest in a business in Albania.')}
 ${S.big==='business'?`<h3>Which is closer?</h3>${p('route','self',a.route==='self','I will work for myself','Self-employed permit')}${p('route','investor',a.route==='investor','I am investing in a business','Investor permit')}`:''}
 <p class="mute">We will confirm the right permit before we send your application.</p>
 <div><label class="tick"><input id="privacy-read" type="checkbox" ${a.privacyRead?'checked':''}><span>I have read and understood the Privacy Policy.</span></label><a class="plain policy" href="/privacy">Privacy Policy</a></div>
 ${a.route?`<button type="button" class="main" data-act="next" ${a.privacyRead?'':'disabled'}>Next</button>`:''}</div>`;
 if(S.step===1)return `<form class="stack">${bar}<h2>About you</h2><p>We collect this information to assess your application and personalise your checklist.</p><p class="mute">Please use fictional details in this prototype.</p>
 ${FLD.name(a)}
 ${FLD.phone(a)}
 ${FLD.email(a)}
 ${FLD.nat(a)}
 ${FLD.city(a)}
 ${FLD.when(a)}
 ${housingFields(a)}
 ${seeking(a)?sharePreference():''}
 <p class="mute">Don't enter your passport number here.</p>
 <div class="row">${back}<button class="main">Next</button></div></form>`;
 if(S.step===2)return `<form class="stack">${bar}<h2>${a.route==='nomad'?'About your work':'About your business'}</h2>
 ${a.route==='nomad'?'':FLD.form(a)}
 ${FLD.biz(a)}
 ${FLD.activity(a)}
 <div class="row">${back}<button class="main">Show my documents</button></div></form>`;
 if(section()==='profile')return profile();
 if(section()==='settings')return clientSettings();
 if(section()==='properties')return clientNav()+housingPanel(a);
 if(section()==='documents')return documents();
 const docs=clientDocs(),approved=docs.filter(d=>d.s===2).length;
 const stage=cases?.find(x=>x.id===S.eid)?.stage||0;
 const steps=[
 ['Your details',true,`<p>Check your contact details, move date and ${a.route==='nomad'?'work':'business'} information. Use “Edit details” below to make changes.</p><dl class="details">${FIELDS.filter(([,k])=>val(k,a)).map(([l,k])=>`<div><dt>${{route:'Permit',phone:'Phone number',when:'Move date',...(a.route==='nomad'?{biz:'Employer',activity:'Job description'}:{activity:'Business description'})}[k]||l}</dt><dd>${esc(val(k,a))}</dd></div>`).join('')}</dl><p><a href="/dashboard/profile">Edit details</a></p>`],
 ['Your documents',approved===docs.length,`<p>${approved} of ${docs.length} documents are approved.</p>
 <ul>${docs.map(d=>`<li class="status">${statusIcon(d)}<span>${esc(documentName(d))}${documentNote(d)}${findHome(d)}</span><b class="s${d.s}">${CLIENT_STATUS[d.s]}</b></li>`).join('')}</ul>
 <p class="mute">This list is based on the official <a href="https://e-albania.al/assets/services/DPPSH/15146_LU_Documets.pdf">e-Albania permit list</a>${a.route!=='nomad'&&a.form==='company'?' and the <a href="https://qkb.gov.al/?p=12920">QKB company list</a>':''}, checked on 1 January 2027. Documents from outside Albania may need a certified Albanian translation.</p>`],
 ['Decision',stage>=5,'<p>The authorities decide on your application.</p>']];
 const open=steps.findIndex(x=>!x[1]),now=open===2&&stage<3?-1:open;
 const at=S.at??(now<0?steps.length-1:now);
 const state=i=>steps[i][1]?'Done':i===now?'In progress':'Not started';
 return clientNav()+`<div class="stack"><h2>Your progress</h2>
 <ol class="steps">${['Details','Documents','Decision'].map((t,i)=>`<li><button type="button" id="s${i}" data-act="step" data-v="${i}" class="${steps[i][1]?'done':i===now?'now':''}"${i===at?' aria-current="step"':''}>${t}</button></li>`).join('')}</ol>
 <section class="step"><small>Step ${at+1} of ${steps.length}: ${state(at)}</small><h3>${steps[at][0]}</h3>${steps[at][2]}</section>
 <div class="row">${at?`<button type="button" data-act="step" data-v="${at-1}">Previous</button>`:''}${at<steps.length-1?`<button type="button" class="main" data-act="step" data-v="${at+1}">Next</button>`:''}</div></div>`;
}
const left=c=>(c.docs||[]).filter(d=>!d.s).length;
const adminNav=()=>tabs('Admin',[['home','/admin','Home'],['entries','/admin/entries','Entries'],['settings','/admin/settings','Settings']]);
const entryRows=a=>`<div class="cases">${a.map(x=>`<button type="button" class="case" data-act="open" data-v="${esc(x.id)}"><b>${esc(x.name)}<i style="font-style:normal">${left(x)?left(x)+' missing':'All in'}</i></b><span>${esc(ROUTES[x.route]||'Route not set')}, ${esc((STAGES[x.stage]||STAGES[0])[0].toLowerCase())}</span></button>`).join('')}</div>`;
const homeView=()=>{const open=cases.filter(left).length;return `<div class="stack"><h2>Overview</h2>
 <dl class="stats"><div><dt>Entries</dt><dd>${cases.length}</dd></div><div><dt>Missing documents</dt><dd>${open}</dd></div><div><dt>Documents complete</dt><dd>${cases.length-open}</dd></div></dl>
 <h3>Latest entries</h3>${cases.length?entryRows(cases.slice(0,5))+'<p><a href="/admin/entries">View all entries</a></p>':'<p class="mute">No entries yet.</p>'}</div>`};
const settingsView=()=>`<div class="stack"><h2>Settings</h2><div class="box"><label for="firm">Law firm's WhatsApp number<input id="firm" type="tel" value="${esc(firm)}" placeholder="+355 …"></label><p class="mute">Clients' answers open in a chat with this number.</p><button type="button" data-act="firm">Save number</button></div>
 <details class="box"><summary>Staff permissions</summary>
 <p>Manage who can access client information and documents.</p>
 <p class="mute">These roles do not control access in this preview.</p>
 <label>Example role<select id="sample-role"><option>Legal team</option><option>Real estate team</option></select></label>
 <p id="sample-access" role="status">Assigned cases and supporting documents</p></details>
 <details class="box"><summary>Activity log</summary><p>Review account activity and changes to client records.</p>
 <p class="mute">These are sample events because this prototype does not record activity.</p>
 <ul><li>10:15 · Legal team updated a case stage</li><li>09:30 · Staff member signed in</li></ul></details></div>`;
function firmView(){
 if(section()==='settings'&&!dbErr)return settingsView();
 if(dbErr)return `<div class="stack"><h2>Entries</h2><p>${esc(dbErr)}</p></div>`;
 if(!cases)return '<p>Loading entries…</p>';
 if(section()==='home')return homeView();
 const c=cases.find(x=>x.id===S.open);
 if(!c)return `<div class="stack"><h2>${cases.length?'Entries ('+cases.length+')':'No entries yet'}</h2>
 ${cases.length?entryRows(cases):'<p>Forms sent from this browser will show here.</p>'}
 <p class="mute">This list is saved in this browser only.</p>

 </div>`;
 const st=STAGES[c.stage]||STAGES[0],miss=(c.docs||[]).filter(d=>!d.s);
 let due='';if(/^\d{4}-\d\d-\d\d$/.test(c.filed||'')){const [y,m,d]=c.filed.split('-').map(Number);due=new Date(y,m-1,d+84).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}
 const msg=`Hello ${c.name}, for your ${(ROUTES[c.route]||'').toLowerCase()} case in Albania we still need:\n\n${miss.map(d=>'- '+documentName(d)).join('\n')}\n\nPlease reply here if you have a question.`;
 return `<div class="stack"><div><button type="button" class="plain" data-act="close">All entries</button></div><div><h2>${esc(c.name)}</h2><p class="mute">${FIELDS.filter(([,k])=>k!=='name'&&val(k,c)).map(([l,k])=>l+': '+esc(val(k,c))).join('<br>')}</p></div>
 <div class="box"><label for="stage">Stage<select id="stage">${STAGES.map((s,i)=>`<option value="${i}"${i===c.stage?' selected':''}>${s[0]}</option>`).join('')}</select></label><p>${st[1]}</p>
 ${c.stage>=3?`<label for="filed">Date sent online<input type="date" id="filed" value="${esc(c.filed)}"></label>${due?`<p>The official limit is 12 weeks, which ends on <b>${due}</b>.</p>`:''}`:''}</div>
 ${miss.length?`<a class="btn main" target="_blank" rel="noopener" href="${esc(wa(c.phone,msg))}">Remind on WhatsApp: ${miss.length} missing</a>`:'<p><b>Every document is in.</b></p>'}
 ${groups(c.docs||[],d=>`<li class="doc"><span>${esc(documentName(d))}</span><select aria-label="Status of ${esc(documentName(d))}" id="d${d.i}" data-doc="${d.i}">${STATUS.map((s,i)=>`<option value="${i}"${i===d.s?' selected':''}>${s}</option>`).join('')}</select></li>`)}
 <div class="box"><label for="newdoc">Add a document<input id="newdoc" maxlength="200"></label><button type="button" data-act="adddoc">Add to list</button></div>
 ${housingPanel(c,true)}
 <label for="note">Notes<textarea id="note" maxlength="3000">${esc(c.note)}</textarea></label>
 <button type="button" data-act="del">${S.sure?'Tap again to delete for good':'Delete client'}</button></div>`;
}
// A house for the main site, an arrow for pages inside the portal.
function setBack(href,label){
 const b=$('back');b.href=href;b.title=label;b.setAttribute('aria-label',label);
 b.querySelector('path').setAttribute('d',href.startsWith('http')?'M3 11l9-8 9 8M5.5 9v11h4.5v-6h4v6h4.5V9':'M20 12H4M11 5l-7 7 7 7');
}
// The form lives at / and the finished checklist at /dashboard.
function draw(){
 const page=$('page-'+location.pathname.slice(1).replace(/\/$/,''));
 if(page instanceof HTMLTemplateElement){
  const dashboard=S.step===3;
  $('head').textContent=page.dataset.title;
  document.title=page.dataset.title+' | Vlora Legal';
  $('sub').textContent='';
  setBack(dashboard?'/dashboard/settings':'/',dashboard?'Back to Settings':'Back to portal');
  app.replaceChildren(page.content.cloneNode(true));
  document.documentElement.classList.remove('wait');
  return;
 }
 const v=view();if(v==='client'){const to=S.step===3?'/dashboard':'/',there=S.step===3?/^\/dashboard(\/(profile|documents|properties|settings))?\/?$/.test(location.pathname):location.pathname==='/';if(!there)history[S.step===3&&moved?'pushState':'replaceState'](null,'',to)}moved=false;if(v==='firm')markStaff();$('staff').hidden=v==='firm'||!isStaff();v==='firm'?setBack('/','View Portal'):setBack('https://vloralegaladvice.com/','Back to Main Site');if(v==='firm'){$('head').textContent='Admin';$('sub').textContent='See and manage client entries.'}else{const d=S.step===3;$('head').textContent=d?{profile:'My Profile',documents:'Documents',properties:'Properties',settings:'Settings'}[section()]||'Dashboard':'Albania Visa & Permit Checklist';$('sub').textContent=d?ROUTES[S.a.route]+' permit':'Find the documents you need for your move and business setup.'}app.innerHTML=v==='firm'?adminNav()+firmView():client();if($('listings')){refreshListings();if(!failed&&!shortlistReady())loadCatalog()}pending=false;document.documentElement.classList.remove('wait')}
const soft=()=>{const e=document.activeElement;if(app.contains(e)&&/INPUT|TEXTAREA|SELECT/.test(e.tagName))pending=true;else draw()};
const go=()=>{draw();scrollTo(0,0)};
const patch=(c,o)=>{Object.assign(c,o);return save(()=>db.doc('cases/'+c.id).update(o))};
const saveEntry=()=>{if(!db)return;const docs=list(S.a),old=S.eid&&cases?.find(x=>x.id===S.eid);
 if(old){const same=docs.every(d=>(old.docs||[]).some(x=>x.g===d.g&&x.t===d.t));
  const merged=[...docs.map(d=>({...d,s:(old.docs||[]).find(x=>x.g===d.g&&x.t===d.t)?.s||0})),...(old.docs||[]).filter(x=>x.g==='Added by lawyer')];
  return save(()=>db.doc('cases/'+old.id).update({...S.a,...(same?{}:{docs:merged})}))}
 S.eid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);keep();
 return save(()=>db.doc('cases/'+S.eid).set({...S.a,stage:0,docs,filed:'',note:'',created:Date.now()}))};
const upload=async(k,file)=>{if(!file)return;
 if(!['application/pdf','image/jpeg','image/png'].includes(file.type)){toast('Use a PDF, JPG or PNG file.');draw();return}
 if(file.size>10485760){toast('That file is over 10 MB.');draw();return}
 const f={name:file.name,size:file.size,blob:file};
 try{await files.put(k,f);uploads[k]=f;toast('File saved in this browser')}catch{toast('Could not save the file. Try again.')}draw()};
const cur=()=>cases?.find(x=>x.id===S.open);
const fixPhone=()=>{splitPhone(S.a);$('f-num').value=S.a.num;$('f-cc').value=S.a.cc;$('code').textContent=code(S.a.cc);S.a.phone=fullPhone(S.a);keep()};

app.addEventListener('submit',e=>{e.preventDefault();
 if(S.step===1||S.step===3){const f=$('f-num'),n=digits(S.a.phone).length;if(n<8||n>15){f.setCustomValidity('Check the phone number');f.reportValidity();return}}
 if(S.step===3){keep();saveEntry();toast('Saved');return}
 S.step++;moved=true;keep();if(S.step===3)saveEntry();go()});
app.addEventListener('input',e=>{const t=e.target;if(t.dataset.k){S.a[t.dataset.k]=t.value;t.setCustomValidity('');if(t.id==='f-num'||t.id==='f-cc'){if(t.id==='f-num'&&e.inputType!=='insertText')fixPhone();$('code').textContent=code(S.a.cc);S.a.phone=fullPhone(S.a)}keep()}});
app.addEventListener('change',e=>{const t=e.target,c=cur();
 if(t.id==='privacy-read'){
  S.a.privacyRead=t.checked;keep();
  const next=app.querySelector('[data-act="next"]');if(next)next.disabled=!t.checked;
 }
 else if(t.id==='share-home'){
  S.a.shareHome=t.checked;keep();
  const record=currentClient();if(record)patch(record,{shareHome:t.checked});
 }
 else if(t.id==='f-num')fixPhone();
 else if(t.id==='sample-role')$('sample-access').textContent=t.selectedIndex?'Housing preferences and contact details with consent only':'Assigned cases and supporting documents';
 else if(t.id==='f-housing'){
  S.a.housing=t.value;if(!seeking(S.a))S.a.shareHome=false;S.a.budget='';S.a.beds='';keep();draw();$('f-housing').focus()
 }
 else if(c&&t.id==='housing-status')patch(c,{housingStatus:t.value});
 else if(t.id==='f-route'){S.big=S.a.route==='nomad'?'nomad':'business';keep();draw();$('f-route').focus()}
 else if(t.dataset.up)upload(t.dataset.up,t.files[0]);
 else if(c&&t.id==='stage'){patch(c,{stage:+t.value});draw();$('stage').focus()}
 else if(c&&t.id==='filed'){patch(c,{filed:t.value});draw()}
 else if(c&&t.id==='note')patch(c,{note:t.value});
 else if(c&&t.dataset.doc){const i=+t.dataset.doc;patch(c,{docs:c.docs.map((d,j)=>({...d,s:j===i?+t.value:d.s}))});draw();$('d'+i)?.focus()}});
app.addEventListener('focusout',()=>setTimeout(()=>{if(pending)soft()},150));
app.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const v=b.dataset.v,c=cur();
 switch(b.dataset.act){
 case'filter':filter=v;limit=6;refreshListings();break;
 case'more':limit+=6;refreshListings();break;
 case'retry':loadCatalog();break;
 case'property':{
  const record=propertyRecord();if(!record||!catalog.has(v))break;
  const key=view()==='firm'?'recommended':'saved',ids=record[key]||[];
  const next=ids.includes(v)?ids.filter(id=>id!==v):[...ids,v];
  if(await patch(record,{[key]:next}))$(b.id)?.focus({preventScroll:true});
  break;
 }
 case'big':S.big=v;S.a.route=v==='nomad'?'nomad':(S.a.route==='nomad'?'':S.a.route);keep();draw();break;
 case'route':S.a.route=v;keep();draw();break;
 case'next':S.step=1;keep();go();break;
 case'back':S.step--;keep();go();break;
 case'step':S.at=+v;draw();$('s'+v)?.focus();break;
 case'viewf':{const u=URL.createObjectURL(uploads[v].blob);open(u,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(u),60000);break}
 case'delf':if(confirm('Remove this file?'))try{await files.del(v);delete uploads[v];draw();toast('File removed')}catch{toast('Could not remove the file. Try again.')}break;
 case'firm':{const n=$('firm').value.trim();if(await save(()=>db.doc('settings/firm').set({phone:n}))){firm=n;toast('Number saved')}break}
 case'open':filter='Matches';limit=6;S.open=v;if(section()!=='entries')history.pushState(null,'','/admin/entries');S.sure=false;go();break;
 case'close':S.open=null;S.sure=false;go();break;
 case'adddoc':{const t=$('newdoc').value.trim();if(t&&c){patch(c,{docs:[...c.docs,{t,g:'Added by lawyer',s:0}]});draw()}break}
 case'del':if(!S.sure){S.sure=true;b.textContent='Tap again to delete for good'}else if(c&&await save(()=>db.doc('cases/'+c.id).delete())){cases=cases.filter(x=>x.id!==c.id);S.open=null;S.sure=false;toast('Client deleted');go()}break;
 }});
addEventListener('popstate',()=>{if(location.pathname==='/'&&S.step===3)S.step=2;go()});
// Switch admin and dashboard pages without reloading, so nothing flickers.
document.addEventListener('click',e=>{const l=e.target.closest('a[href^="/admin"],a[href^="/dashboard"]');
 if(!l||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();const tab=l.closest('.tabs');
 if(l.pathname!==location.pathname)history.pushState(null,'',l.pathname);
 filter='Matches';limit=6;S.open=null;S.sure=false;S.at=null;go();if(tab&&e.detail===0)app.querySelector('.tabs [aria-current]')?.focus()});

async function connect(){
 const slow=setTimeout(()=>{if(!cases){dbErr='The client list did not load. Reload the page to try again.';if(view()==='firm')soft()}},10000);
 db=openStore();
 if(!db){clearTimeout(slow);dbErr='This browser is blocking saved data, so the client list cannot open. The visa checklist still works.';if(view()==='firm')soft();return}
 db.doc('settings/firm').onSnapshot(s=>{firm=s.exists?String(s.data().phone||''):'';soft()},()=>{});
 db.collection('cases').onSnapshot(s=>{clearTimeout(slow);dbErr='';cases=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.created||0)-(a.created||0));soft()},()=>{clearTimeout(slow);cases=null;dbErr='Only the law firm can open the client list.';soft()});
}
const start=d=>{if(d?.S)S={...S,...d.S};else try{const o=JSON.parse(localStorage.getItem('intake-draft'));if(o?.a)S={...S,...o,a:{...blank(),...o.a}}}catch{}
 // Drop saved answers that the dropdowns and date picker cannot show.
 const a=S.a;if(!COUNTRIES.includes(a.nat))a.nat='';if(!CITIES.includes(a.city))a.city='';if(!ISO.test(a.when)||a.when<today())a.when='';
 if(a.phone&&!a.cc){a.num=a.phone;splitPhone(a);a.phone=fullPhone(a)}
 if(S.step>1&&(!a.nat||!a.phone))S.step=1;
 draw();connect();files.all().then(f=>{uploads=f;if(section()==='documents')soft()},()=>{})};
start();
