import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const json = name => JSON.parse(readFileSync(new URL(`../../src/data/${name}.json`, import.meta.url), 'utf8'))
const gallery = json('researchGallery')
const { papers } = json('publications')

test('each curated gallery entry has a unique address and points to exactly one paper', () => {
  const slugs = new Set()
  const matches = new Set()
  for (const entry of gallery) {
    assert.match(entry.slug, /^[a-z0-9-]+$/)
    assert(!slugs.has(entry.slug), entry.slug)
    slugs.add(entry.slug)
    const selected = papers.filter(p => p.title.toLowerCase().startsWith(entry.match.toLowerCase()))
    assert.equal(selected.length, 1, entry.name)
    assert(!matches.has(selected[0].title), entry.name)
    matches.add(selected[0].title)
  }
})

test('all curated figures, credits, sources and small previews are present', () => {
  const files = new Set()
  function image(src) {
    assert.match(src, /^\.\/research\/[a-z0-9-]+\.jpg$/)
    assert(!files.has(src), src)
    files.add(src)
    const file = readFileSync(new URL('../../public/' + src, import.meta.url))
    assert.equal(file.readUInt16BE(0), 0xffd8, src)
    assert.equal(file.readUInt16BE(file.length - 2), 0xffd9, src)
  }
  for (const entry of gallery) {
    image(entry.thumbnail)
    assert.ok(entry.figures.length >= 1, entry.slug)
    for (const figure of entry.figures) {
      image(figure.src)
      assert(figure.credit && figure.caption, figure.src)
      assert.match(figure.source, /^https:\/\/.+#(?:page=\d+|[a-z0-9.]+)$/i)
      if (figure.original) assert.match(figure.original, /^https:\/\//)
    }
  }
})
