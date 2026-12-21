import test from 'node:test'
import assert from 'node:assert/strict'
import lab from '../assets/labs.js'

const {HOME,limits,validRoom,distances,cue,camera,colorScore,placeScore,exercises,poster}=lab

test('Both room projections recover the original pointer position',()=>{
  for(const top of [0,1]) {
    const {p,inverse}=camera(top,1000,848)
    for(const [x,y,z] of [[0,0,2.7],[5.6,4.2,0],[HOME.u,HOME.v,.40],[HOME.x,HOME.y,.83]]) {
      const [a,b]=p([x,y,z])
      assert.ok(a>=0 && a<=1000 && b>=0 && b<=848)
      const [u,v]=inverse(a,b,z)
      assert.ok(Math.hypot(x-u,y-v)<1e-9)
    }
  }
})

test('Moving to the edges of every slider maintains furniture clearance',()=>{
  for(const x of limits(HOME).x) for(const u of limits(HOME).u) {
    for(let cm=8;cm<=122;cm++) {
      const s={...HOME,x,u,y:cm/100}
      for(const v of limits(s).v) {
        const room={...s,v}
        assert.ok(validRoom(room))
        const [seat,chair,front]=distances(room)
        assert.ok(seat>=4 && chair>=8 && front>=20)
        for(const y of limits(room).y)assert.ok(validRoom({...room,y}))
      }
    }
  }
})

test('Bad saved data and overlapping pieces are rejected',()=>{
  assert.equal(validRoom(HOME),true)
  for(const room of [null,false,{},[1,2],{...HOME,y:1},{...HOME,light:3},
    {...HOME,x:'2.2'},{...HOME,u:Infinity},{...HOME,v:{toString:0}},{...HOME,material:-1}]) {
    assert.equal(validRoom(room),false)
  }
})

test('Feedback follows actual centimetre readings, including off-centre placements',()=>{
  assert.deepEqual(distances(HOME),[71,83,139])
  assert.match(cue(HOME),/探身/)
  assert.match(cue({...HOME,v:1.74}),/起身/)
  assert.match(cue({...HOME,v:3.18}),/通道/)
  assert.match(cue({...HOME,u:2.2}),/单椅与茶几/)
  assert.match(cue({...HOME,v:2.10,u:3.61}),/对齐/)
  assert.match(cue({...HOME,v:2.10}),/布局达标/)
  assert.ok(distances({...HOME,u:4.73})[0]>distances(HOME)[0])
})

test('Hue scoring wraps at 360 and scores stay within bounds',()=>{
  const target=[359,60,54]
  assert.equal(colorScore(target,target),100)
  assert.equal(colorScore(target,[1,60,54]),99)
  assert.ok(colorScore(target,[10,60,54])>colorScore(target,[120,60,54]))
  assert.equal(colorScore(target,[179,0,0]),0)
})

test('All thirds intersections can score 100 with a whole-percentage slider',()=>{
  for(const x of [1/3,2/3])for(const y of [1/3,2/3]) {
    const target=[x,y]
    assert.equal(placeScore(target,target),100)
    assert.equal(placeScore(target.map(n=>Math.round(n*100)/100),target),100)
    assert.ok(placeScore([.5,.5],target)<100)
    assert.equal(placeScore([x<.5 ? .95 : .05,y<.5 ? .93 : .07],target),0)
  }
})

test('Each layout question has two distinct poster variants and an explanation',()=>{
  assert.equal(exercises.length,6)
  exercises.forEach(([title,question,explanation],i)=>{
    assert.ok(title && question && explanation)
    assert.notEqual(poster(i,true,0),poster(i,false,0))
    assert.match(poster(i,true,1),/data-choice="1"/)
  })
})
