from pathlib import Path
import re, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent/'public'
source=(root.parent/'setup/test_browser_v91.py').read_text()
mock=source.split('mock=r"""',1)[1].split('"""',1)[0]
mock=mock.replace('let n=0;window.supabase=',r'''data.halls=[{id:'hall',name:'ศาลา 3',capacity:80,active:true}];
data.funeral_packages=[];data.funerals=[];data.ceremonies=[];
for(let i=0;i<window.__eventCount;i++){data.funerals.push({id:'funeral'+i,name:['สมชาย ตัวอย่าง','สมหญิง ตัวอย่าง','สมศรี ตัวอย่าง','สมพร ตัวอย่าง'][i%4],hall_id:'hall',published:true,production_archived:false,status:'active',start_date:today,end_date:today,photo_path:null});data.ceremonies.push({id:'ceremony'+i,funeral_id:'funeral'+i,title:i===0?'พิธีฌาปนกิจ':'พิธีสวดพระอภิธรรม',event_date:today,event_time:['16:00:00','17:00:00','18:00:00','19:00:00'][i%4],location:'ศาลา 3',published:true,production_archived:false})}
data.settings[0].signage_seconds=window.__eventCount>3?1:12;
data.funerals.push({id:'hidden',name:'PRIVATE FIXTURE',hall_id:'hall',published:false,production_archived:false,status:'active'});data.ceremonies.push({id:'hidden',funeral_id:'hidden',title:'PRIVATE FIXTURE',event_date:today,event_time:'00:00:00',published:true,production_archived:false});
let n=0;window.supabase=''')
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for w,h,count,ready in [(1920,1080,1,True),(1440,900,3,True),(1280,720,3,True),(1728,744,1,True),(390,844,1,True),(390,844,3,True),(1440,900,0,True),(1440,900,1,False),(1440,900,4,True),(1440,900,2,True)]:
  page=browser.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<html lang="th"><meta name="viewport" content="width=device-width, initial-scale=1"><body><div id="app"></div></body></html>')
  page.evaluate("location.hash='signage'")
  for f in ['style.css','web.css','rebuild.css','photo-v3.css','contact-v8.css','production-v9.css','signage-v92.css']:
   page.add_style_tag(content=(root/'assets'/f).read_text())
  page.add_script_tag(content=f'window.__ready={str(ready).lower()};window.__staff=false;window.__eventCount={count};')
  page.add_script_tag(content=mock)
  for f in ['content.js','photo-library.js','contact-v8.js','packages-v8.js','production-v9.js','app.js']:
   page.add_script_tag(content=(root/'assets'/f).read_text())
  page.locator('.sign-v92').wait_for(timeout=7000)
  page.wait_for_function("!document.querySelector('#app').hasAttribute('aria-busy')")
  expected=count if ready else 0
  assert page.locator('.sign-event').count()==expected
  assert 'PRIVATE FIXTURE' not in page.locator('#app').inner_text()
  assert page.locator('#sign-clock').inner_text()!='--:--'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(w,h,count,'width',page.evaluate('document.documentElement.scrollWidth'))
  if w>800:assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+2'),(w,h,count,'height',page.evaluate('document.documentElement.scrollHeight'))
  assert page.locator('.sign-page:visible').count()==1
  if count>3:
   page.wait_for_function("document.querySelector('#sign-counter').textContent==='2 / 2'",timeout=4000)
   assert page.locator('.sign-page:visible .sign-event').count()==1
  elif expected:
   assert page.locator('.sign-page:visible .sign-event').count()==expected
  else: assert page.locator('.sign-empty').is_visible()
  assert not errors,errors
  if (w,h,count,ready) in [(1920,1080,1,True),(1280,720,3,True),(390,844,1,True)]:
   # Watermark only in test preview, not production code or database.
   page.evaluate("()=>{let n=document.createElement('div');n.textContent='ตัวอย่างหน้าจอ • ข้อมูลจำลอง';n.style.cssText='position:fixed;bottom:5px;left:12px;color:#ddc38a;font-size:12px;background:#181613;padding:3px 8px;z-index:20';document.body.append(n)}")
   page.screenshot(path=f'/mnt/data/wat_v92_signage_{w}_{count}.png')
  if w==1440 and count==2:
   page.locator('[data-action=refresh]').click();page.locator('.sign-v92').wait_for();page.wait_for_function("!document.querySelector('#app').hasAttribute('aria-busy')");assert page.locator('.sign-event').count()==2
   page.locator('a[href="#home"]').click();page.locator('.v9-hero').wait_for(timeout=7000);assert page.locator('.sign-v92').count()==0
  results.append(f'PASS {w}x{h} count={count} production_ready={ready}')
  page.close()
 browser.close()
print('\n'.join(results))
