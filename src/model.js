'use strict';
const markets = {
  TH: '泰国',
  VN: '越南',
  MY: '马来西亚',
  ID: '印度尼西亚',
  PH: '菲律宾',
  US: '美国',
  JP: '日本',
};
const categories = [
  '家用电器',
  '数码电子',
  '美妆个护',
  '家居生活',
  '服饰箱包',
  '运动户外',
  '汽车用品',
  '其他',
];
// Candidate terms, not actual market measurements.
const catalog = [
  [
    '手持小风扇',
    0,
    'พัดลมพกพา',
    'quạt cầm tay',
    'kipas mini',
    'kipas portable',
    'portable fan',
    'handheld fan',
    'ハンディファン',
  ],
  [
    '无线蓝牙耳机',
    1,
    'หูฟังบลูทูธ',
    'tai nghe bluetooth',
    'earbuds',
    'earphone bluetooth',
    'wireless earbuds',
    'wireless earbuds',
    'ワイヤレスイヤホン',
  ],
  [
    '防晒霜',
    2,
    'ครีมกันแดด',
    'kem chống nắng',
    'sunscreen',
    'sunscreen',
    'sunscreen',
    'sunscreen',
    '日焼け止め',
  ],
  [
    '便携充电宝',
    1,
    'พาวเวอร์แบงค์',
    'sạc dự phòng',
    'power bank',
    'power bank',
    'power bank',
    'power bank',
    'モバイルバッテリー',
  ],
  [
    '大容量保温杯',
    3,
    'แก้วเก็บความเย็น',
    'bình giữ nhiệt',
    'tumbler',
    'tumbler',
    'insulated tumbler',
    'insulated tumbler',
    'タンブラー',
  ],
  [
    '智能手表',
    1,
    'สมาร์ทวอทช์',
    'đồng hồ thông minh',
    'smartwatch',
    'smartwatch',
    'smartwatch',
    'smartwatch',
    'スマートウォッチ',
  ],
  [
    '空气净化器',
    0,
    'เครื่องฟอกอากาศ',
    'máy lọc không khí',
    'penapis udara',
    'air purifier',
    'air purifier',
    'air purifier',
    '空気清浄機',
  ],
  [
    '单肩包',
    4,
    'กระเป๋าสะพายข้าง',
    'túi đeo vai',
    'beg bahu',
    'tas bahu',
    'shoulder bag',
    'shoulder bag',
    'ショルダーバッグ',
  ],
  [
    '空气炸锅',
    0,
    'หม้อทอดไร้น้ำมัน',
    'nồi chiên không dầu',
    'air fryer',
    'air fryer',
    'air fryer',
    'air fryer',
    'エアフライヤー',
  ],
  ['精华液', 2, 'เซรั่ม', 'serum', 'serum muka', 'serum wajah', 'face serum', 'face serum', '美容液'],
  [
    '休闲运动鞋',
    4,
    'รองเท้าผ้าใบ',
    'giày sneaker',
    'sneakers',
    'sepatu sneakers',
    'sneakers',
    'sneakers',
    'スニーカー',
  ],
  [
    '行车记录仪',
    6,
    'กล้องติดรถยนต์',
    'camera hành trình',
    'dashcam',
    'dashcam',
    'dash cam',
    'dash cam',
    'ドライブレコーダー',
  ],
  ['瑜伽垫', 5, 'เสื่อโยคะ', 'thảm yoga', 'tikar yoga', 'matras yoga', 'yoga mat', 'yoga mat', 'ヨガマット'],
  [
    '头戴式耳机',
    1,
    'หูฟังครอบหู',
    'tai nghe chụp tai',
    'headphones',
    'headphone',
    'headphones',
    'over ear headphones',
    'ヘッドホン',
  ],
  [
    '折叠晴雨伞',
    3,
    'ร่มพับ',
    'ô gấp',
    'payung lipat',
    'payung lipat',
    'folding umbrella',
    'compact umbrella',
    '折りたたみ傘',
  ],
  [
    '蘑菇台灯',
    3,
    'โคมไฟเห็ด',
    'đèn nấm',
    'lampu cendawan',
    'lampu jamur',
    'mushroom lamp',
    'mushroom lamp',
    'きのこランプ',
  ],
];
function product(id, geo) {
  const row = catalog[id];
  return { id, name: row[0], cat: categories[row[1]], term: row[2 + Object.keys(markets).indexOf(geo)] };
}
function iso(d) {
  return d.toISOString().slice(0, 10);
}
function demo(geo) {
  const m = Object.keys(markets).indexOf(geo);
  const dates = Array.from({ length: 180 }, (_, i) => iso(new Date(Date.UTC(2026, 5, 30 + i - 179))));
  const top = [
    [
      52, 58, 56, 67, 70, 64, 69, 80, 76, 65, 63, 68, 66, 74, 82, 79, 88, 83, 72, 77, 74, 83, 93, 90, 81, 85,
      83, 91, 88, 99,
    ],
    [
      33, 44, 41, 48, 46, 53, 61, 56, 47, 44, 52, 59, 54, 55, 68, 64, 59, 68, 63, 58, 56, 64, 62, 72, 69, 60,
      67, 78, 75, 82,
    ],
    [
      28, 24, 32, 38, 30, 35, 43, 40, 36, 41, 47, 40, 35, 45, 49, 56, 48, 44, 48, 54, 49, 43, 52, 54, 60, 56,
      49, 55, 62, 58,
    ],
  ];
  const levels = [62, 50, 50, 52, 23, 33, 15, 29, 29, 33, 24, 21, 12, 19, 11, 13];
  const current = [79, 62, 47, 42, 40, 38, 35, 33, 32, 30, 29, 27, 25, 23, 21, 19];
  return {
    id: 'demo-' + geo,
    geo,
    kind: 'demo',
    title: '演示数据',
    dates,
    items: catalog.map((_, i) => {
      const id = (5 * m + i) % catalog.length;
      let seed = 1 + id * 1873 + m;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const values = dates.map((_, day) => {
        const t = day - 150;
        if (!m && t >= 0 && i < 3) return top[i][t];
        const v = t < 0 ? levels[i] * (t < -30 ? 0.88 : 1) : current[i];
        const rise =
          t < 0 ? 0 : (t - 14.5) * (i === 2 || i === 3 || i === 9 ? -0.22 : i % 3 === 0 ? 0.59 : 0.36);
        return Math.round(
          Math.min(
            100,
            Math.max(
              1,
              v + rise + 3 * Math.sin(t * 1.05 + id) + 3 * Math.cos(t * 0.47 + id) + 8 * (random() - 0.5),
            ),
          ),
        );
      });
      return { ...product(id, geo), values };
    }),
  };
}
const average = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
function rank(set, n) {
  return set.items
    .map((p) => {
      const series = p.values.slice(-n),
        score = average(series);
      const prev = p.values.length >= 2 * n ? average(p.values.slice(-2 * n, -n)) : null;
      return { ...p, series, score, prev, growth: prev > 0 ? 100 * (score / prev - 1) : null };
    })
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ ...p, rank: i + 1 }));
}
function csvRows(raw) {
  if (raw.includes('\uFFFD')) throw Error('文件编码异常，请另存为 UTF-8 CSV。');
  let rows = [],
    row = [],
    value = '',
    quoted = false;
  for (let i = 0; i <= raw.length; i++) {
    const ch = raw[i] ?? '\n';
    if (ch === '"') {
      if (quoted && raw[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (ch === ',' || ch === '\n' || ch === '\r')) {
      row.push(value.trim());
      value = '';
      if (ch !== ',') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else value += ch;
  }
  if (quoted) throw Error('引号不完整，请检查 CSV。');
  return rows;
}
const regions = {
  TH: ['Thailand', '泰国', '泰國', 'ไทย', 'ประเทศไทย', 'タイ', 'Thái Lan'],
  MY: ['Malaysia', '马来西亚', '馬來西亞', 'マレーシア'],
  VN: ['Vietnam', 'Việt Nam', '越南', 'ベトナム'],
  PH: ['Philippines', '菲律宾', '菲律賓', 'Pilipinas', 'フィリピン'],
  ID: ['Indonesia', '印尼', '印度尼西亚', '印度尼西亞', 'インドネシア'],
  US: ['United States', '美国', '美國', 'อเมริกา', 'สหรัฐอเมริกา', 'アメリカ合衆国'],
  JP: ['Japan', '日本', 'ญี่ปุ่น', 'Jepang', 'Jepun'],
};
function readDataset(raw, geo, kind, title) {
  const google = kind === 'trends';
  const rows = csvRows(raw.replace(/^\uFEFF/, ''));
  const first = rows.findIndex((r) => /^\d{4}-\d\d-\d\d$/.test(r[0]));
  if (first < 1 || first > 5)
    throw Error('需要逐日数据（YYYY-MM-DD）。请在 Google Trends 选择过去 90 天，下载「热度随时间变化」CSV。');
  if (!google && (first !== 1 || !['日期', 'day', 'date'].includes(rows[0][0].toLowerCase())))
    throw Error('自有数据首行须为表头，第一列为「日期」或 Date，后续列为商品名。');
  const headers = rows[first - 1].slice(1),
    body = rows.slice(first);
  if (!headers.length || headers.length > (google ? 5 : 100))
    throw Error('仅支持 1 至 ' + (google ? 5 : 100) + ' 个商品列。');
  if (body.length > 366 || body.length < 2) throw Error('请导入 2 至 366 天的连续日数据。');
  const dates = body.map((r) => r[0]);
  dates.forEach((d, i) => {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(d) ||
      !Number.isFinite(Date.parse(d)) ||
      iso(new Date(d)) !== d ||
      (i && Date.parse(d) - Date.parse(dates[i - 1]) !== 86400000) ||
      body[i].length !== headers.length + 1
    )
      throw Error('请检查第 ' + (i + 1) + ' 条记录的日期和列数。日期须逐日递增，不得重复或跳日。');
  });
  const known = catalog.map((_, i) => product(i, geo));
  let belowOne = false;
  const items = headers.map((h, col) => {
    let term = h;
    if (google) {
      const match = h.match(/^(.+?)\s*[:：]\s*[（(](.+?)[)）]$/);
      if (!match) throw Error('请使用包含「关键词: (地区)」的 Google Trends 原始日表，或选择自有汇总数据。');
      // Some localized exports include a numeric date range before the country.
      const region = match[2].trim().replace(/^[0-9.\/\-\s–]+[,，]\s*/u, '');
      if (![geo, ...regions[geo]].some((n) => n.toLowerCase() === region.toLowerCase()))
        throw Error('CSV 地区与所选国家不符或地区名无法识别，请检查国家或改用英文界面导出。');
      term = match[1].trim();
    }
    if (
      /^(?:姓名|电话|手机号码?|买家|用户(?:名|ID)|邮箱|地址|收件人|订单号|email|phone|address|customer[ _]?id|user[ _]?id)$/i.test(
        term,
      )
    )
      throw Error('请勿导入个人或订单明细，仅接受按商品汇总的日数据。');
    if (!term || term.length > 80 || /^[=+@-]|[\x00-\x1f]/.test(term))
      throw Error('第 ' + (col + 2) + ' 列商品名无效。请使用简短的纯文本名称。');
    const p = known.find((p) => [p.name, p.term.toLowerCase()].includes(term.toLowerCase()));
    const values = body.map((r, i) => {
      const val = r[col + 1];
      if (google && val === '<1') {
        belowOne = true;
        return 0.5;
      }
      if (!/^\d{1,10}(\.\d{1,6})?$/.test(val) || (google && Number(val) > 100))
        throw Error(
          dates[i] + ' 第 ' + (col + 2) + ' 列数值无效。请使用非负数字，不能留空，搜索指数不能超过 100。',
        );
      return Number(val);
    });
    return { ...(p || { id: -1, name: term, cat: '其他' }), term, values };
  });
  if (new Set(items.map((p) => p.term.toLowerCase())).size !== items.length)
    throw Error('商品列有重复，请检查。');
  const peak = Math.max(...items.map((p) => Math.max(...p.values)));
  if (!peak) throw Error('所有指标都是 0，无法生成有效榜单。');
  if (!google) items.forEach((p) => (p.values = p.values.map((v) => (100 * v) / peak)));
  return { id: Date.now().toString(36), title, geo, dates, kind, items, belowOne, peak };
}

// Share the same validation rules between browser imports and local batch builds.
if (typeof module !== 'undefined' && module.exports) module.exports = { markets, readDataset, rank, demo };
