import * as T from 'three'
import {seeded} from './data.js'

// A periodic spectrum of short wind waves. Store two slopes, height and
// curvature together, with mipmaps for shallow viewing angles and phones.
export function waterTexture(g){
 if(g.ripple)return g.ripple
 const n=256,N=n*n,random=seeded(17425),tau=2*Math.PI
 const height=new Float32Array(N),out=new Uint8Array(N*4)
 const sine=Float32Array.from({length:n},(_,i)=>Math.sin(i*tau/n))
 for(let k=0;k<65;k++){
   const freq=3+Math.pow(random(),1.65)*46
   const dir=(random()-.5)*1.46+(k%4===0?1.21:0)
   const a=Math.round(freq*Math.sin(dir)),b=Math.round(freq*Math.cos(dir)),origin=Math.floor(n*random())
   const strength=(.55+.45*random())/Math.pow(freq,1.18)
   for(let y=0,i=0;y<n;y++){
    let phase=origin+y*b
    for(let x=0;x<n;x++,phase+=a)height[i++]+=sine[phase&255]*strength
   }
 }
 const fields=[new Float32Array(N),new Float32Array(N),height,new Float32Array(N)]
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
   const l=height[(x+255&255)+y*n],r=height[(x+1&255)+y*n]
   const t=height[(i-n+N)%N],b=height[(i+n)%N]
   fields[0][i]=r-l;fields[1][i]=b-t
   fields[3][i]=4*height[i]-l-r-t-b
 }
 for(let j=0;j<4;j++){
   const data=fields[j],gain=46/Math.sqrt(data.reduce((v,a)=>v+a*a,0)/N)
   for(let i=0;i<N;i++)out[i*4+j]=Math.round(Math.max(0,Math.min(255,127.5+gain*data[i])))
 }
 const tex=new T.DataTexture(out,n,n,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return g.ripple=tex
}

// Evaluate both the geographical projection and the section projection
// on the same gridded water surface. The four perimeter edges stay exact.
export const waterVertex=`
uniform float phase;
uniform int kind;
uniform float release;
uniform vec4 originRect;
uniform vec3 originView;
uniform float lift;
uniform float spread;
varying vec2 st;
varying vec3 nrm;
varying vec3 pos;
vec2 globeUV(vec2 uv){
 if(originView.z < -.5)return originRect.xy+originRect.zw*uv;
 float lon=radians(140.5+134.*uv.x)-originView.x;
 float lat=radians(20.*uv.y);
 vec2 p=vec2(cos(lat)*sin(lon),sin(lat)*cos(originView.y)-cos(lat)*cos(lon)*sin(originView.y));
 return originRect.xy+originRect.zw*p;
}
void main(){
 st=uv;nrm=normal;pos=position;
 if(kind==2){
  vec2 p=position.xz;
  vec2 edge=min(uv,1.-uv);
  float shore=smoothstep(0.,.032,min(3.5*edge.x,edge.y));
  float h=sin(dot(p,vec2(-2.8,6.41))+phase*1.38)
        +.55*sin(dot(p,vec2(4.6,11.32))-phase*1.84)
        +.36*sin(dot(p,vec2(-12.4,16.31))+phase*2.27);
  pos.y+=.0105*h*shore;
 }
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 if(kind==2 && (release<1.||spread>0.)){
  vec2 start=globeUV(uv);
  gl_Position.xy=mix(start,gl_Position.xy,release)+vec2(0.,lift+uv.y*spread);
 }
}`

export const waterFragment=`
uniform sampler2D dataField;
uniform sampler2D coast;
uniform sampler2D ripple;
uniform float phase;
uniform float side;
uniform int kind;
uniform bool peeled;
uniform bool natural;
uniform float release;
uniform float cutDepth;
uniform float seaAlpha;
varying vec2 st;
varying vec3 nrm;
varying vec3 pos;
float gridLine(float x){
 return 1.-min(1.,abs(fract(x+.5)-.5)/max(fwidth(x),.0001));
}
vec4 ridges(vec2 p){
 return (texture2D(ripple,p)-.5)*2.;
}
vec3 surfaceLight(vec3 base){
 vec2 q=vec2(pos.x,-pos.z);
 // Three advected scales break up repeating highlights, especially in profile.
 vec4 wind=ridges(q*vec2(.185,.229)+vec2(.013,.018)*phase);
 vec4 detail=ridges(mat2(.382,.108,-.09,.54)*q+.024*wind.xy-vec2(.004,.043)*phase);
 vec4 cap=ridges(q*vec2(.92,1.18)+detail.xy*.013+vec2(.064,.043)*phase);
 vec2 slip=wind.xy*.30+detail.xy*.225+cap.xy*.125;
 slip.x+=.043*cos(7.*q.y-3.*q.x-phase*1.36);
 vec3 N=normalize(vec3(-slip.x,1.,slip.y));
 vec3 V=normalize(cameraPosition);
 vec3 H=normalize(V+normalize(vec3(-.36,.43,-.94)));
 float nh=clamp(dot(N,H),0.,1.);
 float eye=clamp(dot(V,N),0.,1.);
 float fres=pow(1.-eye,4.);
 float sky=.016+.18*fres+.026*wind.z+.038*detail.z+.028*cap.z;
 vec3 skyTint=mix(vec3(.18,.58,.70),vec3(.84,.965,1.),clamp(.28+fres+.16*wind.z,0.,1.));
 vec3 rgb=mix(base,skyTint,clamp(sky,.002,.29));
 float gleam=exp(-pow(abs(q.x-1.7-.19*q.y)*.48,2.));
 float glint=.079*pow(nh,45.)+.31*pow(nh,420.)+.53*pow(nh,1450.);
 float sparkle=smoothstep(.73,1.45,detail.a+cap.a*.56+wind.a*.41);
 if(natural){
   vec3 water=mix(vec3(.011,.26,.37),vec3(.013,.44,.56),.36+.39*st.y+.11*wind.z);
   vec3 skyColor=mix(vec3(.055,.32,.47),vec3(.53,.875,.92),smoothstep(.03,.83,fres));
   float intensity=clamp(.19+.44*fres+.14*detail.z+.065*wind.z+.05*cap.z,.03,.96);
   rgb=mix(water,skyColor,intensity);
   rgb+=vec3(.016,.033,.039)*wind.z+vec3(.028,.05,.052)*detail.z;
 }
 rgb+=vec3(.86,.98,1.)*(glint*(.26+.74*gleam)*(natural?1.05:.41)+sparkle*(natural?.088:.046));
 rgb*=.97+.03*st.y;
 float grid=max(gridLine((140.5+134.*st.x)/30.),gridLine(st.y*2.));
 rgb=mix(rgb,vec3(.93,1.,1.),.22*grid);
 // Keep the equator visually distinct from the cut face, without displacing it.
 rgb+=vec3(.09,.124,.126)*exp(-st.y*79.);
 return rgb;
}
vec3 columnLight(vec3 base,vec2 uv){
 float d=uv.y;
 float s=kind==0?pos.x:-pos.z;
 vec4 a=ridges(vec2(.165*s+.11*d,.035*phase+.32*d));
 vec4 b=ridges(vec2(.32*s-.28*d,.45*d-.026*phase)+a.xy*.025);
 // Scatter below the boundary. Attenuate short wavelengths first.
 float shaft=(a.z*.64+b.z*.36+.18)*exp(-d*4.);
 float caustic=smoothstep(.2,1.2,b.a+.46*a.a+.21*a.x)*exp(-d*10.);
 vec3 rgb=base*(1.-.125*d*d);
 rgb+=vec3(.057,.085,.09)*shaft+vec3(.115,.153,.155)*caustic;
 rgb+=vec3(.032,.073,.079)*exp(-d*28.);
 rgb-=vec3(.012,.016,.02)*exp(-d*112.);
 rgb*=1.-.035*pow(d,.7)*smoothstep(.35,.5,abs(uv.x-.5));
 if(kind==1)rgb*=.77-.17*uv.x;
 if(kind==0)rgb+=.033*vec3(1.)*gridLine((140.5+134.*uv.x)/30.);
 if(peeled)rgb=rgb*vec3(.35,.55,.72)+vec3(.018,.058,.101);
 return rgb;
}
void main(){
 if(kind!=2&&st.y>cutDepth)discard;
 vec2 sz=vec2(textureSize(dataField,0));
 vec2 coord=kind==3?st:(.5+st*(sz-1.))/sz;
 vec4 dat=texture2D(dataField,coord);
 vec3 col=dat.rgb/max(.001,dat.a);
 if(kind==2){
   vec3 lit=surfaceLight(col);
   col=mix(vec3(.04,.32,.40)+.24*lit,lit,smoothstep(.015,.77,release));
   if(!natural&&dat.a<.51)col=vec3(.48,.59,.64);
   float geo=texture2D(coast,st).r;
   if(geo>.4){
     vec2 k=vec2(.001,.004);
     float away=texture2D(coast,st+k).r-texture2D(coast,st-k).r;
     col=mix(vec3(.31,.47,.48),vec3(.76,.76,.67),clamp(2.*geo-1.,.0,1.))*(1.+.45*away);
   }
 }else if(kind==3){
   float slope=clamp(dot(normalize(nrm)*sign(nrm.y),normalize(vec3(-.28,.92,.22))),.36,1.);
   col*=.68+.42*slope;
   vec2 degree=vec2(140.5+134.*(st.x*135.-.5)/134.,st.y*21.-.5);
   float mx=gridLine(degree.x/5.);
   float my=gridLine(degree.y/2.);
   float mainLine=gridLine(degree.x/30.);
   col=mix(col,vec3(.46,.94,.96),.36*max(mx,my)+.31*mainLine);
 }else{
   col=columnLight(col,st);
   if(dat.a<.5)col=mix(vec3(.38,.47,.52),vec3(.12,.21,.27),st.y);
   if(kind==1&&texture2D(coast,vec2(side,st.x)).r>.49){
     col=mix(vec3(.29,.37,.38),vec3(.12,.2,.24),st.y);
   }
 }
 gl_FragColor=vec4(col,kind==2?seaAlpha:1.);
}`
