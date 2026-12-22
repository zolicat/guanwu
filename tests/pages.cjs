'use strict'
// Install playwright-core or point NODE_PATH at its node_modules, then run node tests/pages.cjs.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { chromium } = require('playwright-core')

const assets = path.resolve(__dirname, '../assets')
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.txt':'text/plain', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2'}
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname
  const file = path.resolve(assets, '.' + name)
  if (name === '/favicon.ico') return res.writeHead(204).end()
  if (!file.startsWith(assets + path.sep) || !types[path.extname(file)]) return res.writeHead(404).end()
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end()
    res.writeHead(200, {'Content-Type': types[path.extname(file)]}).end(data)
  })
})

async function run(browser, origin, width, height) {
  const page = await browser.newPage({viewport:{width,height}, isMobile:true, hasTouch:true,
    timezoneId: width === 384 ? 'America/Los_Angeles' : 'Asia/Shanghai'})
  const errors = []
  page.setDefaultTimeout(4000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    errors.push('Unexpected outbound request')
    return route.abort()
  })
  const $ = s => page.locator(s)
  const act = id => $(['learn','today','explore','saved'].includes(id)
      ? '#dock [data-act="' + id + '"]'
      : '[data-act="' + id + '"]')
  const tap = async id => {
    const target = act(id)
    await target.evaluate(el=>el.scrollIntoView({block:'center', inline:'center'}))
    await target.tap()
  }
  const fit = async label => {
    const overflow = await page.evaluate(() => {
      const roots = [document.documentElement, ...document.querySelectorAll('#bar, #dock, #page, dialog[open]')]
      return roots.filter(e=>e.scrollWidth > e.clientWidth + 1).map(e=>[e.id||'document',e.scrollWidth,e.clientWidth])
    })
    assert.deepEqual(overflow, [], width + 'px ' + label + ' ' + JSON.stringify(overflow))
    assert.deepEqual(errors, [])
  }
  const checkImages = async () => {
    const broken = await page.evaluate(async () => {
      const images = [...document.querySelectorAll('#page img')]
      return (await Promise.all(images.map(async img => {
        img.loading = 'eager'
        try { await img.decode(); return null } catch { return img.src }
      }))).filter(Boolean)
    })
    assert.deepEqual(broken,[])
  }
  try {
    // Two local calendar dates across the March DST change, followed by a complete Sunday cycle.
    const date = n => new Date(Date.UTC(2025, 2, 8+n, 12))
    await page.clock.setFixedTime(date(0))
    await page.goto(origin + '/index.html')
    await page.evaluate(()=>document.fonts.ready)
    const {art,lessons,styles,masters,weeks} = await page.evaluate(()=>({
      art:ART, lessons:LEARN.lessons, styles:LEARN.styles, masters:LEARN.masters, weeks:ISSUES.length
    }))
    assert.equal(await $('.heroInfo h1').innerText(), art[0].title)
    assert.equal(await $('#dock button').count(),5)
    await fit('today')
    await tap('previous')
    assert.equal(await $('.heroInfo h1').innerText(),art.at(-1).title)
    await tap('next')
    await tap('zoom:wave')
    await $('#modal button[data-act="magnify"]').tap()
    assert.ok(await $('.zoomStage img.enlarged').isVisible())
    assert.ok(await $('.zoomStage').evaluate(el=>el.scrollWidth>el.clientWidth))
    assert.equal(await page.evaluate(()=>gwBack()),true)
    assert.equal(await $('#modal').isVisible(),false)
    await tap('article:wave')
    assert.ok((await $('.reading').innerText()).includes(art[0].analysis[2]))
    assert.equal(await $('.reading a').getAttribute('href'),art[0].source)
    await fit('article')
    await tap('article:lesson-scale')
    await tap('studio:arches')
    await page.waitForSelector('#foundColors button')
    assert.equal(await $('#imTitle').innerText(),art.find(a=>a.id==='arches').title)
    await tap('back')
    await tap('back')
    await tap('pin:wave')
    await tap('note:wave')
    await $('#markTitle').fill('海与山')
    await $('#tags').fill('浪、构图，浪')
    const memo='角度 <30° & 斜线\n'+'长笔记'.repeat(80)
    await $('#memo').fill(memo)
    await fit('note')
    await tap('write:wave')
    assert.equal(await $('#page .noteCopy').innerText(),memo)
    await tap('back')
    await $('.week[data-act="week"]').tap()
    await $('.old summary').tap()
    assert.equal(await $('.week').count(),weeks)
    await tap('classic:0')
    const firstWeek=await $('.reading h1').innerText()
    assert.equal(await $('.week').count(),weeks)
    assert.equal(new Set([firstWeek, ...await $('.week h2').allInnerTexts()]).size,weeks)
    await checkImages()
    await fit('weekly')
    await tap('classic:1')
    assert.notEqual(await $('.reading h1').innerText(),firstWeek)
    await tap('back')
    assert.equal(await $('.reading h1').innerText(),firstWeek)
    await tap('explore')
    for (const [group,list] of [['arts',art],['styles',styles],['masters',masters]]) {
      await tap('group:'+group)
      assert.equal(await $('.shelf .tile').count(),list.length)
      await fit(group)
      await checkImages()
      await tap('filter:1')
      assert.equal(await $('.tile').count(),list.filter(x=>(x.category||x.area)===(list[0].category||list[0].area)).length)
      await tap('article:'+list[0].id)
      assert.equal(await $('.reading h1').innerText(),list[0].title)
      await tap('back')
      assert.equal(await $('.filters .selected').getAttribute('data-act'),'filter:1')
    }
    await tap('search')
    await $('#query').fill('xyz-no-result')
    assert.equal(await $('#found .listItem').count(),0)
    await $('#query').fill('葛饰北斋')
    assert.equal(await $('#found .listItem').count(),2)
    await fit('search')
    await tap('article:fuji')
    await tap('pin:fuji')
    await tap('back')
    assert.equal(await $('#query').inputValue(),'葛饰北斋')
    await tap('saved')
    assert.equal(await $('.shelf .tile').count(),2)
    assert.equal(await $('.filters button').count(),3)
    await tap('filter:1')
    assert.equal(await $('.shelf .tile').count(),1)
    assert.equal(await $('.shelf h3').innerText(),'海与山')
    await fit('saved')
    await tap('board')
    assert.equal(await $('.board .tile').count(),1)
    await tap('board')
    await tap('learn')
    assert.equal(await $('.bookList .listItem').count(),lessons.length)
    await checkImages()
    await fit('learn')
    await tap('lighting')
    await $('.li-save').tap()
    await $('[data-setup="0"]').tap()
    await $('.li-compare').tap()
    assert.equal(await $('.li-stage figure').count(),2)
    for (const scene of ['room','film','print']) {
      await $('[data-mode="'+scene+'"]').tap()
      await fit('lighting-'+scene)
    }
    await tap('back')
    const lesson=lessons[0], correct=lesson.quiz.correct
    await $('.bookList .listItem').first().tap()
    await tap('answer:'+((correct+1)%lesson.quiz.options.length))
    assert.match(await $('#feedback').innerText(),/再观察/)
    await tap('answer:'+correct)
    assert.match(await $('#feedback').innerText(),/答对/)
    await fit('quiz')
    await tap('practice:0')
    assert.ok(await $('.lab-landscape').isVisible())
    await tap('back')
    await tap('back')
    assert.match(await $('.topline').innerText(),/答对 1 /)
    await tap('settings')
    await tap('theme')
    assert.ok(await $('html.dark').count())
    await fit('settings')
    await tap('licenses')
    await $('#modal[open]').waitFor()
    assert.match(await $('#modal').innerText(),/SIL OPEN FONT LICENSE/i)
    assert.match(await $('#modal').innerText(),/MIT License/i)
    await fit('licenses')
    await tap('close')
    await page.reload()
    assert.ok(await $('html.dark').count())
    await tap('learn')
    assert.match(await $('.topline').innerText(),/答对 1 /)
    await tap('saved')
    assert.equal(await $('.shelf .tile').count(),2)
    assert.ok((await $('.shelf').innerText()).includes(memo))
    for (const id of ['wave','fuji']) {
      await tap('note:'+id)
      await tap('remove:'+id)
      await tap('delete:'+id)
    }
    assert.ok(await $('#page .empty').isVisible())
    await fit('empty')
    await tap('today')
    const weeklyTitle = () => $('.week b').innerText()
    const offline = await weeklyTitle()
    const changeDate = async n => {
      await page.clock.setFixedTime(date(n))
      await page.evaluate(()=>window.refreshDate())
      assert.equal(await $('.heroInfo h1').innerText(), art[n % art.length].title)
    }
    await changeDate(1)
    assert.equal(await weeklyTitle(),offline)
    await changeDate(7*weeks)
    assert.equal(await weeklyTitle(),offline)
    await fit('calendar')
    await tap('zoom:'+art[(7*weeks)%art.length].id)
    await page.clock.setFixedTime(date(7*weeks+1))
    await page.evaluate(()=>window.refreshDate())
    assert.equal(await $('#modal').isVisible(),true)
    await tap('close')
    const nextTitle=art[(7*weeks+1)%art.length].title
    await page.waitForFunction(title=>document.querySelector('.heroInfo h1')?.innerText===title,nextTitle,{timeout:1000})
    await require('./studio.cjs')(page)
    await require('./live.cjs')(page,fit)
    assert.deepEqual(errors,[])
    console.log(width + 'x' + height + ' pages and studio passed')
  } finally {await page.close()}
}

async function main() {
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+server.address().port
  let browser
  try {
    browser=await chromium.launch(process.env.CHROMIUM_PATH
      ? {executablePath:process.env.CHROMIUM_PATH}
      : fs.existsSync(chromium.executablePath()) ? {channel:'chromium'} : {channel:'chrome'})
    const runs=await Promise.allSettled([[320,640],[384,832],[800,600]].map(([w,h])=>run(browser,origin,w,h)))
    for(const result of runs)if(result.status==='rejected'){
      process.exitCode=1
      console.error(result.reason)
    }
  } finally {
    if(browser)await browser.close()
    server.close()
  }
}
main().catch(error=>{console.error(error);process.exitCode=1})
