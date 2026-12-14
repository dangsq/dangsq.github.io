import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSnapshot, mergePublications, restoreCache, isValidCache, verifiedPublication } from '../fetch-papers.mjs'

const oldTime = '2026-09-01T16:14:21.041Z'
const now = '2026-11-10T01:00:00.000Z'
const cachedPaper = { title: 'A published paper', authors: ['Author 0001'], venue: 'AAAI', year: 2026, stamp: 'AAAI 2026', abstract: 'Saved abstract.', citationCount: 5, url: 'https://doi.org/10.1234/formal' }
const cached = { fetchedAt: oldTime, sources: ['DBLP', 'Semantic Scholar'], papers: [cachedPaper] }
const failure = { status: 'rejected', reason: new Error('Bot challenge') }
const success = rows => ({ status: 'fulfilled', value: rows })

test('a partial S2 update imports new work without downgrading published metadata', () => {
  const s2 = [
    { ...cachedPaper, venue: 'arXiv.org', year: 2025, abstract: null, citationCount: null, authors: ['Wrong spelling'] },
    { title: 'New paper', authors: ['Researcher'], venue: '', year: 2026, abstract: 'New abstract.', arxiv: '2611.07377', citationCount: 0 },
  ]
  const out = buildSnapshot(cached, [failure, success(s2)], now)
  assert.equal(out.syncStatus, 'partial')
  assert.equal(out.papers.length, 2)
  assert.equal(out.fetchedAt, now)
  assert.equal(out.lastFullSyncAt, oldTime)
  assert.equal(out.sourceStatus.DBLP.lastSuccessAt, oldTime)
  const preserved = out.papers.find(p => p.title === cachedPaper.title)
  assert.equal(preserved.venue, 'AAAI')
  assert.equal(preserved.year, 2026)
  assert.equal(preserved.citationCount, 5)
  assert.equal(preserved.abstract, cachedPaper.abstract)
  assert.deepEqual(preserved.authors, ['Author'])
})

test('DBLP-only update keeps cached abstracts, citations and S2-only records', () => {
  const out = buildSnapshot(cached, [success([{ ...cachedPaper, abstract: null, citationCount: null, type: 'Conference and Workshop Papers' }]), failure], now)
  assert.equal(out.papers[0].abstract, cachedPaper.abstract)
  assert.equal(out.papers[0].citationCount, cachedPaper.citationCount)
  assert.equal(out.syncStatus, 'partial')
})

test('no sources (including empty responses) preserve papers and successful timestamp', () => {
  for (const result of [failure, success([])]) {
    const out = buildSnapshot(cached, [result, result], now)
    assert.equal(out.syncStatus, 'failed')
    assert.equal(out.fetchedAt, oldTime)
    assert.equal(out.lastAttemptAt, now)
    assert.deepEqual(out.papers, cached.papers)
  }
})

test('reviewed preprint alias merges but unrelated similar titles remain separate', () => {
  const formal = { ...cachedPaper, title: 'Designed to Spread: A Generative Approach to Enhance Information Diffusion' }
  const papers = mergePublications([formal], [], [
    { ...formal, title: 'Designed to Spread: Generative Approaches to Enhance Information Diffusion', citationCount: 9 },
    { ...formal, title: 'Designed to Spread: A Generative Approach to Enhance Other Diffusion', citationCount: 1 },
  ])
  assert.equal(papers.length, 2)
  assert.equal(papers.find(p => p.title === formal.title).citationCount, 9)
})

test('a published cache survives the next independent CI checkout and a source outage', () => {
  const freshPaper = { ...cachedPaper, title: 'New S2-only paper', venue: 'arXiv.org', arxiv: '2612.00001' }
  const previousDeploy = buildSnapshot(cached, [failure, success([freshPaper])], '2026-12-14T00:00:00Z')
  const restored = restoreCache(cached, previousDeploy)
  const nextDeploy = buildSnapshot(restored, [success([{ ...cachedPaper, type: 'Conference and Workshop Papers' }]), failure], '2026-12-21T00:00:00Z')
  assert.equal(nextDeploy.papers.length, 2)
  assert.ok(nextDeploy.papers.some(p => p.title === freshPaper.title))
  assert.equal(nextDeploy.sourceStatus['Semantic Scholar'].lastSuccessAt, previousDeploy.fetchedAt)
})

test('restore respects a newer local review and retains remote-only papers', () => {
  const local = { ...cached, reviewedAt: '2026-12-13', papers: [{ ...cachedPaper, authors: ['Corrected local spelling'] }] }
  const published = { ...cached, fetchedAt: '2026-12-07T00:00:00Z', papers: [cachedPaper, { ...cachedPaper, title: 'Remote-only paper' }] }
  const restored = restoreCache(local, published)
  assert.equal(restored.papers.length, 2)
  assert.deepEqual(restored.papers.find(p => p.title === cachedPaper.title).authors, ['Corrected local spelling'])
  assert.equal(restored.fetchedAt, published.fetchedAt)
  assert.equal(restored.reviewedAt, local.reviewedAt)
  assert.strictEqual(restoreCache(local, { papers: [{ title: 'Invalid' }] }), local)
  assert.equal(isValidCache({ papers: [] }), false)
})

const preprint = { ...cachedPaper, authors: ['Shengqi Dang'], venue: 'arXiv.org', stamp: 'arXiv 2025', year: 2025, url: 'https://arxiv.org/abs/2501.00001' }
const candidate = { ...preprint, venue: 'ACM CHI', doi: '10.1145/verified-example' }
const crossref = {
  DOI: candidate.doi, type: 'proceedings-article', title: [candidate.title],
  author: [{ given: 'Shengqi', family: 'Dang' }],
  'container-title': ['ACM CHI'], published: { 'date-parts': [[2026, 4, 20]] },
}

test('verified publisher metadata promotes a preprint and future preprint data cannot downgrade it', () => {
  const publication = verifiedPublication(candidate, crossref)
  assert.equal(publication.year, 2026)
  const [promoted] = mergePublications([preprint], [], [{ ...candidate, verifiedPublication: publication }])
  assert.equal(promoted.venue, 'ACM CHI')
  assert.equal(promoted.year, 2026)
  assert.equal(promoted.url, `https://doi.org/${candidate.doi}`)
  assert.equal(promoted.stamp, 'CHI 2026')
  const [again] = mergePublications([promoted], [], [{ ...preprint, citationCount: 10 }])
  assert.equal(again.venue, promoted.venue)
  assert.equal(again.url, promoted.url)
  assert.equal(again.citationCount, 10)
})

test('an unrelated DOI, author, preprint DOI or missing publication date cannot promote a paper', () => {
  for (const record of [
    { ...crossref, DOI: '10.1145/different' },
    { ...crossref, title: ['An unrelated paper'] },
    { ...crossref, author: [{ given: 'Someone', family: 'Else' }] },
    { ...crossref, published: undefined },
  ]) assert.equal(verifiedPublication(candidate, record), null)
  assert.equal(verifiedPublication({ ...candidate, doi: '10.48550/arXiv.2501.00001' }, crossref), null)
  const [unchanged] = mergePublications([preprint], [], [candidate])
  assert.equal(unchanged.venue, preprint.venue)
  assert.equal(unchanged.url, preprint.url)
})
