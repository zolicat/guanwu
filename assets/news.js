window.newDesk=function newDesk(api){
  'use strict'
  const {esc,icon,toast,go,show,mark,section,save,state,getRoute,redraw}=api
  const $=s=>document.querySelector(s), bridge=window.Editions
  const labels={all:'精选',room:'室内',arch:'建筑',stage:'场景',more:'其他'}
  const sources=['Design Milk','Design Milk','Dezeen','Dezeen','Dezeen','Dezeen','Design Milk','谷德']
  const subtypes=[
    ['灯光',/lighting design|luminaires?|lighting installation|light installation|lighting scheme|照明|光影|灯光|灯具/i],
    ['展览',/exhibition|museum display|gallery space|展览|展陈/i],
    ['舞台',/\bstage design|scenography|\bopera\b|\bconcert\b|theatre|舞台|performances/i],
    ['影视',/\bfilm|television|cinema|sci-fi|movie|production design|netflix|hollywood/i],
    ['装置',/installation|immersive|artwork|装置/i],
    ['酒店',/\bhotel|resort|hospitality|酒店|民宿/i],
    ['餐饮',/restaurant|café|cafe|\bbar\b|dining|bakery|bistro|餐厅|咖啡/i],
    ['住宅',/apartment|house|residential|flat\b|home\b|villa|residence|住宅|公寓/i],
    ['零售',/retail|store|shop|boutique|市集|商店/i],
    ['办公',/offices?|workspace|coworking|办公/i],
    ['公共',/community|school|library|museum|station|pavilion|stadium|cultural|学校|展馆|公共/i],
    ['景观',/landscape|gardens?|outdoor|景观|花园/i]
  ]
  const styles=[['现代主义',/modernist|modernism|bauhaus|现代主义/i],['极简',/minimalis|pared.back|极简/i],['粗野主义',/brutalis/i],['工业风',/industrial/i],['装饰艺术',/art deco/i],['复古',/vintage|retro|mid.century/i],['北欧',/nordic|scandinavian/i],['改造',/renovation|refurbish|adaptive reuse|repurpos|conversion|改造/i]]
  const materials=[['木材',/wood|timber|oak\b|plywood|walnut|木材|木构/i],['混凝土',/concrete|混凝土/i],['玻璃',/glass|玻璃/i],['金属',/steel|metal|alumini?um|copper|brass|bronze|钢|铝/i],['石材',/stone|marble|travertine|石材/i],['砖',/brick|砖/i],['织物',/fabric|textile|curtain|carpet|silk|织物/i],['陶瓷',/tile[s ]|ceramic|terracotta|陶瓷/i]]
  const regions=[['中国',/china|中国|上海|北京|四川|浙江|广州|杭州|南京|shanghai|shenzhen|beijing/i],['日本',/japan|tokyo|kyoto|osaka|日本/i],['韩国',/\b(?:south korea|korea)\b|seoul|busan|首尔/i],['捷克',/\bprague\b|\bczechia\b|czech republic|布拉格/i],['美国',/\busa\b|united states|new york|houston|los angeles|california|miami/i],['英国',/london|united kingdom|england|\buk\b|scotland/i],['法国',/paris|france|法国/i],['意大利',/italy|milan|venice|意大利/i],['荷兰',/dutch|rotterdam|netherlands|amsterdam/i],['澳大利亚',/australia|melbourne|sydney/i],['西班牙',/spain|madrid|barcelona/i],['墨西哥',/mexico|墨西哥/i],['印度',/\bindia\b|mumbai/i],['加拿大',/canada|toronto/i],['德国',/germany|berlin/i],['巴西',/brazil|paulo/i],['丹麦',/denmark|copenhagen/i]]
  const tones=[['红色',/\bred\b|crimson|scarlet/i],['蓝色',/\bblue\b|cobalt/i],['绿色',/\bgreen\b|sage/i],['暖色',/warm|yellow|orange|gold|amber|pink|rust/i],['中性',/white|beige|black|grey|gray|monochrom/i]]
  const topics={
    room:['从街道进入房间','观察入口与最深处之间，视线在哪里第一次转弯。','门框、矮墙或柜体怎样分出可以停留的位置？','把入口画成一条直线，再加一道半高隔断。比较隐私和采光。'],
    arch:['先看建筑的边界','先找人行道和建筑相接的地方。它邀请你靠近，还是留出一段距离？','用一扇门做标尺，比较底层与其上各层开口的大小。','画出立面的实墙与开口，试着只移动一个开口，比较节奏。'],
    stage:['空间怎样讲故事','遮住画面最亮的地方，看看剩余线索能不能说清场景发生在哪里。','比较前景的边缘、人物的尺度与背景的虚实。','选一个机位，画三层纸景。只移动前景，观察故事的重心向哪里偏移。'],
    more:['从一处细节入手','找出让人一眼记住作品的那个轮廓。','拿掉装饰，哪些功能仍然能被辨认？','用两种材料重新表达这个细节，尝试改变触感。']
  }
  const angles={
    '展览':['先看展品还是先看空间','把说明牌遮住，再顺着墙面和光的方向走一遍。哪个转折让人想停下来？'],
    '影视':['画面之外还有多大','留意布景中被切掉的门窗和走廊。它们让你想象出怎样的画外空间？'],
    '装置':['观众站在哪里','比较远景和近景。作品的尺度要到哪个距离，才从物件变成空间？'],
    '舞台':['舞台的前后层次','比较演员和布景的高度，找出一条能把目光带回表演区的线。'],
    '餐饮':['用一条动线改变气氛','观察入口、点单和落座的路径。哪些地方让陌生人保持距离，哪些地方鼓励交谈？'],
    '住宅':['谁能看见客厅','假设你站在入口，试着判断视线最远能到哪里。回头再看一遍。'],
    '酒店':['从公共到私密','标出公共区域和私人区域之间的过渡。光线、地面和顶棚怎样提示变化？'],
    '公共':['怎样让人找到入口','观察入口在远处如何被识别。靠近之后，最先看见的是哪里？']
  }
  let items=[],lookup=new Map(),issues={},dates=[],status={},revision=0,loading=false
  const heart=state.favs||(state.favs={}), hidden=state.hidden||(state.hidden={}), pairs=[], stills=new Map()
  const date=t=>new Date(t+28800000).toISOString().slice(0,10)
  const src=(a,i=0,size='small')=>`live/${size}/${a.id}/${i}`
  function prepare(x){
    const a={...x,net:true,category:labels[x.area],publisher:sources[x.source],date:date(x.at)}
    const full=[x.tags,x.title,x.intro].join(' ').replace(/set and stage design/ig,'')
    const matches=list=>list.filter(p=>p[1].test(full)).map(p=>p[0])
    const types=matches(subtypes)
    // Prefer stated locations over references to a designer's nationality.
    const place=x.title.match(/\b(?:in|near|outside|at|into)\s+([^,.;:]{1,55})/i)?.[1]
    const region=[place,x.tags,x.title].filter(Boolean).map(s=>{
      const text=s.replace(/\bnorth korea(?:n)?\b/ig,'')
      return regions.filter(r=>r[1].test(text)).map(r=>r[0])
    }).find(list=>list.length)||[]
    if(x.area==='stage'){
      const hints=[['影视',/\bfilm|television|set of |movie|production design|netflix|hollywood|cinematic|影视/i],
        ['舞台',/\bstage\b|\bopera\b|\bconcert\b|music festival|theatr[ei]\b|scenography|舞台/i],['展览',/exhibition|gallery|museum|展览/i],['装置',/installation|immersive|artwork|装置/i]]
      a.subject=hints.find(t=>t[1].test(x.title))?.[0]
      const focus=a.subject||hints.find(t=>t[1].test(full))?.[0]
      if(focus){if(types.includes(focus))types.splice(types.indexOf(focus),1);types.unshift(focus)}
    }
    Object.assign(a,{types,style:matches(styles),material:matches(materials),region,tone:matches(tones),year:[a.date.slice(0,4)]})
    const category=types[0]||labels[x.area]
    a.kind=category
    a.angle=angles[category]||topics[x.area]
    a.sub=a.publisher+' · '+a.date
    a.img=x.count?src(x):'plates/lesson-type.svg'
    a.terms=[x.title,x.tags,x.by,x.intro,a.publisher,a.date,a.category,...types,...a.style,...a.material,...a.region,...a.tone].join(' ').toLowerCase()
    return a
  }
  function read(id){
    if(!id?.startsWith('net-'))return
    const [key,num]=id.split('~'), a=lookup.get(key)
    if(num&&a)return {...a,img:src(a,+num,'full')}
    return a
  }
  function recommendations(){
    const weights=new Map()
    for(const id of new Set([...Object.keys(heart),...Object.keys(state.saved),...Object.keys(hidden)])){
      const a=lookup.get(id)
      if(!a)continue
      const factor=hidden[id]?-2:heart[id]?3:1
      for(const k of [a.area,a.kind,...a.material,...a.style,...a.region])weights.set(k,(weights.get(k)||0)+factor)
    }
    const ranked=items.map((a,i)=>{
      const score=[a.area,a.kind,...a.material,...a.style,...a.region].reduce((n,k)=>n+(weights.get(k)||0),0)
      const stage=a.area==='stage'&&['影视','舞台','展览'].includes(a.kind)?4:0
      return {a,rank:stage+Math.min(14,score)*2+Math.min(9,a.count)-Math.sqrt(i)-(a.count<2?15:0)-(/roundup|most.read|best .*of|week in|review of|^who is |^eight |^top \d+|awards|friday five/i.test(a.title)?11:0)}
    })
    return ranked.sort((a,b)=>b.rank-a.rank).map(q=>q.a)
  }
  function img(a,i=0,full=false){
    return `<img class="liveImage" ${full?'src':'data-pic'}="${src(a,i,full?'full':'small')}" alt="${esc(a.kind)} · ${i+1}">`
  }
  function tagline(a){
    return [a.category,a.kind===a.category?'':a.kind,a.region[0],a.material[0]].filter(Boolean).slice(0,3).join(' · ')
  }
  function tile(a){
    return `<button class="editionTile" data-act="project:${a.id}">
      ${a.count?`<div class="netFrame">${img(a)}<span>${icon('stack',14)} ${a.count}</span></div>`:''}
      <div class="kicker">${esc(tagline(a))}</div>
      <h3 lang="auto">${esc(a.title)}</h3><div class="small">${a.publisher} · ${a.date}${a.count?'':' · 阅读线索'}</div></button>`
  }
  function recommended(){
    const picks=recommendations().filter(a=>a.count>1&&!hidden[a.id])
    const highlights=['room','arch','stage'].map(k=>picks.find(x=>x.area===k)).filter(Boolean)
    const mix=[...new Set([...highlights,...picks.slice(0,8)])].slice(0,8)
    return section('在线选集','explore','发现')+(mix.length?`<div class="rail onlineRail">${mix.map(tile).join('')}</div>`:empty())
  }
  function empty(){
    return `<div class="netEmpty"><p>${status.busy?'正在连接设计媒体，已收录内容可继续阅读。':'暂未取得在线内容。可以稍后重试，离线馆藏和课程仍可用。'}</p><div class="actions"><button class="minor" data-news="reload" ${status.busy?'disabled':''}>刷新</button><button class="minor" data-act="explore:arts">离线馆藏</button></div></div>`
  }
  function brief(){
    if(!bridge)return '离线阅读'
    const stamp=status.at?new Date(status.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''
    return status.busy?'正在更新…':(status.report&&!status.ok?'更新未完成 · ':status.ok&&status.ok<8?`${status.ok} 个来源已更新 · `:'')+(stamp||'等待更新')
  }
  const search=(words,arr=items)=>arr.filter(x=>words.trim().toLowerCase().split(/\s+/).every(t=>x.terms.includes(t)))
  function filtered(r){
    let arr=r.sort==='latest'?items:recommendations()
    arr=arr.filter(x=>r.tab==='hidden'?hidden[x.id]:!hidden[x.id]&&(
      !r.tab||r.tab==='all'||r.tab===x.area||r.tab==='hearts'&&heart[x.id]))
    if(r.scene&&r.tab==='stage'){
      const score=a=>a.subject===r.scene?2:a.kind===r.scene?1:0
      arr=arr.filter(a=>a.types.includes(r.scene)).sort((a,b)=>score(b)-score(a))
    }
    if(r.keywords)arr=search(r.keywords,arr)
    if(r.facets)for(const [type,value]of Object.entries(r.facets))if(value)arr=arr.filter(a=>a[type].includes(value))
    return arr
  }
  function results(r){
    if(!items.length)return empty()
    const list=filtered(r), take=r.take||18
    if(!list.length)return '<div class="empty"><p>没有匹配的项目。试试别的分类或关键词。</p><button class="minor" data-news="reset">重置筛选</button></div>'
    return `<div class="tools netCount"><span>${list.length} 个项目</span><button data-news="sort">${r.sort==='latest'?'最新发布':'为你精选'} ${icon('adjustments-horizontal',15)}</button></div>
      <div class="waterfall">${list.slice(0,take).map(tile).join('')}</div>
      ${list.length>take?`<button class="minor netMore" data-news="more">再看 ${Math.min(18,list.length-take)} 个</button>`:''}`
  }
  function discover(r){
    const fields={types:'类别',style:'风格',region:'地区',year:'发表年',material:'材料',tone:'色调'}
    const selected=r.facets||{}
    const channels={...labels,hearts:'喜欢',hidden:'不感兴趣'}
    return `<div class="filters channels">${Object.entries(channels).map(([id,t])=>`<button class="${(r.tab||'all')===id?'selected':''}" data-news="tab:${id}">${t}</button>`).join('')}</div>
      ${r.tab==='stage'?`<div class="sceneModes">${['','影视','舞台','展览','装置'].map(v=>`<button class="${(r.scene||'')===v?'accent':''}" data-news="scene:${v}">${v||'全部'}</button>`).join('')}</div>`:''}
      <div class="inline feedSearch">${icon('search',19)}<input id="feedQuery" type="search" value="${esc(r.keywords||'')}" placeholder="项目、设计师、材料或城市"><button data-news="filters" class="${Object.values(selected).some(Boolean)?'accent':''}" aria-label="筛选">${icon('adjustments-horizontal')}</button></div>
      <div id="facets" ${r.open?'':'hidden'}><div class="facetGrid">${Object.entries(fields).map(([k,label])=>`<label>${label}<select data-field="${k}"><option value="">不限</option>${[...new Set(items.flatMap(a=>a[k]))].sort().map(v=>`<option ${v===selected[k]?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="tools"><span class="small">按来源文字匹配，色调以文中描述为准</span><button class="subtle" data-news="reset">清除</button></div></div>
      <div class="tools netStatus"><span data-status>${brief()}</span><div class="inline">${pairs.length?`<button data-act="compare">对比 ${pairs.length}</button>`:''}<button class="inline" data-news="reload">${icon('rotate',16)}刷新</button></div></div>
      <div id="newsResults">${results(r)}</div>`
  }

  function action(id,caption,ic,on=false){
    return `<button class="minor ${on?'engaged':''}" data-news="${id}">${icon(ic,17)}${caption}</button>`
  }
  function details(r){
    const a=lookup.get(r.id)
    if(!a)return empty()
    const n=r.pic||0
    const notes=state.saved[a.id]?.note
    const token=a.id+'~'+n
    const tags=[...new Set([a.kind,...a.style,...a.region,...a.material,...a.tone])].slice(0,8)
    return `<article class="reading gallery">
    ${a.count?`<div class="netStage" id="focus"><button class="galleryPic" data-news="zoom" aria-label="放大图片">${img(a,n,true)}</button><span>${icon('maximize',16)}</span></div>
      <div class="tools netPages">${action('prev','上一张','chevron-left')}<time>${n+1} / ${a.count}</time>${action('next','下一张','chevron-right')}</div>
      <div class="film">${Array.from({length:a.count},(_,i)=>`<button class="${n===i?'current':''}" data-news="frame:${i}">${img(a,i)}</button>`).join('')}</div>`:''}
    <div class="kicker">${a.publisher} · ${a.date} · ${a.category}</div>
    <div class="row"><h1 class="grow">${esc(a.title)}</h1>${mark(a.id)}</div>
    <div class="meta">${tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
    <div class="actions favs">${action('like',heart[a.id]?'已喜欢':'喜欢','heart',heart[a.id])}${a.count?action('pair',pairs.includes(a.id)?'移出对比':'加入对比','layout-columns',pairs.includes(a.id)):''}${action('hide',hidden[a.id]?'恢复推荐':'不感兴趣','minus')}</div>
    ${pairs.length?`<button class="subtle inline" data-act="compare">对比栏 · ${pairs.length} / 2 ${icon('arrow-right',17)}</button>`:''}
    ${a.count?`<div class="actions goStudio"><button class="primary" data-act="studio:${token}">${icon('photo-search',18)}分析本图 · AI 赏析</button><button class="minor" data-act="color:${token}">${icon('palette',18)}提取配色</button></div>`:`<p class="small">该订阅未附图。可前往原文查看项目。</p>`}
    <h2>${esc(a.angle[0])}</h2><div class="small">观物 · 观察提示</div>
    <p>${esc(a.angle[1])}</p><p>${esc(topics[a.area][2])}</p>
    <button class="minor" data-act="lighting:${a.area==='stage'?'film':a.area==='more'?'print':'room'}">练习布光与光影对照</button>
    ${a.intro?`<details class="netOrigin"><summary>来源摘要${a.by?' · '+esc(a.by):''}</summary><p class="small">${esc(a.intro)}</p></details>`:''}
    ${a.credit?`<div class="small">图像署名线索 · ${esc(a.credit)}</div>`:''}
    <a class="inline netLink" href="${esc(a.link)}">${icon('external-link',17)} 原文、设计及摄影署名 · ${a.publisher}</a>
    ${api.task(topics[a.area][3])}
    <div class="actions"><button class="minor" data-act="note:${a.id}">${icon('pencil',18)}记笔记</button>
    ${a.area==='room'?'<button class="minor" data-act="space">试摆房间</button>':'<button class="minor" data-act="practice">练习构图</button>'}</div>${notes?`<p class="noteCopy">${esc(notes)}</p>`:''}
    ${section('相近项目')}<div class="rail onlineRail">${recommendations().filter(x=>x.id!==a.id&&x.count&&x.area===a.area&&!hidden[x.id]).sort((x,y)=>Number(y.kind===a.kind)-Number(x.kind===a.kind)).slice(0,6).map(tile).join('')}</div>
    </article>`
  }
  function compare(r){
    const entries=pairs.map(k=>lookup.get(k)).filter(Boolean)
    return `<div class="tools"><h2>并排观察</h2>${action('clear','清空','x')}</div>
      <p class="small compareNote">分别切换两边的照片，对照边界、比例与光线。切为横屏可看大图。</p>
      <div class="comparisons ${r.gray?'monoCompare':''}">${entries.map((a,i)=>{
        let frame=r.frames?.[i]??stills.get(a.id)??0
        return `<section><button class="compareImage" data-news="right:${i}">${img(a,frame,true)}</button>
          <div class="tools"><button class="iconbtn" aria-label="上一张" data-news="left:${i}">${icon('chevron-left')}</button><time>${frame+1}/${a.count}</time><button class="iconbtn" aria-label="下一张" data-news="right:${i}">${icon('chevron-right')}</button></div>
          <button data-act="project:${a.id}"><b>${esc(a.title)}</b></button><p class="small">${esc(tagline(a))}</p><button class="subtle" data-news="drop:${i}">移除</button></section>`
      }).join('')}${entries.length<2?'<button class="choosePair" data-act="explore">＋ 选择作品</button>':''}</div>
      ${entries.length?action('gray',r.gray?'恢复颜色':'对照灰阶','contrast',!!r.gray):''}
      ${api.task('分别找出两张图中最亮的区域。去掉颜色后，目光是否依然落在原来的位置？')}`
  }
  function issueLink(d){
    const a=lookup.get(issues[d][0]), text=edits[d]?.title||a.angle[0]
    return `<button class="week" data-act="week:${d}">${a.count?img(a):icon('book-2')}<div class="grow"><div class="kicker"><time>${d}</time> · ${issues[d].length} 个项目</div><h2>${esc(text)}</h2><div class="small clamp">${esc(a.title)}</div></div>${icon('chevron-right',17)}</button>`
  }
  const oldLinks=()=>`<details class="old"><summary>典藏选编 · 八篇</summary>${api.old()}</details>`
  function weekly(r){
    const d=issues[r.id]?r.id:dates[0]
    if(!d)return `<div class="reading">${empty()}${oldLinks()}</div>`
    const edition=issues[d].map(k=>lookup.get(k)), top=edition[0], editorial=edits[d]
    const more=dates.filter(x=>x!==d)
    const cover=top.count?`<button data-act="project:${top.id}" class="netCover">${img(top,0,true)}</button>`:''
    return `<article class="reading digest">
      <div class="tools"><div class="kicker"><time>${d}</time> · ${editorial?editorial.backfill?'回溯选编':'云端周刊':'本机选编'} · ${edition.length} 项</div><button class="subtle" data-news="reload">检查更新</button></div>
      <h1>${esc(editorial?.title||top.angle[0])}</h1>
      <div class="tools netNav"><button class="inline" data-news="archive">${icon('archive',17)}往期归档 · ${dates.length}</button>
      ${d!==dates[0]?'<button class="subtle" data-act="week">返回最新一期</button>':''}</div>
      ${cover}<button class="small" data-act="project:${top.id}">封面 / ${esc(top.title)} ↗</button>
      <p>${esc(editorial?.guide||top.angle[1])}</p>${api.task(esc(editorial?.task||topics[top.area][3]))}
      ${['room','arch','stage','more'].map(k=>{
        const entries=edition.filter(a=>a.area===k)
        return entries.length?section(labels[k]+'选读')+`<div class="grid">${entries.map(tile).join('')}</div>`:''
      }).join('')}
      <div id="pastIssues">${section('往期归档')}</div><div class="small">按北京时间周日 18 点截稿。回溯选编来自可见的历史订阅。最近同步 <span data-status>${brief()}</span></div>
      <div class="shelf">${more.slice(0,r.past||8).map(issueLink).join('')}</div>
      ${more.length>(r.past||8)?'<button class="minor netMore" data-news="past">显示更多往期</button>':''}${oldLinks()}</article>`
  }
  function homeWeek(){
    const d=dates[0]
    return section('本周设计','week','往期')+(d?issueLink(d):`<button class="week" data-act="week">${icon('calendar-week')}<b>${status.busy?'正在获取最新一期':'查看周刊与典藏选编'}</b></button>`)
  }
  function settings(){
    return `<h2>在线内容</h2><div class="small">周刊按北京时间每周日 18 点计划发布。设备休眠、网络或平台调度可能延迟，打开应用会检查更新。</div>
      <div class="actions favs">${action('alerts',status.alerts?'关闭周刊提醒':'开启周刊提醒','calendar-week',status.alerts)}${action('reload','检查更新','rotate')}</div>
      <div class="small" data-status>${brief()}</div><div class="small">${items.length} 条记录 · ${dates.length} 期归档</div>
      <details class="netOrigin"><summary>来源与连接状态</summary><p class="small">按序显示最近一次取得的记录数。1–2 Design Milk 室内、建筑，3–6 Dezeen 室内、布景、展陈、建筑，7 Design Milk 装置，8 谷德。</p><div class="small">${esc(status.report||'已载入上次保存的目录')}</div>
      <a class="inline netLink" href="https://github.com/zolicat/guanwu-weekly">周刊索引与运行记录 ${icon('external-link',16)}</a></details>
      <p class="small">喜欢、收藏与不感兴趣只在本机用于推荐。图集来自各站的公开订阅，权利与署名见原文。网络图片缓存在本机，空间不足或接近 175 MB 时可能被清理。需要长期保存的图片可在赏析页单独收藏。</p>`
  }

  let edits={},timer=0,progress=false
  const fetchStatus=()=>JSON.parse(bridge.status())
  async function init(force=false){
    if(!bridge||loading)return
    clearTimeout(timer)
    loading=true
    try{
      if(force){bridge.sync();progress=true}
      const s=fetchStatus(), before=status
      status=s
      const changed=s.ready&&s.version&&revision!==s.version
      if(changed){
        const response=await fetch('live/list.json',{cache:'no-store'})
        if(!response.ok)throw Error('index')
        const feed=await response.json()
        items=feed.items.map(prepare).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id))
        lookup=new Map(items.map(x=>[x.id,x]))
        issues=feed.issues||{}
        edits=feed.edits||{}
        dates=Object.keys(issues).filter(d=>issues[d].length&&issues[d].every(k=>lookup.has(k))).sort().reverse()
        revision=s.version
      }
      const r=getRoute()
      if((changed||before.busy!==s.busy||before.alerts!==s.alerts)&&['today','explore','week','saved','settings'].includes(r.name)&&!$('#modal').open){
        if(document.activeElement?.id==='feedQuery')refreshResults()
        else redraw(scrollY)
      }
      document.querySelectorAll('[data-status]').forEach(n=>n.textContent=brief())
      if(!s.busy&&progress){
        progress=false
        toast(!s.ok?'网络更新未完成，已保留本机内容':!changed&&before.version===s.version&&!before.busy?'刚刚已检查，请稍后再试':`已更新 · ${items.length} 项 · ${dates.length} 期`)
      }
    }catch{toast('暂时无法读取在线目录，已保留本机内容')}
    finally{
      loading=false
      if(status.busy||status.ready===false)timer=setTimeout(()=>init(),850)
    }
  }
  function refreshResults(){
    if($('#newsResults')){$('#newsResults').innerHTML=results(getRoute());observe()}
  }
  function netSearch(q){
    if(!q||!items.length)return ''
    const results=search(q).filter(a=>!hidden[a.id])
    return results.length?section('在线项目 · '+results.length)+`<div class="waterfall">${results.slice(0,24).map(tile).join('')}</div>`:''
  }
  function enlarge(a,n){
    show(`<div class="tools"><button class="iconbtn" aria-label="关闭" data-act="close">${icon('x')}</button>
      <button class="iconbtn" data-news="prev" aria-label="上一张">${icon('chevron-left')}</button><time>${n+1} / ${a.count}</time>
      <button class="iconbtn" data-news="next" aria-label="下一张">${icon('chevron-right')}</button>
      <button class="iconbtn" data-act="magnify" aria-label="放大">${icon('zoom-in')}</button></div>
      <div class="zoomStage"><img data-act="magnify" class="liveImage" src="${src(a,n,'full')}" alt="${esc(a.title)}"></div>`,'zoomed')
    swipe($('.zoomStage'))
  }
  function flip(by,number){
    const r=getRoute(),a=lookup.get(r.id)
    if(!a?.count)return
    r.pic=number??((r.pic||0)+by+a.count)%a.count
    const zoomed=$('#modal').open
    const y=scrollY
    redraw(y)
    if(zoomed)enlarge(a,r.pic)
  }
  function swipe(element){
    if(!element)return
    let start
    element.ontouchstart=e=>{start=e.touches.length===1&&!element.querySelector('.enlarged')?e.touches[0]:null}
    element.ontouchend=e=>{
      if(!start)return
      const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY
      if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.6)flip(dx<0?1:-1)
      start=null
    }
  }
  const pics=new IntersectionObserver(entries=>{
    for(const row of entries){
      const img=row.target
      if(row.isIntersecting&&img.isConnected&&img.dataset.pic){
        pics.unobserve(img)
        img.src=img.dataset.pic;delete img.dataset.pic
      }
    }
  },{rootMargin:'96px 0px'})
  function observe(){
    pics.disconnect()
    document.querySelectorAll('img[data-pic]').forEach(n=>pics.observe(n))
  }
  function bind(){
    observe()
    const r=getRoute()
    if($('#feedQuery')){
      $('#feedQuery').oninput=e=>{r.keywords=e.target.value;r.take=18;refreshResults()}
      for(const n of document.querySelectorAll('[data-field]'))n.onchange=()=>{
        r.facets={...r.facets,[n.dataset.field]:n.value};r.take=18;refreshResults()
      }
    }
    if($('#focus')){
      swipe($('#focus'))
      const cur=$('.film .current'),a=lookup.get(r.id)
      if(cur)cur.parentNode.scrollLeft=cur.offsetLeft-cur.parentNode.clientWidth/2+30
      const n=(r.pic||0)+1
      if(n<a.count&&navigator.onLine!==false&&!navigator.connection?.saveData){
        const warm=()=>{if(getRoute()===r&&n===(r.pic||0)+1){const p=new Image();p.src=src(a,n,'full')}}
        const main=$('.galleryPic img')
        if(main.naturalWidth)warm()
        else main.onload=warm
      }
    }
  }
  window.noticeChanged=()=>init()
  window.addEventListener('online',()=>{if(!items.length&&!status.busy)init(true)})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)init()})
  document.addEventListener('error',e=>{
    const el=e.target
    if(!el.matches?.('img.liveImage'))return
    el.classList.add('noLive')
    el.alt='图片暂不可用'
    if(el.closest('#focus')&&!$('#retryImage'))$('#focus').insertAdjacentHTML('beforeend','<button class="minor" id="retryImage" data-news="retry">重试加载</button>')
  },true)
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-news]')
    if(!b)return
    const [cmd,key]=b.dataset.news.split(':'),r=getRoute(),id=r.id
    switch(cmd){
      case 'reload': if(bridge)init(true);else toast('当前为离线预览');return
      case 'alerts':bridge?.alerts(!status.alerts);return
      case 'retry':{
        const main=$('.galleryPic img')
        b.remove();main.classList.remove('noLive');main.src=main.src.split('?')[0]+'?retry='+Date.now();return
      }
      case 'scene':r.scene=key;r.take=18;break
      case 'tab':r.tab=key;r.take=18;r.scene='';break
      case 'reset':r.keywords='';r.scene='';r.facets={};r.take=18;r.tab='all';break
      case 'sort':r.sort=r.sort==='latest'?'best':'latest';refreshResults();return
      case 'more':r.take=(r.take||18)+18;refreshResults();return
      case 'archive':$('#pastIssues').scrollIntoView();return
      case 'past':r.past=(r.past||8)+12;break
      case 'filters':r.open=!r.open;$('#facets').hidden=!r.open;return
      case 'like':case 'hide':{
        const on=cmd==='like'?heart:hidden
        if(on[id])delete on[id]
        else{delete heart[id];delete hidden[id];on[id]=true}
        save()
        if(cmd==='hide'&&on[id])toast('已移至「不感兴趣」，可随时恢复')
        break
      }
      case 'pair':
        if(pairs.includes(id)){pairs.splice(pairs.indexOf(id),1);stills.delete(id)}
        else{
          if(pairs.length===2){go('compare');toast('请先移除其中一个项目');return}
          stills.set(id,r.pic||0);pairs.push(id)
          if(pairs.length===2){go('compare');return}
          toast('已加入对比，返回再选一个项目')
        }
        break
      case 'drop':stills.delete(pairs[+key]);pairs.splice(+key,1);r.frames=null;break
      case 'clear':pairs.length=0;stills.clear();r.frames=null;break
      case 'gray':r.gray=!r.gray;break
      case 'left':case 'right':{
        const n=lookup.get(pairs[+key]).count
        if(!r.frames)r.frames=pairs.map(id=>stills.get(id)||0)
        r.frames[+key]=((r.frames[+key]||0)+(cmd==='left'?-1:1)+n)%n;break
      }
      case 'prev':case 'next':flip(cmd==='prev'?-1:1);return
      case 'frame':flip(0,+key);return
      case 'zoom':enlarge(lookup.get(id),r.pic||0);return
    }
    redraw(scrollY)
  })
  return {read,weekly,homeWeek,settings,details,compare,discover,recommended,init,bind,observe,netSearch}
}
