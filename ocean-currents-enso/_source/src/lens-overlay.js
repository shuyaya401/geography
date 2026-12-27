import {streamline} from './streamline.js'
import {arcBetween,badgeAt} from './lens-math.js'
import {sampleDay,compass} from './daily.js'
import {circle,path,text} from './draw.js'
import {clamp,D,lon,lat} from './data.js'
const id=n=>document.getElementById(n)
const steps=[.25,.5,1,2,3,5,10,15,20,30,45,60,90]
const choose=n=>steps.find(v=>v>=n)??90
const inside=(p,[x,y,z],margin=0)=>z>.12&&x>margin&&y>margin&&x<p.w-margin&&y<p.h-margin
const pos=(v,pos,neg)=>Math.abs(v).toFixed(2)+'°'+(Math.abs(v)<.001?'':v>0?pos:neg)

// Canvas bearings use the local tangent plane, not a compass fixed to the screen.
function dart(c,p,m,x,y,len,selected,shade='#fff1b5'){
 const [u,v]=p.vector(m.lo,m.la,m.u,m.v)
 if(m.bearing==null||Math.hypot(u,v)<.005)return
 c.save();c.translate(x,y);c.rotate(Math.atan2(v,u))
 const a=selected?11:-len*.5,b=selected?len+6:len*.5,t=.34*len
 const fg=selected?shade:'#e7ffffeb'
 c.beginPath();c.moveTo(a,0);c.lineTo(b,0)
 c.moveTo(b-t,-t*.66);c.lineTo(b,0);c.lineTo(b-t,t*.66)
 c.strokeStyle='#001326d9';c.lineWidth=selected?5:4;c.stroke()
 c.strokeStyle=fg;c.lineWidth=selected?2.75:2;c.stroke()
 c.restore()
}

// Only iterate the visible part of the geographic graticule. A geographic
// lattice keeps arrows attached to the same water as the globe turns.
function geography(g,p,data,points){
 const {c,f}=g,{graticule,bearings}=g.s.ocean
 if(!graticule&&!bearings)return
 const span=Math.asin(Math.min(1,Math.hypot(p.cx,p.cy)/p.r))/D
 const ymin=Math.max(-89.8,p.lat-span),ymax=Math.min(89.8,p.lat+span)
 const limit=Math.abs(p.lat)+span>=89?180:Math.asin(Math.min(1,Math.sin(span*D)/Math.cos(p.lat*D)))/D
 const xmin=p.lon-limit,xmax=p.lon+limit
 function each(a,b,step,fn){
  for(let k=Math.ceil(a/step);k<=Math.floor(b/step);k++)fn(k*step)
 }
 c.save()
 c.beginPath();c.arc(p.cx,p.cy,p.r-.5,0,2*Math.PI);c.clip()
 const labels=[]
 const hud=(x,y)=>y>p.h-(g.s.ocean.duo?83:51)-(g.w<=540&&g.s.ocean.thermal?45:0)&&x<Math.max(460,g.w*.41)||
  y>p.h-65&&x>p.w-(g.s.ocean.thermal?427:155)||
  x<Math.max(165,f*12)&&y<Math.max(127,f*8.5)||y<(g.w<=685?108:75)&&x>p.w-g.switchWidth-65
 if(graticule){
  const spacing=choose(clamp(f*6,75,152)/p.r/D)
  const fs=clamp(f*.79,11,17)
  const curve=(lo,axisStart,axisEnd,parallel)=>{
   const pieces=Math.max(8,Math.min(500,Math.ceil((axisEnd-axisStart)*D*p.r/10)))
   let active=false,label=null
   for(let i=0;i<=pieces;i++){
    const t=axisStart+(axisEnd-axisStart)*i/pieces
    const xyz=parallel?p.point(t,lo):p.point(lo,t)
    if(!inside(p,xyz,-26)){active=false;continue}
    const [x,y,z]=xyz
    if(!active)c.moveTo(x,y);else c.lineTo(x,y)
    active=true
    if(!hud(x,y)&&z>.36&&x>32&&x<p.w-32&&y>78&&y<p.h-78){
     const distance=parallel?Math.abs(x-p.w*.18):Math.abs(y-p.h*.76)
     if(!label||distance<label.d)label={d:distance,x,y,txt:parallel?lat(lo):lon(lo)}
    }
   }
   if(label&&!points.some(q=>Math.abs(label.x-q[0])<50&&Math.abs(label.y-q[1])<39)&&!labels.some(a=>Math.abs(a.x-label.x)<fs*4&&Math.abs(a.y-label.y)<fs*2))labels.push(label)
  }
  c.beginPath()
  each(xmin,xmax,spacing,x=>curve(x,ymin,ymax,false))
  each(ymin,ymax,spacing,y=>curve(y,xmin,xmax,true))
  c.strokeStyle='#c6edff40';c.lineWidth=1;c.stroke()
  for(const a of labels)text(c,a.txt,a.x,a.y,fs,'#c8e7f5','center',500,'#031627ed')
 }
 if(bearings){
  const gap=clamp(f*4.6,49,88),d=gap/p.r/D
  const ys=choose(d)
  each(ymin,ymax,ys,la=>{
   const xs=choose(d/Math.max(.1,Math.cos(la*D)))
   each(xmin,xmax,xs,lo=>{
    const pt=p.point(lo,la)
    if(pt[2]<.42||!inside(p,pt,18))return
    if(labels.some(t=>Math.abs(pt[0]-t.x)<f*2.45&&Math.abs(pt[1]-t.y)<f*1.48))return
    if(points.some(q=>Math.hypot(pt[0]-q[0],pt[1]-q[1])<50))return
    if(hud(pt[0],pt[1]))return
    const m=!g.fineRelief?.land(lo,la)&&sampleDay(data,lo,la)
    if(!m||m.speed<.035)return
    dart(c,p,m,pt[0],pt[1],clamp(f*1.24,14,22),false)
   })
  })
 }
 c.restore()
}

function scaleBar(p){
 const bar=id('distance')
 if(!bar)return
 const span=Math.min(122,p.w*.205)
 const d=[5,10,20,50,100,200,500,1000,2000,3000,5000].filter(k=>2*p.r*Math.sin(k/12742)<=span).at(-1)??5
 const width=2*p.r*Math.sin(d/12742)
 bar.style.width=width.toFixed(2)+'px'
 bar.textContent=d+' km'
 const z=id('magnification')
 if(z)z.textContent=Number(p.zoom.toFixed(1))+'×'
}


// Read off a continuous coordinate on a sampled curve (distance or clock).
function onLine(points,value,key='d'){
 let lo=0,hi=points.length-1
 while(lo+1<hi){
  const mid=(lo+hi)>>1
  if(points[mid][key]<=value)lo=mid
  else hi=mid
 }
 const a=points[lo],b=points[hi],k=clamp((value-a[key])/Math.max(b[key]-a[key],1e-8),0,1)
 return [a.x+k*(b.x-a.x),a.y+k*(b.y-a.y),a.d+k*(b.d-a.d)]
}
function drawStream(g,p,data,pin){
 const {c,f}=g
 const lock=[pin,p.w,p.h,p.lon,p.lat,p.zoom,g.s.date,!!g.fineRelief].join(',')
 if(lock!==g.selectedLine?.lock){
  const points=streamline(data,p,pin,g.fineRelief?.land)
  g.selectedLine={lock,points}
 }
 const line=g.selectedLine.points
 if(!line)return false
 const first=line[0],last=line.at(-1)
 const d0=first.d,d1=last.d,w=clamp(f*.092,1.28,2.12)
 c.save()
 c.beginPath()
 for(const {x,y} of line)c.lineTo(x,y)
 c.lineJoin=c.lineCap='round'
 c.strokeStyle='#031421dd';c.lineWidth=w+2.85;c.stroke()
 c.strokeStyle='#ffda83';c.lineWidth=w;c.stroke()
 // Static heads stay readable on pause. Their axis follows a short arc, not
 // a straight chord through a bend, and a tapered pulse travels underneath.
 const separation=clamp(f*5.6,65,116),size=clamp(f*.65,8.8,14.5)
 const firstHead=first.time+((g.t-first.time)%3.9+3.9)%3.9
 for(let t=firstHead;t<=last.time;t+=3.9){
  const [x,y,d]=onLine(line,t,'time')
  const len=Math.min(d-d0,clamp(f*1.45,19,34))
  if(len<1)continue
  for(let j=0;j<7;j++){
   const [u,v]=onLine(line,d-len*(1-j/7)),[a,b]=onLine(line,d-len*(1-(j+1)/7))
   c.beginPath();c.moveTo(u,v);c.lineTo(a,b);c.lineWidth=w+.26*j;c.strokeStyle='rgba(255,255,233,'+(.12+.14*j)+')';c.stroke()
  }
  circle(c,x,y,w*1.26,'#fffef4')
 }
 for(let s=0;s<2;s++){
  const side=s===0?1:-1
  const end=(side>0?d1:-d0)
  if(end<26)continue
  const count=Math.max(1,Math.floor((end-27)/separation)+1)
  for(let i=0;i<count;i++){
   const d=side*(end<separation?Math.max(17,end*.72):27+(i+.38)*(end-27)/count)
   const [x,y]=onLine(line,d),[u,v]=onLine(line,d-size)
   const r=Math.max(.01,Math.hypot(x-u,y-v))
   const dx=(x-u)/r,dy=(y-v)/r
   const shape=[[x+.14*size*dx,y+.14*size*dy],[u-dy*size*.51,v+dx*size*.51],
    [u+dx*size*.28,v+dy*size*.28],[u+dy*size*.51,v-dx*size*.51]]
   c.beginPath();for(const a of shape)c.lineTo(...a)
   c.closePath();c.strokeStyle='#082334';c.lineWidth=2.8;c.stroke()
   c.fillStyle='#ffe89c';c.fill()
  }
 }
 c.restore()
 return true
}

function km(a,b){
 const dx=Math.sin((a.lo-b.lo)*D*.5),dy=Math.sin((a.la-b.la)*D*.5)
 const h=dy*dy+Math.cos(a.la*D)*Math.cos(b.la*D)*dx*dx
 return Math.round(12742*Math.asin(Math.sqrt(Math.min(1,h))))
}
const colors=['#ffe69e','#94efff']
function comparePoints(g,p,data,locs,probe,preset){
 const c=g.c,markers=[]
 for(const ll of locs){
  const xyz=p.point(...ll)
  const m=sampleDay(data,...ll,g.nearTemp)
  if(m&&inside(p,xyz))markers.push({...m,x:xyz[0],y:xyz[1]})
 }
 probe.toggleAttribute('data-fixed',markers.length>0)
 if(markers.length===0){
  probe.textContent='点按两处海面，比较流速和位温'
  return
 }
 const [a,b]=markers
 if(b){
  const pair=arcBetween(p,a,b)
  path(c,pair,'#061a31b0',3.3)
  path(c,pair,'#ffffffeb',1.55,[4,4])
 }
 const rows=markers.map((m,i)=>{
  const col=colors[i],{x,y}=m
  const {x:tx,y:ty,r}=badgeAt(p,markers.map(m=>[m.lo,m.la]),i,g.f)
  const len=clamp(g.f*1.48,15,29)
  const [u,v]=p.vector(m.lo,m.la,m.u,m.v),speed=Math.hypot(u,v)||1
  const other=b&&(i?a:b)
  if(!other||Math.hypot(other.x-x-(len+5)*u/speed,other.y-y-(len+5)*v/speed)>r+6)
   dart(c,p,m,x,y,len,true,col)
  if(Math.hypot(x-tx,y-ty)>1){
   path(c,[[x,y],[tx,ty]],'#112639',3.5);path(c,[[x,y],[tx,ty]],col,1.3)
   circle(c,x,y,2.1,col,'#112639',1)
  }
  circle(c,tx,ty,r,col,'#071b2b',2.4)
  text(c,String(i+1),tx,ty,r*1.35,'#042238','center',760)
  const dir=compass(m.bearing)
  return '<span class="stationRow"><i style="background:'+col+'">'+(i+1)+'</i><strong>'+m.temperature.toFixed(1)+' ℃</strong><span>'+m.speed.toFixed(2)+' m/s</span><span>'+dir+'</span><span class="position">'+pos(m.la,'N','S')+'　'+pos(m.lo,'E','W')+'</span></span>'
 })
 const summary=b?'<span class="difference">温差 <strong>'+Math.abs(b.temperature-a.temperature).toFixed(1)+' ℃</strong><small>相距 '+km(a,b)+' km'+(preset?'<em class="presetFlag">预设点</em>':'')+'</small></span>':'<span class="difference">点按第二处海面</span>'
 const html='<div class="twoStations">'+rows.join('')+'</div>'+summary
 if(probe.innerHTML!==html)probe.innerHTML=html
}

export function paintOverlay(g,p,data,pin,cursor,second,preset){
 const {c}=g
 c.clearRect(0,0,p.w,p.h)
 scaleBar(p)
 if(!data)return
 const locs=[pin,second].filter(Boolean)
 geography(g,p,data,locs.map(pt=>p.point(...pt)))
 const probe=id('dailyProbe')
 if(!probe)return
 if(g.s.ocean.duo){comparePoints(g,p,data,locs,probe,preset);return}
 const here=pin??cursor
 const pos3=here&&p.point(...here)
 const m=pos3&&inside(p,pos3)&&!g.fineRelief?.land(...here)?sampleDay(data,...here,g.nearTemp):null
 if(!m){
  const blank=here&&!pin?'此处无有效海流数据':'点按海面查看流向、流速和位温'
  if(probe.textContent!==blank)probe.textContent=blank
  probe.removeAttribute('data-fixed')
  return
 }
 const [x,y]=pos3
 const line=pin&&g.s.ocean.traceLine&&drawStream(g,p,data,pin)
 if(pin){
  circle(c,x,y,9,'#052536aa','#001b2ee0',4)
  circle(c,x,y,8,null,'#fff3bc',2.1)
  circle(c,x,y,2.25,'#ffe7a2')
  if(!line)dart(c,p,m,x,y,clamp(g.f*1.58,19,32),true)
 }else{
  circle(c,x,y,4.5,'#04233ab3','#efffff',1.6)
 }
 const cardinal=compass(m.bearing)
 const dir=m.bearing===null?cardinal:cardinal+'　'+(Math.round(m.bearing)%360)+'°'
 const readout=(line?'<span class="flowBadge">日均流线</span>':'')+'<b>'+m.speed.toFixed(2)+' <small>m/s</small></b><span>'+dir+'</span><span>'+m.temperature.toFixed(1)+' ℃</span><span class="station">'+pos(m.la,'N','S')+'　'+pos(m.lo,'E','W')+'</span>'
 if(probe.innerHTML!==readout)probe.innerHTML=readout
 probe.toggleAttribute('data-fixed',!!pin)
}
