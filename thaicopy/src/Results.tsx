import {
  Check,
  Copy as ClipboardIcon,
  Download,
  Languages,
  Loader2,
  Star,
  TriangleAlert,
  BookOpen,
} from 'lucide-react'
import { useState } from 'react'
import type { Options, Result, Row, Term, Entry } from './types'
import { styles } from './types'
import { lengthOf } from './translate'

export function saveCSV(values: Term[], filename: string) {
  function quote(value: string) {
    const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const csv = '\uFEFF中文,泰语\r\n' + values.map((v) => quote(v.zh) + ',' + quote(v.th)).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  link.download = filename + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    const area = document.createElement('textarea')
    area.value = value
    area.style.cssText = 'position:fixed;left:-10000px;top:0'
    document.body.append(area)
    try {
      area.select()
      if (!document.execCommand('copy')) throw Error('请选中文本手动复制')
    } finally {
      area.remove()
    }
  }
}
export function Copy({
  value,
  notify,
  label = '复制泰语',
  withText = false,
}: {
  value: string
  notify: (s: string) => void
  label?: string
  withText?: boolean
}) {
  const [done, setDone] = useState(false)
  return (
    <button
      className={withText ? 'text-action' : 'icon'}
      disabled={!value}
      title={label}
      aria-label={label}
      onClick={async () => {
        try {
          await copyText(value)
          setDone(true)
          notify('已复制到剪贴板')
          setTimeout(() => setDone(false), 1500)
        } catch {
          notify('剪贴板不可用，请选中文本手动复制')
        }
      }}
    >
      {done ? <Check size={17} color="#079c79" /> : <CopyIcon />}
      {withText && label}
    </button>
  )
}
function CopyIcon() {
  return <ClipboardIcon size={17} />
}

type OutputProps = {
  result: Result | null
  opts: Options
  compare: boolean
  setCompare: (v: boolean) => void
  toggleStar: (r: Row) => void
  saved: Entry[]
  notify: (s: string) => void
  busy: boolean
  error: string
  cancel: () => void
  onGlossary: () => void
}
export function Output({
  result,
  opts,
  compare,
  setCompare,
  toggleStar,
  saved,
  notify,
  busy,
  error,
  cancel,
  onGlossary,
}: OutputProps) {
  const keys = opts.mode === 'keywords',
    title = opts.mode === 'title'
  const rows = result?.rows ?? []
  const translated = rows.filter((r) => r.th)
  function actions(r: Row) {
    if (!r.th) return null
    const star = saved.some((item) => item.result.rows[0].th === r.th)
    const label = star ? '取消收藏' : '收藏'
    return (
      <div className="row-actions">
        <button
          className={'icon' + (star ? ' saved' : '')}
          aria-label={label}
          aria-pressed={star}
          title={label}
          onClick={() => toggleStar(r)}
        >
          <Star size={18} fill={star ? 'currentColor' : 'none'} />
        </button>
        <Copy value={r.th} notify={notify} />
      </div>
    )
  }
  return (
    <section className="right" aria-label="翻译结果" aria-busy={busy}>
      <div className="section-head">
        <h2>
          {title ? '生成结果' : keys ? '翻译结果' : '泰语描述'}
          {rows.length > 0 && <span className="count">{rows.length}</span>}
        </h2>
        {keys ? (
          <button
            className="text-action"
            disabled={!translated.length}
            onClick={() => saveCSV(rows, '泰小译-关键词')}
          >
            <Download size={16} />
            导出 CSV
          </button>
        ) : (
          <button
            className="toggle"
            role="switch"
            aria-checked={compare}
            onClick={() => setCompare(!compare)}
          >
            中文对照
            <span />
          </button>
        )}
      </div>
      {error ? (
        <div className="empty problem" role="alert">
          <TriangleAlert />
          {error}
        </div>
      ) : busy ? (
        <div className="empty">
          <Loader2 className="spin" />
          正在生成泰语文案…
          <button className="text-action" onClick={cancel}>
            取消生成
          </button>
        </div>
      ) : !result ? (
        <div className="empty">
          <div className="empty-icon">
            <Languages strokeWidth={1.65} size={36} />
          </div>
          <strong>等待{keys ? '翻译' : '生成'}</strong>
          <span>输入中文内容后，点击「{keys ? '翻译关键词' : title ? '生成泰语标题' : '生成泰语描述'}」</span>
        </div>
      ) : (
        <>
          {result.notes.length > 0 && (
            <div className="warning" role="status">
              <TriangleAlert size={16} />
              <div>
                {result.notes.join(' ')}
                {result.notes.some((t) => t.includes('术语')) && (
                  <button onClick={onGlossary}>
                    <BookOpen size={14} />
                    打开术语库
                  </button>
                )}
              </div>
            </div>
          )}
          {keys ? (
            <div className="keys">
              <div className="keyrow keyheading">
                <span>中文关键词</span>
                <span>泰语译文</span>
              </div>
              <div className="keylist">
                {rows.map((r, i) => (
                  <div className="keyrow" key={i}>
                    <span>{r.zh}</span>
                    <div>
                      {r.th && <span lang="th">{r.th}</span>}
                      {r.warning && <div className="small-warning">{r.warning}</div>}
                    </div>
                    {actions(r)}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="cards">
              {rows.map((r, i) => (
                <article className={'result-card var' + (r.variant ?? i)} key={i}>
                  <div className="card-head">
                    <span className="badge">{title ? styles[r.variant ?? i] : '商品描述'}</span>
                    <span className="characters">{lengthOf(r.th)} 字符</span>
                    {actions(r)}
                  </div>
                  <div lang="th">{r.th}</div>
                  {compare && <div className="back">{r.zh}</div>}
                  {r.warning && <div className="small-warning">{r.warning}</div>}
                </article>
              ))}
            </div>
          )}
          {keys && (
            <div className="copyall">
              <span>
                已翻译 {translated.length} / {rows.length} 个词
              </span>
              <Copy
                value={translated.map((r) => r.th).join('\n')}
                withText
                label={translated.length === rows.length ? '复制全部译文' : '复制已译内容'}
                notify={notify}
              />
            </div>
          )}
        </>
      )}
    </section>
  )
}
