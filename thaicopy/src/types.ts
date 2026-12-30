export type Mode = 'title' | 'keywords' | 'description'
export const platforms = ['通用', 'Shopee', 'Lazada', 'TikTok Shop'] as const
export const categories = [
  '自动识别',
  '服饰鞋包',
  '美妆个护',
  '家居生活',
  '数码电子',
  '母婴用品',
  '户外运动',
  '食品饮料',
  '宠物用品',
  '其他',
] as const
export type Category = (typeof categories)[number]
export type Platform = (typeof platforms)[number]
export type PlatformId = 0 | 1 | 2 | 3
export type Engine = 'local' | 'openai' | 'deepseek' | 'server'
export const engines: Record<Engine, string> = {
  local: '本地翻译',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
  server: '服务端 AI',
}
export interface Preferences {
  engine: Engine
  key: string
  model: string
}
export type Term = { zh: string; th: string }
export type Options = {
  mode: Mode
  input: string
  platform: Platform
  category: Category
  limit: number
}
export type Row = Term & { warning?: string; omitted?: boolean; variant?: number }
export type Result = {
  rows: Row[]
  engine: Engine
  notes: string[]
  terms: Term[]
}
export type Entry = { id: string; time: number; options: Options; result: Result }
export const labels: Record<Mode, string> = {
  title: '标题生成',
  keywords: '关键词翻译',
  description: '商品描述',
}
export const actions: Record<Mode, string> = {
  title: '生成泰语标题',
  keywords: '翻译关键词',
  description: '生成泰语描述',
}
export const styles = ['自然地道', '搜索优化', '简洁精炼']
export const samples: Record<Mode, string[]> = {
  title: [
    '女款短袖T恤，100%纯棉面料，圆领宽松版型，韩系简约风，柔软透气',
    '316不锈钢保温杯，500ml，带吸管，防漏便携，奶油白',
    '无线蓝牙耳机，降噪，入耳式，低延迟，适合运动',
    '女士斜挎包，小方包，大容量，防泼水，通勤百搭，黑色',
    '轻薄防晒霜，SPF50+ PA++++，清爽不油腻，50ml',
  ],
  keywords: [
    '纯棉短袖T恤，宽松版型，圆领，韩系穿搭，透气，夏季女装',
    '保温杯\n316不锈钢\n大容量\n防漏\n带吸管\n便携水杯',
    '手机壳，透明，防摔，磁吸，硅胶，适用于 iPhone 16 Pro',
  ],
  description: [
    '女士帆布托特包，大容量，可放A4文件，带拉链，适合日常通勤',
    '不锈钢保温杯，500ml，密封防漏，方便携带，适合办公室使用',
    '舒适透气的男士运动鞋，轻便，防滑鞋底，适合跑步和健身',
  ],
}
export const initial: Options = {
  mode: 'title',
  input: samples.title[0],
  platform: '通用',
  category: '自动识别',
  limit: 100,
}
