import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { projects } from '../data/content'
import './Collection.css'

/** Editorial illustrations, not screenshots of the projects. */
function Cover({ index }: { index: number }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" className={`collection-art art-${index}`}>
      <defs>
        <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="800" y2="500" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e6fff6" /><stop offset=".5" stopColor="#82e4ed" /><stop offset="1" stopColor="#2364e7" />
        </linearGradient>
        <radialGradient id={`${id}-pearl`}><stop stopColor="#fff" /><stop offset=".58" stopColor="#cdfff0" /><stop offset="1" stopColor="#3989e5" /></radialGradient>
      </defs>
      <rect width="800" height="500" fill={index === 3 ? '#073ae8' : index === 4 ? '#d9f873' : '#e9f4ef'} />
      {index === 0 && <>
        <rect width="800" height="500" fill={`url(#${id}-wash)`} />
        {Array.from({ length: 18 }, (_, i) => <ellipse key={i} cx="400" cy="250" rx={100 + i * 13} ry={185 - i * 5} transform={`rotate(${i * 7 - 55} 400 250)`} stroke="#f4fff4" strokeOpacity=".6" />)}
        <text x="56" y="344" fill="#073c68" fontFamily="Georgia, serif" fontSize="260" letterSpacing="-24">N+1</text>
        <path d="M660 60v80m-40-40h80" stroke="#d9ff65" strokeWidth="18" />
        <text x="58" y="438" fill="#073c68" fontSize="15" letterSpacing="6">ARTISTS / HUMAN + MACHINE</text>
      </>}
      {index === 1 && <>
        <rect width="800" height="500" fill="#c9f6eb" />
        {Array.from({ length: 5 }, (_, i) => <g key={i} transform={`translate(${90 + i * 155} ${230 + Math.sin(i * 2) * 80}) rotate(${i * 12 - 20})`}>
          <path d="M0 0Q-45 100 5 300M-2 140Q-90 70-70 130Q-40 175-2 140" stroke="#196b58" strokeWidth="3" />
          {Array.from({ length: 7 }, (_, j) => <ellipse key={j} cx="0" cy="-40" rx="20" ry="58" transform={`rotate(${j * 360 / 7})`} fill={i % 2 ? '#1b53ec' : `url(#${id}-pearl)`} stroke="#f6fff6" strokeWidth="1" />)}
          <circle r="18" fill="#e0ff67" />
        </g>)}
        <text x="400" y="50" textAnchor="middle" fill="#12634f" fontFamily="Georgia, serif" fontStyle="italic" fontSize="23">a garden of possible things</text>
      </>}
      {index === 2 && <>
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M-30 ${80 + i * 22} C180 ${-180 + i * 35}, 230 ${650 - i * 12}, 430 ${200 + i * 10} S650 ${-90 + i * 30},830 ${180 + i * 20}`} stroke={i % 3 ? '#39a8ad' : '#1253ed'} strokeWidth={i % 3 ? 1 : 3} />)}
        {[180, 400, 620].map((x, i) => <g key={x}><circle cx={x} cy={190 + i * 65} r="46" fill={`url(#${id}-pearl)`} /><text x={x} y={196 + i * 65} textAnchor="middle" fontFamily="monospace" fill="#094258" fontSize="16">0{i + 1}</text></g>)}
        <text x="32" y="460" fill="#175c67" fontFamily="monospace" fontSize="18">remember → retrieve → imagine</text>
      </>}
      {index === 3 && <>
        {Array.from({ length: 9 }, (_, i) => <text key={i} x={-80 + Math.sin(i * .9) * 80} y={30 + i * 66} transform={`rotate(-8 400 250)`} fontFamily="Georgia, serif" fontStyle="italic" fontSize={52 + i * 3} letterSpacing="-3" fill={i === 4 ? '#dcff69' : '#e2fff5'} fillOpacity={.25 + i * .08}>words become waves / 文字洪流</text>)}
      </>}
      {index === 4 && <>
        {['木', '林', '森'].map((text, i) => <text key={text} x={65 + i * 230} y={240 + i * 70} transform={`rotate(${i * 10 - 10} ${160 + i * 230} 250)`} fill="#104e40" fontFamily="serif" fontSize={150 - i * 10}>{text}</text>)}
        <path d="M60 395Q400 510 740 385" stroke="#104e40" strokeWidth="2" strokeDasharray="5 9" />
        <text x="42" y="64" fill="#104e40" fontFamily="monospace" fontSize="18" letterSpacing="4">RUN, RADICAL, RUN.</text>
      </>}
      {index === 5 && <>
        <rect width="800" height="500" fill="#d6eaff" />
        {Array.from({ length: 180 }, (_, i) => <circle key={i} cx={25 + (i * 137.5) % 750} cy={25 + (i * 61.7) % 450} r={1 + i % 4} fill="#1263ed" opacity=".3" />)}
        {[0, 1, 2, 3].map(i => <ellipse key={i} cx={150 + i * 170} cy="250" rx={65} ry={65 + i * 22} fill={`url(#${id}-pearl)`} fillOpacity={.25 + i * .25} stroke="#fff" transform={`rotate(${i * 22} ${150 + i * 170} 250)`} />)}
        <path d="M60 420h680" stroke="#175da2" /><text x="60" y="458" fill="#175da2" fontFamily="monospace" fontSize="17">noise ───────────────────→ image</text>
      </>}
      {index === 6 && <>
        <rect width="800" height="500" fill="#f1e9fc" />
        {[0, 1, 2].map(i => <g key={i} transform={`translate(${170 + i * 230} ${230 + (i % 2) * 40}) rotate(${i * 12 - 12})`}>
          <path d="M-90 190Q-110 70 0 70Q110 70 90 190" fill={['#4285ed', '#18a99a', '#aa8ad9'][i]} />
          <ellipse cy="-15" rx="73" ry="93" fill={`url(#${id}-pearl)`} />
          <path d="M-30-20h3m54 0h3M-25 25Q0 45 25 25" stroke="#154c64" strokeWidth="5" strokeLinecap="round" />
        </g>)}
        <text x="35" y="55" fill="#66518e" fontFamily="Georgia, serif" fontSize="24" fontStyle="italic">a portrait, many selves.</text>
      </>}
    </svg>
  )
}

const tileLabels = [
  { title: 'N+1 位艺术家', category: 'AI ART', subtitle: 'Human + machine' },
  { title: '怪诞花园', category: 'PLAYABLE WORLDS', subtitle: 'Fantastical Garden' },
  { title: '记忆的形状', category: 'INTERACTION DESIGN', subtitle: 'LLM Memory & Task Planning' },
  { title: '文字洪流', category: 'INTERACTIVE ART', subtitle: 'Torrent of Words' },
  { title: 'radical run run run', category: 'GAME DESIGN', subtitle: '把汉字变成一场游戏' },
  { title: '机器如何想象', category: 'DATA VISUALIZATION', subtitle: 'How Stable Diffusion Imagines Images' },
  { title: 'Picme', category: 'PERSONALIZATION', subtitle: 'A portrait, many possibilities' },
]

function ProjectImages({ images, title }: { images: string[]; title: string }) {
  const [current, setCurrent] = useState(0)
  const src = `./images/collection/${images[current]}`
  return <div className="collection-gallery">
    <a className="collection-image-link" href={src} target="_blank" rel="noreferrer" aria-label={`查看原图：${title}，第 ${current + 1} 张`}>
      <img src={src} alt={`${title} · 作品展示 ${current + 1}`} decoding="async" />
      <span>查看原图 ↗</span>
    </a>
    {images.length > 1 && <div className="collection-gallery-nav" role="group" aria-label="项目图片">
      <button type="button" onClick={() => setCurrent((current + images.length - 1) % images.length)} aria-label="上一张图片">←</button>
      <span aria-live="polite">{String(current + 1).padStart(2, '0')} <i>/ {String(images.length).padStart(2, '0')}</i></span>
      <button type="button" onClick={() => setCurrent((current + 1) % images.length)} aria-label="下一张图片">→</button>
    </div>}
    {images.length > 1 && <div className="collection-thumbnails">
      {images.map((file, i) => <button key={file} type="button" aria-label={`查看第 ${i + 1} 张图片`} aria-pressed={i === current} onClick={() => setCurrent(i)}>
        <img src={`./images/collection/${file}`} alt="" loading="lazy" />
      </button>)}
    </div>}
  </div>
}

export function Collection({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useState<number | null>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const detailRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([])
  const lastSelected = useRef<number | null>(null)
  const project = selected === null ? null : projects[selected]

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
    if (selected !== null) {
      lastSelected.current = selected
      if (detailRef.current) detailRef.current.scrollTop = 0
      backRef.current?.focus({ preventScroll: true })
    } else if (lastSelected.current !== null) {
      cardsRef.current[lastSelected.current]?.focus({ preventScroll: true })
    }
  }, [selected])

  return createPortal(<section className="collection-shell" ref={dialogRef} role="dialog" aria-modal="true" aria-label={project ? `${project.title} · 项目详情` : '作品集 / Selected works'}
    onKeyDown={e => {
      // Keep the room's shortcuts from closing a project detail or hiding its UI.
      e.stopPropagation()
      if (e.key === 'Escape') { e.preventDefault(); selected === null ? onClose() : setSelected(null) }
      if (e.key === 'Tab') {
        const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]') ?? []).filter(el => el.getClientRects().length > 0)
        const first = controls[0], last = controls[controls.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }}>
    <button className="collection-close" ref={closeRef} onClick={onClose} aria-label="关闭作品集，返回房间"><span>返回房间</span><span aria-hidden="true">×</span></button>
    <div className="collection-wall" hidden={selected !== null}>
      <div className="collection-grid">
        {projects.map((p, i) => <article className={`collection-work work-${i}`} key={p.title}
          onPointerMove={e => {
            if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
            const rect = e.currentTarget.getBoundingClientRect()
            e.currentTarget.style.setProperty('--pointer-x', `${((e.clientX - rect.left) / rect.width - .5) * 10}px`)
            e.currentTarget.style.setProperty('--pointer-y', `${((e.clientY - rect.top) / rect.height - .5) * 10}px`)
          }}
          onPointerLeave={e => {
            e.currentTarget.style.setProperty('--pointer-x', '0px')
            e.currentTarget.style.setProperty('--pointer-y', '0px')
          }}>
          <figure className="collection-figure">
            {p.images?.length ? <img className="collection-cover-image" src={`./images/collection/${p.images[0]}`} alt="" decoding="async" /> : <Cover index={i} />}
          </figure>
          <span className="collection-tile-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
          <div className="collection-copy">
            <span className="collection-category">{tileLabels[i]?.category ?? p.categories.join(' / ')}</span>
            <h3>{tileLabels[i]?.title ?? p.title}</h3>
            <p>{tileLabels[i]?.subtitle ?? p.titleEn}</p>
          </div>
          <span className="collection-tile-arrow" aria-hidden="true">↗</span>
          <button className="collection-open" ref={el => { cardsRef.current[i] = el }} onClick={() => setSelected(i)} aria-label={`查看 ${p.title} 详情`} />
        </article>)}
      </div>
    </div>
    {project && selected !== null && <div className="collection-detail" ref={detailRef}>
      <header className="collection-detail-header">
        <button className="collection-back" ref={backRef} onClick={() => setSelected(null)}>← <span>全部作品</span></button>
        <span className="collection-detail-position">{String(selected + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
      </header>
      <div className="collection-detail-layout" key={selected}>
        <div className="collection-detail-media">{project.images?.length ? <ProjectImages images={project.images} title={project.title} /> : <><Cover index={selected} /><p className="collection-cover-note">视觉封面 / Cover study</p></>}</div>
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
        </div>
      </div>
      <footer className="collection-detail-footer">
        <span>继续探索 / More to explore</span>
        <button onClick={() => setSelected((selected + 1) % projects.length)}>{tileLabels[(selected + 1) % projects.length]?.title ?? projects[(selected + 1) % projects.length].title} <span>→</span></button>
      </footer>
    </div>}
  </section>, document.body)
}
