import {worldDate} from './tropics.js'
import {seeded,clamp,mod,mix,D,worldFlow} from './data.js'

// The 5 m monthly field is a snapshot. Spacing compresses local speed for display.
// March through every 0.1° terrain cell crossed, even between two ocean samples.
function crossesLand(mask,lon,lat,x,y){
 const u=(lon+180)*10,v=(lat+90)*10,endX=(x+180)*10,endY=(y+90)*10
 let i=Math.floor(u),j=Math.floor(v)
 const lastX=Math.floor(endX),lastY=Math.floor(endY)
 const sx=endX>u?1:-1,sy=endY>v?1:-1
 const rx=1/Math.abs(endX-u),ry=1/Math.abs(endY-v)
 let tx=(sx===1?i+1-u:u-i)*rx,ty=(sy===1?j+1-v:v-j)*ry
 while(i!==lastX||j!==lastY){
  if(j===lastY||i!==lastX&&tx<ty){i+=sx;tx+=rx}
  else{j+=sy;ty+=ry}
  if(mask[j*3600+mod(i,3600)]>=128)return true
 }
 return false
}
function buildDrift(g){
 const random=seeded(734954),field=worldFlow(g),mask=g.d.terrain,out=[]
 const land=(x,y)=>mask[Math.floor((y+90)*10)*3600+mod(Math.floor((x+180)*10),3600)]>=128
 // RK2 samples the direction again at the provisional half-step.
 function advance(x,y){
   if(y< -73.9||y>64.9)return null
   const iy=Math.floor(y),ix=Math.floor(x),ty=y-iy,tx=x-ix
   let u=0,v=0,total=0
   for(let k=0;k<4;k++){
    const j=k>>1,i=k&1
    const w=(i?tx:1-tx)*(j?ty:1-ty),a=((iy+j+74)*360+mod(ix+i,360))*2
    if(field[a]===-128||field[a+1]===-128)continue
    u+=w*field[a];v+=w*field[a+1];total+=w
   }
   if(total<.52)return null
   const vel=Math.hypot(u,v),s=vel/total/75
   if(s<.022)return null
   const step=(.145+.49*Math.sqrt(s))/vel
   return [u*step/Math.cos(y*D),v*step]
 }
 const south=Math.sin(-69*D),north=Math.sin(63*D)
 // An equal-area sequence keeps earlier subsets well distributed on small maps.
 for(let i=1;i<=4900;i++){
  let x=Math.fround(360*((i*.75487766625)%1)),y=Math.fround(Math.asin(mix(south,north,(i*.56984029099)%1))/D)
  const points=[],seed=random()
  if(land(x,y))continue
  for(let j=0;j<48;j++){
    const v=advance(x,y)
    if(!v)break
    const cl=Math.cos(y*D)
    points.push(x,y,cl*Math.cos(x*D),cl*Math.sin(x*D),Math.sin(y*D))
    const midX=x+.5*v[0],midY=y+.5*v[1]
    const d=advance(midX,midY)
    if(!d||land(midX,midY)||d[0]*v[0]*cl*cl+d[1]*v[1]<=0)break
    const nextX=Math.fround(x+d[0]),nextY=Math.fround(y+d[1])
    if(crossesLand(mask,x,y,nextX,nextY))break
    x=nextX;y=nextY
  }
  if(points.length>=70){
    const p=new Float32Array(points)
    out.push({p,seed,...reach(p)})
  }
 }
 return out
}
const TAIL=28
// A bound around the first sample lets us skip whole runs before projecting.
// Orthographic projection cannot stretch a chord in Cartesian space.
function reach(v){
 let dx=0,dy=0,d2=0
 for(let i=5;i<v.length;i+=5){
  dx=Math.max(dx,Math.abs(v[i]-v[0]))
  dy=Math.max(dy,Math.abs(v[i+1]-v[1]))
  d2=Math.max(d2,(v[i+2]-v[2])**2+(v[i+3]-v[3])**2+(v[i+4]-v[4])**2)
 }
 return {dx,dy,radius:Math.sqrt(d2)+1e-7}
}
// Reject a whole projected run only when all samples lie beyond the same
// edge. A chord with both endpoints off screen can still cross the view.
function reachesView(a,right,bottom){
 let outside=15
 for(let i=0;i<a.length&&outside;i+=2){
  const x=a[i],y=a[i+1]
  outside&=(x< -8?1:x>right?2:0)|(y< -8?4:y>bottom?8:0)
 }
 return !outside
}
function trace(g,p){
 g.drift??=new Map()
 const date=worldDate(g.s)
 if(!g.drift.has(date))g.drift.set(date,buildDrift(g))
 const samples=g.drift.get(date)
 const [sl,cl,sb,cb]=[Math.sin(p.lo*D),Math.cos(p.lo*D),Math.sin(p.la*D),Math.cos(p.la*D)]
 const ratio=g.s.ocean.paths?.6:1,n=Math.floor(samples.length*clamp((p.globe?p.r*2.7:p.rect.w)/850,.38,1)*ratio)
 const out=[],box=p.rect
 const crop=p.globe?p.r>Math.min(g.w,g.h)*.5:box.w>g.w||box.h>g.h
 const center=p.globe?0:(p.west??20)+(g.w*.5-box.x)*360/box.w
 const half=p.globe?0:(g.w*.5+8)*360/box.w
 for(let i=0;i<n;i++){
   // Stagger the quiet interval after each fade without changing the local speed.
   const {p:v,seed,radius,dx,dy}=samples[i],cycle=v.length/5-1+TAIL+(i%13)*.43
   if(p.globe){
    const z=cl*v[2]+sl*v[3]
    if(sb*v[4]+cb*z+radius<.08)continue
    if(crop){
     const x=p.cx+p.r*(cl*v[3]-sl*v[2]),y=p.cy-p.r*(v[4]*cb-z*sb),pad=8+p.r*radius
     if(x< -pad||x>g.w+pad||y< -pad||y>g.h+pad)continue
    }
   }else if(crop){
    const y=box.y+(90-v[1])/180*box.h,pad=8+dy/180*box.h
    if(y< -pad||y>g.h+pad||Math.abs(mod(v[0]-center+180,360)-180)>half+dx)continue
   }
   let a=[],offset=0,length=0
   // Keep the original sample index and clock across the horizon and map seam.
   function save(){
    if(a.length>=6&&length>4&&(!crop||reachesView(a,g.w+8,g.h+8)))out.push({a,offset,seed,cycle,tip:0})
    length=0;a=[]
   }
   for(let j=0;j<v.length;j+=5){
     let x,y
     if(p.globe){
      const z=cl*v[j+2]+sl*v[j+3]
      if(sb*v[j+4]+cb*z<.08){if(a.length)save();continue}
      x=p.cx+p.r*(cl*v[j+3]-sl*v[j+2]);y=p.cy-p.r*(v[j+4]*cb-z*sb)
     }else{
      x=box.x+mod(v[j]-(p.west??20),360)/360*box.w;y=box.y+(90-v[j+1])/180*box.h
      if(a.length&&Math.abs(x-a[a.length-2])>box.w*.4)save()
     }
     if(!a.length)offset=j/5
     else if(length<=4)length+=Math.hypot(x-a[a.length-2],y-a[a.length-1])
     a.push(x,y)
   }
   if(a.length)save()
 }
 return out
}
// Nested strokes bring out the leading edge with no point sprites or joins.
// Only the application's simulation clock drives phase, including after a pause.
const layers=[[TAIL,.58,.17],[20,.70,.19],[13,.83,.24],[7,.94,.32],[3,1,.42]]
function currentField(g,paths){
 const {c,f,t}=g,s=g.s.ocean
 const width=clamp(f*(s.paths?.069:.089),.84,1.95)
 const z=s.flat?s.mapScale:s.zoom
 const detail=clamp(((z||1)-1)/(s.flat?2.7:2),0,1)
 // A quiet geographic overview opens into a more detailed velocity field.
 const strength=(s.paths?mix(s.flat?.20:.31,.73,detail):1)*(s.heat?.71:1)*(s.focus!=null?.70:1)
 c.save();c.lineCap='round';c.lineJoin='round'
 c.strokeStyle=s.heat?'#f8feff':'#b9f8ff'
 for(const r of paths)r.tip=mod(r.seed*r.cycle+t*12.5,r.cycle)-r.offset
 for(const [span,w,alpha] of layers){
  c.globalAlpha=alpha*strength
  c.lineWidth=width*w
  c.beginPath()
  const delay=(TAIL-span)*.22
  for(const r of paths){
    const {a,tip}=r,first=Math.max(0,tip-span),last=Math.min(tip,(tip+r.offset-delay)*2-r.offset,a.length/2-1.0001)
    if(first>=last)continue
    const i=2*Math.floor(first),j=2*Math.floor(last),s=first-i/2,t=last-j/2
    c.moveTo(mix(a[i],a[i+2],s),mix(a[i+1],a[i+3],s))
    for(let b=i+2;b<=j;b+=2)c.lineTo(a[b],a[b+1])
    c.lineTo(mix(a[j],a[j+2],t),mix(a[j+1],a[j+3],t))
  }
  c.stroke()
 }
 c.restore()
}
export {trace,currentField,buildDrift}
