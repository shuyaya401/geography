// Offline globe view. Directions use the supplied east/north velocity grid.
// The visual clock is compressed; it does not extrapolate real parcel travel.
import * as T from 'three'
import {thermalScale} from './daily.js'
import {pal} from './data.js'

// Display-referred RGB, 0..1. Override individual settings with flags.style.
export const STREAM_STYLE={
 ocean:[.019,.064,.142],       // Deep water
 calm:[.055,.409,.896],        // Slower strands
 swift:[.136,.646,.950],       // Faster bundles
 jade:[.916,.995,.955],        // Peak highlight
 frequency:1.08,                // Higher values make narrower strands
 contrast:1.81,                // Hairline contrast
 light:.995,                    // Main current exposure
 pearl:.915,                   // Bright bundle gain
 sparkle:.68,                  // Sparse travelling crests
 halo:.78                      // Atmospheric rim
}

const vertexShader=`precision highp float;
in vec3 position;
void main(){gl_Position=vec4(position,1.);}`

// Forward/backward midpoint integration in geographic coordinates. Three scales
// share a travel-time integral. Distinct incommensurate phases prevent a
// common pulse cycle. The noise stays on Earth through drag and zoom.
const trace=`precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uv,land,grain,pages,palette;
uniform highp sampler2DArray relief;
uniform bool detailed,thermal;
uniform vec2 frameSize,cssSize,center;
uniform vec3 planet;
uniform float zoom,frequency,halo;
uniform vec3 ocean;
const float PI=3.1415926535;
layout(location=0) out vec4 map;
float h(vec2 q){return texture(land,q).r;}
layout(location=1) out vec4 inkField;
layout(location=2) out vec4 layers;
const int N=46;
// g is measured in turns, one full circle per unit. The source stores
// western and eastern halves in vertically stacked strips with one-cell gutters.
vec4 rawField(vec2 g){
 float x=mod((g.x+.5)*4320.,4320.);
 float j=(g.y*360.+80.)*12.;
 if(j<0.||j>2040.)return vec4(0.);
 float halfIndex=step(2160.,x);
 vec2 index=(vec2(x-2160.*halfIndex+1.5,j+2041.*halfIndex+.5))/vec2(2162.,4082.);
 return textureLod(uv,index,0.);
}
vec2 velocity(vec3 e){
 if(e.b<.05)return vec2(0.);
 vec2 z=(e.rg*255./max(e.b,.01)-128.)/127.;
 return 3.*z*abs(z);
}
vec2 U(vec2 g){return velocity(rawField(g).rgb);}
// Each page has an overlap on all four edges; unwrap geographic longitude
// before calculating the tile ID so 180° remains seamless.
float shadeAt(vec2 geo){
 vec2 cell=vec2(fract(geo.x),clamp(geo.y,.0,.999999))*vec2(180.,90.);
 vec4 q=floor(texelFetch(pages,ivec2(cell),0)*255.+.5);
 if(q.z<.5)return .0;
 vec2 xy=(64.*q.xy+q.w*(2.+60.*fract(cell)))/2048.;
 return textureLod(relief,vec3(xy,q.z-1.),0.).r;
}
vec2 noise(vec2 g,vec3 weight){
 vec2 p=g*weight.x;
 vec2 a=textureLod(grain,p,0.).rg-vec2(.5,1./7.);
 vec2 b=textureLod(grain,p*2.,0.).rg-vec2(.5,1./7.);
 vec2 fineWeight=normalize(vec2(weight.y*.74,weight.z));
 return vec2(a.x*weight.y+b.x*weight.z,1.21*(a.y*fineWeight.x+b.y*fineWeight.y));
}
vec2 phasePair(float t){return vec2(cos(t),sin(t));}
vec2 direction(vec2 g,vec2 v){
 return normalize(v)*vec2(1./max(.13,cos(g.y*2.*PI)),1.);
}
vec4 kernel(vec2 g,vec2 start,float density){
 float oct=max(0.,log2(density*frequency/1024.));
 float f=exp2(floor(oct)),blend=smoothstep(.0,1.,fract(oct));
 vec3 w=vec3(f,normalize(vec2(1.-blend,blend)));
 vec2 initial=noise(g,w);
 vec3 total=initial.x*vec3(1.,1.,0.);
 vec4 extra=vec4(initial.y,0.,initial.y*.8+initial.x*.6,0.);
 float sum=1.,curl=0.,delta=.79/density;
 for(int side=0;side<2;side++){
  vec2 p=g,v=start;
  float phase=0.,signD=side==0?1.:-1.;
  for(int i=1;i<=N;i++){
   vec2 k=direction(p,v);
   vec2 mid=p+signD*delta*k*.5;
   vec2 m=U(mid);
   if(dot(m,m)<.00005||dot(v,m)<0.)break;
   vec2 km=direction(mid,m);
   curl+=signD*(k.x*km.y-k.y*km.x)*cos(p.y*2.*PI);
   p+=signD*delta*km;
   v=U(p);
   float mag=length(v);
   if(mag<.008)break;
   float rate=clamp(pow(mag*1.62,.68),.03,1.56);
   phase+=signD*4.9637/(8.5+rate*38.);
   float a=1.-float(i)/float(N+1);
   a=a*(2.-a);
   vec2 n=noise(p,w);
   total+=a*n.x*vec3(1.,phasePair(phase*.618034));
   extra.xy+=a*n.y*phasePair(phase);
   extra.zw+=a*(n.y*.8+n.x*.6)*phasePair(phase*1.73413);
   sum+=a*a;
  }
 }
 float gain=2.72/sqrt(sum);
 layers=.5+extra*gain*.145;
 total*=gain;
 return vec4(.5+total*.145,smoothstep(.18,1.5,abs(curl)));
}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 sky(vec2 pix,float d){
 vec2 tile=pix/29.;
 vec2 cell=floor(tile),c=fract(tile);
 float id=hash(cell+59.83);
 vec2 s=vec2(hash(cell+137.),hash(cell-44.))*.82+.09;
 float r=length(c-s)*29.;
 float sigma=.42+.47*pow(id,12.);
 float amp=.11+.49*pow(id,24.);
 float stars=step(.79,id)*amp*exp(-r*r/(sigma*sigma));
 float edge=(d-1.)*planet.z;
 float haze=halo*(.20*exp(-edge/9.)+.029*exp(-edge/48.)+.36*exp(-edge/1.2));
 vec3 base=vec3(.005,.020,.049)+vec3(.002,.012,.026)*smoothstep(0.,1.,pix.y/cssSize.y);
 return base+vec3(.69,.83,1.)*stars+vec3(.27,.64,1.)*haze;
}
void main(){
 inkField=vec4(.5,.5,.5,0.);
 layers=vec4(.5);
 vec2 pix=gl_FragCoord.xy/frameSize*cssSize;
 vec2 xy=(pix-planet.xy)/planet.z;
 float d=length(xy);
 if(d>=1.){
  map=vec4(sky(pix,d),0.);
  return;
 }
 float z=sqrt(max(0.,1.-dot(xy,xy)));
 float y=xy.y*cos(center.y)+z*sin(center.y);
 float l=z*cos(center.y)-xy.y*sin(center.y);
 vec2 geo=vec2((atan(xy.x,l)+center.x)/(2.*PI),asin(clamp(y,-1.,1.))/PI);
 float density=planet.z*2.*PI;
 vec2 uvLand=geo+vec2(.5);
 float e=h(uvLand);
 vec2 a=vec2(1./3600.,0.),b=vec2(0.,1./1800.);
 float slope=clamp((h(uvLand-a)-h(uvLand+a)+h(uvLand+b)-h(uvLand-b))*2.1,-.26,.26);
 float solar=.75+.25*clamp(dot(vec3(xy,z),normalize(vec3(-.36,.4,.85))),0.,1.);
 float haze=pow(1.-z,3.);
 vec3 rim=halo*(vec3(.087,.28,.49)*haze+vec3(.16,.34,.48)*exp((d-1.)*planet.z/.95));
 float blend=detailed?smoothstep(330.,1550.,planet.z):0.;
 float rock=blend>.0?shadeAt(uvLand):.0;
 bool landHere=(blend>.18)?rock>.216:e>=.5;
 if(landHere){
  float elevation=clamp(2.*e-1.,.0,1.);
  float detail=mix(slope*.78,(rock-.555)*.89,blend);
  vec3 terrain=mix(vec3(.205,.321,.322),vec3(.47,.514,.425),smoothstep(.10,.57,elevation));
  terrain=mix(terrain,vec3(.70,.73,.68),smoothstep(.57,.93,elevation));
  terrain=mix(terrain,vec3(.65,.76,.80),smoothstep(61.,81.,abs(geo.y*180.))*.84);
  terrain=terrain*(1.+detail*1.53)+vec3(max(detail,0.)*.24);
  if(thermal)terrain=mix(terrain,vec3(.109,.159,.188),.49);
  map=vec4(terrain*solar+rim,0.);return;
 }
 vec2 g=geo*vec2(1.,.5);
 vec4 raw=rawField(g);
 vec2 speed=velocity(raw.rgb);
 float mag=length(speed);
 float conf=smoothstep(.007,.035,mag)*smoothstep(.04,.50,z);
 vec3 water=mix(ocean,vec3(.034,.142,.232),e*e*3.2)+vec3(.15,.55,.78)*slope*.13;
 water+=vec3(.008,.040,.099)*smoothstep(.025,.45,mag)*conf;
 if(thermal){
  float temperature=(raw.a*255./max(raw.b,.01))*.15-3.1;
  vec3 temp=textureLod(palette,vec2(clamp((temperature+3.)/37.,0.,1.),.5),0.).rgb;
  water=mix(vec3(.084,.14,.20),temp,smoothstep(.06,.7,raw.b));
  solar=mix(.94,1.,solar);
 }
 map=vec4(water*solar+rim*.87,sqrt(min(1.,mag/1.42)));
 if(conf>.01){
  vec4 k=kernel(g,speed,density);
  float spin=k.a*smoothstep(1.2,3.8,zoom);
  inkField=vec4(k.rgb,conf*(.82+.18*spin));
 }
}`
const display=`precision highp float;
precision highp sampler2D;
uniform vec2 screen;
uniform sampler2D earth,ink,fine;
uniform float clock;
uniform bool thermal;
uniform vec3 calm,swift,jade;
uniform vec4 finish;
layout(location=0) out vec4 outColor;
float travel(vec2 v,float t){return dot(v,vec2(cos(t),-sin(t)));}
void main(){
 vec2 p=gl_FragCoord.xy/screen;
 vec4 sea=texture(earth,p),x=texture(ink,p);
 vec3 base=sea.rgb;
 if(x.a<.01){outColor=vec4(base,1.);return;}
 float speed=1.42*sea.a*sea.a;
 float flow=smoothstep(.035,.64,speed);
 float strength=pow(clamp(speed/.85,0.,1.),.92);
 vec3 z=(x.rgb-.5)/.145;
 vec4 y=(texture(fine,p)-.5)/.145;
 float phase=clock*4.08;
 float broad=travel(z.yz,phase*.618034-.43);
 float body=travel(y.xy,phase);
 float crest=travel(y.zw,phase*1.73413+.64);
 float wash=.41*z.x+.65*broad+.90*body+.45*crest;
 float filament=pow(max(0.,.48+wash),finish.x);
 float power=finish.y*x.a*(.11+.87*strength)*(.125+.84*filament);
 vec3 dye=mix(calm,swift,smoothstep(.05,.56,speed));
 vec3 luminous=1.-exp(-power*dye*1.43);
 float white=1.-exp(-max(0.,power-.75)*finish.z);
 vec3 color=mix(base+(1.-base)*luminous,jade,white*(.42+.58*flow));
 // A narrow maximum of the short travelling wave, never a random time flash.
 float amp=length(y.zw);
 // The bright head arrives first at a sample; the remaining phase is
 // biased to the upstream side. This also exposes direction when paused.
 float c=clamp(crest/max(.001,amp),-1.,1.);
 float s=travel(y.zw,phase*1.73413+.64-1.5707963)/max(amp,.001);
 float tip=pow(max(c,.0),24.);
 float tail=pow(max(.0,.58+.42*c),2.0)*smoothstep(.0,.28,s);
 float glint=smoothstep(1.02,1.96,amp)*(tip+.52*tail);
 if(thermal){
  float stream=1.-exp(-.33*x.a*filament*(.32+.80*strength));
  color=mix(base,vec3(.987,.997,1.),stream);
 }
 color=mix(color,jade,clamp(glint*finish.w*x.a*(.39+.61*flow),0.,1.));
 outColor=vec4(color,1.);
}`

function noiseTexture(){
 let seed=18283721
 const pixels=new Uint8Array(1024*1024*2)
 for(let k=0;k<pixels.length;k+=2){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  pixels[k]=seed>>>24
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  pixels[k+1]=Math.round(255*(seed/4294967296)**6)
 }
 const t=new T.DataTexture(pixels,1024,1024,T.RGFormat,T.UnsignedByteType)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.minFilter=t.magFilter=T.LinearFilter
 t.needsUpdate=true
 return t
}

// terrainTexture: existing 3600x1800 atlas relief, red channel, first row south.
// texture: normalized RGBA8 2162x4082; packed U,V,valid,A, with seam gutters.
// p: {cx,cy,r,lon,lat,w,h} in CSS pixels / degrees. t: simulation seconds.
// Textures supplied to this module belong to the caller.
export function createStreamPass(renderer,terrainTexture){
 const screen=new T.Vector2(),frameSize=new T.Vector2(),cssSize=new T.Vector2()
 const center=new T.Vector2(),planet=new T.Vector3(),grain=noiseTexture()
 const target=new T.WebGLRenderTarget(1,1,{count:3,depthBuffer:false,stencilBuffer:false,generateMipmaps:false})
 const camera=new T.Camera(),scene=new T.Scene(),geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const make=(fragmentShader,items)=>new T.RawShaderMaterial({
  glslVersion:T.GLSL3,vertexShader,fragmentShader,
  uniforms:Object.fromEntries(Object.entries(items).map(([name,value])=>[name,{value}])),
  depthTest:false,depthWrite:false,toneMapped:false
 })
 const lut=new Uint8Array(1024*4),color=pal(thermalScale)
 for(let k=0;k<1024;k++)color(-3+37*k/1023,lut,k*4)
 const palette=new T.DataTexture(lut,1024,1,T.RGBAFormat,T.UnsignedByteType)
 palette.minFilter=palette.magFilter=T.LinearFilter
 palette.needsUpdate=true
 const bake=make(trace,{land:terrainTexture,pages:null,relief:null,detailed:false,palette,thermal:false,grain,uv:null,cssSize,frameSize,center,planet,zoom:1,ocean:new T.Vector3(),frequency:.93,halo:.78})
 const paintColor=make(display,{screen,clock:0,thermal:false,earth:target.textures[0],ink:target.textures[1],fine:target.textures[2],calm:new T.Vector3(),swift:new T.Vector3(),jade:new T.Vector3(),finish:new T.Vector4()})
 const triangle=new T.Mesh(geometry,bake)
 triangle.frustumCulled=false
 scene.add(triangle)
 let stamp=''
 const invalidate=()=>{stamp=''}
 renderer.domElement.addEventListener('webglcontextrestored',invalidate)
 function paint(p,texture,t=0,flags={}){
  const {w,h,lon,lat,r,cx,cy}=p
  if(!w||!h||r<=0||!texture)return
  renderer.getDrawingBufferSize(screen)
  // A stable supersampling footprint avoids a sharpness jump at pointer-up.
  // Optional pixelBudget / quality let a host lower cost on integrated GPUs.
  const scale=Math.min(flags.quality??2,Math.sqrt((flags.pixelBudget??3_200_000)/(w*h)))
  const fw=Math.max(1,Math.round(w*scale)),fh=Math.max(1,Math.round(h*scale))
  const look=flags.style?{...STREAM_STYLE,...flags.style}:STREAM_STYLE
  const key=[flags.thermal,!!flags.terrain,...look.ocean,look.frequency,look.halo,fw,fh,w,h,lon,lat,r,cx,cy,texture.id,texture.version,terrainTexture.version].join('/')
  const old=renderer.getRenderTarget()
  try{
   if(stamp!==key){
    target.setSize(fw,fh)
    frameSize.set(fw,fh);cssSize.set(w,h)
    center.set(lon*Math.PI/180,lat*Math.PI/180)
    planet.set(cx,h-cy,r)
    bake.uniforms.ocean.value.fromArray(look.ocean)
    bake.uniforms.frequency.value=look.frequency
    bake.uniforms.halo.value=look.halo
    bake.uniforms.uv.value=texture
    bake.uniforms.thermal.value=!!flags.thermal
    bake.uniforms.detailed.value=!!flags.terrain
    bake.uniforms.pages.value=flags.terrain?.index??null
    bake.uniforms.relief.value=flags.terrain?.atlas??null
    bake.uniforms.zoom.value=r/(.473*Math.min(w,h))
    renderer.setRenderTarget(target)
    triangle.material=bake
    renderer.render(scene,camera)
    stamp=key
   }
   renderer.setRenderTarget(null)
   const u=paintColor.uniforms
   u.clock.value=t;u.thermal.value=!!flags.thermal
   u.calm.value.fromArray(look.calm);u.swift.value.fromArray(look.swift);u.jade.value.fromArray(look.jade)
   u.finish.value.set(look.contrast,look.light,look.pearl,look.sparkle)
   triangle.material=paintColor
   renderer.render(scene,camera)
  }finally{renderer.setRenderTarget(old)}
 }
 // The inactive view needs neither the three baked colour attachments nor
 // their frame buffer. Re-entering bakes at the original sampling density.
 function releaseFrame(){
  if(!stamp)return
  invalidate()
  target.dispose()
 }
 function dispose(){
  renderer.domElement.removeEventListener('webglcontextrestored',invalidate)
  for(const item of [target,bake,paintColor,geometry,grain,palette])item.dispose()
 }
 return {paint,releaseFrame,dispose}
}
