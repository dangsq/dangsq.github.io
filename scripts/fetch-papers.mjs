/* 自动拉取论文数据：DBLP（元数据权威）+ Semantic Scholar（摘要/引用数）
 * - DBLP：按 author pid 精确过滤，杜绝同名混入
 * - S2：按 authorId 拉摘要，按归一化标题合并
 * - 去重：arXiv(CoRR) 预印本与正式版并存时，保留正式版（摘要优先用 S2）
 * - 各来源独立更新：保留缓存元数据、摘要和引用数，并记录每个来源的状态
 * 运行：node scripts/fetch-papers.mjs （npm run build 前自动执行）
 */
import { writeFileSync, readFileSync, existsSync, renameSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '..', 'src', 'data', 'publications.json')

const DBLP_PID = '366/2909' // Shengqi Dang
const S2_AUTHOR_ID = '2279712768'
// CI fails only if no source updates; partial updates remain deployable and explicit.
const strictSync = process.env.PAPERS_SYNC_STRICT === '1'

/* 归一化标题作为去重键 */
const normTitle = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/[:.\-–]/g, '')

/* 已知 venue → 标准简称；未知名称保持原样，避免凭首字母造出错误简称 */
function stampOf(venue, year, url) {
  const v = (venue || '').trim()
  const knownVenues = [
    ['arXiv', /\b(?:corr|arxiv)\b/i],
    ['TOG', /\b(?:tog|trans(?:actions)?\.?\s+(?:on\s+)?graph(?:ics)?\.?)\b/i],
    ['TVCG', /\b(?:tvcg|trans(?:actions)?\.?\s+(?:on\s+)?vis(?:ualization)?\.?\s+(?:and\s+)?comput(?:er)?\.?\s+graph(?:ics)?\.?)\b/i],
    ['TiiS', /\b(?:tiis|trans(?:actions)?\.?\s+(?:on\s+)?interact(?:ive)?\.?\s+intell(?:igent)?\.?\s+syst(?:ems)?\.?)\b/i],
    ['ICCV', /\b(?:iccv|international conference (?:on |of )?computer vision)\b/i],
    ['AAAI', /\b(?:aaai|aaai conference on artificial intelligence)\b/i],
    ['CHI', /\b(?:chi|(?:acm )?(?:international )?conference on human factors in computing systems)\b/i],
    ['CVPR', /\b(?:cvpr|conference on computer vision and pattern recognition)\b/i],
    ['SIGGRAPH', /\bsiggraph\b/i],
    ['EuroVis', /\beurovis\b/i],
    ['PacificVis', /\bpacificvis\b|pacific visualization/i],
    ['VAST', /\bvast\b|visual analytics science and technology/i],
  ]
  for (const [shortName, pattern] of knownVenues) {
    if (pattern.test(v)) return `${shortName} ${year}`
  }
  // 无 venue：有 arXiv 链接 → arXiv，否则 Preprint
  if (!v) return url?.includes('arxiv.org') ? `arXiv ${year}` : `Preprint ${year}`
  return `${v} ${year}`
}

async function fetchJson(url, label, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'dangsq.github.io publications sync' }, signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error(`${label} HTTP ${res.status}`)
      if (!res.headers.get('content-type')?.includes('json')) {
        const error = new Error(`${label} HTTP ${res.status}: expected JSON, received ${res.headers.get('content-type') || 'unknown content type'} (possible bot challenge)`)
        error.noRetry = true
        throw error
      }
      return await res.json()
    } catch (e) {
      if (i === tries || e.noRetry) throw e
      const wait = i * 4000
      console.warn(`[papers] ${label} 第 ${i} 次失败（${e.message}${e.cause?.code ? ` / ${e.cause.code}` : ''}），${wait / 1000}s 后重试`)
      await new Promise(r => setTimeout(r, wait))
    }
  }
}

/* ── DBLP：按作者精确检索 ── */
async function fetchDBLP() {
  // Search, then verify the author identity for every hit.
  const url = `https://dblp.org/search/publ/api?q=author%3AShengqi_Dang%3A&format=json&h=100`
  const data = await fetchJson(url, 'DBLP')
  const hits = data?.result?.hits?.hit ?? []
  return hits.filter(h => {
    const raw = h.info?.authors?.author ?? []
    return (Array.isArray(raw) ? raw : [raw]).some(a =>
      a['@pid'] ? a['@pid'] === DBLP_PID : a.text?.replace(/\s+\d{4}$/, '') === 'Shengqi Dang')
  }).map(h => {
    const info = h.info
    const authorsRaw = info.authors?.author ?? []
    return {
      title: String(info.title || '').replace(/\.$/, ''),
      authors: (Array.isArray(authorsRaw) ? authorsRaw : [authorsRaw]).map(a => a.text?.replace(/\s+\d{4}$/, '') ?? ''),
      venue: info.venue || '',
      year: Number(info.year) || 0,
      doi: info.doi || null,
      url: info.ee || null,
      type: info.type || '', // Journal Articles / Conference and Workshop Papers / Informal and Other Publications
      key: info.key || '',
      _norm: normTitle(info.title || ''),
    }
  })
}

/* ── Semantic Scholar：摘要 + 引用数 ── */
async function fetchS2() {
  const fields = 'title,abstract,year,venue,externalIds,citationCount,authors'
  const papers = []
  let offset = 0
  do {
    const url = `https://api.semanticscholar.org/graph/v1/author/${S2_AUTHOR_ID}/papers?fields=${fields}&limit=100&offset=${offset}`
    const data = await fetchJson(url, 'Semantic Scholar')
    if (!Array.isArray(data.data)) throw new Error('Semantic Scholar: invalid response shape')
    papers.push(...data.data)
    if (data.next == null) break
    if (data.next <= offset) throw new Error('Semantic Scholar: invalid pagination')
    offset = data.next
  } while (offset < 10000)
  return papers.filter(p => p.authors?.some(a => a.authorId === S2_AUTHOR_ID)).map(p => ({
    title: (p.title || '').replace(/\.$/, ''),
    abstract: p.abstract || null,
    year: p.year ?? 0,
    venue: p.venue || '',
    authors: (p.authors ?? []).map(a => a.name),
    citationCount: p.citationCount ?? null,
    doi: p.externalIds?.DOI || null,
    arxiv: p.externalIds?.ArXiv || null,
    _norm: normTitle(p.title || ''),
  }))
}

/* Preserve complete abstracts; reviewed TL;DRs live separately in paperSummaries.json. */
const cleanAbstract = (s) => s ? s.replace(/\s+/g, ' ').trim() : null

// Explicit, reviewed aliases avoid deleting unrelated papers using fuzzy title similarity.
const titleAliases = new Map([
  [normTitle('Designed to Spread: Generative Approaches to Enhance Information Diffusion'), normTitle('Designed to Spread: A Generative Approach to Enhance Information Diffusion')],
])
const keyOf = p => titleAliases.get(normTitle(p.title)) ?? normTitle(p.title)
const cleanAuthors = authors => (authors ?? []).map(a => a.replace(/\s+\d{4}$/, ''))
const isFormal = p => p.type ? p.type !== 'Informal and Other Publications' : !!p.venue && !/corr|arxiv|preprint|accepted in principle|to appear/i.test(p.venue)

const timestamp = value => Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0
const newestDate = (...values) => values.filter(Boolean).sort((a, b) => timestamp(b) - timestamp(a))[0] ?? null

export function isValidCache(value) {
  return !!value && Array.isArray(value.papers) && value.papers.length > 0 && value.papers.every(p =>
    typeof p.title === 'string' && p.title.trim() && Array.isArray(p.authors) && p.authors.every(a => typeof a === 'string') &&
    Number.isInteger(p.year) && p.year > 1900 && typeof p.venue === 'string' &&
    (p.url == null || typeof p.url === 'string'))
}

// The published JSON is a durable cache across independent CI checkouts. Prefer
// the newer successful/manual snapshot, retaining papers absent from either copy.
export function restoreCache(local, published) {
  if (!isValidCache(published)) return local
  if (!isValidCache(local)) return published
  const freshness = cache => Math.max(timestamp(cache.fetchedAt), timestamp(cache.reviewedAt))
  const [older, newer] = freshness(local) >= freshness(published) ? [published, local] : [local, published]
  const papers = new Map(older.papers.map(p => [keyOf(p), p]))
  for (const p of newer.papers) papers.set(keyOf(p), p)
  const sourceStatus = { ...older.sourceStatus, ...newer.sourceStatus }
  for (const name of Object.keys(sourceStatus)) {
    sourceStatus[name] = { ...sourceStatus[name], lastSuccessAt: newestDate(older.sourceStatus?.[name]?.lastSuccessAt, newer.sourceStatus?.[name]?.lastSuccessAt) }
  }
  return { ...newer, papers: [...papers.values()], sourceStatus,
    fetchedAt: newestDate(local.fetchedAt, published.fetchedAt),
    lastFullSyncAt: newestDate(local.lastFullSyncAt, published.lastFullSyncAt),
    reviewedAt: newestDate(local.reviewedAt, published.reviewedAt),
    reviewSources: [...new Set([...(local.reviewSources ?? []), ...(published.reviewSources ?? [])])],
  }
}

export function verifiedPublication(candidate, crossref) {
  const doi = candidate.doi?.trim().toLowerCase()
  if (!doi || /^10\.48550\/arxiv\./i.test(doi) || !isFormal(candidate)) return null
  if (crossref?.DOI?.toLowerCase() !== doi || !['journal-article', 'proceedings-article'].includes(crossref.type)) return null
  if (!crossref.title?.some(title => keyOf({ title }) === keyOf(candidate))) return null
  // A DOI is insufficient by itself: verify this author's identity in the record.
  if (!crossref.author?.some(a => normTitle(`${a.given ?? ''} ${a.family ?? ''}`) === 'shengqidang')) return null
  const year = (crossref['published-print'] ?? crossref.published ?? crossref['published-online'])?.['date-parts']?.[0]?.[0]
  const venue = crossref['container-title']?.[0]
  if (!Number.isInteger(year) || year < 1900 || !venue) return null
  return { year, venue, url: `https://doi.org/${doi}`, source: `https://api.crossref.org/works/${encodeURIComponent(doi)}` }
}

async function verifyPromotions(cached, s2) {
  const byKey = new Map(cached.map(p => [keyOf(p), p]))
  for (const candidate of s2) {
    const old = byKey.get(keyOf(candidate))
    if (!old || isFormal(old) || !isFormal(candidate) || !candidate.doi || /^10\.48550\/arxiv\./i.test(candidate.doi)) continue
    try {
      const data = await fetchJson(`https://api.crossref.org/works/${encodeURIComponent(candidate.doi)}`, 'Crossref DOI verification', 2)
      candidate.verifiedPublication = verifiedPublication(candidate, data.message)
      if (!candidate.verifiedPublication) console.warn(`[papers] 未通过正式版核验，保留现有元数据: ${candidate.title}`)
    } catch (error) {
      console.warn(`[papers] 正式版核验暂不可用，保留现有元数据: ${error.message}`)
    }
  }
}

export function mergePublications(cached, dblp, s2) {
  const merged = new Map(cached.map(p => [keyOf(p), { ...p }]))
  for (const p of dblp) {
    const key = keyOf(p)
    const old = merged.get(key)
    // Never downgrade a known published record to its preprint metadata.
    if (!old || isFormal(p) || !isFormal(old)) {
      merged.set(key, {
        ...old, title: p.title, authors: p.authors, venue: p.venue,
        year: p.year, url: p.url || old?.url || (p.doi ? `https://doi.org/${p.doi}` : null),
        stamp: stampOf(p.venue, p.year, p.url),
        abstract: old?.abstract ?? null, citationCount: old?.citationCount ?? null,
      })
    }
  }
  for (const p of s2) {
    const key = keyOf(p)
    const old = merged.get(key)
    const publication = p.verifiedPublication
    const url = publication?.url ?? (p.arxiv ? `https://arxiv.org/abs/${p.arxiv}` : p.doi ? `https://doi.org/${p.doi}` : null)
    merged.set(key, {
      ...(old ?? {
        title: p.title, authors: p.authors, venue: p.venue, year: p.year,
        stamp: stampOf(p.venue, p.year, url), url,
      }),
      ...(publication && old && !isFormal(old) ? {
        venue: publication.venue, year: publication.year, url: publication.url,
        stamp: stampOf(publication.venue, publication.year, publication.url), publicationSource: publication.source,
      } : {}),
      // Missing fields are not evidence that a previous abstract/citation count is zero.
      abstract: cleanAbstract(p.abstract) || old?.abstract || null,
      citationCount: p.citationCount ?? old?.citationCount ?? null,
    })
  }
  return [...merged.values()].map(p => ({ ...p, authors: cleanAuthors(p.authors) }))
    .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title))
}

const reviewSources = [
  'https://arxiv.org/abs/2608.25773',
  'https://arxiv.org/abs/2609.30733',
  'https://arxiv.org/abs/2611.07377',
  'https://yifanqian.com/publication/wang-funding-2025/',
  'https://arxiv.org/abs/2611.41312',
  'https://arxiv.org/abs/2611.15107',
]
export function applyReviewedCorrections(papers) {
  const reviewedAuthors = new Map([
    [normTitle('Drift-Aware Multimodal User Representation Learning via Multi-Scale Temporal Modeling and Sparse Mixture-of-Experts'), ['Ziqing Qian', 'Haohang Chen', 'Shengqi Dang', 'Yuhan Xiong', 'Canyu Shen', 'Jiaying Lei', 'Nan Cao']],
    [normTitle('Amplify What You Gaze At: Target Saliency Boosting in Text-to-Image Generation'), ['Shengqi Dang', 'Zhengxi Yu', 'Feilin Han', 'Xingyu Lan', 'Nan Cao']],
    [normTitle('Designing with Cinematic Language: An Intent-Driven Approach to Human-AI Video Clip Co-Creation'), ['Yi He', 'Zhengxi Yu', 'Feilin Han', 'Chuer Chen', 'Shengqi Dang', 'Nan Cao']],
    [normTitle('EmoRama3D: A Human-Annotated Dataset for Affective Perception in 3D Environments'), ['Qiqi Liu', 'Shengqi Dang', 'Jiaxin Li', 'Chenxi Zhang', 'Nan Cao']],
    [normTitle('From Seeing to Remembering: Brain-Informed Agentic Text-to-Video Generation for Enhancing Memorability'), ['Shengqi Dang', 'Yi He', 'Jiaying Lei', 'Feilin Han', 'Nan Cao']],
  ])
  return papers.map(p => {
    const next = { ...p }
    const authors = reviewedAuthors.get(normTitle(p.title))
    if (authors) next.authors = authors
    if (p.title.startsWith('Funding the Frontier:') && /corr|arxiv|accepted in principle/i.test(p.venue)) {
      next.venue = 'Nature Human Behaviour (accepted in principle)'
      next.stamp = 'NHB · Accepted in principle'
    }
    return next
  })
}

export function buildSnapshot(cached, results, now) {
  const sourceNames = ['DBLP', 'Semantic Scholar']
  const sourceStatus = {}
  const sources = []
  for (const [i, name] of sourceNames.entries()) {
    const result = results[i]
    const ok = result.status === 'fulfilled' && result.value.length > 0
    const lastSuccessAt = cached.sourceStatus?.[name]?.lastSuccessAt ?? (cached.sources?.includes(name) ? cached.fetchedAt : null)
    sourceStatus[name] = ok
      ? { status: 'ok', lastSuccessAt: now }
      : { status: 'error', lastSuccessAt, error: result.status === 'rejected' ? result.reason.message : 'Empty response' }
    if (ok) sources.push(name)
  }
  const rows = i => results[i].status === 'fulfilled' ? results[i].value : []
  return {
    fetchedAt: sources.length ? now : cached.fetchedAt ?? null,
    lastAttemptAt: now,
    lastFullSyncAt: sources.length === 2 ? now : cached.lastFullSyncAt ?? (cached.sources?.length === 2 ? cached.fetchedAt : null),
    sources,
    syncStatus: sources.length === 2 ? 'complete' : sources.length ? 'partial' : 'failed',
    sourceStatus,
    reviewedAt: newestDate(cached.reviewedAt, '2026-12-13'),
    reviewSources: [...new Set([...(cached.reviewSources ?? []), ...reviewSources])],
    papers: sources.length ? applyReviewedCorrections(mergePublications(cached.papers ?? [], rows(0), rows(1))) : cached.papers ?? [],
  }
}

async function main() {
  let cached = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
  const priorPath = process.env.PAPERS_PRIOR_CACHE
  if (priorPath && existsSync(priorPath)) {
    try {
      const prior = JSON.parse(readFileSync(priorPath, 'utf8'))
      if (!isValidCache(prior)) throw new Error('Invalid published cache')
      cached = restoreCache(cached, prior)
      console.log(`[papers] 已合并最近发布缓存: ${cached.papers.length} 篇`)
    } catch (error) {
      console.warn(`[papers] 发布缓存不可用，使用本地缓存: ${error.message}`)
    }
  }
  const results = await Promise.allSettled([fetchDBLP(), fetchS2()])
  if (results[1].status === 'fulfilled') await verifyPromotions(cached.papers ?? [], results[1].value)
  const out = buildSnapshot(cached, results, new Date().toISOString())
  for (const [name, status] of Object.entries(out.sourceStatus)) {
    console.log(`[papers] ${name}: ${status.status === 'ok' ? 'updated' : status.error}`)
  }
  if (!out.papers.length) throw new Error('No publications available from network or cache')
  // Write atomically so a cancelled sync cannot leave invalid JSON.
  writeFileSync(`${OUT}.tmp`, JSON.stringify(out, null, 2) + '\n')
  renameSync(`${OUT}.tmp`, OUT)
  console.log(`[papers] ${out.syncStatus}: ${out.papers.length} papers → src/data/publications.json`)
  if (out.syncStatus === 'partial') console.warn('::warning::Publications partially updated; see sourceStatus for unavailable sources.')
  if (out.syncStatus === 'failed' && strictSync) process.exitCode = 1
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => {
    console.error(`[papers] ${e.message}`)
    if (strictSync || !existsSync(OUT)) process.exitCode = 1
  })
}
