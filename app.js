import {openStore,isStaff,markStaff} from './store.js';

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
const COMPANY=['Application form','Passport or ID of the person applying','Passport or ID of each founder and the administrator','Authorisation letter, if someone else files for you','Company statute and founding deed'];
const STAGES=[
 ['Initial review','Check the answers and confirm the permit route.'],
 ['Agreement','Client signs the engagement letter and agrees the fee.'],
 ['Documents','Collect and approve everything on the list.'],
 ['Sent online','If something is wrong, the migration officer writes within 5 days. You then have up to 30 days to send it again.'],
 ['Papers posted','After the acceptance email, post within 7 days: two photos, fee payment slip, passport copy and the signed form with photo.'],
 ['Decided','Record the result. Note the permit end date below so the renewal is not missed.']];
const STATUS=['Missing','Received','Approved'];
const FIELDS=[['Route','route'],['Name','name'],['WhatsApp','phone'],['Email','email'],['Nationality','nat'],['City in Albania','city'],['Planned move','when'],['Business type','form'],['Business name','biz'],['What it does','activity']];
const blank=()=>({route:'',name:'',cc:'',num:'',phone:'',email:'',nat:'',city:'',when:'',form:'unsure',biz:'',activity:''});
let S={step:0,big:'',a:blank(),have:{},ok:false,open:null,add:false,paste:'',sure:false};
let db=null,cases=null,firm='',dbErr='',pending=false,q=Promise.resolve();
const view=()=>location.hash==='#firm'?'firm':'client';
const digits=p=>String(p||'').replace(/\D/g,'').replace(/^00/,'');
const wa=(p,t)=>'https://wa.me/'+digits(p)+'?text='+encodeURIComponent(t);
const list=a=>[...[...COMMON,...(EXTRA[a.route]||[])].map(t=>({t,g:PERMIT,s:0})),
 ...(a.route==='nomad'?[]:a.form==='company'?COMPANY.map(t=>({t,g:BIZ,s:0})):[{t:a.form==='sole'?'Sole trader papers: your lawyer will confirm the list':'Business type: your lawyer will confirm it, then the list',g:BIZ,s:0}])];
const val=(k,a)=>k==='route'?ROUTES[a.route]:k==='form'?(a.route==='nomad'?'':FORMS[a.form]):k==='when'&&ISO.test(a.when||'')?longDate(a.when):a[k];
const summary=()=>'New visa and permit enquiry\n'+FIELDS.map(([l,k])=>[l,String(val(k,S.a)||'').replace(/\s+/g,' ').trim()]).filter(x=>x[1]).map(x=>x.join(': ')).join('\n')+'\nAlready have: '+list(S.a).filter(d=>S.have[d.g+d.t]).length+' of '+list(S.a).length+' documents';
const parse=t=>{const a=blank();for(const [l,k] of FIELDS){const m=t.split('\n').find(x=>x.trim().toLowerCase().startsWith(l.toLowerCase()+':'));if(!m)continue;const v=m.trim().slice(l.length+1).trim().slice(0,300);
 if(k==='route')a.route=Object.keys(ROUTES).find(r=>ROUTES[r].toLowerCase()===v.toLowerCase())||'';else if(k==='form')a.form=Object.keys(FORMS).find(r=>FORMS[r].toLowerCase()===v.toLowerCase())||'unsure';else a[k]=v}return a};
let tt;const toast=t=>{$('toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',3500)};
const save=f=>q=q.then(f).then(()=>true,()=>{toast('Not saved. Check your connection and try again.');return false});
const keep=()=>{try{localStorage.setItem('intake-draft',JSON.stringify({step:S.step,big:S.big,a:S.a,have:S.have}))}catch{}};
const inp=(k,l,x='')=>`<label for="f-${k}">${l}<input id="f-${k}" data-k="${k}" value="${esc(S.a[k])}" ${x}></label>`;
const pick=(k,l,o,x='')=>`<label for="f-${k}">${l}<select id="f-${k}" data-k="${k}" ${x}><option value="">Choose</option>${o.map(v=>`<option${S.a[k]===v?' selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const groups=(docs,row)=>[PERMIT,BIZ,'Added by lawyer'].map(g=>{const d=docs.map((x,i)=>({...x,i})).filter(x=>x.g===g);return d.length?`<section><h3>${g}</h3><ul>${d.map(row).join('')}</ul></section>`:''}).join('');

function client(){
 const a=S.a,bar=`<div class="bar" role="img" aria-label="Step ${S.step+1} of 4"><i style="width:${(S.step+1)*25}%"></i></div>`;
 const back='<button type="button" data-act="back">Back</button>';
 const p=(act,v,on,b,s)=>`<button type="button" class="pick" data-act="${act}" data-v="${v}" aria-pressed="${on}"><b>${b}</b><span>${s}</span></button>`;
 if(S.step===0)return `<div class="stack">${bar}<h2>Why are you moving?</h2>
 ${p('big','nomad',S.big==='nomad','Digital nomad','I work online for an employer outside Albania.')}
 ${p('big','business',S.big==='business','Business','I want to run or invest in a business in Albania.')}
 ${S.big==='business'?`<h3>Which is closer?</h3>${p('route','self',a.route==='self','I will work for myself','Self-employed permit')}${p('route','investor',a.route==='investor','I am investing in a business','Investor permit')}`:''}
 <p class="mute">Your lawyer confirms the right permit before anything is sent.</p>
 ${a.route?'<button type="button" class="main" data-act="next">Next</button>':''}</div>`;
 if(S.step===1)return `<form class="stack">${bar}<h2>About you</h2>
 ${inp('name','Full name, as in your passport','required maxlength="120" autocomplete="name"')}
 <div class="field"><label for="f-num">Phone number</label><div class="phone"><span class="code"><span id="code">${code(a.cc)}</span><select id="f-cc" data-k="cc" aria-label="Country code" required><option value="">Choose a country</option>${PLACES.map(c=>`<option value="${c.id}"${c.id===a.cc?' selected':''}>${esc(c.name)} +${c.dial}</option>`).join('')}</select></span><input id="f-num" data-k="num" value="${esc(a.num)}" required type="tel" autocomplete="tel" maxlength="30"></div></div>
 ${inp('email','Email','type="email" autocomplete="email" maxlength="120"')}
 ${pick('nat','Nationality',COUNTRIES,'required autocomplete="country-name"')}
 ${pick('city','City in Albania',CITIES)}
 ${inp('when','Move date',`type="date" min="${today()}"`)}
 <p class="mute">Don't enter your passport number here.</p>
 <div class="row">${back}<button class="main">Next</button></div></form>`;
 if(S.step===2)return `<form class="stack">${bar}<h2>${a.route==='nomad'?'About your work':'About your business'}</h2>
 ${a.route==='nomad'?'':`<label for="f-form">Business type<select id="f-form" data-k="form">${Object.entries(FORMS).map(([k,v])=>`<option value="${k}"${a.form===k?' selected':''}>${v}</option>`).join('')}</select></label>`}
 ${inp('biz',a.route==='nomad'?'Employer name':'Business name, if you have one','maxlength="120"')}
 ${inp('activity',a.route==='nomad'?'What is your job?':'What will the business do?','required maxlength="250"')}
 <div class="row">${back}<button class="main">Show my documents</button></div></form>`;
 return `<div class="stack">${bar}<h2>Your document list</h2><p>Tick what you already have. Don't upload anything here; your lawyer will tell you how to send it.</p>
 ${groups(list(a),d=>`<li><label class="tick" for="h${d.i}"><input type="checkbox" id="h${d.i}" data-have="${esc(d.g+d.t)}"${S.have[d.g+d.t]?' checked':''}><span>${esc(d.t)}</span></label></li>`)}
 <p class="mute">Based on the official <a href="https://e-albania.al/assets/services/DPPSH/15146_LU_Documets.pdf">e-Albania permit list</a>${a.route!=='nomad'&&a.form==='company'?' and the <a href="https://qkb.gov.al/?p=12920">QKB company list</a>':''}, checked 1 January 2027. Papers from abroad may need a certified Albanian translation.</p>
 <div class="box"><h3>Send to your lawyer</h3><label class="tick" for="ok"><input type="checkbox" id="ok"${S.ok?' checked':''}><span>The law firm may use these details for my case and message me on WhatsApp.</span></label>
 ${S.ok?`<a class="btn main" target="_blank" rel="noopener" href="${esc(wa(firm,summary()))}">Open WhatsApp</a><button type="button" data-act="copy">Copy my answers</button>${cases&&isStaff()?'<button type="button" data-act="addself">Add to law firm list</button>':''}`:''}</div>
 <div class="row">${back}<button type="button" data-act="reset">Start again</button></div></div>`;
}
const left=c=>(c.docs||[]).filter(d=>!d.s).length;
function firmView(){
 if(dbErr)return `<div class="stack"><h2>Client list</h2><p>${esc(dbErr)}</p></div>`;
 if(!cases)return '<p>Loading clients…</p>';
 const c=cases.find(x=>x.id===S.open);
 if(!c)return `<div class="stack"><h2>${cases.length?cases.length+(cases.length===1?' client':' clients'):'No clients yet'}</h2>
 ${cases.length?`<div class="cases">${cases.map(x=>`<button type="button" class="case" data-act="open" data-v="${esc(x.id)}"><b>${esc(x.name)}<i style="font-style:normal">${left(x)?left(x)+' missing':'All in'}</i></b><span>${esc(ROUTES[x.route]||'Route not set')}, ${esc((STAGES[x.stage]||STAGES[0])[0].toLowerCase())}</span></button>`).join('')}</div>`:'<p>When a client sends their answers on WhatsApp, copy the message and paste it here.</p>'}
 <p class="mute">This list is saved in this browser only.</p>
 <div class="box"><label for="paste">Paste a client's WhatsApp message<textarea id="paste" placeholder="New visa and permit enquiry…">${esc(S.paste)}</textarea></label><button type="button" class="main" data-act="import">Add client</button></div>
 <div class="box"><label for="firm">Law firm's WhatsApp number<input id="firm" type="tel" value="${esc(firm)}" placeholder="+355 …"></label><p class="mute">Clients' answers open in a chat with this number.</p><button type="button" data-act="firm">Save number</button></div></div>`;
 const st=STAGES[c.stage]||STAGES[0],miss=(c.docs||[]).filter(d=>!d.s);
 let due='';if(/^\d{4}-\d\d-\d\d$/.test(c.filed||'')){const [y,m,d]=c.filed.split('-').map(Number);due=new Date(y,m-1,d+84).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}
 const msg=`Hello ${c.name}, for your ${(ROUTES[c.route]||'').toLowerCase()} case in Albania we still need:\n\n${miss.map(d=>'- '+d.t).join('\n')}\n\nPlease reply here if you have a question.`;
 return `<div class="stack"><div><button type="button" class="plain" data-act="close">All clients</button></div><div><h2>${esc(c.name)}</h2><p class="mute">${FIELDS.filter(([,k])=>k!=='name'&&val(k,c)).map(([l,k])=>l+': '+esc(val(k,c))).join('<br>')}</p></div>
 <div class="box"><label for="stage">Stage<select id="stage">${STAGES.map((s,i)=>`<option value="${i}"${i===c.stage?' selected':''}>${s[0]}</option>`).join('')}</select></label><p>${st[1]}</p>
 ${c.stage>=3?`<label for="filed">Date sent online<input type="date" id="filed" value="${esc(c.filed)}"></label>${due?`<p>The official limit is 12 weeks, which ends on <b>${due}</b>.</p>`:''}`:''}</div>
 ${miss.length?`<a class="btn main" target="_blank" rel="noopener" href="${esc(wa(c.phone,msg))}">Remind on WhatsApp: ${miss.length} missing</a>`:'<p><b>Every document is in.</b></p>'}
 ${groups(c.docs||[],d=>`<li class="doc"><span>${esc(d.t)}</span><select aria-label="Status of ${esc(d.t)}" id="d${d.i}" data-doc="${d.i}">${STATUS.map((s,i)=>`<option value="${i}"${i===d.s?' selected':''}>${s}</option>`).join('')}</select></li>`)}
 <div class="box"><label for="newdoc">Add a document<input id="newdoc" maxlength="200"></label><button type="button" data-act="adddoc">Add to list</button></div>
 <label for="note">Notes<textarea id="note" maxlength="3000">${esc(c.note)}</textarea></label>
 <button type="button" data-act="del">${S.sure?'Tap again to delete for good':'Delete client'}</button></div>`;
}
function draw(){const v=view();if(v==='firm')markStaff();$('staff').hidden=!isStaff();$('swap').href=v==='firm'?'#client':'#firm';$('swap').textContent=v==='firm'?'Open the visa checklist':'Staff: client list';app.innerHTML=v==='firm'?firmView():client();pending=false}
const soft=()=>{const e=document.activeElement;if(app.contains(e)&&/INPUT|TEXTAREA|SELECT/.test(e.tagName))pending=true;else draw()};
const go=()=>{draw();scrollTo(0,0)};
const patch=(c,o)=>{Object.assign(c,o);return save(()=>db.doc('cases/'+c.id).update(o))};
const addCase=async a=>{const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),o={...a,stage:0,docs:list(a),filed:'',note:'',created:Date.now()};
 if(await save(()=>db.doc('cases/'+id).set(o))){if(!cases.some(x=>x.id===id))cases=[{...o,id},...cases];S.open=id;S.paste='';S.sure=false;toast('Client added');if(view()!=='firm')location.hash='firm';else go()}};
const cur=()=>cases?.find(x=>x.id===S.open);
const fixPhone=()=>{splitPhone(S.a);$('f-num').value=S.a.num;$('f-cc').value=S.a.cc;$('code').textContent=code(S.a.cc);S.a.phone=fullPhone(S.a);keep()};

app.addEventListener('submit',e=>{e.preventDefault();
 if(S.step===1){const f=$('f-num'),n=digits(S.a.phone).length;if(n<8||n>15){f.setCustomValidity('Check the phone number');f.reportValidity();return}}
 S.step++;keep();go()});
app.addEventListener('input',e=>{const t=e.target;if(t.dataset.k){S.a[t.dataset.k]=t.value;t.setCustomValidity('');if(t.id==='f-num'||t.id==='f-cc'){if(t.id==='f-num'&&e.inputType!=='insertText')fixPhone();$('code').textContent=code(S.a.cc);S.a.phone=fullPhone(S.a)}keep()}if(t.id==='paste')S.paste=t.value});
app.addEventListener('change',e=>{const t=e.target,c=cur();
 if(t.id==='f-num')fixPhone();
 else if(t.dataset.have){S.have[t.dataset.have]=t.checked;keep();if(S.ok)draw()}
 else if(t.id==='ok'){S.ok=t.checked;draw();$('ok').focus()}
 else if(c&&t.id==='stage'){patch(c,{stage:+t.value});draw();$('stage').focus()}
 else if(c&&t.id==='filed'){patch(c,{filed:t.value});draw()}
 else if(c&&t.id==='note')patch(c,{note:t.value});
 else if(c&&t.dataset.doc){const i=+t.dataset.doc;patch(c,{docs:c.docs.map((d,j)=>({...d,s:j===i?+t.value:d.s}))});draw();$('d'+i)?.focus()}});
app.addEventListener('focusout',()=>setTimeout(()=>{if(pending)soft()},150));
app.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const v=b.dataset.v,c=cur();
 switch(b.dataset.act){
 case'big':S.big=v;S.a.route=v==='nomad'?'nomad':(S.a.route==='nomad'?'':S.a.route);keep();draw();break;
 case'route':S.a.route=v;keep();draw();break;
 case'next':S.step=1;keep();go();break;
 case'back':S.step--;keep();go();break;
 case'reset':S.step=0;S.big='';S.a=blank();S.have={};S.ok=false;keep();go();break;
 case'copy':try{await navigator.clipboard.writeText(summary());toast('Copied')}catch{toast('Copying is blocked here. Use the WhatsApp button.')}break;
 case'addself':b.disabled=true;await addCase({...S.a});b.disabled=false;break;
 case'import':{const a=parse(S.paste);if(!a.name||!a.route){toast('This message needs a Route line and a Name line.');break}b.disabled=true;await addCase(a);b.disabled=false;break}
 case'firm':{const n=$('firm').value.trim();if(await save(()=>db.doc('settings/firm').set({phone:n}))){firm=n;toast('Number saved')}break}
 case'open':S.open=v;S.sure=false;go();break;
 case'close':S.open=null;S.sure=false;go();break;
 case'adddoc':{const t=$('newdoc').value.trim();if(t&&c){patch(c,{docs:[...c.docs,{t,g:'Added by lawyer',s:0}]});draw()}break}
 case'del':if(!S.sure){S.sure=true;b.textContent='Tap again to delete for good'}else if(c&&await save(()=>db.doc('cases/'+c.id).delete())){cases=cases.filter(x=>x.id!==c.id);S.open=null;S.sure=false;toast('Client deleted');go()}break;
 }});
addEventListener('hashchange',go);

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
 draw();connect()};
start();
