import * as T from 'three'
import {D,cell,clamp,mix,climate,pal,temp,delta,zcol} from './data.js'
// A cut through the 0–20°N water volume. Each face has its own actual data grid.
import {waterVertex as vertex,waterFragment as fragment,waterTexture} from './water.js'
function tex(w,h,bytes){
 const result=new T.DataTexture(bytes,w,h,T.RGBAFormat)
 result.needsUpdate=true;result.minFilter=T.LinearFilter;result.magFilter=T.LinearFilter
 return result
}
function bilerp(a,b,c,d,u,v){
 if(a==null||b==null||c==null||d==null){
   const aa=a==null?0:(1-u)*(1-v),bb=b==null?0:u*(1-v),cc=c==null?0:(1-u)*v,dd=d==null?0:u*v
   const sum=aa+bb+cc+dd
   if(sum<.51)return null
   return ((a||0)*aa+(b||0)*bb+(c||0)*cc+(d||0)*dd)/sum
 }
 return mix(mix(a,b,u),mix(c,d,u),v)
}
function wallTexture(vals,levels){
 const w=4*(vals[0].length-1)+1,h=261
 const colors=new Uint8Array(4*w*h),f=pal(temp)
 let k=0
 for(let z=0;z<h;z++){
   while(k<levels.length-2&&z>levels[k+1])k++
   const v=clamp((z-levels[k])/(levels[k+1]-levels[k]),0,1)
   for(let i=0;i<w;i++){
     const j=Math.min(Math.floor(i/4),vals[0].length-2)
     const value=bilerp(vals[k][j],vals[k][j+1],vals[k+1][j],vals[k+1][j+1],i/4-j,v)
     f(value,colors,4*(z*w+i))
   }
 }
 return tex(w,h,colors)
}
function seaTexture(s,an){
 const f=pal(an?delta:temp),w=537,h=81,a=new Uint8Array(w*h*4)
 const vals=an?s.ssta:s.sst
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=140.5+i/4,y=j/4
   const k=cell(Math.floor(x/2)*2,Math.floor(y/2)*2)
   f(bilerp(vals[k],vals[k+1],vals[k+180],vals[k+181],x%2/2,y%2/2),a,4*(j*w+i))
 }
 return tex(w,h,a)
}
function sheetTexture(matrix){
 const f=pal(zcol),w=135,h=21,a=new Uint8Array(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)f(matrix[j][i],a,(j*w+i)*4)
 return tex(w,h,a)
}
function textures(g,d,key=g.s.date){
 if(!g.underwater)g.underwater=new Map()
 if(!g.underwater.has(key)){
   const z=d.section.z
   g.underwater.set(key,[wallTexture(d.section.temp,z),wallTexture(d.sheet.left,z),wallTexture(d.sheet.right,z),seaTexture(d.world,false),seaTexture(d.world,true),sheetTexture(d.sheet.d20)])
 }
 return g.underwater.get(key)
}
// Read the exact 3-D front texture. Both months use identical ranges,
// interpolation and the same 0–260 m scale.
export function sectionImage(g,key){
 const tex=textures(g,g.d.climate[key],key)[0]
 if(!tex.userData.profile){
   const {width,height,data}=tex.image
   const image=document.createElement('canvas')
   image.width=width;image.height=height
   const c=image.getContext('2d'),pixels=c.createImageData(width,height)
   pixels.data.set(data);c.putImageData(pixels,0,0)
   tex.userData.profile=image
 }
 return tex.userData.profile
}
function localCoast(g){
 if(g.coast)return g.coast
 const w=1340,h=200,bytes=new Uint8Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let z=g.d.terrain[(900+j)*3600+(3205+i)%3600]
   bytes[w*j+i]=z>=128?z:0
 }
 const t=new T.DataTexture(bytes,w,h,T.RedFormat)
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true
 return g.coast=t
}
function pane(obj,nx,ny,kind,texture,calc){
 const crd=[],uvs=[],idx=[],ok=[]
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const u=x/nx,v=y/ny,[p,s,t,valid]=calc(u,v,x,y)
   crd.push(...p);uvs.push(s,t);ok.push(valid!==false)
 }
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const a=x+y*(nx+1),b=a+1,c=a+nx+1,d=c+1
  if(ok[a]&&ok[b]&&ok[c])idx.push(a,c,b)
  if(ok[c]&&ok[b]&&ok[d])idx.push(b,c,d)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(crd,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(idx);geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,uniforms:{
   dataField:{value:texture},coast:{value:obj.coast},ripple:{value:obj.ripple},kind:{value:kind},
   peeled:{value:obj.sheet},natural:{value:false},phase:{value:0},side:{value:crd[0]>0?1:0},
   release:{value:1},originRect:{value:new T.Vector4()},originView:{value:new T.Vector3()},
   lift:{value:0},spread:{value:0},cutDepth:{value:1},seaAlpha:{value:1}
 }})
 if(kind===2)mat.transparent=true
 obj.scene.add(new T.Mesh(geo,mat))
}
export function setupVolume(g){
 const {w,h,f}=g,v=g.s.pacific,d=climate(g)
 const narrow=w<700
 const lateral=narrow?clamp(w*.097,37,60):clamp(w*.085,66,220)
 const top=g.short?Math.min(113,Math.max(88,h*.29+11)):narrow?Math.max(105,h*.288):clamp(h*.264,95,310)
 const margin=g.short?Math.min(66,h*.22):narrow?Math.min(135,Math.max(98,h*.245)):clamp(h*.155,77,200)
 // Reserve the larger of the legend heights in both modes. Switching the
 // surface field cannot rescale the underwater projection or its probes.
 let probeRoom=0
 if(!g.short&&w<690)probeRoom=h<355?102:179
 if(g.s.ocean?.detail&&!g.short)probeRoom=w<=738?175:139
 const bottom=Math.max(margin,probeRoom)
 const maxW=w-2*lateral,maxH=Math.max(narrow&&h<355?68:84,h-top-bottom)
 const sx=12,sy=clamp(sx*maxH/maxW*(narrow?.73:.665),1.9,narrow?7.3:3.62),sz=g.short?2.75:narrow?4.4:3.32
 const point=(u,a,z)=>[sx*(u-.5),sy*(.5-z/260),sz*(.5-a)]
 // Orthographic projection with a level east-west axis: the camera cannot invent a longitudinal temperature slope.
 const cam=new T.OrthographicCamera(-w*.5,w*.5,h*.5,-h*.5,.1,150)
 const yaw=v.yaw*D,pitch=v.pitch*D,r=34
 cam.position.set(r*Math.cos(pitch)*Math.sin(yaw),r*Math.sin(pitch),r*Math.cos(pitch)*Math.cos(yaw))
 cam.up.set(0,Math.cos(pitch)*Math.cos(yaw),-Math.sin(pitch)).normalize()
 cam.lookAt(0,0,0);cam.updateMatrixWorld()
 const pt=new T.Vector3()
 const project=(u,a,z)=>{
   pt.set(sx*(u-.5),sy*(.5-z/260),sz*(.5-a)).project(cam)
   return [(pt.x+1)*w/2,(1-pt.y)*h/2]
 }
 const bounds=()=>{
   let left=w*2,right=-w*2,upper=h*2,lower=-h*2
   for(let u of [0,1])for(let a of [0,1])for(let z of [0,260]){
     const [x,y]=project(u,a,z);left=Math.min(left,x);right=Math.max(right,x);upper=Math.min(upper,y);lower=Math.max(lower,y)
   }
   return {left,right,upper,lower}
 }
 const b=bounds()
 cam.zoom=Math.min(maxW/(b.right-b.left),maxH/(b.lower-b.upper))
 cam.updateProjectionMatrix()
 const fit=bounds()
 // Keep the near face travelling with the pointer. Full recentering masks
 // rotation on the western end of the long, narrow slab. Reserve room for
 // depth labels and use the same transform for probes, axes and the 3D mesh.
 const room=Math.max(0,Math.min(lateral*.50,(w-fit.right+fit.left)*.5-Math.min(f*3.6,lateral*.76)))
 const shift=-room*Math.sin(yaw)/Math.sin(38*D)
 const lift=Math.min(margin*.17,f*1.05)*Math.sin((pitch-18*D)*2.1)
 const dx=(w-fit.right-fit.left)/2+shift,dy=top+maxH*.5-(fit.lower+fit.upper)*.5+lift
 cam.projectionMatrix.elements[12]+=dx*2/w;cam.projectionMatrix.elements[13]-=dy*2/h
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 const geomKey=[g.s.date,v.sheet,sy,sz].join('/')
 let vol=g.vol
 if(!vol||vol.key!==geomKey){
   if(vol)vol.scene.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
   vol=g.vol={key:geomKey,scene:new T.Scene(),sheet:v.sheet,coast:localCoast(g),ripple:waterTexture(g)}
   const tex=textures(g,d),depth=d.sheet.d20
   const section=(u,a,frac,i,j)=>{
     const z0=v.sheet?(depth[j][i]??260):0
     const z=mix(z0,260,frac)
     return [point(u,a,z),u,z/260]
   }
   pane(vol,134,1,0,tex[0],(u,v,i)=>section(u,0,v,i,0))
   for(let i=0;i<=1;i++)pane(vol,20,1,1,tex[1+i],(a,b,j)=>{
     const [p,,t]=section(i,a,b,i*134,j)
     return [p,a,t,!v.sheet||depth[j][i*134]!=null]
   })
   if(!v.sheet)pane(vol,268,56,2,tex[g.s.anom?4:3],(u,a)=>[point(u,a,0),u,a])
   else pane(vol,134,20,3,tex[5],(u,a,i,j)=>[point(u,a,depth[j][i]??260),(i+.5)/135,(j+.5)/21,depth[j][i]!=null])
 }
 vol.natural=g.s.ocean?.heat===false
 if(!v.sheet){
   const surface=vol.scene.children.at(-1).material.uniforms
   surface.natural.value=vol.natural
   vol.sea=surface.dataField.value=textures(g,d)[g.s.anom?4:3]
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),-sz/2),hit=new T.Vector3()
 const pick=(x,y)=>{
   ray.setFromCamera(new T.Vector2(x/w*2-1,1-2*y/h),cam)
   if(!ray.ray.intersectPlane(plane,hit))return null
   const u=hit.x/sx+.5,z=(.5-hit.y/sy)*260
   if(u>=0&&u<=1&&z>=-5&&z<=264)return u
   return null
 }
 Object.assign(vol,{project,pick,cam,point,bounds:bounds(),sx,sy,sz})
}
export function renderVolume(g,fx=null){
 const v=g.vol
 for(let k of v.scene.children){
  const u=k.material.uniforms
  u.phase.value=g.t
  k.visible=!fx||u.kind.value===2||fx.depth>0
  u.cutDepth.value=fx?.depth??1
  if(u.kind.value===2){
   u.release.value=fx?.open??1
   u.seaAlpha.value=fx?.seaAlpha??1
   u.lift.value=fx?fx.lift*2/g.h:0
   u.spread.value=fx?fx.spread*2/g.h:0
   if(fx){
    u.originRect.value.fromArray(fx.rect)
    u.originView.value.fromArray(fx.view)
   }
  }
 }
 g.renderer.render(v.scene,v.cam)
}
