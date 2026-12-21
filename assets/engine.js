(function (scope) {
  "use strict";
  // Count local calendar dates, independent of DST and of the device's UTC offset.
  const day=d=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)
  const date=n=>new Date(n*86400000).toISOString().slice(0,10)
  const mod=(n,k)=>((n%k)+k)%k
  const sunday=n=>n-mod(n+4,7)
  const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
  const hex=values=>'#'+values.map(x=>Math.min(255,Math.max(0,Math.round(x))).toString(16).padStart(2,'0')).join('').toUpperCase()
  function light(s){
    const c=rgb(s).map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
  }
  function ratio(a,b){
    const x=light(a),y=light(b)
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
  }
  function hsl(c){
    const [r,g,b]=rgb(c).map(n=>n/255)
    const v=Math.max(r,g,b),n=Math.min(r,g,b),d=v-n,l=(v+n)/2
    const h=!d?0:v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d
    return [mod(h*60,360),d?d/(1-Math.abs(2*l-1)):0,l]
  }
  function fromHsl(h,s,l){
    const a=s*Math.min(l,1-l)
    return hex([0,8,4].map(n=>{const k=mod(n+h/30,12);return 255*(l-a*Math.max(-1,Math.min(1,k-3,9-k)))}))
  }
  function palette(base,mode){
    const [h,s,l]=hsl(base)
    const steps={adjacent:[-55,-25,0,25,55],opposite:[-12,0,0,180,192],split:[-10,10,0,150,210],tone:[0,0,0,0,0]}
    return (steps[mode]||steps.tone).map((angle,i)=>{
      if(i===2)return base.toUpperCase()
      const hue=h+angle, val=[.16,.33,l,.71,.87][i]
      return fromHsl(hue,s*(i===4?.8:1),val)
    })
  }
  function analyze(pixels,w,h){
    const bins=new Map(), tones=[0,0,0,0,0,0,0,0,0]
    let n=0,sum=0,xsum=0,ysum=0,wt=0
    const ys=new Float32Array(w*h)
    for(let i=0;i<w*h;i++){
      const j=i*4,a=pixels[j+3]/255
      const r=pixels[j]*a+255*(1-a),g=pixels[j+1]*a+255*(1-a),b=pixels[j+2]*a+255*(1-a)
      const y=.299*r+.587*g+.114*b
      ys[i]=y;tones[Math.min(8,Math.floor(y*9/256))]++;n++;sum+=y
      const key=((r>>5)<<6)|((g>>5)<<3)|(b>>5)
      let bin=bins.get(key)
      if(!bin){bin=[0,0,0,0];bins.set(key,bin)}
      bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++
    }
    for(let i=0;i<w*h;i++){
      const x=i%w,y=Math.floor(i/w)
      const t=(x?Math.abs(ys[i]-ys[i-1]):0)+(y?Math.abs(ys[i]-ys[i-w]):0)
      wt+=t;xsum+=t*(x+.5);ysum+=t*(y+.5)
    }
    const colors=[]
    for(const bin of [...bins.values()].sort((a,b)=>b[3]-a[3])){
      const color=bin.slice(0,3).map(v=>v/bin[3])
      if(colors.some(c=>Math.hypot(...color.map((v,i)=>v-c[i]))<55))continue
      colors.push(color);if(colors.length===5)break
    }
    const counts=colors.map(()=>0)
    for(const a of bins.values()){
      const distances=colors.map(c=>c.reduce((t,s,k)=>t+(s-a[k]/a[3])**2,0))
      counts[distances.indexOf(Math.min(...distances))]+=a[3]
    }
    const swatches=colors.map((c,i)=>({color:hex(c),area:counts[i]/n})).sort((a,b)=>b.area-a.area)
    return {tones,swatches,mean:sum/n,center:wt?[xsum/wt/w,ysum/wt/h]:null}
  }
  scope.Engine={day,date,mod,sunday,rgb,hex,hsl,fromHsl,palette,ratio,light,analyze}
})(globalThis)
