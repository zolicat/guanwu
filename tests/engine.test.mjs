import test from 'node:test'
import assert from 'node:assert/strict'
import '../assets/engine.js'
const E=globalThis.Engine
test('Issue changes on local Sunday, including across year boundaries',()=>{
 for(const s of ['2026-12-26','2026-12-27','2027-01-02','2027-01-03','2028-02-29']){
   const d=E.day(new Date(s+'T23:59:59'))
   assert.equal(E.date(d),s)
   assert.ok(d>=E.sunday(d)&&d-E.sunday(d)<7)
   assert.equal(new Date(E.sunday(d)*86400000).getUTCDay(),0)
 }
 assert.equal(E.date(E.sunday(E.day(new Date(2027,0,2)))),'2026-12-27')
 assert.equal(E.mod(-1,16),15)
})
test('Round-trip colour conversions and contrast',()=>{
 for(const c of ['#000000','#FFFFFF','#C24F1F','#50ABCD','#222222','#0000FF']){
   assert.equal(E.fromHsl(...E.hsl(c)),c)
   for(const mode of ['adjacent','opposite','split','tone'])assert.equal(E.palette(c,mode)[2],c)
 }
 assert.equal(E.ratio('#FFFFFF','#000000'),21)
})
test('Flat image has no artificial focal point',()=>{
 const a=E.analyze(new Uint8ClampedArray(4*6).fill(255),2,3)
 assert.equal(a.center,null)
 assert.deepEqual(a.swatches,[{color:'#FFFFFF',area:1}])
 assert.equal(a.tones[8],6)
})
test('Colour shares reflect area, local contrast follows edges',()=>{
 const v=E.analyze([0,0,0,255,0,0,0,255,0,0,0,255,255,255,255,255],4,1)
 assert.equal(v.swatches[0].area,.75)
 assert.ok(v.center[0]>.7)
})
