'use strict';
// Reference prices are independent of the temple's approved billable services.
const MARKET_PRICES=[
 {name:'ค่าใช้ศาลา',price:'4,000–5,000 บาท / วัน',source:'Funeral Plans · วัดมกุฏกษัตริยาราม',url:'https://funeral-plans.in.th/วัดมกุฏกษัตริยาราม/',note:'อัตราของวัดอื่น ใช้เปรียบเทียบเท่านั้น'},
 {name:'ค่าฌาปนกิจ',price:'4,000 บาท',source:'Funeral Plans · วัดธาตุทอง',url:'https://funeral-plans.in.th/wat_that_thong/',note:'ค่าเชื้อเพลิงตามข้อมูลของวัดอื่น ไม่รวมค่าใช้จ่ายอื่น'},
 {name:'ดอกไม้ประดับหน้าหีบ',price:'เริ่ม 5,000 บาท',source:'Aorest',url:'https://aorest.com/ดอกไม้งานศพ/',note:'ราคาเริ่มต้นของผู้ให้บริการ'},
 {name:'ดอกไม้หน้าเมรุ',price:'เริ่ม 5,000 บาท',source:'Aorest',url:'https://aorest.com/ดอกไม้งานศพ/',note:'ขึ้นอยู่กับขนาดและรูปแบบ'},
 {name:'พวงหรีดดอกไม้',price:'เริ่ม 1,300 บาท',source:'Aorest',url:'https://aorest.com/ดอกไม้งานศพ/',note:'ราคาเริ่มต้นของผู้ให้บริการ'},
 {name:'หีบศพแบบเรียบ',price:'1,500–2,500 บาท',source:'บุญกุศล',url:'https://www.boonguson.com/service-3-1',note:'รุ่นสีเรียบและลายผ้า'},
 {name:'หีบศพลายนูนทอง',price:'2,500–4,500 บาท',source:'บุญกุศล',url:'https://www.boonguson.com/service-3-1',note:'ราคาตามรุ่นและลวดลาย'},
 {name:'หีบศพลายมุก',price:'เริ่ม 4,500 บาท',source:'บุญกุศล',url:'https://www.boonguson.com/service-3-1',note:'ราคาเริ่มต้นตามรูปแบบ'},
 {name:'ดอกไม้หน้าศพ 7 กอ',price:'6,500 บาท',source:'เติมบุญ · LTB-Funeral02',url:'https://www.leedtermboon.com/พื้นที่จัดส่ง/ปทุมธานี',note:'ราคาที่ผู้ให้บริการประกาศสำหรับพื้นที่ปทุมธานี'}
];
const marketPricePanel=()=>panel('ราคาอ้างอิงสำหรับวางแผนค่าใช้จ่าย',`<div class="payment-info"><b>ราคาเปรียบเทียบจากผู้ให้บริการภายนอก</b><p>ตรวจสอบแหล่งข้อมูลเมื่อ 11 ธันวาคม 2569 ไม่ใช่อัตราค่าบริการที่วัดเปรมประชายืนยัน ราคาจริงและรายการที่มีให้บริการให้ประสานเจ้าหน้าที่ก่อนจองหรือชำระเงิน</p></div>`+table(['รายการ','ราคาอ้างอิง','รายละเอียด / ที่มา'],MARKET_PRICES.map(x=>[esc(x.name),`<strong class="price">${esc(x.price)}</strong>`,`${esc(x.note)}<br>${external(x.url,x.source)}`])));
const guideMarketPrices=['อ้างอิง 4,000–5,000 บาท/วัน (วัดอื่น)','','','อ้างอิง 4,000 บาท (วัดอื่น)','ดอกไม้เริ่ม 5,000 · พวงหรีดเริ่ม 1,300 บาท','หีบแบบเรียบ 1,500–2,500 บาท'];
const PAYMENT_TYPES={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const MAX_PAYMENT_FILE=5242880;
const paymentStatus=s=>`<span class="status status-${esc(s)}">${esc(({pending:'รอตรวจสอบ',approved:'รับชำระแล้ว',rejected:'ไม่ผ่านการตรวจสอบ'})[s]||s)}</span>`;
const paymentImageField=(label,name,required=false)=>`<label class="full">${esc(label)}<input type="file" name="${name}" accept="image/jpeg,image/png,image/webp" ${required?'required':''}></label>`;
const paymentFileValid=file=>file&&file.size>0&&file.size<=MAX_PAYMENT_FILE&&Object.hasOwn(PAYMENT_TYPES,file.type);
async function paymentImageUrl(bucket,path){if(!path)return '';try{const r=await db.storage.from(bucket).createSignedUrl(path,300);if(r.error)return '';const u=new URL(r.data.signedUrl);return u.protocol==='https:'&&u.hostname===new URL(config.url).hostname?u.href:''}catch{return ''}}
const paySum=(items,fn)=>Math.round(items.reduce((n,x)=>n+Number(fn(x)),0)*100)/100;
function paymentAmounts(charges,payments,requests){const total=paySum(charges,x=>Number(x.unit_price)*Number(x.quantity)),paid=paySum(payments,x=>x.amount),pending=paySum(requests.filter(x=>x.status==='pending'),x=>x.amount);return {total,paid,pending,due:Math.max(0,Math.round((total-paid)*100)/100),available:Math.max(0,Math.round((total-paid-pending)*100)/100)}}
async function ownPaymentContext(fid){
 if(!user)return null;
 const f=(await rows(db,'funerals','*',q=>q.eq('id',fid)))[0];
 if(!f||!['planned','active','completed'].includes(f.status))return null;
 const b=(await rows(db,'bookings','id,user_id,status',q=>q.eq('id',f.booking_id).eq('user_id',user.id).eq('status','approved')))[0];
 return b?f:null;
}
async function paymentPage(q){
 if(!user)return heading('แจ้งชำระเงิน')+panel('เข้าสู่ระบบก่อน',link('login','เข้าสู่ระบบ','btn'));
 const fid=q.get('funeral')||'';
 if(!/^[0-9a-f-]{36}$/i.test(fid))return heading('แจ้งชำระเงิน')+panel('เลือกรายการงานศพของคุณ',link('account','บัญชีของฉัน','btn'));
 const funeral=await ownPaymentContext(fid);
 if(!funeral)return heading('ไม่พบรายการที่มีสิทธิ์ชำระ')+link('account','กลับบัญชีของฉัน','btn');
 const [charges,payments,requests,configs]=await Promise.all([
  rows(db,'charges','*',x=>x.eq('funeral_id',fid).order('created_at')),
  rows(db,'payments','*',x=>x.eq('funeral_id',fid).order('paid_date',{ascending:false})),
  rows(db,'payment_requests','*',x=>x.eq('funeral_id',fid).eq('user_id',user.id).order('created_at',{ascending:false})),
  rows(db,'payment_config','*',x=>x.eq('id',1))]);
 const a=paymentAmounts(charges,payments,requests),cfg=configs[0];
 const qr=cfg?.enabled?await paymentImageUrl('temple-payment-qr',cfg.qr_path):'';
 const details=cfg?.enabled?`<div class="payment-destination">${qr?`<img class="payment-qr" src="${esc(qr)}" alt="QR รับเงินที่ผู้ดูแลระบบตั้งค่า"><a href="${esc(qr)}" class="text-link" target="_blank" rel="noopener noreferrer">เปิดภาพ QR สำหรับบันทึก</a>`:cfg.qr_path?'<p class="muted">ไม่สามารถโหลด QR ได้ กรุณาตรวจสอบกับเจ้าหน้าที่ก่อนโอน</p>':''}<div><h3>${esc(cfg.account_name)}</h3><p>${esc(cfg.bank_name)}<br><strong>${esc(cfg.account_number)}</strong></p><p class="news-body">${esc(cfg.instructions)}</p></div></div><p class="muted">กรุณาตรวจชื่อผู้รับในแอปธนาคารให้ตรงกับข้อมูลที่เจ้าหน้าที่แจ้ง และกรอกยอดชำระด้วยตนเอง ระบบไม่ตัดเงินอัตโนมัติ</p>`:empty('ยังไม่เปิดรับชำระผ่านการโอนออนไลน์ กรุณาติดต่อเจ้าหน้าที่');
 const canPay=cfg?.enabled&&(qr||cfg.bank_name&&cfg.account_number)&&a.available>0;
 const entry=canPay?form('submit-payment-request',hidden('funeral_id',fid)+field('จำนวนเงินที่โอน (บาท)','amount',a.available.toFixed(2),'number',true,`min="0.01" max="${a.available.toFixed(2)}" step="0.01"`)+field('วันที่โอนเงิน','paid_date',dateNow(),'date',true,`max="${dateNow()}"`)+field('หมายเลขอ้างอิงธุรกรรมในสลิป','reference','','text',true,'minlength="6" maxlength="100" autocomplete="off"')+paymentImageField('สลิปการโอน (JPG / PNG / WebP ไม่เกิน 5 MB)','slip',true)+check('ยืนยันว่าโอนเงินจริงและยอดตรงกับหลักฐานที่แนบ','confirm_payment',false,true),'ส่งหลักฐานการชำระเงิน'):(a.available<=0?empty(a.pending>0?'ยอดที่สามารถแจ้งชำระถูกกันไว้โดยรายการรอตรวจสอบแล้ว':'ไม่มียอดคงเหลือที่ต้องแจ้งชำระ'):empty('ยังไม่พร้อมรับแจ้งชำระ กรุณาติดต่อเจ้าหน้าที่'));
 return heading('ค่าใช้จ่ายและแจ้งชำระเงิน',funeral.name)+link('account','กลับบัญชีของฉัน','text-link')+`<div class="metrics three payment-metrics">${metric('ค่าใช้จ่ายทั้งหมด',money(a.total),'บาท')}${metric('รับชำระแล้ว',money(a.paid),'บาท')}${metric('ยอดคงเหลือ',money(a.due),'บาท')}${metric('รอตรวจสอบ',money(a.pending),'บาท')}${metric('ยอดที่แจ้งชำระเพิ่มได้',money(a.available),'บาท')}</div>`+
 panel('รายละเอียดค่าใช้จ่าย',table(['รายการ','จำนวน','ราคาต่อหน่วย','รวม'],charges.map(x=>[esc(x.label),esc(x.quantity),money(x.unit_price),money(x.quantity*x.unit_price)])))+
 `<div class="no-print">${panel('ช่องทางการชำระเงิน',details)}${panel('แจ้งชำระเงิน',entry)}</div>`+panel('ประวัติการแจ้งชำระ',table(['วันที่โอน','จำนวนเงิน (บาท)','เลขอ้างอิง','สถานะ','ผลการตรวจสอบ'],requests.map(x=>[esc(th(x.paid_date)),money(x.amount),esc(x.reference),paymentStatus(x.status),esc(x.review_note)])))+
 panel('รายการรับชำระที่ยืนยันแล้ว',table(['วันที่','จำนวนเงิน (บาท)','วิธีชำระ','อ้างอิง'],payments.map(x=>[esc(th(x.paid_date)),money(x.amount),esc(x.method),esc(x.reference)]))+btn('พิมพ์สรุปค่าใช้จ่ายและรายการรับเงิน','data-action="print-payment-summary"','secondary'))+`<p class="muted">ยอดเงินจะถูกบันทึกเมื่อเจ้าหน้าที่ตรวจสอบกับบัญชีธนาคารและอนุมัติเท่านั้น เอกสารสรุปนี้ไม่ใช่ใบกำกับภาษีหรือใบเสร็จอย่างเป็นทางการ</p>`;
}
async function paymentConfigPage(){
 if(role!=='admin')return heading('ไม่อนุญาตให้เข้าถึง','เฉพาะผู้ดูแลระบบ');
 const cfg=(await rows(db,'payment_config','*',x=>x.eq('id',1)))[0];
 if(!cfg)return heading('ตั้งค่ารับเงิน')+empty('ยังไม่ได้ติดตั้ง SQL 06');
 const qr=await paymentImageUrl('temple-payment-qr',cfg.qr_path);
 return heading('ตั้งค่าการรับชำระเงิน','เฉพาะผู้ดูแลระบบ · ใช้บัญชีรับเงินที่ได้รับอนุญาตจากวัด')+panel('บัญชีธนาคารและ QR พร้อมเพย์',`<div class="payment-info">ใช้ QR รับเงินจากแอปธนาคารหรือช่องทางทางการของวัดเท่านั้น ระบบนี้ไม่สร้างบัญชีหรือ QR ให้เอง และไม่ต้องใช้รหัสผ่านธนาคาร</div>`+(qr?`<img class="payment-qr" src="${esc(qr)}" alt="QR ที่ตั้งค่าไว้">`:'')+form('payment-config',field('ชื่อบัญชีผู้รับ','account_name',cfg.account_name,'text',false,'maxlength="150"')+field('ชื่อธนาคาร','bank_name',cfg.bank_name,'text',false,'maxlength="150"')+field('เลขบัญชี / หมายเลขพร้อมเพย์','account_number',cfg.account_number,'text',false,'maxlength="100"')+area('คำแนะนำการชำระเงิน','instructions',cfg.instructions)+paymentImageField('อัปโหลด QR รับเงิน (JPG / PNG / WebP ไม่เกิน 5 MB)','qr')+(cfg.qr_path?check('ลบภาพ QR เดิม','remove_qr'):'')+check('เปิดรับแจ้งชำระเงินออนไลน์','enabled',cfg.enabled)+check('ตรวจสอบแล้วว่าเป็นบัญชีรับเงินที่วัดอนุญาต และชื่อผู้รับถูกต้อง','verified',false,true),'บันทึกการตั้งค่ารับเงิน'));
}
async function paymentReviewPage(q){
 const fid=q.get('funeral')||'',filter=q.get('status')||'pending',selected=q.get('review')||'';
 const [funerals,requests]=await Promise.all([funeralList(),rows(db,'payment_requests','*',x=>{if(fid)x=x.eq('funeral_id',fid);if(['pending','approved','rejected'].includes(filter))x=x.eq('status',filter);return x.order('created_at',{ascending:false})})]);
 const current=selected?(await rows(db,'payment_requests','*',x=>x.eq('id',selected)))[0]:null;
 let detail='';
 if(current){
 const slip=await paymentImageUrl('temple-payment-slips',current.slip_path);
 const [charges,payments]=await Promise.all([rows(db,'charges','*',x=>x.eq('funeral_id',current.funeral_id)),rows(db,'payments','*',x=>x.eq('funeral_id',current.funeral_id))]);
 const a=paymentAmounts(charges,payments,[]);
 detail=panel('ตรวจสอบหลักฐานการชำระเงิน',`<p><b>${esc(lookup(funerals,current.funeral_id))}</b> · ${paymentStatus(current.status)}</p><p>วันที่โอน: ${esc(th(current.paid_date))}<br>ยอดที่แจ้ง: <strong>${money(current.amount)} บาท</strong><br>เลขอ้างอิง: ${esc(current.reference)}<br>ยอดคงเหลือปัจจุบัน: ${money(a.due)} บาท</p>${slip?`<img class="payment-slip" src="${esc(slip)}" alt="หลักฐานการโอนเงิน"><p><a href="${esc(slip)}" target="_blank" rel="noopener noreferrer" class="text-link">เปิดหลักฐานขนาดเต็ม</a></p>`:empty('โหลดหลักฐานไม่สำเร็จ กรุณาโหลดหน้าใหม่ ห้ามอนุมัติโดยไม่ได้ตรวจสอบ')}${current.status==='pending'?form('review-payment-request',hidden('id',current.id)+sel('ผลการตรวจสอบ','decision',[opt('','เลือกผลการตรวจสอบ'),opt('approved','อนุมัติและบันทึกรับเงิน'),opt('rejected','ไม่อนุมัติ')])+area('หมายเหตุ / เหตุผล (ต้องระบุเมื่อไม่อนุมัติ)','note')+check('ยืนยันว่าได้ตรวจยอดเงินจริงจากบัญชีธนาคารแล้วก่อนอนุมัติ','verified',false)+`<p class="full muted">หากไม่ผ่าน สามารถปฏิเสธพร้อมเหตุผลได้โดยไม่บันทึกยอดเงิน</p>`,'บันทึกผลการตรวจสอบ'):`<p>${esc(current.review_note)}</p>`}${link(param('admin-finance',{funeral:current.funeral_id}),'ดูค่าใช้จ่ายของงานนี้','btn secondary')}`);
 }
 return heading('ตรวจสอบการชำระเงิน','ตรวจสลิปและยอดเงินจริงก่อนอนุมัติ')+(role==='admin'?link('admin-payment-config','ตั้งค่าบัญชีและ QR รับเงิน','btn secondary'):'')+panel('ค้นหารายการ',form('payment-review-filter',sel('สถานะ','status',[opt('pending','รอตรวจสอบ'),opt('approved','อนุมัติแล้ว'),opt('rejected','ไม่อนุมัติ'),opt('all','ทั้งหมด')],filter)+sel('งานศพ','funeral',[opt('','ทุกงานศพ'),...funeralOptions(funerals).filter(x=>x.value)],fid,false),'แสดงรายการ'))+detail+panel('รายการแจ้งชำระเงิน',table(['งานศพ','วันที่โอน','จำนวนเงิน (บาท)','เลขอ้างอิง','สถานะ','จัดการ'],requests.map(x=>[esc(lookup(funerals,x.funeral_id)),esc(th(x.paid_date)),money(x.amount),esc(x.reference),paymentStatus(x.status),link(param('admin-payment-requests',{status:filter,funeral:fid,review:x.id}),'ตรวจสอบ','btn small secondary')])));
}
async function handlePaymentForm(kind,f){
 const v=k=>textValue(f,k),flag=k=>f.has(k);
 if(kind==='submit-payment-request'){
  if(!user)localError('กรุณาเข้าสู่ระบบ');
  const fid=v('funeral_id'),file=f.get('slip'),amount=Number(v('amount')),ref=v('reference'),date=v('paid_date');
  if(!flag('confirm_payment')||!paymentFileValid(file)||!Number.isFinite(amount)||amount<=0||amount>9999999999.99||Math.abs(amount*100-Math.round(amount*100))>0.00001||ref.length<6||ref.length>100||!date||date>dateNow())localError('กรุณาตรวจสอบจำนวนเงิน วันที่ เลขอ้างอิง และไฟล์สลิป (ไม่เกิน 5 MB)');
  if(!await ownPaymentContext(fid))localError('ไม่พบรายการที่มีสิทธิ์ชำระเงิน');
  const id=crypto.randomUUID(),path=user.id+'/'+id+'.'+PAYMENT_TYPES[file.type];
  result(await db.storage.from('temple-payment-slips').upload(path,file,{contentType:file.type,upsert:false}));
  try{result(await db.rpc('submit_payment_request',{p_id:id,p_funeral:fid,p_amount:amount,p_paid_date:date,p_reference:ref,p_slip_path:path}))}
  catch(e){try{await db.storage.from('temple-payment-slips').remove([path])}catch(_){}throw e}
  return saved(param('payment',{funeral:fid}),'ส่งหลักฐานแล้ว กรุณารอเจ้าหน้าที่ตรวจสอบยอดเงินจริง');
 }
 if(!isStaff())localError('เฉพาะเจ้าหน้าที่ผู้ได้รับอนุญาต');
 if(kind==='payment-review-filter')return go(param('admin-payment-requests',{status:v('status'),funeral:v('funeral')}));
 if(kind==='review-payment-request'){
  const decision=v('decision'),note=v('note');
  if(!['approved','rejected'].includes(decision)||decision==='approved'&&!flag('verified')||decision==='rejected'&&!note)localError('กรุณาเลือกผล ตรวจยอดเงินจริงก่อนอนุมัติ หรือระบุเหตุผลที่ไม่อนุมัติ');
  if(decision==='approved'){const r=(await rows(db,'payment_requests','*',q=>q.eq('id',v('id'))))[0];if(!r||!await paymentImageUrl('temple-payment-slips',r.slip_path))localError('ไม่สามารถโหลดหลักฐานได้ กรุณาตรวจสอบก่อนอนุมัติ')}
  result(await db.rpc('review_payment_request',{p_id:v('id'),p_decision:decision,p_note:note}));
  return saved(param('admin-payment-requests',{status:decision,review:v('id')}),decision==='approved'?'ยืนยันยอดและบันทึกรับเงินแล้ว':'บันทึกผลไม่อนุมัติแล้ว');
 }
 if(kind==='payment-config'){
  if(role!=='admin'||!flag('verified'))localError('เฉพาะผู้ดูแลระบบที่ตรวจสอบข้อมูลรับเงินแล้ว');
  const cfg=(await rows(db,'payment_config','*',x=>x.eq('id',1)))[0];if(!cfg)localError('ยังไม่ได้ติดตั้ง SQL 06');
  const file=f.get('qr');let path=flag('remove_qr')?null:cfg.qr_path,uploaded=null;
  if(file?.size){if(!paymentFileValid(file))localError('กรุณาเลือกภาพ JPG / PNG / WebP ไม่เกิน 5 MB');uploaded=crypto.randomUUID()+'.'+PAYMENT_TYPES[file.type];path=uploaded}
  const p={...pick(f,'bank_name','account_name','account_number','instructions'),enabled:flag('enabled'),qr_path:path};
  if(p.enabled&&(!p.account_name||(!path&&(!p.bank_name||!p.account_number))))localError('ระบุชื่อผู้รับและ QR หรือชื่อธนาคารพร้อมเลขบัญชีก่อนเปิดรับเงิน');
  if(uploaded)result(await db.storage.from('temple-payment-qr').upload(uploaded,file,{contentType:file.type,upsert:false}));
  try{await save('payment_config',p,1)}catch(e){if(uploaded)try{await db.storage.from('temple-payment-qr').remove([uploaded])}catch(_){}throw e}
  if(cfg.qr_path&&cfg.qr_path!==path)try{await db.storage.from('temple-payment-qr').remove([cfg.qr_path])}catch(_){}
  return saved('admin-payment-config','บันทึกช่องทางรับเงินเรียบร้อยแล้ว');
 }
 localError('ไม่พบการดำเนินการ');
}
const paymentErrors={PAYMENT_AUTH_REQUIRED:'กรุณาเข้าสู่ระบบ',PAYMENT_DISABLED:'ยังไม่เปิดรับชำระเงินออนไลน์',PAYMENT_INVALID:'ข้อมูลการชำระเงินไม่ถูกต้อง',PAYMENT_NOT_OWNER:'รายการนี้ไม่อยู่ในสิทธิ์ของบัญชี หรือยกเลิกงานแล้ว',PAYMENT_SLIP_REQUIRED:'ไม่พบหลักฐานการโอนเงินที่ถูกต้อง',PAYMENT_DUPLICATE:'หมายเลขอ้างอิงนี้มีรายการแจ้งหรือรับชำระแล้ว',PAYMENT_EXCEEDS_BALANCE:'ยอดแจ้งชำระเกินยอดคงเหลือ หรือมียอดรอตรวจสอบอยู่แล้ว',PAYMENT_STAFF_ONLY:'เฉพาะเจ้าหน้าที่ผู้ได้รับอนุญาต',PAYMENT_REVIEW_INVALID:'ผลการตรวจสอบหรือเหตุผลไม่ถูกต้อง',PAYMENT_ALREADY_REVIEWED:'รายการนี้ถูกตรวจสอบแล้ว กรุณาโหลดข้อมูลใหม่'};
