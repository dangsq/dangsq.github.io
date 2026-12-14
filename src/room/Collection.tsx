import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { projects } from '../data/content'
import { ProjectArtwork } from './ProjectArtwork'
import './Collection.css'

const editions = [
  { slug: 'n-plus-one', title: 'N+1 位艺术家' },
  { slug: 'fantastical-garden', title: '怪诞花园' },
  { slug: 'llm-memory', title: 'LLM 记忆与任务规划' },
  { slug: 'torrent-of-words', title: '文字洪流' },
  { slug: 'radical-run', title: 'radical run run run' },
  { slug: 'diffusion-imagines', title: 'Stable Diffusion 的想象' },
  { slug: 'picme', title: 'Picme' },
]
export const collectionItems = projects.map((project, index) => ({
  project, index, slug: editions[index]?.slug ?? `work-${index + 1}`, title: editions[index]?.title ?? project.title,
}))

function ProjectImages({ images, title }: { images: string[]; title: string }) {
  const [current, setCurrent] = useState(0)
  const src = `./images/collection/${images[current]}`
  return <div className="collection-gallery">
    <a className="collection-image-link" href={src} target="_blank" rel="noreferrer" aria-label={`查看原图：${title}，第 ${current + 1} 张`}>
      <img src={src} alt={`${title} · 原始作品图像 ${current + 1}`} decoding="async" />
      <span>查看原图 ↗</span>
    </a>
    <div className="collection-media-caption"><span>PROJECT DOCUMENTATION / 原始项目图像</span><span>{String(current + 1).padStart(2, '0')} — {String(images.length).padStart(2, '0')}</span></div>
    {images.length > 1 && <>
      <div className="collection-gallery-nav" role="group" aria-label="项目图片切换">
        <button type="button" onClick={() => setCurrent((current + images.length - 1) % images.length)} aria-label="上一张图片">←</button>
        <span aria-live="polite">{current + 1} / {images.length}</span>
        <button type="button" onClick={() => setCurrent((current + 1) % images.length)} aria-label="下一张图片">→</button>
      </div>
      <div className="collection-thumbnails">
        {images.map((file, i) => <button key={file} type="button" aria-label={`查看第 ${i + 1} 张图片`} aria-pressed={i === current} onClick={() => setCurrent(i)}>
          <img src={`./images/collection/${file}`} alt="" loading="lazy" />
        </button>)}
      </div>
    </>}
  </div>
}

type CollectionProps = { onClose: () => void; slug: string; onSelect: (slug: string) => void }

export function Collection({ onClose, slug, onSelect }: CollectionProps) {
  const selected = collectionItems.find(item => item.slug === slug)
  const project = selected?.project
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const detailRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([])
  const lastSelected = useRef<number | null>(null)
  const frameRef = useRef<number | null>(null)
  const reducedMotion = useRef(false)
  const copyInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    if (root) root.inert = true
    dialogRef.current?.focus({ preventScroll: true })
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => { reducedMotion.current = motion.matches }
    updateMotion()
    motion.addEventListener('change', updateMotion)
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      motion.removeEventListener('change', updateMotion)
      if (root) root.inert = wasInert
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    setCopyState('idle')
    if (selected) {
      lastSelected.current = selected.index
      if (detailRef.current) detailRef.current.scrollTop = 0
      backRef.current?.focus({ preventScroll: true })
    } else if (lastSelected.current !== null) {
      cardsRef.current[lastSelected.current]?.focus({ preventScroll: true })
    }
  }, [selected])

  const copyLink = async () => {
    const url = new URL(window.location.href)
    url.hash = `works/${selected?.slug ?? ''}`
    try {
      await navigator.clipboard.writeText(url.href)
      setCopyState('copied')
    } catch {
      setCopyState('manual')
      requestAnimationFrame(() => { copyInput.current?.focus(); copyInput.current?.select() })
    }
  }
  const next = selected ? collectionItems[(selected.index + 1) % collectionItems.length] : null

  return createPortal(<section className={`collection-shell${selected ? ' is-detail' : ''}`} ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={project ? `${project.title} · 项目详情` : '作品集 / Selected works'}
    onKeyDown={e => {
      e.stopPropagation()
      if (e.key === 'Escape') { e.preventDefault(); selected ? onSelect('') : onClose() }
      if (e.key === 'Tab') {
        const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href], input') ?? []).filter(el => el.getClientRects().length > 0 && !el.hasAttribute('disabled'))
        const first = controls[0], last = controls[controls.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }}>
    <button className="collection-close" ref={closeRef} onClick={onClose} aria-label="关闭作品集，返回房间"><span>返回房间</span><span aria-hidden="true">×</span></button>
    <div className="collection-wall" hidden={!!selected}>
      <div className={`collection-grid${collectionItems.length === 7 ? '' : ' collection-grid-adaptive'}`}>
        {collectionItems.map(({ project: p, index: i, slug: itemSlug, title }) => <article className={`collection-work work-${i}`} key={itemSlug}
          onPointerMove={e => {
            if (e.pointerType !== 'mouse' || reducedMotion.current) return
            const element = e.currentTarget
            const rect = element.getBoundingClientRect()
            const x = (e.clientX - rect.left) / rect.width - .5
            const y = (e.clientY - rect.top) / rect.height - .5
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
            frameRef.current = requestAnimationFrame(() => {
              element.style.setProperty('--pointer-x', `${x * 20}px`)
              element.style.setProperty('--pointer-y', `${y * 20}px`)
              frameRef.current = null
            })
          }}
          onPointerLeave={e => {
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
            frameRef.current = null
            e.currentTarget.style.setProperty('--pointer-x', '0px')
            e.currentTarget.style.setProperty('--pointer-y', '0px')
          }}>
          <figure className="collection-figure"><ProjectArtwork index={i} /></figure>
          <span className="collection-tile-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
          <div className="collection-copy"><h3>{title}</h3></div>
          <span className="collection-tile-arrow" aria-hidden="true">↗</span>
          <button className="collection-open" ref={el => { cardsRef.current[i] = el }} onClick={() => onSelect(itemSlug)} aria-label={`查看 ${p.title} 详情`} />
        </article>)}
      </div>
    </div>
    {selected && project && <div className="collection-detail" ref={detailRef}>
      <header className="collection-detail-header">
        <button className="collection-back" ref={backRef} onClick={() => onSelect('')}>← <span>全部作品</span></button>
        <span className="collection-detail-position">SELECTED WORKS <i>{String(selected.index + 1).padStart(2, '0')} / {String(collectionItems.length).padStart(2, '0')}</i></span>
      </header>
      <div className="collection-detail-layout" key={selected.slug}>
        <div className="collection-detail-media">{project.images?.length ? <ProjectImages images={project.images} title={project.title} /> : <><ProjectArtwork index={selected.index} /><p className="collection-cover-note">EDITORIAL COVER / 为项目创作的概念视觉，并非作品截图</p></>}</div>
        <div className="collection-detail-copy">
          <span className="collection-detail-tags">{project.tags}</span>
          <h2>{project.title}</h2>
          {project.titleEn && <p className="collection-detail-en">{project.titleEn}</p>}
          <p className="collection-detail-desc">{project.desc}</p>
          <dl className="collection-facts">
            {project.award && <div><dt>RECOGNITION / 获奖</dt><dd>{project.award.name}<small>{project.award.event}</small></dd></div>}
            {project.team && <div><dt>COLLABORATORS / 团队</dt><dd>{project.team}</dd></div>}
          </dl>
          {project.link && <a className="collection-detail-link" href={project.link} target="_blank" rel="noreferrer">访问项目 <span>↗</span></a>}
          <button className="collection-copy-link" onClick={() => void copyLink()}><span aria-live="polite">{copyState === 'copied' ? '链接已复制 ✓' : '复制项目链接 ↗'}</span></button>
          {copyState === 'manual' && <label className="collection-manual-copy">复制此地址<input ref={copyInput} readOnly value={`${window.location.href.split('#')[0]}#works/${selected.slug}`} /></label>}
          {project.images?.length && <p className="collection-cover-note">作品墙使用为项目创作的概念视觉；此页展示原始项目图像。</p>}
        </div>
      </div>
      {next && <footer className="collection-detail-footer">
        <span>下一件作品 / Next work</span>
        <button onClick={() => onSelect(next.slug)}>{next.title} <span>→</span></button>
      </footer>}
    </div>}
  </section>, document.body)
}
