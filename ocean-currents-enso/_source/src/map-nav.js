// Orthographic and plate carrée share pointer controls, but use independent
// camera states. A flat map pans in its own projected coordinates.
import {clamp,mod,mix,D} from './data.js'
import {anchored,wrap} from './lens-math.js'
const ease=u=>u*u*u*(10+u*(-15+6*u))
const flatLimits=(z,t)=>clamp(t,.5/z,1-.5/z)
const magnification=v=>v.flat?v.mapScale:v.zoom
export function camera(v){
 return v.flat?{mapScale:v.mapScale??1,fx:v.fx??.5,fy:v.fy??.5}:{zoom:v.zoom,lon:v.lon,lat:v.lat}
}
export function zoomAt(p,z,x,y,modelPoint=p.inv(x,y)){
 if(!p.globe){
  z=clamp(z,1,8)
  const {cx,cy,width,height,fx,fy}=p.paper
  // Horizontal position is cyclic. Pan across the original 20°E map edge
  // without ever exposing an empty strip or losing the cursor anchor.
  const u=modelPoint?mod(modelPoint[0]-20,360)/360:fx
  const v=modelPoint?(90-modelPoint[1])/180:fy
  return {mapScale:z,fx:mod(u-(modelPoint?x-cx:0)/(width*z),1),fy:flatLimits(z,v-(modelPoint?y-cy:0)/(height*z))}
 }
 z=clamp(z,.78,4.5)
 // The detail camera uses a 1x minimum. A common scale factor lets its
 // inverse-projection solution work below 1x as well.
 const target=anchored({lon:p.lo,lat:p.la,zoom:p.zoom*2,r:p.r,cx:p.cx,cy:p.cy},modelPoint,x,y,z*2)
 return {zoom:z,lon:mod(target.lon,360),lat:clamp(target.lat,-77,77)}
}
export function dragSheet(p,base,dx,dy){
 const z=base.mapScale??1
 return {mapScale:z,fx:mod((base.fx??.5)-dx/p.rect.w,1),fy:flatLimits(z,(base.fy??.5)-dy/p.rect.h)}
}
function interpolate(from,to,u,basin){
 if(u>=1)return {...to}
 const t=basin?ease(u):1-(1-u)**3
 if(from.mapScale){
  // Interpolate in screen space to preserve the geographic centre of zoom.
  const a=from.mapScale*(1-t),b=to.mapScale*t,z=a+b
  return {mapScale:z,fx:mod(from.fx+wrap(360*(to.fx-from.fx))*b/(360*z),1),fy:(a*from.fy+b*to.fy)/z}
 }
 const arc=wrap(to.lon-from.lon)
 const valley=basin?Math.min(.33,.19*Math.abs(arc)/90):0
 const zoom=from.zoom**(1-t)*to.zoom**t
 return {lon:mod(from.lon+t*arc,360),lat:mix(from.lat,to.lat,t),
  zoom:Math.max(.78,zoom*(1-valley*Math.sin(t*Math.PI)**2))}
}
export function navigation(g,{paint,update,schedule,clearTip,reduced}){
 const state=()=>g.s.ocean
 const touches=new Map()
 let journey=null,gesture=null,cover=null
 function resetTouches(){touches.clear();gesture=null}
 function stop(){
  if(!journey)return
  journey=null;g.regionTrip=null
  g.dirty=true
 }
 function removeCover(){
  if(cover){cover.layer.remove();cover=null}
 }
 // Cross-fade only on a change of projection or layer. No image warping.
 // Draw both current canvases in this task while the WebGL buffer is live.
 function snapshot(){
  if(reduced.matches||g.w<1||g.h<1||g.s.scene!=='ocean')return
  if(cover?.waiting)return
  removeCover()
  if(state().detail&&document.body.dataset.field!=='ready')return
  g.dirty=true;paint()
  const source=g.ui.ink,layer=document.createElement('canvas')
  layer.width=source.width;layer.height=source.height
  layer.className='mapBlend';layer.setAttribute('aria-hidden','true')
  const c=layer.getContext('2d')
  c.drawImage(g.renderer.domElement,0,0);c.drawImage(source,0,0)
  source.after(layer)
  cover={layer,start:null,waiting:true}
  schedule()
 }
 function cancel(){
  stop();resetTouches();removeCover()
 }
 function sync(){
  const a=state(),v=magnification(a)??1
  const m=document.getElementById('mapFactor')
  if(!m)return
  const value=Number(v.toFixed(1))+'×'
  if(m.textContent!==value)m.textContent=value
  for(const [key,limited] of [['mapPlus',v>=(a.flat?8:4.5)-.0001],['mapMinus',v<=(a.flat?1:.78)+.0001]]){
   const btn=document.getElementById(key)
   if(btn.disabled!==limited)btn.disabled=limited
  }
  document.body.toggleAttribute('data-stacked-map',g.w<970&&g.h>g.w*.92)
  document.body.toggleAttribute('data-near',v>1.12&&!a.detail&&g.s.scene==='ocean')
  const ink=g.ui.ink
  ink.classList.toggle('zoomed',!!(a.flat&&v>1.001&&!a.detail&&g.s.scene==='ocean'))
 }
 function animate(to,duration,region=null,anchor=null){
  const from=camera(state())
  stop()
  const fixed=Object.keys(from).every(k=>Math.abs(to[k]-from[k])<.00001)
  if(reduced.matches||fixed){
    Object.assign(state(),to)
    if(region)Object.assign(state(),region)
    g.dirty=true;update(g);paint();return
  }
  journey={from,to,duration,region,anchor,last:performance.now(),elapsed:0}
  if(region){
   g.regionTrip={...region,fade:0}
   // Switch calendar and data together, before the route comes into view.
   // An in-flight month change must survive arrival.
   if(region.season){Object.assign(state(),region);update(g)}
  }
  schedule()
 }
 function step(now){
  if(cover){
   if(g.s.scene!=='ocean'||reduced.matches){removeCover()}
   else if(!state().detail||document.body.dataset.field!=='loading'){
    cover.waiting=false
    cover.start??=now
    const x=clamp((now-cover.start)/300,0,1)
    if(x>=1)removeCover()
    else cover.layer.style.opacity=1-x*x*(3-2*x)
   }
  }
  if(!journey)return
  const a=state(),j=journey
  if(g.s.scene!=='ocean'||a.detail||(j.to.mapScale!=null)!==a.flat){stop();return}
  j.elapsed+=clamp(now-j.last,0,72);j.last=now
  const u=reduced.matches?1:Math.min(1,j.elapsed/j.duration)
  const next=interpolate(j.from,j.to,u,!!j.region)
  if(j.anchor&&u<1)Object.assign(next,zoomAt(j.anchor.p,next.zoom??next.mapScale,j.anchor.x,j.anchor.y,j.anchor.ll))
  Object.assign(a,next)
  g.dirty=true
  if(j.region){
   g.regionTrip.fade=clamp((u-.53)*2.15,0,1)
   if(u===1&&!j.region.season)Object.assign(a,j.region)
  }
  if(u===1){
   stop()
   if(j.region)update(g)
  }
 }
 function basin([key,name,lon,lat,focus,zoom=1.03,paperZoom,season]){
  resetTouches();clearTip()
  const a=state(),region={focus,gyre:key!=='so'&&!season}
  if(season)region.season=season
  // Keep both projections aimed at the same region on the new short tours.
  const mobile=g.w<760&&g.w<g.h
  if(paperZoom&&mobile){
   paperZoom=Math.min(paperZoom,key==='pc'?1.69:key==='ac'?3.05:4.1)
   zoom=Math.min(zoom,key==='pc'?1.04:key==='ac'?1.51:1.68)
  }
  const paper=z=>({mapScale:z,fx:mod(lon-20,360)/360,fy:flatLimits(z,(90-lat)/180)})
  Object.assign(a,{paths:true,focus:null,gyre:false})
  let target,span
  if(a.flat){
   const z=paperZoom??(key==='so'?1.18:clamp(155/(key==='np'||key==='sp'?79:60),1.9,2.7))
   target=paper(z)
   span=Math.hypot(wrap((target.fx-a.fx)*360),180*(target.fy-a.fy))
   a.lon=mod(lon,360);a.lat=lat;a.zoom=zoom
  }else{
   if(paperZoom)Object.assign(a,paper(paperZoom))
   target={lon:mod(lon,360),lat,zoom}
   span=Math.hypot(wrap(lon-a.lon)*Math.cos((a.lat+lat)*D/2),lat-a.lat)
  }
  if(!season)update(g)
  animate(target,clamp(590+span*6+190*Math.abs(Math.log(magnification(a))),640,1680),region)
 }
 function zoom(by,x,y,wheel=false){
  const a=state(),p=g.p
  if(!p||p.regional||a.detail)return
  clearTip()
  const base=journey&&!journey.region?(journey.to.mapScale??journey.to.zoom):magnification(a)
  const centerX=p.globe?p.cx:p.paper.cx,centerY=p.globe?p.cy:p.paper.cy
  x??=centerX;y??=centerY
  const ll=p.inv(x,y)
  const target=zoomAt(p,base*by,x,y,ll)
  animate(target,wheel?165:303,null,{p,x,y,ll})
 }
 function fit(){
  clearTip()
  const a=state()
  animate(a.flat?{mapScale:1,fx:.5,fy:.5}:{lon:a.lon,lat:a.lat,zoom:1},360)
 }
 function startTouch(id,x,y){
  if(touches.size>=2)return true
  touches.set(id,{x,y})
  if(touches.size!==2)return false
  const [a,b]=touches.values(),mx=(a.x+b.x)/2,my=(a.y+b.y)/2
  const p=g.p
  clearTip()
  gesture={p,anchor:p.inv(mx,my),dist:Math.max(4,Math.hypot(a.x-b.x,a.y-b.y)),zoom:magnification(state())}
  return true
 }
 function movingTouch(id,x,y){
  if(!touches.has(id))return false
  touches.set(id,{x,y})
  if(!gesture)return false
  const [a,b]=touches.values()
  const z=gesture.zoom*Math.hypot(a.x-b.x,a.y-b.y)/gesture.dist
  Object.assign(state(),zoomAt(gesture.p,z,(a.x+b.x)/2,(a.y+b.y)/2,gesture.anchor))
  g.dirty=true;paint()
  return true
 }
 function endTouch(id){
  if(!touches.delete(id)||!gesture)return false
  gesture=null
  const next=touches.entries().next().value
  g.drag=next?{id:next[0],...next[1],start:{...state()},moved:true}:null
  return true
 }
 return {step,sync,stop,snapshot,removeCover,cancel,resetTouches,active:()=>!!(journey||cover),basin,zoom,fit,startTouch,movingTouch,endTouch}
}
