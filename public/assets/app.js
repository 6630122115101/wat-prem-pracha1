
'use strict';
const $=s=>document.querySelector(s);
const app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateNow=()=>{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return `${parts.year}-${parts.month}-${parts.day}`};
const th=d=>d?new Intl.DateTimeFormat('th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(d.length===10?d+'T00:00:00+07:00':d)):'–';
const money=n=>Number(n||0).toLocaleString('th-TH',{minimumFractionDigits:2,maximumFractionDigits:2});
const statuses={pending:'รอพิจารณา',approved:'อนุมัติ',rejected:'ไม่อนุมัติ',cancelled:'ยกเลิก',planned:'เตรียมการ',active:'กำลังดำเนินการ',completed:'เสร็จสิ้น'};
const status=v=>`<span class="status status-${esc(v)}">${esc(statuses[v]||v)}</span>`;
const opt=(value,label)=>({value,label});
const routeHref=r=>'#'+r;
const link=(r,t,c='')=>`<a class="${esc(c)}" href="${esc(routeHref(r))}">${esc(t)}</a>`;
const btn=(t,attrs='',cls='')=>`<button type="button" class="${esc(cls)}" ${attrs}>${esc(t)}</button>`;
const submit=(t='บันทึกข้อมูล')=>`<button type="submit">${esc(t)}</button>`;
const field=(label,name,value='',type='text',required=true,extra='')=>`<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}" ${required?'required':''} ${extra}></label>`;
const area=(label,name,value='',req=false)=>`<label class="full">${esc(label)}<textarea name="${name}" rows="3" ${req?'required':''}>${esc(value)}</textarea></label>`;
const sel=(label,name,options,v='',req=true)=>`<label>${esc(label)}<select name="${name}" ${req?'required':''}>${options.map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(v)?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label>`;
const check=(label,name,on=false,req=false)=>`<label class="check full"><input type="checkbox" name="${name}" ${on?'checked':''} ${req?'required':''}>${esc(label)}</label>`;
const hidden=(name,v)=>`<input type="hidden" name="${name}" value="${esc(v)}">`;
const form=(id,body,button='บันทึกข้อมูล')=>`<form data-form="${id}"><div class="form-grid">${body}</div><div class="button-row">${submit(button)}</div></form>`;
const heading=(t,d='')=>`<div class="page-heading"><h1>${esc(t)}</h1>${d?`<p>${esc(d)}</p>`:''}</div>`;
const panel=(t,s)=>`<section class="panel"><h2>${esc(t)}</h2>${s}</section>`;
const empty=(t='ยังไม่มีข้อมูล')=>`<div class="empty">${esc(t)}</div>`;
const table=(headers,rows)=>rows.length?`<div class="table-wrap"><table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x??''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty();
const plain=rows=>rows.map(r=>r.map(esc));
const metric=(label,n,sub='')=>`<div class="metric"><small>${esc(label)}</small><strong>${esc(n)}</strong><span>${esc(sub)}</span></div>`;
let db,pub,user=null,role=null,settings={temple_name:'วัดเปรมประชา',contact_text:'',signage_message:'ขอแสดงความอาลัยอย่างสุดซึ้ง',signage_seconds:12},notice=null,signTimer=null,signPage=0,signRefresh=null,renderCount=0;
// Email verification state is only kept in memory, never in URLs or storage.
let verificationEmail='';
const otpRequestedAt=new Map();
const emailKey=email=>email.trim().toLowerCase();
const markOtpRequested=email=>otpRequestedAt.set(emailKey(email),Date.now());
let sdk=window.supabase;
async function timedFetch(input,init={}){const controller=new AbortController();const original=init.signal;const abort=()=>controller.abort();if(original?.aborted)controller.abort();else original?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,18000);try{return await fetch(input,{...init,signal:controller.signal})}finally{clearTimeout(timer);original?.removeEventListener('abort',abort)}}
const config=window.TEMPLE_CONFIG||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url||'')&&/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.publishableKey||'')&&!config.publishableKey.includes('REPLACE_ME');
const L=TEMPLE.labels;
let siteContent={hero_title:'',hero_subtitle:'',about_text:'',hero_path:null};
let cmsReady=false;
const getRoute=()=>{let h=location.hash.slice(1)||'home';let [page,q='']=h.split('?');return [page,new URLSearchParams(q)]};
const param=(r,params)=>r+'?'+new URLSearchParams(params).toString();
const go=(r)=>{if(location.hash==='#'+r)return render();location.hash=r;return Promise.resolve()};
const isStaff=()=>role==='staff'||role==='admin';
const roleText=()=>role==='admin'?'ผู้ดูแลระบบ':role==='staff'?'เจ้าหน้าที่':'เจ้าภาพ';
const navItems=[['home','หน้าหลัก'],['about','เกี่ยวกับวัด'],['services','บริการ'],['halls','ศาลา'],['booking','จองศาลา'],['schedule','กำหนดการ'],['news','ข่าวสาร'],['contact','ติดต่อวัด']];
navItems.splice(6,0,['guide',L.help]);
navItems.splice(navItems.length-1,0,['gallery','คลังภาพ']);
const adminItems=[['admin','ภาพรวม'],['admin-bookings','คำขอจอง'],['admin-halls','จัดการศาลา'],['admin-funerals','งานศพ'],['admin-ceremonies','กำหนดการพิธี'],['admin-services','สินค้าและบริการ'],['admin-finance','ค่าใช้จ่าย'],['admin-news','ข่าวประชาสัมพันธ์'],['admin-displays','จอดิจิทัล'],['admin-reports','รายงาน'],['admin-settings','ตั้งค่า'],['admin-audit','ประวัติการใช้งาน']];
adminItems.splice(9,0,['admin-content',L.cms],['admin-publication','ตรวจสอบการเผยแพร่']);
adminItems.splice(7,0,['admin-payment-requests','ตรวจสอบการชำระเงิน'],['admin-payment-config','ตั้งค่ารับเงิน / QR']);
const brand=()=>`<a class="brand" href="#home"><span class="brand-mark lotus-mark" aria-hidden="true">✦</span><span><b>${esc(settings.temple_name)}</b><small>WAT PREM PRACHA</small></span></a>`;
let feedbackTimer=null,operationCount=0;
function feedback(kind,msg){let n=$('#operation-feedback');if(!n){n=document.createElement('div');n.id='operation-feedback';n.setAttribute('role','status');n.setAttribute('aria-live','polite');document.body.append(n)}clearTimeout(feedbackTimer);n.className='operation-feedback '+kind;n.replaceChildren();const t=document.createElement('span');t.textContent=msg;n.append(t);if(kind!=='busy'){const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','ปิดข้อความ');close.addEventListener('click',()=>n.hidden=true);n.append(close);feedbackTimer=setTimeout(()=>n.hidden=true,kind==='error'?12000:6000)}n.hidden=false}
function clearBusy(){const n=$('#operation-feedback');if(n?.classList.contains('busy')&&operationCount===0&&!app.hasAttribute('aria-busy'))n.hidden=true}
function showNotice(kind,msg){notice={kind,msg};const n=$('#notice');if(n){n.className='notice '+kind;n.textContent=msg;notice=null}feedback(kind,msg)}

function noticeHTML(){let n=notice;notice=null;return `<div id="notice" role="status" class="notice ${esc(n?.kind||'')}">${esc(n?.msg||'')}</div>`}
function shell(content,page){
  const menu=navItems.map(([r,t])=>link(r,t,r===page?'selected':'')).join('');
  const account=user?link(isStaff()?'admin':'account',isStaff()?'ระบบเจ้าหน้าที่':'บัญชีของฉัน','btn small'):link('login','เข้าสู่ระบบ','btn small');
  return `<div class="topbar"><div class="container"><span>บริการข้อมูลพิธีศพและประสานงานสถานที่</span><span>${link('signage','ป้ายประชาสัมพันธ์')}</span></div></div><header class="site-header"><div class="container navrow">${brand()}<button type="button" class="nav-toggle" data-action="toggle-nav" aria-expanded="false" aria-controls="public-nav" aria-label="เมนู">&#9776; <span>เมนู</span></button><nav id="public-nav" class="public-nav" aria-label="เมนูหลัก">${menu}${account}${user?btn('ออกจากระบบ','data-action="logout"','small secondary'):''}</nav></div></header><main>${page==='home'?noticeHTML()+content:`<div class="container public-main">${noticeHTML()}${content}</div>`}</main><footer class="site-footer"><div class="container footer-grid"><div><h3>${esc(settings.temple_name)}</h3><p>บริการข้อมูลพิธีศพและประสานงานการใช้สถานที่</p></div><div><h3>บริการออนไลน์</h3>${link('booking','จองศาลา')}<br>${link('schedule','ค้นหากำหนดการ')}<br>${link('account','ติดตามคำขอ')}</div><div><h3>ติดต่อประสานงาน</h3><p class="news-body">${esc(settings.contact_text||'ส่งคำขอผ่านระบบจองศาลาออนไลน์')}</p>${link('contact','ข้อมูลการติดต่อ')}<br>${link('gallery','คลังภาพ')}<br>${link('signage','ป้ายประชาสัมพันธ์')}</div></div><div class="container footer-bottom"><div>${esc(TEMPLE.address)} &nbsp; ${link('privacy',L.privacy,'text-link')} &nbsp; ${link('guide',L.help,'text-link')}</div>© ${new Date().getFullYear()+543} ${esc(settings.temple_name)} · V6</div></footer>`;
}
function adminShell(content,page){
 return `<div class="admin-shell"><aside class="sidebar">${brand()}<div class="side-user"><b>${esc(roleText())}</b><small>${esc(user?.email)}</small></div><nav class="side-nav" aria-label="เมนูเจ้าหน้าที่">${adminItems.filter(([r])=>!['admin-audit','admin-payment-config'].includes(r)||role==='admin').map(([r,t])=>link(r,t,r===page?'selected':'')).join('')}${link('home','กลับเว็บไซต์หลัก')}${link('signage','เปิดป้ายดิจิทัล')}</nav>${btn('ออกจากระบบ','data-action="logout"','secondary small')}</aside><main class="admin-main"><header class="admin-header"><small>ระบบบริหารจัดการงานศพ · ${esc(settings.temple_name)} · V6</small></header>${noticeHTML()}${content}</main></div>`;
}
function result(r){if(r.error){let e=new Error(r.error.message||'Request failed');e.code=r.error.code;e.status=r.error.status;e.detail=r.error;throw e}return r.data}
async function rows(client,t,columns='*',filter=q=>q){
 let q=client.from(t).select(columns).limit(1000);
 if(client===pub){
  if(['halls','services','displays'].includes(t))q=q.eq('active',true);
  if(['announcements','funerals','ceremonies'].includes(t))q=q.eq('published',true);
  if(t==='funerals')q=q.in('status',['planned','active','completed']);
 }
 return result(await filter(q))||[];
}
const pubState=(x,on)=>on?'<span class="pub-state live">เปิดเผยแพร่</span>':'<span class="pub-state off">ไม่เผยแพร่</span>';
const publicFuneral=x=>x?.published&&['planned','active','completed'].includes(x.status);
const ceremonyState=(x,f)=>!x.published?pubState(x,false):publicFuneral(f)?pubState(x,true):'<span class="pub-state waiting">งานศพยังไม่เผยแพร่</span>';

async function count(t,filter=q=>q){let r=await filter(db.from(t).select('id',{count:'exact',head:true}));result(r);return r.count||0}
async function save(t,p,id){let query=id?db.from(t).update(p).eq('id',id):db.from(t).insert(p);return result(await query.select('id').single())}
async function remove(t,id){return result(await db.from(t).delete().eq('id',id).select('id').single())}
async function authState(){const r=await db.auth.getSession();result(r);user=r.data.session?.user||null;role=user?result(await db.rpc('current_staff_role')):null}
async function loadSettings(){let s=await rows(pub,'settings','id,temple_name,contact_text,signage_message,signage_seconds',q=>q.eq('id',1));if(s[0])settings=s[0];try{let c=await rows(pub,'site_content','*',q=>q.eq('id',1));if(c[0]){siteContent=c[0];cmsReady=true}}catch(e){cmsReady=false;console.warn('CMS unavailable:',e.code||e.message)}}
async function hallList(staff=false){return rows(staff?db:pub,'halls','*',q=>q.order('name'))}
const hallOptions=(h,blank='เลือกศาลา')=>[opt('',blank),...h.map(x=>opt(x.id,x.name+(x.active?'':' (ปิดใช้งาน)')))];
const funeralOptions=(f)=>[opt('','เลือกงานศพ'),...f.map(x=>opt(x.id,x.name+' · '+th(x.start_date)))];
const optionStatus=(a)=>a.map(x=>opt(x,statuses[x]));
const FIELDS='id,hall_id,start_date,end_date,name,age,photo_path,status,published,created_at';
async function funeralList(client=db){return rows(client,'funerals',client===pub?FIELDS:'*',q=>q.order('start_date',{ascending:false}))}
const lookup=(arr,id,key='name')=>arr.find(x=>x.id===id)?.[key]||'–';
async function signedPhoto(client,path){if(!path)return '';try{let data=result(await client.storage.from('funeral-portraits').createSignedUrl(path,300));let u=new URL(data.signedUrl);return u.protocol==='https:'&&u.hostname===new URL(config.url).hostname?u.href:''}catch{return ''}}
async function publicEvents(date='',query='',hall='',mode='all'){
 let [f,h,events]=await Promise.all([funeralList(pub),hallList(),rows(pub,'ceremonies','id,funeral_id,title,event_date,event_time,location',q=>{q=q.order('event_date').order('event_time');return date?q.eq('event_date',date):q})]);
 const map=new Map(f.map(x=>[x.id,x]));
 let search=query.trim().toLowerCase();
 let out=events.map(x=>({...x,funeral:map.get(x.funeral_id)})).filter(x=>x.funeral&&(!hall||x.funeral.hall_id===hall)&&(mode!=='cremation'||/ฌาปนกิจ|พระราชทานเพลิง/.test(x.title))&&(!search||[x.funeral.name,lookup(h,x.funeral.hall_id),x.title].some(v=>v.toLowerCase().includes(search))));
 for(const x of out)x.hallName=lookup(h,x.funeral.hall_id);
 return out;
}
async function eventCards(events){if(!events.length)return empty('ไม่พบกำหนดการพิธีที่เผยแพร่ในช่วงวันที่เลือก');return `<div class="event-grid">${(await Promise.all(events.map(async e=>{let photo=await signedPhoto(pub,e.funeral.photo_path);return `<article class="event-card">${photo?`<img class="portrait" src="${esc(photo)}" alt="ภาพผู้วายชนม์">`:'<div class="portrait placeholder" aria-hidden="true">✦</div>'}<div class="eyebrow">${esc(e.hallName)}</div><h3>${esc(e.funeral.name)}</h3><p>${esc(e.title)}<br>${esc(th(e.event_date))} · ${esc(e.event_time.slice(0,5))} น.<br>${esc(e.location||e.hallName)}</p>${link(param('memorial',{id:e.funeral.id}),'ดูรายละเอียด','text-link')}</article>`}))).join('')}</div>`}
function serviceCards(s){return s.length?`<div class="service-grid">${s.map(x=>`<article class="service-card"><div class="service-icon">✦</div><small>${esc(x.category)}</small><h3>${esc(x.name)}</h3><p>${esc(x.description)}</p><div class="price">${Number(x.price)>0?money(x.price)+' บาท':'สอบถามราคา'}</div><p class="market-note">ราคาที่เจ้าหน้าที่บันทึก · ยืนยันยอดจริงก่อนชำระ</p></article>`).join('')}</div>`:empty('ยังไม่มีรายการบริการที่เผยแพร่')}
function newsCards(s){return s.length?s.map(x=>panel(x.title,`<small>${esc(th(x.created_at))}</small><p class="news-body">${esc(x.body)}</p>`)).join(''):empty('ยังไม่มีประกาศประชาสัมพันธ์')}
const external=(url,label,cls='text-link')=>`<a href="${esc(url)}" class="${esc(cls)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">&#8599;</span></a>`;
const graphic=(type)=>`<img loading="lazy" class="guide-icon" src="./assets/${type}.svg" alt="">`;
const photoGroups=[['temple','บรรยากาศศาสนสถาน'],['facilities','สถานที่ประกอบพิธี'],['flowers','ดอกไม้ประดับหน้าหีบ'],['wreaths','พวงหรีด'],['coffins','หีบศพ'],['guide','อุปกรณ์และลำดับพิธี']];
const photoById=id=>TEMPLE_PHOTOS.find(p=>p.id===id);
const photoImg=(id,cls='',eager=false)=>{const p=photoById(id);return p?`<img class="${esc(cls)}" src="${esc(p.src)}" alt="${esc(p.title)}" width="${p.width}" height="${p.height}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`:''};
const photoOpen=(id,cls='')=>{const p=photoById(id);return p?`<button type="button" class="photo-open ${esc(cls)}" data-action="photo-view" data-id="${esc(id)}" aria-label="ขยายภาพ ${esc(p.title)}">${photoImg(id)}<span class="photo-zoom" aria-hidden="true">＋</span></button>`:''};
const galleryTile=p=>`<figure class="gallery-tile">${photoOpen(p.id)}<figcaption>${esc(p.title)}</figcaption></figure>`;
const galleryLink=(group,text='ดูภาพทั้งหมด')=>link(param('gallery',{category:group}),text,'text-link');
function galleryPage(q){const key=q.get('category')||'all';const current=photoGroups.some(([id])=>id===key)?key:'all';const items=TEMPLE_PHOTOS.filter(p=>current==='all'||p.group===current);return heading('คลังภาพและการเตรียมพิธี','ชมภาพประกอบสถานที่ รูปแบบดอกไม้ หีบศพ และสิ่งที่เกี่ยวข้องกับการจัดพิธี')+`<div class="gallery-tabs" aria-label="หมวดหมู่ภาพ">${[['all','ทั้งหมด'],...photoGroups].map(([id,title])=>link(param('gallery',{category:id}),title,'gallery-tab'+(current===id?' active':''))).join('')}</div><p class="gallery-note">ภาพประกอบเพื่อการเตรียมตัวและประสานงาน รายละเอียดสถานที่ รูปแบบบริการ และค่าใช้จ่ายให้ตรวจสอบกับเจ้าหน้าที่ก่อนยืนยัน</p><div class="gallery-grid">${items.map(galleryTile).join('')}</div>`;}
function photoStrip(group,limit=4){return `<div class="photo-strip">${TEMPLE_PHOTOS.filter(p=>p.group===group).slice(0,limit).map(galleryTile).join('')}</div>`;}
function showPhoto(id){const p=photoById(id);if(!p)return;let d=$('#photo-dialog');if(!d){d=document.createElement('dialog');d.id='photo-dialog';d.className='photo-dialog';d.setAttribute('aria-labelledby','photo-caption');app.append(d);d.addEventListener('click',e=>{if(e.target===d)d.close()});}d.innerHTML=`<div class="lightbox-content"><div class="lightbox-top"><span>คลังภาพ</span><button type="button" data-action="photo-close" aria-label="ปิดภาพ">✕</button></div><img src="${esc(p.src)}" alt="${esc(p.title)}"><div class="lightbox-bottom"><button type="button" data-action="photo-prev" data-id="${esc(id)}" aria-label="ภาพก่อนหน้า">‹</button><p id="photo-caption">${esc(p.title)}</p><button type="button" data-action="photo-next" data-id="${esc(id)}" aria-label="ภาพถัดไป">›</button></div></div>`;if(!d.open)d.showModal();}

function guideCards(){const cards=[['hall-01','facilities'],['temple-interior-01','guide'],['temple-interior-03','guide'],['crematorium-02','facilities'],['flowers-01','flowers'],['coffin-04','coffins']];return `<div class="guide-grid">${TEMPLE.guides.map(([title,desc,r,icon],i)=>`<article class="guide-card"><div class="guide-visual">${photoOpen(cards[i][0])}<span class="guide-tag">0${i+1}</span></div><div class="guide-copy"><h3>${esc(title)}</h3><p>${esc(desc)}</p>${guideMarketPrices[i]?`<p class="guide-market-price">${esc(guideMarketPrices[i])}</p><small class="market-note">ราคาอ้างอิงจากภายนอก</small>`:''}<div class="guide-links">${link(r,L.readMore,'text-link')}${galleryLink(cards[i][1],'ชมภาพ')}</div></div></article>`).join('')}</div>`}
function historyNews(){return `<div class="history-grid">${TEMPLE.news.map((n,i)=>`<article class="history-card"><div class="news-ordinal">0${i+1}</div><small>${esc(n.date)}</small><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>${external(n.url,L.newsSource)}</article>`).join('')}</div>`}
function stepCards(){return `<div class="steps-grid">${TEMPLE.steps.map(([title,desc],i)=>`<article><b class="step-num">0${i+1}</b><h3>${esc(title)}</h3><p>${esc(desc)}</p></article>`).join('')}</div>`}
function aboutBlock(){return `<div class="about-layout"><div class="about-picture">${photoOpen('temple-front')}<div class="about-year"><small>ประวัติวัดตามข้อมูลทะเบียน</small><strong>พ.ศ. 2460</strong></div></div><div class="about-copy"><p class="eyebrow">OUR TEMPLE</p><h2>${esc(L.about)}</h2><p>${esc(siteContent.about_text||TEMPLE.history)}</p><p>${esc(TEMPLE.history2)}</p><div class="fact-strip"><div><b>25</b><small>${esc(L.rai)} / ${esc(L.area)}</small></div><div><b>${esc(L.sect)}</b><small>${esc(L.sectLabel)}</small></div></div><div class="button-row">${external(TEMPLE.source,L.source)}${galleryLink('temple','ชมคลังภาพ')}${external(TEMPLE.photo,L.photos)}</div></div></div>`}
function faqBlock(){return `<div class="faq-list">${TEMPLE.faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`}
function contactBlock(){return `<div class="contact-box"><div><p class="eyebrow">LOCATION</p><h2>${esc(L.contact)}</h2><p>${esc(TEMPLE.address)}</p>${settings.contact_text?`<p class="contact-text">${esc(settings.contact_text)}</p>`:''}<div class="button-row">${external(TEMPLE.map,L.map,'btn gold')}${link('booking',L.book,'btn outline')}</div></div><div class="contact-photo">${photoOpen('temple-front')}</div></div>`}
async function heroPhoto(){const fallback='./assets/photos/flowers-01.webp?v=3.1-photos';if(!siteContent.hero_path)return fallback;try{const d=result(await pub.storage.from('temple-site-media').createSignedUrl(siteContent.hero_path,600));const u=new URL(d.signedUrl);return u.protocol==='https:'&&u.hostname===new URL(config.url).hostname?u.href:fallback}catch{return fallback}}
function safeSection(p){return p.then(data=>({data,ok:true})).catch(e=>{console.warn('Public data:',e.code||e.message);return {data:[],ok:false}})}
async function home(){
 let [events,s,n,photo]=await Promise.all([safeSection(publicEvents(dateNow())),safeSection(rows(pub,'services','*',q=>q.order('category').limit(6))),safeSection(rows(pub,'announcements','*',q=>q.order('created_at',{ascending:false}).limit(3))),heroPhoto()]);
 const schedule=events.ok?(events.data.length?await eventCards(events.data.slice(0,6)):`<div class="callout"><div><b>${esc(th(dateNow()))}</b><p>${esc(L.emptySchedule)}</p></div>${link('schedule',L.search,'btn secondary')}</div>`):empty(L.offline);
 const services=s.ok?(s.data.length?serviceCards(s.data):`<div class="callout"><p>${esc(L.emptyServices)}</p>${link('contact',L.contactShort,'btn secondary')}</div>`):empty(L.offline);
 return `<section class="hero v2-hero photo-hero"><div class="hero-backdrop"><img src="${esc(photo)}" alt="${esc(photo.startsWith('https:')?'ภาพแบนเนอร์ของวัด':'ดอกไม้ประดับประกอบพิธี')}" fetchpriority="high" decoding="async"></div><div class="container hero-inner"><div class="hero-copy"><p class="eyebrow">${esc(TEMPLE.eyebrow)}</p><div class="gold-rule"></div><h1>${esc(siteContent.hero_title||TEMPLE.hero_title)}</h1><p>${esc(siteContent.hero_subtitle||TEMPLE.hero_subtitle)}</p><div class="button-row">${link('booking',L.book,'btn gold')}${link('schedule',L.search,'btn outline')}</div><div class="hero-location">${esc(TEMPLE.address)}</div></div><div class="hero-caption"><span>WAT PREM PRACHA</span><small>${photo.startsWith('https:')?'':'ภาพประกอบการจัดพิธี'}</small></div></div></section>
 <div class="container quick-wrap"><div class="shortcuts">${[['booking',L.book,TEMPLE.guides[0][0],'hall'],['schedule',L.search,L.schedule,'prayer'],['account',L.status,L.profile,'water'],['signage',L.signage,L.welcome,'cremation']].map(([r,t,d,icon])=>`<a class="shortcut" href="#${r}">${graphic(icon)}<div><b>${esc(t)}</b><small>${esc(d)}</small></div><i>&#8250;</i></a>`).join('')}</div></div>
 <section class="section schedule-section"><div class="container"><div class="section-head"><div><p class="eyebrow">TODAY'S SCHEDULE</p><h2>${esc(L.schedule)}</h2><p>${esc(th(dateNow()))}</p></div>${link('schedule',L.seeAll,'text-link')}</div>${schedule}</div></section>
 <section class="section cream"><div class="container"><div class="section-head"><div><p class="eyebrow">FUNERAL &amp; MEMORIAL GUIDE</p><h2>การจัดพิธีและบริการ</h2><p>เตรียมรายละเอียดสำหรับพิธีศพ และประสานงานกับเจ้าหน้าที่ตามความต้องการของครอบครัว</p></div>${link('services','ดูบริการทั้งหมด','text-link')}</div>${guideCards()}<div class="published-services"><h3>${esc(L.services)}</h3>${services}</div><p class="muted">${link('services','ดูตารางราคาอ้างอิงและแหล่งข้อมูล','text-link')}</p></div></section>
 <section class="section"><div class="container">${aboutBlock()}</div></section>
 <section class="section cream"><div class="container"><div class="section-head"><div><p class="eyebrow">GALLERY</p><h2>สถานที่และภาพประกอบการจัดพิธี</h2><p>ชมภาพเพื่อเตรียมตัวและสอบถามรายละเอียดก่อนเข้าร่วมพิธี</p></div>${link('gallery','เปิดคลังภาพทั้งหมด','text-link')}</div><div class="home-gallery">${['hall-01','crematorium-01','flowers-01','wreath-05'].map(id=>galleryTile(photoById(id))).join('')}</div></div></section>
 <section class="section"><div class="container"><div class="section-head"><div><p class="eyebrow">HOW TO ARRANGE A CEREMONY</p><h2>${esc(L.guide)}</h2></div>${link('guide',L.help,'text-link')}</div>${stepCards()}</div></section>
 <section class="section cream"><div class="container"><div class="section-head"><div><p class="eyebrow">TEMPLE &amp; COMMUNITY</p><h2>${esc(L.news)}</h2><p>${esc(L.officialRecords)}</p></div>${link('news',L.seeAll,'text-link')}</div>${historyNews()}${n.ok?(n.data.length?`<h2 class="subsection">${esc(L.published)}</h2>${newsCards(n.data)}`:`<p class="muted subsection">${esc(L.emptyNews)}</p>`):empty(L.offline)}</div></section>
 <section class="section"><div class="container">${contactBlock()}</div></section>`;
}
async function publicPage(page,q){
 switch(page){
 case 'home':return home();
 case 'gallery':return galleryPage(q);
 case 'about':return heading(L.readAbout)+aboutBlock()+`<section class="section"><div class="section-head"><h2>ภาพบรรยากาศศาสนสถาน</h2>${galleryLink('temple')}</div>${photoStrip('temple')}</section><section class="section">${contactBlock()}</section>`;
 case 'contact':return heading(L.contact)+contactBlock()+panel(L.help,faqBlock());
 case 'services':return heading('บริการและอัตราค่าบริการ','ตรวจสอบรายการบริการ ราคาที่เจ้าหน้าที่บันทึก และราคาอ้างอิงเพื่อวางแผนค่าใช้จ่าย')+`<section class="section"><h2>${esc(L.services)}</h2>${serviceCards(await rows(pub,'services','*',x=>x.order('category')))}<p>${esc(L.emptyServices)}</p>${link('contact',L.contactShort,'btn')}</section>${marketPricePanel()}<section class="section"><h2>คู่มือการจัดพิธีและบริการ</h2>${guideCards()}</section><section class="section"><div class="section-head"><h2>ภาพดอกไม้และพวงหรีด</h2>${galleryLink('wreaths','ชมพวงหรีดทั้งหมด')}</div>${photoStrip('wreaths')}</section><section class="section"><div class="section-head"><h2>ภาพหีบศพและรายละเอียด</h2>${galleryLink('coffins')}</div>${photoStrip('coffins')}</section>`;
 case 'guide':return heading(L.guide,L.guideSub)+stepCards()+`<section class="section guide-process"><div><p class="eyebrow">CEREMONY PROCESS</p><h2>ลำดับการประกอบพิธีศพ</h2><p>การประสานงานตั้งแต่เตรียมสถานที่และเคลื่อนย้ายร่าง ไปจนถึงพิธีฌาปนกิจและการเก็บอัฐิ รายละเอียดและลำดับพิธีอาจแตกต่างตามความเหมาะสมของแต่ละครอบครัว</p>${galleryLink('guide','ชมภาพอุปกรณ์และลำดับพิธี')}</div>${photoOpen('ceremony-process')}</section><section class="section"><h2>${esc(L.facility)}</h2>${guideCards()}</section><section class="section"><h2>${esc(L.faq)}</h2>${faqBlock()}</section>`;
 case 'privacy':return heading(L.privacy)+panel(L.privacy,`<p>${esc(L.privacyBody)}</p>${link('contact',L.contactShort,'btn')}`);
 case 'halls':{let halls=await hallList();return heading('ศาลาและสถานที่ประกอบพิธี')+(halls.length?`<div class="hall-grid">${halls.map(h=>panel(h.name,`<p>${h.capacity?`รองรับ ${esc(h.capacity)} คน<br>`:''}${esc(h.description)}</p>${link(param('booking',{hall:h.id}),'ตรวจสอบวันว่าง','btn small')}`)).join('')}</div>`:empty('ยังไม่มีศาลาที่เปิดให้จองและเผยแพร่แล้ว กรุณาติดต่อเจ้าหน้าที่'))+`<section class="section"><div class="section-head"><div><h2>ภาพสถานที่ประกอบพิธี</h2><p>สอบถามรายละเอียดและสถานที่จริงกับเจ้าหน้าที่ก่อนยืนยันการจอง</p></div>${galleryLink('facilities')}</div>${photoStrip('facilities')}</section>`}
 case 'news':return heading(L.newsLatest)+panel(L.published,newsCards(await rows(pub,'announcements','*',x=>x.order('created_at',{ascending:false}))))+`<h2 class="subsection">${esc(L.news)}</h2>${historyNews()}`;
 case 'schedule':{
  let d=q.get('date')||'',s=q.get('q')||'',h=q.get('hall')||'';
  let [halls,funerals,events,displays]=await Promise.all([hallList(),funeralList(pub),publicEvents(d,s,h),rows(pub,'displays','*',x=>x.order('name'))]);
  const search=s.trim().toLowerCase(),eventIds=new Set(events.map(x=>x.funeral_id));
  const listed=funerals.filter(x=>(!h||x.hall_id===h)&&(!d||(x.start_date<=d&&x.end_date>=d))&&(!search||eventIds.has(x.id)||[x.name,lookup(halls,x.hall_id)].some(v=>v.toLowerCase().includes(search))));
  const cards=listed.length?`<div class="hall-grid">${listed.map(x=>panel(x.name,`<p>${esc(lookup(halls,x.hall_id))}<br>${esc(th(x.start_date))} – ${esc(th(x.end_date))}</p><p>${status(x.status)}</p>${link(param('memorial',{id:x.id}),'ดูรายละเอียดและกำหนดการ','btn small')}`)).join('')}</div>`:empty('ไม่พบงานศพที่เผยแพร่ตามเงื่อนไข');
  const screens=displays.length?panel('จอประชาสัมพันธ์ที่เปิดใช้งาน',`<div class="button-row">${displays.map(x=>link(param('signage',{display:x.id}),x.name,'btn secondary')).join('')}</div>`):'';
  return heading('กำหนดการพิธีศพ','ค้นหาข้อมูลตามชื่อผู้วายชนม์ วันที่ และศาลา')+panel('ค้นหากำหนดการ',form('search',field('ชื่อผู้วายชนม์ / ชื่อศาลา','q',s,'search',false)+field('วันที่ประกอบพิธี (เว้นว่างเพื่อดูทุกวัน)','date',d,'date',false)+sel('ศาลา','hall',hallOptions(halls,'ทุกศาลา'),h,false),'ค้นหา')+`<p class="muted">${d?'แสดงกำหนดการวันที่ '+esc(th(d)):'แสดงข้อมูลที่เผยแพร่ทุกวัน'}</p>${link('schedule','ล้างตัวกรอง / ดูทั้งหมด','text-link')}`)+`<section class="section"><h2>งานศพที่เผยแพร่</h2>${cards}</section><section class="section"><h2>กำหนดการประกอบพิธี</h2>${await eventCards(events)}</section>`+screens;
 }
 case 'memorial':{let f=(await rows(pub,'funerals',FIELDS,x=>x.eq('id',q.get('id')||'00000000-0000-0000-0000-000000000000')))[0];if(!f)return heading('ไม่พบข้อมูลที่เผยแพร่')+link('schedule','กลับไปยังกำหนดการ','btn');let [h,e,p]=await Promise.all([hallList(),rows(pub,'ceremonies','*',x=>x.eq('funeral_id',f.id).order('event_date').order('event_time')),signedPhoto(pub,f.photo_path)]);return heading(f.name,'กำหนดการประกอบพิธี')+panel('ข้อมูลผู้วายชนม์',`${p?`<img class="photo-preview" src="${esc(p)}" alt="ภาพผู้วายชนม์">`:''}<p>${f.age!==null?`อายุ ${esc(f.age)} ปี · `:''}${esc(lookup(h,f.hall_id))}</p><p>${esc(th(f.start_date))} – ${esc(th(f.end_date))}</p>${table(['พิธี','วันที่','เวลา','สถานที่'],plain(e.map(x=>[x.title,th(x.event_date),x.event_time.slice(0,5)+' น.',x.location||lookup(h,f.hall_id)])))}${btn('คัดลอกลิงก์กำหนดการ','data-action="share"','secondary')}`)}
 case 'login':return `<div class="auth-card panel">${heading('เข้าสู่ระบบ','สำหรับเจ้าภาพและเจ้าหน้าที่')}${form('login',field('อีเมล','email',verificationEmail,'email',true,'autocomplete="username"')+field('รหัสผ่าน','password','','password',true,'autocomplete="current-password"'),'เข้าสู่ระบบ')}<p class="spaced">${link('register','สมัครสมาชิก','text-link')} · ${link('forgot','ลืมรหัสผ่าน','text-link')}<br>${link('verify-email','ยืนยันอีเมลด้วยรหัส OTP','text-link')}</p></div>`;
 case 'register':return `<div class="auth-card panel">${heading('สมัครสมาชิก','สร้างบัญชีเพื่อส่งคำขอและติดตามสถานะ')}${form('register',field('ชื่อ–นามสกุล','full_name','','text',true,'maxlength="150"')+field('อีเมล','email','','email')+field('รหัสผ่าน (อย่างน้อย 12 ตัวอักษร)','password','','password',true,'minlength="12" autocomplete="new-password"')+check('รับทราบว่าข้อมูลจะใช้เพื่อประสานงานการจองและติดต่อเกี่ยวกับพิธีศพ','consent',false,true),'สมัครสมาชิก')}<p class="spaced">${link('login','มีบัญชีแล้ว? เข้าสู่ระบบ','text-link')}<br>${link('verify-email','ได้รับรหัส OTP แล้ว / ขอรหัสใหม่','text-link')}</p></div>`;
 case 'verify-email':return `<div class="auth-card panel">${heading('ยืนยันอีเมล','กรอกรหัส OTP ที่ได้รับทางอีเมลเพื่อเปิดใช้งานบัญชี')}${form('verify-email',field('อีเมลที่สมัคร','email',verificationEmail,'email',true,'autocomplete="email" maxlength="254"')+field('รหัส OTP (ปกติ 6 หลัก)','token','','text',true,'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10" placeholder="กรอกรหัสจากอีเมล"'),'ยืนยันรหัส OTP')}<p class="spaced">หากยังไม่ได้รับรหัส กรุณาตรวจสอบอีเมลขยะ หรือขอรหัสใหม่ด้านล่าง</p>${btn('ส่งรหัส OTP ใหม่','data-action="resend-signup-otp"','secondary')}<p class="spaced">${link('login','กลับไปเข้าสู่ระบบ','text-link')} · ${link('register','สมัครสมาชิก','text-link')}</p></div>`;
 case 'forgot':return heading('ขอตั้งรหัสผ่านใหม่')+panel('ส่งลิงก์ทางอีเมล',form('forgot',field('อีเมลที่ลงทะเบียน','email','','email'),'ส่งลิงก์'));
 case 'reset':return user?heading('ตั้งรหัสผ่านใหม่')+panel('รหัสผ่าน',form('reset',field('รหัสผ่านใหม่ (อย่างน้อย 12 ตัวอักษร)','password','','password',true,'minlength="12" autocomplete="new-password"'),'เปลี่ยนรหัสผ่าน')):heading('กรุณาเปิดลิงก์ตั้งรหัสผ่านจากอีเมล')+link('forgot','ขอลิงก์ใหม่','btn');
 case 'booking':return bookingPage(q);
 case 'account':return accountPage();
 case 'payment':return paymentPage(q);
 default:return heading('ไม่พบหน้า')+link('home','กลับหน้าแรก','btn');
 }
}
async function bookingPage(q){
 let start=q.get('from')||dateNow(),end=q.get('to')||start,chosen=q.get('hall')||'';
 let halls=await hallList(),valid=dateRange(start,end);
 let busy=valid?(result(await pub.rpc('hall_availability',{p_start:start,p_end:end}))||[]):[];
 // The existing RPC returns only approved reservations and their full date ranges.
 // Match only already-public funeral records to the exact hall and booking dates.
 // The database enforces a unique approved booking for each hall/date range.
 let publicNames=new Map(),namesUnavailable=false;
 const rangeKey=(hall,from,to)=>JSON.stringify([hall,from,to]);
 if(busy.length){
  try{
   const funerals=await rows(pub,'funerals','hall_id,start_date,end_date,name,published,status',x=>x.lte('start_date',end).gte('end_date',start));
   for(const f of funerals){if(publicFuneral(f)&&f.name)publicNames.set(rangeKey(f.hall_id,f.start_date,f.end_date),f.name)}
  }catch(e){namesUnavailable=true;console.warn('Public booking names unavailable:',e.code||e.message)}
 }
 const byHall=new Map();
 for(const r of busy){if(!byHall.has(r.hall_id))byHall.set(r.hall_id,[]);byHall.get(r.hall_id).push(r)}
 for(const records of byHall.values())records.sort((a,b)=>a.reserved_from.localeCompare(b.reserved_from)||a.reserved_to.localeCompare(b.reserved_to));
 let available=halls.filter(h=>!byHall.has(h.id));
 const calendarRows=halls.flatMap(h=>{
  const reservations=byHall.get(h.id)||[],base=[esc(h.name),esc(h.capacity||'–')];
  if(!reservations.length)return [[...base,'<span class="pub-state live">ว่าง</span>','–','–']];
  return reservations.map(r=>[...base,'<span class="pub-state waiting">ไม่ว่าง · จองแล้ว</span>',esc(publicNames.get(rangeKey(r.hall_id,r.reserved_from,r.reserved_to))||(namesUnavailable?'ไม่สามารถโหลดชื่อได้':'ยังไม่เผยแพร่ชื่อผู้วายชนม์')),esc(th(r.reserved_from)+(r.reserved_from===r.reserved_to?'':' – '+th(r.reserved_to)))]);
 });
 const today=dateNow(),next30=new Date(Date.parse(today+'T00:00:00Z')+29*86400000).toISOString().slice(0,10);
 const rangeNote=valid?`<p class="muted">ช่วงที่ตรวจสอบ: ${esc(th(start))} – ${esc(th(end))} · ศาลาว่างตลอดช่วง ${esc(available.length)} จาก ${esc(halls.length)} ศาลา</p>`:'';
 let info=heading('จองศาลาออนไลน์','ตรวจสอบสถานที่ว่างและส่งคำขอให้เจ้าหน้าที่พิจารณา')+panel('ตรวจสอบศาลาว่าง',form('availability',field('วันเริ่มใช้ศาลา','from',start,'date',true,`min="${dateNow()}"`)+field('วันสิ้นสุด','to',end,'date',true,`min="${dateNow()}"`),'ตรวจสอบ')+`<div class="button-row">${link(param('booking',{from:today,to:next30,hall:chosen}),'ดูการจอง 30 วันข้างหน้า','btn secondary small')}${link(param('booking',{from:today,to:today,hall:chosen}),'ดูวันนี้','btn secondary small')}</div>`+rangeNote+(valid?(halls.length?table(['ศาลา','ความจุ (คน)','สถานะ','ผู้วายชนม์ที่เผยแพร่','ช่วงวันที่จอง'],calendarRows):empty('ยังไม่มีศาลาที่เปิดให้จอง กรุณาติดต่อเจ้าหน้าที่')):empty('กรุณาเลือกช่วงวันที่ให้ถูกต้อง'))+`<p class="muted">แสดงเฉพาะการจองที่อนุมัติแล้วและทับซ้อนกับช่วงวันที่เลือก โดยแสดงวันเริ่มและวันสิ้นสุดของการจองจริง ชื่อผู้วายชนม์แสดงเฉพาะงานที่เปิดเผยแพร่ ไม่แสดงข้อมูลส่วนตัวของผู้จอง</p>`+(namesUnavailable?'<p class="muted">ขณะนี้โหลดชื่อผู้วายชนม์ไม่ได้ แต่ยังแสดงช่วงวันที่จองที่ตรวจสอบแล้วได้</p>':''));
 if(!user)return info+panel('ส่งคำขอจองศาลา',`<p>กรุณาเข้าสู่ระบบเพื่อส่งคำขอและติดตามผลการพิจารณา</p>${link('login','เข้าสู่ระบบ','btn')} ${link('register','สมัครสมาชิก','btn secondary')}`);
 let p=(await rows(db,'profiles','*',x=>x.eq('id',user.id)))[0];
 return info+panel('รายละเอียดคำขอ',available.length&&valid?form('booking',sel('ศาลา','hall_id',hallOptions(available),chosen)+field('วันเริ่มใช้ศาลา','start_date',start,'date',true,`min="${dateNow()}"`)+field('วันสิ้นสุด','end_date',end,'date',true,`min="${dateNow()}"`)+field('ชื่อ–นามสกุลผู้วายชนม์','deceased_name','','text',true,'maxlength="150"')+field('ชื่อผู้ติดต่อ','contact_name',p?.full_name||user.user_metadata?.full_name||'','text',true,'maxlength="150"')+field('โทรศัพท์ติดต่อ','phone',p?.phone||'','tel',true,'maxlength="30"')+area('รายละเอียดเพิ่มเติม','note')+check('รับทราบว่าข้อมูลผู้ติดต่อจะใช้เพื่อพิจารณาคำขอและติดต่อประสานงาน การส่งคำขอยังไม่ถือเป็นการยืนยันการจอง','consent',false,true),'ส่งคำขอจอง'):empty('ไม่พบศาลาว่างในช่วงวันที่เลือก กรุณาเปลี่ยนช่วงวันที่'));
}
async function accountPage(){
 if(!user)return heading('ติดตามคำขอ')+panel('เข้าสู่ระบบก่อน',link('login','เข้าสู่ระบบ','btn'));
 let [p,b,h,f,c,pay]=await Promise.all([rows(db,'profiles','*',q=>q.eq('id',user.id)),rows(db,'bookings','*',q=>q.eq('user_id',user.id).order('created_at',{ascending:false})),hallList(),rows(db,'funerals','*',q=>q.order('start_date',{ascending:false})),rows(db,'charges'),rows(db,'payments')]);
 const myIds=new Set(b.map(x=>x.id));f=f.filter(x=>myIds.has(x.booking_id));
 return heading('บัญชีของฉัน',user.email)+panel('ข้อมูลผู้ติดต่อ',form('profile',field('ชื่อ–นามสกุล','full_name',p[0]?.full_name||user.user_metadata?.full_name||'','text',true,'maxlength="150"')+field('เบอร์โทรศัพท์','phone',p[0]?.phone||'','tel',false,'maxlength="30"')))+panel('สถานะคำขอจอง',table(['ผู้วายชนม์','ศาลา','ช่วงวันที่','สถานะ','ผลการพิจารณา'],b.map(x=>[esc(x.deceased_name),esc(lookup(h,x.hall_id)),esc(th(x.start_date)+' – '+th(x.end_date)),status(x.status),esc(x.decision_note)]))+link('booking','ส่งคำขอใหม่','btn'))+panel('ค่าใช้จ่ายและยอดชำระ',table(['งานศพ','ค่าใช้จ่าย','รับชำระ','ยอดคงเหลือ','จัดการ'],f.map(x=>{let total=c.filter(y=>y.funeral_id===x.id).reduce((s,y)=>s+Number(y.unit_price)*y.quantity,0),paid=pay.filter(y=>y.funeral_id===x.id).reduce((s,y)=>s+Number(y.amount),0);return [esc(x.name),money(total),money(paid),money(total-paid),x.status==='cancelled'?'–':link(param('payment',{funeral:x.id}),'ดูยอด / แจ้งชำระเงิน','btn small')]})))+panel('บัญชีและความปลอดภัย',link('forgot','เปลี่ยนรหัสผ่าน','text-link'));
}

async function adminPage(page,q){
 switch(page){
 case 'admin':{
  const today=dateNow(),[h,pending,active,todayF,events]=await Promise.all([hallList(true),count('bookings',x=>x.eq('status','pending')),count('funerals',x=>x.eq('status','active')),count('funerals',x=>x.lte('start_date',today).gte('end_date',today).in('status',['planned','active'])),rows(db,'ceremonies','*',x=>x.eq('event_date',today).order('event_time'))]);
  let f=await funeralList();
  return heading('ภาพรวมการดำเนินงาน',th(today))+`<div class="metrics">${metric('คำขอรอพิจารณา',pending,'รายการ')}${metric('ศาลาเปิดใช้งาน',h.filter(x=>x.active).length,'ศาลา')}${metric('งานศพวันนี้',todayF,'งาน')}${metric('งานที่กำลังดำเนินการ',active,'งาน')}</div>`+panel('การจัดการงาน',`<div class="button-row">${link('admin-bookings','ตรวจสอบคำขอจอง','btn')}${link('admin-halls','จัดการศาลา','btn secondary')}${link('admin-funerals','จัดการงานศพ','btn secondary')}${link('admin-publication','ตรวจสอบการเผยแพร่','btn secondary')}${link('admin-payment-requests','ตรวจสอบการชำระเงิน','btn secondary')}${link('signage','เปิดจอประชาสัมพันธ์','btn secondary')}</div>`)+panel('กำหนดการวันนี้',table(['เวลา','ผู้วายชนม์','พิธี','สถานที่'],plain(events.filter(x=>f.some(y=>y.id===x.funeral_id)).map(x=>[x.event_time.slice(0,5),lookup(f,x.funeral_id),x.title,x.location]))));
 }
 case 'admin-halls':{
  let h=await hallList(true),edit=h.find(x=>x.id===q.get('edit'))||{};
  return heading('จัดการศาลา','เพิ่มและปรับปรุงสถานที่ประกอบพิธี')+panel(edit.id?'แก้ไขข้อมูลศาลา':'เพิ่มศาลา',form('hall',hidden('id',edit.id||'')+field('ชื่อศาลา','name',edit.name||'','text',true,'maxlength="150"')+field('ความจุ (คน)','capacity',edit.capacity??0,'number',true,'min="0" step="1"')+area('รายละเอียด','description',edit.description||'')+check('เปิดให้จองศาลา', 'active',edit.active??true))+(edit.id?link('admin-halls','ยกเลิกการแก้ไข','text-link'):'') )+panel('รายการศาลา',table(['ชื่อศาลา','ความจุ','รายละเอียด','สถานะ','จัดการ'],h.map(x=>[esc(x.name),esc(x.capacity),esc(x.description),pubState(x,x.active),link(param('admin-halls',{edit:x.id}),'แก้ไข','btn small secondary')])));
 }
 case 'admin-bookings':{
  let h=await hallList(true),s=q.get('status')||'pending',b=await rows(db,'bookings','*',x=>{x=x.order('created_at',{ascending:false});return s==='all'?x:x.eq('status',s)}),f=await funeralList();
  let list=b.map(x=>{let approved=f.find(y=>y.booking_id===x.id);let actions=x.status==='pending'?form('decision',hidden('id',x.id)+sel('ผลพิจารณา','status',[opt('approved','อนุมัติ'),opt('rejected','ไม่อนุมัติ'),opt('cancelled','ยกเลิก')])+area('หมายเหตุแจ้งเจ้าภาพ','decision_note'),'บันทึกผล'):x.status==='approved'?(approved?link(param('admin-funerals',{edit:approved.id}),'ดูงานศพ','btn small secondary'):link(param('admin-funerals',{booking:x.id}),'ลงทะเบียนงานศพ','btn small')+` ${btn('ยกเลิกการจอง',`data-action="cancel-booking" data-id="${esc(x.id)}"`,'small danger')}`):'–';
    return [esc(x.deceased_name),esc(x.contact_name)+'<br>'+esc(x.phone),esc(lookup(h,x.hall_id)),esc(th(x.start_date)+' – '+th(x.end_date)),status(x.status)+'<br>'+esc(x.note)+'<br>'+esc(x.decision_note),actions]});
  return heading('คำขอจองศาลา','ตรวจสอบช่วงวันที่และรายละเอียดก่อนอนุมัติ')+panel('บันทึกคำขอจากเจ้าภาพที่ติดต่อโดยตรง',h.some(x=>x.active)?form('walk-in',sel('ศาลา','hall_id',hallOptions(h.filter(x=>x.active)))+field('ชื่อผู้วายชนม์','deceased_name','','text',true,'maxlength="150"')+field('ชื่อผู้ติดต่อ','contact_name','','text',true,'maxlength="150"')+field('เบอร์โทรศัพท์','phone','','tel',true,'maxlength="30"')+field('วันเริ่มใช้ศาลา','start_date',dateNow(),'date')+field('วันสิ้นสุด','end_date',dateNow(),'date')+area('รายละเอียด','note'),'เพิ่มคำขอ'):empty('กรุณาเพิ่มและเปิดใช้งานศาลาก่อน'))+panel('รายการคำขอ',`<div class="tabs">${[['pending','รอพิจารณา'],['approved','อนุมัติ'],['rejected','ไม่อนุมัติ'],['cancelled','ยกเลิก'],['all','ทั้งหมด']].map(([v,t])=>link(param('admin-bookings',{status:v}),t,v===s?'active':'')).join('')}</div>`+table(['ผู้วายชนม์','ผู้ติดต่อ','ศาลา','วันใช้ศาลา','สถานะ / รายละเอียด','ดำเนินการ'],list));
 }
 case 'admin-funerals':{
  const [f,h,b]=await Promise.all([funeralList(),hallList(true),rows(db,'bookings','*',x=>x.eq('status','approved').order('start_date',{ascending:false}))]);
  let edit=f.find(x=>x.id===q.get('edit')),booking=b.find(x=>x.id===q.get('booking')),unregistered=b.filter(x=>!f.some(y=>y.booking_id===x.id));
  let editor;
  if(edit||booking){let x=edit||booking;let photo=edit?await signedPhoto(db,edit.photo_path):'';
   editor=panel(edit?'แก้ไขงานศพ':'ลงทะเบียนงานศพ',`<p>${esc(lookup(h,x.hall_id))} · ${esc(th(x.start_date)+' – '+th(x.end_date))}</p>${photo?`<img class="photo-preview" src="${esc(photo)}" alt="ภาพผู้วายชนม์">`:''}${form('funeral',hidden('id',edit?.id||'')+hidden('booking_id',edit?.booking_id||booking.id)+field('ชื่อ–นามสกุลผู้วายชนม์','name',edit?.name||booking?.deceased_name||'','text',true,'maxlength="150"')+field('อายุ (ปี)','age',edit?.age??'','number',false,'min="0" max="150" step="1"')+sel('สถานะงานศพ','status',optionStatus(['planned','active','completed','cancelled']),edit?.status||'planned')+`<label>ภาพผู้วายชนม์ (JPG/PNG/WebP ไม่เกิน 5 MB)<input name="portrait" type="file" accept="image/jpeg,image/png,image/webp"></label>`+(edit?.photo_path?check('นำภาพเดิมออก','remove_photo'):'' )+check('เผยแพร่ชื่อ รูป และกำหนดการต่อสาธารณะ (เมื่อเจ้าภาพอนุญาตแล้ว)','published',edit?.published??false))}${link('admin-funerals','กลับรายการงานศพ','text-link')}`);
  } else editor=panel('ลงทะเบียนจากคำขอที่อนุมัติแล้ว',unregistered.length?table(['ผู้วายชนม์','ศาลา','วันที่','จัดการ'],unregistered.map(x=>[esc(x.deceased_name),esc(lookup(h,x.hall_id)),esc(th(x.start_date)+' – '+th(x.end_date)),link(param('admin-funerals',{booking:x.id}),'ลงทะเบียน','btn small')])):empty('ไม่มีคำขออนุมัติที่รอลงทะเบียน')+link('admin-bookings','ไปยังคำขอจอง','text-link'));
  let search=q.get('q')||'';
  return heading('จัดการงานศพ','ลงทะเบียนและเผยแพร่ข้อมูลที่ได้รับอนุญาต')+editor+panel('ค้นหางานศพ',form('funeral-search',field('ชื่อผู้วายชนม์','q',search,'search',false),'ค้นหา')+table(['ผู้วายชนม์','ศาลา','ช่วงวันที่','สถานะ','เผยแพร่','จัดการ'],f.filter(x=>x.name.toLowerCase().includes(search.toLowerCase())).map(x=>[esc(x.name),esc(lookup(h,x.hall_id)),esc(th(x.start_date)+' – '+th(x.end_date)),status(x.status),pubState(x,x.published&&x.status!=='cancelled'),link(param('admin-funerals',{edit:x.id}),'แก้ไข','btn small secondary')+' '+link(param('admin-ceremonies',{funeral:x.id}),'กำหนดการ','btn small secondary')+' '+link(param('admin-finance',{funeral:x.id}),'ค่าใช้จ่าย','btn small secondary')])));
 }
 case 'admin-ceremonies':{
  let f=await funeralList(),events=await rows(db,'ceremonies','*',x=>x.order('event_date').order('event_time')),edit=events.find(x=>x.id===q.get('edit')),fid=edit?.funeral_id||q.get('funeral')||'';
  let titles=['พิธีรดน้ำศพ','พิธีสวดพระอภิธรรม','พิธีฌาปนกิจ','พิธีพระราชทานเพลิงศพ','พิธีบรรจุศพ','พิธีเก็บอัฐิ'];let title=edit?.title||'พิธีสวดพระอภิธรรม';if(!titles.includes(title))titles.push(title);
  return heading('กำหนดการประกอบพิธี','บันทึกวัน เวลา และสถานที่')+panel(edit?'แก้ไขกำหนดการ':'เพิ่มกำหนดการ',f.length?form('ceremony',hidden('id',edit?.id||'')+sel('งานศพ','funeral_id',funeralOptions(f),fid)+field('ชื่อพิธี','title',title,'text',true,'maxlength="150" list="ceremony-types"')+`<datalist id="ceremony-types">${titles.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`+field('วันที่','event_date',edit?.event_date||f.find(x=>x.id===fid)?.start_date||dateNow(),'date')+field('เวลา','event_time',edit?.event_time?.slice(0,5)||'19:00','time')+field('สถานที่เพิ่มเติม','location',edit?.location||'','text',false)+check('เผยแพร่กำหนดการบนเว็บไซต์และจอดิจิทัล (เมื่องานศพเปิดเผยแพร่)','published',edit?.published??true)):empty('กรุณาลงทะเบียนงานศพก่อน'))+panel('ปฏิทินพิธี',(fid?link('admin-ceremonies','แสดงทุกงาน','text-link'):'')+table(['วันที่','เวลา','ผู้วายชนม์','พิธี','สถานที่','เผยแพร่','จัดการ'],events.filter(x=>!fid||x.funeral_id===fid).map(x=>[esc(th(x.event_date)),esc(x.event_time.slice(0,5)),esc(lookup(f,x.funeral_id)),esc(x.title),esc(x.location),ceremonyState(x,f.find(y=>y.id===x.funeral_id)),link(param('admin-ceremonies',{edit:x.id}),'แก้ไข','btn small secondary')+' '+btn('ลบ',`data-action="delete-ceremony" data-id="${esc(x.id)}"`,'small danger')])));
 }
 case 'admin-services':{
  let s=await rows(db,'services','*',x=>x.order('category')),edit=s.find(x=>x.id===q.get('edit'))||{};
  return heading('จัดการสินค้าและบริการ','กำหนดรายการและอัตราค่าบริการที่ได้รับการยืนยัน')+panel(edit.id?'แก้ไขบริการ':'เพิ่มบริการ',form('service',hidden('id',edit.id||'')+field('ชื่อบริการ','name',edit.name||'')+field('หมวดหมู่','category',edit.category||'')+field('ราคา (บาท) — 0 = ติดต่อสอบถาม','price',edit.price??0,'number',true,'min="0" max="9999999999.99" step="0.01"')+area('รายละเอียด','description',edit.description||'')+check('เปิดเผยรายการบริการ','active',edit.active??true)))+panel('รายการบริการ',table(['ชื่อ','หมวด','ราคา','สถานะ','จัดการ'],s.map(x=>[esc(x.name),esc(x.category),money(x.price),pubState(x,x.active),link(param('admin-services',{edit:x.id}),'แก้ไข','btn small secondary')])) )+marketPricePanel();
 }
 case 'admin-finance':return financePage(q);
 case 'admin-payment-config':return paymentConfigPage();
 case 'admin-payment-requests':return paymentReviewPage(q);
 case 'admin-news':{
  let n=await rows(db,'announcements','*',x=>x.order('created_at',{ascending:false})),edit=n.find(x=>x.id===q.get('edit'))||{};
  return heading('ข่าวประชาสัมพันธ์')+panel(edit.id?'แก้ไขประกาศ':'เพิ่มประกาศ',form('announcement',hidden('id',edit.id||'')+field('หัวข้อ','title',edit.title||'')+area('รายละเอียด','body',edit.body||'',true)+check('เผยแพร่บนเว็บไซต์','published',edit.published??false)))+panel('รายการประกาศ',table(['หัวข้อ','วันที่','สถานะ','จัดการ'],n.map(x=>[esc(x.title),esc(th(x.created_at)),pubState(x,x.published),link(param('admin-news',{edit:x.id}),'แก้ไข','btn small secondary')+' '+btn('ลบ',`data-action="delete-announcement" data-id="${esc(x.id)}"`,'small danger')])));
 }
 case 'admin-displays':{
  let [d,h]=await Promise.all([rows(db,'displays','*',x=>x.order('name')),hallList(true)]),edit=d.find(x=>x.id===q.get('edit'))||{};
  return heading('จอแสดงผลดิจิทัล','ตั้งค่าหน้าจอรวม หน้าศาลา หรือฌาปนสถาน')+panel('กำหนดหน้าจอ',form('display',hidden('id',edit.id||'')+field('ชื่อหน้าจอ','name',edit.name||'')+sel('รูปแบบ','mode',[opt('all','รวมทุกศาลา'),opt('hall','เฉพาะศาลา'),opt('cremation','พิธีฌาปนกิจ')],edit.mode||'all')+sel('ศาลา (เลือกเฉพาะโหมดศาลา)','hall_id',hallOptions(h,'ไม่ระบุ'),edit.hall_id||'',false)+field('เวลาหมุนเวียน (วินาที)','rotation_seconds',edit.rotation_seconds??12,'number',true,'min="5" max="120" step="1"')+check('เปิดใช้งานจอ','active',edit.active??true)))+panel('ลิงก์สำหรับจอประชาสัมพันธ์',`<div class="button-row">${link('signage','จอรวม','btn')}${link(param('signage',{mode:'cremation'}),'จอฌาปนกิจ','btn secondary')}</div>`+table(['ชื่อจอ','รูปแบบ','ศาลา','สถานะ','จัดการ'],d.map(x=>[esc(x.name),esc(({all:'รวม',hall:'ศาลา',cremation:'ฌาปนกิจ'})[x.mode]),esc(x.hall_id?lookup(h,x.hall_id):'–'),x.active?'เปิดใช้งาน':'ปิดใช้งาน',link(param('admin-displays',{edit:x.id}),'แก้ไข','btn small secondary')+' '+(x.active?`<a class="btn small" target="_blank" rel="noopener" href="${esc(routeHref(param('signage',{display:x.id})))}">เปิดจอ</a>`:'')])));
 }
 case 'admin-reports':return reportPage(q);
 case 'admin-publication':return publicationPage();
 case 'admin-content':return heading(L.cms,L.cmsHint)+panel(L.cmsTitle,cmsReady?form('site-content',field(L.heroTitle,'hero_title',siteContent.hero_title||TEMPLE.hero_title,'text',true,'maxlength="160"')+area(L.heroSubtitle,'hero_subtitle',siteContent.hero_subtitle||TEMPLE.hero_subtitle,true)+area(L.aboutText,'about_text',siteContent.about_text||TEMPLE.history,true)+`<label class="full">${esc(L.heroPhoto)}<input name="hero" type="file" accept="image/jpeg,image/png,image/webp"></label>`+(siteContent.hero_path?check(L.removePhoto,'remove_hero'):'')+check(L.publishPhoto,'photo_permission'),L.save):empty(L.cmsError))+panel(L.services,link('admin-services',L.services,'btn secondary'))+panel(L.newsLatest,link('admin-news',L.newsLatest,'btn secondary'))+panel(L.contact,link('admin-settings',L.contactShort,'btn secondary'));
 case 'admin-settings':return heading('ตั้งค่าระบบ')+panel('ข้อมูลการติดต่อและประชาสัมพันธ์',form('settings',field('ชื่อวัด','temple_name',settings.temple_name)+area('ช่องทางติดต่อ ที่อยู่ และเวลาทำการ','contact_text',settings.contact_text)+area('ข้อความแสดงบนจอ','signage_message',settings.signage_message)+field('เวลาหมุนเวียนเริ่มต้น (วินาที)','signage_seconds',settings.signage_seconds,'number',true,'min="5" max="120" step="1"')))+panel('บัญชีเจ้าหน้าที่',`<p>จัดการสิทธิ์บัญชีเจ้าหน้าที่ผ่าน Supabase Authentication และตารางสิทธิ์ในฐานข้อมูลโดยผู้ดูแลระบบ</p>${link('forgot','เปลี่ยนรหัสผ่าน','text-link')}`);
 case 'admin-audit':{
  if(role!=='admin')return heading('ไม่อนุญาตให้เข้าถึง');
  let a=result(await db.rpc('staff_audit_log'))||[];
  return heading('ประวัติการใช้งาน','แสดง 500 รายการล่าสุด')+table(['วันเวลา','บัญชี (UID)','ตาราง','การดำเนินการ','รหัสรายการ'],plain(a.map(x=>[new Date(x.created_at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'}),x.actor_id,x.table_name,x.action,x.entity_id])));
 }
 default:return heading('ไม่พบหน้า')+link('admin','กลับภาพรวม','btn');
 }
}
async function publicationPage(){
 const specs=[['halls','ศาลา','admin-halls','halls','active'],['services','บริการ','admin-services','services','active'],['funerals','งานศพ','admin-funerals','schedule','published'],['ceremonies','กำหนดการ','admin-ceremonies','schedule','published'],['announcements','ข่าว','admin-news','news','published'],['displays','จอดิจิทัล','admin-displays','schedule','active']];
 const comparisons=await Promise.all(specs.map(async ([t,label,adminRoute,publicRoute,flag])=>{
  const all=await rows(db,t);
  try{const visible=await rows(pub,t,t==='funerals'?FIELDS:'*');return {t,label,adminRoute,publicRoute,all,visible,ids:new Set(visible.map(x=>x.id)),flag};}
  catch(e){return {t,label,adminRoute,publicRoute,all,visible:null,flag,error:e.code||e.status||'API'};}
 }));
 const funerals=comparisons.find(c=>c.t==='funerals').all;
 const eligible=(c,x)=>c.t==='funerals'?publicFuneral(x):c.t==='ceremonies'?x.published&&publicFuneral(funerals.find(f=>f.id===x.funeral_id)):x[c.flag];
 const state=(c,x)=>c.ids.has(x.id)?'<span class="pub-state live">แสดงได้</span>':eligible(c,x)?'<span class="pub-state waiting">เปิดแล้ว แต่ API ยังไม่แสดง</span>':c.t==='ceremonies'&&x.published?'<span class="pub-state off">งานศพยังไม่เผยแพร่</span>':'<span class="pub-state off">ไม่เผยแพร่</span>';
 return heading('ตรวจสอบการเผยแพร่','เปรียบเทียบสถานะที่เจ้าหน้าที่กำหนดกับข้อมูลที่ผู้เข้าชมอ่านได้จริง')+
 panel('สถานะข้อมูลสาธารณะ',`<p>เมื่อเปิดเผยแพร่และบันทึก ข้อมูลจะถูกอ่านจากฐานข้อมูลโดยตรง ไม่ต้อง Deploy เว็บไซต์ซ้ำ</p><div class="button-row">${btn('ตรวจสอบใหม่','data-action="refresh"')}${link('home','เปิดเว็บไซต์หลัก','btn secondary')}</div>`+table(['หมวดข้อมูล','รายการทั้งหมด','ควรเผยแพร่','อ่านได้สาธารณะ','จัดการ'],comparisons.map(c=>[esc(c.label),esc(c.all.length),esc(c.all.filter(x=>eligible(c,x)).length),c.visible?`<span class="pub-state live">${c.visible.length}</span>`:`<span class="pub-state waiting">${esc(c.error)}</span>`,link(c.adminRoute,'จัดการ','btn small secondary')+' '+link(c.publicRoute,'ดูหน้าเว็บ','btn small secondary')]))+
 `<p class="muted">กำหนดการในหน้าแรกและจอดิจิทัลแสดงเฉพาะวันนี้ หน้ากำหนดการสามารถดูทุกวันได้ การจองยังต้องตรวจสอบศาลาว่างและรออนุมัติ ข้อมูลเจ้าภาพ การชำระเงิน และรายงานภายในไม่เปิดเผยต่อสาธารณะ</p>`)+comparisons.map(c=>panel(c.label,c.visible?table(['รายการ','สถานะที่ผู้เข้าชมอ่านได้','จัดการ'],c.all.map(x=>[esc(x.name||x.title||x.id),state(c,x),link(param(c.adminRoute,{edit:x.id}),'แก้ไข','btn small secondary')])):`<p>อ่านข้อมูลไม่สำเร็จ: ${esc(c.error)} — ตรวจ SQL 05 และ API Key</p>`)).join('');
}
async function financePage(q){
 let f=await funeralList(),fid=q.get('funeral')||'',funeral=f.find(x=>x.id===fid);
 let content=heading('ค่าใช้จ่ายและการรับเงิน','บันทึกค่าใช้จ่ายและรายการรับชำระ')+`<div class="button-row">${link(param('admin-payment-requests',{funeral:fid}),'ตรวจสอบสลิปและรายการแจ้งชำระ','btn')}${role==='admin'?link('admin-payment-config','ตั้งค่าบัญชีรับเงิน','btn secondary'):''}</div>`+panel('เลือกงานศพ',form('finance-select',sel('งานศพ','funeral',funeralOptions(f),fid),'แสดงข้อมูล'));
 if(!funeral)return content;
 let [c,p,s]=await Promise.all([rows(db,'charges','*',x=>x.eq('funeral_id',fid).order('created_at')),rows(db,'payments','*',x=>x.eq('funeral_id',fid).order('paid_date')),rows(db,'services','*',x=>x.eq('active',true).order('name'))]);
 let total=c.reduce((n,x)=>n+Number(x.unit_price)*x.quantity,0),paid=p.reduce((n,x)=>n+Number(x.amount),0);
 return content+`<div class="metrics three">${metric('ค่าใช้จ่าย',money(total),'บาท')}${metric('รับชำระ',money(paid),'บาท')}${metric('คงเหลือ',money(total-paid),'บาท')}</div>`+panel('เพิ่มค่าใช้จ่าย',form('charge',hidden('funeral_id',fid)+sel('บริการ','service_id',[opt('','ระบุรายการเอง'),...s.map(x=>opt(x.id,x.name+' · '+money(x.price)+' บาท'))],'',false)+field('ชื่อรายการ (กรณีระบุเอง)','label','','text',false)+field('จำนวน','quantity',1,'number',true,'min="1" step="1"')+field('ราคาต่อหน่วย (กรณีระบุเอง)','unit_price',0,'number',true,'min="0" max="9999999999.99" step="0.01"'))+table(['รายการ','จำนวน','ราคาต่อหน่วย','รวม','จัดการ'],c.map(x=>[esc(x.label),esc(x.quantity),money(x.unit_price),money(x.quantity*x.unit_price),btn('ลบ',`data-action="delete-charge" data-id="${esc(x.id)}"`,'small danger')])))+panel('บันทึกการรับเงิน',form('payment',hidden('funeral_id',fid)+field('จำนวนเงิน (บาท)','amount','','number',true,'min="0.01" max="9999999999.99" step="0.01"')+sel('วิธีชำระ','method',[opt('เงินสด','เงินสด'),opt('โอนเงิน','โอนเงิน'),opt('อื่น ๆ','อื่น ๆ')])+field('วันที่รับเงิน','paid_date',dateNow(),'date')+field('หมายเลขอ้างอิง / หมายเหตุ','reference','','text',false))+table(['วันที่','จำนวนเงิน','วิธีชำระ','อ้างอิง','จัดการ'],p.map(x=>[esc(th(x.paid_date)),money(x.amount),esc(x.method),esc(x.reference),x.method==='โอนเงิน (ตรวจสอบสลิป)'?'ผ่านการตรวจสอบสลิป':btn('ลบ',`data-action="delete-payment" data-id="${esc(x.id)}"`,'small danger')]))+btn('พิมพ์สรุปค่าใช้จ่าย','data-action="print"','secondary'));
}
let reportRows=[];
async function reportPage(q){
 let from=q.get('from')||dateNow().slice(0,7)+'-01',to=q.get('to')||dateNow();
 let valid=/^\d{4}-\d{2}-\d{2}$/.test(from)&&/^\d{4}-\d{2}-\d{2}$/.test(to)&&from<=to;
 let content=heading('รายงานและสถิติ')+panel('ช่วงวันที่',form('report-filter',field('ตั้งแต่','from',from,'date')+field('ถึง','to',to,'date'),'แสดงรายงาน'));
 if(!valid)return content+empty('กรุณาเลือกช่วงวันที่ให้ถูกต้อง');
 let [f,h,p]=await Promise.all([rows(db,'funerals','*',x=>x.gte('start_date',from).lte('start_date',to).order('start_date')),hallList(true),rows(db,'payments','*',x=>x.gte('paid_date',from).lte('paid_date',to).order('paid_date'))]);
 reportRows=[['วันที่','จำนวนเงิน','วิธีชำระ','รหัสงานศพ'],...p.map(x=>[x.paid_date,x.amount,x.method,x.funeral_id])];
 return content+`<div class="metrics three">${metric('งานศพเริ่มในช่วงที่เลือก',f.length,'งาน')}${metric('ยอดรับเงิน',money(p.reduce((n,x)=>n+Number(x.amount),0)),'บาท')}${metric('รายการรับชำระ',p.length,'รายการ')}</div>`+panel('รายการงานศพ',table(['ชื่อ','ศาลา','วันที่เริ่ม','สถานะ'],f.map(x=>[esc(x.name),esc(lookup(h,x.hall_id)),esc(th(x.start_date)),status(x.status)])))+panel('รายการรับชำระ',table(['วันที่','จำนวนเงิน','วิธีชำระ'],p.map(x=>[esc(th(x.paid_date)),money(x.amount),esc(x.method)]))+`<div class="button-row">${btn('ส่งออก CSV','data-action="export"','secondary')}${btn('พิมพ์รายงาน','data-action="print"','secondary')}</div><p class="subtle">รายงานแสดงไม่เกิน 1,000 รายการต่อชุด ควรแบ่งช่วงวันที่หากข้อมูลมีจำนวนมาก</p>`);
}

async function signagePage(q){
 let d=q.get('display'),mode=q.get('mode')==='cremation'?'cremation':q.get('hall')?'hall':'all',hall=q.get('hall')||'',seconds=settings.signage_seconds,name='กำหนดการประกอบพิธีประจำวัน';
 if(d){let x=(await rows(pub,'displays','*',z=>z.eq('id',d)))[0];if(!x)return `<div class="container section">${heading('หน้าจอนี้ปิดใช้งานหรือไม่พบข้อมูล')}${link('home','กลับหน้าหลัก','btn')}</div>`;mode=x.mode;hall=x.hall_id||'';seconds=x.rotation_seconds;name=x.name}
 if(mode==='cremation'&&!d)name='กำหนดการพิธีฌาปนกิจ';
 if(hall&&!d){let h=await hallList();name='กำหนดการ '+lookup(h,hall)}
 let e=await publicEvents(dateNow(),'',hall,mode),images=await Promise.all(e.map(x=>signedPhoto(pub,x.funeral.photo_path)));
 let pages=[];for(let i=0;i<e.length;i+=3)pages.push(e.slice(i,i+3).map((x,j)=>`<article class="sign-event">${images[i+j]?`<img class="sign-portrait" src="${esc(images[i+j])}" alt="ภาพผู้วายชนม์">`:'<div class="sign-portrait" aria-hidden="true">✦</div>'}<div class="sign-info"><small>${esc(x.hallName)}</small><h2>${esc(x.funeral.name)}</h2><div>${esc(x.title)} · ${esc(x.location||x.hallName)}</div></div><strong>${esc(x.event_time.slice(0,5))} น.</strong></article>`).join(''));
 if(!pages.length)pages.push(`<div class="sign-empty"><div><h2>ไม่มีกำหนดการที่เผยแพร่ในวันนี้</h2><p>กรุณาตรวจสอบข้อมูลเพิ่มเติมกับเจ้าหน้าที่</p></div></div>`);
 signPage=signPage%pages.length;
 return `<div class="signage" data-seconds="${esc(seconds)}"><header class="sign-head"><div><p class="eyebrow">WAT PREM PRACHA</p><h1>${esc(settings.temple_name)}</h1><p>${esc(name)}</p></div><div class="sign-date"><strong id="sign-clock">--:--</strong><div>${esc(th(dateNow()))}</div></div></header><main class="sign-main">${pages.map((p,i)=>`<div class="sign-page" ${i!==signPage?'hidden':''}>${p}</div>`).join('')}</main><footer class="sign-footer"><span>${esc(settings.signage_message)}</span><span id="sign-counter">${signPage+1} / ${pages.length}</span></footer><div class="sign-controls">${btn('เต็มหน้าจอ','data-action="fullscreen"','small')}${btn('อัปเดตข้อมูล','data-action="refresh"','small')}${link('home','กลับเว็บไซต์','btn small')}</div></div>`;
}
function startSignage(){
 const sec=Number($('.signage')?.dataset.seconds)||12;
 const tick=()=>{let c=$('#sign-clock');if(c)c.textContent=new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date())};
 tick();let last=Date.now();
 signTimer=setInterval(()=>{tick();if(Date.now()-last>=sec*1000){last=Date.now();let pages=[...document.querySelectorAll('.sign-page')];if(pages.length){signPage=(signPage+1)%pages.length;pages.forEach((p,i)=>p.hidden=i!==signPage);let c=$('#sign-counter');if(c)c.textContent=`${signPage+1} / ${pages.length}`}}},1000);
 signRefresh=setInterval(()=>render(true),60000);
}
function errorMessage(e){
 if(Object.hasOwn(paymentErrors,e.message))return paymentErrors[e.message];
 if(['PGRST202','PGRST205','42P01','42703','PGRST204'].includes(e.code)&&/payment_(?:config|requests|request)|submit_payment_request|review_payment_request/i.test(e.message||''))return 'ยังไม่ได้ติดตั้งระบบชำระเงิน กรุณารัน database/06_payment_requests_v6.sql';
 if(/abort|failed to fetch|networkerror|load failed/i.test(e.message||''))return 'เชื่อมต่อฐานข้อมูลไม่สำเร็จหรือหมดเวลารอ กรุณาตรวจสอบเครือข่ายแล้วลองใหม่';
 if(/Invalid API key/i.test(e.message||''))return 'API Key ไม่ถูกต้อง กรุณาตรวจสอบ public/config.js ให้ตรงกับ Supabase Project';
 if(e.code==='42703'||e.code==='PGRST204')return 'โครงสร้างฐานข้อมูลยังไม่ครบ กรุณารัน database/05_direct_publication_v5.sql';
 if(e.code==='PGRST205')return 'ไม่พบตารางใน Data API กรุณาตรวจสอบ SQL migrations และ schema public';
 if(e.code==='23P01')return 'ไม่สามารถอนุมัติได้ เนื่องจากศาลาถูกจองในช่วงวันที่ซ้ำกัน';
 if(e.code==='23503')return 'ไม่สามารถดำเนินการได้ เนื่องจากรายการนี้เชื่อมโยงกับข้อมูลอื่น';
 if(e.code==='23505')return 'พบข้อมูลซ้ำ กรุณาตรวจสอบรายการเดิม';
 if(e.code==='23514')return 'ข้อมูลไม่เป็นไปตามเงื่อนไข กรุณาตรวจสอบวัน เวลา และรายละเอียด';
 if(e.code==='42501')return 'บัญชีนี้ไม่มีสิทธิ์ดำเนินการ หรือยังไม่ได้ตั้งค่าสิทธิ์ฐานข้อมูล';
 if(e.code==='PGRST116')return 'ไม่พบรายการหรือรายการถูกเปลี่ยนแปลง กรุณาโหลดข้อมูลใหม่';
 if(e.code==='PGRST202')return 'ยังไม่ได้ติดตั้งส่วนเชื่อมต่อฐานข้อมูล กรุณาแจ้งผู้ดูแลระบบ';
 if(e.code==='otp_expired'||e.code==='invalid_otp'||/token has expired or is invalid|otp.*expired/i.test(e.message))return 'รหัส OTP ไม่ถูกต้องหรือหมดอายุ กรุณาตรวจสอบรหัสล่าสุดหรือขอรหัสใหม่';
 if(e.code==='over_email_send_rate_limit'||e.code==='over_request_rate_limit'||e.status===429||/rate limit|security purposes.*seconds/i.test(e.message))return 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่ หากถึงโควตาส่งอีเมลของระบบ อาจต้องรอนานขึ้น';
 if(e.code==='email_address_not_authorized')return 'ระบบส่งอีเมลยังไม่อนุญาตผู้รับนี้ กรุณาติดต่อผู้ดูแลระบบเพื่อตั้งค่า SMTP';
 if(e.message==='Invalid login credentials')return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
 if(/email not confirmed/i.test(e.message))return 'กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ';
 if(e.code==='local')return e.message;
 return 'ไม่สามารถดำเนินการได้ กรุณาตรวจสอบข้อมูลหรือการเชื่อมต่อแล้วลองใหม่';
}
const localError=m=>{let e=new Error(m);e.code='local';throw e};
async function render(quiet=false){
 const generation=++renderCount;
 clearInterval(signTimer);clearInterval(signRefresh);signTimer=signRefresh=null;
 let [page,q]=getRoute();
 let admin=page.startsWith('admin');
 try{
  if(!quiet){app.setAttribute('aria-busy','true');if(!notice)feedback('busy','กำลังโหลดข้อมูล…');if(!app.querySelector('main'))app.innerHTML=`<div class="container section"><h1>วัดเปรมประชา</h1><p>กำลังโหลดข้อมูล…</p></div>`}
  if(admin&&!user){go('login');return}
  if(admin&&!isStaff()){app.innerHTML=shell(heading('ไม่อนุญาตให้เข้าถึง','หน้านี้สำหรับเจ้าหน้าที่ผู้ได้รับอนุญาต')+link('home','กลับหน้าแรก','btn'),page);return}
  if(page==='signage'||['home','about','contact'].includes(page)){try{await loadSettings()}catch(e){console.warn(e.code||e.message)}}
  let body=page==='signage'?await signagePage(q):admin?await adminPage(page,q):await publicPage(page,q);
  if(generation!==renderCount)return;
  app.innerHTML=page==='signage'?body:admin?adminShell(body,page):shell(body,page);
  app.classList.toggle('admin-body',admin);
  document.title=`${admin?'ระบบเจ้าหน้าที่':page==='signage'?'ป้ายประชาสัมพันธ์':'บริการข้อมูลพิธีศพ'} | ${settings.temple_name}`;
  if(page==='signage')startSignage();
  if(!quiet){window.scrollTo(0,0);const n=$('#notice');if(n?.textContent)feedback(n.classList.contains('error')?'error':'ok',n.textContent);else if(!operationCount)clearBusy();}
 }catch(e){if(generation!==renderCount)return;console.error(e.code||e.message);const body=heading('ไม่สามารถโหลดข้อมูลได้')+panel('การเชื่อมต่อ',`<p>${esc(errorMessage(e))}</p>${e.code?`<p class="muted">รหัสข้อผิดพลาด: ${esc(e.code)}</p>`:''}${btn('ลองใหม่','data-action="refresh"')} ${link(admin?'admin':'home','กลับหน้าหลัก','btn secondary')}`);app.innerHTML=admin&&isStaff()?adminShell(body,page):shell(body,'error');feedback('error',errorMessage(e))}
 finally{if(generation===renderCount){app.removeAttribute('aria-busy');clearBusy()}}

}
const textValue=(f,k)=>String(f.get(k)||'').trim();
const pick=(f,...keys)=>Object.fromEntries(keys.map(k=>[k,textValue(f,k)]));
function dateRange(a,b,maxDays=366){let re=/^\d{4}-\d{2}-\d{2}$/;return re.test(a)&&re.test(b)&&a<=b&&(Date.parse(b)-Date.parse(a))/86400000<=maxDays}
function validDates(a,b,publicRequest=false){if(!dateRange(a,b)||publicRequest&&a<dateNow())localError('กรุณาเลือกช่วงวันที่ให้ถูกต้อง (ไม่เกิน 366 วัน และไม่ย้อนหลังสำหรับคำขอออนไลน์)')}
function saved(page,message='บันทึกข้อมูลเรียบร้อยแล้ว'){notice={kind:'ok',msg:message};feedback('ok',message);return go(page)}
async function handleForm(kind,f){
 if(['submit-payment-request','payment-review-filter','review-payment-request','payment-config'].includes(kind))return handlePaymentForm(kind,f);
 if(!['login','register','verify-email','forgot','reset','search','availability','booking','profile'].includes(kind)&&!isStaff())localError('เฉพาะเจ้าหน้าที่ผู้ได้รับอนุญาต');
 const v=k=>textValue(f,k),flag=k=>f.has(k),id=v('id');
 switch(kind){
 case 'login':{
  const email=v('email');
  const response=await db.auth.signInWithPassword({email,password:String(f.get('password')||'')});
  if(response.error&&(response.error.code==='email_not_confirmed'||/email not confirmed/i.test(response.error.message||''))){
   verificationEmail=email;notice={kind:'error',msg:'บัญชียังไม่ได้ยืนยันอีเมล กรุณากรอกรหัส OTP หรือกดส่งรหัสใหม่'};go('verify-email');break;
  }
  result(response);await authState();verificationEmail='';saved(isStaff()?'admin':'account','เข้าสู่ระบบเรียบร้อยแล้ว');break;
 }
 case 'register':{
  let p=String(f.get('password')||'');if(p.length<12||!flag('consent'))localError('กรุณากรอกข้อมูลและรับทราบการใช้ข้อมูล');
  const email=v('email');verificationEmail=email;
  let data=result(await db.auth.signUp({email,password:p,options:{data:{full_name:v('full_name')},emailRedirectTo:location.origin+location.pathname}}));
  if(data.session){await authState();verificationEmail='';saved(isStaff()?'admin':'account','สมัครสมาชิกเรียบร้อยแล้ว');break;}
  markOtpRequested(email);saved('verify-email','กรุณาตรวจสอบอีเมลเพื่อรับรหัส OTP หากเคยสมัครไว้แล้ว สามารถขอรหัสใหม่หรือกลับไปเข้าสู่ระบบได้');break;
 }
 case 'verify-email':{
  const email=v('email'),token=v('token');verificationEmail=email;
  if(!/^[0-9]{6,10}$/.test(token))localError('กรุณากรอกรหัส OTP ที่เป็นตัวเลขตามอีเมลที่ได้รับ');
  const data=result(await db.auth.verifyOtp({email,token,type:'email'}));
  if(!data?.session){saved('login','ยืนยันอีเมลเรียบร้อยแล้ว กรุณาเข้าสู่ระบบ');break;}
  await authState();verificationEmail='';otpRequestedAt.delete(emailKey(email));saved(isStaff()?'admin':'account','ยืนยันอีเมลและเข้าสู่ระบบเรียบร้อยแล้ว');break;
 }
 case 'forgot':result(await db.auth.resetPasswordForEmail(v('email'),{redirectTo:location.origin+location.pathname+'?reset=1'}));saved('login','หากอีเมลนี้ลงทะเบียนไว้ ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้');break;
 case 'reset':{let p=String(f.get('password')||'');if(!user||p.length<12)localError('กรุณาเปิดลิงก์จากอีเมลและตั้งรหัสผ่านอย่างน้อย 12 ตัวอักษร');result(await db.auth.updateUser({password:p}));history.replaceState(null,'',location.pathname+'#account');saved('account','เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');break}
 case 'search':await go(param('schedule',pick(f,'q','date','hall')));break;
 case 'availability':validDates(v('from'),v('to'),true);await go(param('booking',{...pick(f,'from','to'),hall:getRoute()[1].get('hall')||''}));break;
 case 'booking':
 case 'walk-in':{
  if(!user)localError('กรุณาเข้าสู่ระบบ');
  if(kind==='booking'&&!flag('consent'))localError('กรุณารับทราบเงื่อนไขการส่งคำขอ');
  let p=pick(f,'hall_id','deceased_name','contact_name','phone','start_date','end_date','note');validDates(p.start_date,p.end_date,kind==='booking');
  let b=await save('bookings',{...p,user_id:kind==='walk-in'?null:user.id});
  saved(kind==='walk-in'?'admin-bookings':'account','ส่งคำขอเรียบร้อยแล้ว หมายเลขคำขอ '+b.id+' · รอเจ้าหน้าที่พิจารณา');break;
 }
 case 'profile':if(!user)localError('กรุณาเข้าสู่ระบบ');result(await db.from('profiles').upsert({id:user.id,...pick(f,'full_name','phone')}).select('id').single());saved('account');break;
 case 'hall':await save('halls',{...pick(f,'name','description'),capacity:Number(v('capacity')),active:flag('active')},id);saved('admin-halls');break;
 case 'decision':{
  let st=v('status');if(!['approved','rejected','cancelled'].includes(st))localError('สถานะไม่ถูกต้อง');
  result(await db.from('bookings').update({status:st,decision_note:v('decision_note')}).eq('id',id).eq('status','pending').select('id').single());saved(param('admin-bookings',{status:st}),'บันทึกผลการพิจารณาเรียบร้อยแล้ว');break;
 }
 case 'funeral-search':go(param('admin-funerals',{q:v('q')}));break;
 case 'funeral':{
  let old=id?(await rows(db,'funerals','*',q=>q.eq('id',id)))[0]:null;
  if(id&&!old)localError('ไม่พบงานศพ');
  let b=(await rows(db,'bookings','*',q=>q.eq('id',v('booking_id')).eq('status','approved')))[0];if(!b)localError('ไม่พบคำขอจองที่อนุมัติแล้ว');
  let p={name:v('name'),age:v('age')===''?null:Number(v('age')),status:v('status'),published:flag('published')};
  if(p.status==='cancelled')p.published=false;
  let oldPath=old?.photo_path||null,uploaded=null,file=f.get('portrait');
  if(file&&file.size){
   const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};if(!types[file.type]||file.size>5242880)localError('กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ไม่เกิน 5 MB');
   uploaded=crypto.randomUUID()+'.'+types[file.type];
   result(await db.storage.from('funeral-portraits').upload(uploaded,file,{contentType:file.type,upsert:false}));
   p.photo_path=uploaded;
  }else if(flag('remove_photo'))p.photo_path=null;
  if(!id)Object.assign(p,{booking_id:b.id,hall_id:b.hall_id,start_date:b.start_date,end_date:b.end_date});
  try{await save('funerals',p,id)}catch(e){if(uploaded)await db.storage.from('funeral-portraits').remove([uploaded]);throw e}
  if(oldPath&&Object.hasOwn(p,'photo_path')&&p.photo_path!==oldPath){let r=await db.storage.from('funeral-portraits').remove([oldPath]);if(r.error){saved('admin-funerals','บันทึกงานศพแล้ว แต่ไม่สามารถลบไฟล์ภาพเดิมจากพื้นที่จัดเก็บได้ กรุณาแจ้งผู้ดูแลระบบ');break}}
  saved('admin-funerals');break;
 }
 case 'ceremony':{
  let p=pick(f,'funeral_id','title','event_date','event_time','location'),funeral=(await rows(db,'funerals','id,start_date,end_date',q=>q.eq('id',p.funeral_id)))[0];
  if(!funeral||p.event_date<funeral.start_date||p.event_date>funeral.end_date)localError('วันที่ประกอบพิธีต้องอยู่ในช่วงวันที่จองศาลา');
  p.published=flag('published');await save('ceremonies',p,id);saved(param('admin-ceremonies',{funeral:p.funeral_id}));break;
 }
 case 'service':await save('services',{...pick(f,'name','category','description'),price:Number(v('price')),active:flag('active')},id);saved('admin-services');break;
 case 'finance-select':if(!v('funeral'))localError('กรุณาเลือกงานศพก่อนแสดงข้อมูล');await go(param('admin-finance',{funeral:v('funeral')}));break;
 case 'charge':{
  let p={funeral_id:v('funeral_id'),service_id:v('service_id')||null,label:v('label'),quantity:Number(v('quantity')),unit_price:Number(v('unit_price'))};
  if(p.service_id){let s=(await rows(db,'services','*',q=>q.eq('id',p.service_id).eq('active',true)))[0];if(!s)localError('ไม่พบรายการบริการที่เปิดใช้งาน');p.label=s.name;if(Number(s.price)>0)p.unit_price=Number(s.price);else if(!(p.unit_price>0))localError('รายการนี้ยังไม่ระบุราคา กรุณาใส่ราคาที่ตกลงกับเจ้าภาพจริง')}
  if(!p.label)localError('กรุณาระบุชื่อรายการค่าใช้จ่าย');
  await save('charges',p);saved(param('admin-finance',{funeral:p.funeral_id}));break;
 }
 case 'payment':await save('payments',{...pick(f,'funeral_id','method','paid_date','reference'),amount:Number(v('amount'))});saved(param('admin-finance',{funeral:v('funeral_id')}));break;
 case 'announcement':await save('announcements',{...pick(f,'title','body'),published:flag('published')},id);saved('admin-news');break;
 case 'display':{
  let mode=v('mode'),h=v('hall_id');if(mode==='hall'&&!h)localError('กรุณาเลือกศาลาสำหรับหน้าจอ');
  await save('displays',{name:v('name'),mode,hall_id:mode==='hall'?h:null,rotation_seconds:Number(v('rotation_seconds')),active:flag('active')},id);saved('admin-displays');break;
 }
 case 'report-filter':go(param('admin-reports',pick(f,'from','to')));break;
 case 'site-content':{
  if(!cmsReady)localError(L.cmsError);
  const file=f.get('hero');let path=siteContent.hero_path||null,uploaded=null;
  if(flag('remove_hero'))path=null;
  if(file&&file.size){const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};if(!types[file.type]||file.size>5242880||!flag('photo_permission'))localError(L.cmsHint);uploaded=crypto.randomUUID()+'.'+types[file.type];result(await db.storage.from('temple-site-media').upload(uploaded,file,{contentType:file.type,upsert:false}));path=uploaded;}
  try{await save('site_content',{...pick(f,'hero_title','hero_subtitle','about_text'),hero_path:path},1)}catch(e){if(uploaded)await db.storage.from('temple-site-media').remove([uploaded]);throw e}
  await loadSettings();saved('admin-content',L.cmsSuccess);break;
 }
 case 'settings':await save('settings',{...pick(f,'temple_name','contact_text','signage_message'),signage_seconds:Number(v('signage_seconds'))},1);await loadSettings();saved('admin-settings');break;
 default:localError('ไม่พบการดำเนินการ');
 }
}
function csvFile(){
 const safe=v=>{let s=String(v??'');if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 let blob=new Blob(['\uFEFF'+reportRows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='wat-prem-pracha-payments-'+dateNow()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
async function handleClick(a){
 let kind=a.dataset.action,id=a.dataset.id;
 if(kind==='print-payment-summary'){if(!user||getRoute()[0]!=='payment')localError('กรุณาเปิดรายการค่าใช้จ่ายของคุณก่อน');window.print();return}
 if(kind==='photo-view'){showPhoto(id);return}
 if(kind==='photo-close'){$('#photo-dialog')?.close();return}
 if(kind==='photo-prev'||kind==='photo-next'){const p=photoById(id);if(!p)return;const group=TEMPLE_PHOTOS.filter(x=>x.group===p.group),i=group.findIndex(x=>x.id===id);showPhoto(group[(i+(kind==='photo-next'?1:-1)+group.length)%group.length].id);return}
 if(kind==='toggle-nav'){let n=$('#public-nav');if(n){let open=n.classList.toggle('open');a.setAttribute('aria-expanded',String(open))}return}
 if(kind==='resend-signup-otp'){
  const f=app.querySelector('form[data-form="verify-email"]'),emailInput=f?.querySelector('input[name="email"]');
  if(!f||!emailInput||!emailInput.reportValidity()||f.dataset.busy==='1')return;
  const email=emailInput.value.trim(),elapsed=Date.now()-(otpRequestedAt.get(emailKey(email))||0);
  verificationEmail=email;
  if(elapsed<60000)localError('กรุณารอ '+Math.ceil((60000-elapsed)/1000)+' วินาทีก่อนขอรหัสใหม่');
  f.dataset.busy='1';const submitButton=f.querySelector('button[type=submit]');if(submitButton)submitButton.disabled=true;
  try{
   result(await db.auth.resend({type:'signup',email,options:{emailRedirectTo:location.origin+location.pathname}}));
   markOtpRequested(email);showNotice('ok','หากบัญชีนี้ยังไม่ได้ยืนยัน ระบบจะส่งรหัสใหม่ไปยังอีเมลที่ระบุ กรุณาใช้รหัสจากอีเมลล่าสุด');
   const tokenInput=f.querySelector('input[name="token"]');if(tokenInput){tokenInput.value='';tokenInput.focus()}
  }finally{delete f.dataset.busy;if(submitButton)submitButton.disabled=false}
  return;
 }
 if(kind==='logout'){result(await db.auth.signOut());user=role=null;verificationEmail='';reportRows=[];saved('home','ออกจากระบบเรียบร้อยแล้ว');return}
 if(kind==='refresh'){try{await loadSettings()}catch(e){console.warn(e.code||e.message)}await render();return}
 if(kind==='fullscreen'){if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();return}
 if(kind==='share'){await navigator.clipboard.writeText(location.href);showNotice('ok','คัดลอกลิงก์เรียบร้อยแล้ว');return}
 if(!isStaff())localError('เฉพาะเจ้าหน้าที่ผู้ได้รับอนุญาต');
 if(kind==='print'){window.print();return}
 if(kind==='export'){csvFile();return}
 if(!window.confirm('ยืนยันการดำเนินการนี้หรือไม่?'))return;
 if(kind==='cancel-booking'){result(await db.from('bookings').update({status:'cancelled'}).eq('id',id).eq('status','approved').select('id').single());saved('admin-bookings');return}
 let t=({'delete-ceremony':'ceremonies','delete-announcement':'announcements','delete-charge':'charges','delete-payment':'payments'})[kind];
 if(t){await remove(t,id);saved(location.hash.slice(1),'ลบรายการเรียบร้อยแล้ว');return}
 localError('ไม่พบการดำเนินการของปุ่มนี้');
}
app.addEventListener('invalid',e=>{const f=e.target.closest('form[data-form]');if(!f)return;feedback('error','กรุณาตรวจสอบช่อง '+(e.target.closest('label')?.childNodes[0]?.textContent?.trim()||'ที่ระบุ')+' — '+e.target.validationMessage)},true);
app.addEventListener('submit',async e=>{let f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();if(!f.reportValidity()||f.dataset.busy==='1')return;f.dataset.busy='1';const b=f.querySelector('button[type=submit]'),label=b?.textContent;const data=new FormData(f);operationCount++;if(b){b.disabled=true;b.textContent='กำลังดำเนินการ…'}feedback('busy','กำลังดำเนินการ…');try{await handleForm(f.dataset.form,data)}catch(err){console.error(err.code||err.message);showNotice('error',errorMessage(err))}finally{operationCount--;delete f.dataset.busy;if(b){b.disabled=false;b.textContent=label}clearBusy()}});
app.addEventListener('click',async e=>{const anchor=e.target.closest('a[href^="#"]');if(anchor&&!anchor.target&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();await go(anchor.getAttribute('href').slice(1)||'home');return}let a=e.target.closest('button[data-action]');if(!a||a.disabled)return;const instant=['photo-view','photo-close','photo-prev','photo-next','toggle-nav','print','print-payment-summary','export','fullscreen'].includes(a.dataset.action);const label=a.textContent;a.disabled=true;if(!instant){operationCount++;a.textContent='กำลังดำเนินการ…';feedback('busy','กำลังดำเนินการ…')}try{await handleClick(a)}catch(err){console.error(err.code||err.message);showNotice('error',errorMessage(err))}finally{a.disabled=false;if(!instant){operationCount--;a.textContent=label;clearBusy()}}});
window.addEventListener('hashchange',()=>{if(db)render();else init()});
// Refresh read-only public pages when returning to a tab; never overwrite an editable form.
window.addEventListener('focus',()=>{if(pub&&['home','halls','services','news','about','contact','memorial'].includes(getRoute()[0])&&!app.querySelector('dialog[open]')&&!app.hasAttribute('aria-busy'))render(true)});
async function init(){
 if(!configured||!sdk?.createClient){app.innerHTML=shell(heading('การเชื่อมต่อระบบ')+panel('สถานะระบบ',`<div class="empty">${!configured?'ยังไม่ได้กำหนดการเชื่อมต่อฐานข้อมูล กรุณาติดต่อผู้ดูแลระบบ':'ไม่สามารถโหลดส่วนเชื่อมต่อระบบ กรุณาตรวจสอบเครือข่ายและโหลดหน้าใหม่'}</div>`),'error');return}
 try{
 db=sdk.createClient(config.url,config.publishableKey,{global:{fetch:timedFetch},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 pub=sdk.createClient(config.url,config.publishableKey,{global:{fetch:timedFetch},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'wat-prem-pracha-public'}});
 try{await loadSettings()}catch(e){console.warn(e.code||e.message);notice={kind:'error',msg:L.offline}};await authState();
 db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){setTimeout(async()=>{try{await authState();go('reset')}catch(e){showNotice('error',errorMessage(e))}},0)}else if(event==='SIGNED_OUT'){if(user){user=role=null;reportRows=[];setTimeout(()=>go('home'),0)}}});
 if(new URLSearchParams(location.search).has('reset')&&user){history.replaceState(null,'',location.pathname+'#reset')}
 else if(location.hash.startsWith('#access_token=')||location.hash.startsWith('#error=')){history.replaceState(null,'',location.pathname+'#home')}
 await render();
 }catch(e){console.error(e.code||e.message);app.innerHTML=shell(heading('ไม่สามารถเชื่อมต่อระบบได้')+panel('สถานะระบบ',`<p>${esc(errorMessage(e))}</p><p>กรุณาตรวจสอบการตั้งค่าฐานข้อมูลและลองโหลดหน้าใหม่</p>`),'error')}
}
init();
