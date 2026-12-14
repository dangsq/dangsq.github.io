import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { papersMeta } from '../data/content'
import { matchesResearchQuery, researchBibtex, researchPapers, researchTopics, type ResearchTopic } from './researchFolio'
import { PaperFigures } from './PaperFigures'
import './Research.css'

const years = [...new Set(researchPapers.map(p => p.year))].sort((a, b) => Number(b) - Number(a))
const number = (n: number) => String(n).padStart(2, '0')
type ResearchProps = { onClose: () => void; slug: string; onSelect: (slug: string) => void }

export function Research({ onClose, slug, onSelect }: ResearchProps) {
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('all')
  const [topic, setTopic] = useState<ResearchTopic>('all')
  const [language, setLanguage] = useState<'zh' | 'en'>('zh')
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const shellRef = useRef<HTMLElement>(null)
  const detailRef = useRef<HTMLElement>(null)
  const catalogueRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const rowRefs = useRef(new Map<string, HTMLButtonElement>())
  const previousSlug = useRef(slug)
  const lastRead = useRef(slug)
  const focusAfterReturn = useRef<'row' | 'search' | null>('row')
  const filtered = researchPapers.filter(p => (year === 'all' || p.year === year) && (topic === 'all' || p.topic === topic) && matchesResearchQuery(p, query))
  const paper = slug ? researchPapers.find(p => p.slug === slug) : filtered[0]
  const sequence = paper && filtered.some(p => p.slug === paper.slug) ? filtered : researchPapers
  const index = paper ? sequence.findIndex(p => p.slug === paper.slug) : -1
  const reading = Boolean(slug)
  const updateDate = new Date(papersMeta.fetchedAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })
  const shareUrl = paper ? `${window.location.href.split('#')[0]}#papers/${encodeURIComponent(paper.slug)}` : ''

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    if (root) root.inert = true
    shellRef.current?.focus({ preventScroll: true })
    return () => {
      if (root) root.inert = wasInert
      opener?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (slug && previousSlug.current !== slug) {
      if (!filtered.some(p => p.slug === slug)) { setQuery(''); setYear('all'); setTopic('all') }
      lastRead.current = slug
      focusAfterReturn.current = 'row'
    }
    if (!slug && previousSlug.current && focusAfterReturn.current) {
      requestAnimationFrame(() => {
        if (focusAfterReturn.current === 'search') { searchRef.current?.focus(); return }
        const row = rowRefs.current.get(lastRead.current)
        row?.scrollIntoView({ block: 'nearest' })
        row?.focus({ preventScroll: true })
      })
    }
    previousSlug.current = slug
  }, [slug])

  useEffect(() => {
    setShareState('idle')
    if (detailRef.current) detailRef.current.scrollTop = 0
    if (!reading) return
    if (window.matchMedia('(max-width: 800px)').matches) backRef.current?.focus({ preventScroll: true })
    else rowRefs.current.get(slug)?.scrollIntoView({ block: 'nearest' })
  }, [paper?.slug, reading])

  const resetSelection = () => { focusAfterReturn.current = null; onSelect(''); if (catalogueRef.current) catalogueRef.current.scrollTop = 0 }
  const clearFilters = () => { setQuery(''); setYear('all'); setTopic('all'); resetSelection(); searchRef.current?.focus() }
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setShareState('copied') }
    catch { setShareState('manual') }
  }
  const downloadCitation = () => {
    if (!paper) return
    const url = URL.createObjectURL(new Blob([researchBibtex(paper)], { type: 'application/x-bibtex;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${paper.slug}.bib`; anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return createPortal(<section className={`research-shell ${reading ? 'is-reading' : ''}`} ref={shellRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="research-title"
    onKeyDown={e => {
      e.stopPropagation()
      if (e.key === 'Escape') { e.preventDefault(); focusAfterReturn.current = 'row'; reading ? onSelect('') : onClose() }
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); focusAfterReturn.current = 'search'; onSelect(''); requestAnimationFrame(() => searchRef.current?.focus()) }
      if (e.key === 'Tab') {
        const controls = Array.from(shellRef.current?.querySelectorAll<HTMLElement>('button, a[href], input, select, summary') ?? []).filter(el => el.getClientRects().length > 0 && !el.hasAttribute('disabled'))
        const first = controls[0], last = controls[controls.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === shellRef.current)) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }}>
    <header className="research-masthead">
      <div className="research-heading"><h1 id="research-title">Research<span>研究</span></h1><span className="research-byline">Shengqi Dang <i>/</i> {number(researchPapers.length)} papers</span></div>
      <button className="research-close" onClick={onClose} aria-label="关闭研究目录，返回房间"><span>返回房间</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
    </header>
    <div className="research-body">
      <aside className="research-index" aria-label="研究目录">
        <div className="research-index-tools">
          <label className="research-search"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg><input ref={searchRef} type="search" value={query} onChange={e => { setQuery(e.target.value); resetSelection() }} placeholder="搜索论文、作者或关键词" aria-label="搜索论文" /><kbd>/</kbd></label>
          <nav className="research-topics" aria-label="按研究方向筛选">{researchTopics.map(t => <button key={t.id} aria-pressed={topic === t.id} onClick={() => { setTopic(t.id); resetSelection() }}>{t.label}</button>)}</nav>
          <div className="research-index-order"><span aria-live="polite">{filtered.length} 项研究</span><label><span className="research-sr-only">按年份筛选</span><select aria-label="按年份筛选" value={year} onChange={e => { setYear(e.target.value); resetSelection() }}><option value="all">所有年份</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></label></div>
        </div>
        <div className="research-catalogue" ref={catalogueRef}>
          {years.map(y => {
            const group = filtered.filter(p => p.year === y)
            return group.length > 0 && <section key={y} className="research-year-group" aria-label={`${y} 年研究`}><h2>{y}<span>{number(group.length)}</span></h2>
              {group.map(p => <button key={p.slug} ref={el => { if (el) rowRefs.current.set(p.slug, el); else rowRefs.current.delete(p.slug) }} className={`research-row ${paper?.slug === p.slug ? 'is-selected' : ''}`} aria-current={paper?.slug === p.slug ? 'true' : undefined} aria-controls="research-paper-detail" aria-label={`${p.name}，${p.title}，${p.stamp ?? p.year}`}
                onClick={() => onSelect(p.slug)}
                onKeyDown={e => {
                  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
                  e.preventDefault()
                  const current = filtered.findIndex(x => x.slug === p.slug)
                  const next = e.key === 'Home' ? 0 : e.key === 'End' ? filtered.length - 1 : Math.max(0, Math.min(filtered.length - 1, current + (e.key === 'ArrowDown' ? 1 : -1)))
                  rowRefs.current.get(filtered[next].slug)?.focus()
                }}>
                <span className="research-row-thumbnail">{p.thumbnail ? <img src={p.thumbnail} alt="" loading="lazy" decoding="async" /> : <span className="research-initial">{p.name.slice(0, 1)}</span>}</span>
                <span className="research-row-copy"><span className="research-row-name">{p.name}</span><span className="research-row-venue">{p.stamp ?? p.venue ?? p.year}</span></span><span className="research-row-arrow" aria-hidden="true">↗</span>
              </button>)}
            </section>
          })}
          {!filtered.length && <div className="research-empty"><p>没有找到这项研究。</p><span>试试论文简称、方向或年份。</span><button onClick={clearFilters}>清除筛选 ↗</button></div>}
        </div>
        <footer className="research-index-footer"><details className="research-sync"><summary><i className={papersMeta.syncStatus} /><span>更新于 {updateDate}</span><span>数据来源 +</span></summary><p>{Object.entries(papersMeta.sourceStatus).map(([name, status]) => `${name}：${status.status === 'ok' ? '已更新' : '暂不可用，保留缓存'}`).join('；')}。</p><p>人工核对 {papersMeta.reviewedAt}</p></details></footer>
      </aside>
      <article className="research-reading" id="research-paper-detail" ref={detailRef} aria-label="研究详情">
        {paper ? <div className="research-reading-inner" key={paper.slug}>
          <div className="research-reading-topline"><button className="research-back" ref={backRef} onClick={() => onSelect('')}>← 研究目录</button><span className="research-reading-label">{researchTopics.find(t => t.id === paper.topic)?.en ?? 'Research'}</span><span>{paper.stamp ?? paper.year}</span></div>
          <header className="research-paper-header"><h2 aria-live="polite" aria-atomic="true">{paper.name}</h2><p className="research-paper-deck">{language === 'zh' ? paper.subtitleZh || paper.subtitle : paper.subtitle}</p></header>
          {!!paper.figures?.length && <PaperFigures name={paper.name} figures={paper.figures} />}
          <div className="research-paper-content">
            <section className="research-paper-overview"><span className="research-section-label">THE PAPER / 论文</span><h3 className="research-paper-title">{paper.title}</h3><p className="research-authors">{paper.authors.split(', ').map((name, i) => <span key={`${name}-${i}`}>{i > 0 && ', '}{name === 'Shengqi Dang' ? <strong>{name}</strong> : name}</span>)}</p>
              <div className="research-abstract-head"><h4>{paper.summarySource ? '研究概要' : '摘要'}</h4><div className="research-language" role="group" aria-label="简介语言"><button aria-pressed={language === 'zh'} onClick={() => setLanguage('zh')}>中</button><button aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button></div></div>
              <p className="research-abstract" lang={language === 'zh' && paper.abstractZh ? 'zh-CN' : 'en'}>{(language === 'zh' && paper.abstractZh ? paper.abstractZh : paper.abstract) || '暂无摘要，可查看论文原文。'}</p>
              {paper.summarySource && <a className="research-source-link" href={paper.summarySource} target="_blank" rel="noreferrer">据原始摘要整理 · 查看来源 ↗</a>}
            </section>
            <aside className="research-paper-resources" aria-label="论文资源"><span className="research-section-label">EXPLORE / 继续阅读</span>{paper.pdf ? <a className="research-read-link" href={paper.pdf} target="_blank" rel="noreferrer">阅读全文 <span>PDF ↗</span></a> : paper.url && <a className="research-read-link" href={paper.url} target="_blank" rel="noreferrer">论文原文 <span>↗</span></a>}{paper.code && <a className="research-resource-link" href={paper.code} target="_blank" rel="noreferrer">开源代码 <span>Code ↗</span></a>}<button className="research-resource-link" onClick={downloadCitation}>引用文献 <span>BibTeX ↓</span></button><button className="research-resource-link" onClick={copyLink}>{shareState === 'copied' ? '链接已复制' : '分享这项研究'}<span>↗</span></button><span className="research-sr-only" role="status">{shareState === 'copied' ? '研究链接已复制' : ''}</span>{shareState === 'manual' && <input className="research-share-url" aria-label="复制此研究链接" readOnly value={shareUrl} onFocus={e => e.currentTarget.select()} />}{typeof paper.citationCount === 'number' && paper.citationCount > 0 && <p className="research-citations">{paper.citationCount}<span>次引用 · Semantic Scholar</span></p>}</aside>
          </div>
          <nav className="research-pagination" aria-label="切换论文"><button disabled={index <= 0} onClick={() => onSelect(sequence[index - 1].slug)}>← 上一项研究</button><span>{number(index + 1)} / {number(sequence.length)}</span><button disabled={index === sequence.length - 1} onClick={() => onSelect(sequence[index + 1].slug)}>下一项研究 →</button></nav>
        </div> : <div className="research-reading-empty"><span>RESEARCH INDEX</span><h2>{slug ? '这项研究暂未收录。' : '换一个视角，\n发现更多研究。'}</h2><button onClick={clearFilters}>返回全部研究 ↗</button></div>}
      </article>
    </div>
  </section>, document.body)
}
