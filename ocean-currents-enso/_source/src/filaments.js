// Cross-sections of the *schematic* current bundle. Width/brightness are
// drawing variables. No measured speed, transport or date is encoded here.
import {D,TAU,clamp,mix,mod,smooth} from './data.js'
const compact=new Set([1,5,9,13,17,18])
const broad=new Set([0,4,8,12,16,24])
const sat=x=>clamp(x,0,1)
const fall=x=>smooth(sat(x))

// A half-degree cell is wet only if *all* 25 terrain samples are wet.
// The resulting distance is a conservative shortcut, never a replacement
// for sampling the original coastline at the actual projected coordinates.
const coarse=new WeakMap()
function coastalDistance(t,x,y){
 let land=coarse.get(t)
 if(!land){
  land=new Uint8Array(720*360)
  for(let row=0;row<1800;row++){
   const offset=(row/5|0)*720
   for(let i=0;i<3600;i++)if(t[3600*row+i]>=128)land[offset+(i/5|0)]=1
  }
  coarse.set(t,land)
 }
 const col=mod(Math.floor((x+180)*2),720),row=Math.floor((y+90)*2)
 const cos=Math.max(.15,Math.cos((Math.abs(y)+6)*D))
 const reach=Math.ceil(12/cos)+1
 let best=144
 for(let k=-12;k<=12;k++){
   const dy=Math.max(0,Math.abs(k)-1),offset=(row+k)*720
   if(dy*dy>=best)continue
   for(let i=-reach;i<=reach;i++){
     if(!land[offset+(col+i+720)%720])continue
     const dx=Math.max(0,Math.abs(i)-1)*cos
     best=Math.min(best,dx*dx+dy*dy)
   }
 }
 return Math.sqrt(best)*.494
}

// Measure room on both sides of the geographic centreline. The positive
// screen normal points right of the current. Estimate at 0.05 degree steps
// on a great circle, then ease into narrow coastal stretches on both banks.
export function banks(r,terrain){
 const n=r.route.length,room=new Float32Array(2*n),clear=new Float32Array(n)
 for(let i=0;i<n;i++){
   const [x,y]=r.route[i],[x0,y0]=r.route[i?i-1:i],[x1,y1]=r.route[i+1<n?i+1:i]
   if(terrain)clear[i]=coastalDistance(terrain,x,y)
   const sy=Math.sin(y*D),cy=Math.cos(y*D)
   const az=Math.atan2((x1-x0)*cy,y1-y0)+Math.PI/2
   const east=Math.sin(az),north=Math.cos(az)
   for(let h=0;h<2;h++){
     if(!terrain){room[i*2+h]=6;continue}
     let k=1
     for(;k<=120;k++){
       const a=k*.05*D*(h?1:-1),ss=Math.sin(a),cc=Math.cos(a)
       const u=sy*cc+cy*ss*north
       const la=Math.asin(clamp(u,-1,1))/D,lo=x+Math.atan2(east*ss*cy,cc-sy*u)/D
       const t=Math.floor((la+90)*10)*3600+mod(Math.floor((lo+180)*10),3600)
       if(terrain[t]>=128)break
     }
     room[i*2+h]=Math.max(.035,(k-1)*.05-.055)
   }
 }
 for(const step of [1,-1]){
   for(let j=1;j<n;j++){
     const i=step>0?j:n-j-1,k=i-step
     const d=.58*Math.abs(r.route[i][2]-r.route[k][2])
     for(let h=0;h<2;h++)room[i*2+h]=Math.min(room[i*2+h],room[k*2+h]+d)
   }
 }
 return {room,terrain,clear,jet:compact.has(r.id),wide:broad.has(r.id)}
}

// Build a geographic profile only once per camera pose. Filaments keep their
// transverse position on zoom/rotation, including when split by the map seam.
export function sectionAt(r,line,i,t,size){
 const j=line.index+i
 const a=r.route[j][2],b=r.route[j+1][2],s=mix(a,b,t)
 const {room,jet,wide,clear}=r.banks
 const z=mix(line.depth[i],line.depth[i+1],t)
 const rate=line.radius*D
 const stretch=(line.dist[i+1]-line.dist[i])/((b-a)*rate||1)
 const normal=rate*clamp(z/Math.max(.025,stretch),0,1)
 const limits=[0,1].map(h=>normal*mix(room[j*2+h],room[(j+1)*2+h],t))
 const ring=r.kind==='环',p=s/r.total,theta=r.id*1.891
 const wave=k=>s*(ring?TAU*Math.round(k*r.total/TAU)/r.total:k)
 const spread=wide?1.18:jet?.78:1
 const scale=clamp((rate/(5.4*size))**.46,.83,1.75)
 const rim=.37+.63*fall((z-.01)/.58)
 const ramp=ring?1:(.085+.915*fall(s/Math.min(7,.36*r.total)))*(.085+.915*fall((r.total-s)/Math.min(8,.39*r.total)))
 const body=jet?mix(.8,1.32,fall((p-.48)*2)):1
 const breath=1+.23*Math.sin(wave(.27)+theta)+.13*Math.cos(wave(.58)-theta)+.06*Math.sin(wave(.92)+theta)
 const skew=.23*Math.sin(wave(.41)-theta)+.17*Math.cos(wave(.19)+theta)
 const width=9.8*size*spread*scale*rim*ramp*body*breath
 // Smooth minimum without permitting the drawing to spread across a bank.
 const blend=(x,y)=>Math.min(x,y)-Math.max(0,.9*size-Math.abs(x-y))**2/(3.6*size)
 const left=Math.max(0,blend(width*(1-skew),limits[0])),right=Math.max(0,blend(width*(1+skew),limits[1]))
 // Shortest possible projected distance from a point to a small circle
 // around it, with a margin for the projected chord and grid discretisation.
 const margin=Math.max(0,clear[j]-(s-a)-.09,clear[j+1]-(b-s)-.09)*D
 const safe=line.radius*margin*Math.max(0,z-.52*margin)
 return {s,left,right,safe,swirl:wave(.32)+theta,fork:wave(.64)-theta,crest:wave(.145)+theta,jet}
}

export function strand(q,k){
 if(k===0)return 0
 const m=Math.abs(k),u=m/6
 const core=q.jet?.085:.13
 const braid=core*u*Math.sin(q.swirl+1.41*k)+.072*u*Math.sin(q.fork+.9*k)
 const fan=1+.22*Math.sin(q.crest+k*.38)
 const r=(.51*u+.49*u*u)*fan+braid
 const radius=r>.82?.82+.18*Math.tanh((r-.82)/.18):Math.max(0,r)
 return radius*(k<0?-q.left:q.right)
}

// For the map, keep one closed, easily printable silhouette. Resample the
// geographic station so moving the camera never relocates a narrowing.
export function chartProfile(r,l){
 const shape=l.dist.map((_,i)=>{
   const u=r.route[l.index+i][2]/r.total
   const rate=TAU*u*(r.kind==='环'?3:1)
   const west=r.banks.jet
   const waist=west?.21*Math.sin(Math.PI*u)**2:r.banks.wide?.045:0
   return .99-waist+.105*Math.sin(rate+r.id*2.5)+.044*Math.cos(3*rate+r.id)
 })
 return d=>{
   let i=0,j=l.dist.length-1
   while(i+1<j){
     const mid=(i+j)>>1
     if(l.dist[mid]<=d)i=mid;else j=mid
   }
   return mix(shape[i],shape[j],sat((d-l.dist[i])/(l.dist[j]-l.dist[i]||1)))
 }
}

// Great-circle clearance alone cannot describe the silhouette at a grazing
// viewing angle. Bound the visible half-width by the limb, then verify the
// actual screen-normal segment against the terrain at the current pose.
export function trimShore(p,terrain,x,y,u,v,q){
 if(!p||!terrain)return
 const a=x-p.cx,b=y-p.cy
 const s=a*u+b*v,edge=Math.sqrt(Math.max(0,s*s+p.r*p.r-a*a-b*b))
 q.left=Math.max(0,Math.min(q.left,edge+s-.17))
 q.right=Math.max(0,Math.min(q.right,edge-s-.17))
 const terrainCheck=(h,w)=>{
   if(w<=q.safe)return w
   const sign=h?1:-1
   const n=Math.max(1,Math.min(4,Math.ceil((w-q.safe)/1.8)))
   for(let i=1;i<=n;i++){
     const d=mix(q.safe,w,i/n)
     if(!wet(p,terrain,x+u*d*sign,y+v*d*sign))return mix(q.safe,w,(i-1)/n)
   }
   return w
 }
 q.left=terrainCheck(0,q.left);q.right=terrainCheck(1,q.right)
}

export function wet(p,t,x,y){
 const ll=p.inv(Math.fround(x),Math.fround(y))
 return !!ll&&t[Math.floor((ll[1]+90)*10)*3600+mod(Math.floor((ll[0]+180)*10),3600)]<128
}
