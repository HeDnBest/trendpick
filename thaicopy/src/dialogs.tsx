import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  Plus,
  Settings2,
  Trash2,
  X,
  Pencil,
  Languages,
  ShieldCheck,
} from 'lucide-react'
import { defaultModels } from './ai'
import { engines } from './types'
import { size } from './translate'
import type { Term, Preferences, Engine, Result } from './types'

export function Dialog({
  children,
  title,
  icon,
  close,
}: {
  children: ReactNode
  title: string
  icon: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dlg = ref.current!
    dlg.showModal()
    return () => dlg.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <header>
          <h2>
            {icon}
            {title}
          </h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Settings({
  prefs,
  hosted,
  save,
  close,
}: {
  prefs: Preferences
  hosted: boolean
  save: (p: Preferences) => void
  close: () => void
}) {
  const [draft, change] = useState(prefs)
  const needsKey = ['openai', 'deepseek'].includes(draft.engine)
  return (
    <Dialog title="翻译设置" icon={<Settings2 />} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save({ ...draft, key: draft.key.trim(), model: draft.model.trim() })
        }}
      >
        <label className="field">
          翻译引擎
          <select
            value={draft.engine}
            onChange={(e) => {
              const engine = e.target.value as Engine
              change({ engine, key: engine === prefs.engine ? prefs.key : '', model: defaultModels[engine] })
            }}
          >
            {(Object.keys(engines) as Engine[])
              .filter((k) => hosted || k !== 'server')
              .map((k) => (
                <option key={k} value={k}>
                  {engines[k]}
                  {k === 'local' ? '（离线）' : ''}
                </option>
              ))}
          </select>
        </label>
        {needsKey && (
          <>
            <label className="field">
              模型名称
              <input
                required
                pattern=".*\S.*"
                maxLength={100}
                value={draft.model}
                onChange={(e) => change({ ...draft, model: e.target.value })}
              />
            </label>
            <label className="field">
              API Key
              <input
                autoComplete="off"
                type="password"
                pattern=".*\S.*"
                required
                value={draft.key}
                placeholder={'填写你自己的 ' + engines[draft.engine] + ' API Key'}
                onChange={(e) => change({ ...draft, key: e.target.value })}
              />
            </label>
          </>
        )}
        <div className="info">
          <ShieldCheck size={19} />
          <div>
            {draft.engine === 'local' ? (
              <>
                内置 {size}{' '}
                个中文词条，使用短语匹配和泰语语序模型，适合品名与简短卖点。无需联网。长句、生僻词和复杂描述建议选择大模型。
              </>
            ) : needsKey ? (
              <>
                生成时，浏览器会将商品信息及匹配的术语直接发送至 {engines[draft.engine]}，可能产生 API
                费用。密钥仅留在当前页面内存，刷新后清除。请勿在共享设备上输入密钥。
              </>
            ) : (
              <>
                生成时，商品信息及术语将发送到当前服务和它配置的 AI
                提供商。请确认该服务可信，调用可能产生费用。
              </>
            )}
          </div>
        </div>
        <p className="hint">历史记录、收藏和自定义术语只保存在当前浏览器。设置在下次生成时生效。</p>
        <footer>
          <button type="button" className="secondary" onClick={close}>
            取消
          </button>
          <button className="primary">保存设置</button>
        </footer>
      </form>
    </Dialog>
  )
}

export function Glossary({
  terms,
  update,
  close,
}: {
  terms: Term[]
  update: (v: Term[]) => void
  close: () => void
}) {
  const [zh, setZh] = useState(''),
    [th, setTh] = useState('')
  const [edit, setEdit] = useState('')
  const [error, setError] = useState('')
  const form = useRef<HTMLInputElement>(null)
  function reset() {
    setZh('')
    setTh('')
    setEdit('')
    setError('')
  }
  return (
    <Dialog title="我的术语库" icon={<BookOpen />} close={close}>
      <p className="hint">给品牌名或行业词指定固定译法，生成时优先使用。最多保存 200 条。</p>
      <form
        className="term-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!zh.trim() || !th.trim() || /[\u3400-\u9FFF]/.test(th))
            return setError('请填写原词，译法请使用泰语或品牌原文。')
          if (terms.length >= 200 && !edit) return setError('已达 200 条上限。')
          if (terms.some((t) => t.zh.toLowerCase() === zh.trim().toLowerCase() && t.zh !== edit))
            return setError('该原词已存在，请在列表中修改。')
          update([{ zh: zh.trim(), th: th.trim() }, ...terms.filter((t) => t.zh !== edit)])
          reset()
          form.current?.focus()
        }}
      >
        <input
          ref={form}
          required
          value={zh}
          onChange={(e) => setZh(e.target.value)}
          placeholder="中文原词"
          aria-label="中文原词"
          maxLength={40}
        />
        <ArrowRight size={17} />
        <input
          required
          value={th}
          onChange={(e) => setTh(e.target.value)}
          placeholder="指定译法"
          aria-label="指定译法"
          maxLength={80}
        />
        <button className="primary">
          {edit ? <Check size={16} /> : <Plus size={16} />}
          {edit ? '保存' : '添加'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {edit && (
        <button className="text-action" onClick={reset}>
          取消编辑
        </button>
      )}
      <div className="wordlist">
        {terms.length === 0 && <div className="placeholder">暂无自定义术语</div>}
        {terms.map((t) => (
          <div key={t.zh}>
            <span>{t.zh}</span>
            <span lang="th">{t.th}</span>
            <button
              aria-label={'编辑 ' + t.zh}
              className="icon"
              onClick={() => {
                setEdit(t.zh)
                setZh(t.zh)
                setTh(t.th)
                form.current?.focus()
              }}
            >
              <Pencil size={15} />
            </button>
            <button
              aria-label={'删除 ' + t.zh}
              className="icon"
              onClick={() => {
                update(terms.filter((s) => s !== t))
                if (edit === t.zh) reset()
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </Dialog>
  )
}

export function Breakdown({ result, close }: { result: Result; close: () => void }) {
  return (
    <Dialog title="用词对照" icon={<Languages />} close={close}>
      <p className="hint">以下为本次识别的商品词和常用译法，不同标题可能使用近义表达。</p>
      <div className="wordlist">
        {result.terms.map(({ zh, th }, i) => (
          <div key={i}>
            <span>{zh}</span>
            <span lang="th">{th}</span>
          </div>
        ))}
      </div>
    </Dialog>
  )
}
