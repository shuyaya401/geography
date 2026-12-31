// Schematic currents, distinct from the monthly velocity samples. Longitudes
// cross the date line continuously when compile() unwraps their coordinates.
// Reference notes and source links are in the distribution's README.
export const PAC=25,ATL=26,MONSOON=27,SOMALI=28,RETURN=29
// Reference sites also exist in the original 2013 native 5 m grid.
// Report a single component (not total speed) on the globe. Open the
// original Indian Ocean split view for both complete horizontal vectors.
export const stations={
 [MONSOON]:[80,4,'u','斯里兰卡以南'],
 [SOMALI]:[49,4,'v','索马里沿岸'],
 [RETURN]:[65,-2,'u','赤道以南']
}
export const seasonID=id=>id===MONSOON||id===SOMALI||id===RETURN
export const counterID=id=>id===PAC||id===ATL
export const oceanSeason=s=>s.scene==='ocean'&&!s.ocean.detail&&seasonID(s.ocean.focus)
export const worldDate=s=>oceanSeason(s)?s.ocean.season:s.date
export const directionalGroup=(id,r)=>id===PAC?[0,PAC,4].includes(r.id):id===ATL?[8,ATL,12].includes(r.id):false

// The countercurrent is north of the equator in these two basins. Its
// annual/seasonal mean axis is not a path inferred from a single December.
export const eastward=[
 ['pc','赤道逆流','向',[[141.5,5.2],[153,5.6],[167,6.2],[-178,6.4],[-161,6.2],[-147,6.05],[-130,6.8],[-117,7.3],[-105,7.6],[-96,8.6]]],
 ['ac','赤道逆流','向',[[-49.4,6.6],[-44,7.5],[-36,7],[-29,6.3],[-22,5.9],[-15,5.2],[-10,4.2]]]
]
// These are separate open branches. The controls avoid the major islands and
// deliberately do not imply a closed particle orbit through the whole basin.
export const winter=[
 ['ni','季风洋流','向',[[89.2,10.3],[86.2,7.2],[83.3,4.7],[80,3.85],[75,4.2],[69,4.6],[63,5.3],[58,7.8],[54.6,9.1],[52.4,9.15]]],
 ['ni','索马里洋流','向',[[51.85,8.9],[50.45,6.3],[48.1,3.4],[45.3,.65],[44,-1.5],[44.8,-2.65]]],
 ['ni','赤道逆流','向',[[45.3,-2.8],[51,-3.3],[61,-3.1],[71,-3.05],[80,-3.4],[89,-3],[95,-2.2]]]
]
export const summer=[
 ['ni','季风洋流','向',[[53.35,10.4],[56.8,10.3],[61.3,8.6],[67,6.7],[72,5.7],[76.8,4.65],[80.5,3.7],[83.6,4.4],[86,7.6],[89,10.4]]],
 ['ni','索马里洋流','向',[[42.7,-4.7],[43.7,-1.25],[46.3,1.3],[48.9,3.9],[50.9,7.5],[52.8,10.25]]],
 ['ni','赤道西向流','向',[[95.3,-1.3],[86,-1.35],[75,-.7],[64,-1.1],[54,-1.9],[49.5,-2.9],[45.7,-3.7]]]
]
export function withTropics(base){
 if(base.length!==PAC)throw Error('原始洋流索引发生变化')
 return [...base,...eastward,...winter]
}
export function routeAt(d,id,month){
 return month==='201307'&&seasonID(id)?summer[id-MONSOON]:d.routes[id]
}
export function routeNote(id,month){
 const july=month==='201307'
 switch(id){
 case PAC:return '太平洋 · 向东'
 case ATL:return '大西洋 · 向东'
 case MONSOON:return '北印度洋 · '+(july?'夏季向东':'冬季向西')
 case SOMALI:return '索马里沿岸 · '+(july?'夏季向北':'冬季向南')
 case RETURN:return '印度洋 · '+(july?'夏季向西':'冬季向东')
 default:return ''
 }
}

// Explicitly separate the map-only January/July grids from ENSO sections
// and GLORYS daily fields, which remain keyed to the three original Decembers.
export function readSeasons(buf){
 const v=new DataView(buf),d={}
 if(buf.byteLength!==329776||v.getUint32(0)!==0x53454131)throw Error('冬夏资料包格式异常')
 let offset=4
 for(const id of ['201301','201307']){
   if(String(v.getUint32(offset,true))!==id)throw Error('冬夏资料日期异常')
   const nino=v.getInt16(offset+4,true)/100
   offset+=6
   const field=new Int8Array(buf,offset,100800)
   offset+=field.length
   const grid=()=>Array.from({length:89*180},()=>{
     const t=v.getInt16(offset,true);offset+=2
     return t===-32768?null:t/100
   })
   d[id]={field,nino,world:{sst:grid(),ssta:grid()}}
 }
 return d
}

