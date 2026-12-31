// Use the real drawing geometry, before rasterization. The tiny canvas
// substitute is only for Node. The offline browser checks also read pixels.
import assert from 'node:assert/strict'
import {allPaths as routes,parts,projection,d} from './test-atlas.mjs'
const {ribbons}=await import('./src/currents.js')
const {mod}=await import('./src/data.js')
const {chartProfile}=await import('./src/filaments.js')
globalThis.Path2D=class{moveTo(){} lineTo(){} quadraticCurveTo(){} closePath(){} addPath(){}}
const c={save(){},restore(){},fill(){},stroke(){},beginPath(){},moveTo(){},lineTo(){},createLinearGradient(){return {addColorStop(){}}}}
const land=([x,y])=>d.terrain[Math.floor((y+90)*10)*3600+mod(Math.floor((x+180)*10),3600)]>=128
let count=0,coastal=0
for(const r of routes){
 const {room}=r.banks
 assert.equal(room.length,r.route.length*2)
 for(let i=0;i<r.route.length;i++){
  const s=r.route[i][2]
  for(let h=0;h<2;h++){
   const w=room[2*i+h]
   assert.ok(w>0&&w<=6)
   if(w<4.5)coastal++
   if(i)assert.ok(Math.abs(w-room[2*(i-1)+h])<=.58*(s-r.route[i-1][2])+1e-5)
   count++
  }
 }
}
const poses=[[69,5.5,1.88],[69,5.5,1.68],[-155,4,1.12],[-33,4.5,1.78],[207,6,1],[-42,27,2.2],[144,29,2.7],[-77,16,3.5],[43,-21,2.9],[-15,-72,1.4],[-148,-26,1.4],[4,23,2.7],[68,-23,2.3],
 ...Array.from({length:18},(_,i)=>[20*i,47*Math.cos(i*1.25),1.07])]
function survey(w,h,f,extra=false){
 const covered=new Set()
 let total=0,landfall=0,outside=0,spines=0,spineLand=0,folds=0,tracks=0
 for(const [lon,lat,zoom] of poses){
  const g={c,w,h,f,t:1,s:{scene:'ocean',ocean:{lon,lat,zoom,flat:false}}}
  const p=projection(g)
  for(const r of routes)for(const line of parts(p,r.route)){
   assert.ok(line.index>=0&&line.index+line.points.length<=r.route.length)
   assert.ok(line.first===r.route[line.index][2]&&line.last===r.route[line.index+line.points.length-1][2])
   if(line.length<13)continue
   ribbons(g,r,line,extra,false)
   const b=line[extra?'large':'bed']
   if(!b)continue
   covered.add(r)
   assert.equal(b.tracks.length,13)
   tracks+=b.tracks.length
   for(let i=0;i<=b.n;i++){
     let last=-Infinity
     const ax=b.tracks[6].xy,t=i*2,j=Math.max(t-2,0),k=Math.min(t+2,2*b.n)
     const ux=ax[j+1]-ax[k+1],uy=ax[k]-ax[j]
     for(const {xy,m} of b.tracks){
       const x=xy[t],y=xy[t+1]
       assert.ok(Number.isFinite(x)&&Number.isFinite(y))
       const signed=ux*(x-ax[t])+uy*(y-ax[t+1])
       if(signed<last-.07)folds++
       last=signed
       if(x<0||x>g.w||y<0||y>g.h)continue
       const ll=p.inv(x,y)
       if(!ll){outside++;continue}
       const hit=land(ll)
       if(m===0){spines++;if(hit)spineLand++}
       if(hit)landfall++
       total++
     }
   }
  }
 }
 return {covered:covered.size,total,landfall,outside,spines,spineLand,folds,tracks}
}
const tests=[survey(1440,674,17.78),survey(390,644,11.3,true),survey(1920,892,23.7)]
let samples=0
for(const r of tests){
 assert.equal(r.covered,33)
 assert.equal(r.spineLand,0)
 assert.equal(r.landfall,0)
 assert.equal(r.outside,0)
 // Adjacent strands may cross in a braid but should mostly stay in order.
 assert.ok(r.folds<.015*r.total)
 samples+=r.total
}
assert.ok(samples>1500000&&count>6000&&coastal>1000)
let taperChecks=0
for(const fx of [.07,.5,.93])for(const scale of [1,2.6,8]){
 const map=projection({w:1440,h:674,f:17.78,s:{scene:'ocean',ocean:{flat:true,fx,fy:.5,mapScale:scale}}})
 for(const r of routes)for(const l of parts(map,r.route)){
  const shape=chartProfile(r,l)
  for(let i=0;i<l.points.length;i++){
    const profile=shape(l.dist[i])
    assert.ok(profile>.60&&profile<1.15)
    taperChecks++
  }
 }
}
console.log(JSON.stringify({poses:poses.length*tests.length,samples,landfall:0,outsideSphere:0,bankSamples:count,coastal,taperChecks}))
