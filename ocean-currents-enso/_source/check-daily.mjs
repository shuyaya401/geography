// Independent verification of delta unpacking, padded seams and probe bearings.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {interpolated,streamline} from './src/streamline.js'
import {unpackHeat,unpackDay,sampleDay,texWidth,texHeight,compass} from './src/daily.js'
import {view,anchored,flight,wrap,arcBetween,sectionAt} from './src/lens-math.js'
import {withTropics} from './src/tropics.js'
import {sites} from './src/regions.js'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const raw=JSON.parse(gunzipSync(Buffer.from(read('data/ocean.b64'),'base64')).toString())
assert.equal(sites.length,withTropics(raw.routes).length+1)
const fixtures=[
 [141+2/12,35+4/12,[1.26,.79,.93],'东北'],
 [-74-8/12,35.5,[1.65,1.69,1.65],'东北'],
 [27.75,-33-7/12,[2.09,2.02,2.13],'西南']
]
// A longitude at -180° is also 180°E. Reject points outside the
// averaged strip before snapping to 2° ERSST probe columns.
for(const [lo,la] of [[-85,0],[20,1],[140.49,2],[-110,2.01],[178,-2.03],[274.51,0]])assert.equal(sectionAt(lo,la),null)
assert.equal(sectionAt(140.5,-2),0)
assert.equal(sectionAt(-85.5,2),1)
assert.equal(sectionAt(180,0),sectionAt(-180,0))
const distance=(a,b)=>{
 const k=Math.PI/180,[x,y]=a,[u,v]=b
 return 2*Math.asin(Math.sqrt(Math.sin(.5*k*(y-v))**2+Math.cos(k*y)*Math.cos(k*v)*Math.sin(.5*k*(x-u))**2))
}
let arcs=0,front=0
for(const [lon,lat] of [[179,10],[0,0],[167,70],[-26,-74]]){
 const p=view(1200,720,{lon,lat,zoom:1})
 for(let i=0;i<62;i++){
  const [a,b]=[i,i*3.321+1].map(t=>p.inverse(p.cx+.88*p.r*Math.sin(t),p.cy+.87*p.r*Math.cos(t)))
  const pts=arcBetween(p,{lo:a[0],la:a[1]},{lo:b[0],la:b[1]}).map(q=>p.inverse(...q))
  const whole=distance(a,b)
  let sum=0
  for(let j=1;j<pts.length;j++)sum+=distance(pts[j-1],pts[j])
  assert.ok(Math.abs(sum-whole)<1e-7)
  arcs++
 }
}
let compared=0,seams=0,thermalWet=0,segments=0,lines=0,lowest=1
for(const [n,year] of [2013,2015,2022].entries()){
 const b=gunzipSync(Buffer.from(read('data/day-'+year+'.b64'),'base64'))
 const scalars=gunzipSync(Buffer.from(read('data/temp-'+year+'.b64'),'base64'))
 const heat=unpackHeat(scalars),data=unpackDay(b,heat)
 assert.equal(sampleDay(data,143,36,heat).temperature,[20.4,22.9,21][n])
 assert.equal(sampleDay(data,143,37,heat).temperature,[17,15.7,20.3][n])
 assert.equal(texWidth,2162);assert.equal(texHeight,4082)
 const plane=4320*2041
 let wet=0
 for(let j=0;j<2041;j++){
  const a=j*2162*4,c=a+2041*2162*4
  for(const [to,from] of [[a,c+8640],[c,a+8640],[a+8644,c+4],[c+8644,a+4]]){
   assert.deepEqual(data.subarray(to,to+4),data.subarray(from,from+4))
   seams++
  }
  let prev=0
  for(let i=0;i<4320;i++){
   const d=4*(1+i%2160)+(i>=2160?c:a),k=j*4320+i
   if(i){b[k]+=b[k-1];b[k+plane]+=b[k+plane-1]}
   const z=scalars[k]+scalars[k+plane]*256
   prev+=z%2?-(z+1)/2:z/2
   if(prev!==heat[k]||!!prev!==!!b[k]||prev<0||prev>381)throw Error('Incorrect thetao at '+i+','+j)
   if(prev)thermalWet++
   if(data[d]!==b[k]||data[d+1]!==b[k+plane]||!b[k]!==!b[k+plane]||!!data[d+2]!==!!b[k]||data[d+3]!==Math.round(prev*2/3))throw Error('Incorrect UV at '+i+','+j)
   wet+=!!b[k]
   compared++
  }
 }
 assert.equal(wet,6145586)
 const daily=sampleDay(data,-120,0,heat)
 assert.ok(daily&&sectionAt(daily.lo,daily.la)!=null)
 let misses=0
 for(let x=140.5*12;x<=274.5*12;x++)for(let y=-24;y<=24;y++){
  const m=sampleDay(data,x/12,y/12,heat)
  if(!m){misses++;continue}
  const pos=sectionAt(m.lo,m.la)
  assert.ok(pos!=null&&pos>=0&&pos<=1)
  front++
 }
 assert.equal(misses,121)
 const climate=raw.climate[year+'12']
 for(let x=142;x<=274;x+=2){
  const col=x-141
  assert.ok([climate.section.depth[col],climate.section.depth[col+1],
   climate.world.sst[44*180+x/2],climate.world.ssta[44*180+x/2]].every(Number.isFinite))
 }
 assert.equal(sampleDay(data,115,35),null)
 assert.equal(sampleDay(data,0,-84),null)
 for(const lon of [-.0833333,0,179.92,180,-180,-180.0833333,360])for(const lat of [-65,-40,-.2,18,43,76]){
  assert.deepEqual(sampleDay(data,lon,lat),sampleDay(data,lon+360,lat))
 }
 for(const [lon,lat,speeds,dir] of fixtures){
  const m=sampleDay(data,lon,lat)
  assert.ok(Math.abs(m.speed-speeds[n])<.03,JSON.stringify({year,m}))
  assert.equal(compass(m.bearing),dir,JSON.stringify({year,m,dir}))
 }
 // The points are stored upstream-to-downstream, including the backward half.
 for(const [lon,lat,zoom] of [[145.2,35.3,12],[-72,35.7,11],[26,-36,10],[-79,-11,9],[180,2,6],[-.1,-52,9],[148,36.2,18]]){
  const p=view(1280,586,{lon,lat,zoom})
  for(let y=76;y<520;y+=87)for(let x=115;x<1180;x+=124){
   const ll=p.inverse(x,y),a=sampleDay(data,...ll)
   if(!a||a.speed<.05)continue
   const pts=streamline(data,p,[a.lo,a.la])
   if(!pts)continue
   lines++
   for(let j=1;j<pts.length;j++){
    const u=pts[j-1],v=pts[j],x=(u.lo+v.lo)/2,y=(u.la+v.la)/2
    const vel=interpolated(data,x,y)
    assert.ok(vel&&v.time>u.time&&v.d>u.d)
    const [dx,dy]=p.vector(x,y,vel.u,vel.v)
    const ax=v.x-u.x,ay=v.y-u.y
    const dot=(ax*dx+ay*dy)/(Math.hypot(ax,ay)*Math.hypot(dx,dy))
    lowest=Math.min(lowest,dot)
    segments++
    assert.ok(dot>.85,'streamline reversed '+JSON.stringify({year,x,y,vel,dot}))
   }
  }
 }
 console.log(year,wet,'wet grid points')
}
let hits=0,anchors=0,vectors=0
for(const [w,h] of [[1280,586],[375,571],[817,276]]){
 for(let i=0;i<365;i++){
  const lon=wrap(i*138.37),lat=i%89*2-88,zoom=1+i%29
  const p=view(w,h,{lon,lat,zoom})
  for(let j=0;j<10;j++){
   const x=w*((i*33+j*11)%93)/93,y=h*((i*11+j*17)%97)/97
   const ll=p.inverse(x,y)
   if(!ll)continue
   const [xx,yy,z]=p.point(...ll)
   assert.ok(Math.hypot(x-xx,y-yy)<1e-5)
   hits++
   if(z>.5&&Math.abs(ll[1])<86){
    const a=anchored(p,ll,x,y,zoom*1.25),q=view(w,h,a),xy=q.point(...ll)
    if(Math.abs(a.lat)<89.9){
     assert.ok(Math.hypot(x-xy[0],y-xy[1])<1e-4)
     anchors++
    }
    const u=Math.sin(i+j),v=Math.cos(i+j)
    const eps=.00001,end=p.point(ll[0]+eps*u/Math.cos(ll[1]*Math.PI/180),ll[1]+eps*v)
    const [dx,dy]=p.vector(...ll,u,v)
    const k=eps*Math.PI/180*p.r
    assert.ok(Math.hypot((end[0]-x)/k-dx,(end[1]-y)/k-dy)<.00001)
    vectors++
   }
  }
 }
}
for(const from of sites)for(const to of sites){
 const [lon,lat,zoom]=from,[a,b,c]=to
 for(let i=0;i<=50;i++){
  const p=flight({lon,lat,zoom},{lon:a,lat:b,zoom:c},i/50)
  assert.ok(p.zoom>=1&&p.zoom<=32&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180)
 }
}
assert.equal(thermalWet,6145586*3)
assert.ok(lines>560&&segments>60000)
console.log({arcs,front,compared,thermalWet,seams,hits,anchors,vectors,lines,segments,lowest})
