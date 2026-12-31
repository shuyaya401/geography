import {decodeBinary} from './binary.js'
import './style.css'
import './lens.css'
import './navigation.css'
import './monsoon.css'
import './pair.css'
import {inPair,paired,groups,fromX,percent,station,comparisonTarget} from './observations.js'
import {paintPair,movePair,grabOffset} from './pair.js'
import {months,cellAt} from './monsoon.js'
import {navigation,dragSheet} from './map-nav.js'
import {createLens,inLens} from './lens.js'
import {regions,topics,equatorSite} from './regions.js'
import {stations,seasonID,oceanSeason,eastward,winter,summer} from './tropics.js'
import './tropics.css'
import * as THREE from 'three'
import fallback from '../data/fallback.b64?raw'
import {seasonData,dataset,clamp,band,mod,level20,smooth,mix,years} from './data.js'
import {startUI,update,tools,showInfo,atlasLabel,$} from './ui.js'
import {projection,surface} from './atlas.js'
import {paintGlobe,setupGlobe,pickGlobe,globeHit} from './globe.js'
import {paintIndian,setupIndian,pickIndian,targetIndian,positionCurtain} from './indian.js'
import {renderVolume,setupVolume} from './volume.js'
import {paintSection} from './section.js'
import {tooltip} from './draw.js'
import {accessiblePatch,animateCut,startCut} from './cut.js'
import {warmClouds} from './sky.js'
function initial(){return {
 scene:'ocean',date:'201512',anom:false,
 ocean:{season:'201301',frameLink:null,traceLine:true,detail:false,thermal:false,duo:false,site:null,extension:false,graticule:false,bearings:false,bright:false,lon:207.5,lat:6,zoom:1,mapScale:1,fx:.5,fy:.5,flat:false,wind:false,paths:true,streams:true,names:false,heat:false,focus:null,gyre:false,rate:1},
 pacific:{pair:false,pairIndex:0,sampleX:210,warm:true,sheet:false,yaw:15,pitch:19,wind:true,rain:true,vertical:true,values:true,compare:true,pin:null},
 indian:{month:'201307',pin:null,seasons:false,split:.5,box:true,salt:false,arrows:true,streams:true}
}}
const prefers=matchMedia('(prefers-reduced-motion: reduce)')
const g={s:initial(),d:null,ui:{ink:$('#ink'),tip:$('#tooltip')},play:!prefers.matches,t:0,frame:0,dirty:true,transition:null,drag:null,probe:null,hover:null}
g.c=g.ui.ink.getContext('2d')
const lens=createLens(g,{paint,update,reduced:prefers})
const nav=navigation(g,{paint,update,schedule,clearTip,reduced:prefers})
function resize(){
 if(g.transition?.type==='cut'&&!g.transition.manual)endMotion()
 const rect=$('#stage').getBoundingClientRect()
 g.w=Math.round(rect.width);g.h=Math.round(rect.height)
 if(!g.w||!g.h||!g.renderer)return
 g.scale=Math.min(devicePixelRatio||1,2)
 g.f=clamp(Math.min(g.w/81,g.h/34.5),g.w<610?11.3:12.5,25)
 g.short=g.h<380&&g.w>=476
 if(g.short)g.f=10.8
 const ink=g.ui.ink
 ink.width=Math.round(g.w*g.scale);ink.height=Math.round(g.h*g.scale)
 g.c.setTransform(g.scale,0,0,g.scale,0,0)
 g.c.lineCap=g.c.lineJoin='round'
 g.renderer.setPixelRatio(g.scale)
 g.renderer.setSize(g.w,g.h,false)
 g.dirty=true
 update(g)
 if(!rebuildHold())paint()
}
function paint(){
 if(!g.ready||!g.w||!g.h)return
 if(g.dirty)nav.sync()
 if(inLens(g)){lens.render();return}
 const c=g.c
 c.clearRect(0,0,g.w,g.h)
 if(inPair(g)){paintPair(g);g.dirty=false;return}
 if(g.transition?.type==='cut'){animateCut(g,g.transition);return}
 if(g.dirty){
   if(g.s.scene==='pacific')setupVolume(g)
   else{
     g.p=projection(g)
     if(g.s.scene==='indian'){surface(g,g.p);setupIndian(g,g.p)}
     else {
       if(setupGlobe(g,g.p))update(g)
       surface(g,g.p);atlasLabel(g.s.ocean);lens.planDetail()
     }
   }
   g.dirty=false
 }
 if(g.s.scene==='ocean')paintGlobe(g)
 else if(g.s.scene==='indian')paintIndian(g)
 else {renderVolume(g);paintSection(g)}
}
function invalidate(){g.dirty=true;paint()}
function motion(){
 if(g.transition?.type==='cut'){
  const tr=g.transition
  if(!tr.manual){holdCut(false);paint();return}
  tr.manual=false;tr.last=performance.now();g.play=true
  hidePull();tools(g);schedule();return
 }
 g.play=!g.play
 if(!g.play){endMotion();invalidate()}
 else last=performance.now()
 tools(g);schedule()
}
function schedule(){if(!g.frame&&(g.play||nav.active()||lens.moving()||(g.transition&&!g.transition.manual)))g.frame=requestAnimationFrame(loop)}
let last=0
function loop(now){
 g.frame=0
 if(g.transition?.manual)return
 const dt=now-last
 // Keep each refresh at 60/75 Hz, and every other refresh at 120/144/165 Hz.
 // A little headroom keeps fractional display intervals above the time gate.
 const fpsLimit=g.transition?66:g.s.scene==='ocean'?86:48
 if(dt>=1000/fpsLimit){
   if(g.play)g.t+=Math.min(.07,dt/1000)*(g.s.scene==='ocean'?g.s.ocean.rate:1)
   last=now
   if(nav.active())nav.step(now)
   const tr=g.transition
   if(tr?.type==='cut'){
     // Long first uploads should not skip the entire lift or descent.
     tr.elapsed+=clamp(now-tr.last,0,86);tr.last=Math.max(now,tr.last)
     if(tr.elapsed>=tr.duration)endMotion()
   }
   if(tr?.type==='camera'){
     const a=g.s.pacific,m=clamp((now-tr.start)/440,0,1)
     a.yaw=mix(tr.from[0],tr.to[0],smooth(m));a.pitch=mix(tr.from[1],tr.to[1],smooth(m))
     if(m===1){g.transition=null;update(g)}
     g.dirty=true
   }
   paint()
 }
 schedule()
}
function clearTip(){
 g.hover=null;g.probe=null;tooltip(g,null)
 g.ui.ink.style.cursor=inPair(g)?'ew-resize':g.s.scene==='indian'?'crosshair':'grab'
}
function refresh(){
 endMotion();clearTip()
 update(g);invalidate()
}
function holdCut(resume){
 const tr=g.transition
 tr.manual=true;tr.restorePlay=resume
 g.play=false
 document.body.setAttribute('data-hold','')
 $('#pull').hidden=false
 g.ui.ink.style.cursor='ns-resize'
 tools(g)
}
function hidePull(){
 $('#pull').hidden=true
 document.body.removeAttribute('data-hold')
 g.ui.ink.style.cursor=''
}
function rebuildHold(){
 const held=g.transition
 if(!held?.manual)return false
 g.p=projection(g);setupGlobe(g,g.p);setupVolume(g)
 const tr=startCut(g,held.back)
 if(!tr){endMotion();return false}
 Object.assign(tr,{elapsed:held.elapsed,manual:true,restorePlay:held.restorePlay})
 g.transition=tr;g.dirty=false
 paint();return true
}
function seekCut(fraction){
 const tr=g.transition
 if(!tr?.manual)return
 const q=clamp(fraction,0,1)
 tr.elapsed=(tr.back?1-q:q)*tr.duration
 paint()
}
function finishCut(target){
 endMotion();g.s.scene=target;g.drag=null
 refresh();schedule()
}
$('#cutLevel').addEventListener('input',e=>seekCut(e.target.valueAsNumber/1000))
$('#pullClose').addEventListener('click',()=>finishCut('ocean'))
$('#pullOpen').addEventListener('click',()=>finishCut('pacific'))
function endMotion(){
 const cut=g.transition?.type==='cut'
 if(cut){
  document.body.style.removeProperty('--ocean-hud')
  document.body.removeAttribute('data-unfold')
  if(g.transition.manual){
   g.play=g.transition.restorePlay
   hidePull()
  }
  g.dirty=true
 }
 g.transition=null
 if(cut)tools(g)
 schedule()
}
function scene(s,manual=false,section=null){
 if(s===g.s.scene){if(g.transition?.type==='cut')finishCut(s);return}
 nav.cancel()
 const from=g.s.scene,back=s==='ocean',wasLens=inLens(g),wasPair=inPair(g)
 if(wasPair)g.s.pacific.pair=false
 // An explicit jump retains the camera, the daily point and the chosen layers.
 // Dates remain synchronized. The normal scene tabs keep their own behaviour.
 const linked=from==='pacific'&&g.s.ocean.detail
 if(section)lens.holdSection()
 else if(wasLens||(linked&&!back))lens.leave()
 places(false)
 const pair=(from==='ocean'&&s==='pacific')||(from==='pacific'&&back)
 const animate=!wasPair&&!wasLens&&!linked&&pair&&(manual||g.play&&!prefers.matches)&&!g.transition&&!g.s.pacific.sheet
 endMotion();panel(false);clearTip();g.drag=null;g.s.scene=s;g.s.pacific.pin=section?.u??null
 if(section)g.s.pacific.sheet=false
 update(g);g.dirty=true
 if(animate){
  if(back){
   g.p=projection(g);setupGlobe(g,g.p)
  }else setupVolume(g)
  const tr=startCut(g,back)
  if(tr){
   g.transition=tr;g.dirty=false
   document.body.setAttribute('data-unfold',back?'out':'in')
   if(manual)holdCut(g.play)
   else tools(g)
   paint()
   tr.last=performance.now();schedule();return
  }
 }
 paint()
}
function places(open,focus=false){
 const b=$('[data-a=places]')
 b?.setAttribute('aria-expanded',String(open))
 $('#places').hidden=!open
 if(focus)(open?$('#places button'):b)?.focus({preventScroll:true})
}
function locate(site,instant=false,here=false){
 endMotion();clearTip();panel(false);places(false)
 g.drag=null
 nav.stop();nav.resetTouches()
 if(!inLens(g)&&!instant)nav.snapshot()
 lens.enter(site,instant,here)
 update(g);invalidate();schedule()
 if(keyboardNav)g.ui.ink.focus({preventScroll:true})
}
function centerBasin(key){
 endMotion();panel(false);places(false);g.drag=null
 if(inLens(g)){
  nav.snapshot()
  const {lon,lat,zoom}=lens.pose()
  lens.leave()
  Object.assign(g.s.ocean,{lon:mod(lon,360),lat:clamp(lat,-77,77),zoom:Math.min(zoom,4.5),flat:false})
 }
  const region=[...regions,...topics].find(b=>b[0]===key)
  if(region[7]&&(!oceanSeason(g.s)||region[7]!==g.s.ocean.season))nav.snapshot()
  nav.basin(region)
 invalidate()
 if(keyboardNav)g.ui.ink.focus({preventScroll:true})
}
function panel(open){
 $('#layerBtn').setAttribute('aria-expanded',String(open))
 $('#layers').hidden=!open
}
function chooseCamera(){
 endMotion()
 const p=g.s.pacific,to=p.pitch<.8&&Math.abs(p.yaw)<.8?[15,19]:[0,0]
 if(prefers.matches||!g.play){p.yaw=to[0];p.pitch=to[1];refresh();return}
 g.transition={type:'camera',start:performance.now(),from:[p.yaw,p.pitch],to}
 schedule()
}
function sideView(which){
 const a=g.s.pacific
 if(!inPair(g))return
 if(which!=null)g.s.date=paired(g)[which]
 a.pin=percent(a.sampleX)
 a.pair=false;a.sheet=false;g.drag=null
 refresh()
}
function pairView(){
 const a=g.s.pacific
 if(inPair(g)){sideView();return}
 if(g.s.scene!=='pacific')return
 endMotion()
 if(a.pin!=null)a.sampleX=fromX(a.pin)
 if(!paired(g).includes(g.s.date))a.pairIndex=g.s.date==='202212'?1:0
 a.pair=true;g.drag=null
 refresh()
 if(keyboardNav)g.ui.ink.focus({preventScroll:true})
}
function action(k){
 const {s}=g,a=band(g)
 switch(k){
 case 'play':motion();return
 case 'reset':{
   nav.cancel()
   if(inLens(g)){lens.reset();g.t=0;panel(false);break}
   let fresh=initial();s[s.scene]=fresh[s.scene]
   if(s.scene!=='indian'){s.date=fresh.date;s.anom=false}
   if(s.scene==='pacific')s.ocean.heat=false
   g.t=0;panel(false);break
 }
 case 'clear':{
   document.body.classList.toggle('focus')
   $('#return').hidden=!document.body.classList.contains('focus')
   panel(false);clearTip();resize();return
 }
 case 'full':{
   const change=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()
   change?.catch(()=>{action('clear')});return
 }
 case 'layers':panel($('#layers').hidden);return
 case 'info':showInfo(g);return
 case 'close':$('#details').close();return
 case 'angle':chooseCamera();return
 case 'monthly':{
   const point=lens.sectionTarget()
   if(point){
    scene('pacific',false,point)
    if(keyboardNav)g.ui.ink.focus({preventScroll:true})
   }
   return
 }
 case 'origin':if(a.frameLink)action(a.frameLink);return
 case 'round':case 'flat':{
   nav.stop();nav.resetTouches()
   if(inLens(g)||a.flat!==(k==='flat'))nav.snapshot()
   lens.leave();a.flat=k==='flat'
   break
 }
 case 'mapPlus':case 'mapMinus':nav.zoom(k==='mapPlus'?1.45:1/1.45);return
 case 'mapFit':nav.fit();return
 case 'places':places($('#places').hidden,keyboardNav);return
 case 'nearRoute':if(!inLens(g))locate(a.focus);return
 case 'lens':
   if(!inLens(g)){
     const pinned=!a.gyre&&a.focus!=null&&(a.flat?a.mapScale:a.zoom)<=1.12
     if(pinned)locate(a.focus)
     else locate(null,false,true)
   }
   return
 case 'kuroshio':locate(1);return
 case 'extension':lens.extension();schedule();break
 case 'global':case 'home':lens.globe();schedule();break
 case 'in':case 'out':lens.zoom(k==='in'?1.45:1/1.45);return
 case 'duo':lens.compare();break
 case 'flowTone':case 'heatTone':a.thermal=k==='heatTone';break
 case 'graticule':case 'bearings':a[k]=!a[k];break
 case '201301':case '201307':
   if(!oceanSeason(s)||a.season===k)return
   nav.snapshot();a.season=k;break
 case 'seasonMap':{
   if(s.scene!=='indian')return
   const linked=seasonID(s.ocean.focus)
   const month=['201301','201307'].includes(a.month)?a.month:linked?s.ocean.season:'201301'
   if(linked)s.ocean.season=month
   scene('ocean')
   if(!linked)centerBasin(month==='201307'?'summer':'winter')
   if(keyboardNav)g.ui.ink.focus({preventScroll:true})
   return
 }
 case 'stationPair':{
   if(!oceanSeason(s))return
   const [x,y]=stations[a.focus],pin=cellAt(g.d.indian[a.season],x,y)
   Object.assign(s.indian,{month:a.season,pin,seasons:true,split:.5,box:false})
   scene('indian')
   if(keyboardNav)g.ui.ink.focus({preventScroll:true})
   return
 }
 case 'unpinSeason':
   if(!oceanSeason(s))return
   nav.stop();nav.snapshot();a.focus=null;a.gyre=false
   if(keyboardNav)g.ui.ink.focus({preventScroll:true})
   break
 case 'gyre':if(a.focus!=null&&g.routes[a.focus].group!=='other')a.gyre=!a.gyre;break
 case 'slow':case 'normal':case 'fast':
   a.rate={slow:.5,normal:1,fast:1.5}[k]
   for(const button of document.querySelectorAll('.flowRate [data-a]'))
    button.setAttribute('aria-pressed',String(button.dataset.a===k))
   return
 case 'paired':pairView();return
 case 'upperMonth':case 'lowerMonth':sideView(k==='upperMonth'?0:1);return
 case 'sheet':case 'volume':
   if(a.pair){a.pair=false;a.pin=percent(a.sampleX);g.drag=null}
   a.sheet=k==='sheet';if(a.sheet&&a.pitch<12){a.pitch=24;a.yaw=9}break
 case 'somali':{
   if(a.pin==null){a.pin=cellAt(g.d.indian[a.month],49,4);a.box=false}
   else {a.pin=null;a.box=true}
   break
 }
 case 'box':a.box=a.pin!=null||!a.box;a.pin=null;break
 case 'seasons':a.seasons=!a.seasons;if(a.pin==null)a.box=true;break
 case 'compare':case 'names':case 'streams':a[k]=!a[k];if(k==='names'&&a[k])a.paths=true;break
 case 'plain':s.ocean.heat=false;s.anom=false;break
 case 'absolute':case 'anomaly':s.anom=k==='anomaly';s.ocean.heat=true;break
 case 'velocity':case 'salt':a.salt=k==='salt';break
 default:return
 }
 if(g.transition?.manual&&['absolute','anomaly','plain','compare','names','streams'].includes(k)){
  update(g);if(rebuildHold())return
 }
 refresh()
}
let keyboardNav=false
document.addEventListener('pointerdown',()=>{keyboardNav=false},true)
document.addEventListener('keydown',()=>{keyboardNav=true},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('button'),inside=e.target.closest('#layers')
 if(!e.target.closest('[data-a=places]'))places(false)
 if(!inside&&!e.target.closest('#layerBtn'))panel(false)
 if(e.target===$('#details'))$('#details').close()
 if(!b||b.disabled||!g.ready)return
 const d=b.dataset
 if(d.a){action(d.a);return}
 if(d.site!=null){locate(Number(d.site));return}
 if(d.basin){centerBasin(d.basin);return}
 if(d.scene){
   const {indian,ocean}=g.s
   if(d.scene==='indian'&&oceanSeason(g.s)){
     if(indian.month!==ocean.season||indian.seasons)Object.assign(indian,{month:ocean.season,seasons:false})
   }
   if(d.scene==='ocean'&&g.s.scene==='indian'&&seasonID(ocean.focus)&&['201301','201307'].includes(indian.month))ocean.season=indian.month
   scene(d.scene);return
 }
 if(d.layer){
   const a=band(g);a[d.layer]=!a[d.layer]
   if(d.layer==='box'&&a.box)a.pin=null
   if(d.layer==='names'&&a.names)a.paths=true
   if(d.layer==='paths'&&!a.paths){nav.stop();a.names=false;a.focus=null;a.gyre=false}
 }else if(d.date){
  g.s.date=d.date
  if(g.s.scene==='ocean'&&!inLens(g)&&!g.s.ocean.heat&&!g.s.ocean.streams){g.s.ocean.heat=true;g.s.anom=true}
 }
 else if(d.climates!=null&&inPair(g)){
   const index=Number(d.climates)
   if(groups[index]){
    g.s.pacific.pairIndex=index
    if(!paired(g).includes(g.s.date))g.s.date=paired(g)[1]
   }
 }else if(d.month||d.annual){chooseMonth(d.month||d.annual);return}
 else return
 if(g.transition?.manual){update(g);if(rebuildHold())return}
 refresh()
})
document.addEventListener('fullscreenchange',()=>{tools(g);resize()})
function xy(e){
 const r=g.ui.ink.getBoundingClientRect()
 return [e.clientX-r.left,e.clientY-r.top]
}
function hover(x,y){
 if(g.transition?.type==='cut')return
 const s=g.s.scene
 if(s==='ocean'){
   pickGlobe(g,x,y)
   if(g.hover?.cut&&accessiblePatch(g)){
    tooltip(g,'点击打开　·　向下拖动，松手停住',x,y)
    g.ui.ink.style.cursor='ns-resize'
   }
 }
 else if(s==='indian')pickIndian(g,x,y)
 else{
   if(g.s.pacific.pin!=null)return
   g.probe=g.vol.pick(x,y)
   if(g.probe==null)tooltip(g,null)
   g.ui.ink.style.cursor=g.probe==null?'grab':'crosshair'
 }
 if(!g.play)paint()
}
function chooseMonth(key){
 if(g.s.scene!=='indian'||!months.includes(key))return
 const a=g.s.indian
 if(!a.seasons&&a.month===key)return
 a.month=key;a.seasons=false
 refresh()
}
function pointSample(x,y,feedback=false){
 const v=targetIndian(g,x,y)
 clearTip()
 if(!v){
  if(feedback&&g.p.inv(x,y))tooltip(g,'这里没有有效流速，请点选附近海面',x,y)
  return
 }
 const a=g.s.indian
 if(a.pin===v.index)return
 a.pin=v.index;a.box=false
 update(g);paint()
}
// Capture on the stationary outer containers. Their children can be replaced
// when a graph or active month changes during a scrub.
for(const container of [$('#dates'),$('#monsoonGraph')]){
 let drag=null
 function scrub(x){
   const all=[...container.querySelectorAll('[data-month],[data-annual]')]
   if(all.length!==12)return
   const centers=all.map(b=>{const r=b.getBoundingClientRect();return r.x+r.width/2})
   const i=clamp(Math.round((x-centers[0])*11/(centers[11]-centers[0])),0,11)
   if(Number.isFinite(i))chooseMonth(months[i])
 }
 container.addEventListener('pointerdown',e=>{
   if(g.s.scene!=='indian'||e.button!==0||!e.target.closest('[data-month],[data-annual]'))return
   drag=e.pointerId;container.setPointerCapture(drag);panel(false)
   scrub(e.clientX)
 })
 container.addEventListener('pointermove',e=>{if(e.pointerId===drag)scrub(e.clientX)})
 container.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag)drag=null})
}
const grip=$('#seasonGrip')
function curtain(value){
 const a=g.s.indian
 if(g.s.scene!=='indian'||!a.seasons)return
 a.split=clamp(value,.02,.98)
 positionCurtain(g)
 if(a.salt)surface(g,g.p)
 paint()
}
let swiping=null
grip.addEventListener('pointerdown',e=>{
 if(e.button!==0||g.drag)return
 e.preventDefault();panel(false);clearTip()
 swiping={id:e.pointerId,x:e.clientX,from:g.s.indian.split}
 grip.setPointerCapture(e.pointerId)
})
grip.addEventListener('pointermove',e=>{
 if(swiping?.id===e.pointerId)curtain(swiping.from+(e.clientX-swiping.x)/g.p.rect.w)
})
grip.addEventListener('lostpointercapture',()=>{swiping=null})
grip.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),v=g.s.indian.split
 const target={arrowleft:v-.04,arrowright:v+.04,home:.02,end:.98}[k]
 if(target!=null){e.preventDefault();e.stopPropagation();curtain(target)}
})
const ink=g.ui.ink
ink.addEventListener('pointerdown',e=>{
 if(!g.ready||e.button===2)return
 if(g.drag&&!(g.s.scene==='ocean'&&!inLens(g)&&e.pointerType==='touch'&&!g.drag.pull))return
 if(!$('#places').hidden){places(false);return}
 if(!$('#layers').hidden){panel(false);return}
 const [x,y]=xy(e),a=band(g)
 if(inPair(g)){
  if(!e.isPrimary||e.button!==0)return
  ink.setPointerCapture(e.pointerId);ink.focus({preventScroll:true})
  g.drag={id:e.pointerId,meridian:true,offset:grabOffset(g,x,y)}
  movePair(g,x-g.drag.offset);paint();return
 }
 if(g.s.scene==='indian')clearTip()
 if(g.s.scene==='ocean'){nav.stop();nav.removeCover()}
 if(inLens(g)){lens.down(e,x,y);return}
 if(g.s.scene==='ocean'&&e.pointerType==='touch'&&g.transition?.type!=='cut'&&nav.startTouch(e.pointerId,x,y)){
  ink.setPointerCapture(e.pointerId)
  g.drag=null
  return
 }
 if(g.transition?.type==='cut'){
  const tr=g.transition
  if(!tr.manual)holdCut(false)
  const q=tr.elapsed/tr.duration
  g.drag={id:e.pointerId,x,y,pull:true,at:tr.back?1-q:q,moved:false}
  ink.setPointerCapture(e.pointerId);paint();return
 }
 if(g.transition){endMotion();paint()}
 const mayPull=g.s.scene==='ocean'&&globeHit(g,x,y).cut&&accessiblePatch(g)
 g.drag={id:e.pointerId,x,y,start:{...a},moved:false,mayPull}
 ink.setPointerCapture(e.pointerId)
})
ink.addEventListener('pointermove',e=>{
 if(!g.ready)return
 const [x,y]=xy(e),a=band(g),p=g.drag
 if(inPair(g)){
  if(p?.meridian&&e.pointerId===p.id){movePair(g,x-p.offset);paint()}
  return
 }
 if(inLens(g)){lens.move(e,x,y);return}
 if(g.s.scene==='ocean'&&e.pointerType==='touch'&&nav.movingTouch(e.pointerId,x,y))return
 if(!p){hover(x,y);return}
 if(e.pointerId!==p.id)return
 const dx=x-p.x,dy=y-p.y
 if(Math.hypot(dx,dy)<4&&!p.moved)return
 if(!p.moved&&p.mayPull&&dy>0&&dy>Math.abs(dx)*.85){
  g.s.pacific.sheet=false
  nav.resetTouches();scene('pacific',true)
  p.pull=true;p.at=0;g.drag=p
 }
 p.moved=true
 if(p.pull){
   const distance=Math.max(78,Math.min(g.h*.45,g.h-p.y-14))
   seekCut(p.at+dy/distance);return
 }
 if(g.s.scene==='ocean'&&!a.flat){
  clearTip()
  ink.classList.add('drag')
  a.lon=mod(p.start.lon-dx*56/g.p.r,360);a.lat=clamp(p.start.lat+dy*56/g.p.r,-77,77)
  invalidate()
 }else if(g.s.scene==='ocean'&&a.flat){
  clearTip();ink.classList.add('drag')
  Object.assign(a,dragSheet(g.p,p.start,dx,dy))
  invalidate()
 }else if(g.s.scene==='pacific'&&!e.shiftKey){
  clearTip();ink.classList.add('drag')
  // Rotate the near face with the pointer. Both angles belong to the camera.
  a.yaw=clamp(p.start.yaw-dx*124/g.w,-38,38)
  a.pitch=clamp(p.start.pitch+dy*92/g.h,0,48)
  invalidate()
 }else if(g.s.scene==='indian')pointSample(x,y)
 else hover(x,y)
})
function release(e){
 if(inLens(g)){if(e)lens.up(e,0,0,true);return}
 if(e&&nav.endTouch(e.pointerId))return
 if(e&&g.drag&&g.drag.id!==e.pointerId)return
 if(g.drag?.moved&&!g.drag.pull&&g.s.scene==='pacific')update(g)
 g.drag=null;ink.classList.remove('drag')
}
ink.addEventListener('pointercancel',release)
ink.addEventListener('lostpointercapture',release)
ink.addEventListener('pointerup',e=>{
 if(inLens(g)){lens.up(e,...xy(e));return}
 if(nav.endTouch(e.pointerId))return
 const p=g.drag
 if(!p||p.id!==e.pointerId)return
 const [x,y]=xy(e),s=g.s.scene
 release()
 if(p.meridian||p.moved||p.pull)return
 if(s==='ocean'){
   const q=globeHit(g,x,y)
   if(q.cut){g.s.pacific.sheet=false;scene('pacific');return}
   if(q.station){action('stationPair');return}
   const a=g.s.ocean,next=q.r&&q.r.id!==a.focus?q.r.id:null
   if(seasonID(next)!==seasonID(a.focus)){
     nav.snapshot();g.dirty=true
     if(seasonID(next))a.season='201301'
   }else if(seasonID(next))g.dirty=true
   a.focus=next;a.gyre=false
   clearTip();update(g);paint()
   if(e.pointerType==='touch'&&!q.r)hover(x,y)
 }else if(s==='pacific'){
   const v=g.s.pacific,u=g.vol.pick(x,y)
   const hit=u==null?null:level20(g,u)
   v.pin=hit&&!(v.pin!=null&&level20(g,v.pin).x===hit.x)?hit.u:null
   clearTip();paint()
 }else if(s==='indian')pointSample(x,y,true)
})
ink.addEventListener('pointerleave',()=>{if(inLens(g)){lens.blur();return}if(!g.drag){clearTip();paint()}})
ink.addEventListener('wheel',e=>{
 if(inLens(g)){
  e.preventDefault()
  const px=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?g.h:1)
  lens.zoom(Math.exp(-clamp(px*(e.ctrlKey?.009:.0019),-.56,.56)),...xy(e))
  return
 }
 if(!g.ready||g.s.scene!=='ocean'||g.transition?.type==='cut')return
 e.preventDefault()
 const px=(e.deltaY||e.deltaX)*(e.deltaMode===1?16:e.deltaMode===2?g.h:1)
 nav.zoom(Math.exp(-clamp(px*(e.ctrlKey?.009:.0018),-.57,.57)),...xy(e),true)
},{passive:false})
window.addEventListener('keydown',e=>{
 if(!g.ready||e.ctrlKey||e.metaKey||e.altKey||$('#details').open)return
 const k=e.key.toLowerCase()
 if(inPair(g)){
   if(k==='escape'&&$('#layers').hidden&&!document.body.classList.contains('focus')){e.preventDefault();sideView();return}
   if(e.target===ink){
     const a=g.s.pacific,n=e.shiftKey?10:2
     const x={arrowleft:a.sampleX-n,arrowright:a.sampleX+n,home:142,end:274}[k]
     if(x!=null){e.preventDefault();a.sampleX=station(x);paint();return}
     if(k.startsWith('arrow')){e.preventDefault();return}
   }
 }
 if(oceanSeason(g.s)&&e.target?.closest?.('#dates')&&['arrowleft','arrowright','home','end'].includes(k)){
   const key=k==='home'||k==='arrowleft'?'201301':'201307'
   e.preventDefault();action(key);$('[data-a="'+key+'"]')?.focus({preventScroll:true})
   return
 }
 if(g.s.scene==='indian'&&e.target?.dataset?.month&&['arrowleft','arrowright','home','end'].includes(k)){
  const i=months.indexOf(e.target.dataset.month)
  const key=months[k==='home'?0:k==='end'?11:mod(i+(k==='arrowright'?1:-1),12)]
  e.preventDefault();chooseMonth(key);$('[data-month="'+key+'"]')?.focus({preventScroll:true})
  return
 }
 if(!$('#places').hidden){
  const list=[...document.querySelectorAll('#places button')],i=list.indexOf(document.activeElement)
  if(k==='escape'){places(false,true);e.preventDefault();return}
  if(k==='tab'&&(e.shiftKey?i===0:i===list.length-1)){places(false,true);e.preventDefault();return}
  if(k.startsWith('arrow')){
   // Vertical travel follows visible columns. The final two rows are
   // compact horizontal pairs shared by the two columns.
   const col=[0,1,2,3,4,5,12,14,6,7,8,9,10,11,13,15]
   const at=col.indexOf(i)
   const next=col[mod(at+({arrowup:-1,arrowdown:1,arrowleft:-8,arrowright:8})[k],list.length)]
   list[next]?.focus({preventScroll:true})
   list[next]?.scrollIntoView({block:'nearest'})
   e.preventDefault();return
  }
 }
 if(k==='escape'&&g.transition?.type==='cut'){finishCut('ocean');return}
 if(g.transition?.manual&&e.target===ink&&k.startsWith('arrow')){
  e.preventDefault()
  seekCut($('#cutLevel').valueAsNumber/1000+(['arrowup','arrowleft'].includes(k)?-.025:.025));return
 }
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();action('play');return}
 if(k==='escape'){
   if(!$('#layers').hidden)panel(false)
   else if(document.body.classList.contains('focus'))action('clear')
   else if(g.s.scene==='indian'){
      const a=g.s.indian
      if(a.pin!=null){a.pin=null;a.box=true}else a.seasons=false
      refresh()
   }
   else if(inLens(g)){if(!lens.clear())action(g.s.ocean.flat?'flat':'round')}
   else {nav.cancel();g.s.pacific.pin=null;g.s.ocean.focus=null;g.s.ocean.gyre=false;refresh()}
 }
 if(['f','h','r'].includes(k))action(({f:'full',h:'clear',r:'reset'})[k])
 if(inLens(g)&&['=','+','-','_'].includes(k)){
  e.preventDefault();lens.zoom(k==='='||k==='+'?1.45:1/1.45);return
 }
 if(g.s.scene==='ocean'&&!inLens(g)&&['=','+','-','_','0'].includes(k)){
  e.preventDefault()
  if(k==='0')nav.fit()
  else nav.zoom(k==='='||k==='+'?1.45:1/1.45)
  return
 }
 if(!k.startsWith('arrow')||e.target!==ink)return
 e.preventDefault()
 const dx=k==='arrowleft'?-1:k==='arrowright'?1:0,dy=k==='arrowup'?1:k==='arrowdown'?-1:0
 if(inLens(g)){lens.pan(dx,dy);return}
 const v=band(g)
 if(g.s.scene==='ocean'){
  nav.stop()
  if(v.flat)Object.assign(v,dragSheet(g.p,v,-dx*60,dy*60))
  else {v.lon=mod(v.lon+dx*7,360);v.lat=clamp(v.lat+dy*5,-77,77)}
 }else if(g.s.scene==='pacific'){
  if(dx)v.pin=clamp((level20(g,v.pin??.5).x+dx*2-140.5)/134,0,1)
  if(dy)v.pitch=clamp(v.pitch+dy*4,0,48)
 }else {chooseMonth(months[mod(months.indexOf(v.month)+(dx||dy),12)]);return}
 refresh()
})
async function basic(){
 const bytes=decodeBinary(fallback)
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 const both=await seasonData()
 const months=Object.fromEntries(Object.entries(both).map(([key,{nino,world}])=>[key,{nino,world}]))
 const shared=JSON.stringify({months,added:[...eastward,...winter],summer}).replaceAll('<','\\u003c')
 const html=raw.replace('/* atlas-season-data */null',()=>shared)
 document.open();document.write(html);document.close()
}
// Warm up the view while the globe is idle. All work remains available
// on demand for immediate entry, reduced-motion and file:// launches.
function preparePacific(){
 const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:640}):setTimeout(fn,65)
 const clouds=()=>{
  if(!g.ready||g.s.scene==='pacific')return
  if(!warmClouds())idle(clouds)
 }
 idle(()=>{
  if(!g.ready||g.s.scene==='pacific'||g.transition||g.renderer.getContext().isContextLost())return
  if(!g.vol){
   setupVolume(g)
   if(g.renderer.compileAsync)g.renderer.compileAsync(g.vol.scene,g.vol.cam).catch(()=>{})
  }
  idle(clouds)
 })
}
async function init(){
 const canvas=$('#base')
 const context=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'})
 if(!context)return basic()
 g.renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true})
 g.renderer.setClearColor(0x061420,0)
 g.d=await dataset();startUI()
 if(['#pacific','#indian','#ocean'].includes(location.hash))g.s.scene=location.hash.slice(1)
 if(location.hash==='#flat')g.s.ocean.flat=true
 const target=comparisonTarget(location.hash)
 if(target){
  g.s.scene='pacific';Object.assign(g.s.pacific,target)
  g.s.date=paired(g)[1]
 }
 g.ready=true
 g.w=$('#stage').clientWidth;g.h=$('#stage').clientHeight
 if(['#detail','#kuroshio','#gulf','#equator'].includes(location.hash))lens.enter(({'#kuroshio':1,'#gulf':9,'#equator':equatorSite})[location.hash]??null,true)
 resize();$('#loading').hidden=true
 clearTip()
 new ResizeObserver(resize).observe($('#stage'))
 preparePacific()
 canvas.addEventListener('webglcontextrestored',()=>queueMicrotask(()=>{invalidate();schedule()}))
 prefers.addEventListener('change',e=>{if(e.matches){endMotion();if(g.play)motion()}})
 schedule()
}
init().catch(e=>{console.error(e);$('#loading').innerHTML='<span>立体视图暂不可用</span><button id="basic" class="tool">打开平面版</button>';$('#basic').onclick=basic})
