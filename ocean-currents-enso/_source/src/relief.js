import {decodeBinary} from './binary.js'
import * as T from 'three'
import {expand} from './data.js'

// One 2° lookup cell maps to a padded 128px coast tile or a 64px interior
// tile. Entirely oceanic cells take no space in the scalar texture array.
export async function loadFineRelief(){
 let block=document.getElementById('hillshade')?.textContent
 if(import.meta.env.DEV&&!block)block=await (await fetch('./data/relief/shading.b64')).text()
 const [code,...tiles]=block.trim().split(/\s+/)
 const page=new Uint8Array(await expand(code))
 if(page.length!==180*90*4||tiles.length!==16)throw Error('地形索引缺失')
 const m=2048,size=m*m
 const array=new Uint8Array(tiles.length*size)
 // A single scratch canvas keeps full RGBA copies out of the texture cache.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=m
 const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
 for(let z=0;z<tiles.length;z++){
  const raw=decodeBinary(tiles[z])
  const bitmap=await createImageBitmap(new Blob([raw],{type:'image/webp'}))
  if(bitmap.width!==m||bitmap.height!==m)throw Error('局部地形尺寸异常')
  ctx.drawImage(bitmap,0,0)
  bitmap.close()
  const data=ctx.getImageData(0,0,m,m).data
  for(let i=0;i<size;i++)array[z*size+i]=data[i*4]
 }
 canvas.width=canvas.height=1
 const index=new T.DataTexture(page,180,90,T.RGBAFormat,T.UnsignedByteType)
 index.needsUpdate=true
 const atlas=new T.DataArrayTexture(array,m,m,tiles.length)
 atlas.format=T.RedFormat
 atlas.type=T.UnsignedByteType
 atlas.minFilter=atlas.magFilter=T.LinearFilter
 atlas.needsUpdate=true
 function land(lo,la){
  const x=((lo*.5+90)%180+180)%180,y=Math.max(0,Math.min(89.99999,la*.5+45))
  const id=(Math.floor(y)*180+Math.floor(x))*4,layer=page[id+2]-1
  if(layer<0)return false
  const ratio=page[id+3]
  const u=page[id]*64+Math.floor((2+60*(x%1))*ratio)
  const v=page[id+1]*64+Math.floor((2+60*(y%1))*ratio)
  return array[layer*size+v*m+u]>55
 }
 return {index,atlas,land}
}
