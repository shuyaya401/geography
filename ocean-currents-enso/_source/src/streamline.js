// A streamline through a picked cell of a single fixed daily field.
// Integration length is set in screen space. It is not a time forecast.
import {texWidth} from './daily.js'
const D=Math.PI/180
const clip=(x,l,h)=>Math.max(l,Math.min(x,h))
const decode=x=>3*x*Math.abs(x)
export function interpolated(data,lo,la){
 if(la< -80||la>=90)return null
 const i=((lo+180)*12%4320+4320)%4320,j=(la+80)*12
 const x=Math.floor(i),y=Math.floor(j)
 const k=4*((y+(i>=2160?2041:0))*texWidth+(x%2160)+1)
 const a=i-x,b=j-y,t=texWidth*4
 const weights=[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b]
 let u=0,v=0,wet=0
 for(let n=0;n<4;n++){
  const idx=k+(n%2)*4+(n>1?t:0)
  if(data[idx+2]){
   const f=weights[n]
   wet+=f;u+=f*data[idx];v+=f*data[idx+1]
  }
 }
 if(wet<.45)return null
 u=decode((u/wet-128)/127);v=decode((v/wet-128)/127)
 const speed=Math.hypot(u,v)
 if(speed<.012)return null
 return {u,v,speed,dx:u/speed/Math.max(.13,Math.cos(la*D)),dy:v/speed}
}

export function streamline(data,p,seed,isLand=()=>false){
 if(!seed||isLand(...seed))return null
 const speedAt=(lo,la)=>!isLand(lo,la)&&interpolated(data,lo,la)
 const src=speedAt(...seed)
 if(!src)return null
 const used=new Map()
 function overlaps(x,y,distance){
  const a=Math.floor(x/4),b=Math.floor(y/4)
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const pt=used.get(j*65536+i)
   if(pt&&Math.abs(distance-pt[2])>22&&Math.hypot(x-pt[0],y-pt[1])<3.2)return true
  }
  if(!used.has(b*65536+a))used.set(b*65536+a,[x,y,distance])
  return false
 }
 const start=p.point(...seed)
 overlaps(start[0],start[1],0)
 function side(sign){
  let [lo,la]=seed,v=src,time=0,distance=0,[x0,y0]=start
  const samples=[]
  const length=clip(Math.min(p.w,p.h)*.5,115,385)
  for(let i=0;i<1750&&distance<length;i++){
   // Midpoint RK2; resolve at least two samples per original grid interval.
   let step=sign*Math.min(1.5/p.r/D,.041666667/Math.max(1,Math.abs(v.dx)))
   let m,a,b,accepted=false
   // Around a saddle or a tight eddy the predicted midpoint can lie on
   // another branch. Subdivide until the direction along the actual chord
   // agrees, including the two ends; stop at the coast or a stagnation point.
   for(let sub=0;sub<6;sub++,step*=.5){
    m=speedAt(lo+step*v.dx*.5,la+step*v.dy*.5)
    if(!m||v.u*m.u+v.v*m.v<.89*v.speed*m.speed)continue
    a=lo+step*m.dx;b=la+step*m.dy
    const check=speedAt((lo+a)*.5,(la+b)*.5),end=speedAt(a,b)
    if(!check||!end||check.u*m.u+check.v*m.v<.9995*check.speed*m.speed||
       end.u*m.u+end.v*m.v<.89*end.speed*m.speed)continue
    v=end;accepted=true;break
   }
   if(!accepted)break
   const [x,y,z]=p.point(a,b)
   if(z<.15||x<2||y<2||x>p.w-2||y>p.h-2)break
   const ds=Math.hypot(x-x0,y-y0)
   distance+=ds
   if(overlaps(x,y,sign*distance))break
   // Carry the same relative speed as the GPU phase integral, in display seconds.
   const pace=5.52+24.68*clip((m.speed*1.62)**.68,.03,1.56)
   time+=step*D*p.r/pace
   samples.push({x,y,time,lo:a,la:b,d:sign*distance})
   lo=a;la=b;x0=x;y0=y
  }
  return samples
 }
 const forward=side(1),back=side(-1)
 const points=[...back.reverse(),{x:start[0],y:start[1],lo:seed[0],la:seed[1],time:0,d:0},...forward]
 if(points.at(-1).d-points[0].d<28)return null
 return points
}
