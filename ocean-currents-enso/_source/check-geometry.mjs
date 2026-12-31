// Real production geometry, no canvas required. Node 24+ / 26.
import assert from 'node:assert/strict'
import {allPaths as routes,parts,projection,d} from './test-atlas.mjs'
const {measure}=await import('./src/draw.js')
const {createRibbons}=await import('./src/arrows.js')
const {setupVolume}=await import('./src/volume.js')
const {sourceTransform,patchPoint,cutState}=await import('./src/cut.js')
const {mod}=await import('./src/data.js')
globalThis.Path2D=class {moveTo(){}lineTo(){}quadraticCurveTo(){}closePath(){}}
let cases=0,heads=0,worst=1,short=0,bad=0,land=0,samples=0
for(const r of routes){
 for(const [x,y] of r.route){
   const k=3600*Math.floor((y+90)*10)+mod(Math.floor((x+180)*10),3600)
   if(d.terrain[k]>=128)land++
   samples++
 }
}
assert.equal(land,0,'a sampled route point crosses the 0.1 degree land mask')
const dimensions=[[390,644,11.3],[1280,586,15.8],[1920,906,23.7]]
for(const [w,h,f] of dimensions){
 const all=[[207.5,6,true],[207.5,6,false]]
 for(let lon=0;lon<360;lon+=15)for(let lat of [-70,-47,0,47,70])all.push([lon,lat,false])
 for(const [lon,lat,flat] of all)for(let zoom of (flat?[1]:[.78,1,1.6])){
  const p=projection({s:{scene:'ocean',ocean:{lon,lat,flat,zoom}},w,h,f})
  cases++
  for(const r of routes)for(const l of parts(p,r.route))for(const focus of [false,true]){
    const items=createRibbons(r,l,f,flat,focus)
    if(!items.length)short++
    for(const v of items){
     const n=l.at(v.neck),q=l.at(v.end),t=l.at(v.end-.3)
     const x=q[0]-n[0],y=q[1]-n[1],cos=(x*t[2]+y*t[3])/(Math.hypot(x,y)*Math.hypot(t[2],t[3])||1)
     if(!Number.isFinite(cos)||cos<.86||v.start>=v.neck||v.neck>=v.end||v.end>l.length)bad++
     worst=Math.min(worst,cos);heads++
    }
  }
 }
}
let cameras=0,levelError=0,probeError=0,seams=0,seamError=0,faceChecks=0
for(const [w,h,f] of dimensions){
 const g={w,h,f,d,s:{date:'201512',pacific:{sheet:false}}}
 for(const date of ['201312','201512','202212'])for(const sheet of [true,false]){
   g.s.date=date
   for(let yaw of [-38,-15,0,15,38])for(let pitch of [0,19,48]){
    Object.assign(g.s.pacific,{sheet,yaw,pitch})
    setupVolume(g)
    cameras++
    if(sheet&&pitch===0&&yaw===0){
     const d20=d.climate[date].sheet.d20
     for(const m of g.vol.scene.children){
      const {kind,side}=m.material.uniforms
      if(kind.value===1){
       const col=side.value*134
       for(const i of m.geometry.index.array)assert.notEqual(d20[i%21][col],null,'closed a side over missing depth')
      }else if(kind.value===3){
       for(const i of m.geometry.index.array)assert.notEqual(d20[Math.floor(i/135)][i%135],null)
      }
      faceChecks++
     }
    }
    if(!sheet&&date==='201512'){
     for(const [lon,lat,flat] of [[207.5,6,true],[207.5,6,false],[191,17,false],[221,-14,false]]){
      g.p=projection({s:{scene:'ocean',ocean:{lon,lat,flat,zoom:1}},w,h,f})
      const tr=sourceTransform(g.p,w,h)
      for(const t of [0,.18,.35,.51,.555,.735,.95,1]){
       const fx=cutState(g,tr,t)
       for(const v of [0,1])for(let i=0;i<=134;i++){
        const u=i/134,[left,top,lx,ly]=tr.rect
        const phi=v*Math.PI/9,lam=(140.5+i-lon)*Math.PI/180
        const a=flat?u:Math.cos(phi)*Math.sin(lam)
        const b=flat?v:Math.sin(phi)*Math.cos(tr.view[1])-Math.cos(phi)*Math.cos(lam)*Math.sin(tr.view[1])
        const pt=g.vol.project(u,v,0)
        const x=(1+left+lx*a)*w/2*(1-fx.open)+pt[0]*fx.open
        const y=(1-top-ly*b)*h/2*(1-fx.open)+pt[1]*fx.open-fx.lift-v*fx.spread
        const drawn=patchPoint(g,fx,u,v)
        seamError=Math.max(seamError,Math.hypot(drawn[0]-x,drawn[1]-y))
        seams++
       }
      }
     }
    }
    for(const depth of [0,50,150,260]){
     const [x,y]=g.vol.project(.38,0,depth)
     levelError=Math.max(levelError,Math.abs(y-g.vol.project(.83,0,depth)[1]))
     probeError=Math.max(probeError,Math.abs(g.vol.pick(x,y)-.38))
    }
   }
 }
}
assert.ok(levelError<1e-6&&probeError<1e-6)
assert.equal(bad,0)
assert.ok(seamError<1e-6)
console.log(JSON.stringify({cases,heads,bad,worstCos:+worst.toFixed(3),land,samples,cameras,levelError,probeError,seams,seamError,faceChecks}))
