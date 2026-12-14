import gallery from '../data/researchGallery.json'
import { publications, type Publication } from '../data/content'

export const researchTopics = [
  { id: 'all', label: '全部研究', en: 'All research' },
  { id: 'perception', label: '视觉感知', en: 'Perception' },
  { id: 'creation', label: '创作工具', en: 'Creative tools' },
  { id: 'matter', label: '实体制造', en: 'Physical making' },
  { id: 'information', label: '信息传播', en: 'Information' },
] as const
export type ResearchTopic = typeof researchTopics[number]['id']
export type ResearchFigure = { src: string; original?: string; source: string; caption: string; credit: string }
type Presentation = {
  match: string
  slug: string
  name: string
  topic: Exclude<ResearchTopic, 'all'> | 'other'
  subtitle: string
  aliases?: string[]
  subtitleZh?: string
  thumbnail?: string
  figures?: ResearchFigure[]
  code?: string
  pdf?: string
}
const presentations: Presentation[] = gallery.map(item => ({ ...item, topic: item.topic as Presentation['topic'] }))

export type FolioPaper = Publication & Omit<Presentation, 'match'>
export const researchPapers: FolioPaper[] = publications.map(p => {
  const presentation = presentations.find(entry => p.title.toLowerCase().startsWith(entry.match.toLowerCase()))
  const fallbackSlug = p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return { ...p, ...(presentation ?? { slug: fallbackSlug, name: p.title.split(':')[0], topic: 'other' as const, subtitle: '' }) }
}).sort((a, b) => Number(b.year) - Number(a.year) || presentations.findIndex(p => p.slug === a.slug) - presentations.findIndex(p => p.slug === b.slug))

const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim()
export function matchesResearchQuery(paper: FolioPaper, query: string) {
  const haystack = normalize([paper.title, paper.name, paper.year, paper.authors, paper.venue, paper.stamp, paper.abstract, paper.abstractZh, paper.subtitle, paper.subtitleZh, ...(paper.aliases ?? [])].join(' '))
  return normalize(query).split(' ').filter(Boolean).every(token => haystack.includes(token))
}

// Export only fields present in the verified local record; no invented DOI/pages.
export function researchBibtex(paper: FolioPaper) {
  const escape = (s: string) => s.replace(/[{}]/g, '').replace(/&/g, '\\&')
  const fields = [
    ['title', paper.title], ['author', paper.authors.split(', ').join(' and ')], ['year', paper.year],
    ['howpublished', paper.venue], ['url', paper.url ?? ''],
  ].filter(([, value]) => value)
  return `@misc{${paper.slug.replace(/-/g, '')}${paper.year},\n${fields.map(([key, value]) => `  ${key} = {${escape(value)}}`).join(',\n')}\n}`
}
