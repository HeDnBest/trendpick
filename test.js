const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readDataset, rank, demo, markets } = require('./src/model');
const { readReports, bundle } = require('./sync');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const sample =
  '\ufeff分类: 所有类别\r\n\r\n天,พัดลมพกพา: (泰国),"earbuds, white: (Thailand)"\r\n2026-06-01,20,<1\r\n2026-06-02,30,10\r\n';
test('Google Trends 日期、混合语言、转义、<1 与国家核验', () => {
  const set = readDataset(sample, 'TH', 'trends', 'test');
  assert.equal(set.items[1].term, 'earbuds, white');
  assert.equal(set.items[0].name, '手持小风扇');
  assert.equal(set.items[1].values[0], 0.5);
  assert.equal(set.belowOne, true);
  assert.throws(() => readDataset(sample, 'VN', 'trends', 'test'), /地区/);
  assert.throws(() => readDataset(sample.replace('30,10', '101,10'), 'TH', 'trends', 'test'), /无效/);
});
const owned = '日期,甲,乙\n2026-01-01,3,0\n2026-01-02,5,0\n2026-01-03,4,2\n2026-01-04,8,6';
const own = (txt) => readDataset(txt, 'TH', 'own', 'test');
test('自有汇总全表归一、环比、基期为零、周期不足', () => {
  const set = own(owned);
  const [a, b] = rank(set, 2);
  assert.equal(a.score, 75);
  assert.equal(a.growth, 50);
  assert.equal(b.growth, null);
  assert.equal(rank(set, 3)[0].prev, null);
});
test('拒绝无效数据', () => {
  for (const bad of [
    owned.replace('01-03', '01-02'),
    owned.replace('4,2', '4,'),
    owned.replace('甲', '用户ID'),
    owned.replace('5,0', '-2,0'),
    owned.replace('甲', '乙'),
    owned.replace('甲', '=SUM()'),
    owned.replace('甲,乙', '"甲,乙'),
    owned.replace('01-04', '02-30'),
    owned.replaceAll(/,\d/g, ',0'),
  ]) {
    assert.throws(() => own(bad));
  }
});
test('每个市场不同，日期完整，指数在范围内', () => {
  const terms = new Set();
  for (const geo of Object.keys(markets)) {
    const s = demo(geo);
    terms.add(rank(s, 30)[0].term);
    assert.equal(s.dates.length, 180);
    for (const p of s.items) assert(p.values.every((v) => v >= 0 && v <= 100));
  }
  assert.equal(terms.size, 7);
});
test('同步批量表，转义 HTML，拒绝多源冲突', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trendpick-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(dir, 'TH.own.csv'),
    owned.replace('甲', () => '</script>$&'),
  );
  const html = bundle('const synced=/*LOCAL_REPORTS*/[];', readReports(dir));
  assert(!html.includes('</script>'));
  assert(html.includes('$&'));
  fs.writeFileSync(path.join(dir, 'TH.trends.csv'), sample);
  assert.throws(() => readReports(dir), /多个来源/);
});
