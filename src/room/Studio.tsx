import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { createMusic } from './music'
import type { Page } from './Room'
import type { SceneView } from './sceneView'
import { sceneHotspots } from './hotspots'

type StudioProps = { active: boolean; onOpen: (to: Page, event?: MouseEvent) => void }
function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15" /></svg>
}

export function Studio({ active, onOpen }: StudioProps) {
  const mount = useRef<HTMLDivElement>(null)
  const view = useRef<SceneView | null>(null)
  const music = useRef<ReturnType<typeof createMusic> | null>(null)
  const [sound, setSound] = useState<'on' | 'off' | 'loading' | 'error'>('off')
  const [volume, setVolume] = useState(.38)
  const playingRef = useRef(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'static'>('loading')
  const [hidden, setHidden] = useState(false)
  const [hover, setHover] = useState('')
  const toggleMusic = useCallback(async () => {
    if (playingRef.current) {
      playingRef.current = false
      music.current?.pause()
      setSound('off')
      view.current?.setMusic(null)
      return
    }
    setSound('loading')
    playingRef.current = true
    try {
      const track = music.current ??= createMusic()
      await track.play()
      if (track !== music.current || !playingRef.current) return track.pause()
      setSound('on')
      view.current?.setMusic(track.position)
    } catch {
      playingRef.current = false
      music.current?.dispose()
      music.current = null
      setVolume(.38)
      setSound('error')
    }
  }, [])
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHidden(false)
      if (e.key.toLowerCase() === 'h' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) setHidden(h => !h)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  useEffect(() => {
    let disposed = false
    import('./sceneView').then(({ createSceneView }) => {
      if (disposed || !mount.current) return
      view.current = createSceneView(mount.current, {
        onReady: () => setStatus('ready'),
        onError: () => setStatus('static'),
        onHover: setHover,
        onPick: item => item === 'music' ? void toggleMusic() : onOpen(item === 'papers' ? 'papers' : 'works'),
      })
      if (playingRef.current && music.current) view.current.setMusic(music.current.position)
    }).catch(() => { if (!disposed) setStatus('static') })
    return () => {
      disposed = true
      view.current?.dispose()
      view.current = null
      music.current?.dispose()
      music.current = null
    }
  }, [onOpen, toggleMusic])

  const label = sceneHotspots.find(x => x.id === hover)
  const playing = sound === 'on'
  return <main className={'studio ' + status + (hidden ? ' immersive' : '')} data-active={active} aria-hidden={!active}>
    <picture className="studio-picture" aria-hidden="true">
      <source media="(max-aspect-ratio: 62/100)" srcSet="/studio/phone.jpg" />
      <source media="(max-aspect-ratio: 92/100)" srcSet="/studio/portrait.jpg" />
      <source media="(min-aspect-ratio: 175/100)" srcSet="/studio/wide.jpg" />
      <img src="/studio/room.jpg" alt="" />
    </picture>
    <div className="studio-canvas" ref={mount} />
    <div className="studio-mist" />
    {!hidden && <>
      <header className="studio-top">
        <div className="studio-brand"><img src="/favicon.svg?v=2" width="46" height="46" alt="" />党圣奇</div>
        <nav aria-label="个人信息">
          <a href="#about" onClick={e => onOpen('about', e)}>关于 <i>About</i></a>
          <a href="#contact" onClick={e => onOpen('contact', e)}>联系 <i>Contact</i></a>
          <div className="studio-sound">
            <button className="studio-music" aria-pressed={playing} onClick={toggleMusic}
              aria-label={playing ? '暂停音乐' : '播放音乐'} title={playing ? '暂停 Drift Study' : '播放 Drift Study'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{[6,12,18,12,6].map((len,i) =>
                <path key={i} d={`M${4 + i * 4} ${12 - len/2}v${len}`} style={{ animationDelay: (i * -.27) + 's' }} />
              )}</svg>
            </button>
            {sound !== 'off' && <div className="studio-track" role="status">
              {sound === 'error' ? '音乐加载失败，请重试' : sound === 'loading' ? '正在加载…' : <>
                <i>Drift Study</i>
                <input aria-label="音乐音量" type="range" min="0" max="1" step="0.01" value={volume}
                  onChange={e => { const level = e.target.valueAsNumber; setVolume(level); music.current?.setVolume(level) }} />
              </>}
            </div>}
          </div>
        </nav>
      </header>
      <section className="studio-intro">
        <h1 lang="en">Shengqi <em>Dang</em></h1>
        <p lang="en">PhD researcher <span>✦</span> Amateur artist</p>
        <nav aria-label="作品与研究">
          <a href="#works" onClick={e => onOpen('works', e)}><i>Works</i> 作品集 <Arrow /></a>
          <a href="#papers" onClick={e => onOpen('papers', e)}><i>Research</i> 研究论文 <Arrow /></a>
        </nav>
      </section>
      {label && <div className="studio-hint">{label.id === 'music' ? playing ? '暂停音乐' : '播放音乐' : label.label}</div>}
    </>}
    <div className="studio-tools">
      {!hidden && status === 'ready' && <button onClick={() => view.current?.reset()} title="复位视角" aria-label="复位视角">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7" /></svg>
      </button>}
      <button onClick={() => setHidden(h => !h)} aria-pressed={hidden} aria-label={hidden ? '显示界面' : '隐藏界面'} title="H 切换界面，Esc 恢复">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={hidden ? 'M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5' : 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'} /></svg>
      </button>
    </div>
    {!hidden && status !== 'static' && <div className="studio-instruction">
      {status === 'loading' ? '正在载入互动场景…' : <><svg viewBox="0 0 26 24" aria-hidden="true"><ellipse cx="13" cy="12" rx="12" ry="5" transform="rotate(-24 13 12)" /><circle cx="13" cy="12" r="2" /></svg> 拖动旋转 <i>Drag to orbit</i></>}
    </div>}
  </main>
}
