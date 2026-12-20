import { lazy, Suspense, useCallback, useEffect, useState, type MouseEvent } from 'react'
import { Studio } from './Studio'
import { Profile } from './Profile'
import './Room.css'

const Collection = lazy(() => import('./Collection').then(m => ({ default: m.Collection })))
const Research = lazy(() => import('./Research').then(m => ({ default: m.Research })))

export type Page = 'works' | 'papers' | 'about' | 'contact' | ''
function readRoute(): { page: Page; slug: string } {
  const [page, slug = ''] = window.location.hash.slice(1).split('/')
  if (page === 'works' || page === 'papers') return { page, slug }
  return { page: page === 'about' || page === 'contact' ? page : '', slug: '' }
}

export function Room() {
  const [{ page, slug }, setRoute] = useState(readRoute)
  const [visited, setVisited] = useState(!page)
  useEffect(() => {
    function sync() { setRoute(readRoute()) }
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])
  useEffect(() => {
    if (!page) setVisited(true)
    const title = { works: 'Works', papers: 'Research', contact: 'Contact', about: 'About', '': '' }[page]
    document.title = [title, 'Shengqi Dang', '党圣奇'].filter(Boolean).join(' · ')
  }, [page])

  const open = useCallback((destination: Page, ev?: MouseEvent, item?: string) => {
    if (ev?.metaKey || ev?.ctrlKey || ev?.shiftKey || ev?.altKey) return
    ev?.preventDefault()
    history.pushState({ fromStudio: true }, '', '#' + destination + (item ? '/' + encodeURIComponent(item) : ''))
    setRoute(readRoute())
  }, [])
  const select = useCallback((id: string) => {
    if (slug === id) return
    if (!id && history.state?.fromIndex) return history.back()
    const href = '#' + page + (id ? '/' + encodeURIComponent(id) : '')
    if (!slug) history.pushState({ ...history.state, fromIndex: true }, '', href)
    else history.replaceState(history.state, '', href)
    setRoute(readRoute())
  }, [page, slug])
  const close = useCallback(() => {
    if (history.state?.fromStudio) return history.go(history.state.fromIndex ? -2 : -1)
    history.replaceState(null, '', location.pathname + location.search)
    setRoute(readRoute())
  }, [])

  return (
    <>
      {(visited || !page) && <Studio active={!page} onOpen={open} />}
      {(page === 'about' || page === 'contact') && <Profile page={page} onClose={close} />}
      <Suspense fallback={<div className="studio-pending" role="status"><img src="/favicon.svg?v=5" alt="加载中" /></div>}>
        {page === 'works' && <Collection onClose={close} slug={slug} onSelect={select} />}
        {page === 'papers' && <Research onClose={close} slug={slug} onSelect={select} />}
      </Suspense>
    </>
  )
}
