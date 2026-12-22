(function () {
  'use strict'
  const $=s=>document.querySelector(s), page=$('#page'), dialog=$('#modal')
  const E=Engine, {lessons,styles,masters}=LEARN
  const all=[...ART,...lessons,...styles,...masters]
  const day=()=>E.day(new Date()), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  let today=day(), message, cleanup, route={name:'today'}, trail=[], preview=0
  let state={first:today,saved:{},passed:{},dark:false,order:0}
  try{Object.assign(state,JSON.parse(localStorage.getItem('guanwu')))}catch{}
  const save=()=>{
    try{localStorage.setItem('guanwu',JSON.stringify(state));return true}
    catch{toast('存储空间不足，未能保存');return false}
  }
  function theme(){
    document.documentElement.classList.toggle('dark',state.dark)
    window.Device?.theme(state.dark)
  }
  function toast(s){
    const t=$('#toast'); t.textContent=s;t.classList.add('show')
    clearTimeout(message); message=setTimeout(()=>t.classList.remove('show'),2400)
  }
  const icon=(name,size=21)=>`<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='bookmark-filled'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||''}</svg>`
  const btn=(action,label,ic,cls='iconbtn')=>`<button class="${cls}" data-act="${action}" aria-label="${label}" title="${label}">${icon(ic)}</button>`
  const tabs={today:['今日','sun'],explore:['探索','compass'],learn:['学堂','book-2'],lab:['工坊','tools'],saved:['收藏','bookmark']}
  let news
  const heads={lighting:'光影实验室',project:'作品图集',compare:'作品对比',classic:'典藏选编',article:'设计笔记',search:'搜索',week:'本周设计',settings:'设置',practice:'审美训练',space:'空间实验室',studio:'图片赏析',color:'色彩实验室'}
  const book=id=>all.find(x=>x.id===id)||news?.read(id)||state.saved[id]
  const mark=id=>btn(`pin:${id}`,state.saved[id]?'编辑收藏':'收藏',state.saved[id]?'bookmark-filled':'bookmark',`circlebtn ${state.saved[id]?'accent':''}`)
  const task=t=>`<div class="task"><b>动手试试</b><p>${t}</p></div>`
  const meta=x=>x.maker?[x.maker,x.date].join(' · '):x.sub
  const strip=x=>`<button class="colors" data-act="color:${x.id}" aria-label="打开作品配色">${x.colors.map(c=>`<i style="background:${c}"></i>`).join('')}</button>`
  const tile=x=>`<button class="tile" data-act="article:${x.id}"><img loading="lazy" src="${x.img}" alt=""><h3>${esc(x.title)}</h3><div class="small">${esc(meta(x))}</div></button>`
  const section=(name,link='',text='全部')=>`<div class="sectionTop"><h2>${name}</h2>${link?`<button class="inline" data-act="${link}">${text} ${icon('arrow-right',17)}</button>`:''}</div>`
  const row=(x,sub)=>`<button class="listItem" data-act="article:${x.id}"><img src="${x.img}" loading="lazy" alt=""><div class="grow"><div class="kicker">${sub||x.category||x.area}</div><h3>${esc(x.title)}</h3><div class="small">${esc(x.description||meta(x))}</div></div>${icon(state.passed[x.id]?'check':'chevron-right',17)}</button>`
  const work=(t=today)=>ART[E.mod(t-state.first,ART.length)]
  function classic(){
    return ISSUES.map(([title,area],i)=>`<button class="week" data-act="classic:${i}"><div class="grow"><div class="kicker">${area} · 0${i+1}</div><h2>${title}</h2></div>${icon('chevron-right',17)}</button>`).join('')
  }
  function classicPage(){
    const i=Number(route.id)||0, [title,area,body,exercise,show,url]=ISSUES[i]
    const a=book(['arches','poster','circus','master-rams','marigold','style-modern','wave','daisy'][i])||ART[i]
    return `<article class="reading"><div class="kicker">${area} · 典藏选编</div><h1>${title}</h1>
    <p>${body}</p>${row(a,'对照作品')}${task(exercise)}
    <a class="inline" href="${url}">${icon('external-link',17)} 馆藏与展览档案 · ${show}</a>
    ${section('其他选编')}${classic()}</article>`
  }
  const picture=x=>`<button class="hero" data-act="zoom:${x.id}" aria-label="放大${esc(x.title)}"><img src="${x.img}" alt="${esc(x.title)}"><span class="zoom">${icon('maximize',17)}</span></button>`
  function home(){
    const a=work(today+preview)
    return `<div class="topline"><span class="kicker">${preview?'作品选读':'今日一作'} <span class="mono">/ ${String(ART.indexOf(a)+1).padStart(2,'0')}</span></span><time>${E.date(today).replaceAll('-',' . ')}</time></div>
      <div class="spread"><div>${picture(a)}${strip(a)}</div><div class="heroInfo">
      <div class="row"><div class="grow"><h1>${a.title}</h1><div class="muted">${meta(a)}</div></div>${mark(a.id)}</div>
      <p class="hook">${a.hook}</p><div class="tools"><button class="primary" data-act="article:${a.id}">拆解作品 ${icon('arrow-right',18)}</button><div class="inline">${btn('previous','上一件','chevron-left','circlebtn')}${btn('next','下一件','chevron-right','circlebtn')}</div></div></div></div>
      ${news.homeWeek()}${news.recommended()}
      ${section('设计学堂','learn')}<div class="rail">${[lessons.find(x=>x.stage),...lessons.slice(0,5)].map(tile).join('')}</div>
      ${section('风格图鉴','explore:styles')}<div class="rail">${styles.slice(0,7).map(tile).join('')}</div>`
  }
  function filters(items,current,act='filter'){
    return `<div class="filters">${items.map((label,i)=>`<button data-act="${act}:${i}" class="${current===i?'selected':''}">${esc(label)}</button>`).join('')}</div>`
  }
  const lightEntry=`<button class="li-entry" data-act="lighting"><img src="plates/lesson-layers.svg" alt=""><div class="grow"><strong>光影与灯光设计</strong><span class="small">室内、电影、杂志 · 动手布光</span></div>${icon('arrow-right',17)}</button>`
  function catalog(){
    const course=route.name==='learn', kind=route.id||'online'
    const groups=`<div class="groups libraryGroups">${['online','arts','styles','masters'].map((k,i)=>`<button data-act="group:${k}" class="${k===kind?'chosen':''}">${['在线','馆藏','风格','大师'][i]}</button>`).join('')}</div>`
    if(!course&&kind==='online')return groups+news.discover(route)
    const list=course?lessons:({arts:ART,styles,masters})[kind]
    const options=['全部',...new Set(list.map(x=>x.area||x.category))]
    const f=route.f||0
    const subset=list.filter(x=>!f||options[f]===(x.area||x.category))
    const count=lessons.filter(x=>state.passed[x.id]).length
    return (course?`<div class="topline"><span class="kicker">设计入门 · 答对 ${count} / ${lessons.length} 课</span>
      <button class="subtle inline" data-act="article:${(lessons.find(x=>!state.passed[x.id])||lessons[0]).id}">${count===lessons.length?'复习':count?'继续学习':'开始学习'} ${icon('arrow-right',17)}</button></div>`:
      groups)+(course ? lightEntry : '')+filters(options,f)+
      (course?`<div class="bookList">${subset.map(x=>row(x,`${String(lessons.indexOf(x)+1).padStart(2,'0')} / ${x.area}`)).join('')}</div>`:
      `<div class="grid shelf">${subset.map(tile).join('')}</div>`)
  }
  const companion={
    wave:'scale',poster:'hierarchy',tapestry:'route',mist:'space',valley:'depth',arches:'frame',
    apples:'weight',rain:'depth',circus:'light',marigold:'group',pitcher:'light',teapot:'contrast',
    orchard:'frame',door:'route',cypress:'weight',daisy:'group',fuji:'contrast',mirror:'accent',
    lagoon:'scale',harvest:'accent'
  }
  const assignments={
    weight:'practice:0',space:'practice:0',type:'practice:2',hierarchy:'practice:2',
    group:'practice:2',contrast:'practice:1',accent:'color:fuji',depth:'studio:valley',
    light:'space',route:'space',scale:'studio:arches',frame:'studio:mist'
  }
  function article(x){
    const q=x.quiz, ix=route.answer??(state.passed[x.id]?q?.correct:undefined)
    const subject=companion[x.id]||x.id.replace(/^lesson-/,'')
    const action=x.stage?'lighting:'+x.stage:assignments[subject]
    const exercise=action&&({lighting:'打开光影实验室',practice:'做一道练习',space:'试摆房间',studio:'对照原作',color:'试配颜色'})[action.split(':')[0]]
    const series=x.analysis?ART:q?lessons:styles.includes(x)?styles:masters
    const next=series[(series.indexOf(x)+1)%series.length]
    return `<article class="reading"><figure>${picture(x)}${x.colors?strip(x):''}<figcaption>${[x.medium,x.credit].filter(Boolean).join(' · ')}</figcaption></figure>
      <div class="kicker">${x.category||x.area}${state.passed[x.id]?' · 已通过':''}</div>
      <div class="row"><h1 class="grow">${x.title}</h1>${mark(x.id)}</div><div class="muted">${meta(x)}</div>
      <p><b>${x.hook||x.description}</b></p>${(x.analysis||x.body).map(t=>`<p>${t}</p>`).join('')}
      ${x.colors?`<button class="minor" data-act="studio:${x.id}">${icon('photo-scan')}分析构图与配色</button>`:''}
      ${task(x.task)}${q?`<h3>${q.q}</h3><div class="answers">${q.options.map((v,i)=>`<button data-act="answer:${i}" class="${ix===i?'good':''}">${v}</button>`).join('')}</div>
      <p id="feedback" aria-live="polite">${ix===undefined?'':ix===q.correct?'答对了。'+q.why:'再观察一下图中的关系，试试其他选项。'}</p>`:''}
      ${state.saved[x.id]?.note?`<p class="noteCopy">${esc(state.saved[x.id].note)}</p>`:''}
      <div class="actions"><button class="minor" data-act="note:${x.id}">${icon('pencil',18)}记笔记</button>${x.source?`<a class="small inline" href="${x.source}">原始资料 ${icon('external-link',16)}</a>`:''}</div>
      ${companion[x.id]?section('相关课程')+row(book('lesson-'+subject)):''}
      ${exercise?`<button class="primary" style="margin-top:20px" data-act="${action}">${exercise} ${icon('arrow-right',17)}</button>`:''}
      ${section('接着看')}${row(next)}</article>`
  }
  function lab(){
    const items=[['lighting','光影实验室','室内、电影、杂志 · 布光对照',lessons.find(x=>x.stage)],['studio','图片赏析','读图、取色和 AI 点评',ART[0]],['color','色彩实验室','取色、调和配色与文字对比',ART[1]],['space','空间实验室','移动家具，改变光线与材质',lessons.find(x=>x.area==='室内')],['practice','审美训练','构图平衡、辨色、版式判断',lessons[0]]]
    return `<div class="topline"><span class="kicker">观察与练习</span><span class="mono small">0${items.length}</span></div><div class="toolList">${items.map(([k,t,s,x])=>`<button data-act="${k}" class="toolItem"><img src="${(x||ART[2]).img}" alt=""><div class="grow"><h3>${t}</h3><div class="small">${s}</div></div>${icon('chevron-right',17)}</button>`).join('')}</div>`
  }

  // Only the index, notes and tags go in localStorage. Photo data stays in IndexedDB.
  function photos(op,id,data){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('guanwu-photos',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('photos')
      req.onerror=()=>reject(req.error)
      req.onsuccess=()=>{
        const db=req.result, tx=db.transaction('photos',op==='get'?'readonly':'readwrite')
        const obj=tx.objectStore('photos'), r=op==='put'?obj.put(data,id):obj[op](id)
        tx.oncomplete=()=>{db.close();resolve(r.result)}
        tx.onabort=()=>{db.close();reject(tx.error)}
      }
    })
  }
  function show(content,cls=''){
    dialog.className=cls
    dialog.innerHTML=content
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function pin(id,details={}){
    const previous=state.saved[id]
    state.saved[id]={id,order:++state.order,...previous,...details}
    if(save()){ toast('已放入收藏'); return true }
    if(previous)state.saved[id]=previous
    else delete state.saved[id]
    return false
  }
  async function saveImage(id,img,title,review,colors){
    try{
      await photos('put',id,{img,review})
      if(pin(id,{title:state.saved[id]?.title||title,colors,sub:'图片赏析'}))return id
      if(!state.saved[id])await photos('delete',id)
    }catch{toast('图片保存失败，请检查可用空间')}
  }
  function note(id){
    const s=state.saved[id]||{}
    show(`<div class="tools"><h2>编辑收藏</h2>${btn('close','关闭','x')}</div>
       <label class="block" for="markTitle">名称</label><input id="markTitle" class="field" maxlength="60" value="${esc(s.title||book(id).title)}">
       <label class="block" for="tags">标签 · 以逗号或空格分隔</label><input id="tags" maxlength="120" class="field" value="${esc((s.tags||[]).join(' '))}" placeholder="如 平面、构图">
       <label class="block" for="memo">我的观察</label><textarea id="memo" maxlength="2000" placeholder="写下最吸引你的细节">${esc(s.note)}</textarea>
       <div class="tools" style="margin-top:15px">${s.id?btn(`remove:${id}`,'移除收藏','trash'):'<span></span>'}<button class="primary" data-act="write:${id}">保存笔记</button></div>`)
  }
  function saved(){
    const items=Object.values(state.saved).sort((a,b)=>b.order-a.order)
    if(!items.length)return `<div class="empty">${icon('bookmarks',46)}<h2>把喜欢的设计放在一起</h2><p>收藏作品、课程或自己的照片，按标签组成情绪板。</p><button data-act="explore" class="primary">浏览作品</button></div>`
    const tags=['全部',...new Set(items.flatMap(x=>x.tags||[]))]
    if(!tags[route.f])route.f=0
    const set=items.filter(x=>!route.f||x.tags?.includes(tags[route.f]))
    return `<div class="tools"><span class="kicker">${set.length} 件收藏</span><button class="inline subtle" data-act="board">${icon(route.board?'book-2':'layout-board',18)}${route.board?'查看笔记':'情绪板'}</button></div>
     ${filters(tags,route.f||0)}<div class="grid shelf ${route.board?'board':''}">${set.map(s=>{
       const x=book(s.id), pic=s.id.startsWith('photo-'), pal=s.id.startsWith('pal-')
       return `<div><button class="tile" style="width:100%" data-act="${pic?'studio':pal?'color':s.id.startsWith('net-')?'project':'article'}:${s.id}">
       ${pal?`<span class="paletteBlock">${s.colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>`:`<img alt="${esc(s.title||x.title)}" ${pic?`data-image="${s.id}"`:`src="${esc(x.img||'plates/lesson-type.svg')}" loading="lazy"`}>`}
       ${route.board?'':`<h3>${esc(s.title||x.title)}</h3>`}</button>${route.board?'':`<div class="tools"><div class="small">${esc(s.tags?.join(' · ')||x.area||x.category||x.sub)}</div>${btn('note:'+s.id,'编辑收藏','pencil')}</div><div class="noteCopy small">${esc(s.note)}</div>`}</div>`
     }).join('')}</div>`
  }
  function search(query){
    const q=query.trim().toLowerCase()
    const list=all.filter(x=>[x.title,x.area,x.category,x.maker,x.sub,x.description,x.hook,...(x.body||x.analysis||[])].some(v=>v?.toLowerCase().includes(q)))
    return news.netSearch(q)+section(q?`馆藏与学堂 · ${list.length} 项`:'从这里开始')+`<div class="bookList">${(q?list:[ART[0],styles[0],masters[0],lessons[1]]).map(x=>row(x)).join('')||'<p class="small">试试不同的作品名、设计师或领域。</p>'}</div>`
  }
  const aiButton=()=>window.GuanwuAI?.configured()?'管理百炼密钥':'配置百炼密钥'
  function settings(){
    return `<div class="reading"><div class="topline"><span>外观</span><button class="minor" data-act="theme">${icon(state.dark?'sun':'moon',18)}切换至${state.dark?'浅':'深'}色</button></div>
      ${news.settings()}<h2>图片与隐私</h2><p class="small">作品、课程和实验工具随应用提供。收藏的图片副本、笔记和学习记录仅保存在此设备。清除应用数据或卸载会一并移除。</p>
      <p class="small">AI 赏析可选用阿里云百炼（北京）。密钥由 Android 密钥库保护。每次发送前都需要确认，可能产生服务费用。原始资料链接在浏览器打开。</p>
      <button class="minor" data-act="config">${aiButton()}</button>
      <h2>关于观物</h2><p class="small">版本 2.1.0 · ${ART.length} 件开放馆藏、${lessons.length} 节课、${masters.length} 位设计师和 ${styles.length} 个风格条目。每日轮换作品，周刊持续归档，另附八篇典藏选编。</p>
      <p class="small">馆藏图片由大都会艺术博物馆开放获取，出处见各作品页。讲解与教学图由本应用编写制作。</p>
      <button class="minor" data-act="licenses">字体与图标许可</button></div>`
  }
  function go(name,id=''){
    if(dialog.open)dialog.close()
    if(tabs[name])trail=[]
    else {trail.push({...route,y:scrollY});if(trail.length>40)trail.shift()}
    route={name,id};render()
  }
  window.gwBack=()=>{
    if(dialog.open){dialog.close();return true}
    if(!trail.length&&route.name==='today')return false
    route=trail.pop()||{name:'today'}
    if(route.id?.startsWith('photo-')&&!state.saved[route.id])route={name:'saved'}
    render(route.y||0);return true
  }
  function render(y=0){
    if(cleanup)cleanup()
    cleanup=null
    const {name,id}=route
    const tab=trail[0]?.name||name
    const title=id&&name==='article'?(book(id).analysis?'作品拆解':book(id).quiz?'设计学堂':masters.includes(book(id))?'设计大师':'风格图鉴'):heads[name]
    $('#bar').innerHTML=`<div class="barin">${name==='today'?'<div class="brand"><i class="seal"></i><h1>观物</h1><small>GUANWU</small></div>':`${tabs[name]?'':btn('back','返回','arrow-left')}<strong>${tabs[name]?.[0]||title}</strong>`}
      ${name!=='search'?btn('search','搜索','search'):''}${name!=='settings'?btn('settings','设置','settings-2'):''}</div>`
    $('#dock').innerHTML=`<div class="dockin">${Object.entries(tabs).map(([key,[label,ic]])=>`<button data-act="${key}" class="${tab===key?'on':''}">${icon(ic,22)}${label}</button>`).join('')}</div>`
    const routes={today:home,week:()=>news.weekly(route),project:()=>news.details(route),compare:()=>news.compare(route),classic:classicPage,learn:catalog,explore:catalog,article:()=>article(book(id)),saved,lab,settings,
      search:()=>`<input id="query" class="field" type="search" placeholder="作品、风格、设计师或课程" value="${esc(route.q)}"><section id="found">${search(route.q||'')}</section>`}
    page.innerHTML=routes[name]?.()||'<div id="workspace"></div>'
    if(name==='lighting')cleanup=LightLab.mountLight($('#workspace'),id)
    if(name==='space'||name==='practice')cleanup=mountLab($('#workspace'),name,Number(id)||0)
    if(name==='studio'||name==='color')cleanup=mountStudio($('#workspace'),id,name)
    if(name==='saved')page.querySelectorAll('[data-image]').forEach(img=>photos('get',img.dataset.image).then(x=>{if(x) img.src=x.img}).catch(()=>toast('未能读取图片')))
    if(name==='search'){
      $('#query').oninput=e=>{route.q=e.target.value;$('#found').innerHTML=search(route.q);news.observe()}
      if(!route.q)$('#query').focus()
    }
    const current=page.querySelector('.filters .selected')
    if(current)current.parentElement.scrollLeft=Math.max(0,current.offsetLeft-120)
    news.bind()
    scrollTo(0,y)
  }
  window.refreshDate=()=>{
    if(day()===today||dialog.open)return
    today=day();preview=0
    if(route.name==='today'&&!dialog.open)render()
  }
  dialog.addEventListener('close',refreshDate)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDate()})
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-act]')
    if(!b)return
    const [op,id]=b.dataset.act.split(':')
    switch(op){
      case 'close':dialog.close();break
      case 'back':gwBack();break
      case 'config': window.GuanwuAI?.configure();break
      case 'theme':state.dark=!state.dark;theme();save();render(scrollY);break
      case 'licenses':
        try{
          const texts=await Promise.all(['Noto-OFL','Tabler-MIT'].map(k=>fetch(`vendor/${k}.txt`).then(r=>r.text())))
          show(`<div class="tools"><h3>开源许可</h3>${btn('close','关闭','x')}</div><div class="small noteCopy">${esc(texts.join('\n\n'))}</div>`)
        }catch{toast('许可文件暂时无法打开')}
        break
      case 'previous':case 'next': preview=E.mod(preview+(op==='next'?1:-1),ART.length); render();break
      case 'group':route.id=id;route.f=0;render();break
      case 'filter':route.f=+id;render();break
      case 'board':route.board=!route.board;render();break
      case 'answer':
        route.answer=+id
        if(book(route.id).quiz.correct===+id){state.passed[route.id]=true;save()}
        render(scrollY);$('#feedback').scrollIntoView({block:'center'});break
      case 'zoom':show(`<div class="tools">${btn('close','返回','x')}<b>${book(id).title}</b>${btn('magnify','缩放','zoom-in')}</div><div class="zoomStage"><img src="${book(id).img}" alt="作品大图" data-act="magnify"></div>`,'zoomed');break
      case 'magnify':{
        const img=$('.zoomStage img'), z=img.parentElement
        img.classList.toggle('enlarged')
        z.scrollTo((z.scrollWidth-z.clientWidth)/2,(z.scrollHeight-z.clientHeight)/2);break
      }
      case 'pin':
        if(!state.saved[id]){pin(id);render(scrollY);break}
        note(id);break
      case 'note':note(id);break
      case 'write':{
        const tags=[...new Set($('#tags').value.split(/[、,，\s]+/).filter(Boolean))]
        if(pin(id,{tags,title:$('#markTitle').value.trim()||book(id).title,note:$('#memo').value.trim()})){
          dialog.close();if(route.name==='saved')route.f=0;render(scrollY)
        }break
      }
      case 'remove':show(`<h3>移除这项收藏和笔记？</h3><div class="actions" style="margin-top:16px"><button class="minor" data-act="close">取消</button><button class="primary red" data-act="delete:${id}">确认移除</button></div>`);break
      case 'delete':{
        const previous=state.saved[id]
        delete state.saved[id]
        if(!save()){state.saved[id]=previous;dialog.close();break}
        if(id.startsWith('photo-'))photos('delete',id).catch(()=>toast('图片清理失败'))
        dialog.close();route.f=0;render(scrollY);break
      }
      default:if(tabs[op]||heads[op])go(op,id)
    }
  })
  window.GW={esc,icon,toast,go,pin,saveImage,readImage:id=>photos('get',id),book,aiButton}
  news=window.newDesk({esc,icon,toast,go,show,mark,section,save,state,getRoute:()=>route,redraw:render,task,old:classic})
  if(location.hash==='#weekly')route={name:'week'}
  save();theme();render();news.init()

})()
