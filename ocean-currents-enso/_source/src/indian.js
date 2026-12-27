import {clamp,mid,ink,D,TAU,india,mod,sign,lon,lat,seeded,mix} from './data.js'
import {text,path,circle,tag,tooltip} from './draw.js'
import {frame} from './atlas.js'
import {compass,needle} from './arrows.js'
import {january,july,currentAt,sample,spot,water,salt} from './monsoon.js'
const winter='#99d3f4',summer='#f2b598',amber='#f2c790'
function paths(g,p,key){
 const m=g.d.indian[key]
 const random=seeded(),trails=[],barbs=[]
 const max=clamp(p.rect.w*2.58,680,2600)
 const delta=p.rect.w/43
 for(let i=0;i<max;i++){
   let x=40+random()*43,y=-8+random()*33
   const points=[]
   let s=0
   // Trace each monthly vector field independently, respecting the coast.
   for(let k=0;k<24;k++){
    if(!water(g.d,x,y))break
    const v=currentAt(m,x,y)
    if(!v)break
    const speed=Math.hypot(...v)
    if(speed<.8)break
    if(k===0)s=speed
    points.push(p.pt(x,y).slice(0,2))
    const t=.06+.168*Math.min(1,Math.sqrt(speed/120))
    const u=x+v[0]/speed*t*.5/Math.cos(y*D),b=y+v[1]/speed*t*.5
    if(!water(g.d,u,b))break
    const half=currentAt(m,u,b)
    if(!half)break
    const h=Math.hypot(...half)
    if(h<.8)break
    x+=half[0]/h*t/Math.cos(b*D);y+=half[1]/h*t
   }
   if(points.length>8)trails.push({points,rate:.095+Math.sqrt(s/120)*.54,seed:random()})
 }
 const step=clamp(Math.round(42*g.f/15/delta),2,6)
 for(let j=0;j<100;j+=3)for(let i=0;i<44;i++){
  const idx=44*j+i,x=m.grid.lon[i],y=m.grid.lat[j]
  if((x-42)%step||Math.round(y)%step||x<41||x>81||y<=-7||y>=24)continue
  if(m.U[idx]==null||m.V[idx]==null||!water(g.d,x,y))continue
  const u=m.U[idx]/100,v=m.V[idx]/100,s=Math.hypot(u,v)
  if(s<1.4)continue
  const w=u/Math.cos(y*D),k=Math.hypot(w,v)
  const a=p.pt(x,y),r=clamp((.33+.62*Math.sqrt(s/85))*step*delta,6,step*delta*.98)
  const dx=w*r/k,dy=v*r/k
  const ends=[-.44,.56].map(t=>[a[0]+t*dx,a[1]-t*dy])
  if(![-.44,-.22,.28,.56].every(k=>water(g.d,x+k*dx/delta,y+k*dy/delta)))continue
  const surface=salt(m,x,y)
  barbs.push({start:ends[0],end:ends[1],s,pale:surface!=null&&surface>34.25&&surface<38.4})
 }
 return {trails,barbs}
}
export function setupIndian(g,p){
 const {indian:a}=g.s
 // Two maps are enough for a swipe comparison. Bound the cache as the
 // window changes size instead of retaining trails from every resize.
 const b=p.rect,k=[b.x,b.y,b.w,b.h,g.f].join(',')
 if(g.reg?.key!==k)g.reg={key:k,cache:new Map()}
 for(const t of a.seasons?[january,july]:[a.month]){
  const cache=g.reg.cache
  if(!cache.has(t)){
   if(cache.size>=4)cache.delete(cache.keys().next().value)
   cache.set(t,paths(g,p,t))
  }
 }
 positionCurtain(g)
}
export function positionCurtain(g){
 const a=g.s.indian,grip=document.getElementById('seasonGrip'),b=g.p.rect
 if(!a.seasons||g.s.scene!=='indian')return
 const value=Math.round(a.split*100)
 grip.setAttribute('aria-valuenow',value)
 grip.setAttribute('aria-valuetext','左侧 1 月 '+value+'%，右侧 7 月 '+(100-value)+'%')
 Object.assign(grip.style,{left:b.x+b.w*a.split+'px',height:b.h+'px',top:b.y+'px'})
}
function drawFlows(g,reg,from,to){
 const {c,f,t,p}=g,v=g.s.indian,b=p.rect
 c.save();c.beginPath();c.rect(b.x+from*b.w,b.y,(to-from)*b.w,b.h);c.clip()
 if(v.streams){
  for(let i=0;i<3;i++){
   c.beginPath()
   for(const {points,rate,seed} of reg.trails){
    const q=mod(seed+t*rate,1)*(points.length+8)-i*3-1
    const m=Math.max(q-3,0),n=Math.min(q,points.length-1.0001)
    if(n<m||n<0)continue
    const a=Math.floor(m),d=Math.floor(n)
    c.moveTo(mix(points[a][0],points[a+1][0],m-a),mix(points[a][1],points[a+1][1],m-a))
    if(d>a+1)c.lineTo(...points[d-1])
    c.lineTo(mix(points[d][0],points[d+1][0],n-d),mix(points[d][1],points[d+1][1],n-d))
   }
   c.strokeStyle=v.salt?'#efffff':'#76e2ed'
   c.globalAlpha=(v.salt?.67:1)*(v.arrows?.62:1)*[.8,.43,.18][i];c.lineWidth=Math.max(1,f*.098);c.stroke()
  }
  c.globalAlpha=1
 }
 if(v.arrows)for(const {start,end,s,pale} of reg.barbs){
  c.globalAlpha=clamp(.36+Math.sqrt(s/50),.58,1)
  const size=clamp(f*.66,7,15)
  const dark=v.salt&&pale
  needle(c,start,end,dark?'#163a4a':v.salt?'#f3ffff':s>40?'#8de2da':'#cfebfa',size,dark?'#e2f3ee91':true)
 }
 c.restore()
}
function dial(c,x,y,r,f,m,col=amber,small=false){
 circle(c,x,y,r,'#092538','#446577',1.25)
 for(let i=0;i<36;i++){
  const cs=Math.cos(i*TAU/36),sn=Math.sin(i*TAU/36),k=i%9===0?.82:.94
  path(c,[[x+cs*r*k,y+sn*r*k],[x+cs*r,y+sn*r]],'#77a5b3',1)
 }
 if(!small)for(let [k,h,v] of [['北',0,-1],['东',1,0],['南',0,1],['西',-1,0]]){
  text(c,k,x+h*(r+f*1.16),y+v*(r+f*1.16),f*.86,mid)
 }
 path(c,[[x-r*.72,y],[x+r*.72,y]],'#81a3b44d')
 path(c,[[x,y-r*.72],[x,y+r*.72]],'#81a3b44d')
 if(!m||m.speed<.05)return
 if(!small){compass(c,[x,y],m.u/m.speed,-m.v/m.speed,r);return}
 needle(c,[x-r*.5*m.u/m.speed,y+r*.5*m.v/m.speed],[x+r*.84*m.u/m.speed,y-r*.84*m.v/m.speed],col,r*.5)
 circle(c,x,y,Math.max(2,r*.055),'#102536',col,1.6)
}
export const positionText=v=>v?lon(v.x)+'  ·  '+lat(Math.round(v.y*10)/10):'无读数'
function panel(g,narrow,selected){
 const {w,h,c,f,p,d,short}=g,a=g.s.indian,b=p.rect
 const pin=a.pin!=null
 const heading=pin?positionText(selected):'框内平均流向'
 if(!pin&&!a.box)return
 if(a.seasons){
  const vals=[sample(d.indian[january],a.pin),sample(d.indian[july],a.pin)]
  const x=(b.x+b.w+w)/2,wide=w-b.x-b.w
  if(!narrow)text(c,heading,x,h*(short?.235:.249),f*.98,mid)
  for(let i=0;i<2;i++){
   const m=vals[i],col=i?summer:winter
   const row=h*(i?.672:.415),radius=Math.min(h*.089,wide*.163)
   const left=narrow?w*(i?.53:.05):x-wide*.365
   const y=narrow?b.y+b.h+4.3*f:row
   const r=narrow?f*1.45:radius
   const value=m?m.speed.toFixed(1)+' cm/s':'无数据'
   dial(c,left+r,y,r,f,m,col,true)
   const tx=left+r*2+f*(narrow?.63:1)
   text(c,(i?'7 月':'1 月')+(m?'   '+m.direction:''),tx,y-f*.83,narrow?f*.93:f,col,'left',580)
   text(c,value,tx,y+f*.89,narrow?f:f*1.13,ink,'left',610)
  }
 }else if(selected){
  const u=selected,val=u.speed.toFixed(1)+' cm/s'
  if(!narrow){
   const x=(b.x+b.w+w)/2,y=h*(short?.532:.469),r=Math.min((w-b.w)*.14,h*.146)
   const gap=short?2.42:3.53
   text(c,heading,x,y-r-f*gap,f,mid)
   dial(c,x,y,r,f,u)
   text(c,u.direction+'   '+val,x,y+r+f*gap,f*1.21,amber,'center',610)
   if(!short)text(c,pin?(a.salt?'盐度 '+(u.salt!=null?u.salt.toFixed(2)+' ‰':'无数据'):'单点流向'):'3°–8°N   ·   48°–54°E',x,y+r+f*5.56,f*.85,mid)
  }else{
   const x=w*.5,y=b.y+b.h+f*3.82
   if(u.speed>.05)compass(c,[x-9.55*f,y],u.u/u.speed,-u.v/u.speed,f*1.8)
   text(c,heading+'   '+u.direction+'   '+val,x+f,y,f,amber)
   if(pin&&a.salt&&u.salt!=null)text(c,'盐度 '+u.salt.toFixed(2)+' ‰',x,y+f*1.74,f*.97,mid)
  }
 }
}
export function paintIndian(g){
 const {w,c,f,p}=g,v=g.s.indian,b=p.rect,narrow=w<860&&!g.short
 const selected=sample(india(g),v.pin)
 frame(g,p)
 if(v.seasons){
  drawFlows(g,g.reg.cache.get(january),0,v.split)
  drawFlows(g,g.reg.cache.get(july),v.split,1)
 }else drawFlows(g,g.reg.cache.get(v.month),0,1)
 c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip()
 const a=p.pt(48,8),d=p.pt(54,3),lo=a[0],lt=a[1],bw=d[0]-lo,bh=d[1]-lt
 if(v.box&&v.pin==null){
   c.fillStyle='#ffc27e1a';c.fillRect(lo,lt,bw,bh)
   c.strokeStyle='#162532';c.lineWidth=4;c.strokeRect(lo,lt,bw,bh)
   c.strokeStyle='#ffce85';c.lineWidth=2;c.setLineDash([6,3]);c.strokeRect(lo,lt,bw,bh);c.setLineDash([])
 }
 for(const [s,x,y] of [['索马里',45.1,7.8],['印度',76,19.3],['阿拉伯半岛',53.5,20.2],['斯里兰卡',80,7.1],['阿 拉 伯 海',64.7,15.9]]){
   if(narrow&&s==='斯里兰卡'&&b.w<360)continue
   const [xx,yy]=p.pt(x,y)
   text(c,s,xx,yy,narrow?11:f*.97,ink,'center',550,true)
 }
 if(v.seasons){
  if(v.split*b.w>f*4.4)tag(c,'1 月',b.x+2.2*f,b.y+f*1.65,f,'#0a2338ec','#6b9ec5',winter)
  if((1-v.split)*b.w>f*4.4)tag(c,'7 月',b.x+b.w-2.2*f,b.y+f*1.65,f,'#212b35ef','#bc9078',summer)
 }
 if(v.pin!=null&&selected){
  const [x,y]=p.pt(selected.x,selected.y)
  circle(c,x,y,f*.76,'#08152682','#061d32',3.9)
  circle(c,x,y,f*.76,null,amber,2.1)
  circle(c,x,y,f*.245,'#fff7de','#203749',1.4)
  if(!v.seasons&&selected.speed>.05){
   const u=selected.u/Math.cos(selected.y*D),k=f/Math.hypot(u,selected.v)
   needle(c,[x+.68*k*u,y-.68*k*selected.v],[x+2.44*k*u,y-2.44*k*selected.v],amber,f*.87,true)
  }
 }
 c.restore()
 for(let x of [40,50,60,70,80]){
   const [xx,yy]=p.pt(x,-8)
   text(c,lon(x),xx,yy+f*1.37,f*.82,mid)
 }
 for(let y of [-5,0,5,10,15,20,25]){
   const [xx,yy]=p.pt(40,y)
   text(c,lat(y),xx-8,yy,f*(w<450?.72:.84),mid,'right')
 }
 panel(g,narrow,selected)
}
export function targetIndian(g,x,y){
 const ll=g.p.inv(x,y)
 return ll&&spot(g.d,g.s.indian.month,...ll)
}
export function pickIndian(g,x,y){
 const v=targetIndian(g,x,y),state=g.s.indian
 if(!v){tooltip(g,null);return}
 const summary=m=>m?(m.direction+'　'+m.speed.toFixed(1)+' cm/s'+(state.salt&&m.salt!=null?'　'+m.salt.toFixed(2)+' ‰':'')):'无数据'
 let html='<b>'+positionText(v)+'</b>'
 if(state.seasons){
   html+='<br>1 月　'+summary(sample(g.d.indian[january],v.index))+'<br>7 月　'+summary(sample(g.d.indian[july],v.index))
 }else{
   html+='<br>'+summary(v)+'<br>东向 '+sign(v.u,1)+'　北向 '+sign(v.v,1)+' cm/s'
 }
 tooltip(g,html,x,y)
}
