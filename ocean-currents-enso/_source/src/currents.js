// Direction marks are anchored on the sphere. The local tangent is
// estimated in screen space so the marks follow projected bends.
import {sectionAt,strand,chartProfile,trimShore,wet} from './filaments.js'
import {clamp,mod,mix,smooth,channels} from './data.js'
const ease=t=>smooth(clamp(t,0,1))
function point(l,d,offset=0){
 const [x,y]=l.at(d)
 if(!offset)return [x,y]
 const a=l.at(d-2.3),b=l.at(d+2.3)
 const u=b[0]-a[0],v=b[1]-a[1],k=offset/(Math.hypot(u,v)||1)
 return [x-v*k,y+u*k]
}
const symbolSize=(f,flat)=>clamp(f/15,.69,1.68)*(flat?.86:1)

// Search for a straight enough shoulder on the projected curve, especially
// where an across-limb section can make an almost instantaneous U-turn.
function fin(l,start,stop,scale){
 const span=stop-start,full=Math.min(18.9*scale,span*.36)
 const half=Math.min(scale*3.1,l.length*.074)
 const first=l.points[0],last=l.points.at(-1)
 const bends=l.length-Math.hypot(last[0]-first[0],last[1]-first[1])>.5*half
 let end=stop,len=full,best=Infinity
 for(const factor of [1,.8,.6,.41]){
  const d=full*factor
  if(d<3)break
  const step=Math.max(.8,Math.min(d*.15,span*.036))
  for(let shift=0;shift<Math.min(span*.51,full*2.4);shift+=step){
   const penalty=(1-factor)*.25+shift/span*.56
   if(penalty>best)break
   const u=stop-shift,b=l.at(u),a=l.at(u-d*.78)
   const x=b[0]-a[0],y=b[1]-a[1],norm=Math.hypot(x,y)
   if(norm<.59*d)continue
   let turn=1
   for(const t of [u-.025,u-.3,u-.22*d,u-.54*d,u-.78*d,u-.85*d,u-d]){
    const v=l.at(t)
    turn=Math.min(turn,(x*v[2]+y*v[3])/(norm*Math.hypot(v[2],v[3])||1))
    if(turn<.86)break
   }
   if(turn<.86)continue
   let cost=(1-turn)*.9+penalty
   if(cost>=best)continue
   // Test the returning channel, outside the shoulder's immediate neighbours.
   if(bends){
    const gate=d*1.25+half,margin=half+1.4*scale
    let risk=0
    for(let i=0;i<l.points.length;i++){
     if(l.dist[i]>u-d-1.5*half&&l.dist[i]<u+1.5*half)continue
     const dx=l.points[i][0]-b[0],dy=l.points[i][1]-b[1]
     if(Math.abs(dx)>gate||Math.abs(dy)>gate)continue
     const along=-(dx*x+dy*y)/norm,q=clamp(along,0,d)
     const outside=Math.max(0,Math.abs(dx*y-dy*x)/norm-q*(.58-.13*q/d))
     risk=Math.max(risk,1-((q-along)**2+outside**2)/(margin*margin))
    }
    cost+=risk*1.8
   }
   if(cost<best){end=u;len=d;best=cost}
   if(cost<.01)break
  }
  if(best<.048)break
 }
 if(!Number.isFinite(best))return null
 const neck=end-len*.78,wing=Math.min(7.5*scale,len*.413)
 return {start,neck,end,len,wing}
}

export function phaseAt(r,t,first,offset=0){
 // The first actual front at or after 'first'. Never take the remainder by
 // a visible length; splitting a path at a seam must not reset its motion.
 return first+mod(10.8*t-r.origin+offset-first,r.pitch)
}


export function createRibbons(r,l,f,flat,active=false){
 const L=l.length,size=symbolSize(f,flat)*(active?1.14:1)
 if(L<Math.max(9,f*.62))return []
 const ring=r.kind==='环',total=r.total
 // One downstream tip per current on the paper map. Only long routes
 // acquire extra markers as they span the viewport at high magnification.
 const base=Math.max(1,Math.round(total/(ring?37:flat?104:53)))
 const n=Math.max(base,Math.floor(L/size/(flat?224:182)))
 const period=total/n,parts=[]
 let start=0
 const place=s=>{
  if(s-start<11*size)return
  const v=fin(l,start,s,size*(flat?.82:.83))
  if(!v)return
  v.wing=Math.min(v.len*(flat?.387:.436),size*(flat?6.1:6.5))
  parts.push(v)
  start=v.end+Math.min(8.4*size,v.len*.55)
 }
 for(let i=0;i<n;i++){
  const ref=period*(i+(flat?1:ring?.55:.62))
  if(ref<l.first||ref>l.last+.001)continue
  place(Math.min(l.screen(ref)+(flat?0:6)*size,L-(flat?3.5:2)*size))
 }
 if(!parts.length)place((flat?.93:.73)*L)
 if(L-start>(flat?225:166)*size)place(L-17*size)
 return parts
}
// The finite channel palette uses at most 256 alpha levels per colour.
const palette=Object.create(null)
function rgba(col,a){
 const row=palette[col]??=[],i=clamp(Math.round(255*a),0,255)
 return row[i]??=col+i.toString(16).padStart(2,'0')
}
function stroke(c,p,col,w){
 c.lineWidth=w;c.strokeStyle=col;c.stroke(p)
}
// Hollow, curved direction marks sit *inside* a natural bundle of filaments.
// The map instead uses a single silhouette including shaft and arrowhead.
function symbols(r,l,tips,s,flat){
 const taper=flat&&chartProfile(r,l)
 const body=new Path2D()
 for(const {start,end,len,wing} of tips){
   const q=new Path2D()
   if(!flat){
    const p=(u,k)=>point(l,end-u*len*.9,k*wing*.92)
    q.moveTo(...p(0,0))
    q.quadraticCurveTo(...p(.53,-.75),...p(1,-1))
    q.quadraticCurveTo(...p(.54,-.32),...p(.40,0))
    q.quadraticCurveTo(...p(.54,.32),...p(1,1))
    q.quadraticCurveTo(...p(.53,.75),...p(0,0))
   }else{
    const base=end-len*.77,half=Math.min(wing*.47,2.12*s)
    const p=(d,w)=>point(l,end-d*len,w*wing)
    const n=Math.max(2,Math.ceil((base-start)/1.6))
    const bank=(i,k)=>{
      const d=mix(start,base,i/n)
      const open=.24+.76*ease((d-start)/Math.min(28*s,(base-start)*.54))
      const neck=.8+.2*ease((base-d)/Math.min(9*s,base-start))
      return point(l,d,half*taper(d)*open*neck*k)
    }
    q.moveTo(...bank(0,0))
    for(let i=0;i<=n;i++)q.lineTo(...bank(i,-1))
    q.lineTo(...p(.96,-.81))
    q.quadraticCurveTo(...p(1.03,-1.05),...p(.87,-.94))
    q.lineTo(...p(0,0))
    q.lineTo(...p(.87,.94))
    q.quadraticCurveTo(...p(1.03,1.05),...p(.96,.81))
    for(let i=n;i>=0;i--)q.lineTo(...bank(i,1))
   }
   q.closePath();body.addPath(q)
 }
 return body
}
// A translucent bed follows the surveyed banks. Larger, slower-changing
// variations follow the original route, not the resampled pixel length.
function bedFor(r,l,s,flat,tips){
 const L=l.length,n=Math.max(2,Math.ceil(L/1.83)),count=flat?0:6
 const tracks=[],edges=new Float32Array(4*(n+1)),slices=[]
 const jet=!flat&&r.banks.jet
 for(let k=-count;k<=count;k++){
  const m=Math.abs(k),xy=new Float32Array(2*n+2)
  tracks.push({k,m,xy,width:m>2?.90:m?1.20:flat?3.73:jet?2.54:2.25,
    shift:k===0?0:r.pitch*mod(.31*k+.172*k*k+.063*k*r.id,1),
    trail:r.pitch*(m?.21+.4*mod(k*6.73,1):.76)})
 }
 let j=0
 for(let i=0;i<=n;i++){
  const d=L*i/n,[x,y]=l.at(d)
  if(flat){tracks[0].xy[2*i]=x;tracks[0].xy[2*i+1]=y;continue}
  while(j<l.dist.length-2&&l.dist[j+1]<d)j++
  const frac=clamp((d-l.dist[j])/(l.dist[j+1]-l.dist[j]||1),0,1)
  const q=sectionAt(r,l,j,frac,s)
  const a=l.at(d-2.5),b=l.at(d+2.5),norm=Math.hypot(b[0]-a[0],b[1]-a[1])||1
  const u=(a[1]-b[1])/norm,v=(b[0]-a[0])/norm
  // Suppress folded outer banks when the end of a route turns near a limb.
  const left=Math.hypot(x-a[0],y-a[1]),right=Math.hypot(x-b[0],y-b[1])
  const bend=left*right>.01?((x-a[0])*(b[0]-x)+(y-a[1])*(b[1]-y))/(left*right):1
  const cap=1.92/Math.sqrt(Math.max(.0003,2*(1-bend)))
  q.left=Math.min(q.left,cap);q.right=Math.min(q.right,cap)
  trimShore(l.sphere,r.banks.terrain,x,y,u,v,q)
  slices.push({x,y,u,v,q})
 }
 // Feather a narrowing into both neighbours before building individual trails.
 const slope=.53*L/n
 for(const dir of [1,-1]){
   for(let k=1;k<slices.length;k++){
    const i=dir>0?k:n-k
    const q=slices[i].q,prev=slices[i-dir].q
    q.left=Math.min(q.left,prev.left+slope)
    q.right=Math.min(q.right,prev.right+slope)
   }
 }
 for(let i=0;i<slices.length;i++){
  const {x,y,u,v,q}=slices[i]
  edges[4*i]=-u*q.left;edges[4*i+1]=-v*q.left
  edges[4*i+2]=u*q.right;edges[4*i+3]=v*q.right
  for(const {k,xy} of tracks){
    let shift=strand(q,k)
    if(Math.abs(shift)>q.safe&&l.sphere&&r.banks.terrain){
      while(Math.abs(shift)>q.safe&&!wet(l.sphere,r.banks.terrain,x+u*shift,y+v*shift)){
        shift=Math.sign(shift)*Math.max(q.safe,Math.abs(shift)-.42)
      }
    }
    xy[2*i]=x+u*shift;xy[2*i+1]=y+v*shift
  }
 }
 for(const line of tracks){
   line.path=new Path2D()
   const p=line.xy
   line.path.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)line.path.lineTo(p[i],p[i+1])
 }
 const xy=tracks[count].xy
 const banks=flat?[]:[1,.69,.40,.19].map(w=>{
   const p=new Path2D()
   p.moveTo(xy[0]+w*edges[0],xy[1]+w*edges[1])
   for(let i=1;i<=n;i++)p.lineTo(xy[2*i]+w*edges[4*i],xy[2*i+1]+w*edges[4*i+1])
   for(let i=n;i>=0;i--)p.lineTo(xy[2*i]+w*edges[4*i+2],xy[2*i+1]+w*edges[4*i+3])
   p.closePath()
   return p
 })
 return {tracks,banks,jet,body:symbols(r,l,tips,s,flat),axis:tracks[count].path,n}
}
const strengths=[.88,.77,.72,.67,.52,.42,.29]
const tones=[.59,.37,.265,.178,.095,.066,.038]
const waves=new Map()
function wave(hue,power){
 const key=hue+'/'+power
 if(!waves.has(key))waves.set(key,{hue,power,full:[]})
 return waves.get(key)
}
function gradient(c,start,end,colors,a,b){
 const q=c.createLinearGradient(start[0],start[1],end[0],end[1])
 // A cropped pulse needs its own offsets, not nine temporary [offset,colour] pairs.
 const {hue,power,full}=colors,complete=Math.abs(a)<1e-13&&b===1
 if(complete&&full.length){
  for(let i=0;i<=8;i++)q.addColorStop(i/8,full[i])
 }else for(let i=0;i<=8;i++){
  const x=clamp(mix(a,b,i/8),0,1)
  const col=rgba(hue,power*ease(x**1.35)*ease((1-x)*6))
  if(complete)full.push(col)
  q.addColorStop(i/8,col)
 }
 return q
}
function edge(xy,p,n){
 const i=Math.min(n-1,Math.floor(p)),t=p-i,k=i*2
 return [mix(xy[k],xy[k+2],t),mix(xy[k+1],xy[k+3],t)]
}
function pulses(c,r,l,bed,col,size,t,flat){
 const {tracks,n}=bed
 for(const track of tracks){
  const {m,xy,width,shift,trail}=track
  const hue=m===0||m===3||m===5?col.foam:col.lit
  const colors=track.colors??=wave(hue,flat?.9:strengths[m])
  c.lineWidth=size*width
  for(let s=phaseAt(r,t,l.first,shift);s-trail<l.last;s+=r.pitch){
   const lo=Math.max(l.first,s-trail),hi=Math.min(l.last,s)
   const i=l.screen(lo)*n/l.length,j=l.screen(hi)*n/l.length
   if(j-i<.15)continue
   const a=edge(xy,i,n),b=edge(xy,j,n)
   c.strokeStyle=gradient(c,a,b,colors,1+(lo-s)/trail,1+(hi-s)/trail)
   c.beginPath();c.moveTo(a[0],a[1])
   for(let k=Math.floor(i)+1;k<j;k++)c.lineTo(xy[k*2],xy[k*2+1])
   c.lineTo(b[0],b[1]);c.stroke()
  }
 }
}
export function ribbons(g,r,l,active,dim){
 const {c,f,t}=g,{flat,heat,focus}=g.s.ocean
 if(l.length<4||!(l.visible??=l.points.some(([x,y])=>x>-25&&y>-25&&x<g.w+25&&y<g.h+25)))return
 const tips=l[active?'emphasis':'standard']??=createRibbons(r,l,f,flat,active)
 if(!tips.length)return
 const col=channels[r.kind],s=symbolSize(f,flat)*(active?1.14:1)
 const bed=l[active?'large':'bed']??=bedFor(r,l,s,flat,tips)
 const {tracks,body,axis,banks,jet}=bed
 c.save()
 c.lineJoin='round';c.lineCap='butt'
 const fade=l.fade??=flat?1:.42+.58*ease((Math.max(...l.depth)-.025)/.20)
 const a=dim?(g.regionTrip?1-.83*g.regionTrip.fade:focus!=null?.17:.49):1
 c.globalAlpha=a*(active?1:fade)
 const running=!dim||focus==null
 if(flat){
  stroke(c,body,heat?'#081a2cea':'#07192eac',(heat?3.2:2.14)*s)
  c.fillStyle=active?col.lit:col.water;c.fill(body)
  if(running){c.clip(body);pulses(c,r,l,bed,col,s,t,true)}
 }else{
  if(heat){
    stroke(c,axis,'#071a2b49',13.8*s)
    stroke(c,axis,'#071a2b80',9.8*s)
  }
  const base=heat?[.11,.17,.22,.28]:[.048,.078,.122,.208]
  for(let i=0;i<banks.length;i++){
    c.fillStyle=rgba(i===0?col.shade:col.water,base[i]*(jet?1.15:1))
    c.fill(banks[i])
  }
  for(const {path,m} of tracks){
    stroke(c,path,rgba(m>3?col.lit:col.water,tones[m]*(jet&&m<2?1.17:1)),(m?.96:1.58)*s)
  }
  if(running){
    pulses(c,r,l,bed,col,s,t,false)
    stroke(c,body,heat?'#00182ad9':'#071c30b9',(heat?2.7:2.04)*s)
    c.fillStyle=col.mark;c.fill(body)
  }
 }
 c.restore()
}
