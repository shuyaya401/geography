import {atmosphere} from './sky.js'
import {markers,percent,profile} from './observations.js'
import {warmTrace} from './warm-trace.js'
import {plume} from './arrows.js'
import {climate,level20,lon,mid,ink,aqua,clamp,mod,mix,interp,D,seeded} from './data.js'
import {circle,head,arrow,path,text,tag,lerp,moved} from './draw.js'
// An end-on view would collapse the whole surface into a line. Retain only
// the equatorial row of the selected ERSST field immediately ABOVE 0 m.
function equatorStrip(g){
 const {vol,c,f}=g
 if(vol.sheet||vol.natural)return
 const left=vol.project(0,0,0),right=vol.project(1,0,0)
 const height=clamp(f*.69,7.5,14),span=left[1]-vol.bounds.upper
 if(span>=height*1.75)return
 const tex=vol.sea
 let bitmap=tex.userData.equator
 if(!bitmap){
  const {width,data}=tex.image
  bitmap=document.createElement('canvas')
  bitmap.width=width;bitmap.height=1
  const pixels=bitmap.getContext('2d'),image=pixels.createImageData(width,1)
  image.data.set(data.subarray(0,width*4))
  pixels.putImageData(image,0,0)
  tex.userData.equator=bitmap
 }
 c.save()
 c.globalAlpha*=clamp((1.75-span/height)/.85,0,1)
 const x=left[0],y=left[1]-height,w=right[0]-x
 c.drawImage(bitmap,.5,0,bitmap.width-1,1,x,y,w,height)
 path(c,[[x,y],[x+w,y]],'#e8fcffc4',1)
 c.restore()
}
function frame(g){
 const {c,f,vol}=g,{project:P}=vol,p=g.s.pacific
 const front0=P(0,0,0),front1=P(1,0,0),bottom0=P(0,0,260),bottom1=P(1,0,260)
 const edges=p.sheet?'#a1f4f871':'#a4eaff90'
 if(p.pitch>.5||p.sheet){
  path(c,[front0,P(0,1,0),P(1,1,0),front1],edges,1.16,p.sheet?[4,5]:[])
 }
 if(Math.abs(p.yaw)>1||p.sheet){
  let u=p.yaw>0?1:0
  path(c,[P(u,1,0),P(u,1,260),P(u,0,260)],edges,1.08,p.sheet?[4,4]:[])
  if(p.sheet){
   path(c,[P(1-u,1,0),P(1-u,1,260)],'#9acee848',1,[3,4])
   for(let v of [.25,.5,.75])path(c,[P(0,v,0),P(1,v,0)],'#92c3d324',1,[3,5])
  }
 }
 path(c,[front0,front1],p.sheet?'#b6e9f68a':'#fff7e2',1.35,p.sheet?[5,5]:[])
 path(c,[front0,bottom0,bottom1,front1],edges,1.05)
}
export function axes(g,frac=1){
 const {c,w,f,vol}=g,{project:P}=vol,p=g.s.pacific
 const small=w<690,size=small?clamp(w/34,10,13):f*.88
 const deep=Math.abs(P(1,0,0)[1]-P(1,0,260)[1])
 const right=p.yaw<=0?1:0,sgn=right===1?1:-1
 const depths=deep<f*8?[0,100,200]:[0,50,100,150,200,250]
 for(let v of depths){
   if(v>frac*260)break
   const x=P(right,0,v),y=[x[0]+sgn*f*.46,x[1]]
   path(c,[x,y],'#b9e0eead',1.2)
   text(c,v+(v===0?' m':''),y[0]+sgn*4,y[1],size,mid,sgn>0?'left':'right')
   if(v>0)path(c,[P(0,0,v),P(1,0,v)],'#d9fffd20',.86,[3,5])
 }
 if(frac<1&&!g.transition?.manual)return
 const list=small?[150,180,210,240,270]:[150,165,180,195,210,225,240,255,270]
 for(const l of list){
   const u=(l-140.5)/134,bottom=P(u,0,260*frac)
   const tip=[bottom[0],bottom[1]+f*.4]
   path(c,[bottom,tip],'#9dd5e480',1.1)
   text(c,lon(l),tip[0],tip[1]+size*.92,size,mid)
 }
 if(frac<1)return
 stations(g,[P(0,0,0),P(1,0,0)],vol.bounds.upper)
 if(!small&&p.pitch>10&&Math.abs(p.yaw)>2){
   const i=1-right,q=P(i,.5,0)
   const x=i?Math.max(q[0],P(i,1,0)[0]):Math.min(q[0],P(i,1,0)[0])
   path(c,[q,[x+(i?1:-1)*f*.48,q[1]]],'#a4c9d7ab',1)
   text(c,'10°N',x+(i?f*.74:-f*.74),q[1],f*.74,mid,i?'left':'right',460,true)
 }
}
// Keep the endpoint letters directly above the equator in every camera position.
export function stations(g,ends,upper,labels=1){
 const {w,c,f}=g,small=w<690,fs=small?clamp(w/34,10,13)*1.08:f*1.04
 const y=Math.min(upper-f*(small?1.1:1.23),ends[0][1]-fs*1.43)
 for(let j=0;j<2;j++){
  const [x,sy]=ends[j],base=y+fs*.88
  if(sy>base+5){
   const line=[[x,base],[x,sy]]
   path(c,line,'#061c3277',1.95,[3,4])
   path(c,line,'#c0f3ffbd',1,[3,4])
  }
  circle(c,x,sy,clamp(f*.235,2.8,5.5),'#b8fff8','#153749',1.3)
  text(c,j?'B':'A',x,y,fs,'#adfff7','center',700,true)
  if(labels>0){
   c.save();c.globalAlpha*=labels
   text(c,j?'东太平洋':'西太平洋',x+(j?-1:1)*fs*1.06,y,fs,ink,j?'right':'left',580,true)
   c.restore()
  }
 }
}
export function thermocline(g,values=true){
 const {c,w,f,vol}=g,d=climate(g),v=g.s.pacific,{project:P}=vol
 const line=(dep)=>dep.map((z,i)=>P(i/134,0,z))
 const actual=line(d.section.depth),ref=line(g.d.climate['201312'].section.depth)
 if(v.compare&&g.s.date!=='201312'){
  path(c,ref,'#09192880',3.1,[7,5])
  path(c,ref,'#ded4ff',clamp(f*.12,1.5,3),[7,5])
 }
 path(c,actual,'#0524396b',clamp(f*.44,4.5,8))
 path(c,actual,'#ebffff',clamp(f*.17,2.2,4.1))
 const small=w<690
 if(values&&v.values&&g.probe==null&&v.pin==null&&P(0,0,260)[1]-P(0,0,0)[1]>f*6){
  for(let [x,name,md] of [[160,'西',d.section.west],[250,'东',d.section.east]]){
    const u=(x-140.5)/134,pt=P(u,0,md)
    const nearPlume=x===250&&v.vertical&&!v.sheet
    const sample=d.section.depth.slice(x-151,x-129)
    if(v.compare)sample.push(...g.d.climate['201312'].section.depth.slice(x-151,x-129))
    if(nearPlume)sample.push(50+clamp(14+d.section.w50*30,18,44))
    const size=small?clamp(w/33,10,13):f*.94
    const base=P(u,0,260)[1]
    const below=Math.max(P(u,0,Math.max(...sample))[1]+size*1.45,pt[1]+size*2.05)
    const dy=below<base-size*1.35||below-pt[1]<base-pt[1]&&pt[1]<base-size*3?1:-1
    let y=dy===1?Math.min(below,base-size*1.27):Math.min(pt[1]-size*2.1,P(u,0,Math.min(...sample))[1]-size*1.42)
    const caption=(small?name+' ':name+'部均深  ')+md.toFixed(small?0:1)+' m'
    c.font='550 '+size+'px "Segoe UI","Noto Sans SC","Microsoft YaHei UI",sans-serif'
    const width=c.measureText(caption).width+size*1.4
    const lo=P(0,0,md)[0],hi=P(1,0,md)[0],offset=nearPlume?Math.min(f*2.68,(hi-lo)*.047):0
    const px=clamp(pt[0]+offset,lo+width/2+6,hi-width/2-6)
    const q1=P(u-10/134,0,md),q2=P(u+10/134,0,md)
    const gap=nearPlume?Math.min(f*1.36,(hi-lo)*.033):0,y0=pt[1]+dy*6
    path(c,[[q1[0],q1[1]+dy*2],[q1[0],y0],[pt[0]-gap,y0]],'#d6fffecf',1.13)
    path(c,[[pt[0]+gap,y0],[q2[0],y0],[q2[0],q2[1]+dy*2]],'#d6fffecf',1.13)
    const anchor=pt[0]+offset
    path(c,[[anchor,y0],[anchor,y-dy*size*.9]],'#d6fffeb2',1.1)
    tag(c,caption,px,y,size,'#092840cc','#bef3fc60')
  }
 }
}
function rising(g){
 const {c,w,f,t}=g,v=g.s.pacific,d=climate(g),{project:P}=g.vol
 if(!v.vertical||v.sheet)return
 const q=d.section.w50
 const len=clamp(14+q*30,18,44)
 const u=(250-140.5)/134,a=P(u,0,50+len),b=P(u,0,50-len)
 plume(c,a,b,f,t,q)
}
function trace(g){
 const v=g.s.pacific
 if(!v.warm||v.sheet)return
 const {c,f,vol}=g,{project:P}=vol
 const angle=markers(climate(g)).edge
 if(angle==null)return
 const [left,y]=P(0,0,5),right=P(1,0,5)[0]
 const x=P(percent(angle),0,5)[0]
 const pos=v.pin??g.probe
 const probe=pos==null?null:P(level20(g,pos).u,0,5)[0]
 warmTrace(c,{left,right,x,y,angle,probe,fs:f,depth:P(0,0,260)[1]-y,brief:right-left<600,short:g.short})
}
function probe(g){
 const u=g.s.pacific.pin??g.probe
 if(u==null)return
 const {w,c,f,vol}=g,{project:P}=vol,m=level20(g,u)
 const q=P(m.u,0,m.depth),a=P(m.u,0,0),b=P(m.u,0,260)
 path(c,[a,b],'#001d37b4',3)
 path(c,[a,b],'#e4fcff',1.25,[4,3])
 circle(c,...q,f*.37,'#ffffff','#124466',2)
 const [st,delta]=m.temps,v=g.s.pacific,tip=g.ui.tip
 const locked=v.pin==null?'':'<b class="locked">已固定　</b>'
 const title='<b>'+lon(m.x)+'　20 ℃ 面深度 '+m.depth.toFixed(1)+' m</b>'
 const sst=st!=null&&delta!=null?'赤道海温 '+st.toFixed(2)+' ℃　距平 '+(delta>0?'+':'')+delta.toFixed(2)+' ℃':''
 const linked=g.s.ocean.detail,compact=g.short||w<690&&g.h<355
 const temp=v.warm&&!v.sheet&&w>=690&&!linked?'5 m 位温 '+profile(climate(g),m.x).potential.toFixed(2)+' ℃':''
 let html=locked+title
 if(linked)html+='　<small>2°S–2°N 月均</small>'
 if(!compact||linked){
  const line=[temp,sst].filter(Boolean).join('　')
  if(line)html+='<br><small>'+line+'</small>'
 }
 if(tip.innerHTML!==html)tip.innerHTML=html
 tip.hidden=false
 if(linked)return
 const tw=tip.offsetWidth,th=tip.offsetHeight
 let tx,ty
 if(g.short){
   tx=Math.min(w-tw-8,Math.max(8,w*.073));ty=41
 }else if(w<690){
   const base=g.h<355?46:g.s.anom&&!v.sheet?97:72
   tx=(w-tw)/2;ty=g.h-th-base
 }else{
   // Use the free space between the key and the regional average. Keep the
   // whole 20 °C line exposed, including when the probe is in the east.
   const legend=document.getElementById('legend'),rate=document.getElementById('instrument')
   const start=legend.offsetLeft+legend.offsetWidth+10
   const end=rate.offsetWidth?rate.offsetLeft-10:w-12
   const bottom=g.h-th-6
   if(end-start>=tw&&bottom>vol.bounds.lower+f*2.28){
     tx=clamp(w*.623-tw*.5,start,end-tw);ty=bottom
   }else{
     tx=clamp(q[0]>w*.5?w*.13:w*.87-tw,6,w-tw-6)
     ty=Math.max(8,vol.bounds.lower-th-8)
   }
 }
 const left=Math.round(tx)+'px',top=Math.round(ty)+'px'
 if(tip.style.left!==left)tip.style.left=left
 if(tip.style.top!==top)tip.style.top=top
}
export function paintSection(g,fade=1){
 const c=g.c
 c.save();c.globalAlpha*=fade
 if(!g.s.pacific.sheet&&fade>0)atmosphere(g)
 c.restore()
 equatorStrip(g);frame(g);axes(g)
 c.save();c.globalAlpha*=fade
 if(fade>0){rising(g);trace(g)}
 c.restore()
 thermocline(g,fade>.4)
 if(fade===1)probe(g)
}
