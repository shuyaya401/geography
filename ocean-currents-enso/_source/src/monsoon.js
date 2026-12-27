// Native staggered grids, GODAS at 5 m. Only the animated streaks are
// interpolated. All displayed samples refer to individual valid grid cells.
export const months=Array.from({length:12},(_,i)=>'2013'+String(i+1).padStart(2,'0'))
export const january=months[0],july=months[6]
export function prepareMonsoon(q){
 if(q.depth_m!==5||q.velocity.lon.length!==44||q.velocity.lat.length!==100)throw Error('洋流格网异常')
 const {scalar,velocity}=q
 const w=scalar.lon.length
 for(const key of months){
  const m=q.months[key]
  if(m.n!==85||m.U.length!==4400||m.V.length!==4400||m.S.length!==w*scalar.lat.length)throw Error('季风月份缺失')
  m.grid=velocity
  m.indian={...scalar,sal:scalar.lat.map((_,j)=>m.S.slice(j*w,(j+1)*w).map(x=>x==null?null:x/1000))}
 }
 return q.months
}
const nearest=(a,x)=>Math.max(0,Math.min(a.length-1,Math.round((x-a[0])/(a[1]-a[0]))))
export function salt(m,x,y){
 const q=m.indian
 const i=nearest(q.lon,x),j=nearest(q.lat,y)
 return q.sal[j][i]
}
export function water(d,x,y){
 if(x<40||x>83||y< -8||y>25)return false
 return d.terrain[3600*Math.floor((y+90)*10)+Math.floor((x+180)*10)]<128
}
export function cellAt(m,x,y){
 const {lon,lat}=m.grid
 return nearest(lat,y)*lon.length+nearest(lon,x)
}
export function bearing(u,v){
 if(Math.hypot(u,v)<.05)return '静水'
 // Angles here are mathematical, measured counterclockwise from east.
 const n=Math.round(Math.atan2(v,u)*8/Math.PI)
 return ['东','东偏北','东北','北偏东','北','北偏西','西北','西偏北',
  '西','西偏南','西南','南偏西','南','南偏东','东南','东偏南'][(n+16)%16]
}
export function sample(m,index){
 const box=index==null
 if(!box&&(m.U[index]==null||m.V[index]==null))return null
 const u=box?m.mean[0]:m.U[index]/100,v=box?m.mean[1]:m.V[index]/100
 const speed=Math.hypot(u,v),direction=bearing(u,v)
 if(box)return {u,v,speed,direction}
 const x=m.grid.lon[index%44],y=m.grid.lat[Math.floor(index/44)]
 return {x,y,index,u,v,speed,direction,salt:salt(m,x,y)}
}
export function spot(d,key,x,y){
 if(!water(d,x,y))return null
 const m=d.indian[key],q=sample(m,cellAt(m,x,y))
 return q&&water(d,q.x,q.y)?q:null
}
export function currentAt(m,x,y){
 const {lon,lat}=m.grid
 const a=(x-lon[0])/(lon[1]-lon[0]),b=(y-lat[0])/(lat[1]-lat[0])
 const x0=Math.floor(a),y0=Math.floor(b)
 let u=0,v=0,w=0
 for(let j=y0;j<=y0+1;j++)for(let i=x0;i<=x0+1;i++){
   if(i<0||i>=44||j<0||j>=100)continue
   const k=44*j+i
   if(m.U[k]==null||m.V[k]==null)continue
   const weight=(1-Math.abs(i-a))*(1-Math.abs(j-b))
   u+=m.U[k]*weight;v+=m.V[k]*weight;w+=weight
 }
 if(w<.52)return null
 return [u/(100*w),v/(100*w)]
}
