import { projects } from '../data/content'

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
