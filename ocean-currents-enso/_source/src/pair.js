import {years,lon,clamp,ink,mid,aqua} from './data.js'
import {paired,markers,labelFor,percent,profile,asText,fromX} from './observations.js'
import {sectionImage} from './volume.js'
import {cloudscape} from './sky.js'
import {windGlyph,plume} from './arrows.js'
import {path,circle,text} from './draw.js'
import {warmTrace} from './warm-trace.js'

const wet='#98dff6',label=['#77e0cc','#ffa587','#8ecdf4']
const value=(v,n,s)=>v==null?'—':v.toFixed(n)+s
export function grid(g){
 const {w,h,f}=g,short=h<354,narrow=w<476||(!short&&w<705)
 const tiny=short&&(h<251||narrow)
 const font=short?clamp(h/21,9,11.3):narrow?clamp(w/35,10,13):clamp(f*.89,12,22)
 const pad=clamp(w*.028,12,70)
 const left=narrow?Math.max(33,font*3.05):short?Math.max(126,w*.202):clamp(w*.213,192,445)
 const right=w-Math.max(pad,font*1.8)
 const span=right-left
 const top=short?(narrow?56:tiny?38:44):narrow?(w<=470?77:66):clamp(h*.127,67,132)
 const below=short?(tiny?23:45):narrow?Math.max(60,font*5.7):clamp(f*4.9,60,130)
 const gap=short?font*1.9:font*2.42
 const row=(h-below-top-gap)/2
 const tab=narrow?Math.max(short?32:30,Math.min(row*.255,font*4.35)):0
 const depth=(row-tab)*(short?.605:.59)
 const center=top+row+gap*.5
 const xAt=x=>left+span*percent(x)
 return {w,h,f,font,pad,narrow,short,tiny,top,below,gap,tab,row,depth,center,left,right,span,xAt}
}

function readouts(g,s,key,data,y,col){
 const {c}=g,{pad,left,font:f,row,tab,narrow,short,tiny,w}=s
 const names=['5 m 位温','20 ℃ 面深','降水'],vals=[value(data.potential,2,' ℃'),value(data.depth,1,' m'),value(data.rain,1,' mm/日')]
 const title=labelFor(key),date=key.slice(0,4)+'.12'
 const run=(str,x,y,sz,color=ink,align='left',weight=560)=>text(c,str,x,y,sz,color,align,weight)
 if(narrow){
   const x=pad
   const l=y+tab*.39
   run(title,x,l,f*1.17,col,'left',670)
   run(date,x,l+1.4*f,f*.91,mid)
   for(let i=0;i<3;i++){
     const right=pad+(w-2*pad)*[.45,.713,1][i]
     run(names[i],right,l,f*.9,mid,'right')
     run(vals[i],right,l+f*1.4,f*.99,ink,'right')
   }
   return
 }
 const x=pad,edge=left-f*(short?2.32:3.48)
 const compact=short||row<11*f
 const titleY=y+row*(compact?.17:.232)
 const f0=clamp(Math.min(f,(edge-x)/(short?9.9:10.4)),8.2,f)
 if(short){
   run(title,x,titleY,f0*1.08,col,'left',650)
   run(date,edge,titleY,f0*.92,mid,'right')
 }else{
   run(date,x,titleY-f*(compact?1.27:1.89),f*.98,mid,'left',560)
   run(title,x,titleY,f*(compact?1.26:1.67),col,'left',660)
 }
 const shown=tiny&&row<7.6*f?2:3
 for(let i=0;i<shown;i++){
   const yy=y+row*(compact?.40+(shown===2?.36:.235)*i:.512+i*.184)
   run(short?['5m 位温','20℃面深','降水'][i]:names[i],x,yy,f0*.93,mid)
   run(vals[i],edge,yy,f0,ink,'right',610)
 }
 if(!short){
   const xline=left-f*2.92
   path(c,[[xline,y+row*.07],[xline,y+row*.95]],'#72b2c429',1)
 }
}

function sky(g,s,d,top,sea){
 const {c,t}=g,a=g.s.pacific
 const {left,right,span,font:f,xAt,narrow,short,tiny}=s
 const m=markers(d),air=sea-top
 const clouds=a.rain&&m.rain
 const space=clamp(air*.265,f*.88,f*1.65)
 const band=top+space*.57
 c.save()
 c.beginPath();c.rect(left,top,span,air);c.clip()
 const atmosphere=c.createLinearGradient(0,top,0,sea)
 atmosphere.addColorStop(0,'#0e375400');atmosphere.addColorStop(1,'#29759558')
 c.fillStyle=atmosphere;c.fillRect(left,top,span,air)
 if(clouds){
  const ceiling=top+space
  cloudscape(g,d.met,{left,right,span,ledge:top+space*.2,width:0,center:0,
   base:sea,rainH:Math.max(3,(air-space)*.42),thin:short,small:narrow,keep:[[left,top,right,ceiling]]})
  const x0=Math.max(left+1,xAt(m.rain.start)),x1=xAt(m.rain.end),dy=space*.22
  if(!tiny){
    path(c,[[x0,band+dy],[x0,band],[x1,band],[x1,band+dy]],wet,1.4)
    if(air>3.7*f)text(c,narrow?'强雨带':'图内强雨带',x1+f*.54,band,f*.95,wet,'left',550,true)
  }
 }
 const probeX=xAt(a.sampleX)
 path(c,[[probeX,top+1],[probeX,sea]],'#bcf8fb88',1.2,[3,4])
 if(a.wind){
   const start=left+span*(narrow?.52:.49),end=right-span*(narrow?.22:.15)
   const n=narrow||short?2:3
   const step=(end-start)/n
   const len=step*(.29+.39*m.strength)
   const yl=top+air*(tiny?.45:.365)
   for(let i=0;i<n;i++){
     const x=start+step*(i+.5)
     windGlyph(c,[x+.49*len,yl],[x-.51*len,yl],Math.min(air*.275,f*1.08),t*m.strength,i*.28,true)
   }
   text(c,'信风'+m.wind,right-f*.4,yl,short?f*.90:f,ink,'right',560,true)
 }
 c.restore()
}
function water(g,s,key,d,sea,bottom,meridian){
 const {c,t}=g,a=g.s.pacific
 const {font:f,left,right,span,xAt,depth,narrow,short,tiny}=s
 const xf=xAt(meridian),zAt=z=>sea+depth*z/260,edge=markers(d).edge
 const image=sectionImage(g,key)
 c.drawImage(image,.5,.5,image.width-1,image.height-1,left,sea,span,depth)
 const tint=c.createLinearGradient(0,sea,0,bottom)
 tint.addColorStop(0,'#091c310c');tint.addColorStop(.43,'#091c3100');tint.addColorStop(1,'#0317284e')
 c.fillStyle=tint;c.fillRect(left,sea,span,depth)
 path(c,[[left,sea],[right,sea]],'#e7ffffba',1)
 for(const z of (tiny?[0]:short?[0,200]:[0,100,200])){
   const y=zAt(z)
   if(z)path(c,[[left,y],[right,y]],'#e9ffff48',.85,[4,5])
   text(c,z?String(z):'0 m',left-5,y,f*(short?.78:.85),mid,'right',500)
 }
 // One probe line through both panels, D20 uses the same interpolation as
 // the 3-D wall. The temperature and rainfall locations are identified by the key.
 const line=d.section.depth.map((z,i)=>[xAt(d.section.x[i]),zAt(z)])
 path(c,line,'#001b3799',Math.max(3.3,f*.35))
 path(c,line,'#f3ffff',Math.max(1.75,f*.16))
 const x=xAt(250),rate=d.section.w50
 if(a.vertical){
   const len=clamp(14+rate*30,18,44)
   plume(c,[x,zAt(50+len)],[x,zAt(50-len)],f,t,rate)
 }
 path(c,[[xf,sea],[xf,bottom]],'#051422c7',3.05)
 path(c,[[xf,sea],[xf,bottom]],'#d6ffffed',1.35,[4,3])
 if(a.warm&&edge!=null)warmTrace(c,{left,right,x:xAt(edge),y:zAt(5),angle:edge,fs:f,depth,probe:xf,
   short,tiny,brief:narrow||short||span<640})
 if(a.vertical&&!tiny){
    const x0=clamp(x,left+f*4,right-f*4)
    const val=(short||narrow||span<640?'↑ ':'东部平均上升  ')+rate.toFixed(2)+' m/日'
    text(c,val,x0,bottom-f*(short?.82:1.12),f*(short?.83:.94),'#c3f8fd','center',560,'#032440be')
 }
 const dep=profile(d,meridian).depth
 circle(c,xf,zAt(dep),clamp(f*.34,2.7,6),'#f6ffff','#13394c',1.7)
}
function probe(g,s,x){
 const {c}=g,{left,right,font:f,span,center:y,xAt,top,row,gap,short,narrow,tiny}=s
 const xp=xAt(x),y0=top+row,y1=y0+gap
 const width=f*(short?6.1:6.8),height=f*(short?1.64:1.99)
 const xx=clamp(xp,left+width/2,right-width/2)
 path(c,[[left,y],[right,y]],'#96c4d133',1)
 path(c,[[xp,y0],[xp,y1]],'#91e5dc91',1.1)
 c.beginPath();c.roundRect(xx-width*.5,y-height*.5,width,height,height*.44)
 c.fillStyle='#103746';c.fill();c.strokeStyle='#76d9d0bd';c.lineWidth=1;c.stroke()
 text(c,lon(x),xx,y,f*1.04,'#cefffa','center',650)
 for(const dx of [-1,1]){
   const a=xx+dx*(width*.5-f*.72)
   path(c,[[a-dx*f*.22,y-f*.25],[a,y],[a-dx*f*.22,y+f*.25]],aqua,1.52)
 }
 const yb=y1+row
 const columns=narrow||short?[150,180,210,240,270]:[150,165,180,195,210,225,240,255,270]
 for(let l of columns){
   const xx=xAt(l)
   path(c,[[xx,yb],[xx,yb+f*.38]],'#9dd5e480',1.05)
   text(c,lon(l),xx,yb+f*(tiny?.98:1.13),f*(narrow?.88:.94),mid)
 }
}
export function paintPair(g){
 const s=grid(g),a=g.s.pacific,x=a.sampleX,keys=paired(g)
 const {c}=g
 c.save()
 for(let i=0;i<2;i++){
   const key=keys[i],d=g.d.climate[key],m=profile(d,x)
   const y=s.top+i*(s.row+s.gap),bottom=y+s.row,sea=bottom-s.depth
   readouts(g,s,key,m,y,label[years.indexOf(key)])
   sky(g,s,d,y+s.tab,sea)
   water(g,s,key,d,sea,bottom,x)
 }
 probe(g,s,x)
 c.restore()
 const pos=keys.join('')+x
 if(pos!==g.pairReading){
  g.pairReading=pos
  g.ui.ink.setAttribute('aria-valuenow',String(x))
  g.ui.ink.setAttribute('aria-valuetext',keys.map(k=>asText(g.d.climate[k],k,x)).join('。'))
 }
}
// Preserve where the pointer grabbed the handle, including at 142°E and
// 86°W where the badge is kept within the chart rather than centered.
export function grabOffset(g,x,y){
 const s=grid(g),xf=s.xAt(g.s.pacific.sampleX)
 const r=s.font*(s.short?3.05:3.4),cx=clamp(xf,s.left+r,s.right-r)
 return Math.abs(y-s.center)<s.gap*.56&&Math.abs(x-cx)<r+4?x-xf:0
}
export function movePair(g,x){
 const s=grid(g)
 g.s.pacific.sampleX=fromX((x-s.left)/s.span)
}
