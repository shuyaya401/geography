import {clamp,seeded,mix,smooth,climate,mod} from './data.js'
import {text} from './draw.js'
import {windGlyph} from './arrows.js'

// A small bank of illuminated cloud volumes, generated once. Grow overlapping
// lobes of moist air, erode at several scales and integrate light through them.
function cumulus(key){
 const rnd=seeded(key),w=180,h=96,layers=15,n=w*h
 const fog=new Float32Array(n*layers),sun=new Float32Array(fog.length)
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d'),image=c.createImageData(w,h),out=image.data
 const noise=new Float32Array(64*64)
 for(let i=0;i<noise.length;i++)noise[i]=rnd()-.5
 function sample(x,y){
   const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
   const a=i&63,b=(i+1)&63,p=(j&63)*64,q=((j+1)&63)*64
   return mix(mix(noise[p+a],noise[p+b],u),mix(noise[q+a],noise[q+b],u),v)
 }
 function lobe(cx,cy,cz,a,b,d){
  for(let k=Math.max(0,Math.floor(cz-d));k<Math.min(layers,cz+d);k++){
   const dz=((k-cz)/d)**2
   for(let y=Math.max(0,Math.floor(cy-b));y<Math.min(h,cy+b);y++){
    const z=1-dz-((y-cy)/b)**2
    if(z<=0)continue
    const off=n*k+y*w
    for(let x=Math.max(0,Math.floor(cx-a));x<Math.min(w,cx+a);x++)
      fog[off+x]=Math.max(fog[off+x],z-((x-cx)/a)**2)
   }
  }
 }
 const core=72+36*rnd()
 lobe(90,69,8,84,19,5)
 for(let i=0;i<8;i++){
  const x=20+i*20+(rnd()-.5)*10,scale=.76+.24*rnd(),z=5+4*rnd()
  const power=Math.exp(-((x-core)**2)/1040)
  const r=scale*(12+power*23)
  const y=72-r*.92-rnd()*7
  lobe(x,y,z,r*1.21,r,r*.143+1.1)
  for(let j=0;j<9;j++){
   const a=rnd()*Math.PI*1.26-.41,b=(.2+.27*rnd())*r
   lobe(x+Math.cos(a)*r*.94,y-Math.sin(a)*r*.74,z+(rnd()-.5)*7,b*1.32,b,b*.25+1)
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const id=y*w+x,fray=sample(x*.091,y*.091)*.53+sample(x*.216,y*.23)*.33+sample(x*.51,y*.54)*.2
   const fade=clamp(Math.min(x,w-x,y,h-y)*.13,0,1)*clamp((88-y+fray*10)*.21,0,1)
   for(let k=0;k<layers;k++){
    const i=id+n*k
    if(fog[i]>0)fog[i]=fade*clamp((fog[i]-.22+fray+noise[(id+k*311)&4095]*.13)*2.15,0,1)
   }
 }
 // Approximate incoming light from above and left, then integrate toward the eye.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let a=0,value=0
  for(let k=0;k<layers;k++){
   const i=n*k+y*w+x,d=fog[i]
   const j=i-w
   const up=y&&x?sun[j]*.52+sun[j-1]*.38+(k?sun[j-n]:1)*.1:1
   sun[i]=up*(1-d*.23)
   if(d){
    const alpha=(1-a)*d*.56
    value+=alpha*(.27+.69*up+.16*(1-y/h))
    a+=alpha
   }
  }
  if(a>.005){
   const v=clamp(value/a,0,1),i=4*(y*w+x)
   out[i]=36+218*v;out[i+1]=67+188*v;out[i+2]=98+157*v;out[i+3]=255*a
  }
 }
 c.putImageData(image,0,0)
 return canvas
}
const volumes=[],seeds=[19,4,148,45,76]
let veil
// One volume per idle period. Entering the scene early fills the remaining slots.
export function warmClouds(){
 if(!veil){
  veil=document.createElement('canvas')
  veil.width=veil.height=96
  const c=veil.getContext('2d'),grad=c.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'rgba(94,200,255,.172)')
  grad.addColorStop(.54,'rgba(99,189,240,.059)')
  grad.addColorStop(1,'rgba(83,170,225,0)')
  c.fillStyle=grad;c.fillRect(0,0,96,96)
 }
 if(volumes.length<seeds.length)volumes.push(cumulus(seeds[volumes.length]))
 return volumes.length===seeds.length
}
// Only the front edge is at the equator. The rear edge is 20° N and
// moves horizontally when the user rotates the water block.
function layout(g){
 const {w,vol,f}=g,upper=vol.bounds.upper
 const P=vol.project,left=P(0,0,0)[0],right=P(1,0,0)[0],span=right-left
 const thin=g.short,small=w<690
 const tight=thin&&w<622
 const ledge=thin?(tight?Math.min(upper-3.25*f,47):Math.max(18,upper*.222)):small?Math.min(upper-3.4*f,Math.max(90,upper*.475)):Math.min(upper-f*2.3,Math.max(f*3.48,upper*(upper>20*f?.58:.317)))
 const width=span*(thin?.35:small?.48:.358)
 const center=thin?w*(tight?.61:.461):small?w*.52:clamp(left+span*.63,w*.162+width*.5,Math.min(w*.8,w-(g.switchWidth||275)-w*.04)-width*.5)
 const base=upper-2.42*f
 const rainH=clamp((base-ledge)*.425,thin?6:10,f*(small?4.72:3.4))
 const keep=[]
 // Use actual label bounds because the instrument moves above the model on short screens.
 const stage=g.ui.ink.getBoundingClientRect()
 for(const el of document.querySelectorAll('#readout,#instrument,#switches>*')){
   const box=el.getBoundingClientRect()
   if(box.width&&box.top-stage.top<base){
     keep.push([box.left-stage.left-3,box.top-stage.top-2,box.right-stage.left+3,box.bottom-stage.top+2])
   }
 }
 return {left,right,span,ledge,width,center,base,rainH,thin,small,upper,keep}
}
export function cloudscape(g,m,geo){
 const {c,t,f}=g,{left,right,span,ledge,width,center,base,rainH,thin,small,keep}=geo
 const opacity=c.globalAlpha
 while(!warmClouds()){}
 const rate=m.rainRate,xx=m.rainX,dx=span*2.5/134,rand=seeded(93537)
 const rainTop=base-rainH
 const cloudH=clamp(rainTop-ledge-f*.89,7,f*5.2)
 const maxHeight=thin?Math.min(cloudH*1.43,rainH*1.8):Math.min(span*.232,f*5.82,cloudH*2.42)
 const strength=m.central850/m.mean850
 const sx=i=>left+span*(xx[i]-140.5)/134
 const height=(j,r)=>rainTop+(.38*Math.sin(j*.549+.32*t)+.23*Math.sin(j*.183-t*.28)+.38*(r-.5))*Math.min(rainH*.53,f)
 // Give each rain cell a visible-light budget proportional to its rate.
 // Split it among staggered droplets; a fading drop hands off to its neighbours.
 // Weak eastern precipitation is kept, even over long dry stretches.
 const amount=dx*(thin?.25:small?.55:.41),strokes=[]
 c.lineWidth=clamp(f*.074,.8,1.7)
 c.strokeStyle='#88dfff'
 for(let j=0;j<rate.length;j++){
  const x=sx(j),r=clamp(rate[j]/18,0,1)
  if(!r)continue
  const n=Math.max(2,Math.round(amount*Math.sqrt(r)))
  const top=height(j,r),h=base-top
  c.globalAlpha=opacity*r*.88
  c.drawImage(veil,x-1.92*dx,top-h*.28,3.84*dx,h*1.211)
  const phase=rand()+t*(.84+.63*rand())
  const slant=Math.min(.117+.041*strength,.72*dx/h)
  let sum=0
  strokes.length=0
  for(let i=0;i<n;i++){
   const px=clamp(x+((i+.22+.56*rand())/n-.5)*dx,left,right)
   const u=mod(phase+(i+.15*rand())/n,1)
   const l=Math.min(h*.31,f*(.19+.36*rand()))
   const py=top+(h-l)*u,rx=px+(.5-u)*h*slant
   const a=(.55+.45*rand())*Math.min(1,6*u,6*(1-u))
   strokes.push([rx,py,l,a])
   sum+=a
  }
  for(const [x0,y0,l,a] of strokes){
    c.globalAlpha=opacity*Math.min(1,.635*r*amount*a/sum)
   c.beginPath();c.moveTo(x0,y0);c.lineTo(x0-l*slant,y0+l);c.stroke()
  }
 }
 const step=small?6:3
 for(let layer=0;layer<2;layer++){
  for(let i=0;i<rate.length;i+=step){
   const j=i+step/2-.5
   const x=sx(i)+dx*(j-i)
   const r=rate.slice(i,i+step).reduce((a,b)=>a+b,0)/(18*step)
   if(r<.037)continue
   const u=i*1.766+layer*5
   const power=.18+.89*Math.pow(r,.94)
   const wt=dx*step*(.772+1.27*Math.sqrt(r)+.24*r)*(layer?.89:1)
   const bx=x+wt*((layer?-.095:.044)+.039*Math.sin(t*.286+u)+.076*Math.sin(u*1.16))
   const top=height(j,r)+f*(layer?.21*Math.sin(u+.425*t)+.11:0)
   const windy=clamp((Math.abs(bx-center)-width*.5)/Math.max(1,wt*.5),0,1)
   let ceiling=Math.max(4,(1-windy)*(ledge+f*1.04))
   for(const [l,,h,b] of keep){
    const distance=Math.max(l-bx,bx-h,0)
    ceiling=Math.max(ceiling,b+1-distance*.73)
   }
   const sway=.09*Math.sin(u+.35*t)
   const bh=Math.min(wt*.88,(top-ceiling)*1.21,maxHeight*power*(layer?.45:1)*(.92+.215*Math.sin(u*1.15)+sway))
   if(bh<=3)continue
   const by=top-bh*.82+bh*.05*Math.sin(t*.37+u)+(layer?bh*.124:0)
   c.globalAlpha=opacity*clamp((.047+1.38*Math.pow(r,.935))*(layer?.63:1),.1,1)
   c.drawImage(volumes[(i+layer*2)%5],bx-wt*.5,by,wt,bh)
  }
 }
 c.globalAlpha=opacity
}
export function atmosphere(g){
 const {c,t,f}=g,p=g.s.pacific,{met}=climate(g)
 const geo=layout(g),{upper,small,thin,ledge,width,center,keep}=geo
 c.save()
 for(const [x,y,r,b] of keep){
  c.beginPath();c.rect(0,0,g.w,g.h);c.rect(x,y,r-x,b-y);c.clip('evenodd')
 }
 if(p.rain&&upper>60)cloudscape(g,met,geo)
 if(p.wind&&upper>52){
  const strength=clamp(met.central850/met.mean850,.5,1.7)
  const pieces=small?2:3
  const size=clamp(f*.83,10,22)
  for(let i=0;i<pieces;i++){
    const xc=center+width*((i+.5)/pieces-.5),l=width/pieces*(.4+.32*strength)
    const y=ledge+(i-1)*2
    windGlyph(c,[xc+l*.54,y-f*.19],[xc-l*.54,y],clamp(f*1.06,10,22),t*strength,i*.249)
  }
  const lab='信风'+(strength<.88?'偏弱':strength>1.12?'偏强':'近常年')
  if(!thin&&(!small||ledge>109))text(c,lab,center,ledge-size*2.16,size,'#d5ebf8','center',530,true)
 }
 c.restore()
}
