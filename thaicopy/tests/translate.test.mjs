import test from 'node:test'
import assert from 'node:assert/strict'
import { translateLocal, lengthOf, size } from '../src/translate.ts'
import { initial, samples, platforms } from '../src/types.ts'
import { phrases } from '../src/phrases.ts'
import { aiResult, promptFor } from '../src/ai.ts'
import { makeServer } from '../server.mjs'

const run = (input, opts = {}, terms = []) => translateLocal({ ...initial, input, ...opts }, terms)
const keywords = (input, terms = []) => run(input, { mode: 'keywords' }, terms).rows
const title = (input) => run(input).rows[0]?.th

test('dictionary data and samples are valid', () => {
  assert.ok(size > 1200)
  for (const block of Object.values(phrases)) {
    for (const line of block.trim().split('\n')) {
      assert.match(line, /^[^ ]+ [^~]+(~[^~]+)?$/)
      assert.doesNotMatch(line.slice(line.indexOf(' ')), /[\u3400-\u9FFF]/)
    }
  }
  for (const [mode, examples] of Object.entries(samples))
    for (const input of examples) {
      const { rows, notes } = run(input, { mode })
      assert.ok(rows.length > 0, input)
      assert.ok(
        rows.every((r) => r.th && !r.warning),
        input,
      )
      assert.ok(!notes.some((s) => s.includes('未翻译')), input)
    }
})

test('Thai head precedes qualifiers, no new claims or false urgency', () => {
  const rows = run(initial.input).rows
  assert.equal(rows.length, 3)
  assert.match(rows[0].th, /^เสื้อยืดแขนสั้นผู้หญิง คอกลม ทรงหลวม/)
  assert.ok(rows[2].th.length < rows[0].th.length)
  assert.equal(title('爆款 包邮 防泼水背包'), 'กระเป๋าเป้ กันละอองน้ำ')
  assert.doesNotMatch(title('夏季女装短袖T恤女纯棉宽松韩版百搭上衣'), /เสื้อผ้าผู้หญิง/)
  assert.equal(run('苹果', { category: '食品饮料' }).rows[0].th, 'แอปเปิล')
})

test('model and units remain intact across word orders', () => {
  for (const platform of platforms) {
    for (const { th } of run('适用于 iPhone 15 Pro Max 透明硅胶手机壳，防摔', { platform }).rows) {
      assert.match(th, /สำหรับ iPhone 15 Pro Max/)
    }
    for (const { th } of run('无线充电宝 10000mAh，快充 20W', { platform }).rows) {
      assert.match(th, /10000 mAh/)
      assert.match(th, /20 W/)
    }
  }
  assert.match(title('316不锈钢保温杯，1.2升'), /316 1.2 ลิตร/)
  assert.match(title('防晒霜 SPF50+ PA++++ 50毫升'), /SPF50\+ PA\+\+\+\+ 50 มล\./)
  assert.match(title('无糖椰子水 330ml 6瓶装'), /330 มล\. 6 ขวด/)
})

test('negative conditions are preserved or generation is paused', () => {
  for (const { th } of run('女士黑色小号帆布包，不防水，适合通勤').rows) assert.match(th, /ไม่กันน้ำ/)
  assert.match(title('无线鼠标（不含电池）'), /ไม่รวมแบตเตอรี่/)
  assert.equal(run('手机壳不支持磁吸').rows.length, 0)
  assert.equal(keywords('不能防水')[0].th, '')
})

test('title limit keeps whole units and phrases', () => {
  for (const limit of [40, 60, 80, 100, 120, 150])
    for (const platform of platforms)
      for (const input of samples.title) {
        const rows = run(input, { platform, limit }).rows
        assert.ok(rows.length)
        assert.ok(rows.every((r) => lengthOf(r.th) <= limit))
        assert.equal(new Set(rows.map((r) => r.th)).size, rows.length)
      }
})

test('keywords retain order and repeats and mark unknowns, glossary takes precedence', () => {
  const result = keywords('手机壳，圆领、陌生词语\n手机壳; 泰小译')
  assert.deepEqual(
    result.map((r) => r.zh),
    ['手机壳', '圆领', '陌生词语', '手机壳', '泰小译'],
  )
  assert.equal(result[2].th, '')
  assert.ok(result[2].warning.includes('待核对'))
  const list = [
    { zh: '泰小译', th: 'ThaiCopy' },
    { zh: '圆领', th: 'คอกลมคลาสสิก' },
  ]
  assert.deepEqual(
    keywords('泰小译，圆领', list).map((r) => r.th),
    ['ThaiCopy', 'คอกลมคลาสสิก'],
  )
  assert.match(run('泰小译白色T恤', {}, list).rows[0].th, /ThaiCopy/)
  assert.throws(() => run('    '))
  assert.throws(() => keywords('词,'.repeat(51)))
  assert.throws(() => run('词'.repeat(501)))
})

test('model requests include just the relevant terms; malformed results fail visibly', () => {
  const glossary = [
    { zh: '短袖', th: 'แขนสั้น' },
    { zh: '保密项', th: 'secret' },
  ]
  const messages = promptFor(initial, glossary)
  assert.match(messages[0].content, /泰国/)
  assert.doesNotMatch(messages[1].content, /secret/)
  assert.throws(() => aiResult('bad json', initial, 'server'))
  const rows = run(initial.input).rows
  assert.equal(aiResult(JSON.stringify({ rows }), initial, 'server').rows.length, 3)
  assert.throws(() => aiResult(JSON.stringify({ rows }), { ...initial, limit: 40 }, 'server'))
  const pair = [
    { zh: '手机壳', th: 'เคสมือถือ' },
    { zh: '包', th: 'กระเป๋า' },
  ]
  assert.throws(() =>
    aiResult(JSON.stringify({ rows: pair }), { ...initial, mode: 'keywords', input: '包，手机壳' }, 'openai'),
  )
  const wrong = { rows: [{ zh: '水杯500ml', th: 'แก้วน้ำ 250 มล.' }] }
  assert.match(
    aiResult(JSON.stringify(wrong), { ...initial, mode: 'description', input: '水杯500ml' }, 'server').rows[0]
      .warning,
    /数字/,
  )
})

test('optional server constructs the provider request and only returns completion data', async (t) => {
  const server = makeServer({
    key: 'test-only',
    request: async (url, init) => {
      assert.match(init.headers.Authorization, /test-only/)
      assert.equal(JSON.parse(init.body).messages[0].role, 'system')
      return Response.json({ choices: [{ message: { content: 'test-response' } }], other: 'ignored' })
    },
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  assert.deepEqual(await fetch(origin + '/api/config').then((r) => r.json()), { enabled: true })
  const send = (options) =>
    fetch(origin + '/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ options, glossary: [] }),
    })
  assert.deepEqual(await (await send(initial)).json(), {
    choices: [{ message: { content: 'test-response' } }],
  })
  assert.equal((await send({ ...initial, category: 'unknown' })).status, 400)
  assert.equal((await send({ ...initial, input: '' })).status, 400)
})

test('claims and precise quantities are handled conservatively', () => {
  assert.doesNotMatch(title('纯棉短袖T恤'), /100%/)
  assert.match(title('100%纯棉短袖T恤'), /100%/)
  for (const [input, th] of [
    ['防泼水包', 'กระเป๋ากันน้ำ'],
    ['不防水包', 'กระเป๋ากันน้ำ'],
    ['鼠标不含电池', 'เมาส์พร้อมแบตเตอรี่'],
  ]) {
    const reply = JSON.stringify({ rows: [{ zh: input, th }] })
    assert.throws(() => aiResult(reply, { ...initial, input, mode: 'description' }, 'openai'))
  }
})
