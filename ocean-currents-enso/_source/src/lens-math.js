// Orthographic camera shared by navigation and the daily vector overlay.
// All coordinates are geographic degrees; the camera and canvas use CSS px.
const D=Math.PI/180
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const wrap=x=>((x+180)%360+360)%360-180
export const bounded=z=>clamp(z,1,32)
export function view(w,h,v,frame=null){
 const {lon,lat,zoom}=v
 const cx=frame?.cx??w/2,cy=frame?.cy??h/2,r=frame?.r??(.472*Math.min(w,h)*zoom)
 const c=Math.cos(lat*D),s=Math.sin(lat*D)
 function point(lo,la){
  const a=(lo-lon)*D,u=Math.cos(la*D),b=Math.sin(la*D),z=u*Math.cos(a)
  return [cx+r*u*Math.sin(a),cy-r*(b*c-z*s),b*s+z*c]
 }
 function inverse(x,y){
  const u=(x-cx)/r,b=(cy-y)/r,d=1-u*u-b*b
  if(d<0)return null
  const z=Math.sqrt(d)
  return [wrap(lon+Math.atan2(u,c*z-s*b)/D),Math.asin(clamp(s*z+c*b,-1,1))/D]
 }
 // Derivative of the projection along the local unit east / north basis.
 function vector(lo,la,u,v){
  const a=(lo-lon)*D,b=la*D
  return [u*Math.cos(a)-v*Math.sin(b)*Math.sin(a),
   -(u*s*Math.sin(a)+v*(Math.cos(b)*c+Math.sin(b)*s*Math.cos(a)))]
 }
 return {w,h,lon,lat,zoom,cx,cy,r,point,inverse,vector}
}

// Solve the inverse camera rotation so the same geographic point stays under
// the pinch midpoint or mouse, including at high latitude and across 180°.
export function anchored(p,anchor,x,y,zoom){
 const next={lon:p.lon,lat:p.lat,zoom:bounded(zoom)}
 if(!anchor)return next
 const radius=p.r*next.zoom/p.zoom
 const u=(x-p.cx)/radius,v=(p.cy-y)/radius,d=1-u*u-v*v
 if(d<=.004)return next
 const z=Math.sqrt(d)
 const sy=clamp(Math.sin(anchor[1]*D)/Math.hypot(v,z),-1,1)
 const a=Math.asin(sy),b=Math.atan2(v,z)
 const front=(a-b)/D,back=wrap((Math.PI-a-b)/D)
 const lat=clamp(Math.abs(p.lat-front)<=Math.abs(p.lat-back)?front:back,-89.9,89.9)
 const lon=wrap(anchor[0]-Math.atan2(u,z*Math.cos(lat*D)-v*Math.sin(lat*D))/D)
 return {lon,lat,zoom:next.zoom}
}

export function flight(from,to,progress){
 if(progress<=0)return {...from}
 if(progress>=1)return {...to}
 const dx=wrap(to.lon-from.lon),dy=to.lat-from.lat
 const distance=Math.hypot(dx*Math.cos((from.lat+to.lat)*.5*D),dy)
 const ease=t=>t*t*(3-2*t)
 const f=ease(progress)
 const between=Math.min(from.zoom,to.zoom,Math.max(1,52/(distance+1)))
 // For two distant close-ups, pull back to the basin during the crossing.
 const valley=between<Math.min(from.zoom,to.zoom)*.8
 let logz,center=f
 const log=Math.log
 if(valley){
  const s=ease(progress<.5?progress*2:(1-progress)*2)
  logz=(1-s)*log(progress<.5?from.zoom:to.zoom)+s*log(between)
  center=ease(clamp((progress-.16)/.68,0,1))
 }else{
  logz=log(from.zoom)+(log(to.zoom)-log(from.zoom))*f
  if(to.zoom>from.zoom*1.6)center=1-(1-f)**2
  if(from.zoom>to.zoom*1.6)center=f*f
 }
 return {lon:wrap(from.lon+dx*center),lat:from.lat+dy*center,zoom:Math.exp(logz)}
}

// Separate overlapping badges but preserve each sampled point and its leader.
// Hit testing must use the displayed badge locations too.
export function badgeAt(p,locs,idx,f){
 const [x,y]=p.point(...locs[idx]),r=clamp(f*.73,9,13)
 if(locs.length<2)return {x,y,r}
 const [a,b]=p.point(...locs[1-idx])
 if(Math.hypot(x-a,y-b)>=2*r+5)return {x,y,r}
 const side=x===a?(idx?1:-1):Math.sign(x-a)
 return {x:clamp(x+side*(r+6),r+1,p.w-r-1),y:clamp(y+(idx?-1:1)*r,r+1,p.h-r-1),r}
}

// The equatorial section extends over 140.5°E…85.5°W. Gate on the
// measured grid position *before* applying the section's own probe snap.
export function sectionAt(lo,la){
 const x=((lo%360)+360)%360
 return Number.isFinite(x)&&Math.abs(la)<=2&&x>=140.5&&x<=274.5?(x-140.5)/134:null
}

// Draw the same great-circle segment as the distance readout. Normalized
// linear combinations lie on the short arc and stay in the front hemisphere.
export function arcBetween(p,a,b){
 const [x1,y1,z1]=p.point(a.lo,a.la),[x2,y2,z2]=p.point(b.lo,b.la)
 const n=Math.min(180,Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/9)))
 const out=[[x1,y1]]
 for(let i=1;i<n;i++){
  const t=i/n,s=1-t
  const x=s*x1+t*x2-p.cx,y=s*y1+t*y2-p.cy,z=p.r*(s*z1+t*z2)
  const k=p.r/Math.hypot(x,y,z)
  out.push([p.cx+k*x,p.cy+k*y])
 }
 out.push([x2,y2])
 return out
}
