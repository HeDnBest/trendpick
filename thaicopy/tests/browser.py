"""Run against the self-contained build using Python Playwright and Chromium."""
import csv
import json
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

uri = os.environ.get('APP_URL') or (Path(__file__).resolve().parents[1] / 'dist' / 'index.html').as_uri()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'))
    page = browser.new_page(viewport={'width':1366,'height':768})
    page.set_default_timeout(3000)
    errors, external, payloads = [], [], []
    page.on('pageerror',lambda err: errors.append(err))
    page.on('request',lambda r: external.append(r.url) if r.url.startswith('http') and not r.url.startswith(uri) else None)
    page.goto(uri)
    page.evaluate('document.fonts.ready')
    def button(name):
        return page.get_by_role('button',name=name,exact=not (name.startswith("生成") or name=="翻译关键词"))
    def click(name):
        button(name).first.click()
    def shot(name):
        if folder:=os.environ.get('CAPTURE_DIR'):
            page.screenshot(path=str(Path(folder)/(name+'.png')),full_page=True)
    shot('desktop')
    page.context.set_offline(True)
    expect(page.locator('article')).to_have_count(3)
    expect(page.locator('article').first).to_contain_text('เสื้อยืด')
    page.get_by_role('switch').click()
    expect(page.locator('.back')).to_have_count(0)
    page.get_by_role('switch').click()
    click('换个示例')
    expect(page.locator('article').first).to_contain_text('500 มล.')
    click('Shopee')
    page.locator('.options select').last.select_option('60')
    click('生成泰语标题')
    assert all(len(s)<=60 for s in page.locator('article [lang=th]').all_text_contents())
    click('收藏')
    click('复制泰语')
    expect(page.locator('.toast')).to_contain_text('复制到剪贴板')
    click('我的收藏')
    expect(page.locator('article')).to_have_count(1)
    page.context.set_offline(False)
    page.reload()
    page.context.set_offline(True)
    click('我的收藏')
    expect(page.locator('article')).to_have_count(1)
    click('回到工作台')
    expect(page.locator('.platforms [aria-pressed=true]')).to_have_text('Shopee')
    click('历史记录')
    expect(page.locator('.entry')).to_have_count(1)
    click('清空历史')
    click('确认清空')
    expect(page.locator('.entry')).to_have_count(0)
    click('工作台')
    click('关键词翻译')
    page.locator('textarea').fill('圆领，手机壳、泰小译\n圆领')
    click('翻译关键词')
    expect(page.locator('.keylist .keyrow')).to_have_count(4)
    expect(page.locator('.keylist .keyrow').nth(2)).to_contain_text('待核对')
    click('打开术语库')
    page.get_by_placeholder('中文原词').fill('泰小译')
    page.get_by_placeholder('指定译法').fill('ThaiCopy')
    click('添加')
    expect(page.locator('.wordlist')).to_contain_text('ThaiCopy')
    click('关闭')
    click('翻译关键词')
    expect(page.locator('.keylist .keyrow').nth(2)).to_contain_text('ThaiCopy')
    shot('keywords')
    with page.expect_download() as event:
        click('导出 CSV')
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp) / 'test.csv'
        event.value.save_as(path)
        with path.open(encoding='utf-8-sig') as f:
            rows=list(csv.reader(f))
        assert len(rows)==5 and rows[3]==['泰小译','ThaiCopy'] and rows[1]==rows[-1]
    click('商品描述')
    click('填入示例')
    click('生成泰语描述')
    expect(page.locator('.cards')).to_contain_text('A4')
    click('用词对照')
    expect(page.locator('dialog')).to_contain_text('帆布')
    page.keyboard.press('Escape')
    click('标题生成')
    page.locator('textarea').fill('泰小译蓝牙耳机，降噪')
    page.locator('textarea').press('Control+Enter')
    expect(page.locator('.cards')).to_contain_text('ThaiCopy')
    assert not external, external
    print('Standalone build, examples, platform, length, compare, clipboard, favorites, storage, history, glossary, CSV and description OK.')
    page.context.set_offline(False)
    click('AI 设置')
    page.locator('dialog select').select_option('openai')
    page.locator('input[type=password]').fill('local-browser-test')
    shot('settings')
    click('保存设置')
    expect(page.locator('dialog')).to_have_count(0)
    assert 'local-browser-test' not in page.evaluate('JSON.stringify(localStorage)')
    def provider(route):
        payloads.append(route.request.post_data_json)
        result={'rows':[{'th':'ThaiCopy หูฟังบลูทูธ '+end,'zh':'蓝牙耳机'} for end in ['ตัดเสียงรบกวน','ลดเสียงรบกวน','']]}
        route.fulfill(json={'choices':[{'message':{'content':json.dumps(result)}}]},headers={'Access-Control-Allow-Origin':'*'})
    page.route('https://api.openai.com/**',provider)
    click('生成泰语标题')
    expect(page.locator('article')).to_have_count(3)
    assert '蓝牙耳机' in payloads[0]['messages'][1]['content']
    page.context.set_offline(False)
    page.reload()
    page.context.set_offline(True)
    expect(page.locator('.foot')).to_contain_text('本地翻译')
    assert len(external)==1,external
    print('Simulated provider call and no persisted credentials OK.')
    for width in [320,360,390,480,640,701,768,881,920,1011,1050,1130,1200,1280,1440]:
        page.set_viewport_size({'width':width,'height':900})
        if width in [390,1440]: shot('final'+str(width))
        assert page.evaluate('document.documentElement.scrollWidth')<=width, width
        assert page.evaluate('''() => [...document.querySelectorAll('.platforms>div, .platforms button, .generate, .modes button, article')].every(el=>el.scrollWidth<=el.clientWidth+1)'''),width
    page.set_viewport_size({'width':390,'height':844})
    click('清空')
    page.locator('textarea').fill('500ml 不锈钢保温杯')
    click('生成泰语标题')
    expect(page.locator('article').first).to_contain_text('500 มล.')
    click('关键词翻译')
    click('填入示例')
    click('翻译关键词')
    shot('mobile-keys')
    expect(page.locator('.keylist .keyrow')).to_have_count(6)
    assert not errors, errors
    print('Responsive layout and mobile input OK.')
    browser.close()
