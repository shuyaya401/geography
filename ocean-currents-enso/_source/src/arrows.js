// Screen-space glyphs. Color identifies a phenomenon, geometry identifies its direction.
import {clamp,mod,mix,smooth,TAU} from './data.js'
import {path,head,measure,circle} from './draw.js'

function gradient(c,a,b,stops){
 const q=c.createLinearGradient(a[0],a[1],b[0],b[1])
 for(const [t,col] of stops)q.addColorStop(t,col)
 return q
}
export {createRibbons,ribbons} from './currents.js'

// Open sweeping wind traces. The head remains visible when paused.
export function windGlyph(c,a,b,size,t,phase=0,subtle=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],w=Math.hypot(dx,dy)
 if(w<6)return
 const s=Math.min(size,w*.37),width=clamp(s*.185,1.4,4.2)
 c.save();c.translate(...b);c.rotate(Math.atan2(dy,dx))
 const x=-w
 c.lineCap='round';c.lineJoin='round'
 const tail=(q,i)=>{
  const bump=(.5+.18*i)*s
  const u=q*(1-.12*Math.abs(i))
  return [x*(1-u),Math.sin(q*Math.PI*1.22)*bump*(1-q*.58)+i*s*.39*(1-q*.3)]
 }
 for(let i of (subtle?[0,1]:[-1,0,1])){
  const pts=[]
  for(let j=0;j<=26;j++)pts.push(tail(j/26,i))
  if(!i)pts[pts.length-1]=[0,0]
  const accent=gradient(c,[x,0],[0,0],[[0,'#abedff00'],[.24,i?'#80dbf226':'#99e5fd93'],[.7,i?'#85d8efa4':'#d6f6ff'],[1,i?'#c9f7ff58':'#ffffff']])
  if(!i&&subtle)path(c,pts,'#052744aa',width+2.1)
  path(c,pts,accent,i?width*.48:width)
  const k=mod(t*.54+phase+i*.23,1)
  if(k>.075&&k<.95){
    c.save();c.globalAlpha*=Math.sin(Math.PI*k)*.93
    path(c,[tail(k-.075,i),tail(k-.04,i),tail(k,i)],'#ffffff',i?width*.8:width*1.24)
    c.restore()
  }
 }
 c.beginPath();c.moveTo(-s,-s*.51);c.quadraticCurveTo(-s*.55,-s*.19,0,0);c.quadraticCurveTo(-s*.49,s*.16,-s*.93,s*.52)
 if(subtle){c.lineWidth=width+2.75;c.strokeStyle='#052744b8';c.stroke()}
 c.strokeStyle='#e5fbff';c.lineWidth=width;c.stroke()
 c.restore()
}
// A single upward volume symbol for the ONE box mean, centered at 50 m.
export function plume(c,p0,p1,fs,t,value){
 const dx=p1[0]-p0[0],dy=p1[1]-p0[1],len=Math.hypot(dx,dy)
 if(len<8)return
 const s=clamp(Math.min(fs*1.19,len*.47),8,30)
 c.save()
 c.translate(...p1);c.rotate(Math.atan2(dy,dx)+Math.PI*.5)
 const band=c.createLinearGradient(0,len*1.08,0,0)
 band.addColorStop(0,'#46eff300');band.addColorStop(.44,'#1bc6e089');band.addColorStop(1,'#9effffcc')
 const bloom=c.createRadialGradient(0,len*.52,0,0,len*.52,len*.8)
 bloom.addColorStop(0,'#0088a45a');bloom.addColorStop(1,'#0088a400')
 c.fillStyle=bloom;c.fillRect(-len*.8,-len*.28,len*1.6,len*1.6)
 for(let k of [-1,1]){
   c.beginPath();c.moveTo(k*s*1.29,len*1.05)
   c.bezierCurveTo(k*s*.42,len*.87,k*s*.41,len*.64,k*s*.32,s*1.02)
   c.strokeStyle=band;c.lineWidth=s*.115;c.stroke()
 }
 const p=new Path2D()
 p.moveTo(0,0)
 p.quadraticCurveTo(s*.26,s*.5,s*.68,s*.98)
 p.quadraticCurveTo(s*.49,s*.91,s*.216,s*.775)
 p.bezierCurveTo(s*.16,len*.74,s*.23,len*.89,s*.87,len*1.05)
 p.lineTo(-s*.87,len*1.05)
 p.bezierCurveTo(-s*.23,len*.89,-s*.16,len*.74,-s*.216,s*.775)
 p.quadraticCurveTo(-s*.49,s*.91,-s*.68,s*.98)
 p.quadraticCurveTo(-s*.26,s*.5,0,0);p.closePath()
 const body=gradient(c,[0,0],[0,len*1.05],[[0,'#ffffff'],[.27,'#c8ffff'],[.58,'#47e5ee'],[1,'#0bb4e000']])
 c.lineWidth=Math.max(1.5,s*.099);c.strokeStyle=gradient(c,[0,0],[0,len],[[0,'#07517b'],[.58,'#08678ddb'],[1,'#03619900']])
 c.stroke(p);c.fillStyle=body;c.fill(p)
 c.clip(p)
 for(let j=0;j<3;j++){
   const a=mod(t*(.36+value*.49)+j/3,1)
   const y=len*(1-a),x=s*(.18-.18*j)
   path(c,[[x*1.8,y+.17*len],[x,y]],gradient(c,[0,y],[0,y+len*.17],[[0,'#ffffffed'],[1,'#ffffff00']]),s*.075)
 }
 c.restore()
}
// Directional velocity glyphs; tail and head are a continuous silhouette.
export function needle(c,a,b,color,size,contrast=false){
 const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)
 if(l<2)return
 const h=Math.min(l*.59,size),m=h*.15
 c.save();c.translate(...b);c.rotate(Math.atan2(y,x))
 c.beginPath();c.moveTo(0,0);c.lineTo(-h,-h*.4);c.lineTo(-h*.78,-m)
 c.lineTo(-l,0);c.lineTo(-h*.78,m);c.lineTo(-h,h*.4);c.closePath()
 if(contrast){c.strokeStyle=typeof contrast==='string'?contrast:'#06253b99';c.lineWidth=1.9;c.stroke()}
 c.fillStyle=color;c.fill();c.restore()
}
export function compass(c,center,u,v,r){
 const [x,y]=center
 c.save();c.translate(x,y);c.rotate(Math.atan2(v,u))
 path(c,[[-r*.43,0],[0,-r*.083],[0,r*.083]],null,0,[],'#7b8f99')
 path(c,[[r*.84,0],[-r*.045,-r*.108],[0,0]],null,0,[],'#ffe6a7')
 path(c,[[r*.84,0],[-r*.045,r*.108],[0,0]],null,0,[],'#f9a950')
 circle(c,0,0,r*.061,'#143449','#ffd28c',1.9)
 c.restore()
}
