import * as T from 'three'
import {clamp,D,mix,mod,TAU,pal,worldTemp,sal,delta,worldSample} from './data.js'
import {worldDate} from './tropics.js'
import {january,july} from './monsoon.js'
const vs=`
varying vec2 st;
varying vec3 ns;
void main(){
 st=uv;
 ns=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fs=`
precision highp float;
uniform sampler2D relief;
uniform sampler2D field,summerField;
uniform float curtain;
uniform vec4 bounds;
uniform vec4 sampleBounds;
uniform vec2 texel;
uniform float spacing;
uniform bool isSphere,hasField,isIndian,showPaths;
uniform float atlasAlpha;
varying vec2 st;
varying vec3 ns;
float level(vec2 p){return texture2D(relief,p).r*255.-127.5;}
// Periodic facet roughness only modulates the sun reflection. The water colour
// below is a visual rendering of measured bathymetry, not a chlorophyll layer.
const vec3 sunDir=vec3(-.36,.69,.78);
float facet(vec2 i){
 i.x=mod(i.x,448.);
 vec3 h=fract(i.xyx*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);
 return fract((h.x+h.y)*h.z);
}
float surfaceRoughness(vec2 p){
 vec2 q=p*vec2(448.,880.);
 vec2 a=floor(q),f=fract(q);
 f=f*f*(3.-2.*f);
 return mix(mix(facet(a),facet(a+vec2(1.,0.)),f.x),
            mix(facet(a+vec2(0.,1.)),facet(a+vec2(1.)),f.x),f.y);
}
vec3 oceanTint(vec2 p,vec2 ll,float z,float slope,float shade2){
 // Undo the square-root depth encoding used by prepare.py.
 float b=clamp((-z-.5)/127.,0.,1.);
 float depth=b*b;
 float lowLat=1.-smoothstep(19.,58.,abs(ll.y));
 vec3 deep=mix(vec3(.035,.117,.190),vec3(.021,.106,.210),lowLat);
 vec3 basin=mix(vec3(.04,.191,.278),vec3(.010,.228,.432),lowLat);
 vec3 shelf=mix(vec3(.085,.267,.353),vec3(.034,.330,.452),lowLat);
 vec3 lagoon=mix(vec3(.157,.387,.428),vec3(.185,.691,.635),lowLat);
 // Use a continuous falloff and two coastal length scales. A neighbouring
 // land texel may influence shelf tint but never the land/water outline.
 vec3 sea=mix(basin,deep,smoothstep(.17,.82,depth));
 float shoal=exp2(-depth*138.);
 float soft=clamp((z-level(p+texel*vec2(5.,2.))+z-level(p-texel*vec2(5.,2.)))/65.,-.7,.7);
 sea=mix(sea,shelf,exp2(-depth*16.)*(.92+.07*soft));
 sea=mix(sea,lagoon,shoal*clamp(.60+.16*soft+.21*lowLat,.30,.92));
 // Soft shading of seamounts and rift zones. Suppress exaggerated shelf edges.
 // Differentiate the unwrapped angles, avoiding a stripe over the date line.
 float grazing=smoothstep(4.,13.,max(fwidth(ll.x),fwidth(ll.y))*10.);
 float bevel=(.177*slope+.184*shade2)*(.18+.82*smoothstep(.02,.31,depth))*(1.-.65*grazing);
 sea*=1.+bevel;
 sea+=vec3(.028,.079,.088)*max(bevel,0.);
 if(isSphere){
   vec3 n=normalize(ns),sun=normalize(sunDir);
   vec3 halfRay=normalize(sun+vec3(0.,0.,1.));
   vec3 v=n-halfRay;
   float across=dot(v.xy,vec2(.89,.46));
   float gloss=dot(v,v)+.71*across*across;
   float halo=exp2(-8.8*gloss),core=exp2(-78.*gloss);
   float fine=1.-smoothstep(.0025,.006,fwidth(ll.y)/180.+fwidth(ll.x)/360.);
   // Several scales of surface roughness broaden the reflection. The fine
   // grain fades as the footprint grows toward the edge of the globe.
   if(gloss<.15){
     float macro=surfaceRoughness(p);
     float micro=surfaceRoughness(vec2(p.x*2.+p.y*.4,p.y*3.4));
     float rough=.96+(macro-.5)*.72+(micro-.5)*.52*fine;
     core*=mix(1.,clamp(rough,.22,1.85),1.-grazing);
   }
   sea+=vec3(.056,.097,.119)*halo+vec3(.182,.211,.218)*core;
 }
 return sea;
}
void main(){
 vec2 ll=bounds.xy+st*bounds.zw;
 vec2 p=vec2(fract(ll.x/360.+.5),ll.y/180.+.5);
 float z=level(p);
 float dx=level(p+vec2(texel.x,0.))-level(p-vec2(texel.x,0.));
 float dy=level(p+vec2(0.,texel.y))-level(p-vec2(0.,texel.y));
 float slope=clamp((dy-dx)/22.,-1.,1.);
 float shade2=clamp((level(p+vec2(-texel.x,texel.y)*3.5)-level(p+vec2(texel.x,-texel.y)*3.5))/37.,-.9,.9);
 float r=clamp(-z/126.,0.,1.);
 float a=clamp(z/126.,0.,1.);
 float coast=1.-smoothstep(0.,1.0+0.75*fwidth(z),abs(z));
 bool natural=!hasField&&!isIndian;
 vec3 water;
 if(natural)water=oceanTint(p,ll,z,slope,shade2);
 else{
   water=mix(vec3(.071,.335,.412),vec3(.03,.165,.276),smoothstep(.05,.61,r));
   water=mix(water,vec3(.012,.07,.162),smoothstep(.59,.98,r));
   water*=1.+.28*slope+.19*shade2;
   water+=vec3(.012,.037,.046)*max(0.,slope);
 }
 vec3 land=mix(vec3(.33,.50,.51),vec3(.53,.618,.557),smoothstep(.15,.42,a));
 land=mix(land,vec3(.82,.84,.777),smoothstep(.48,.92,a));
 land=mix(land,vec3(.74,.80,.8),smoothstep(62.,80.,abs(ll.y))*.87);
 land=land*(1.+.34*slope+.21*shade2);
 if(hasField){
   vec2 q=(ll-sampleBounds.xy)/sampleBounds.zw;
   if(!isIndian)q.x=fract(q.x);
   vec4 c=isIndian&&st.x>curtain?texture2D(summerField,q):texture2D(field,q);
   if(c.a>.01){water=mix(water,c.rgb/max(c.a,.01),smoothstep(.1,.72,c.a)*.91);water*=1.+.068*slope;}
   if(!isIndian){
    land=mix(vec3(.25,.33,.36),land,.55);
    if(showPaths) water=mix(water,vec3(.12,.21,.28),.215);
   }
 }
 float landPerc=smoothstep(-.4,.4,z);
 if(natural){
   // A bounded transition at the same zero crossing smooths distant coasts.
   float aa=clamp(.09*fwidth(z),.4,2.2);
   landPerc=smoothstep(-aa,aa,z);
 }
 vec3 col=mix(water,land,landPerc);
 col+=(natural?vec3(.014,.033,.038):vec3(.082,.158,.168))*coast;
 vec2 grid=abs(fract(ll/spacing-.5)-.5)/(fwidth(ll/spacing)+.000001);
 float gr=1.-min(1.,min(grid.x,grid.y));
 float fr=isSphere?smoothstep(.1,.4,ns.z):1.;
 float gridAlpha=natural?mix(.124,.078,landPerc):.21-.12*landPerc;
 col=mix(col,vec3(.72,.89,.94),gr*gridAlpha*fr);
 if(isSphere&&natural){
   vec3 n=normalize(ns);
   float mu=clamp(n.z,0.,1.);
   float day=clamp(dot(n,normalize(sunDir)),0.,1.);
   float exposure=.75+.334*day-.094*(1.-mu);
   col*=exposure;
   // A thin daylight scattering layer increases smoothly toward the limb.
   float ray=1./sqrt(mu*mu+.012)-.994;
   float haze=1.-exp(-.128*ray);
   vec3 sky=mix(vec3(.112,.347,.536),vec3(.369,.723,.904),.29+.71*day);
   col=mix(col,sky,haze);
   col+=vec3(.162,.228,.265)*pow(1.-mu,8.);
 }else if(isSphere){
   vec3 n=normalize(ns);
   float edge=1.-max(0.,n.z);
   float sh=clamp(dot(n,normalize(vec3(-.42,.63,.96))),0.,1.);
   col*=(.78+.29*sh-.16*edge);
   col+=vec3(.014,.056,.084)*pow(edge,1.8);
   col=mix(col,vec3(.36,.84,1.),.57*pow(edge,4.5));
   col+=vec3(.19,.29,.33)*pow(edge,13.);
 }
 gl_FragColor=vec4(col*atlasAlpha,atlasAlpha);
}`
function mapdata(array,w,h,format=T.RGBAFormat){
 const t=new T.DataTexture(array,w,h,format,T.UnsignedByteType)
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true
 return t
}
function globalField(g){
 const vals=worldSample(g).world[g.s.anom?'ssta':'sst']
 const f=pal(g.s.anom?delta:worldTemp),out=new Uint8Array(180*89*4)
 for(let k=0;k<vals.length;k++)f(vals[k],out,k*4)
 const t=mapdata(out,180,89)
 return {t,b:new T.Vector4(-1,-89,360,178)}
}
function localField(g,key){
 const {lon,lat,sal:v}=g.d.indian[key].indian
 const w=lon.length,h=lat.length,out=new Uint8Array(w*h*4),f=pal(sal)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)f(v[j][i],out,(j*w+i)*4)
 const t=mapdata(out,w,h);t.wrapS=T.ClampToEdgeWrapping
 const dx=lon[1]-lon[0],dy=lat[1]-lat[0]
 return {t,b:new T.Vector4(lon[0]-dx/2,lat[0]-dy/2,dx*w,dy*h)}
}
function init(g){
 const relief=mapdata(g.d.terrain,3600,1800,T.RedFormat)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,15)
 const u={relief:{value:relief},texel:{value:new T.Vector2(1/3600,1/1800)},field:{value:relief},bounds:{value:new T.Vector4()},sampleBounds:{value:new T.Vector4()},spacing:{value:30},isSphere:{value:true},hasField:{value:false},isIndian:{value:false}}
 u.curtain={value:2}
 u.summerField={value:relief}
 u.showPaths={value:false}
 u.atlasAlpha={value:1}
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs})
 const sphere=new T.Mesh(new T.SphereGeometry(1,180,110),mat)
 const flat=new T.Mesh(new T.PlaneGeometry(1,1),mat)
 scene.add(sphere,flat)
 return {u,cam,scene,sphere,flat,textures:new Map()}
}
export function reliefMap(g){return (g.atlas??=init(g)).u.relief.value}
export function surface(g,proj,alpha=1){
 const map=g.atlas??=init(g)
 const {u,cam,scene,sphere,flat,textures}=map
 u.atlasAlpha.value=alpha
 const {lo,la,r,cx,cy,rect,regional,globe}=proj
 const show=regional?g.s.indian.salt:g.s.ocean.heat
 u.isSphere.value=sphere.visible=globe;flat.visible=!globe
 u.isIndian.value=regional;u.spacing.value=regional?5:30
 u.hasField.value=show
 u.showPaths.value=g.s.ocean.paths
 if(show){
  const split=regional&&g.s.indian.seasons
  const k=regional?(split?january:g.s.indian.month):worldDate(g.s)+String(g.s.anom)
  if(!textures.has(k))textures.set(k,regional?localField(g,k):globalField(g))
  u.curtain.value=split?g.s.indian.split:2
  if(split){
   if(!textures.has(july))textures.set(july,localField(g,july))
   u.summerField.value=textures.get(july).t
  }
  const {b,t}=textures.get(k)
  u.field.value=t;u.sampleBounds.value=b
 }
 const p=globe?r:1
 cam.left=-cx/p;cam.right=(g.w-cx)/p;cam.top=cy/p;cam.bottom=-(g.h-cy)/p
 cam.near=.01;cam.far=20
 if(globe){
  u.bounds.value.set(-180,-90,360,180)
  cam.position.set(Math.cos(lo*D)*Math.cos(la*D),Math.sin(la*D),-Math.sin(lo*D)*Math.cos(la*D)).multiplyScalar(4)
 }else{
  u.bounds.value.set(...(regional?[40,-8,43,33]:[proj.west,-90,360,180]))
  flat.scale.set(rect.w,rect.h,1);cam.position.set(0,0,4)
 }
 cam.up.set(0,1,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 g.renderer.render(scene,cam)
}
// Screen projection matches the GPU's right-handed globe, including mouse picking.
export function projection(g){
 const v=g.s.ocean,{w,h,f}=g
 const regional=g.s.scene==='indian',globe=!regional&&!v.flat
 const lo=v.lon,la=v.lat,co=Math.cos(la*D),si=Math.sin(la*D),mobile=w<760
 const short=h<380&&w>=476
 const top=short?(globe?6:52):mobile?82:(globe?f*.72:Math.max(f*6.3,94))
 const btm=short?(globe?12:43):mobile?72:(globe?f*1.54:Math.max(54,f*3.65))
 let cx=w/2,cy=(h+top-btm)/2
 const r=Math.max(32,Math.min(w*(mobile?.462:.365),(h-top-btm)*.485)*v.zoom)
 let mw=0,mh=0
 if(regional){
   const narrow=w<860&&!short
   mw=Math.min(w*(narrow?.83:.571),Math.max(120,h-(narrow?222:56))*43/33)
   mh=mw*33/43
   cy=narrow?(h+90-110)/2:h*.485
 }else{mw=Math.min(w*(mobile?.945:.915),Math.max(140,h-top-btm)*2);mh=mw/2}
 const west=regional||globe?20:20+360*((v.fx??.5)-.5)
 const paper={cx,cy,width:mw,height:mh,fx:v.fx??.5,fy:v.fy??.5}
 if(!globe&&!regional){
  const scale=v.mapScale??1
  mw*=scale;mh*=scale
  cy+=(.5-paper.fy)*mh
 }
 const rect={x:cx-mw/2,y:cy-mh/2,w:mw,h:mh}
 function pt(x,y){
  if(!globe){
   if(regional)return [rect.x+(x-40)/43*mw,rect.y+(25-y)/33*mh,1]
   return [rect.x+mod(x-west,360)/360*mw,rect.y+(90-y)/180*mh,1]
  }
  const dx=(x-lo)*D,v=Math.cos(y*D),b=Math.sin(y*D),z=v*Math.cos(dx)
  return [cx+r*v*Math.sin(dx),cy-r*(b*co-z*si),b*si+z*co]
 }
 function inv(x,y){
  if(!globe){
   let a=(x-rect.x)/mw,b=(y-rect.y)/mh
   if(a<0||a>1||b<0||b>1)return null
   return regional?[40+a*43,25-b*33]:[mod(west+a*360,360),90-b*180]
  }
  const u=(x-cx)/r,v=(cy-y)/r,m=1-u*u-v*v
  if(m<0)return null
  const z=Math.sqrt(m)
  return [mod(lo+Math.atan2(u,co*z-si*v)/D,360),Math.asin(clamp(si*z+co*v,-1,1))/D]
 }
 return {lo,la,zoom:v.zoom,r,cx,cy,rect,west,paper,regional,globe,pt,inv}
}
export function frame(g,p){
 const {c,f}=g,{cx,cy,r,rect:b}=p
 if(p.globe){
  if(!g.s.ocean.heat){
   const h=c.createRadialGradient(cx,cy,r*.997,cx,cy,r*1.105)
   h.addColorStop(0,'#80cfff00');h.addColorStop(.038,'#7bcbff65');h.addColorStop(.17,'#4ba6f435')
   h.addColorStop(.5,'#2483db0e');h.addColorStop(1,'#2078be00')
   c.fillStyle=h;c.fillRect(cx-1.105*r,cy-1.105*r,2.21*r,2.21*r)
   const rim=c.createLinearGradient(cx-r*.75,cy-r*.66,cx+r*.75,cy+r*.66)
   rim.addColorStop(0,'#c5eaff9c');rim.addColorStop(1,'#69b8e24e')
   c.strokeStyle=rim;c.lineWidth=1.05;c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke()
   return
  }
  let h=c.createRadialGradient(cx,cy,r*.995,cx,cy,r*1.16)
  h.addColorStop(0,'#72daff00');h.addColorStop(.032,'#72daff70');h.addColorStop(.14,'#42a6ea30');h.addColorStop(.55,'#218ded0b');h.addColorStop(1,'#328eb900')
  c.fillStyle=h;c.fillRect(cx-1.16*r,cy-1.16*r,2.32*r,2.32*r)
  c.strokeStyle='#97daff91';c.lineWidth=1.15;c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke()
 }else{
  c.strokeStyle='#7ac4cf64';c.lineWidth=1;c.strokeRect(b.x,b.y,b.w,b.h)
 }
}
