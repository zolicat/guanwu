(function(scope) {
  'use strict'
  const setups = {
    room: ['室内', ['一盏顶灯','分层照明'], [0, 32, 38, 4200, 0], [-43, 68, 25, 3000, 78]],
    film: ['电影', ['窗边侧光','逆光剪影'], [-55, 47, 34, 4600, 26], [69, 15, 6, 3600, 95]],
    print: ['杂志', ['柔光棚拍','硬光封面'], [-40, 87, 57, 5300, 12], [50, 8, 22, 4000, 53]]
  }
  const controls = [['主光方向',-80,80,1,'°'],['柔和程度',0,100,1,'%'],['暗部补光',0,100,1,'%'],['主光色温',2700,6500,100,' K'],['重点光',0,100,1,'%']]
  const valid = a => Array.isArray(a) && a.length===5 && controls.every(([,min,max],i)=>Number.isFinite(a[i])&&a[i]>=min&&a[i]<=max)
  function scene(key,values,prefix) {
    const [angle,soft,fill,temp,accent]=values
    const x=angle/80, warmth=(6500-temp)/3800, s=soft/100, lift=fill/100, z=accent/100
    const light='rgb(255,'+Math.round(247-58*warmth)+','+Math.round(255-143*warmth)+')'
    const lamp=320+267*x, mid=320+80*x
    const left=key==='film'||x<0?0:1
    const ref=id=>'url(#'+prefix+id+')'
    const defs=`<defs>
      <linearGradient id="${prefix}wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#101822"/><stop offset="1" stop-color="#414349"/></linearGradient>
      <linearGradient id="${prefix}body" x1="${left}" x2="${1-left}" y1="0" y2=".15">
        <stop stop-color="${light}"/><stop offset="${.24+s*.32}" stop-color="${light}" stop-opacity="${.68+.23*lift}"/>
        <stop offset="${.38+s*.58}" stop-color="#48434a" stop-opacity="${1-.76*lift}"/><stop offset="1" stop-color="#171c25" stop-opacity="${1-.7*lift}"/>
      </linearGradient>
      <radialGradient id="${prefix}wash" cx=".5" cy=".5"><stop stop-color="${light}" stop-opacity=".92"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
      <filter id="${prefix}soft" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="${.3+s*12}"/></filter>
    </defs>`
    const glow=(cx,cy,rx,ry,opacity)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${ref('wash')}" opacity="${opacity}"/>`
    const base=`<rect width="640" height="400" fill="${ref('wall')}"/><rect width="640" height="400" fill="#ece3d1" opacity="${lift*.5}"/>`
    const shadow=(cx,y,w)=>`<ellipse cx="${cx-x*w*.8}" cy="${y}" rx="${w*(.49+Math.abs(x))}" ry="13" filter="${ref('soft')}" opacity=".66" fill="#19151b"/>`
    let art
    if(key==='room'){
      art=`${base}
      <path d="M0 0L92 32V290L0 379Z" fill="#151e27" opacity=".48"/>
      <path d="M0 379L92 290H640V400H0Z" fill="#694d41"/>
      <path d="M90 31H640M90 289H640" stroke="#d2c2a3" opacity=".4" stroke-width="3"/>
      <path d="M${lamp-15} 36 L${mid-126-s*110} 291 H${mid+126+s*110} L${lamp+15} 36Z" fill="${light}" opacity=".2" filter="${ref('soft')}"/>
      ${glow(mid,188,156+s*180,245,.71)}
      <path d="M${lamp-22} 31 h44" stroke="${light}" stroke-width="6"/>
      <g transform="translate(159 78)">
        <rect x="-6" y="-6" width="145" height="130" fill="#312823"/>
        <rect width="133" height="118" fill="#baaa8c"/><circle cx="89" cy="34" r="24" fill="#c35032"/>
        <path d="M0 96 L57 41 133 113V118H0Z" fill="#36494c"/>
      </g>
      ${glow(225,117,136,158,z*.94)}
      <path d="M163 311 L511 311 589 387H52Z" fill="#938370"/>
      ${glow(mid,340,320,46,.55)}
      <g fill="#211c1c"><path d="M490 315h66v5h-66Z"/><path d="M521 130h5v188h-5Z"/></g>
      ${glow(516,158,119,134,z)}
      <path d="M498 114H548L569 166H477Z" fill="${light}" opacity="${.37+z*.63}"/>
      ${shadow(328,325,153)}
      <rect x="179" y="218" width="285" height="94" rx="22" fill="#805339"/>
      <rect x="179" y="218" width="285" height="94" rx="22" fill="${ref('body')}" opacity=".48"/>
      <rect x="167" y="266" width="309" height="47" rx="11" fill="#76523e"/>
      <rect x="180" y="263" width="286" height="29" rx="10" fill="#b3825f"/>
      <path d="M318 265V290M192 313v12m251-12v12" stroke="#272021" stroke-width="6"/>
      <path d="M392 222L449 232L438 272L381 263Z" fill="#304248"/>
      ${glow(437,252,148,89,z*.62)}
      ${shadow(273,368,75)}<path d="M231 339v27M314 339v27" stroke="#29201d" stroke-width="7"/>
      <ellipse cx="273" cy="339" rx="79" ry="17" fill="#3f3029"/>
      <ellipse cx="273" cy="333" rx="79" ry="17" fill="#d7bd91"/>
      <path d="M250 327l45 1 9 9-46 1Z" fill="#fff2ca"/>`
    } else if(key==='film'){
      art=`${base}
        <path d="M${lamp-98} 36 h196v246H${lamp-98}Z" fill="${light}" opacity=".32"/>
        <path d="M${lamp} 36v246M${lamp-98} 172h196" stroke="#202532" stroke-width="12"/>
        <path d="M${lamp-98} 36l196 0L${380-x*210} 386h-261Z" fill="${light}" opacity=".22" filter="${ref('soft')}"/>
        ${glow(lamp,126,176+s*152,209,.6)}
        ${glow(342-108*x,180,144,180,z)}
        <g transform="translate(323 210) scale(${x>0?-1:1} 1) translate(-323 -210)">
          <path d="M215 394Q213 311 306 271L302 233L281 224L273 184L252 181L268 155Q263 81 333 77Q407 79 390 168L367 219L367 267Q454 292 492 394Z" fill="#2b2326"/>
          <path d="M306 263L302 233L281 224L273 184L252 181L268 155Q263 81 333 77Q407 79 390 168L367 219L367 273L324 311Z" fill="${ref('body')}" opacity="${.96-z*.49+lift*.1}"/>
          <path d="M268 139Q237 81 309 63Q432 44 400 191L368 234L349 147L322 115Z" fill="#202029"/>
          <path d="M276 153l23 -6M287 201l-10 3" stroke="#39272a" stroke-width="5"/>
          <path d="M310 63Q426 46 399 190L370 231V266Q450 294 475 352" fill="none" stroke="${light}" opacity="${z}" stroke-width="5"/>
          <path d="M300 266L332 306L377 261" fill="none" stroke="#566164" stroke-width="12"/>
        </g>
        <path d="M0 0H640V36H0ZM0 364H640V400H0Z" fill="#10131b"/>`
    } else {
      art=`<rect width="640" height="400" fill="#a48a74"/>
        <rect width="640" height="400" fill="#f6eee0" opacity="${.16+lift*.68}"/>
        ${glow(lamp,100,400+s*120,370,.72)}
        <text x="38" y="105" font-family="serif" font-size="89" letter-spacing="-4" fill="#322d2b">FORM</text>
        <path stroke="#453732" d="M42 133H595"/>
        <text x="44" y="171" font-size="16" letter-spacing="4" font-family="monospace" fill="#37281d">N° 03   /   STILL LIFE</text>
        <path d="M370 345L${370-x*270} 296L${492-x*270} 296L492 345Z" fill="#392a23" opacity=".67" filter="${ref('soft')}"/>
        ${shadow(428,345,84)}
        <rect x="363" y="140" width="132" height="203" rx="31" fill="#754538"/>
        <rect x="363" y="140" width="132" height="203" rx="31" fill="${ref('body')}"/>
        <rect x="395" y="85" width="68" height="61" rx="6" fill="#382a27"/>
        <rect x="395" y="85" width="68" height="61" rx="6" fill="${ref('body')}" opacity=".6"/>
        <rect x="381" y="207" width="96" height="88" fill="#f6eacf"/>
        <text x="429" y="258" font-size="18" text-anchor="middle" letter-spacing="3" font-family="serif" fill="#683829">LUME</text>
        <rect x="${425+x*50-s*10}" y="165" rx="5" width="${6+20*s}" height="152" fill="#fffde4" opacity="${.28+z*.69}" filter="${ref('soft')}"/>
        <path d="M46 312H208M46 328H136M46 344H188" stroke="#624739" stroke-width="5"/>`
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${setups[key][0]}布光示意" viewBox="0 0 640 400" width="640" height="400">${defs}${art}</svg>`
  }
  function mountLight(root,requested) {
    const stages=Object.keys(setups)
    let key=stages.includes(requested)?requested:'room', current, saved, compare=false
    const q=s=>root.querySelector(s)
    const slot=()=> 'guanwu-light-'+key
    function draw(){
      q('.li-stage').innerHTML=(compare?'<figure>'+scene(key,saved,'ref')+'<figcaption>A　已记录</figcaption></figure>':'')+
        '<figure>'+scene(key,current,'cur')+(compare?'<figcaption>B　正在调整</figcaption>':'')+'</figure>'
      q('.li-stage').classList.toggle('li-split',compare)
      q('.li-compare').disabled=!saved
      q('.li-compare').textContent=compare?'结束对照':'对照 A / B'
      q('.li-saved').textContent=saved?'A　'+saved.map((v,i)=>v+controls[i][4]).join(' · '):'记录 A 后调整任一参数，再看两版区别。'
      const [dir,soft,fill,,spot]=current
      const diff = key==='film' ? (fill<30?'暗面细节较少，人物轮廓更突出。':'暗面被抬亮，留意面部层次是否变平。') :
        key==='print' ? (soft<40?'硬边投影会吸引视线，看看它是否干扰标题。':'影子边缘更柔和，检查瓶身上文字是否清晰。') :
        (spot<35?'留意背墙和阅读角，哪一处显得暗？':'画面和阅读角被点亮，先看哪里？')
      q('.li-note').textContent=(dir<-10?'左侧来光。':dir>10?'右侧来光。':'接近正中来光。')+diff
      root.querySelectorAll('input').forEach((el,i)=>{
        el.value=current[i]
        el.parentElement.querySelector('output').textContent=current[i]+controls[i][4]
      })
    }
    function open(k){
      key=k
      const stage=setups[k]
      compare=false; current=[...stage[k==='room'?3:2]];saved=null
      try{const a=JSON.parse(localStorage.getItem(slot()));if(valid(a))saved=a}catch{}
      root.innerHTML=`<section class="li-lab">
        <div class="groups">${stages.map(t=>`<button data-mode="${t}" class="${k===t?'chosen':''}">${setups[t][0]}</button>`).join('')}</div>
        <div class="li-stage"></div>
        <div class="li-presets">${stage[1].map((label,i)=>`<button class="minor" data-setup="${i}">${label}</button>`).join('')}</div>
        <p class="li-note"></p>
        <div class="li-sliders">${controls.map(([label,min,max,step],i)=>`<label>${label}<input type="range" aria-label="${label}" min="${min}" max="${max}" step="${step}" data-control="${i}"><output></output></label>`).join('')}</div>
        <div class="li-presets"><button class="primary li-save">记录 A</button><button class="minor li-compare">对照 A / B</button></div>
        <p class="small li-saved" role="status"></p>
        <p class="small">每个场景在本机各保留一组 A。画面为相对明暗和冷暖示意，不能用来测量照度或确定灯具功率。</p>
        <h2>延伸阅读</h2>
        ${window.LEARN.lessons.filter(l=>l.stage===k).map(l=>`<button class="listItem" data-act="article:${l.id}"><img src="${l.img}" alt=""><span>${l.title}</span></button>`).join('')}
      </section>`
      draw()
    }
    root.oninput=e=>{
      if(e.target.matches('[data-control]')){
        current[+e.target.dataset.control]=+e.target.value
        draw()
      }
    }
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.dataset.mode)open(b.dataset.mode)
      if(b.dataset.setup!=null){current=[...setups[key][2+Number(b.dataset.setup)]];draw()}
      if(b.matches('.li-save')){
        try{localStorage.setItem(slot(),JSON.stringify(current));saved=[...current];compare=false;draw();window.GW.toast('已记录当前布光')}
        catch{window.GW.toast('存储空间不足，未能记录')}
      }
      if(b.matches('.li-compare')&&saved){compare=!compare;draw()}
    }
    open(key)
    return ()=>{root.onclick=root.oninput=null}
  }
  scope.LightLab={scene,setups,valid,mountLight}
})(globalThis)
