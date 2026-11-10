import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSnapshot, mergePublications } from '../fetch-papers.mjs'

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
