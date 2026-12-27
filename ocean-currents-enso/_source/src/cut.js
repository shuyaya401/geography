import {D,clamp,mix,smooth} from './data.js'
import {paintGlobe} from './globe.js'
import {surface} from './atlas.js'
import {renderVolume} from './volume.js'
import {axes,stations,thermocline,paintSection} from './section.js'
import {path} from './draw.js'

const ramp=(t,a,b)=>smooth(clamp((t-a)/(b-a),0,1))

// This rectangle is defined in lon/lat on the actual map. Project the same
// 140.5°E–85.5°W, 0–20°N patch in the water vertex shader and on the rulers.
export function sourceTransform(p,w,h){
 if(p.globe)return {
  rect:[2*p.cx/w-1,1-2*p.cy/h,2*p.r/w,2*p.r/h],
  view:[p.lo*D,p.la*D,1]
 }
 const a=p.pt(140.5,0),b=p.pt(274.5,20)
 return {rect:[2*a[0]/w-1,1-2*a[1]/h,2*(b[0]-a[0])/w,2*(a[1]-b[1])/h],view:[0,0,-1]}
}
export function accessiblePatch(g){
 const {w,h,p}=g
 if(!p||p.regional)return false
 for(let lon=140.5;lon<=274.5;lon+=1)for(const lat of [0,10,20]){
   const [x,y,z]=p.pt(lon,lat)
   if(z<.035||x<0||x>w||y<0||y>h)return false
 }
 return true
}
export function startCut(g,back){
 if(!accessiblePatch(g))return null
 // Cache only the static pencil marks behind the lifting mesh. No screenshot
 // of the Earth, sea, entry button, old text or A/B is used for this motion.
 const lines=document.createElement('canvas')
 lines.width=g.ui.ink.width;lines.height=g.ui.ink.height
 const c=lines.getContext('2d')
 c.setTransform(g.scale,0,0,g.scale,0,0)
 c.lineCap=c.lineJoin='round'
 paintGlobe({...g,c,hover:null},true)
 return {type:'cut',duration:back?1070:1550,elapsed:0,back,lines,...sourceTransform(g.p,g.w,g.h)}
}
export function cutState(g,tr,t){
 const open=ramp(t,.065,.555)
 const depth=ramp(t,.555,.852)
 const lift=.065*g.h*Math.sin(Math.PI*open)
 const add=Math.max(0,g.h*.104-(g.vol.project(0,0,0)[1]-g.vol.bounds.upper))
 const spread=add*open*(1-ramp(t,.56,.835))
 return {rect:tr.rect,view:tr.view,open,depth,lift,spread,seaAlpha:.15+.85*ramp(t,0,.16),world:1-ramp(t,.09,.51),detail:ramp(t,.845,.995),t}
}
export function patchPoint(g,fx,u,v){
 const src=g.p.pt(140.5+134*u,20*v),dst=g.vol.project(u,v,0)
 return [mix(src[0],dst[0],fx.open),mix(src[1],dst[1],fx.open)-fx.lift-v*fx.spread]
}
function rim(g,fx){
 const at=(u,v)=>patchPoint(g,fx,u,v)
 const front=[],back=[],left=[],right=[]
 for(let i=0;i<=134;i++){front.push(at(i/134,0));back.push(at(i/134,1))}
 for(let i=0;i<=20;i++){left.push(at(0,i/20));right.push(at(1,i/20))}
 return {front,back,left,right}
}
function drawContext(g,tr,fx,border){
 const {c,w,h}=g
 const {front,back,left,right}=border
 c.save()
 c.beginPath();c.rect(0,0,w,h)
 c.moveTo(...front[0])
 for(const q of [...front,...right,...back.slice().reverse(),...left.slice().reverse()])c.lineTo(...q)
 c.closePath()
 c.clip('evenodd')
 c.globalAlpha=fx.world*(1-ramp(fx.t,.02,.31)*.86)
 c.drawImage(tr.lines,0,0,w,h)
 c.restore()
 if(fx.t<.10){
  c.save()
  c.beginPath();c.moveTo(...front[0])
  for(const q of [...front,...right,...back.slice().reverse(),...left.slice().reverse()])c.lineTo(...q)
  c.closePath();c.clip()
  c.globalAlpha=.72*(1-ramp(fx.t,0,.10))
  c.drawImage(tr.lines,0,0,w,h)
  c.restore()
 }
}
function drawCut(g,fx,border){
 const {c,vol,f}=g,{project:P}=vol
 const {front,back,left,right}=border
 const end=fx.depth*260
 if(end>0){
   const box=[P(0,0,0),P(0,0,end),P(1,0,end),P(1,0,0)]
   const side=g.s.pacific.yaw>0?1:0
   if(Math.abs(g.s.pacific.yaw)>1){
    path(c,[P(side,0,end),P(side,1,end),patchPoint(g,fx,side,1)],'#a4eaff90',1.1)
   }
   path(c,box,'#a4eaff90',1.1)
   path(c,[box[1],box[2]],'#dfffffee',1.4)
   axes(g,fx.depth)
   c.save();c.beginPath();c.moveTo(...box[0])
   for(let i=1;i<4;i++)c.lineTo(...box[i])
   c.closePath();c.clip();thermocline(g,false);c.restore()
 }
 // The far edge travels with the same longitudes. It is never the A—B line.
 const a=1-ramp(fx.t,.43,.76)
 for(const edge of [left,back,right])path(c,edge,'#adedffb8',1.2)
 if(a>0){
   c.save();c.globalAlpha*=a*.55
   for(const x of [150,180,210,240,270]){
    const u=(x-140.5)/134
    path(c,Array.from({length:11},(_,j)=>patchPoint(g,fx,u,j/10)),'#c7fbff',1,[3,4])
   }
   c.restore()
 }
 path(c,front,'#0b283f88',3.4)
 path(c,front,'#a5fff7',1.4+1.1*a)
 const endpoints=[front[0],front.at(-1)]
 const upper=mix(Math.min(...endpoints.map(p=>p[1]))+f*.2,Math.min(back[0][1],back.at(-1)[1]),ramp(fx.t,.085,.49))
 stations(g,endpoints,upper,ramp(fx.t,.375,.61))
}
export function animateCut(g,tr){
 const q=clamp(tr.elapsed/tr.duration,0,1)
 const fx=cutState(g,tr,tr.back?1-q:q)
 const {renderer}=g
 if(tr.manual){
  document.body.dataset.hold=fx.depth>0&&fx.depth<1&&g.s.scene==='pacific'?'depth':'moving'
  const label=fx.open<1?'海面':fx.depth>0?Math.round(fx.depth*260)+' m':'0 m'
  const slider=document.querySelector('#cutLevel')
  slider.value=String(Math.round(fx.t*1000));slider.setAttribute('aria-valuetext',label)
  slider.style.setProperty('--pos',(fx.t*100).toFixed(1)+'%')
  document.querySelector('#cutReadout').textContent=label
 }
 document.body.style.setProperty('--ocean-hud',String(tr.back?1-ramp(fx.t,0,.21):fx.detail))
 const border=fx.depth<1?rim(g,fx):null
 if(fx.world>0){
   surface(g,g.p,fx.world)
   renderer.autoClear=false
   renderer.clearDepth()
   drawContext(g,tr,fx,border)
 }
 try{renderVolume(g,fx)}finally{renderer.autoClear=true}
 if(border)drawCut(g,fx,border)
 else paintSection(g,fx.detail)
}
