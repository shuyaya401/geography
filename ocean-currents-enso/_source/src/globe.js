import {D,TAU,clamp,mix,mod,course,basins,ink,lat,lon,getTemp,sign,speed} from './data.js'
import {ATL,MONSOON,summer,worldDate,counterID,routeNote,seasonID,directionalGroup,stations} from './tropics.js'
import {banks} from './filaments.js'
import {trace,currentField} from './drift.js'
import {frame} from './atlas.js'
import {ribbons as flow,windGlyph,createRibbons} from './arrows.js'
import {path,circle,tag,text,measure,tooltip,font} from './draw.js'
function catmull(p,q,r,s,t){
 return .5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t*t*t)
}
export function compile([group,name,kind,pts],id){
 const a=[]
 for(const [x,y] of pts)a.push([a.length?a.at(-1)[0]+mod(x-a.at(-1)[0]+180,360)-180:x,y])
 const route=[]
 for(let i=0;i<a.length-1;i++){
  const q=a[i],r=a[i+1],p=a[i-1]??q,s=a[i+2]??r
  const n=Math.ceil(Math.hypot(q[0]-r[0],q[1]-r[1])/.48)
  for(let j=0;j<n;j++)route.push([0,1].map(k=>catmull(p[k],q[k],r[k],s[k],j/n)))
 }
 route.push(a.at(-1))
 // Geographic arc length, in angular degrees. This clock stays attached to the
 // water when the camera turns, a new limb appears or a route crosses the map seam.
 route[0].push(0)
 for(let i=1;i<route.length;i++){
  const [x,y,s]=route[i-1],[u,v]=route[i]
  const h=Math.sin((v-y)*D/2)**2+Math.cos(y*D)*Math.cos(v*D)*Math.sin((u-x)*D/2)**2
  route[i].push(s+2*Math.asin(Math.sqrt(clamp(h,0,1)))/D)
 }
 const color=course[kind==='暖'?0:kind==='寒'?1:kind==='向'?3:2]
 const total=route.at(-1)[2]
 return {id,group,name,kind,color,route,total,origin:id*7.37,pitch:kind==='环'?total/Math.round(total/18):18}
}
export function compileRoutes(data,terrain){
 const routes=data.map(compile)
 for(const r of routes)r.banks=banks(r,terrain)
 // Adjacent branches share the pulse at a junction. Gaps in the cartographic
 // sketch are left open. The circumpolar route has an integer number of pulses.
 function gap(a,b){
  const [x,y]=a.route.at(-1),[u,v]=b.route[0]
  return Math.hypot((mod(u-x+180,360)-180)*Math.cos(y*D),v-y)
 }
 for(const group of Object.keys(basins)){
  let chain=routes.filter(r=>r.group===group)
  if(chain.length<2)continue
  // Start after an open branch so that e.g. the Canary to North Equatorial
  // junction across the array boundary still inherits the previous front.
  const open=chain.findIndex((r,i)=>gap(chain.at(i-1),r)>=5)
  if(open>0)chain=chain.slice(open).concat(chain.slice(0,open))
  let continuous=true
  for(let i=1;i<chain.length;i++){
   const a=chain[i-1],b=chain[i],space=gap(a,b)
   if(space<5)b.origin=a.origin+a.total+space
   else continuous=false
  }
  const a=chain.at(-1),b=chain[0],space=gap(a,b)
  if(continuous&&space<5){
   // Fit a whole number of pulses around the loop. No line is ever drawn
   // across a gap, including on gyres with open branches in the Atlantic.
   const L=a.origin+a.total+space-b.origin
   for(const r of chain)r.pitch=L/Math.round(L/18)
  }
 }
 return routes
}
export function parts(p,route){
 let lists=[],cur=[],along=[],depth=[],index=0
 const split=()=>{
  if(cur.length>1){
   const line=measure(cur),stations=along
   line.first=stations[0];line.last=stations.at(-1);line.depth=depth
   line.index=index-cur.length
   line.radius=p.r
   line.sphere=p.globe?p:null
   line.screen=s=>{
    let i=0,j=stations.length-1
    while(j>i+1){const m=(i+j)>>1;if(stations[m]<s)i=m;else j=m}
    return mix(line.dist[i],line.dist[j],clamp((s-stations[i])/(stations[j]-stations[i]||1),0,1))
   }
   lists.push(line)
  }
  cur=[];along=[];depth=[]
 }
 for(const [x,y,s] of route){
  const [a,b,v]=p.pt(x,y)
  if(v<=.016){split();index++;continue}
  if(!p.globe&&cur.length&&Math.abs(a-cur.at(-1)[0])>p.rect.w*.5)split()
  cur.push([a,b]);along.push(s);depth.push(v);index++
 }
 split()
 return lists
}
function trade(g,p){
 const {c,f,t}=g
 const step=p.globe?36:32
 if(!seasonID(g.s.ocean.focus))for(const y of [-40,-20,20,40]){
  for(let k=0;k<360;k+=step){
   const x=k+12,s=Math.abs(y)>28?1:-1
   if(y===20&&x>=55&&x<=113)continue
   const a=p.pt(x,y),b=p.pt(x+16*s,y+5*s*Math.sign(y))
   if(a[2]<.19||b[2]<.19||Math.abs(a[0]-b[0])>g.w*.4)continue
   const v=a.slice(0,2),w=b.slice(0,2),l=Math.hypot(w[0]-v[0],w[1]-v[1])
   if(l<14)continue
   windGlyph(c,v,w,clamp(f*.77,8,17),t,.1*y+x*.1,true)
  }
 }
 // The monsoon replaces steady northeast trades over the northern Indian Ocean.
 for(const [lon,lat] of [[56,12.9],[81.4,11.35]]){
   const a=p.pt(lon,lat),b=p.pt(lon+10.2,lat+6.15)
   if(a[2]<.19||b[2]<.19||Math.abs(a[0]-b[0])>g.w*.4)continue
   const pair=[a.slice(0,2),b.slice(0,2)]
   if(worldDate(g.s)!=='201307')pair.reverse()
   windGlyph(c,...pair,clamp(f*.8,8,17),t,lon*.1,true)
 }
}
function cut(g,p){
 const {c,f,w}=g
 // Near a pole the equator and the two equatorial currents collapse
 // together in projection; the section can still be opened via navigation.
 if(p.globe&&Math.cos(p.la*D)*p.r*7*D<Math.max(14,f*1.24))return null
 let points=[]
 for(let i=0;i<=134;i++){
   let q=p.pt(140.5+i,0)
   if(q[2]<.035||q[0]<0||q[0]>g.w||q[1]<0||q[1]>g.h)return null
   if(!p.globe&&points.length&&Math.abs(q[0]-points.at(-1)[0])>p.rect.w*.5)return null
   points.push(q.slice(0,2))
 }
 const h=[...points[67]],fs=Math.min(f*(p.globe?.91:.84),w<500?11:17)
 const compact=!p.globe&&p.rect.w<660
 const below=compact&&g.h-p.rect.y-p.rect.h>5.2*fs
 if(below)h[1]=p.rect.y+p.rect.h+fs*2.65
 else if(!p.globe)h[1]+=fs*.08
 const label='赤道剖面　'
 const color=g.hover?.cut?'#87faeb':'#f0fcff'
 path(c,points,'#051924a9',3)
 path(c,points,color,1.3,[4,5])
 for(const [q,key,sgn] of [[points[0],'A',-1],[points.at(-1),'B',1]]){
   // Leave the narrow band north of the equator clear for the countercurrent.
   const x=q[0]+sgn*fs*1.02
   if(compact||x<fs||x>w-fs||p.globe&&p.r<225){
    circle(c,...q,fs*.55,'#0a2538',color,.8)
    text(c,key,...q,fs*.78,color,'center',680)
    continue
   }
   circle(c,...q,fs*.33,color,'#0b2a37',1.6)
   text(c,key,x,q[1]-.05*fs,fs,color,'center',670,true)
 }
 if(compact&&!below)return {points,h,bw:0,bh:0}
 const [bw,bh]=tag(c,label,h[0],h[1],fs,'#0a2b40f5',color+'cc',color)
 const x=h[0]+bw*.5-fs*1.07,y=h[1],a=fs*.295
 path(c,[[x-a,y-a*.45],[x,y+a*.54],[x+a,y-a*.45]],'#a2f9ed',Math.max(1.45,fs*.11))
 return {points,h,bw,bh}
}
// Reserve the projected ribbons before placing names. On a narrow screen it is
// better to omit a name than to hide a direction. Cache the layout until rotation.
export function placeMapLabels(g,labels,size){
 const {c,w,h,f,geo}=g,limit=h-3.6*f
 // Narrow phase still uses the exact rectangles; a grid keeps long
 // off-screen currents out of the label and leader intersection tests.
 const tile=size*4,nx=Math.ceil(w/tile)+1,ny=Math.ceil(h/size)+1
 const cells=Array.from({length:nx*ny},()=>[])
 function visit(b,fn){
  if(b[2]<0||b[0]>w||b[3]<0||b[1]>h)return false
  const x0=Math.max(0,Math.floor(b[0]/tile)),x1=Math.min(nx-1,Math.floor(b[2]/tile))
  const y0=Math.max(0,Math.floor(b[1]/size)),y1=Math.min(ny-1,Math.floor(b[3]/size))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
   if(fn(cells[y*nx+x]))return true
  return false
 }
 const reserve=(b,owner)=>{b.owner=owner;visit(b,row=>{row.push(b)})}
 function crosses(x,y,r){
  const cell=cells[Math.floor(y/size)*nx+Math.floor(x/tile)]
  for(const b of cell)if(b.owner!==r&&x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true
  return false
 }
 function free(b){
  if(b[0]<3||b[2]>w-3||b[1]<f*4.6||b[3]>limit)return false
  return !visit(b,row=>row.some(a=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]))
 }
 // Reserve the actual edge control, plus the title and view switches at
 // higher magnifications, before trying the label candidates.
 if(!document.body.classList.contains('focus')){
  const z=document.getElementById('mapZoom')
  if(z?.offsetWidth){
   const a=z.getBoundingClientRect(),b=g.ui.ink.getBoundingClientRect()
   reserve([a.left-b.left-6,a.top-b.top-5,a.right-b.left+6,a.bottom-b.top+5])
  }
  if((g.s.ocean.flat?g.s.ocean.mapScale:g.s.ocean.zoom)>1.08){
   for(const id of ['readout','switches']){
    const q=document.getElementById(id)
    if(q?.offsetWidth)reserve([q.offsetLeft-7,q.offsetTop-7,q.offsetLeft+q.offsetWidth+7,q.offsetTop+q.offsetHeight+7])
   }
  }
 }
 if(geo.station){
   const {x,y,r}=geo.station
   reserve([x-r-4,y-r-4,x+r+4,y+r+4])
 }
 if(geo.slice){
  const {points,h:[x,y],bw,bh}=geo.slice
  reserve([x-bw*.5-3,y-bh*.5-3,x+bw*.5+3,y+bh*.5+3])
   for(let p of [points[0],points.at(-1)])reserve([p[0]-size*1.65,p[1]-size,p[0]+size*1.65,p[1]+size*.85])
  for(let i=0;i<points.length;i+=2){
   const [u,v]=points[i];reserve([u-4,v-3,u+4,v+3])
  }
 }
 for(const {arcs,r} of geo.paths)for(const l of arcs){
  const margin=Math.max(3,size*.32)
  for(let t=0;t<l.length;t+=margin*1.35){
   const [x,y]=l.at(t)
   reserve([x-margin,y-margin,x+margin,y+margin],r)
  }
  for(const v of l.standard??=createRibbons(r,l,f,g.s.ocean.flat)){
   const d=(v.end-v.neck)/.685,rad=v.wing+2
   for(const t of [v.end-d,v.neck,v.end-d*.32,v.end]){
    const [x,y]=l.at(t),q=t===v.end?rad*.54:rad
    reserve([x-q,y-q,x+q,y+q],r)
   }
  }
 }
 const layout=[],groups=[]
 // A flat world does not move while the labels are visible. Generate several
 // options before assigning the short currents in the most crowded basins.
 const solve=g.s.ocean.flat&&labels.length>1
 c.font=font(size,610)
 const sides=[-1,1]
 for(const l of labels.sort((a,b)=>b.len-a.len)){
  const bw=c.measureText(l.r.name).width*.5+3,bh=size*.68+1
  const choices=[]
  let ax=l.x,ay=l.y
  function offer(dx,dy){
   const x=clamp(ax+dx,bw+4,w-bw-4),y=ay+dy*size
   const box=[x-bw,y-bh,x+bw,y+bh]
   if(!free(box))return
   const tx=clamp(ax,box[0]+1,box[2]-1),ty=clamp(ay,box[1]+1,box[3]-1)
   const len=Math.hypot(tx-ax,ty-ay)
   if(len>(solve?4.35:3.4)*size)return
   for(let j=1;j<=5;j++)if(crosses(mix(ax,tx,j/6),mix(ay,ty,j/6),l.r))return
   // Leave the narrow gap west of Australia free for the cold current's label.
   const coast=g.s.ocean.flat&&l.r.group==='si'&&l.r.name==='南赤道暖流'&&dy>=0?size*1.8:0
   const score=len+.11*Math.abs(x-ax)+.03*Math.abs(y-ay)+(dy>0?.065*size:0)+.12*Math.hypot(l.x-ax,l.y-ay)+coast
   choices.push({r:l.r,bw,x,y,ax,ay,tx,ty,box,score,lead:len>size*.73||Math.abs(x-ax)>bw*.46})
  }
  for(const t of [l.anchor,.53,.37,.7,.24,.81,.14,.91]){
   if(!solve&&choices.some(c=>c.score<size*1.09))break
   ;[ax,ay]=l.arc.at(l.len*t)
   if(ax<0||ax>w||ay<0||ay>h)continue
   for(const sy of sides){
    for(const dy of [1.32,1.68,2.1,2.65,3.28,3.95]){
     offer(0,dy*sy)
     for(const dx of [.48,.86,1.14])for(const sx of sides)offer(dx*bw*sx,dy*sy)
    }
    for(const gap of [.68,1.15,1.85,2.6,3.6])for(const dy of [0,-.78,.78,-1.5,1.5])offer(sy*(bw+size*gap),dy)
   }
  }
  choices.sort((a,b)=>a.score-b.score)
  if(solve){
   const taken=new Set()
   const candidates=choices.filter(({x,y})=>{
    const key=Math.round(x*3/size)+':'+Math.round(y*3/size)
    if(taken.has(key))return false
    taken.add(key);return true
   })
   if(candidates.length)groups.push(candidates)
   continue
  }
  const best=choices[0]
  if(!best)continue
  const [x0,y0,x1,y1]=best.box
  reserve([x0-3,y0-2,x1+3,y1+2])
  layout.push(best)
 }
 if(solve)return arrangeNames(groups)
 return layout
}

// Each candidate already clears the projected arrows. Compare several
// deterministic placement orders, keeping more names before shorter leaders.
function arrangeNames(groups){
 function cutsLine({ax,ay,tx,ty,lead},[x,y,u,v]){
  if(!lead)return false
  for(let j=1;j<6;j++){
   const a=mix(ax,tx,j/6),b=mix(ay,ty,j/6)
   if(a>x&&a<u&&b>y&&b<v)return true
  }
  return false
 }
 function collides(a,b){
  const [x,y,u,v]=a.box,[x0,y0,u0,v0]=b.box
  return (x<u0+3&&u>x0-3&&v>y0-2&&y<v0+2)||cutsLine(a,b.box)||cutsLine(b,a.box)
 }
 let best=[],cost=Infinity
 const tight=groups.slice().sort((a,b)=>a.length-b.length)
 for(let order of [tight,groups,[...groups].reverse()]){
  for(let pass=0;pass<3;pass++){
   const placed=[],skipped=[]
   let score=0
   for(const options of order){
    const q=options.find(a=>!placed.some(b=>collides(a,b)))
    if(q){placed.push(q);score+=q.score}
    else skipped.push(options)
   }
   if(placed.length>best.length||placed.length===best.length&&score<cost){best=placed;cost=score}
   if(!skipped.length)break
   order=skipped.concat(order.filter(a=>!skipped.includes(a)))
  }
 }
 return best
}
function member(g,r,focus,group){
 if(group&&focus!=null){
   if(counterID(focus))return directionalGroup(focus,r)
   return r.group===g.routes[focus].group
 }
 return r.id===focus
}
function selected(g,r){
 const a=g.s.ocean
 return member(g,r,a.focus??g.hover?.r?.id,a.gyre)
}
function labelAnchors(g,p,only,columns){
 const {w,h,f}=g,labels=[]
 for(let item of g.geo.paths){
   const {r,arcs}=item
   if(only!=null&&!selected(g,r))continue
   const a=arcs.reduce((x,y)=>x&&x.length>=y.length?x:y,null)
   if(!a||a.length<f*(only!=null?.8:1.6))continue
   // The two zonal names can sit farther offshore, leaving space for the
   // short current along Australia's east coast at classroom resolutions.
   let anchor=!p.globe&&r.group==='sp'&&a.length>p.rect.w*.22?(r.kind==='暖'?.355:.695):.53
   if(columns){
    // Do not pin a leader onto an arrowhead, especially on a short coast.
    const fins=a.standard??=createRibbons(r,a,f,false)
    anchor=[.53,.42,.64,.32,.76,.23,.84].find(k=>
      !fins.some(v=>k*a.length>v.end-(v.end-v.neck)/.685-f*.33&&k*a.length<v.end+f*.4))??anchor
   }
   let [x,y]=a.at(a.length*anchor)
   if(x<0||x>w||y<0||y>h){
    // When zoomed, a long current can cross the viewport with its midpoint
    // outside. Attach its name to the nearest visible part.
    let best=Infinity
    for(let i=1;i<20;i++){
     const [px,py]=a.at(a.length*i/20)
     if(px<8||px>w-8||py<35||py>h-35)continue
     const d=Math.hypot(px-w/2,py-h/2)
     if(d<best){best=d;x=px;y=py;anchor=i/20}
    }
    if(!Number.isFinite(best))continue
   }
   if(only==null&&p.globe&&(r.route.filter(([lo,la])=>p.pt(lo,la)[2]>.115).length<(r.kind==='环'?.15:.46)*r.route.length || r.kind!=='环'&&a.length<f*1.97))continue
   labels.push({x,y,r,len:a.length,arc:a,anchor})
 }
 return labels
}
function drawLabels(g,p,only=null){
 const {c,w,h,f}=g
 const columns=p.globe&&w>935&&p.r<w*.31
 // setupGlobe replaces geo whenever the camera, stage or projection changes.
 // The label anchors are fixed for that view; hover and emphasis stay live.
 const key=only==null?'labelLayout':g.s.ocean.gyre?'gyre'+g.routes[only].group:'lock'+only
 const labels=g.geo['anchors'+key]??=labelAnchors(g,p,only,columns)
 const fontSize=clamp(f*(p.globe?1:.93),w<550?10.5:12,21)
 if(columns){
  for(const side of [-1,1]){
   let col=labels.filter(l=>(l.x-p.cx)*side>0).sort((a,b)=>a.y-b.y)
   let xd=p.cx+side*(p.r+f*1.45),last=f*6.3
   if((side===1?w-xd:xd)<fontSize*9.4)continue
   for(const l of col){
    const yy=clamp(l.y,last,h-f*4.6)
    if(yy<last-1)continue
    const on=selected(g,l.r)
    c.globalAlpha=g.s.ocean.focus!=null&&!on?.48:1
    const x0=l.x+side*9
    path(c,[[l.x,l.y],[x0,yy],[xd-side*10,yy]],'#aacadd87',1.05)
    circle(c,l.x,l.y,2.9,l.r.color)
    text(c,l.r.name,xd,yy,fontSize,on?l.r.color:ink,side>0?'left':'right',on?680:530)
    const ww=c.measureText(l.r.name).width
    g.geo.targets.push({x:xd+side*ww*.5,y:yy,dx:ww*.5+4,dy:fontSize*.74,r:l.r})
    last=yy+fontSize*2.12
   }
  }
 }else{
  const layout=g.geo[key]??=placeMapLabels(g,labels,fontSize)
  for(const {ax,ay,x,y,tx,ty,r,bw,lead} of layout){
   const on=selected(g,r)
   c.globalAlpha=g.s.ocean.focus!=null&&!on?.48:1
   if(lead){
    const connector=[[ax,ay],[tx,ty]]
    path(c,connector,'#082131c0',2.45)
    path(c,connector,r.color+'ef',1.2)
    circle(c,ax,ay,2,r.color)
   }
   text(c,r.name,x,y,fontSize,on?r.color:ink,'center',on?680:530,'#051826dd')
   g.geo.targets.push({x,y,dx:bw,dy:fontSize*.72,r})
  }
 }
 c.globalAlpha=1
}
export function setupGlobe(g,p){
 const a=g.s.ocean,date=worldDate(g.s)
 const original=g.standardRoutes??=compileRoutes(g.d.routes,g.d.terrain)
 // Keep the existing 27 curves and banks. Only the three Indian Ocean paths
 // change shape in July. Avoid a continuous transatlantic countercurrent in January.
 if(date==='201307'&&!g.summerRoutes){
   const fresh=summer.map((row,i)=>compile(row,MONSOON+i))
   for(const r of fresh)r.banks=banks(r,g.d.terrain)
   g.summerRoutes=[...original.slice(0,MONSOON),...fresh]
 }
 g.routes=date==='201307'?g.summerRoutes:original
 const paths=g.routes.filter(r=>date!=='201301'||r.id!==ATL).map(r=>({r,arcs:parts(p,r.route)})).filter(v=>v.arcs.length)
 g.geo={paths,trace:[],slice:null,targets:[]}
 // A pinned route that went behind the earth must not dim the whole new view.
 if(!g.regionTrip?.season&&a.focus!=null&&!paths.some(({r,arcs})=>selected(g,r)&&arcs.some(l=>
   l.length>=g.f*.8&&l.points.some(([x,y])=>x>=0&&x<g.w&&y>=0&&y<g.h)))){
  a.focus=null;a.gyre=false
  if(worldDate(g.s)!==date)setupGlobe(g,p)
  else if(a.streams)g.geo.trace=trace(g,p)
  return true
 }
 if(a.streams)g.geo.trace=trace(g,p)
 return false
}
// Link an actual 2013 grid location to the existing split-map inspector.
function drawStation(g,p){
 const site=stations[g.s.ocean.focus]
 if(!site)return null
 const [x,y,z]=p.pt(site[0],site[1]),r=clamp(g.f*.43,5,10)
 if(z<.08||x<r||y<r||x>=g.w-r||y>=g.h-r)return null
 const color=g.hover?.station?'#86fff2':'#ffdf9c'
 circle(g.c,x,y,r,'#071c2f','#04141ed9',3.4)
 circle(g.c,x,y,r,'#0d2837',color,1.65)
 circle(g.c,x,y,r*.37,color)
 return {x,y,r}
}
export function paintGlobe(g,withoutControls=false){
 const {c,f,p}=g,a=g.s.ocean
 frame(g,p)
 c.save()
 c.beginPath()
 if(p.globe)c.arc(p.cx,p.cy,p.r,0,TAU)
 else c.rect(p.rect.x,p.rect.y,p.rect.w,p.rect.h)
 c.clip()
 if(a.streams)currentField(g,g.geo.trace)
 if(a.wind)trade(g,p)
 const trip=g.regionTrip
 const focus=a.focus??g.hover?.r?.id
 if(a.paths)for(const {r,arcs} of g.geo.paths){
  const linked=seasonID(trip?.focus??a.focus)&&r.group==='ni'
  const dim=!linked&&(trip?(!member(g,r,trip.focus,trip.gyre)&&trip.fade>0):focus!=null&&!selected(g,r))
  for(const l of arcs)flow(g,r,l,!a.gyre&&r.id===focus,dim)
 }
 c.restore()
 if(withoutControls)return
 g.geo.slice=cut(g,p)
 g.geo.station=drawStation(g,p)
 g.geo.targets.length=0
 if(a.paths&&(a.names||a.focus!=null))drawLabels(g,p,a.focus)
}
export function globeHit(g,x,y){
 const {geo,s,p}=g,cut=geo.slice
 const dot=geo.station
 if(dot&&Math.hypot(dot.x-x,dot.y-y)<=dot.r+3)return {station:true}
 const target=geo.targets.find(l=>Math.abs(l.x-x)<=l.dx&&Math.abs(l.y-y)<=l.dy)
 if(target)return {r:target.r,byLabel:true}
 if(cut&&Math.abs(x-cut.h[0])<cut.bw/2&&Math.abs(y-cut.h[1])<cut.bh/2)return {cut:true}
 let best=clamp(g.f*.78,9,18),r=null
 if(s.ocean.paths)for(let a of geo.paths)for(let line of a.arcs)for(let [xx,yy] of line.points){
   const d=(x-xx)*(x-xx)+(y-yy)*(y-yy);if(d<best*best){best=Math.sqrt(d);r=a.r}
 }
 if(cut&&cut.points.some(q=>Math.hypot(q[0]-x,q[1]-y)<Math.min(9,best)))return {cut:true}
 return {r,pt:p.inv(x,y)}
}
export function pickGlobe(g,x,y){
 const info=g.hover=globeHit(g,x,y),{r,pt}=info
 if(info.station){
  g.ui.ink.style.cursor='pointer'
  tooltip(g,'同点对照　·　1 月与 7 月',x,y)
  return
 }
 g.ui.ink.style.cursor=info.cut||r?'pointer':'grab'
 let html=''
 if(r&&!g.s.ocean.names){
  const basin=basins[r.group]
  const note=routeNote(r.id,worldDate(g.s))||(basin?basin+' · ':'')+(r.kind==='环'?'自西向东':r.kind+'流')
  html='<b style="color:'+r.color+'">'+r.name+'</b>　'+note
 }
 if(pt){
   const [lo,la]=pt,heat=g.s.ocean.heat,flow=g.s.ocean.streams
   let note=[]
   const k=3600*clamp(Math.floor((la+90)*10),0,1799)+mod(Math.floor((lo+180)*10),3600)
   if(g.d.terrain[k]<128){
    if(heat){
     const [a,b]=getTemp(g,lo,la)
     if(a!=null&&b!=null)note.push(lon(2*Math.round(lo/2))+'　'+lat(2*Math.round(la/2)),'海温 '+a.toFixed(2)+' ℃　距平 '+sign(b)+' ℃')
    }
    if(flow){
     const v=speed(g,lo,la)
     if(v)note.push('5 m 流速　约 '+Math.round(Math.hypot(...v)*100)+' cm/s')
    }
   }
   if(note.length)html+=(html?'<br>':'')+note.join('<br>')
 }
 tooltip(g,info.byLabel?null:html,x,y)
}
