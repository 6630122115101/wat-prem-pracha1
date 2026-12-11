from pathlib import Path
from functools import partial
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import json, base64, re
root=Path(__file__).resolve().parent.parent/'public'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
photo_map={f.name:'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'assets/photos').glob('*.webp')}
assert len(photo_map)==24
svg_map={f.name:'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'assets').glob('*.svg')}
def css_text(name):
 content=(root/'assets'/name).read_text()
 return re.sub(r'url\([\"\']?(?:\./)?([^\"\')/]+\.svg)[\"\']?\)',lambda m:'url("'+svg_map.get(m.group(1),m.group(1))+'")',content)
def fix_images(page):
 page.evaluate("assets=>{for(const im of document.querySelectorAll('img')){const name=im.getAttribute('src')?.split('/').pop()?.split('?')[0];if(assets[name])im.src=assets[name]}}",svg_map)
# Each test context has an independent API fixture, no real credentials.
mock=r"""window.TEMPLE_CONFIG={url:'https://example.supabase.co',publishableKey:'sb_publishable_fixture'};window.__fixtureCalls=[];const ready=window.__ready, staff=window.__staff;
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const data={settings:[{id:1,temple_name:'วัดเปรมประชา',contact_phone:'0938811566',contact_line_id:'025741477',contact_line_url:'',signage_seconds:12,signage_message:'ขอแสดงความอาลัย',production_ready:ready}],site_content:[{id:1,hero_title:ready?'':'MOCK-HERO',hero_subtitle:'',about_text:'',hero_path:null}],halls:[{id:'oldhall',name:'MOCK-HALL',capacity:80,active:!ready,description:'mock'},{id:'realhall',name:'ศาลาที่รับรองแล้ว',capacity:50,active:ready,description:'ข้อมูลจริงจำลองการทดสอบ'}],funeral_packages:[{id:'oldpackage',name:'MOCK-PACKAGE',duration:'3 คืน',price_min:35000,price_max:50000,reference_only:true,published:false,inclusions:'mock',extras:'',notes:'',sort_order:1},{id:'realpackage',name:'แพ็กเกจที่ยืนยันแล้ว',duration:'2 คืน',price_min:12345,price_max:12345,reference_only:false,published:ready,inclusions:'รายการที่เจ้าหน้าที่ยืนยัน',extras:'',notes:'',sort_order:2}],funerals:[{id:'oldfuneral',name:'MOCK-FUNERAL',hall_id:'oldhall',booking_id:'oldbooking',production_archived:true,published:!ready,status:'active',start_date:today,end_date:today,age:null,photo_path:null,created_at:today}],ceremonies:[{id:'oldceremony',funeral_id:'oldfuneral',production_archived:true,published:!ready,title:'MOCK-CEREMONY',event_date:today,event_time:'19:00:00',location:'mock'}],bookings:[{id:'oldbooking',production_archived:true,hall_id:'oldhall',deceased_name:'MOCK-BOOKING',contact_name:'Private',phone:'000',start_date:today,end_date:today,status:'approved',note:'',decision_note:''}],services:[{id:'oldservice',active:!ready,name:'MOCK-SERVICE',price:500,category:'old',description:'old'},{id:'realservice',active:ready,name:'บริการที่ยืนยันแล้ว',price:123,category:'บริการ',description:'รายละเอียดที่ยืนยัน'}],announcements:[],site_gallery:[],displays:[]};
function query(t,client){let arr=[...(data[t]||[])],limit=1000,head=false,cols='*';return {select(c,o){cols=c;head=!!o?.head;return this},limit(n){limit=n;return this},eq(k,v){arr=arr.filter(x=>x[k]===v);return this},in(k,v){arr=arr.filter(x=>v.includes(x[k]));return this},lte(k,v){arr=arr.filter(x=>x[k]<=v);return this},gte(k,v){arr=arr.filter(x=>x[k]>=v);return this},order(){return this},then(ok,bad){window.__fixtureCalls.push(t);if(t==='settings'&&!ready&&cols.includes('production_ready'))return Promise.resolve({data:null,error:{code:'42703',message:'column production_ready does not exist'}}).then(ok,bad);if(client===1&&ready&&['funerals','ceremonies'].includes(t))arr=arr.filter(x=>!x.production_archived);return Promise.resolve({data:head?null:arr.slice(0,limit),count:arr.length,error:null}).then(ok,bad)}}}
let n=0;window.supabase={createClient(){let client=n++;return {from(t){return query(t,client)},rpc(name){window.__fixtureCalls.push(name);return Promise.resolve({data:name==='current_staff_role'?'admin':[],error:null})},auth:{getSession(){return Promise.resolve({data:{session:staff&&client===0?{user:{email:'staff@example.test'}}:null},error:null})},onAuthStateChange(){},signOut(){return Promise.resolve({error:null})}},storage:{from(){return{createSignedUrl(){return Promise.resolve({data:{signedUrl:'https://example.supabase.co/storage/fixture.jpg'},error:null})}}}}}}};"""

mock+=r"""
if(ready){data.funeral_packages.push({id:'f9300000-0000-4000-8000-000000000001',name:'แนวทางจัดงานแบบเรียบง่าย',duration:'ประมาณ 3 คืน',price_min:35000,price_max:50000,reference_only:true,published:true,inclusions:'สอบถามศาลา',extras:'ของชำร่วย',notes:'งบประมาณอ้างอิง',sort_order:10});data.services.push({id:'reference-service',name:'อาหารและเครื่องดื่มรับรอง',category:'อาหาร',price:0,description:'สอบถามรายละเอียด',active:true});data.announcements.push({id:'notice',title:'เตรียมข้อมูลก่อนติดต่อจัดพิธี',body:'สอบถามวันจัดงาน',published:true,created_at:today});}
"""
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in (1440,390):
  for ready,staff in ((True,False),(False,False),(True,True)):
   page=browser.new_page(viewport={'width':width,'height':900});errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.set_content('<html lang="th"><meta name="viewport" content="width=device-width, initial-scale=1"><body><div id="app"></div></body></html>')
   for name in ['style.css','web.css','rebuild.css','photo-v3.css','contact-v8.css','production-v9.css','signage-v92.css']:
    page.add_style_tag(content=css_text(name))
   page.add_script_tag(content=f'window.__ready={str(ready).lower()};window.__staff={str(staff).lower()};')
   page.add_script_tag(content=mock)
   for name in ['content.js','photo-library.js','contact-v8.js','packages-v8.js','production-v9.js','app.js']:
    page.add_script_tag(content=(root/'assets'/name).read_text())
    if name=='photo-library.js':page.add_script_tag(content='const __testPhotos='+json.dumps(photo_map)+'; for(const item of TEMPLE_ILLUSTRATIONS)item.src=__testPhotos[item.src.split("/").pop().split("?")[0]];')
   page.locator('.v9-hero').wait_for(timeout=7000)
   routes=['home','services','halls','booking','schedule','news','gallery'] if not staff else ['admin','admin-packages','admin-services','admin-archive','admin-publication']
   for route in routes:
    page.evaluate('(r)=>{location.hash=r}',route);page.wait_for_function("!document.querySelector('#app').hasAttribute('aria-busy')");page.wait_for_timeout(160)
    body=page.locator('#app').inner_text();assert 'ไม่สามารถโหลดข้อมูลได้' not in body,(width,ready,route,body[:300]);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,route,page.evaluate('document.documentElement.scrollWidth'))
    if not staff:
     assert 'MOCK-' not in body,(route,body[:500]);assert 'Private' not in body
     if route in ['home','services']:
      assert ('35,000–50,000' in body)==ready,(route,ready,body[:500]);assert ('12,345' in body)==ready
      assert ('งบประมาณอ้างอิง · ไม่ใช่ราคาวัด' in body)==ready
      assert ('อาหารและเครื่องดื่มรับรอง' in body)==ready
      if ready:assert page.locator('a[href="https://suriya6.com/Blog/funeral-expenses/"]').count()>=1
     if route=='halls':assert 'ศาลาบำเพ็ญกุศล' in body and 'ฌาปนสถาน' in body
     if route=='schedule' and ready:assert 'ไม่ใช่กำหนดการงานศพจริง' in body
     if route=='gallery':assert page.locator('.gallery-tile').count()==24
     if route=='news':assert ('เตรียมข้อมูลก่อนติดต่อจัดพิธี' in body)==ready
    if staff and route=='admin':assert 'ข้อมูลที่เปิดเผยบนเว็บไซต์' in body and 'แพ็กเกจและแนวทางงบประมาณ' in body
    if staff and route=='admin-archive':assert 'MOCK-FUNERAL' in body
    results.append(f'PASS {width}px ready={ready} staff={staff} #{route}')
   assert not errors,(width,ready,staff,errors)
   page.close()
 browser.close()
print('\n'.join(results));print(f'PASS {len(results)} route checks; API mocked')
