(function(){
  'use strict'
  let callback=null, onConfig=null
  window.gwReply=(status,text)=>{
    if(status==='config'){
      window.GW.toast(text)
      const b=document.querySelector('[data-act=config]')
      if(b)b.textContent=GW.aiButton()
      onConfig?.()
    }else{
      const call=callback
      callback=null
      call?.(status,text)
    }
  }
  window.mountStudio=function studio(root,id,kind){
  const {toast,book,icon,esc}=GW, E=Engine,$=s=>root.querySelector(s)
  const item=book(id)||ART[0], modes={adjacent:'邻近色',opposite:'互补色',split:'分裂互补',tone:'同色阶'}
  let active=true, version=0, jpg='', review='', photoId='', palette=kind==='color'
  let info, base=item.colors?.[2]||'#B23E20', mode=item.mode||'adjacent'
  root.className='studio'
  root.innerHTML=`
    <div class="mediaMeta"><b class="toolTag grow" id="imTitle">${esc(item.title)}</b><button class="minor" id="pick">${icon('photo-plus',18)}选择图片</button></div>
    <input type="file" accept="image/*" id="localPicture" hidden>
    <section id="artView"><div class="stage"><canvas aria-label="点图取色"></canvas><i class="guides"></i><span class="cross" hidden></span></div>
    <div id="lines" class="filters"><button data-grid="" class="selected">原图</button><button data-grid="thirds">三分线</button><button data-grid="diag">对角线</button><button id="gray">灰阶</button><button id="center">重心</button></div>
    <div id="insight" class="small">正在分析图片…</div><div class="spct"></div><div class="specs" id="foundColors"></div></section>
    <div class="groups"><button data-mode="photo">构图与赏析</button><button data-mode="color">配色实验</button></div>
    <section id="review"><div id="meter"></div><div class="actions"><button class="minor" id="pinPic" disabled>${icon('bookmark',18)}收藏图片</button>
    <button class="primary" id="critic" disabled></button></div>
    <div class="inset"><b>AI 七点赏析</b><div class="small">结合视线、比例、色彩、材质、功能、改动效果与练习建议解读图片。需阿里云百炼北京地域密钥，确认后才发送压缩图，可能计费。</div></div>
    <div id="reviewText" class="copyProse" aria-live="polite"></div></section>
    <section id="swatchLab">
    <div class="tools"><span class="inline"><i class="chip"></i><input id="base" maxlength="7" spellcheck="false" aria-label="基准色" class="field"></span><button class="minor" id="savePal">${icon('bookmark',17)}收藏配色</button></div>
    <details><summary class="small">微调色相、饱和度与明度</summary><div class="task">${['色相','饱和','明度'].map((s,i)=>`<label>${s}<input type="range" id="slider${i}" min="0" max="${i?100:360}"><output></output></label>`).join('')}</div></details>
    <div class="filters">${Object.entries(modes).map(([m,t])=>`<button data-harmony="${m}">${t}</button>`).join('')}</div>
    <div class="specs" id="mix"></div><div class="poster"><b>GUANWU / 01</b><strong>山色入窗</strong><span>色彩习作</span></div>
    <div class="small" id="contrast" style="margin-top:12px"></div></section>`
  const canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  function tabs(){
    $('#review').hidden=palette
    $('#swatchLab').hidden=!palette
    for(const b of root.querySelectorAll('[data-mode]'))b.classList.toggle('chosen',palette===(b.dataset.mode==='color'))
  }
  const chip=(c,s='')=>`<button data-hex="${c}"><i style="background:${c}"></i><div class="mono">${c}</div><div class="small">${s}</div></button>`
  function paint(update=true){
    $('#base').value=base;$('.chip').style.backgroundColor=base
    const hsl=E.hsl(base)
    root.querySelectorAll('input[type=range]').forEach((b,i)=>{
      if(update)b.value=Math.round(hsl[i]*(i?100:1))
      b.nextElementSibling.textContent=b.value+(i?'%':'°')
    })
    for(const b of root.querySelectorAll('[data-harmony]'))b.classList.toggle('selected',mode===b.dataset.harmony)
    const c=E.palette(base,mode)
    $('#mix').innerHTML=c.map(v=>chip(v)).join('')
    const ink=c[0]
    $('.poster').style.cssText=`--disk:${c[2]};--ground:${c[3]};background:${c[4]};color:${ink}`
    $('#contrast').textContent=`海报文字与底色对比度 ${E.ratio(ink,c[4]).toFixed(2)} : 1。基准色对白底 ${E.ratio(base,'#FFFFFF').toFixed(2)} : 1，对黑底 ${E.ratio(base,'#000000').toFixed(2)} : 1。点击色块换基准色。`
  }
  $('#base').onchange=e=>{
    const color=e.target.value.trim().toUpperCase().replace(/^#?/,'#')
    if(/^#[0-9A-F]{6}$/.test(color))base=color
    else toast('请输入六位十六进制色值')
    paint()
  }
  root.querySelectorAll('input[type=range]').forEach(b=>b.oninput=()=>{
    base=E.fromHsl(+$('#slider0').value,$('#slider1').value/100,$('#slider2').value/100)
    paint(false)
  })
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.mode){palette=b.dataset.mode==='color';tabs()}
    if(b.dataset.hex){base=b.dataset.hex;palette=true;tabs();paint()}
    if(b.dataset.harmony){mode=b.dataset.harmony;paint()}
    if(b.dataset.grid!==undefined){
      $('.guides').className='guides '+b.dataset.grid
      root.querySelectorAll('[data-grid]').forEach(g=>g.classList.toggle('selected',g===b))
    }
  })
  $('#savePal').onclick=()=>{
    const key='pal-'+mode+'-'+base.substring(1)
    GW.pin(key,{colors:E.palette(base,mode),mode,sub:'色彩习作',title:book(key)?.title||modes[mode]+' '+base})
  }
  $('#gray').onclick=e=>e.target.classList.toggle('selected',$('.stage').classList.toggle('gray'))
  function dot(pt){
    const d=$('.cross')
    d.hidden=!pt
    if(pt)d.style.cssText=`left:${pt[0]*100}%;top:${pt[1]*100}%`
    $('#center').classList.toggle('selected',!!pt&&pt===info?.center)
  }
  $('#center').onclick=()=>{
    if(!info?.center)return toast('明暗变化很少，无法确定重心')
    dot($('#center').classList.contains('selected')?null:info.center)
  }
  canvas.onclick=e=>{
    if(!info)return
    const r=canvas.getBoundingClientRect()
    const point=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]
    dot(point)
    const coord=point.map((v,i)=>Math.min((i?canvas.height:canvas.width)-1,Math.max(0,Math.floor(v*(i?canvas.height:canvas.width)))))
    base=E.hex([...ctx.getImageData(...coord,1,1).data].slice(0,3))
    palette=true;tabs();paint();toast('已取色 '+base)
  }

  function updateButton(){
    $('#critic').disabled=!jpg||!!callback
    $('#critic').innerHTML=icon('sparkles',18)+(callback?'分析中…':window.GuanwuAI?.configured()?'AI 赏析':'配置 AI')
  }
  onConfig=updateButton
  $('#critic').onclick=()=>{
    if(!window.GuanwuAI)return toast('请使用安卓版配置')
    if(!GuanwuAI.configured())return GuanwuAI.configure()
    if(!jpg||callback)return
    const token=version
    callback=(status,text)=>{
      if(active&&token===version){
        if(status==='result'){review=text;$('#reviewText').textContent=text;toast('赏析完成，可收藏保存')}
        if(status==='error')toast(text)
      }
      onConfig?.()
    }
    updateButton();GuanwuAI.review(jpg)
  }
  $('#pinPic').onclick=async ()=>{
    if(!jpg)return
    const ok=await GW.saveImage(photoId,jpg,$('#imTitle').textContent,review,info.swatches.map(x=>x.color))
    if(ok)$('#pinPic').lastChild.nodeValue='更新收藏'
  }
  async function load(src,title,old=false){
    const v=++version
    const image=new Image()
    try{
      if(old){
        const entry=await GW.readImage(id)
        if(!active||v!==version)return
        src=entry.img;review=entry.review||''
      }
      image.src=src
      await image.decode()
      if(!active||v!==version)return
      const w=image.naturalWidth,h=image.naturalHeight
      if(!w||!h)throw Error()
      const scale=Math.min(1280/Math.max(w,h),1)
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(image,0,0,canvas.width,canvas.height)
      jpg=old?src:canvas.toDataURL('image/jpeg',.83)
      photoId=old?id:'photo-'+Date.now()
      $('.stage').style.width=`min(100%, ${Math.min(1.8,w/h)*46}vh)`
      const sample=document.createElement('canvas')
      sample.width=Math.max(1,Math.round(w*160/Math.max(w,h)));sample.height=Math.max(1,Math.round(h*160/Math.max(w,h)))
      const sc=sample.getContext('2d')
      sc.drawImage(canvas,0,0,sample.width,sample.height)
      info=E.analyze(sc.getImageData(0,0,sample.width,sample.height).data,sample.width,sample.height)
      const {swatches,center,mean}=info
      $('#imTitle').textContent=title
      $('#insight').textContent='点图取色 · 色块下方是各色在图中的估算占比'
      $('.spct').innerHTML=swatches.map(x=>`<i style="background:${x.color};flex:${x.area}"></i>`).join('')
      $('#foundColors').innerHTML=swatches.map(x=>chip(x.color,x.area<.01?'&lt;1%':Math.round(x.area*100)+'%')).join('')
      $('#meter').innerHTML=`<div class="task"><b>离线观察</b><div class="readout"><div><span class="small">平均灰度</span><b>${Math.round(mean)} / 255</b></div><div><span class="small">重心 · 自左上</span><b>${center?center.map(x=>Math.round(x*100)+'%').join(' , '):'无明显变化'}</b></div></div><div class="small" style="margin-top:10px">重心按明暗边缘估算，不能预测视线。${mean<115?'试着遮住最亮的部分，画面还分得出层次吗？':'打开灰阶，看看颜色消失后还有哪些形状最突出。'}</div></div>`
      if(!old)review=''
      $('#reviewText').textContent=review
      $('#pinPic').disabled=false;$('#pinPic').lastChild.nodeValue=old?'更新收藏':'收藏图片'
      if(v>1||!item.colors)base=swatches[0].color
      dot(null);paint();updateButton()
    }catch{
      if(active&&version===v){
        if(!jpg)$('#insight').textContent='图片无法加载，请换一张。'
        toast('无法读取图片，请选择 JPG、PNG 或 WebP')
      }
    }finally{if(src?.startsWith('blob:'))URL.revokeObjectURL(src)}
  }
  $('#pick').onclick=()=>$('#localPicture').click()
  $('#localPicture').onchange=e=>{
    const file=e.target.files[0];e.target.value=''
    if(!file)return
    if(!/^image\/(jpe?g|png|webp|heic|avif)$/i.test(file.type)||file.size>25*1024*1024)return toast('请选择 25 MB 以内的照片或 PNG 图片')
    load(URL.createObjectURL(file),file.name.slice(0,60))
  }
  tabs();paint();updateButton()
  if(id?.startsWith('pal-')){
    $('#artView').hidden=true
    $('[data-mode=photo]').hidden=true
    $('#pick').onclick=()=>{
      $('#artView').hidden=false;$('[data-mode=photo]').hidden=false;$('#localPicture').click()
    }
  }else load(item.img,item.title,id?.startsWith('photo-'))
  return ()=>{active=false;onConfig=null}
}
})()
