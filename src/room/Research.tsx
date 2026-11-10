import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { publications, papersMeta } from '../data/content'
import './Research.css'

const years = [...new Set(publications.map(p => p.year))].sort((a, b) => Number(b) - Number(a))
const number = (n: number) => String(n).padStart(2, '0')

export function Research({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('all')
  const [selected, setSelected] = useState(publications[0]?.title ?? '')
  const [language, setLanguage] = useState<'zh' | 'en'>('zh')
  const [reading, setReading] = useState(false)
  const shellRef = useRef<HTMLElement>(null)
  const detailRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const rowRefs = useRef(new Map<string, HTMLButtonElement>())
  const filtered = publications.filter(p => (year === 'all' || p.year === year) &&
    `${p.title} ${p.authors} ${p.venue} ${p.abstractZh ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  const paper = filtered.find(p => p.title === selected) ?? filtered[0]
  const index = paper ? filtered.indexOf(paper) : -1
  const updateDate = new Date(papersMeta.fetchedAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    if (root) root.inert = true
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      if (root) root.inert = wasInert
      opener?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (detailRef.current) detailRef.current.scrollTop = 0
    if (reading && window.matchMedia('(max-width: 760px)').matches) backRef.current?.focus({ preventScroll: true })
  }, [paper?.title, reading])

  const returnToIndex = () => {
    setReading(false)
    requestAnimationFrame(() => paper && rowRefs.current.get(paper.title)?.focus({ preventScroll: true }))
  }

  return createPortal(<section className={`research-shell ${reading ? 'is-reading' : ''}`} ref={shellRef}
    role="dialog" aria-modal="true" aria-labelledby="research-title"
    onKeyDown={e => {
      e.stopPropagation()
      if (e.key === 'Escape') {
        e.preventDefault()
        if (reading && window.matchMedia('(max-width: 760px)').matches) returnToIndex()
        else onClose()
      }
      if (e.key === 'Tab') {
        const controls = Array.from(shellRef.current?.querySelectorAll<HTMLElement>('button, a[href], input, summary') ?? []).filter(el => el.getClientRects().length > 0 && !el.hasAttribute('disabled'))
        const first = controls[0], last = controls[controls.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }}>
    <header className="research-masthead">
      <div className="research-heading">
        <span className="research-eyebrow">SHENGQI DANG / PUBLICATIONS</span>
        <h1 id="research-title">Research<span>研究论文</span><sup>{number(publications.length)}</sup></h1>
      </div>
      <button className="research-close" ref={closeRef} onClick={onClose} aria-label="关闭论文目录，返回房间"><span>返回房间</span> <b aria-hidden="true">×</b></button>
    </header>

    <div className="research-body">
      <aside className="research-index" aria-label="论文目录">
        <div className="research-index-tools">
          <label className="research-search">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>
            <input type="search" value={query} onChange={e => { setQuery(e.target.value); setReading(false) }} placeholder="搜索标题、作者、关键词" aria-label="搜索论文" />
          </label>
          <nav className="research-years" aria-label="按年份筛选">
            {['all', ...years].map(y => <button type="button" key={y} aria-pressed={year === y} onClick={() => { setYear(y); setReading(false) }}>{y === 'all' ? '全部' : y}</button>)}
            <span aria-live="polite">{filtered.length} 篇</span>
          </nav>
        </div>
        <div className="research-catalogue">
          {years.map(y => {
            const group = filtered.filter(p => p.year === y)
            return group.length > 0 && <section key={y} className="research-year-group" aria-label={`${y} 年论文`}>
              <h2>{y}<span>{number(group.length)}</span></h2>
              {group.map(p => <button key={p.title} ref={el => { if (el) rowRefs.current.set(p.title, el); else rowRefs.current.delete(p.title) }}
                className={`research-row ${paper?.title === p.title ? 'is-selected' : ''}`} aria-current={paper?.title === p.title ? 'true' : undefined} aria-controls="research-paper-detail"
                onClick={() => { setSelected(p.title); setReading(true) }}>
                <span className="research-row-title">{p.title}</span>
                <span className="research-row-venue">{p.stamp ?? p.venue}<span aria-hidden="true">↗</span></span>
              </button>)}
            </section>
          })}
          {filtered.length === 0 && <div className="research-empty"><p>没有找到相关论文</p><button onClick={() => { setQuery(''); setYear('all') }}>清除筛选 ↗</button></div>}
        </div>
        <footer className="research-index-footer">
          <details className="research-sync">
            <summary><i className={papersMeta.syncStatus} />更新于 {updateDate}<span>同步详情 +</span></summary>
            <p>{Object.entries(papersMeta.sourceStatus).map(([name, status]) => `${name}：${status.status === 'ok' ? '已更新' : '暂不可用，保留缓存'}`).join('；')}。</p>
            <p>人工核对 {papersMeta.reviewedAt}</p>
          </details>
        </footer>
      </aside>

      <article className="research-reading" id="research-paper-detail" ref={detailRef} aria-label="论文详情">
        {paper ? <div className="research-reading-inner" key={paper.title}>
          <div className="research-reading-topline">
            <button className="research-back" ref={backRef} onClick={returnToIndex}>← 论文目录</button>
            <span className="research-reading-label">SELECTED PAPER / {number(index + 1)}</span>
            <span className="research-paper-year">{paper.year}</span>
          </div>
          <div className="research-paper-meta"><span>{paper.stamp ?? paper.venue}</span>{!!paper.citationCount && <span>{paper.citationCount} 次引用</span>}</div>
          <h2 className="research-paper-title" aria-live="polite" aria-atomic="true">{paper.title}</h2>
          <p className="research-authors">{paper.authors.split(', ').map((name, i) => <span key={`${name}-${i}`}>{i > 0 && ', '}{name === 'Shengqi Dang' ? <strong>{name}</strong> : name}</span>)}</p>
          <div className="research-abstract-head">
            <h3>{paper.summarySource ? '概要 / In brief' : '摘要 / Abstract'}</h3>
            <div className="research-language" role="group" aria-label="简介语言">
              <button aria-pressed={language === 'zh'} onClick={() => setLanguage('zh')}>中</button><button aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
            </div>
          </div>
          <p className="research-abstract" lang={language === 'zh' && paper.abstractZh ? 'zh-CN' : 'en'}>{(language === 'zh' && paper.abstractZh ? paper.abstractZh : paper.abstract) || '暂无摘要，可查看论文原文。'}</p>
          <div className="research-paper-links">
            {paper.url && <a className="research-read-link" href={paper.url} target="_blank" rel="noreferrer">阅读论文<span>↗</span></a>}
            {paper.summarySource && <a className="research-source-link" href={paper.summarySource} target="_blank" rel="noreferrer">摘要来源 ↗</a>}
          </div>
          <nav className="research-pagination" aria-label="切换论文">
            <button disabled={index === 0} onClick={() => setSelected(filtered[index - 1].title)}>← 上一篇</button>
            <span>{number(index + 1)} / {number(filtered.length)}</span>
            <button disabled={index === filtered.length - 1} onClick={() => setSelected(filtered[index + 1].title)}>下一篇 →</button>
          </nav>
        </div> : <div className="research-reading-empty">试试其他关键词，<br />发现更多研究。</div>}
      </article>
    </div>
  </section>, document.body)
}
