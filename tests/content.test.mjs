import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
globalThis.window = {}
for (const name of ['weekly','artworks','content']) await import('../assets/'+name+'.js')
const {ART,ISSUES,LEARN}=window
test('All entries have unique keys, a local image and an observation exercise',()=>{
  const catalog=[...ART,...Object.values(LEARN).flat()]
  assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length)
  for (const x of catalog) {
    assert.match(x.id,/^[a-z0-9-]+$/)
    assert.ok(fs.statSync(new URL('../assets/'+x.img, import.meta.url)).size>150)
    assert.ok((x.analysis||x.body).length>=2&&x.task)
    if (x.source)assert.equal(new URL(x.source).protocol,'https:')
  }
})
test('Art credits, colour bars, course answers and weekly issues are complete',()=>{
  for(const x of ART){
    assert.match(x.credit,/CC0/)
    assert.ok(x.colors.length>=3 && x.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c)))
  }
  for (const {quiz:q} of LEARN.lessons) assert.ok(q.why && q.options[q.correct])
  assert.equal(ISSUES.length,8)
  for(const issue of ISSUES)assert.equal(new URL(issue[5]).protocol,'https:')
})
