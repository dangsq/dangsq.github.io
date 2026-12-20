import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/content'
import './Profile.css'

export function Profile({ page, onClose }: { page: 'about' | 'contact'; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [english, setEnglish] = useState(false)
  const [copied, setCopied] = useState('')
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied('已复制')
    } catch {
      setCopied('请选中邮箱手动复制')
    }
  }
  const about = page === 'about'
  return <dialog className={'bio-sheet ' + page} ref={dialog} aria-labelledby="profile-name"
    onClick={e => { if (e.target === dialog.current) onClose() }}
    onCancel={e => { e.preventDefault(); onClose() }}>
    <article>
      <header>
        <img height="30" width="30" src="/favicon.svg?v=5" alt="" />
        <span>{about ? 'About me' : 'Contact'}</span>
        {about && <div role="group" aria-label="语言 Language">
          <button aria-pressed={!english} onClick={() => setEnglish(false)}>中文</button>
          <button aria-pressed={english} onClick={() => setEnglish(true)}>EN</button>
        </div>}
        <button className="bio-close" onClick={onClose} aria-label="关闭，返回房间">×</button>
      </header>
      {about ? <div className="bio-layout" lang={english ? 'en' : 'zh-CN'}>
        <div>
          <img className="bio-photo" alt={profile.name} src="/images/shengqi-dang.jpg" width="1279" height="1706" />
          <p>{profile.interests.join(' · ')}</p>
        </div>
        <section>
          <h2 id="profile-name">{english ? profile.name : profile.nameZh}<i>{english ? profile.nameZh : profile.name}</i></h2>
          <strong>{english ? profile.role : profile.roleZh}</strong>
          <p>{english ? profile.bio : profile.bioZh}</p>
          <ol>{profile.education.map(e => <li key={e.period}><time>{e.period}</time>{e.text}</li>)}</ol>
          <h3>{english ? 'Off the record' : '关于我的小事'}</h3>
          <p>{english ? profile.personalityEn : profile.personality}</p>
          <ul>{(english ? profile.funFactsEn : profile.funFacts).map(line => <li key={line}>{line}</li>)}</ul>
          <a href={'mailto:' + profile.email}>{profile.email} ↗</a>
        </section>
      </div> : <>
        <h2 id="profile-name">联系我 <i>Say hello</i></h2>
        <p>想聊研究、设计，或者一起做点有趣的项目？欢迎写信给我。</p>
        <div className="bio-email">
          <a href={'mailto:' + profile.email}>{profile.email} ↗</a>
          <button onClick={copy} aria-live="polite">{copied || '复制邮箱'}</button>
        </div>
        {profile.affiliations.map(a => <p key={a}>{a}</p>)}
      </>}
    </article>
  </dialog>
}
