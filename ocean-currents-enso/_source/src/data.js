import {decodeBinary,restoreHeight} from './binary.js'
import terrain64 from '../data/terrain.b64?raw'
import current64 from '../data/currents.b64?raw'
import ocean64 from '../data/ocean.b64?raw'
import monsoon64 from '../data/monsoon/monsoon.b64?raw'
import season64 from '../data/seasons.b64?raw'
import {readSeasons,withTropics,worldDate} from './tropics.js'
import {prepareMonsoon} from './monsoon.js'
export const years=['201312','201512','202212']
export const labels=['中性','厄尔尼诺','拉尼娜']
export async function expand(b64){
 const x=decodeBinary(b64)
 const stream=new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))
 return await new Response(stream).arrayBuffer()
}
export async function seasonData(){return readSeasons(await expand(season64))}
export async function dataset(){
 const [main,relief,flow,local,seasons]=await Promise.all([ocean64,terrain64,current64,monsoon64,season64].map(expand))
 const d=JSON.parse(new TextDecoder().decode(main))
 d.seasons=readSeasons(seasons)
 d.routes=withTropics(d.routes)
 d.indian=prepareMonsoon(JSON.parse(new TextDecoder().decode(local)))
 d.terrain=new Uint8Array(relief)
 if(terrain64[0]==='~')restoreHeight(d.terrain)
 d.fields=years.map((_,i)=>new Int8Array(flow,i*140*360*2,140*360*2))
 if(d.terrain.length!==6480000||d.routes.length!==30)throw Error('数据长度异常')
 return d
}
export const D=Math.PI/180,TAU=Math.PI*2
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),mix=(a,b,f)=>a+(b-a)*f
export const mod=(n,k)=>((n%k)+k)%k
export const smooth=t=>t*t*(3-2*t)
export const temp=[[10,'#102f64'],[14,'#125998'],[17,'#1384ad'],[20,'#36b9c3'],[22,'#85d2bd'],[24,'#ebde94'],[26,'#ffc168'],[28,'#f88649'],[30,'#e04d34'],[32,'#be3040']]
export const worldTemp=[[-2,'#081a44'],[4,'#10316c'],[10,'#195293'],[14,'#166ea4'],...temp.slice(2)]
export const delta=[[-5,'#193677'],[-3,'#197cca'],[-1,'#70bfd7'],[0,'#e9ead7'],[1,'#f5c372'],[3,'#ea6f42'],[5,'#b9243b']]
export const sal=[[31,'#434597'],[33,'#2379b2'],[34,'#148f9e'],[35,'#61bdac'],[36,'#cede99'],[37,'#fbb365'],[39,'#d85830']]
export const zcol=[[0,'#7ff8d0'],[50,'#34d3c2'],[100,'#159eae'],[150,'#11658e'],[200,'#183e72'],[260,'#171f58']]
// A single hue family for each water mass, including the legend and labels.
export const channels={
 暖:{shade:'#b05b51',water:'#e68a73',lit:'#f3a68d',foam:'#ffdcc0',mark:'#fff0df'},
 寒:{shade:'#367caa',water:'#62b6de',lit:'#92d0ed',foam:'#c9e9fa',mark:'#e2f6ff'},
 向:{shade:'#976b39',water:'#dbaf6c',lit:'#edc58b',foam:'#ffe9ba',mark:'#fff4d4'},
 环:{shade:'#347f78',water:'#62baa8',lit:'#85d7bf',foam:'#c3edda',mark:'#e0faef'}
}
export const course=[channels.暖.lit,channels.寒.lit,channels.环.lit,channels.向.lit]
export const basins={np:'北太平洋',sp:'南太平洋',na:'北大西洋',sa:'南大西洋',si:'南印度洋'}
export const ink='#f3faff',mid='#bad5e5',dim='#8aaebf',aqua='#70e5d9'
export const deg=(v,n=0)=>v.toFixed(n)+'°'
export const lon=x=>{const t=mod(x+180,360)-180;return t===0?'0°':Math.abs(t)===180?'180°':deg(Math.abs(t),t%1?1:0)+(t<0?'W':'E')}
export const lat=x=>x===0?'赤道':deg(Math.abs(x),x%1?1:0)+(x>0?'N':'S')
export const sign=(n,k=2)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(k)
export const pal=(stops)=>{
 const colors=stops.map(([x,s])=>[x,...[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))]), l=colors[0][0],h=colors.at(-1)[0]
 const lut=new Uint8Array(1024*3)
 for(let j=0;j<1024;j++){
   const x=mix(l,h,j/1023)
   let a=1;while(a<colors.length-1&&colors[a][0]<x)a++
   const p=colors[a-1],q=colors[a],t=clamp((x-p[0])/(q[0]-p[0]),0,1)
   for(let i=1;i<=3;i++)lut[3*j+i-1]=Math.round(mix(p[i],q[i],t))
 }
 return (x,to,k)=>{if(x==null||!Number.isFinite(x))return
   const j=3*clamp(Math.round((x-l)*1023/(h-l)),0,1023)
   to[k]=lut[j];to[k+1]=lut[j+1];to[k+2]=lut[j+2];to[k+3]=255
 }
}
export function seeded(seed=71171){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function interp(a,idx){
 idx=clamp(idx,0,a.length-1)
 const i=Math.min(a.length-2,Math.floor(idx))
 return a[i]==null||a[i+1]==null?null:mix(a[i],a[i+1],idx-i)
}
export function cell(lon,lat){
 return 180*clamp(Math.round((lat+88)/2),0,88)+mod(Math.round(lon/2),180)
}
export const worldSample=g=>g.d.seasons?.[worldDate(g.s)]??g.d.climate[g.s.date]
export const worldFlow=g=>g.d.seasons?.[worldDate(g.s)]?.field??g.d.fields[years.indexOf(g.s.date)]
export function getTemp(g,lo,la){
 const v=worldSample(g).world,k=cell(lo,la)
 return [v.sst[k],v.ssta[k]]
}
export function level20(g,u){
 const x=clamp(Math.round((140.5+134*u)/2)*2,142,274)
 const d=interp(g.d.climate[g.s.date].section.depth,x-140.5)
 return {x,depth:d,u:(x-140.5)/134,temps:getTemp(g,x,0)}
}
export const climate=g=>g.d.climate[g.s.date]
export const india=g=>g.d.indian[g.s.indian.month]
export function speed(g,lo,la){
 const k=(mod(Math.round(lo),360)+360*(Math.round(la)+74))*2,f=worldFlow(g)
 return f[k]==null||f[k]===-128||f[k+1]===-128?null:[f[k]/75,f[k+1]/75]
}
export function band(g){return ({ocean:g.s.ocean,pacific:g.s.pacific,indian:g.s.indian})[g.s.scene]}
