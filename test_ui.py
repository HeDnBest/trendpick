from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import datetime
from tempfile import TemporaryDirectory
import shutil,subprocess
d1=datetime.date(2026,1,1)
raw='Category: All categories\n\nDay,พัดลมพกพา: (Thailand),หูฟังบลูทูธ: (Thailand)\n'+'\n'.join(f'{d1+datetime.timedelta(days=i)},{10 if i<30 else 20},12' for i in range(60))
own=raw.replace(raw.splitlines()[0]+'\n\n'+raw.splitlines()[2],'日期,桌面支架,小夜灯')
def fixture(text):
 return {'name':'sample.csv','mimeType':'text/csv','buffer':text.encode()}
with sync_playwright() as pw,TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1280,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:print('console',e.text[:150]) if e.type=='error' else None)
 p.on('dialog',lambda d:d.accept())
 p.set_default_timeout(2500)
 html=Path('TrendPick.html').read_text()
 p.route("http://localhost:3099/**",lambda route:route.fulfill(content_type='text/html',body=html))
 p.goto('http://localhost:3099/')
 find=p.locator
 def do(action):
  find('[data-do="'+action+'"]:visible').first.click()
 def match(sel,text):
  expect(find(sel).first).to_contain_text(text)
 match('.product','手持小风扇')
 for w in [320,375,390,414,500,610,761,768,920,921,980,1080,1440]:
  p.set_viewport_size({'width':w,'height':960})
  p.wait_for_timeout(75)
  assert p.evaluate("document.body.scrollWidth <= window.innerWidth"),w
  assert p.evaluate('document.querySelector(".tablewrap").scrollWidth <= document.querySelector(".tablewrap").clientWidth'),w
 find('.plot').hover()
 expect(find('.tooltip')).to_be_visible()
 do('star')
 do('saved')
 assert find('tbody tr').count()==1
 p.reload();do('saved')
 assert find('tbody tr').count()==1
 do('home')
 find('#country').select_option('VN')
 match('.product','智能手表')
 find('#period').select_option('7')
 find('#country').select_option('TH')
 find('#period').select_option('30')
 find('#query').fill('พัดลม')
 assert find('tbody tr').count()==1
 find('#query').fill('')
 find('#category').select_option('美妆个护')
 assert find('tbody tr').count()==2
 find('#category').select_option('')
 find('[data-key=growth]').click()
 match('.product','空气净化器')
 do('next');assert find('tbody tr').count()==6
 do('prev');find('button.product').first.click()
 match('dialog','商品详情')
 do('close')
 do('import')
 assert 'geo=TH' in find('#compare a').get_attribute('href')
 find('#csv').set_input_files(fixture(raw))
 find('#importGeo').select_option('VN')
 find('#consent').check()
 do('load')
 match('#error','地区')
 find('#importGeo').select_option('TH')
 find('#consent').check()
 do('load')
 match('.badge','Google Trends')
 match('.delta','100.0%')
 p.reload()
 match('.badge','Google Trends')
 assert find('tbody tr').count()==2
 with p.expect_download() as info:
  do('export')
 contents=Path(info.value.path()).read_text(encoding='utf-8-sig')
 assert '100.00%' in contents and 'Google Trends' in contents
 do('data');do('import');do('own')
 find('#csv').set_input_files(fixture(own))
 find('#consent').check();do('load')
 match('.badge','自有汇总')
 match('.product','桌面支架')
 do('data');do('delete');do('pick')
 match('.badge','Google Trends')
 p.set_viewport_size({'width':375,'height':780})
 do('help');do('close')
 find('.product').first.click();do('close')
 do('import');do('own')
 with p.expect_download() as info:
  do('template')
 assert len(Path(info.value.path()).read_text(encoding='utf-8-sig').splitlines())==61
 do('close')
 print('UI/CSV interactions OK')
 root=Path(tmp)
 (root/'src').mkdir();(root/'local').mkdir()
 for f in ['src/model.js','sync.js','TrendPick.html']: shutil.copyfile(f,root/f)
 (root/'local/JP.own.csv').write_text(own)
 subprocess.run(['node','sync.js'],cwd=root,check=True)
 html=(root/'private/TrendPick.html').read_text()
 p.reload()
 match('.badge','自有汇总')
 match('.select','日本')
 do('data')
 match('.fileRow','文件内置')
 print('Sync UI OK')
 b.close()
 assert not errors,errors
