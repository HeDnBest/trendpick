import { phrases } from './phrases.ts'
import { reorder } from './order.ts'
import type { Role } from './order.ts'
import { categories } from './types.ts'
import type { Category, Options, Result, Row, Term } from './types.ts'

type Part = Term & { role: Role; alt?: string; custom?: boolean; category?: Category }
const dictionary = new Map<string, Part>()
const productTypes = ['apparel', 'beauty', 'home', 'tech', 'baby', 'sport', 'food', 'pet']
for (const [type, block] of Object.entries(phrases)) {
  const index = productTypes.indexOf(type)
  for (const row of block.trim().split('\n')) {
    const separator = row.indexOf(' ')
    const names = row.slice(0, separator).split('|')
    const [th, alt] = row.slice(separator + 1).split('~')
    for (const zh of names)
      dictionary.set(zh.toLowerCase(), {
        zh,
        th,
        alt,
        role: index === -1 ? (type as Role) : 'item',
        category: index === -1 ? undefined : categories[index + 1],
      })
  }
}
export const size = dictionary.size
export const lengthOf = (str: string) => [...str].length
export function keywords(input: string) {
  return input
    .split(/[，,、\n\t|；;]+/)
    .map((k) => k.trim())
    .filter(Boolean)
}
export function validate(opts: Options) {
  if (!opts.input.trim()) throw Error('请先输入需要翻译的中文内容')
  if (opts.input.length > 500) throw Error('请将输入控制在 500 字以内')
  if (opts.mode === 'keywords') {
    const words = keywords(opts.input)
    if (!words.length) throw Error('请至少输入一个关键词')
    if (words.length > 50) throw Error('每次最多翻译 50 个关键词，请分批输入')
  }
}
const measurements: Record<string, string> = {
  毫升: 'มล.',
  ml: 'มล.',
  升: 'ลิตร',
  l: 'ลิตร',
  克: 'กรัม',
  g: 'กรัม',
  千克: 'กก.',
  公斤: 'กก.',
  kg: 'กก.',
  毫米: 'มม.',
  mm: 'มม.',
  厘米: 'ซม.',
  公分: 'ซม.',
  cm: 'ซม.',
  米: 'ม.',
  m: 'ม.',
  寸: 'นิ้ว',
  英寸: 'นิ้ว',
  w: 'W',
  瓦: 'W',
  v: 'V',
  伏: 'V',
  mah: 'mAh',
  毫安时: 'mAh',
  毫安: 'mAh',
  gb: 'GB',
  tb: 'TB',
  hz: 'Hz',
  khz: 'kHz',
  个: 'ชิ้น',
  支: 'ชิ้น',
  片: 'แผ่น',
  只: 'ชิ้น',
  双: 'คู่',
  对: 'คู่',
  条: 'ชิ้น',
  件: 'ชิ้น',
  套: 'ชุด',
  瓶: 'ขวด',
  包: 'ซอง',
  袋: 'ถุง',
  盒: 'กล่อง',
  色: 'สี',
  小时: 'ชม.',
  天: 'วัน',
  年: 'ปี',
  档: 'ระดับ',
  层: 'ชั้น',
  '%': '%',
}
const unitRe = new RegExp(
  '^(\\d+(?:\\.\\d+)?)\\s*(' +
    Object.keys(measurements)
      .sort((a, b) => b.length - a.length)
      .join('|') +
    ')(?![a-z])(?:装|组合)?',
  'i',
)
const simple = (zh: string, th: string, role: Role): Part => ({ zh, th, role })
const ignore =
  /^(?:适合于|适合|适用人群|适用场景|主要卖点|商品名称|商品信息|产品名称|产品|商品|材质|容量|尺寸|颜色|净含量|款式|尺码|规格|面料|版型|设计|搭配|支持|采用|精选|使用|具有|用于|以及|适宜|的|和|与|款|型|装|更|非常|特别|超|带有|含有|具有|配备|为|是|这款|这一款|一款|一件)/
const filler =
  /^(?:神器|🔥|热卖|爆款|畅销|包邮|跨境|网红同款|网红|厂家直销|一件代发|高品质|高端|高档|高级感|优质|正品保证|特价|现货|促销|限时抢购|全网最低|全网最低价|新上市)/
function scan(text: string, glossary: Term[], category: Category) {
  const local = new Map(glossary.map((t) => [t.zh.trim().normalize('NFKC').toLowerCase(), t]))
  const preferred = [...local.keys()].filter(Boolean).sort((a, b) => b.length - a.length)
  let remaining = text.normalize('NFKC').trim(),
    skipped = false,
    previousUnknown = false
  const unknown: string[] = [],
    items: Part[] = []
  let possibleModel = false
  const take = (n: number, p?: Part) => {
    remaining = remaining.slice(n)
    if (p) items.push(p)
    previousUnknown = false
  }
  while (remaining) {
    const lower = remaining.toLowerCase()
    const exact = preferred.find((k) => lower.startsWith(k))
    if (exact) {
      const term = local.get(exact)!
      take(exact.length, { ...term, custom: true, role: dictionary.get(exact)?.role ?? 'brand' })
      continue
    }
    const sep = /^[\s，,、。:：;；.。!！?？\-—+*·()[\]{}【】/|~"'“”<>]+/.exec(remaining)
    if (sep) {
      take(sep[0].length)
      continue
    }
    const promo = filler.exec(remaining)
    if (promo) {
      skipped = true
      take(promo[0].length)
      continue
    }
    let entry: Part | undefined
    for (let n = Math.min(15, remaining.length); n > 0; n--) {
      entry = dictionary.get(lower.slice(0, n))
      if (
        entry &&
        preferred.some((k) => {
          const i = lower.indexOf(k)
          return i > 0 && i < n
        })
      )
        entry = undefined
      if (entry) break
    }
    if (entry) {
      take(entry.zh.length, { ...entry, zh: remaining.slice(0, entry.zh.length) })
      continue
    }
    const fit = /^(?:专为|兼容|适用于|适配|适用|通用型)/.exec(remaining)
    if (fit) {
      take(fit[0].length)
      possibleModel = true
      continue
    }
    const ignored = ignore.exec(remaining)
    if (ignored) {
      take(ignored[0].length)
      continue
    }
    const measure = unitRe.exec(remaining)
    if (measure) {
      const unit = measurements[measure[2].toLowerCase()]
      take(measure[0].length, simple(measure[0], measure[1] + (unit === '%' ? '' : ' ') + unit, 'spec'))
      continue
    }
    const named =
      /^(?:iPhone|iPad|Galaxy|AirPods|Redmi|Note|MacBook|Pixel|Mate|Watch|Xiaomi|OPPO|Vivo|Huawei|Samsung)(?:\s+(?:(?:Pro|Max|Air|Plus|Mini|Ultra|Note|SE|Galaxy|Fold|Lite|Flip|Ultra|5G|4G)|[A-Z]{0,3}\d+[A-Za-z]*))*(?![a-z\d])/i.exec(
        remaining,
      )
    if (named) {
      const device = named[0]
      const brand = /^(?:xiaomi|oppo|vivo|huawei|samsung)$/i.test(device)
      take(device.length, simple(device, device, brand && !possibleModel ? 'brand' : 'model'))
      continue
    }
    const model =
      /^(?:SPF\s*\d+\+?|PA\+{1,4}|[A-Za-z0-9][A-Za-z0-9]*(?:[._\-/][A-Za-z0-9]+)*\+?|[\u0e00-\u0e7f]+)/i.exec(
        remaining,
      )
    if (model) {
      const value = model[0]
      const spec =
        /^(?:SPF|PA\+|IPX?\d|\d+(?:W|V|K|H|G)|\d+\.\d+|(?:XX?L|XS|S|M|L|XXXL)$)/i.test(value) &&
        !/^(?:Samsung|Sony|Logitech|Lenovo|LG|Mac|MagSafe|Xiaomi)/i.test(value)
      const isModel =
        possibleModel || /^(?:iPhone|iPad|AirPods|Galaxy|Pro|Max|Plus|Mini|Ultra|Note|Redmi|\d)/i.test(value)
      take(
        value.length,
        simple(
          value,
          value,
          spec ? 'spec' : isModel ? 'model' : /[\u0E00-\u0E7F]/.test(value) ? 'item' : 'brand',
        ),
      )
      continue
    }
    const char = [...remaining][0]
    if (previousUnknown) unknown[unknown.length - 1] += char
    else unknown.push(char)
    previousUnknown = true
    remaining = remaining.slice(char.length)
  }
  // Mainland marketplace titles often repeat broad category terms and synonyms.
  // Collapse these only when a more specific head is present.
  const broad =
    /^(?:上衣|衣服|服装|女装|夏季女装|男装|鞋子|鞋|女包|男包|包包|包|裙子|裤子|饰品|灯|水杯|杯|耳机|宠物用品|化妆品|护肤品|厨房用品|童装)$/
  const specific = items.filter((p) => p.role === 'item' && !broad.test(p.zh))
  const normalized: Part[] = []
  for (const p of items) {
    if (!p.custom && specific.length) {
      if (broad.test(p.zh)) {
        if (/^夏季女装|^(女|男)/.test(p.zh)) {
          const female = p.zh.includes('女')
          normalized.push(simple(female ? '女款' : '男款', female ? 'ผู้หญิง' : 'ผู้ชาย', 'audience'))
          if (p.zh === '夏季女装') normalized.push(simple('夏季', 'สำหรับหน้าร้อน', 'use'))
        }
        continue
      }
      if (p.zh === '长裙' && specific.some((i) => i.zh === '连衣裙')) {
        normalized.push(simple('长款', 'ตัวยาว', 'shape'))
        continue
      }
      if (p.zh === '单肩包' && specific.some((i) => i.zh === '斜挎包' || i.zh === '托特包')) {
        normalized.push(simple(p.zh, 'สะพายไหล่', 'feature'))
        continue
      }
      if (p.zh === '运动' && items.some((i) => i.zh === '跑步')) continue
      if (p.zh === '苹果' && items.some((i) => /^iphone/i.test(i.zh))) continue
    }
    normalized.push(p)
  }
  const group = category === '自动识别' ? items.find((p) => p.category)?.category : category
  const has = (re: RegExp) => items.some((p) => re.test(p.zh))
  const contextual = normalized.map((p): Part => {
    if (p.custom) return p
    if (p.zh === '手机' && has(/支架|壳|保护膜|散热器/)) return simple(p.zh, 'สำหรับมือถือ', 'use')
    if (p.zh === '单肩' || p.zh === '斜挎') return { ...p, role: 'feature' }
    if (p.zh === '无线' && has(/鼠标|键盘|音箱|麦克风/)) return simple(p.zh, 'ไร้สาย', 'shape')
    if (p.zh === '无线' && has(/无线耳机/)) return simple(p.zh, 'หูฟังไร้สาย', 'item')
    if (p.zh === '小方包' && has(/斜挎包|单肩包|手提包/)) return simple(p.zh, 'ทรงเหลี่ยมใบเล็ก', 'shape')
    if (p.zh === '大容量' || p.zh === '容量大') {
      if (has(/包|箱|篮/)) return simple(p.zh, 'จุของได้เยอะ', 'feature')
      return simple(p.zh, 'ความจุสูง', 'feature')
    }
    if (p.zh === '无线' && has(/蓝牙耳机/)) return simple(p.zh, 'ไร้สาย', 'shape')
    if (p.zh === '防晒' && group === '美妆个护') return simple(p.zh, 'ป้องกันแสงแดด', 'feature')
    if (p.zh === '超薄' && group === '数码电子') return simple(p.zh, 'บางพิเศษ', 'feature')
    if (p.zh === '柔软' && group === '服饰鞋包') return simple(p.zh, 'เนื้อนุ่ม', 'feature')
    if (p.zh === '黑色' && group === '美妆个护' && has(/眉笔|眼线笔/)) return simple(p.zh, 'สีดำ', 'color')
    if (p.zh === '轻薄' && group === '美妆个护') return simple(p.zh, 'เนื้อบางเบา', 'shape')
    if (p.zh === '玻璃' && !has(/杯|瓶|罐/)) return simple(p.zh, 'กระจก', 'material')
    if (p.zh === '苹果' && group === '食品饮料') return simple(p.zh, 'แอปเปิล', 'item')
    if (p.zh === '苹果' && has(/壳|数据线|支架|膜|套/)) return simple(p.zh, 'iPhone', 'model')
    if (
      ['服饰鞋包', '户外运动'].includes(group || '') &&
      /^(运动|跑步|健身)$/.test(p.zh) &&
      has(/鞋|裤|服|上衣/)
    )
      return simple(p.zh, p.th, 'use')
    if (/^(短袖|长袖)$/.test(p.zh) && has(/服|衫|恤|上衣|裙/))
      return simple(p.zh, p.zh === '短袖' ? 'แขนสั้น' : 'แขนยาว', 'shape')
    if (/^(纯棉|全棉)/.test(p.zh) && has(/^100%$/)) return simple(p.zh, 'ผ้าคอตตอน', 'material')
    if (p.role === 'brand' && possibleModel && p.category === undefined && /华为|三星|小米/.test(p.zh))
      return { ...p, role: 'model' }
    return p
  })
  const unique = contextual.filter(
    (p, i, arr) => arr.findIndex((q) => q.th.toLowerCase() === p.th.toLowerCase()) === i,
  )
  const negated = unknown.some((u) => /[不未无非勿禁没否别缺除]/.test(u))
  const hasHead = unique.some((p) => p.role === 'item' || p.custom)
  return { negated, hasHead, parts: unique, unknown: [...new Set(unknown)], group, skipped, possibleModel }
}
function join(parts: Part[], alternative: boolean, fit = false) {
  let result = ''
  let previous: Part | undefined
  for (const part of parts) {
    const { role } = part
    const value = (alternative && part.alt) || part.th
    const glued =
      previous?.role === 'item' &&
      ((role === 'audience' && /^ผู้/.test(value)) ||
        (role === 'shape' && /^(แขน|ไร้สาย)/.test(value)) ||
        (role === 'material' &&
          /^(?:ซิลิโคน|เซรามิก|สเตนเลส|สแตนเลส|แก้ว|พลาสติก|หนัง|ผ้าแคนวาส)$/.test(value)))
    const prefix = fit && role === 'model' && previous?.role !== 'model' ? 'สำหรับ ' : ''
    result += (result && !glued ? ' ' : '') + prefix + value
    previous = part
  }
  return result
}

function compose(parts: Part[], o: Options, variant: number, compatible: boolean): Row {
  const search = variant === 1,
    short = variant === 2
  const order = reorder(parts, variant)
  const move = (role: Role, after: Role[]) => {
    const keep = order.filter((p) => p.role !== role)
    const index = keep.findLastIndex((p) => after.includes(p.role))
    if (index >= 0) {
      keep.splice(index + 1, 0, ...order.filter((p) => p.role === role))
      order.splice(0, order.length, ...keep)
    }
  }
  if (o.platform === 'Shopee') move('material', ['item', 'model', 'audience'])
  if (o.platform === 'Lazada') {
    const brand = order.filter((p) => p.role === 'brand')
    order.splice(0, order.length, ...brand, ...order.filter((p) => p.role !== 'brand'))
    move('spec', ['brand', 'item', 'model', 'audience', 'material'])
  }
  if (o.platform === 'TikTok Shop') move('feature', ['brand', 'item', 'model', 'audience'])
  const compare = (chosen: Part[]) => order.filter((p) => chosen.includes(p))
  const mandatory = (p: Part) =>
    p.custom ||
    (/^(?:不|非|无)/.test(p.zh) && p.role === 'feature') ||
    ['item', 'brand', 'model', 'spec'].includes(p.role)
  const priority = (p: Part) =>
    p.custom
      ? -1
      : mandatory(p) && p.role === 'feature'
        ? 3
        : [
            'item',
            'brand',
            'model',
            'spec',
            'audience',
            'material',
            ...(search
              ? ['style', 'shape', 'feature']
              : o.platform === 'TikTok Shop'
                ? ['feature', 'shape', 'style']
                : ['shape', 'feature', 'style']),
            'color',
            'use',
          ].indexOf(p.role)
  const key = [...order].sort((a, b) => priority(a) - priority(b))
  const render = (list: Part[]) => join(compare(list), search, compatible)
  const chosen: Part[] = []
  for (const p of key) {
    const required = mandatory(p)
    if (
      short &&
      (chosen.length >= 4 || lengthOf(render([...chosen, p])) > 52) &&
      !required &&
      chosen.length >= 2
    )
      continue
    if (lengthOf(render([...chosen, p])) <= o.limit) chosen.push(p)
  }
  const sorted = compare(chosen)
  return {
    zh: sorted.map((p) => p.zh).join('、'),
    th: render(chosen),
    omitted: !short && chosen.length < parts.length,
    warning: key.some((p) => mandatory(p) && !chosen.includes(p))
      ? '长度限制导致关键资料未包含，请提高字数上限。'
      : undefined,
  }
}

export function translateLocal(o: Options, glossary: Term[] = []): Result {
  validate(o)
  const result: Result = { rows: [], engine: 'local', notes: [], terms: [] }
  const unmatched = new Set<string>()
  const from = (input: string) => {
    const parsed = scan(input, glossary, o.category)
    for (const { zh, th } of parsed.parts) {
      if (!result.terms.find((t) => t.zh === zh) && zh !== th) result.terms.push({ zh, th })
    }
    for (const word of parsed.unknown) unmatched.add(word)
    if (parsed.skipped && !result.notes.includes('已略去促销套话。')) result.notes.push('已略去促销套话。')
    return parsed
  }
  if (o.mode === 'keywords') {
    result.rows = keywords(o.input).map((zh) => {
      const { parts, unknown, possibleModel } = from(zh)
      const th = join(reorder(parts, o.platform === 'Shopee' ? 1 : 0), o.platform === 'Shopee', possibleModel)
      if (unknown.length || !th)
        return { zh, th: '', warning: unknown.length ? '待核对 · ' + unknown.join('、') : '未识别' }
      return { zh, th }
    })
  } else {
    const { parts, possibleModel, negated, hasHead, unknown } = from(o.input)
    if (negated) {
      result.notes.push(
        '有未识别的否定或限制条件，为避免写反含义，已暂停本地生成。请调整表述、添加术语或使用大模型。',
      )
      return result
    }
    if (unknown.length && !hasHead) {
      result.notes.push('未识别商品名或关键信息「' + unknown.join('、') + '」，请补充术语或使用大模型。')
      return result
    }
    if (o.mode === 'title') {
      const variants = [0, 1, 2].map((v) => compose(parts, o, v, possibleModel))
      result.rows = variants
        .map((r, i) => ({ ...r, variant: i }))
        .filter((r, i) => r.th && variants.findIndex((v) => r.th === v.th) === i)
      if (result.rows.some((r) => r.omitted))
        result.notes.push('已按标题长度精简部分信息，发布前请核对规格。')
    } else if (parts.length) {
      const sorted = reorder(parts, o.platform === 'Shopee' ? 1 : 0)
      const isIntro = (p: Part) =>
        ['item', 'brand', 'model', 'audience', 'material', 'spec', 'shape', 'color'].includes(p.role)
      const intro = sorted.filter(isIntro),
        benefits = sorted.filter((p) => !isIntro(p))
      const first = join(intro, false, possibleModel)
      const second = join(benefits, o.platform === 'Shopee')
      const text = (o.platform === 'TikTok Shop' ? [second, first] : [first, second])
        .filter(Boolean)
        .join('\n')
      result.rows = [{ zh: [...intro, ...benefits].map((p) => p.zh).join('、'), th: text }]
    }
  }
  if (unmatched.size)
    result.notes.push('未翻译「' + [...unmatched].join('、') + '」，请补充术语或使用大模型。')
  if (!result.rows.some((r) => r.th) && !unmatched.size)
    result.notes.push('没有足够的商品信息，请补充商品名、材质或规格。')
  return result
}
