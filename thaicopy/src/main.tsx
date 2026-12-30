import { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Eraser,
  FileText,
  Grid2X2,
  History,
  Languages,
  LayoutDashboard,
  Ruler,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Tags,
  Trash2,
  WandSparkles,
  RefreshCw,
  Cloud,
  Download,
  SquarePen,
  Loader2,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Brand, Flag, Hero, PlatformIcon } from './Art'
import { Breakdown, Dialog, Glossary, Settings as SettingsDialog } from './dialogs'
import { Output, Copy, saveCSV } from './Results'
import { remote } from './ai'
import { actions, labels, initial, platforms, samples, engines, categories } from './types'
import type { Entry, Options, Preferences, Result, Row, Mode, Term } from './types'
import { translateLocal, validate } from './translate'
import '@fontsource-variable/noto-sans-thai'
import './styles.css'

type Page = '工作台' | '历史记录' | '我的收藏'
type Modal = 'settings' | 'glossary' | 'breakdown' | 'confirm' | null
const pages = { 工作台: LayoutDashboard, 历史记录: History, 我的收藏: Star }
const modes = { title: WandSparkles, keywords: Tags, description: FileText }
const fresh = { engine: 'local', key: '', model: '' } as const
const demo = translateLocal(initial)
const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
const keyName = (key: string) => 'thaicopy.1.' + key
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(keyName(key)) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
function makeEntry(options: Options, result: Result): Entry {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    time: Date.now(),
    options,
    result,
  }
}
function Select({
  icon,
  label,
  value,
  onChange,
  children,
}: {
  icon: ReactNode
  label: string
  value: string | number
  onChange: (v: string) => void
  children: ReactNode
}) {
  return (
    <label>
      {label}
      <span className="selector">
        {icon}
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {children}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  )
}

function App() {
  const [page, navigate] = useState<Page>('工作台')
  const [modal, setModal] = useState<Modal>(null)
  const [prefs, setPrefs] = useState<Preferences>(fresh)
  const [hosted, setHosted] = useState(false)
  const [opts, setOptions] = useState<Options>(initial)
  const [result, setResult] = useState<Result | null>(() =>
    read<Term[]>('terms', []).length ? translateLocal(initial, read('terms', [])) : demo,
  )
  const [compare, setCompare] = useState(() => read('compare', true))
  const [history, setHistory] = useState<Entry[]>(() => read('history', []))
  const [saved, setSaved] = useState<Entry[]>(() => read('saved', []))
  const [terms, setTerms] = useState<Term[]>(() => read('terms', []))
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [unstored, setUnstored] = useState(false)
  const messageTimer = useRef<number>(0)
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const drafts = useRef<Partial<Record<Mode, { options: Options; result: Result | null }>>>({})
  const currentIndex = useRef({ title: 0, keywords: 0, description: 0 })
  const { mode, platform } = opts
  const title = mode === 'title',
    keys = mode === 'keywords'
  const navHome = page === '工作台'
  const output = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (import.meta.env.MODE !== 'pages' && location.protocol.startsWith('http'))
      fetch('/api/config')
        .then((r) => (r.ok ? r.json() : null))
        .then((x) => {
          if (x?.enabled) {
            setHosted(true)
            setPrefs((s) => (s === fresh ? { ...s, engine: 'server' } : s))
          }
        })
        .catch(() => {})
  }, [])
  function persist(key: string, value: unknown) {
    try {
      localStorage.setItem(keyName(key), JSON.stringify(value))
    } catch {
      setUnstored(true)
    }
  }
  function notify(text: string) {
    clearTimeout(messageTimer.current)
    setToast(text)
    messageTimer.current = window.setTimeout(() => setToast(''), 2150)
  }
  function stop() {
    request.current?.abort()
    request.current = null
    setBusy(false)
  }
  function change(patch: Partial<Options>) {
    stop()
    setOptions({ ...opts, ...patch })
    setError('')
    setResult(null)
  }
  function go(p: Page) {
    stop()
    setQuery('')
    navigate(p)
    window.scrollTo(0, 0)
  }
  function switchMode(to: Mode) {
    if (to === mode) return
    stop()
    drafts.current[mode] = { options: opts, result }
    const draft = drafts.current[to]
    setOptions(draft?.options ?? { ...opts, mode: to, input: '' })
    setResult(draft?.result ?? null)
    setError('')
  }
  function sample() {
    const list = samples[mode]
    const current = list.indexOf(opts.input)
    const n = current === -1 ? currentIndex.current[mode] : (current + 1) % list.length
    currentIndex.current[mode] = n
    const options = { ...opts, input: list[n] }
    change(options)
    if (prefs.engine === 'local') setResult(translateLocal(options, terms))
    else notify('已填入示例，点击下方按钮后发送到模型')
  }
  function updateTerms(v: Term[]) {
    setTerms(v)
    persist('terms', v)
    change({})
    for (const draft of Object.values(drafts.current)) if (draft) draft.result = null
  }
  function updateHistory(records: Entry[]) {
    setHistory(records)
    persist('history', records)
  }
  function updateSaved(records: Entry[]) {
    setSaved(records)
    persist('saved', records)
  }
  function star(row: Row) {
    const found = saved.find((s) => s.result.rows[0].th === row.th)
    if (found) {
      updateSaved(saved.filter((s) => s !== found))
      notify('已取消收藏')
    } else if (result) {
      updateSaved([makeEntry(opts, { ...result, rows: [row] }), ...saved])
      notify('已添加到我的收藏')
    }
  }
  function showOutput() {
    if (innerWidth <= 880 && navHome)
      requestAnimationFrame(() => output.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  async function generate() {
    if (busy) return
    try {
      validate(opts)
    } catch (e) {
      notify((e as Error).message)
      input.current?.focus()
      return
    }
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(() => controller.abort(), 60000)
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const next =
        prefs.engine === 'local'
          ? translateLocal(opts, terms)
          : await remote(opts, terms, prefs, controller.signal)
      if (controller.signal.aborted) return
      setResult(next)
      const count = next.rows.filter((r) => r.th).length
      if (count) {
        updateHistory(
          [
            makeEntry(opts, next),
            ...history.filter(
              (s) =>
                JSON.stringify(s.options) !== JSON.stringify(opts) ||
                JSON.stringify(s.result) !== JSON.stringify(next),
            ),
          ].slice(0, 100),
        )
        notify(
          keys
            ? '已翻译 ' + count + ' 个关键词'
            : title
              ? '已生成 ' + count + ' 条泰语标题'
              : '已生成泰语描述',
        )
      }
    } catch (e) {
      if (request.current === controller)
        setError(controller.signal.aborted ? '请求超时，请稍后重试。' : (e as Error).message)
    } finally {
      clearTimeout(timer)
      if (request.current === controller) {
        setBusy(false)
        request.current = null
        showOutput()
      }
    }
  }
  function restore(e: Entry) {
    stop()
    if (e.options.mode !== mode) drafts.current[mode] = { options: opts, result }
    setOptions(e.options)
    setResult(e.result)
    setError('')
    go('工作台')
  }
  const list = page === '历史记录' ? history : saved
  const filtered = list.filter((e) =>
    [e.options.input, ...e.result.rows.flatMap((r) => [r.zh, r.th])]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const close = () => setModal(null)
  const sampleMode = samples[mode].includes(opts.input)
  return (
    <div className="app">
      <header className="topbar">
        <div className="wrap top">
          <button className="brand" aria-label="泰小译首页" onClick={() => go('工作台')}>
            <Brand />
          </button>
          <nav>
            {(Object.keys(pages) as Page[]).map((p) => {
              const Icon = pages[p]
              return (
                <button
                  key={p}
                  className={page === p ? 'active' : ''}
                  onClick={() => go(p)}
                  aria-current={page === p ? 'page' : undefined}
                >
                  <Icon size={18} />
                  {p}
                </button>
              )
            })}
          </nav>
          <div className="tools">
            <button onClick={() => setModal('glossary')}>
              <BookOpen size={18} />
              术语库
            </button>
            <i />
            <button onClick={() => setModal('settings')} aria-label="AI 设置">
              <Settings size={18} />
              <span>AI 设置</span>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {navHome ? (
          <>
            <Hero />
            <div className="workspace">
              <div className="toolbar">
                <div className="modes">
                  {(Object.keys(modes) as Mode[]).map((m) => {
                    const Icon = modes[m]
                    return (
                      <button key={m} aria-pressed={mode === m} onClick={() => switchMode(m)}>
                        <Icon size={19} />
                        {labels[m]}
                      </button>
                    )
                  })}
                </div>
                <div className="language">
                  <Flag cn />
                  简体中文
                  <ArrowRight size={18} />
                  <Flag />
                  泰语
                </div>
              </div>
              <div className="split">
                <section className="left" aria-label="商品信息">
                  <div className="section-head">
                    <h2>{keys ? '中文关键词' : '商品信息'}</h2>
                    <button className="text-action" onClick={sample}>
                      <RefreshCw size={15} />
                      {sampleMode ? '换个示例' : '填入示例'}
                    </button>
                  </div>
                  <div className="input-wrap">
                    <textarea
                      ref={input}
                      value={opts.input}
                      spellCheck="false"
                      maxLength={500}
                      aria-label={keys ? '中文关键词' : '商品信息'}
                      onFocus={(e) => {
                        if (sampleMode) e.target.select()
                      }}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault()
                          generate()
                        }
                      }}
                      onChange={(e) => change({ input: e.target.value })}
                      placeholder={
                        keys
                          ? '输入中文关键词，用逗号、顿号或换行分隔，每次最多 50 个词'
                          : '输入中文商品名、材质、规格或卖点，例如：便携保温杯，316不锈钢，500ml，防漏'
                      }
                    />
                    <div className="input-info">
                      {opts.input ? (
                        <button
                          onClick={() => {
                            change({ input: '' })
                            input.current?.focus()
                          }}
                        >
                          <Eraser size={16} />
                          清空
                        </button>
                      ) : (
                        <button
                          onClick={async () => {
                            try {
                              const v = await navigator.clipboard.readText()
                              if (v.length > 500) return notify('剪贴板内容超过 500 字')
                              change({ input: v })
                            } catch {
                              notify('请在输入框中使用系统粘贴功能')
                              input.current?.focus()
                            }
                          }}
                        >
                          <ClipboardPaste size={15} />
                          粘贴
                        </button>
                      )}
                      <span>{opts.input.length} / 500</span>
                    </div>
                  </div>
                  {keys && <div className="hint">支持逗号、顿号或换行分隔，最多 50 个关键词。</div>}
                  <div className="inputs platforms">
                    <h3>目标平台</h3>
                    <div>
                      {platforms.map((name) => (
                        <button
                          key={name}
                          aria-pressed={name === platform}
                          onClick={() => name !== platform && change({ platform: name })}
                        >
                          <PlatformIcon name={name} />
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="inputs options">
                    <Select
                      icon={<Grid2X2 size={17} />}
                      label="商品类目"
                      value={opts.category}
                      onChange={(category) => change({ category: category as Options['category'] })}
                    >
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </Select>
                    {title && (
                      <Select
                        icon={<Ruler size={17} />}
                        label="标题长度"
                        value={opts.limit}
                        onChange={(n) => change({ limit: Number(n) })}
                      >
                        {[40, 60, 80, 100, 120, 150].map((n) => (
                          <option key={n} value={n}>
                            {n} 字符以内
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>
                  <div className="submit-wrap">
                    <button className="primary generate" onClick={generate} disabled={busy}>
                      {busy ? <Loader2 size={20} className="spin" /> : <Sparkles size={20} />}
                      {busy ? '生成中…' : actions[mode]}
                      {!busy && <kbd aria-hidden="true">{isMac ? '⌘' : 'Ctrl'} + Enter</kbd>}
                    </button>
                  </div>
                </section>
                <div ref={output} className="output">
                  <Output
                    opts={opts}
                    result={result}
                    error={error}
                    compare={compare}
                    setCompare={(v) => {
                      setCompare(v)
                      persist('compare', v)
                    }}
                    saved={saved}
                    toggleStar={star}
                    notify={notify}
                    busy={busy}
                    cancel={stop}
                    onGlossary={() => setModal('glossary')}
                  />
                </div>
              </div>
            </div>
            <div className="foot">
              <button onClick={() => setModal('settings')}>
                {prefs.engine === 'local' ? <ShieldCheck size={16} /> : <Cloud size={16} />}
                {engines[prefs.engine]}
                <ChevronDown size={14} />
              </button>
              <span>
                {result && result.engine !== prefs.engine
                  ? '当前结果来自' + engines[result.engine]
                  : prefs.engine === 'local'
                    ? '商品信息仅在本机处理'
                    : '点击生成后发送至模型服务'}
              </span>
              {!!result?.terms.length && (
                <button onClick={() => setModal('breakdown')}>
                  <Languages size={16} />
                  用词对照
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
          </>
        ) : (
          <section className="library">
            <div className="library-title">
              <h1>{page}</h1>
              {!!list.length && (
                <button className="secondary" onClick={() => setModal('confirm')}>
                  <Trash2 size={15} />
                  清空{page === '历史记录' ? '历史' : '收藏'}
                </button>
              )}
            </div>
            <div className="filters">
              <label>
                <Search size={17} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索中文或泰语内容"
                />
              </label>
              <button
                className="secondary"
                disabled={!filtered.length}
                onClick={() =>
                  saveCSV(
                    filtered.flatMap((e) => e.result.rows),
                    '泰小译-' + page,
                  )
                }
              >
                <Download size={15} />
                导出 CSV
              </button>
            </div>
            {filtered.length === 0 && (
              <div className="empty">
                {page === '历史记录' ? <History size={40} /> : <Star size={40} />}
                <strong>{query ? '没有找到相关内容' : '暂无' + (page === '历史记录' ? page : '收藏')}</strong>
                <button className="text-action" onClick={() => go('工作台')}>
                  返回工作台
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
            {filtered.map((e) => (
              <article className="entry" key={e.id}>
                <div className="entry-top">
                  <span className="badge">{labels[e.options.mode]}</span>
                  {e.options.platform} · {engines[e.result.engine]}
                  <time>{new Date(e.time).toLocaleString('zh-CN', { hour12: false })}</time>
                </div>
                <div className="source">{page === '历史记录' ? e.options.input : e.result.rows[0].zh}</div>
                <div lang="th">
                  {e.result.rows
                    .filter((r) => r.th)
                    .map((r) => r.th)
                    .join(e.options.mode === 'keywords' ? ' · ' : '\n')}
                </div>
                <div className="entry-actions">
                  <button className="text-action" onClick={() => restore(e)}>
                    <SquarePen size={16} />
                    回到工作台
                  </button>
                  <Copy
                    value={e.result.rows
                      .filter((r) => r.th)
                      .map((r) => r.th)
                      .join('\n')}
                    notify={notify}
                    withText
                  />
                  <button
                    className="icon"
                    aria-label="移除"
                    title="移除"
                    onClick={() => {
                      ;(page === '历史记录' ? updateHistory : updateSaved)(list.filter((x) => e.id !== x.id))
                      notify('已移除')
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
        {unstored && <p className="error">浏览器限制了本地存储，本次更改可能无法保留，请及时导出。</p>}
      </main>
      {modal === 'settings' && (
        <SettingsDialog
          prefs={prefs}
          hosted={hosted}
          close={close}
          save={(p) => {
            setPrefs(p)
            close()
            notify('翻译设置已更新')
          }}
        />
      )}
      {modal === 'glossary' && <Glossary terms={terms} update={updateTerms} close={close} />}
      {modal === 'breakdown' && result && <Breakdown result={result} close={close} />}
      {modal === 'confirm' && (
        <Dialog title={'清空' + page} icon={<Trash2 />} close={close}>
          <p>
            确定删除全部 {list.length} 条{page === '历史记录' ? '历史记录' : '收藏'}吗？此操作无法撤销。
          </p>
          <footer>
            <button className="secondary" onClick={close}>
              取消
            </button>
            <button
              className="primary danger"
              onClick={() => {
                ;(page === '历史记录' ? updateHistory : updateSaved)([])
                close()
              }}
            >
              确认清空
            </button>
          </footer>
        </Dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
