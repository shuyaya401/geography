import * as T from 'three'
import {clamp,expand,D,level20,lon} from './data.js'
import {loadFineRelief} from './relief.js'
import {projection,reliefMap} from './atlas.js'
import {texWidth,texHeight,prepareDaily,sampleDay} from './daily.js'
import {createStreamPass} from './stream-pass.js'
import {badgeAt,view,anchored,bounded,flight,wrap,sectionAt} from './lens-math.js'
import {paintOverlay} from './lens-overlay.js'
import {seasonID} from './tropics.js'
import {sites,regions,equatorSite} from './regions.js'

// Fixed sample pairs are optional geographic bookmarks. Date switches hold
// both coordinates; values always come from the selected daily field.
const bookmarks={
 1:[[143,36],[143,37]],
 9:[[-73,37],[-73,38.5]],
 18:[[28,-33.5],[28,-35]],
 7:[[-77.5,-11.5],[-79,-11.5]],
 24:[[-60.5,-56],[-60.5,-58]],
 [equatorSite]:[[-120,0],[-120,3]]
}

export const inLens=g=>g.s.scene==='ocean'&&g.s.ocean.detail
const degrees=(a,b)=>Math.hypot(wrap(a.lon-b.lon)*Math.cos(b.lat*D),a.lat-b.lat)
function textureFor(data){
 const texture=new T.DataTexture(data,texWidth,texHeight,T.RGBAFormat,T.UnsignedByteType)
 texture.minFilter=texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}
async function fetchField(key,kind){
 const year=key.slice(0,4)
 let text=document.getElementById(kind+'-'+year)?.textContent
 if(import.meta.env.DEV&&!text)text=await (await fetch('./data/'+(kind==='flow'?'day':'temp')+'-'+year+'.b64')).text()
 if(!text)throw Error('未找到 '+year+' 年的本地日均流场')
 return new Uint8Array(await expand(text))
}

export function createLens(g,{paint,update,reduced}){
 const a=()=>g.s.ocean
 const state={lon:165,lat:20,zoom:1}
 const touches=new Map()
 let reliefTask,pass,texture,loaded='',waiting='',failed='',travel=null,anchor=null,gesture=null
 let pin=null,secondPin=null,cursor=null,lastOverlay='',pointerStamp=0
 const live=()=>inLens(g)&&loaded===g.s.date
 const project=()=>{
  // Use exactly the same viewport when the user asks for this location.
  // A selected site has its own globe composition and camera target.
  const basis=a().frameLink==='round'?projection({w:g.w,h:g.h,f:g.f,s:{scene:'ocean',ocean:{...state,flat:false}}}):null
  return view(g.w,g.h,state,basis)
 }
 let pending=null,preloadTimer=0,retireTimer=0
 function retireFrame(){
  clearTimeout(retireTimer)
  if(!pass)return
  // Keep the most recent bake for quick back-and-forth comparisons.
  retireTimer=setTimeout(()=>{if(!inLens(g))pass.releaseFrame()},30000)
 }
 function dailyData(key){
   if(pending?.key===key)return pending.task
   const ref=pending={key}
   const active=()=>pending===ref
   ref.task=Promise.all([fetchField(key,'flow'),fetchField(key,'temp')]).then(([bytes,temps])=>
     active()?prepareDaily(bytes,temps,active):null
   ).catch(e=>{if(active())pending=null;throw e})
   return ref.task
 }
 function planDetail(){
   clearTimeout(preloadTimer)
   const o=a(),key=g.s.date
   if(pending&&pending.key!==key)pending=null
   if(seasonID(o.focus)||(o.flat?o.mapScale:o.zoom)<1.85||o.detail||g.s.scene!=='ocean'||loaded||pending)return
   // At most one prefetched day. Never decode while a drag/flight is in progress.
   preloadTimer=setTimeout(()=>{
    if(a()!==o||o.detail||g.s.date!==key||g.s.scene!=='ocean'||g.drag||g.transition||pending||loaded)return
    dailyData(key).catch(()=>{})
   },430)
 }
 const refresh=()=>{g.dirty=true;paint()}
 const status=(mode,txt='')=>{
  const node=document.getElementById('dailyStatus')
  node.hidden=!mode||mode==='ready'
  node.textContent=txt
  document.body.dataset.field=mode
 }
 async function load(key){
  waiting=key
  status('loading','正在读取 '+key.slice(0,4)+' 年的本地流场')
  try{
   reliefTask??=loadFineRelief().then(relief=>{
    g.fineRelief=relief
    if(live())refresh()
   }).catch(e=>console.warn('保留 6′ 地形',e.message))
   const data=await dailyData(key)
   if(!data||waiting!==key||!inLens(g)||g.s.date!==key||loaded===key)return
   const next=textureFor(data.data)
   g.nearTemp=data.heat;pending=null
   texture?.dispose();texture=next;loaded=key;waiting=''
   if(travel)travel.last=performance.now()
   refresh()
  }catch(e){
   if(waiting!==key)return
   failed=key;waiting='';stop()
   status('error','日均流场读取失败，请返回地球视图重试')
   console.error(e)
  }
 }
 function animate(to,instant=false){
  const dist=degrees(state,to),factor=Math.abs(Math.log(to.zoom/state.zoom))
  if(instant||reduced.matches||dist+factor<.001){
   Object.assign(state,to);travel=null;return
  }
  travel={from:{...state},to,last:performance.now(),elapsed:0,
   duration:clamp(480+factor*350+dist*6+(Math.min(to.zoom,state.zoom)>2&&dist>15?600:0),520,2240)}
 }
 function stop(complete=false){
  if(travel&&complete)Object.assign(state,travel.to)
  travel=null
 }
 function resetHands(){
  touches.clear();gesture=cursor=anchor=null
  g.ui.ink.style.cursor='grab'
 }
 function enter(site=null,instant=false,here=false){
  clearTimeout(preloadTimer)
  const o=a()
  o.frameLink=null
  if(here&&site==null&&!inLens(g)){
    // A globe preserves every projected point. The map changes projection,
    // so carry its centre and angular scale instead of copying its zoom.
    const p=g.p
    o.frameLink=o.flat?'flat':'round'
    if(p.globe)Object.assign(state,{lon:wrap(p.lo),lat:p.la,zoom:p.zoom})
    else{
      const ll=p.inv(g.w*.5,g.h*.5)??p.inv(p.paper.cx,p.paper.cy)??[200,0]
      const unit=.472*Math.min(g.w,g.h)
      Object.assign(state,{lon:wrap(ll[0]),lat:clamp(ll[1],-89.9,89.9),zoom:bounded(p.rect.h/(Math.PI*unit))})
    }
    o.detail=true
  }else if(!inLens(g)){
   Object.assign(state,o.flat&&o.mapScale>1.02?{lon:wrap(20+360*o.fx),lat:clamp(90-180*o.fy,-77,77),zoom:o.mapScale}:{lon:wrap(o.lon),lat:o.lat,zoom:Math.max(1,o.zoom)})
   o.detail=true
  }
  resetHands();pin=secondPin=null;failed='';o.site=site;o.extension=false
  if(o.duo&&bookmarks[site])[pin,secondPin]=bookmarks[site]
  else if(site===equatorSite)pin=bookmarks[equatorSite][0]
  let to
  if(o.frameLink)to={...state}
  else if(site!=null){
   const [lon,lat,z]=sites[site]
   // On a portrait screen retain enough of the neighbouring coastline.
   to={lon,lat,zoom:z*(g.w<g.h?.79:1)}
  }else{
   const original=o.lon===207.5&&o.lat===6&&o.zoom===1&&(!o.flat||o.mapScale===1)
   to=original?{lon:163,lat:22,zoom:1}:{...state}
  }
  animate(to,instant)
 }
 function reset(){
  stop();resetHands();pin=secondPin=null;failed=''
  Object.assign(state,{lon:163,lat:22,zoom:1})
  Object.assign(a(),{site:null,frameLink:null,extension:false,graticule:false,bearings:false,bright:false,thermal:false,duo:false,traceLine:true,rate:1})
 }
 function leave(){
  if(!a().detail)return
  const o=a(),id=o.site
  // Keep the original basin if the user just looked closer. A different
  // site or a free pan must not resurrect a now-unrelated highlighted route.
  if(o.frameLink){
   // The main camera and its current selection were untouched by this close-up.
   o.frameLink=null
  }else if(id!=null&&(id!==o.focus||id===equatorSite)){
   const group=g.d.routes[id]?.[0]
   const region=regions.find(b=>b[0]===group)
   const equator=id===equatorSite
   o.focus=equator?null:id;o.gyre=false;o.paths=true
   o.lon=equator?207.5:region?.[2]??sites[id][0]
   o.lat=equator?6:region?.[3]??sites[id][1]
   // On a different site, give the plate carrée view its own valid centre.
   // Restore a world map if the previous crop was on another ocean.
   Object.assign(o,{zoom:1,mapScale:1,fx:.5,fy:.5})
  }else if(id==null){
   Object.assign(o,{focus:null,gyre:false,lon:state.lon,lat:clamp(state.lat,-77,77),zoom:1,mapScale:1,fx:.5,fy:.5})
  }
  o.detail=false;o.duo=false;stop();resetHands();pin=secondPin=null;waiting=failed=lastOverlay=''
  retireFrame()
  status('')
 }
 function globe(){
  a().site=null;a().extension=false;pin=secondPin=cursor=null
  animate({...state,zoom:1})
 }
 function extension(){
  const extended=a().extension=!a().extension
  const [lon,lat,z]=extended?[148,36.2,18]:sites[1]
  if(!a().duo)pin=null
  cursor=null
  animate({lon,lat,zoom:z*(g.w<g.h?.79:1)})
 }
 function sectionTarget(){
  if(!live()||!pin||a().duo||travel||!onScreen(project(),pin))return null
  const u=sectionAt(...pin)
  if(u==null||g.fineRelief?.land(...pin)||!sampleDay(texture.image.data,...pin))return null
  const target=level20(g,u)
  return Number.isFinite(target.depth)?target:null
 }
 function holdSection(){
  stop();resetHands();retireFrame();status('')
 }
 function showSectionTarget(){
  const button=document.querySelector('#readout [data-a=monthly]')
  if(!button)return
  const target=sectionTarget()
  button.hidden=!target
  if(!target)return
  const label=lon(target.x)+' 月均剖面'
  if(button.textContent!==label){
   button.textContent=label
   button.title='查看 '+lon(target.x)+' 附近的 2°S–2°N 月均剖面'
  }
 }
 function render(){
  if(!live()){
   g.c.clearRect(0,0,g.w,g.h)
   if(waiting!==g.s.date&&failed!==g.s.date)load(g.s.date)
   return
  }
  if(waiting)waiting=''
  if(!pass)pass=createStreamPass(g.renderer,reliefMap(g))
  const now=performance.now()
  if(travel){
   if(reduced.matches)stop(true)
   else{
    travel.elapsed+=clamp(now-travel.last,0,82);travel.last=now
    const fraction=Math.min(travel.elapsed/travel.duration,1)
    Object.assign(state,flight(travel.from,travel.to,fraction))
    if(fraction===1)travel=null
   }
  }
  const p=project()
  const moving=!!(travel||touches.size||now-pointerStamp<100)
  pass.paint(p,texture,g.t,{moving,thermal:a().thermal,terrain:g.fineRelief})
  if(document.body.dataset.field!=='ready')status('ready')
  const key=[p.w,p.h,p.lon,p.lat,p.zoom,loaded,pin,secondPin,cursor,a().duo,a().graticule,a().bearings].join('/')
  if(g.dirty||key!==lastOverlay||pin&&!a().duo&&a().traceLine&&g.play){
   const pair=bookmarks[a().site]
   const preset=a().duo&&pair&&pin===pair[0]&&secondPin===pair[1]
   if(g.dirty||lastOverlay!==key)showSectionTarget()
   paintOverlay(g,p,texture.image.data,pin,cursor,secondPin,preset)
   lastOverlay=key
  }
  g.dirty=false
 }
 function compare(){
  const o=a()
  o.duo=!o.duo;cursor=null
  if(!o.duo){pin=secondPin=null;return}
  const pair=bookmarks[o.site]
  const target=travel?view(g.w,g.h,travel.to):project()
  if((!pin||pin===pair?.[0])&&pair?.every(ll=>onScreen(target,ll,26)))[pin,secondPin]=pair
 }
 function clear(){
  if(!pin&&!a().duo)return false
  if(!pin&&a().duo){a().duo=false;update(g)}
  pin=secondPin=cursor=null;refresh();return true
 }
 function onScreen(p,ll,gap=0){
  const [x,y,z]=p.point(...ll)
  return z>.12&&x>=gap&&y>=gap&&x<=p.w-gap&&y<=p.h-gap
 }
 function hit(p,x,y,gap){
  const locs=[pin,secondPin].filter(Boolean)
  const distance=ll=>{
   if(!ll)return Infinity
   const [xx,yy,z]=p.point(...ll)
   const badge=badgeAt(p,locs,locs.indexOf(ll),g.f)
   return z>.12?Math.min(Math.hypot(x-xx,y-yy),Math.hypot(x-badge.x,y-badge.y)):Infinity
  }
  const first=distance(pin),last=distance(secondPin)
  return Math.min(first,last)>gap?0:first<=last?1:2
 }
 function nearest(p,x,y){
  const ll=p.inverse(x,y)
  if(!ll||g.fineRelief?.land(...ll))return null
  const m=sampleDay(texture.image.data,...ll,g.nearTemp)
  if(!m||g.fineRelief?.land(m.lo,m.la))return null
  return [m.lo,m.la]
 }
 function assignPin(index,point){
  const other=index===1?secondPin:pin
  if(!point||other&&point[0]===other[0]&&point[1]===other[1])return
  if(index===1)pin=point;else secondPin=point
 }
 function manual(){
  pointerStamp=performance.now()
  cursor=null
  const o=a()
  if(o.site!=null){
   const [lon,lat,z]=sites[o.site]
   if(degrees(state,{lon,lat})>Math.max(8,91/z)||state.zoom<z*.32){
    o.site=null;o.extension=false;update(g);g.dirty=true
   }
  }
  const p=project()
  if(secondPin&&!onScreen(p,secondPin))secondPin=null
  if(pin&&!onScreen(p,pin)){pin=secondPin;secondPin=null}
 }
 function zoom(factor,x=g.w/2,y=g.h/2){
  stop()
  const p=project(),dest=bounded(p.zoom*factor)
  if(dest===p.zoom)return
  Object.assign(state,anchored(p,p.inverse(x,y),x,y,dest))
  manual();refresh()
 }
 function pan(dx,dy){
  stop()
  state.lon=wrap(state.lon+dx*9/state.zoom/Math.max(.25,Math.cos(D*state.lat)))
  state.lat=clamp(state.lat+dy*7/state.zoom,-89.9,89.9)
  manual();refresh()
 }
 function origin(skipTap=false){
  const [first,second]=touches.values()
  if(!first){gesture=null;return}
  const p=project(),x=second?(first.x+second.x)*.5:first.x,y=second?(first.y+second.y)*.5:first.y
  gesture={x,y,p,d:second?Math.max(3,Math.hypot(second.x-first.x,second.y-first.y)):0,
   moved:skipTap||!!second}
  anchor=p.inverse(x,y)
 }
 function down(e,x,y){
  if(touches.size>=2)return
  stop();cursor=null;touches.set(e.pointerId,{x,y});origin()
  if(touches.size===1&&live())gesture.probe=hit(gesture.p,x,y,e.pointerType==='touch'?20:13)
  g.ui.ink.setPointerCapture(e.pointerId)
  g.ui.ink.style.cursor='grabbing'
 }
 function move(e,x,y){
  if(!touches.has(e.pointerId)){
   if(!touches.size&&live()&&!travel&&e.pointerType!=='touch'){
    g.ui.ink.style.cursor=hit(project(),x,y,14)?'move':'grab'
    if(pin||a().duo)return
    cursor=project().inverse(x,y)
    if(!g.play)paint()
   }
   return
  }
  touches.set(e.pointerId,{x,y})
  const [first,second]=touches.values(),{p,d}=gesture
  if(second){
   x=(first.x+second.x)*.5;y=(first.y+second.y)*.5
  }
  const dx=x-gesture.x,dy=y-gesture.y
  if(!gesture.moved&&Math.hypot(dx,dy)<4)return
  gesture.moved=true
  if(gesture.probe&&live()){
   assignPin(gesture.probe,nearest(p,x,y))
   if(!g.play)paint()
   return
  }
  const zoom=second?bounded(p.zoom*Math.max(3,Math.hypot(second.x-first.x,second.y-first.y))/d):p.zoom
  const radial=Math.hypot(x-p.cx,y-p.cy)/(p.r*zoom/p.zoom)
  if(anchor&&radial<.985&&Math.abs(anchor[1])<85){
   Object.assign(state,anchored(p,anchor,x,y,zoom))
  }else{
   state.zoom=zoom
   state.lon=wrap(p.lon-dx/p.r/D/Math.max(.3,Math.cos(p.lat*D)))
   state.lat=clamp(p.lat+dy/p.r/D,-89.9,89.9)
  }
  manual()
  if(!g.play)paint()
 }
 function up(e,x,y,cancel=false){
  if(!touches.delete(e.pointerId))return
  if(touches.size){origin(true);return}
  const click=!cancel&&!gesture.moved&&Math.hypot(x-gesture.x,y-gesture.y)<6
  resetHands()
  if(click&&live()){
   const p=project(),which=hit(p,x,y,12),pt=nearest(p,x,y)
   if(!a().duo)pin=which?null:pt
   else if(which===2)secondPin=null
   else if(which===1){pin=secondPin;secondPin=null}
   else if(pt){
    if(!pin||secondPin){pin=pt;secondPin=null}
    else assignPin(2,pt)
   }
  }
  refresh()
 }
 function blur(){
  if(touches.size||!cursor)return
  cursor=null
  if(!g.play)paint()
 }
 return {planDetail,moving:()=>!!travel,pose:()=>({...state}),enter,leave,reset,stop,globe,extension,render,sectionTarget,holdSection,compare,clear,pan,zoom,down,move,up,blur}
}
