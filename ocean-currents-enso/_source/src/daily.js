import {packedHeatRows,packedVelocityRows} from './daily-codec.js'
// Daily GLORYS12 grids are independent of the GODAS monthly textures.
// Split at Greenwich, pad both sides of each half with its geographic neighbour,
// and stack the halves. This retains native samples on 4096-pixel GPUs.
const nx=4320,ny=2041,half=nx/2,stride=half+2,plane=nx*ny
export const texWidth=stride,texHeight=ny*2

// The scalar packet is a separate little-endian zigzag delta stream.
// Keep tenths for probes and send a normalized 8-bit copy to the colour shader.
function *heatRows(bytes){
 if(bytes.length!==2*plane)return yield* packedHeatRows(bytes)
 const heat=new Uint16Array(plane)
 for(let j=0;j<ny;j++){
  let q=0
  for(let k=j*nx;k<(j+1)*nx;k++){
   const delta=bytes[k]|bytes[k+plane]<<8
   heat[k]=q+=(delta>>>1)^-(delta&1)
  }
  if(j%80===79)yield
 }
 return heat
}
function *velocityRows(bytes,heat){
 if(bytes.length!==2*plane)return yield* packedVelocityRows(bytes,heat)
 const rgba=new Uint8Array(texWidth*texHeight*4)
 for(let j=0;j<ny;j++){
   const base=j*nx,left=j*stride*4,right=(j+ny)*stride*4
   let u=0,v=0
   for(let i=0;i<nx;i++){
     const k=base+i
     u=(u+bytes[k])&255;v=(v+bytes[k+plane])&255
     const d=i<half?left+(i+1)*4:right+(i-half+1)*4
     rgba[d]=u;rgba[d+1]=v;rgba[d+2]=u&&v?255:0;rgba[d+3]=heat?Math.round(heat[k]*2/3):255
   }
   rgba.copyWithin(left,right+half*4,right+half*4+4)
   rgba.copyWithin(left+(half+1)*4,right+4,right+8)
   rgba.copyWithin(right,left+half*4,left+half*4+4)
   rgba.copyWithin(right+(half+1)*4,left+4,left+8)
   if(j%64===63)yield
 }
 return rgba
}
// The tests and the asynchronous UI use exactly the same codec. In the UI
// give input events a chance to run midway through a multi-million cell grid.
function finish(it){
 let item=it.next()
 while(!item.done)item=it.next()
 return item.value
}
export const unpackHeat=bytes=>finish(heatRows(bytes))
export const unpackDay=(bytes,heat=null)=>finish(velocityRows(bytes,heat))
const rest=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
async function unpack(it,active){
 let start=performance.now()
 for(let item=it.next();;item=it.next()){
   if(!active())return null
   if(item.done)return item.value
   if(performance.now()-start>=7){await rest();start=performance.now()}
 }
}
export async function prepareDaily(bytes,temps,active){
 const heat=await unpack(heatRows(temps),active)
 if(!heat)return null
 const data=await unpack(velocityRows(bytes,heat),active)
 return data?{data,heat}:null
}
const decode=q=>{const n=(q-128)/127;return 3*n*Math.abs(n)}
export function sampleDay(rgba,lo,la,heat=null){
 if(!rgba||!Number.isFinite(lo)||!Number.isFinite(la)||la< -80||la>90)return null
 const i=((Math.round((lo+180)*12)%nx)+nx)%nx,j=Math.round((la+80)*12)
 const pos=4*((j+(i>=half?ny:0))*stride+(i%half)+1)
 if(!rgba[pos+2])return null
 const u=decode(rgba[pos]),v=decode(rgba[pos+1])
 const speed=Math.hypot(u,v)
 // Bearing is the direction towards which the current flows.
 const bearing=speed<.005?null:(Math.atan2(u,v)*180/Math.PI+360)%360
 const temperature=heat?(heat[j*nx+i]-31)/10:null
 return {lo:i/12-180,la:j/12-80,u,v,speed,bearing,temperature}
}
export const compass=a=>a==null?'近静止':['北','东北','东','东南','南','西南','西','西北'][Math.round(a/45)%8]

export const thermalScale=[[-3,'#33235d'],[0,'#2a3978'],[5,'#1d66a3'],[10,'#1585ad'],[15,'#198f91'],[19,'#60aa83'],[22,'#b3b15f'],[25,'#e29840'],[28,'#e06b37'],[31,'#c94143'],[34,'#96203f']]
