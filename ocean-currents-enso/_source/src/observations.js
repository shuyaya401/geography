// Shared observations for the 3-D section and the aligned, two-month view.
// Each panel always has one date. No temporal interpolation is performed.
import {years,labels,cell,clamp,mix,interp,lon} from './data.js'
export const groups=[[0,1],[0,2],[1,2]]
export const inPair=g=>g.s.scene==='pacific'&&!!g.s.pacific.pair
export const paired=g=>groups[g.s.pacific.pairIndex].map(i=>years[i])
export const labelFor=key=>labels[years.indexOf(key)]
export const station=x=>clamp(2*Math.round(x/2),142,274)
export const fromX=u=>station(140.5+134*u)
export const percent=x=>(x-140.5)/134

// Eastern edge of the connected 28 C band in the shallowest (5 m)
// GODAS equatorial *potential* temperature, not an ERSST contour.
export function warmEdge(section,threshold=28){
 const {x,temp}=section,t=temp[0]
 if(!Number.isFinite(t[0])||t[0]<threshold)return null
 for(let i=1;i<t.length;i++){
   if(!Number.isFinite(t[i]))return null
   if(t[i]<threshold)return mix(x[i-1],x[i],(t[i-1]-threshold)/(t[i-1]-t[i]))
 }
 return null
}
// The strongest 10 degrees *inside the displayed GPCP transect*.
// A centroid can fall in a drier gap between two major convective regions.
export function rainBand(met){
 let best=null
 for(let i=0;i+4<=met.rainRate.length;i++){
   const a=met.rainRate.slice(i,i+4)
   if(!a.every(Number.isFinite))continue
   const rate=a.reduce((x,y)=>x+y,0)/4
   if(best&&rate<=best.rate)continue
   const start=met.rainX[i]-1.25
   best={start,end:start+10,center:start+5,rate}
 }
 return best
}
const cache=new WeakMap()
export function markers(d){
 if(!cache.has(d)){
   const strength=d.met.central850/d.met.mean850
   cache.set(d,{edge:warmEdge(d.section),rain:rainBand(d.met),
     wind:strength<.88?'偏弱':strength>1.12?'偏强':'近常年',strength})
 }
 return cache.get(d)
}
export function profile(d,x){
 const {met,world,section}=d
 const k=cell(x,0),b=clamp((x-met.rainX[0])/2.5,0,met.rainRate.length-1)
 return {x,depth:interp(section.depth,x-section.x[0]),sst:world.sst[k],anomaly:world.ssta[k],
   rain:interp(met.rainRate,b),potential:interp(section.temp[0],x-section.x[0])}
}
export function asText(d,key,x){
 const row=profile(d,x)
 return key.slice(0,4)+' 年 12 月'+labelFor(key)+'，'+lon(x)+'，'+
  (row.potential==null?'5 米位温无数据':'5 米位温 '+row.potential.toFixed(2)+' ℃')+
  '，20 ℃ 面深 '+row.depth.toFixed(1)+' m，降水 '+row.rain.toFixed(1)+' 毫米每天'
}

// Optional offline bookmark, e.g. #compare/2015/2022/120W. The sign is
// written as E or W so the date line cannot reverse the requested location.
export function comparisonTarget(hash){
 if(hash==='#compare')return {pair:true,pairIndex:0,sampleX:210}
 const m=/^#compare\/(\d{4})\/(\d{4})\/(\d{2,3})([EW])$/i.exec(hash)
 if(!m)return null
 const pairIndex=groups.findIndex(([a,b])=>years[a]===m[1]+'12'&&years[b]===m[2]+'12')
 const degree=Number(m[3]),x=m[4].toUpperCase()==='E'?degree:360-degree
 if(pairIndex<0||degree>180||station(x)!==x)return null
 return {pair:true,pairIndex,sampleX:x}
}
