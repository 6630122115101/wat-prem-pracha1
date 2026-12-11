from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent/'public'
mock="""window.TEMPLE_CONFIG={url:'https://example.supabase.co',publishableKey:'sb_publishable_test'};window.supabase={createClient(){const q={select(){return q},limit(){return q},eq(){return q},in(){return q},lte(){return q},gte(){return q},order(){return q},then(ok){return Promise.resolve({data:[],error:null}).then(ok)}};return {from(){return q},rpc(){return Promise.resolve({data:[],error:null})},auth:{getSession(){return Promise.resolve({data:{session:null},error:null})},onAuthStateChange(){}}}}};"""
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for width in [1440,390]:
  page=browser.new_page(viewport={'width':width,'height':900}); errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
  page.set_content('<html lang="th"><meta name="viewport" content="width=device-width, initial-scale=1"><body><div id="app"></div></body></html>')
  for name in ['style.css','web.css','rebuild.css','photo-v3.css','contact-v8.css']:page.add_style_tag(content=(root/'assets'/name).read_text())
  page.add_script_tag(content=mock)
  for name in ['content.js','photo-library.js','contact-v8.js','packages-v8.js','app.js']:page.add_script_tag(content=(root/'assets'/name).read_text())
  page.locator('.v8-floating').wait_for(timeout=6000)
  for name in ['home','services','booking','contact','login']:
   page.evaluate('(name)=>{location.hash=name}',name);page.wait_for_timeout(200)
   assert page.locator('.v8-floating a').count()==2
   assert page.locator('.v8-floating a').first.get_attribute('href')=='tel:0938811566'
   assert page.locator('.v8-floating a').last.get_attribute('href')=='https://line.me/ti/p/~025741477'
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,name,page.evaluate('document.documentElement.scrollWidth'))
   assert not errors,errors
  print(f'PASS {width}px: 5 public routes, correct link attributes, no horizontal overflow or JS errors (inline fixture, mock API)')
  page.close()
 browser.close()
