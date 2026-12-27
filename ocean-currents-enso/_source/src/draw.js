import {TAU,clamp,ink,mid} from './data.js'
export const font=(s,w=450)=>w+' '+s+'px "Segoe UI","Noto Sans SC","Microsoft YaHei UI",sans-serif'
export function text(c,word,x,y,size,color=ink,align='center',weight=500,halo=false){
 c.font=font(size,weight);c.textAlign=align;c.textBaseline='middle'
 if(halo){c.save();c.lineJoin='round';c.lineWidth=Math.max(2,size*.22);c.strokeStyle=typeof halo==='string'?halo:'#061827bd';c.strokeText(word,x,y);c.restore()}
 c.fillStyle=color;c.fillText(word,x,y)
}
export function path(c,points,col=mid,w=1,dash=[],fill=null){
 if(!points.length)return
 c.beginPath();c.moveTo(...points[0]);for(let j=1;j<points.length;j++)c.lineTo(...points[j])
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(col){c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.stroke();c.setLineDash([])}
}
export function circle(c,x,y,r,fill,edge=null,w=1){
 c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
export function head(c,x,y,dx,dy,s,col,hollow=false){
 const v=Math.max(.0001,Math.hypot(dx,dy)),a=s*dx/v,b=s*dy/v
 const pts=[[x-a-.38*b,y-b+.38*a],[x,y],[x-a+.38*b,y-b-.38*a]]
 if(hollow)path(c,pts,col,Math.max(1,s*.19))
 else {pts.push([x-a*.69,y-b*.69]);path(c,pts,null,0,[],col)}
}
export function tag(c,txt,x,y,size,fill='#092534eb',edge='#b5eafb52',fg=ink){
 c.font=font(size,550)
 const w=c.measureText(txt).width+size*1.4,h=size*1.95
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h*.28);c.fillStyle=fill;c.fill()
 if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke()}
 text(c,txt,x,y,size,fg,'center',550)
 return [w,h]
}
export function arrow(c,a,b,col,w,size,dashed=false){
 path(c,[a,b],col,w,dashed?[5,5]:[]);head(c,...b,b[0]-a[0],b[1]-a[1],size,col,dashed)
}
export function tooltip(g,html,x,y){
 const out=g.ui.tip
 if(!html){out.hidden=true;return}
 if(out.innerHTML!==html)out.innerHTML=html
 out.hidden=false
 const w=out.offsetWidth,h=out.offsetHeight
 out.style.left=clamp(x+22+w>g.w?x-w-20:x+20,7,g.w-w-7)+'px'
 out.style.top=clamp(y-h-12<10?y+18:y-h-12,4,g.h-h-5)+'px'
}
export function measure(points){
 const dist=[0]
 for(let i=1;i<points.length;i++)dist.push(dist[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 const length=dist.at(-1)
 function at(x){
  let lo=0,hi=dist.length-1
  while(hi>lo+1){const j=(hi+lo)>>1;if(dist[j]<x)lo=j;else hi=j}
  const p=points[lo],q=points[hi],t=clamp((x-dist[lo])/(dist[hi]-dist[lo]||1),0,1)
  return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,q[0]-p[0],q[1]-p[1]]
 }
 return {length,at,points,dist}
}
export function moved(p,v,dist){const q=Math.max(1e-5,Math.hypot(...v));return [p[0]+v[0]*dist/q,p[1]+v[1]*dist/q]}
export function lerp(a,b,f){return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
