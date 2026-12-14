import { useRef, useState } from 'react'
import type { ResearchFigure } from './researchFolio'

type Props = { name: string; figures: ResearchFigure[] }

export function PaperFigures({ name, figures }: Props) {
  const [current, setCurrent] = useState(0)
  const [zoom, setZoom] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const figure = figures[current]
  const change = (step: number) => {
    setCurrent(index => (index + step + figures.length) % figures.length)
    setZoom(false)
  }
  const controls = figures.length > 1 && <div className="research-figure-nav" role="group" aria-label="论文配图">
    <button aria-label="上一张配图" onClick={() => change(-1)}>←</button>
    <span>{current + 1} / {figures.length}</span>
    <button aria-label="下一张配图" onClick={() => change(1)}>→</button>
  </div>

  return <figure className="research-hero has-original">
    <button className="research-view" onClick={() => { dialog.current?.showModal(); dialog.current?.focus() }} aria-label={`放大查看 ${name} 论文配图`}>
      <img key={figure.src} src={figure.src} alt={figure.caption} decoding="async" />
      <span className="research-enlarge">放大查看 ⤢</span>
    </button>
    <figcaption>
      <div aria-live="polite">
        <span>{figure.caption}</span>
        <a href={figure.source} target="_blank" rel="noreferrer">© {figure.credit} · 原文 ↗</a>
      </div>
      {controls}
    </figcaption>
    <dialog className="research-lightbox" ref={dialog} tabIndex={-1} aria-label={name + ' 论文配图'} onClose={() => setZoom(false)}
      onKeyDown={e => {
        e.stopPropagation()
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          change(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
      <div className="research-lightbox-content">
        <header>
          <strong>{name}</strong>
          <button className="research-zoom" onClick={() => setZoom(value => !value)}>{zoom ? '适应屏幕' : '放大'}</button>
          <a href={figure.original ?? figure.source} target="_blank" rel="noreferrer">原图 ↗</a>
          <button className="research-lightbox-close" aria-label="关闭大图" onClick={() => dialog.current?.close()}>×</button>
        </header>
        <div key={current} className={'research-lightbox-scroll' + (zoom ? ' zoomed' : '')}>
          <button onClick={() => setZoom(value => !value)} aria-label={zoom ? '适应屏幕' : '查看细节'} aria-pressed={zoom}>
            <img src={figure.src} alt={figure.caption} />
          </button>
        </div>
        <footer>
          <span aria-live="polite">{figure.caption}</span>
          {controls}
        </footer>
      </div>
    </dialog>
  </figure>
}
