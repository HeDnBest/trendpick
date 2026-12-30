// Small supervised pairwise reordering model for the phrase translator.
// Each example records the sequence of tagged constituents in a Thai listing.
// Learn how often A precedes B. Condition on register, with a backoff to the
// full corpus. Aggregate pairwise wins (Borda) to get a stable global order.
export const roles = [
  'brand',
  'item',
  'model',
  'audience',
  'shape',
  'material',
  'spec',
  'color',
  'style',
  'feature',
  'use',
] as const
export type Role = (typeof roles)[number]
const names: Record<string, Role> = {
  b: 'brand',
  i: 'item',
  m: 'model',
  a: 'audience',
  s: 'shape',
  t: 'material',
  n: 'spec',
  c: 'color',
  d: 'style',
  f: 'feature',
  u: 'use',
}

// Examples by register. The comments give representative sentence alignments.
const training = [
  [
    'biastcd fu', // เสื้อยืด ผู้หญิง คอกลม ผ้าฝ้าย สีขาว สไตล์เกาหลี ระบายอากาศดี ใส่ได้ทุกวัน
    'iasctfu',
    'iatsdfu',
    'iasntcfu',
    'iastndcfu',
    'biastncdfu',
    'iastcdu',
    'bitncfu', // กระบอกน้ำ สเตนเลส 500 มล. สีครีม พร้อมหลอด สำหรับเดินทาง
    'istncfu',
    'bitncf',
    'imtc fu',
    'bimsncfu',
    'isntcfu',
    'biatncf',
    'iatdcfu',
    'bimsnfu',
    'bimstncfu',
    'imsncf',
    'bimnafu',
    'bimastncdfu',
    'bimstncdfu',
  ],
  [
    'iasdftncu', // เสื้อยืด ผู้หญิง ทรงหลวม สไตล์เกาหลี ระบายอากาศดี ผ้าฝ้าย สีขาว
    'ibmasdfntcu',
    'iasdtfncu',
    'iasdfuc',
    'iastdfuc',
    'iafsdtcu',
    'iasfdtncu',
    'ibmftncu',
    'ibmsfntcu',
    'imfsncu',
    'iftncu',
    'itfncu',
    'ifsntcu',
    'isfntcu',
    'ibmasdftncu',
    'imasftncu',
    'ibmsfncu',
    'iaftnc',
    'ibmfntcu',
    'ibmasdftncu',
  ],
  [
    'biatnsf',
    'iatsdc',
    'iast',
    'iasdc',
    'iatf',
    'iasf',
    'biatnsdcfu',
    'iastcf',
    'bimtncsfu',
    'bimtncsfu',
    'bitncf',
    'bimtnf',
    'itnf',
    'imsc',
    'itncu',
    'infu',
  ],
].map((set) => set.map((s) => [...s.replaceAll(' ', '')].map((k) => names[k])))

const profiles = training.map((_, style) => {
  const precedes = (p: Role, q: Role) => {
    let wins = 1
    training.forEach((set, i) =>
      set.forEach((row) => {
        const a = row.indexOf(p),
          b = row.indexOf(q)
        if (a >= 0 && b > a) wins += i === style ? 7 : 1
      }),
    )
    return wins
  }
  return Object.fromEntries(
    roles.map((x) => [
      x,
      Object.fromEntries(
        roles.map((y) => {
          const forward = precedes(x, y)
          return [y, forward / (forward + precedes(y, x))]
        }),
      ),
    ]),
  ) as Record<Role, Record<Role, number>>
})

export function reorder<T extends { role: Role }>(parts: T[], style: number): T[] {
  const distinct = [...new Set(parts.map((p) => p.role))]
  const scores = new Map(
    distinct.map((p) => [p, distinct.reduce((sum, q) => sum + profiles[style][p][q], 0)]),
  )
  return [...parts].sort((a, b) => scores.get(b.role)! - scores.get(a.role)!)
}
