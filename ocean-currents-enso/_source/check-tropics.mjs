import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {routes,summerRoutes,allPaths,d,projection,parts} from './test-atlas.mjs'
import {sites,equatorSite,siteName} from './src/regions.js'
import {routeAt,worldDate,PAC,ATL,MONSOON,SOMALI,RETURN,directionalGroup,stations} from './src/tropics.js'
import {prepareMonsoon,cellAt,sample} from './src/monsoon.js'
const {worldFlow,worldSample,getTemp,speed,mod}=await import('./src/data.js')
const read=n=>JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./data/'+n+'.b64',import.meta.url),'ascii'),'base64')))
const original=read('ocean')
const monsoon=prepareMonsoon(read('monsoon/monsoon'))
assert.deepEqual(d.routes.slice(0,25),original.routes)
assert.equal(routes.length,30)
assert.equal(sites.length,31)
assert.equal(siteName({d},equatorSite),'赤道太平洋')
assert.equal(siteName({d},PAC),'赤道逆流')
assert.equal(siteName({d},ATL),'赤道逆流')
assert.deepEqual(routes.filter(r=>directionalGroup(PAC,r)).map(r=>r.id),[0,4,PAC])
assert.deepEqual(routes.filter(r=>directionalGroup(ATL,r)).map(r=>r.id),[8,12,ATL])
assert.equal(new Set([PAC,ATL,MONSOON,SOMALI,RETURN,equatorSite]).size,6)
const wet=(x,y)=>d.terrain[3600*Math.floor((y+90)*10)+mod(Math.floor((x+180)*10),3600)]<128
let waterSamples=0,overlaySamples=0,stationsChecked=0
for(const r of allPaths.filter(r=>r.id>=PAC)){
 const row=r.route
 for(let i=1;i<row.length;i++){
   const [x,y]=row[i-1],[u,v]=row[i]
   assert.ok(Math.abs(x-u)<1,'discontinuous longitude')
   if(r.id===PAC||r.id===ATL)assert.ok(x<u&&y>=4&&y<=10)
   for(let j=0;j<=16;j++){
     const t=j/16
     assert.ok(wet(x+(u-x)*t,y+(v-y)*t),r.name+' strand crossed the coast')
     waterSamples++
   }
 }
 for(const [w,h,f] of [[390,644,11.3],[1024,620,12.5],[1440,744,17.78]]){
  for(const [fx,scale] of [[.5,1],[.8,1.93],[.13,4.3],[.5,8]]){
   const p=projection({w,h,f,s:{scene:'ocean',ocean:{flat:true,mapScale:scale,fx,fy:.5,zoom:1,lon:0,lat:0}}})
   for(const l of parts(p,row))for(let i=1;i<l.points.length;i++){
    assert.ok(Math.abs(l.points[i][0]-l.points[i-1][0])<p.rect.w*.01,'seam')
    overlaySamples++
   }
  }
 }
}
for(const [month,chart,signs] of [['201301',routes,[-1,-1,1]],['201307',summerRoutes,[1,1,-1]]]){
 const o={focus:MONSOON,season:month,detail:false}
 const s={scene:'ocean',date:'201512',ocean:o},g={s,d}
 assert.equal(worldDate(s),month)
 const {world,field}=d.seasons[month]
 assert.equal(world.sst.length,16020);assert.equal(world.ssta.length,16020)
 assert.equal(worldFlow(g),field);assert.equal(worldSample(g).world,world)
 assert.equal(field.length,100800)
 assert.ok(world.sst.filter(Number.isFinite).length>9000)
 assert.ok(world.sst.every(v=>v==null||v>=-3&&v<40))
 assert.ok(world.ssta.every(v=>v==null||Math.abs(v)<15))
 assert.ok(getTemp(g,80,4).every(Number.isFinite))
 for(const id of [MONSOON,SOMALI,RETURN]){
   o.focus=id
   const r=chart[id],points=r.route
   const [x,y,axis]=stations[id],k=axis==='u'?0:1,sign=signs[id-MONSOON]
   assert.equal(routeAt(d,id,month)[1],r.name)
   assert.equal(Math.sign(points.at(-1)[k]-points[0][k]),sign)
   const box=monsoon[month],v=sample(box,cellAt(box,x,y))
   assert.ok(wet(x,y))
   assert.equal(Math.sign(v[axis]),sign)
   const approx=speed(g,x,y)
   assert.ok(Math.abs(v.u/100-approx[0])<=1/150+.00001)
   assert.ok(Math.abs(v.v/100-approx[1])<=1/150+.00001)
   if(id===MONSOON)assert.equal(v.u,month==='201301'?-32.31:23.96)
   stationsChecked++
 }
 for(const scene of ['pacific','indian','ocean']){
   s.scene=scene;o.detail=scene==='ocean'
   assert.equal(worldDate(s),'201512')
   assert.equal(worldSample(g),d.climate['201512'])
 }
 o.detail=false;o.focus=null
 assert.equal(worldDate(s),'201512')
 assert.equal(worldFlow(g),d.fields[1])
}
assert.notDeepEqual(d.seasons['201301'].world.sst,d.seasons['201307'].world.sst)
assert.notDeepEqual(d.seasons['201301'].field,d.seasons['201307'].field)
console.log(JSON.stringify({original:25,branches:routes.length,waterSamples,overlaySamples,stationsChecked}))
