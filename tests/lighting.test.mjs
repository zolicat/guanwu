import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.window={}
await import('../assets/content.js')
await import('../assets/light.js')
const {valid,scene,setups}=globalThis.LightLab

test('each lighting track has lessons with a quiz, a study and an exercise',()=>{
  for(const key of Object.keys(setups)){
    const list=window.LEARN.lessons.filter(x=>x.stage===key)
    assert.ok(list.length>=1)
    for(const lesson of list) assert.ok(lesson.area==='光影' && lesson.quiz.why && lesson.source && lesson.task)
  }
})
test('two scenes coexist without sharing definitions and respond to every dial',()=>{
  for (const key of Object.keys(setups)){
    const values=setups[key][3]
    assert.ok(valid(values))
    const a=scene(key,values,'ref'), b=scene(key,values,'cur')
    assert.ok(!a.includes('#cur') && !b.includes('#ref') && !b.includes('NaN'))
    for(let i=0;i<5;i++){
      const v=[...values];v[i]=i===3?6000:12
      assert.notEqual(scene(key,v,'ref'),a)
    }
  }
})
test('invalid saved settings do not get rendered',()=>{
  for(const bad of [null, [], ['<b>',2,3,3500,0],[0,12,40,0,0],[0,0,25,4300,102]]) assert.equal(valid(bad),false)
})
