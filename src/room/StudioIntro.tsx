/// <reference types="vite/client" />
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { collectionItems } from './collectionItems'
import { researchPapers } from './researchFolio'
import type { StudioProps } from './Studio'
import type { SceneItem } from './hotspots'
import './StudioIntro.css'

const covers = import.meta.glob<string>('./preview/*.webp', { query: '?url', import: 'default', eager: true })
function cover(slug: string, fallback?: string) {
  return covers['./preview/' + slug + '.webp'] ?? fallback
}

const sections = [
  {
    page: 'works', en: 'Works', zh: '作品集',
    items: collectionItems.slice(0, 7).map(({ slug, title, project }) => ({
      slug, title, image: cover(slug, project.images && '/images/collection/' + project.images[0]),
      note: project.tags.split(' · ')[0],
    })),
  },
  {
    page: 'papers', en: 'Research', zh: '研究论文',
    // Same newest-first order and venue data as the research index, including new imports.
    items: researchPapers.slice(0, 7).map(p => ({
      slug: p.slug, title: p.name, image: cover(p.slug, p.thumbnail), note: p.stamp ?? p.year,
    })),
  },
] as const

type Section = typeof sections[number]['page']
type Props = StudioProps & { hover: SceneItem | '' }

export function StudioIntro({ active, onOpen, hover }: Props) {
  const [preview, setPreview] = useState<Section | null>(null)
  // Keep the same position while the last set of prints fades out.
  const [fromDesk, setFromDesk] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const cancelPending = useCallback(() => window.clearTimeout(timer.current), [])
  const closeSoon = useCallback(() => {
    cancelPending()
    timer.current = window.setTimeout(() => {
      if (!nav.current?.querySelector('.is-open :is(.studio-cloud:hover, .studio-entry-row:hover, :focus-visible)')) {
        setPreview(null)
      }
    }, 430)
  }, [cancelPending])
  const show = useCallback((page: Section, fromDesk = false) => {
    cancelPending()
    setFromDesk(fromDesk)
    setPreview(page)
  }, [cancelPending])

  function enterRow(page: Section, e: PointerEvent) {
    if (e.pointerType === 'touch' || e.buttons) return
    cancelPending()
    // The diagonal path from Research to a print often crosses Works.
    if (preview && preview !== page && !fromDesk) {
      timer.current = window.setTimeout(() => show(page), 170)
    } else show(page)
  }

  useEffect(() => cancelPending, [cancelPending])
  useEffect(() => {
    if (!active || hover === 'music') {
      cancelPending()
      setPreview(null)
    }
    else if (hover) show(hover === 'projects' ? 'works' : 'papers', true)
    // Give the pointer time to cross from the physical object to a print.
    else if (fromDesk) closeSoon()
  }, [active, hover, fromDesk, show, closeSoon, cancelPending])

  useEffect(() => {
    if (!active || !preview) return
    function outside(e: Event) {
      if (!nav.current?.contains(e.target as Node) || !(e.target as Element).closest('a, button')) {
        cancelPending()
        setPreview(null)
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      cancelPending()
      if (document.activeElement?.closest('.studio-cloud')) {
        nav.current?.querySelector<HTMLAnchorElement>('.is-open .studio-entry')?.focus()
      }
      setPreview(null)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [active, preview, cancelPending])

  // Move the cloud layers at different depths, without rerendering the studio.
  function follow(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === 'touch') return
    const style = e.currentTarget.style
    style.setProperty('--wind-x', (e.clientX / window.innerWidth - .5) * 30 + 'px')
    style.setProperty('--wind-y', (e.clientY / window.innerHeight - .5) * 24 + 'px')
  }

  return <section className="studio-intro">
    <h1 lang="en">Shengqi <em>Dang</em></h1>
    <p lang="en">PhD researcher <span>✦</span> Amateur artist</p>
    <nav aria-label="作品与研究" ref={nav} onPointerMove={follow}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPreview(null) }}>
      {sections.map(({ page, en, zh, items }) => {
        const open = active && preview === page
        return <div key={page} className={'studio-choice' + (open ? ' is-open' : '')}
          onPointerLeave={e => { if (e.pointerType !== 'touch') closeSoon() }}
          onFocus={e => { if (e.target.matches(':focus-visible')) show(page) }}>
          <div className="studio-entry-row" onPointerEnter={e => enterRow(page, e)}>
            <a className="studio-entry" href={'#' + page} onClick={e => onOpen(page, e)}>
              <i>{en}</i> {zh}
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15" /></svg>
            </a>
            <button className="studio-samples" aria-label={'预览' + zh} aria-expanded={open} aria-controls={'cloud-' + page}
              onClick={e => {
                if (e.detail && window.matchMedia('(hover: hover)').matches) onOpen(page, e)
                else if (open) setPreview(null)
                else show(page)
              }}>
              {items.slice(0, 3).map(item => item.image && <img key={item.slug} src={item.image} alt="" draggable="false" />)}
            </button>
          </div>
          <div className="studio-cloud" data-desk={fromDesk} id={'cloud-' + page}
            role="group" aria-label={zh + '预览'} aria-hidden={!open}
            onPointerEnter={cancelPending}>
            <div className="cloud-sky" aria-hidden="true">
              <span className="cloud-far" /><span className="cloud-near" />
              <svg viewBox="0 0 900 580" preserveAspectRatio="none">
                <path d="M-30 485C125 487 328 141 661 116S891 428 432 483C171 514 317 360 599 359S952 202 977 70" />
              </svg>
              <b>✦</b><b>✦</b><b>✦</b>
            </div>
            <div className="cloud-grid">
              {items.map(({ slug, title, note, image }) =>
                <a key={slug} className="cloud-item" href={'#' + page + '/' + slug} tabIndex={open ? 0 : -1}
                  onClick={e => onOpen(page, e, slug)}>
                  <span className="cloud-print">
                    {image ? <img src={image} alt="" draggable="false" /> : <span className="cloud-initial">{title.slice(0, 1)}</span>}
                    <span className="cloud-caption"><strong>{title}</strong><small>{note}</small></span>
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      })}
    </nav>
  </section>
}
