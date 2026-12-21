// Distances are in metres; movable item coordinates denote the centre (table)
// and rear midpoint (sofa), respectively. All views share the same plan.
(() => {
  'use strict'
  const W = 5.6, H = 4.2, D = .96, R = .47
  const palette = [
    ['苔绿', '#727c60', '#b65734', '#dec8a6', '#344d47'],
    ['靛蓝', '#465d71', '#c39250', '#cfbdab', '#913d29'],
    ['陶土', '#b46243', '#e3c99b', '#b7bbaa', '#394647']
  ]
  const HOME = { x:2.75, y:.20, u:2.84, v:2.34, light:1, material:0 }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const cm = v => Math.round(v*100)
  const icon = (key, size=18) => window.GW.icon(key, size)
  function read(key, otherwise) {
    try { return JSON.parse(localStorage.getItem('guanwu.labs.' + key)) ?? otherwise }
    catch { return otherwise }
  }
  function store(key, obj) {
    try { localStorage.setItem('guanwu.labs.' + key, JSON.stringify(obj)); return true }
    catch { window.GW.toast('设备未能保存，请检查存储空间。'); return false }
  }
  function limits(s) {
    return { x:[1.99,3.22], y:[.08, Math.min(1.22,+((s.v-D-R-.04).toFixed(2)))],
      u:[2.12,4.93], v:[Math.max(1.62,+((s.y+D+R+.04).toFixed(2))),3.53] }
  }
  function validRoom(s) {
    const axes=['x','y','u','v']
    if(!s || !axes.every(k=>Number.isFinite(s[k])))return false
    const ranges=limits(s)
    return ['light','material'].every(k=>Number.isInteger(s[k]) && s[k]>=0 && s[k]<3)
      && axes.every(k=>s[k]>=ranges[k][0] && s[k]<=ranges[k][1])
  }
  function distances(s) {
    const seat = Math.hypot(Math.max(0, Math.abs(s.x-s.u)-1.24), s.v-s.y-D)-R
    const side = Math.hypot(s.u-1.57, Math.max(0,2.63-s.v,s.v-3.54))-R
    return [seat, side, H-s.v-R].map(cm)
  }
  function cue(s) {
    const [seat,side,front] = distances(s)
    if (front<90) return '茶几前面的通道偏窄。把茶几往沙发方向推，试着留出 90 cm。'
    if (side<55) return '单椅与茶几挨得很近。向右挪茶几，试着留出 55 cm 让人侧身经过。'
    if (seat<40) return '起身空间紧。将茶几往前移，或让沙发靠墙，试着把净距放到 40 cm。'
    if (seat>55) return '取杯子需要探身。把茶几往沙发中间靠近，试着让净距落在 40 至 55 cm。'
    if (Math.abs(s.x-s.u)>.70) return '间距达标了。将茶几与沙发中心对齐，让两端的座位都方便拿取。'
    return '布局达标。坐着伸手能靠近桌面，单椅旁与茶几前方也都留出了通路。试试改变光线。'
  }
  function shade(hex,n) {
    const rgb = parseInt(hex.slice(1),16)
    return 'rgb('+[16,8,0].map(b=>clamp(((rgb>>b)&255)+n,0,255)).join(',')+')'
  }

  // Orthographic camera with a reversible projection for touch input.
  function camera(top,w,h) {
    const angle=top?0:.695, elevation=top?Math.PI/2:.518
    const c=Math.cos(angle), t=Math.sin(angle), e=Math.sin(elevation), f=Math.cos(elevation)
    const k=Math.min(w/(W*c+H*t+.55),h/((W*t+H*c)*e+2.7*f+.52))
    const ox=w/2-(W*c-H*t)*k/2, oy=h/2-((W*t+H*c)*e-2.7*f)*k/2
    return {
      k,
      p:([x,y,z=0])=>[ox+(x*c-y*t)*k,oy+((x*t+y*c)*e-z*f)*k],
      inverse:(a,b,z=0)=>{
        const dx=(a-ox)/k,dy=((b-oy)/k+z*f)/e
        return [dx*c+dy*t,dy*c-dx*t]
      }
    }
  }
  function paint(canvas,s,top,active,dragging) {
    const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height
    let { k, p }=camera(top,w,h)
    let quarterTurn=false
    const [,fabric,chair,rug,ink]=palette[s.material]
    ctx.clearRect(0,0,w,h)
    ctx.lineJoin='round'
    const path=(nodes,fill,stroke,width=1)=>{
      ctx.beginPath()
      nodes.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v))
      if (fill) {ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      if (stroke) {ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
    }
    const poly=(pts,...a)=>path(pts.map(p),...a)
    const line=(a,b,col,width=1)=>poly([a,b],null,col,width)
    const rect=(x,y,z,b,l,col)=>poly([[x,y,z],[x+b,y,z],[x+b,y+l,z],[x,y+l,z]],col)
    function box(x,y,z,b,l,r,col) {
      const X=x+b,Y=y+l,Z=z+r
      if(!top) {
        const side=quarterTurn?x:X
        poly([[side,y,z],[side,Y,z],[side,Y,Z],[side,y,Z]],shade(col,quarterTurn?-9:-21))
        poly([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],shade(col,quarterTurn?-21:-9))
      }
      rect(x,y,Z,b,l,shade(col,9))
    }
    function oval(x,y,z,rx,ry,col) {
      const [a,b]=p([x,y,z])
      ctx.fillStyle=col;ctx.beginPath()
      ctx.ellipse(a,b,rx*k,ry*k*(top?1:.495),0,0,Math.PI*2)
      ctx.fill()
    }
    function drum(x,y,z,r,high,col,base=r) {
      if(!top) {
        const [a,b]=p([x,y,z]),[c,d]=p([x,y,z+high]),R=r*k,B=base*k
        const g=ctx.createLinearGradient(a-R,b,a+R,b)
        g.addColorStop(0,shade(col,-4));g.addColorStop(.5,shade(col,-18));g.addColorStop(1,shade(col,-44))
        ctx.beginPath();ctx.ellipse(a,b,B,B*.495,0,0,Math.PI)
        ctx.lineTo(c-R,d);ctx.ellipse(c,d,R,R*.495,0,Math.PI,Math.PI*2)
        ctx.closePath();ctx.fillStyle=g;ctx.fill()
      }
      oval(x,y,z+high,r,r,shade(col,7))
    }
    function shadow(x,y,b,l,blur=15) {
      ctx.save();ctx.filter='blur('+blur+'px)'
      rect(x+.035,y+.025,0,b,l,'rgba(58,35,17,.25)')
      ctx.restore()
    }
    // Local wall coordinates allow the same marks to stay in perspective.
    function wallSide(axis,origin,fn){
      if (top) return
      const [x,y,z]=origin,[a,b]=p(origin)
      const [da,db]=p([x+(axis===0?1:0),y+(axis===1?1:0),z])
      const [dc,dd]=p([x,y,z-1])
      ctx.save();ctx.transform(da-a,db-b,dc-a,dd-b,a,b)
      fn((X,Y,B,L,col)=>{ctx.fillStyle=col;ctx.fillRect(X,Y,B,L)})
      ctx.restore()
    }
    let seed=721
    const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
    ctx.save()
    ctx.shadowColor='rgba(46,31,12,.22)';ctx.shadowBlur=42;ctx.shadowOffsetY=20
    box(-.1,-.1,-.14,W+.1,H+.1,.14,'#ac8d68')
    ctx.restore()
    const wood=['#d1ae86','#d2b08c','#e2c29e'][s.light]
    // Staggered boards, knots and hairline seams.
    for(let i=0;i<20;i++){
      let x=0
      while(x<W-.003){
        const b=Math.min(W-x, (x===0 ? .5 : 1.55)+rand()*.95),y=i*.21
        rect(x,y,0,b-.005,.205,shade(wood,Math.round(rand()*15-7)))
        for(let j=0;j<4;j++) {
          const r=x+b*.24*rand(), t=y+rand()*.2
          line([r,t],[r+b*rand()*.73,t],'rgba(117,70,27,.16)',.65)
        }
        x+=b
      }
    }
    box(-.1,-.1,0,W+.1,.1,2.7,'#eee2cd')
    box(-.1,0,0,.1,H,2.7,'#ded4c3')
    wallSide(0,[0,0,2.7],block=>{
      const g=ctx.createLinearGradient(0,0,W,2)
      g.addColorStop(0,'#d6cbb5');g.addColorStop(.6,'#f4e8d2');g.addColorStop(1,'#e7d5b8')
      block(0,0,W,2.7,g);block(0,2.6,W,.1,'#b49770')
    })
    wallSide(1,[0,0,2.7],block=>{
      block(0,0,H,2.7,'#cfbfaa');block(0,2.61,H,.09,'#8b6c4b')
      block(.52,.29,2.99,1.96,'#8e6542')
      const sky=ctx.createLinearGradient(0,.4,0,2.2)
      sky.addColorStop(0,['#aec9cb','#acc3c8','#d8946b'][s.light])
      sky.addColorStop(.73,['#fff8df','#f8f2e1','#ffe5be'][s.light])
      block(.58,.35,2.87,1.83,sky)
      ctx.save();ctx.beginPath();ctx.rect(.58,.35,2.87,1.83);ctx.clip()
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.moveTo(0,2.4)
        for(let i=0;i<=50;i++) ctx.lineTo(i*.08,1.33+j*.31+Math.sin(i*.16+j*2)*.24+rand()*.045)
        ctx.lineTo(4,2.4);ctx.closePath();ctx.fillStyle=['#b8c3b9','#9fad99','#7e9174'][j];ctx.fill()
      }
      ctx.restore()
      for(let i=1;i<4;i++) block(.55+i*.725,.34,.045,1.86,'#674c31')
      block(.55,.84,2.95,.047,'#674c31')
      block(.53,.29,.042,1.96,'#fcdeb8')
    })
    box(0,.48,.42,.11,3.07,.05,'#bc9167')
    if(top) rect(-.1,.53,0,.105,2.98,'#92b2b7')
    // A framed print drawn for this room.
    box(1.82,.018,1.16,1.71,.046,1.19,'#594731')
    wallSide(0,[1.855,.066,2.32],block=>{
      block(0,0,1.64,1.12,'#faf3e2')
      block(.09,.1,1.46,.92,'#ebddc1')
      ctx.beginPath();ctx.arc(.93,.48,.31,0,2*Math.PI);ctx.fillStyle=chair;ctx.fill()
      path([[.09,.78],[.64,.38],[1.55,.94],[1.55,1.02],[.09,1.02]],ink)
      path([[.6,1.02],[1.55,.51],[1.55,1.02]],fabric)
    })
    // Wool rug.
    shadow(1.05,.85,3.57,2.59,5)
    rect(1.05,.85,.016,3.57,2.59,rug)
    for(let i=0;i<31;i++) line([1.06,.89+i*.083,.02],[4.6,.89+i*.083,.02],'#ffffff36',1.2)
    for(const offset of [.11,.16,.24]){
      for(const x of [1.05+offset,4.62-offset]) rect(x,.85,.023,.017,2.59,ink)
    }
    for(let j=0;j<57;j++) {
      const x=1.06+j*.063
      line([x,3.44],[x,3.51+rand()*.024],rug,3)
    }
    // Cast window panes and their mullions across the floor.
    const rays=[[-.95,2.85],[-.17,1.85],[.94,4.2]][s.light]
    ctx.save()
    poly([[0,0],[W,0],[W,H],[0,H]],'#3925160a');ctx.clip()
    for(let i=0;i<4;i++){
      const y=.58+i*.725, end=rays[1],dy=rays[0]
      for (const [a,b] of [[.20,.746],[.77,1]]) {
        poly([[a*end,y+dy*a],[a*end,y+dy*a+.67],[b*end,y+dy*b+.67],[b*end,y+dy*b]],['#fff9de86','#fffadd91','#ffdd907e'][s.light])
      }
    }
    ctx.restore()
    function plant(x,y,z,size) {
      drum(x,y,z,size*.25,size*.39,'#e5d7bd',size*.19)
      oval(x,y,z+size*.39,size*.215,size*.215,'#68583a')
      for(let j=0;j<14;j++) {
        const angle=j*2.4, l=.15+rand()*.19
        const end=[x+size*Math.cos(angle)*l,y+size*Math.sin(angle)*l,z+size*(.53+rand()*.7)]
        line([x,y,z+size*.38],end,'#46503a',size*1.9)
        const [cx,cy]=p(end)
        ctx.save();ctx.translate(cx,cy);ctx.rotate((top?angle:Math.sign(Math.cos(angle))*(rand()*.83+.5)))
        const d=k*size*(rand()*.075+.09)
        ctx.beginPath();ctx.moveTo(0,-d);ctx.bezierCurveTo(d*.8,0,d*.22,d,0,d)
        ctx.bezierCurveTo(-d*.7,d*.4,-d*.5,-d*.63,0,-d)
        ctx.fillStyle=['#6c7748','#4b5b3a','#8a954e','#3a5031'][j%4];ctx.fill()
        path([[0,d],[0,-d*.78]],null,'#e5d29780',1.2);ctx.restore()
      }
    }
    shadow(.26,.27,.43,.49)
    plant(.39,.52,.01,1.14)
    // Open walnut bookcase.
    shadow(4.67,.04,.86,.37)
    box(4.62,.045,.01,.89,.06,1.63,'#64452e')
    for(const x of [4.62,5.47]) box(x,.05,.01,.04,.37,1.63,'#986642')
    for(let i=0;i<4;i++) {
      box(4.64,.05,.065+i*.39,.85,.39,.045,'#ae7e53')
      let x=4.7
      for(let j=0;j<(i===2?3:6);j++){
        const wid=.04+rand()*.052
        box(x,.17,.112+i*.39,wid,.245,.21+rand()*.115,['#c58756','#e5cb98','#ece3cf',ink,'#a4472c',fabric][(i+j)%6]);x+=wid+.015
      }
      if(i===2) drum(5.22,.28,.90,.102,.20,'#efdfc2',.13)
    }
    box(4.60,.04,1.62,.93,.41,.05,'#b27e53')
    plant(5.10,.23,1.67,.35)
    function seat(x,y,b,l,col) {
      shadow(x,y,b,l)
      for (const X of [x+.08,x+b-.14]) for (const Y of [y+.08,y+l-.14]) box(X,Y,.03,.07,.07,.16,'#684831')
      box(x,y,.16,b,l,.075,'#966b43')
      box(x+.01,y+.02,.235,b-.02,l-.025,.085,col)
      box(x+.025,y,.31,b-.05,.19,.49,col)
      for (const X of [x,x+b-.14]) box(X,y+.01,.29,.14,l-.01,.32,shadeHex(col,-8))
      const count=b>1?3:1, seg=(b-.30)/count
      for(let i=0;i<count;i++){
        const X=x+.15+i*seg
        box(X,y+.20,.30,seg-.009,l-.2,.14,shadeHex(col,5))
        box(X,y+.12,.445,seg-.011,.168,.393,col)
        line([X,y+.29,.84],[X+seg-.015,y+.29,.84],'#fffcda42',1.7)
        line([X+.012,y+l,.418],[X+seg-.024,y+l,.418],'#fffcda54',1.7)
      }
      if(count===3) {
        box(x+.21,y+.285,.44,.365,.168,.31,'#e1c9a3')
        box(x+b-.64,y+.285,.44,.39,.142,.28,chair)
        for(let i=0;i<6;i++) line([x+.222+i*.055,y+.454,.45],[x+.222+i*.055,y+.454,.742],'#a07f5d',1.7)
      }
      if(quarterTurn)box(x,y+.01,.29,.14,l-.01,.32,shadeHex(col,-8))
    }
    function shadeHex(col,n) {return '#'+col.slice(1).match(/../g).map(t=>clamp(parseInt(t,16)+n,0,255).toString(16).padStart(2,'0')).join('')}
    seat(s.x-1.24,s.y,2.48,D,fabric)
    const project = p
    quarterTurn=true
    p=([x,y,z])=>project([.58+y-2.63,3.54-(x-.58),z])
    seat(.58,2.63,.91,.99,chair)
    p=project
    quarterTurn=false
    // Slender reading lamp and a tapered shade.
    drum(5.16,.87,.02,.18,.04,'#454335')
    drum(5.16,.87,.06,.014,1.36,'#504b37')
    drum(5.16,.87,1.42,.13,.29,'#fff4d9',.26)
    const {u,v}=s
    ctx.save();ctx.filter='blur(12px)';oval(u+.055,v,.025,.48,.48,'#4c311d55');ctx.restore()
    drum(u,v,.035,.137,.31,'#8f5d3b',.253)
    drum(u,v,.34,R,.05,'#b38151')
    for(let j=0;j<12;j++) {
      const t=(j-6)*.066, len=Math.sqrt(R*R-t*t)-.02
      line([u-len,v+t,.39],[u+len,v+t,.39],'#4b250f28',1.15)
    }
    box(u-.27,v-.06,.392,.277,.207,.04,'#f6ebd1')
    box(u-.265,v-.06,.432,.266,.21,.011,ink)
    rect(u-.24,v+.023,.445,.086,.064,chair)
    drum(u+.18,v-.04,.39,.06,.087,'#f6f2dd')
    oval(u+.18,v-.04,.48,.05,.05,'#523321')
    if(s.light!==1) {
      ctx.save();ctx.globalCompositeOperation='source-atop'
      ctx.fillStyle=s.light===0?'#9bbcd011':'#cc681722'
      ctx.fillRect(0,0,w,h);ctx.restore()
    }
    if(top||dragging) {
      ctx.save();ctx.lineWidth=4;ctx.strokeStyle='#aa481b';ctx.setLineDash([10,6])
      if(active===1) {
        ctx.beginPath();ctx.ellipse(...p([u,v,.39]),(R+.05)*k,(R+.05)*k*(top?1:.495),0,0,Math.PI*2);ctx.stroke()
      } else {
        const X=s.x-1.29, Y=s.y-.04
        poly([[X,Y,.42],[X+2.58,Y,.42],[X+2.58,Y+1.04,.42],[X,Y+1.04,.42],[X,Y,.42]],null,'#aa481b',4)
      }
      ctx.restore()
    }
    if(top) {
      function ruler(x,y,end,color) {
        line([x,y],[x,end],color,3)
        for(const q of [y,end])line([x-.06,q],[x+.06,q],color,3)
      }
      const a=clamp(u,s.x-1.24,s.x+1.24),b=s.y+D
      if(a===u) ruler(u,b,v-R,'#8e3014')
      else{
        const length=Math.hypot(u-a,v-b)
        line([a,b],[u-(u-a)*R/length,v-(v-b)*R/length],'#8e3014',3)
      }
      ruler(u,v+R,H,'#8e3014')
    }
  }

  function toggle(root, selector, key) {
    root.querySelectorAll(selector).forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.val===String(key))))
  }
  function buttons(name,list,selected) {
    return '<div class="lab-keys">'+list.map((label,i)=>
      '<button data-set="'+name+'" data-val="'+i+'" aria-pressed="'+(selected===i)+'">'+label+'</button>').join('')+'</div>'
  }
  function bar(key,name,min,max,value,unit='') {
    return '<label class="lab-fader"><span>'+name+'</span><input aria-label="'+name+'" data-bar="'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'">'+
      '<output>'+value+unit+'</output></label>'
  }
  function bindDrag(canvas,start,move,end) {
    let track
    function pointer(event) {
      const b=canvas.getBoundingClientRect()
      return [(event.clientX-b.left)*canvas.width/b.width,(event.clientY-b.top)*canvas.height/b.height]
    }
    canvas.onpointerdown=e=>{
      if(track || e.button!==0) return
      const origin=start(...pointer(e))
      if(!origin)return
      track={origin,id:e.pointerId}
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(track&&track.id===e.pointerId)move(track.origin,...pointer(e))
    }
    canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
      if(track&&track.id===e.pointerId){track=null;end?.()}
    }
  }
  function space(root) {
    const saved=read('room',null)
    let s=validRoom(saved)?{...saved}:{...HOME}, top=0,active=1,dragging=false,raf
    root.innerHTML=`<section class="lab-panel lab-space">
      <div class="lab-tools">${buttons('view',['立体','平面'],0)}
        <span class="lab-dims">5.60 × 4.20 m</span>
        <button class="lab-reset" data-set="reset" aria-label="重置布局">${icon('rotate-2')} 重置</button>
      </div>
      <div class="lab-room"><canvas width="1000" height="848" aria-label="客厅模型，可拖动沙发或茶几，也可以使用下方滑杆"></canvas></div>
      <div class="lab-measures">${['沙发与茶几','单椅与茶几','茶几前方'].map(t=>'<div><span>'+t+'</span><strong></strong> cm</div>').join('')}</div>
      <p class="lab-cue" aria-live="polite"></p>
      <div class="lab-tools">${buttons('active',['沙发','茶几'],active)}<span class="lab-dims">可在图中拖动</span></div>
      ${bar('a','距左墙',0,100,50)}${bar('b','距后墙',0,100,50)}
      <div class="lab-row"><span>日光</span>${buttons('light',['晨光','午后','夕照'].map((x,i)=>icon(['sunrise','sun','sunset'][i],16)+x),s.light)}</div>
      <div class="lab-row"><span>软装</span>${buttons('material',palette.map(([name,col])=>'<i style="background:'+col+'"></i>'+name),s.material)}</div>
      <button class="lab-main" data-set="save">${icon('device-floppy')} 保存布局</button>
      <p class="lab-foot">距墙位置从茶几圆心或沙发后沿中点量起。本练习要求沙发净距 40–55 cm，单椅旁留 55 cm 以上，茶几前方留 90 cm 以上。仅用于体验比例，不作施工依据。保存会更新本机的上一份布局。</p>
    </section>`
    const canvas=root.querySelector('canvas')
    const sliders=Array.from(root.querySelectorAll('input'))
    const labels=root.querySelectorAll('.lab-measures strong')
    const cueEl=root.querySelector('.lab-cue')
    const keys=()=>active?['u','v']:['x','y']
    function refresh() {
      const ranges=limits(s)
      sliders.forEach((el,i)=>{
        const key=keys()[i], [a,b]=ranges[key]
        el.min=cm(a);el.max=cm(b);el.value=cm(s[key])
        el.nextElementSibling.textContent=cm(s[key])+' cm'
        el.setAttribute('aria-valuetext',cm(s[key])+' 厘米')
      })
      toggle(root,'[data-set="active"]',active)
      distances(s).forEach((value,i)=>{
        labels[i].textContent=value
        labels[i].classList.toggle('lab-alert',i===0?value<40||value>55:i===1?value<55:value<90)
      })
      const t=cue(s)
      if (cueEl.textContent!==t)cueEl.textContent=t
      if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint(canvas,s,top,active,dragging)})
    }
    function relocate(a,b) {
      const [x,y]=keys(), ranges=limits(s)
      s[x]=clamp(cm(a)/100,...ranges[x]);s[y]=clamp(cm(b)/100,...ranges[y]);refresh()
    }
    sliders.forEach(el=>el.oninput=()=>relocate(...sliders.map(el=>Number(el.value)/100)))
    root.querySelectorAll('[data-set]').forEach(el=>el.onclick=()=>{
      const key=el.dataset.set, val=+el.dataset.val
      if(key==='save') {
        if(store('room',s)) window.GW.toast('已保存布局，下次打开会自动恢复。')
        return
      }
      if(key==='view')top=val
      else if(key==='active')active=val
      else if(key==='reset') {
        s={...HOME};active=1;top=0
      } else s[key]=val
      toggle(root,'[data-set="view"]',top)
      toggle(root,'[data-set="light"]',s.light)
      toggle(root,'[data-set="material"]',s.material)
      refresh()
    })
    bindDrag(canvas,(a,b)=>{
      const {inverse}=camera(top,canvas.width,canvas.height)
      const [x,y]=inverse(a,b,.40)
      if(Math.hypot(s.u-x,s.v-y)<.62)active=1
      else if(Math.abs(s.x-x)<1.34&&y>=s.y-(top ? .10 : .82)&&y<=s.y+1.31)active=0
      else return false
      const [X,Y]=keys()
      dragging=true;refresh()
      return [x-s[X],y-s[Y],inverse]
    },([dx,dy,inverse],a,b)=>{
      const [x,y]=inverse(a,b,.40)
      relocate(x-dx,y-dy)
    },()=>{dragging=false;refresh()})
    refresh()
    return ()=>cancelAnimationFrame(raf)
  }

  const exercises = [
    ['先读到展名','哪一张让「秋山」比日期更醒目？','观察字号和字重。先确定一个需要读者记住的词，再降低其余信息的视觉分量。'],
    ['一条看不见的线','哪一张的三行文字共用左侧对齐线？','看每行第一个字的起点。共同的左边界让视线换行时有固定落点。'],
    ['两场放映','哪一张更容易看清时间和片名的对应关系？','时间与片名属于同一组。把组内距离缩短，组与组之间拉开，留白便能代替分隔符。'],
    ['让小字读得清','哪张海报的小字与底色明度反差更大？','把两版想象成黑白图。色相不同的前景和背景，灰度值可能很接近。小字更需要足够的明暗反差。'],
    ['统一栏目符号','哪一张的同级栏目使用了相同标记？','重复的大小、形状和位置传达相同的层级，换成不同图形就容易被理解成不同功能。'],
    ['调整行距','哪一个版本的正文行间空白更多？','紧凑的大标题和小字号的连续正文通常需要不同的行距。正文既要能分清行，也要保持段落整体感。']
  ]
  function poster(index,good,id) {
    let content=''
    const text=(x,y,t,size=13,col='#282522',weight=500)=>
      '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+col+'" font-weight="'+weight+'">'+t+'</text>'
    const field=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
    const disc=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
    const red='#b54425', navy='#2b4346', sand='#e6d4ac'
    switch(index) {
      case 0: case 1: {
        const size=index===0&&!good?16:31, equal=index===1&&!good
        content=disc(123,35,20,red)+'<path d="M0 94L57 35 117 94 143 61 180 95V113H0" fill="'+navy+'"/>'+
          text(17,155,'秋山',size,navy,750)+text(equal?40:17,180,'山林摄影展',14)+
          text(equal?75:17,207,'10.16 — 11.08',size===16?16:12,red,600)
        break
      }
      case 2:
        content=field(0,0,180,225,navy)+text(15,34,'周六放映',19,sand,700)+field(15,48,146,1,sand)+
          text(15,77,'14:00',14,'#efaa74')+text(15,good?99:115,'倾听一座城',17,'#fff2da')+
          text(15,151,'16:30',14,'#efaa74')+text(15,good?173:189,'一条河的回声',17,'#fff2da')
        break
      case 3: {
        const col=good?'#fff5dd':'#d78162'
        content=field(0,0,180,225,red)+disc(90,69,48,sand)+disc(70,69,28,red)+
          text(15,155,'日食观测',22,'#fff5dd',700)+text(15,184,'请提前登记入场',13,col)+text(15,205,'天文馆 · 一层',13,col)
        break
      }
      case 4:
        content=text(17,39,'目录',22,navy,750)
        ;['水之边','野花图录','行人与桥'].forEach((t,i)=>{
          const y=78+53*i
          content+=field(15,y-22,150,1,'#bda986')+text(42,y+11,t,15,navy)+
            (good||!i?disc(23,y+5,5,red):i===1?field(18,y,10,10,red):field(15,y+3,16,4,red))
        })
        break
      case 5:
        content=field(0,0,180,40,navy)+text(15,27,'在海边',18,sand,650)
        ;['太阳落到海平面时，','有人把椅子搬到窗前。','窗框将海和天空分开。','我向后退了一步，','夕阳刚好落在桌上。'].forEach((t,i)=>{
          content+=text(15,77+i*(good?26:15),t,14)
        })
        break
    }
    return '<button class="lab-poster" data-choice="'+id+'" aria-pressed="false" aria-label="选择方案 '+(id?'B':'A')+'"><svg viewBox="0 0 180 225" aria-hidden="true">'+field(0,0,180,225,'#f2e7cc')+content+'</svg><b>方案 '+(id?'B':'A')+'</b></button>'
  }
  function landscape(canvas,point,target,show,round) {
    const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height
    const tones=[
      ['#dfe4de','#eddabe','#a9b9ad','#66817a','#293d3c','#bd4524'],
      ['#9dacbf','#e7ccbd','#a8a9b8','#746f7d','#3d394a','#fff1bb'],
      ['#e8ddbd','#f5cb9f','#c9986d','#976549','#593c35','#ab3218']
    ][round%3]
    const sky=ctx.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,tones[0]);sky.addColorStop(.74,tones[1])
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
    for(let i=0;i<3;i++){
      ctx.beginPath();ctx.moveTo(0,h)
      for(let x=0;x<=w;x+=3) {
        const t=x/w
        ctx.lineTo(x,h*(.8+i*.085+Math.sin(6*t+i*3)*.058+Math.sin(19*t+i*.9)*.022+Math.sin(88*t+i)*.006))
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=tones[2+i];ctx.fill()
    }
    const cx=point[0]*w,cy=point[1]*h
    ctx.fillStyle=tones[5];ctx.beginPath();ctx.arc(cx,cy,.069*h,0,Math.PI*2);ctx.fill()
    if(show) {
      ctx.lineWidth=3;ctx.strokeStyle='#253636b5';ctx.setLineDash([8,7])
      for(const t of [1/3,2/3]) {
        ctx.beginPath();ctx.moveTo(t*w,0);ctx.lineTo(t*w,h);ctx.moveTo(0,t*h);ctx.lineTo(w,t*h);ctx.stroke()
      }
      ctx.setLineDash([]);ctx.lineWidth=4
      ctx.beginPath();ctx.arc(target[0]*w,target[1]*h,.08*h,0,Math.PI*2);ctx.stroke()
    }
  }
  function colorScore(goal,guess) {
    const turn=Math.abs(goal[0]-guess[0])
    const hue=Math.min(turn,360-turn)
    return Math.max(0,100-Math.round(.51*hue+.36*Math.abs(goal[1]-guess[1])+.85*Math.abs(goal[2]-guess[2])))
  }
  function placeScore(point,target) {
    const distance=Math.hypot(point[0]-target[0],point[1]-target[1])
    // At integer-percentage slider resolution, 33% and 67% are exact hits.
    return distance<=.005 ? 100 : Math.max(0,100-Math.round(185*distance))
  }

  function practice(root, initialMode=0) {
    const clean=()=>({hits:0,sum:0,best:0})
    let mode=[0,1,2].includes(initialMode)?initialMode:0
    const cache=read('practice',[])
    const stats=[0,1,2].map((_,i)=>{
      const v=cache?.[i]
      return v&&[v.hits,v.sum,v.best].every(n=>Number.isSafeInteger(n)&&n>=0)&&v.best<=100&&v.sum<=100*v.hits?v:clean()
    })
    function round() {
      const stat=stats[mode], count=stat.hits, index=count%exercises.length
      const target=[[2/3,1/3],[1/3,2/3],[1/3,1/3],[2/3,2/3]][count%4]
      const point=[.5,.48]
      const goal=[(17+count*137)%360,42+count*29%45,35+count*23%38]
      const guess=[(goal[0]+101)%360,50,55]
      const hsl=arr=>'hsl('+arr[0]+', '+arr[1]+'%, '+arr[2]+'%)'
      const correct=Number(Math.random()>=.5)
      let choice=-1, done=false
      const place=(target[0]<.5?'左':'右')+(target[1]<.5?'上':'下')
      const [title,brief]=mode===0?['找到'+place+'的交点','轻触或拖动圆盘，将圆心放在画面'+place+'方的三分线交点。']
        :mode===1?['配出同一种颜色','调整右侧色块，让两块颜色尽可能接近。先试色相，再比较明暗和浓淡。']:exercises[index]
      root.innerHTML=`<section class="lab-panel lab-practice">
        ${buttons('mode',['构图','调色','版式'],mode)}
        <div class="lab-stats"></div>
        <h2>${title}</h2><p class="lab-brief">${brief}</p>
        ${mode===0?
          '<canvas class="lab-landscape" width="900" height="600" role="img" aria-label="山景构图练习"></canvas>'+
          bar('x','横向',5,95,50,'%')+bar('y','纵向',7,93,48,'%')
          :mode===1?
          '<div class="lab-swatches"><div style="background:'+hsl(goal)+'"></div><div></div></div><div class="lab-names"><span>目标色</span><span>我的颜色</span></div>'+
          bar('h','色相',0,359,guess[0],'°')+bar('s','饱和度',0,100,guess[1],'%')+bar('l','亮度',0,100,guess[2],'%')
          :'<div class="lab-compare">'+poster(index,correct===0,0)+poster(index,correct===1,1)+'</div>'}
        <section aria-live="polite" class="lab-result" hidden></section>
        <button class="lab-main">${icon('check')} 查看结果</button>
        <p class="lab-foot">${['按圆心到交点的距离计分。三分法只是观察画面的一种方法。','按色相环上的最短距离、饱和度和亮度差计分，满分 100 分。','按题目指定的排版原则作答。每题答对得 100 分。'][mode]}</p>
      </section>`
      const summary=root.querySelector('.lab-stats')
      function tally() {
        summary.innerHTML='<span>已练 '+stat.hits+' 次</span><span>均分 '+(stat.hits?Math.round(stat.sum/stat.hits):'—')+'</span><span>最佳 '+(stat.hits?stat.best:'—')+'</span>'
      }
      tally()
      root.querySelectorAll('[data-set="mode"]').forEach(el=>el.onclick=()=>{
        if(+el.dataset.val!==mode){mode=+el.dataset.val;round()}
      })
      const main=root.querySelector('.lab-main')
      const sliders=Array.from(root.querySelectorAll('[data-bar]'))
      const canvas=root.querySelector('canvas')
      const posters=root.querySelectorAll('[data-choice]')
      function update() {
        sliders.forEach((el,i)=>{
          el.value=mode===0?Math.round(point[i]*100):guess[i]
          el.nextElementSibling.textContent=el.value+(mode===1&&i===0?'°':'%')
        })
        if (mode===0) landscape(canvas,point,target,done,count)
        else if(mode===1) {
          root.querySelector('.lab-swatches div:last-child').style.background=hsl(guess)
          const [h,s,l]=guess
          const colors=[0,60,120,180,240,300,360].map(n=>hsl([n,s,l]))
          sliders[0].style.background='linear-gradient(to right,'+colors.join(',')+')'
          sliders[1].style.background='linear-gradient(to right,'+hsl([h,0,l])+','+hsl([h,100,l])+')'
          sliders[2].style.background='linear-gradient(to right,#111,'+hsl([h,s,50])+',#fff)'
        } else {
          posters.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===choice)))
          main.disabled=choice<0
        }
      }
      sliders.forEach((el,i)=>el.oninput=()=>{
        if(done)return
        if(mode===0)point[i]=+el.value/100
        else guess[i]=+el.value
        update()
      })
      if(canvas) {
        const move=(_,x,y)=>{
          if(done)return
          point[0]=clamp(x/canvas.width,.05,.95);point[1]=clamp(y/canvas.height,.07,.93);update()
        }
        bindDrag(canvas,(x,y)=>{move(null,x,y);return !done},move)
      }
      posters.forEach((el,i)=>el.onclick=()=>{if(!done){choice=i;update()}})
      update()
      main.onclick=()=>{
        if(done) {
          round();root.querySelector('.lab-panel').scrollIntoView({block:'start',behavior:'instant'});return
        }
        if(mode===2&&choice<0)return
        done=true
        let score, explanation
        if(mode===0) {
          score=placeScore(point,target)
          update()
          const dir=(Math.abs(point[0]-target[0])<.015?'':point[0]<target[0]?'向右':'向左')+(Math.abs(point[1]-target[1])<.015?'':point[1]<target[1]?'向下':'向上')
          explanation=(dir?'圆心再'+dir+'移动一点，就会更接近交点。':'圆心已经贴近交点。')+'看着虚线，比较大块留白和圆盘的分量，感受视线向哪一侧移动。'
        } else if(mode===1) {
          score=colorScore(goal,guess)
          const [h,s,l]=goal
          const dh=(h-guess[0]+540)%360-180
          const hints=[Math.abs(dh)>6?'色相'+(dh>0?'增加':'减小')+Math.abs(dh)+'°':'', Math.abs(s-guess[1])>4?s>guess[1]?'提高饱和度':'降低饱和度':'',Math.abs(l-guess[2])>3?l>guess[2]?'提高亮度':'降低亮度':''].filter(Boolean)
          explanation='目标色的 HSL 为 '+h+'° / '+s+'% / '+l+'%。'+(hints.length?'可以试着'+hints.join('、')+'。':'色相、浓淡和明暗已经非常接近。')
        } else {
          score=correct===choice?100:0
          explanation='答案是方案 '+(correct?'B':'A')+'。'+exercises[index][2]
          posters[correct].querySelector('b').textContent+=' · 正确'
          posters.forEach(el=>el.disabled=true)
        }
        sliders.forEach(el=>el.disabled=true)
        stat.hits++;stat.sum+=score;stat.best=Math.max(stat.best,score)
        store('practice',stats);tally()
        const result=root.querySelector('.lab-result')
        result.hidden=false
        result.innerHTML='<strong>'+score+' 分</strong><p>'+explanation+'</p>'
        main.innerHTML='下一题 '+icon('arrow-right')
        main.scrollIntoView({block:'nearest',behavior:'instant'})
      }
    }
    round()
  }
  if(typeof module!=='undefined' && module.exports) {
    module.exports={HOME,limits,validRoom,distances,cue,camera,colorScore,placeScore,exercises,poster}
  } else {
    window.mountLab=(root,mode,initialMode)=>mode==='space'?space(root):practice(root,initialMode)
  }
})()
