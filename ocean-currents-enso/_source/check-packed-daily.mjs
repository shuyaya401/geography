// Compare the build-time packet against the unmodified 08 grids, including both
// texture borders, every heat word and the optional temperature-free path.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {packDaily,packDailyBase64} from './pack-daily.mjs'
import {unpackHeat,unpackDay,prepareDaily} from './src/daily.js'

const source=process.argv[2]||fileURLToPath(new URL('./data/',import.meta.url))
const packets=process.argv[3]
function compare(a,b,message){
 const asBuffer=q=>Buffer.from(q.buffer,q.byteOffset,q.byteLength)
 assert.ok(asBuffer(a).equals(asBuffer(b)),message)
}
let totals=[0,0]
for(const year of [2013,2015,2022]){
 function pair(kind){
  const name=kind+'-'+year+'.b64'
  const text=readFileSync(resolve(source,name),'ascii').trim()
  const smaller=packDailyBase64(text,kind)
  const old=gunzipSync(Buffer.from(text,'base64'))
  const bytes=gunzipSync(Buffer.from(smaller,'base64'))
  assert.equal(old.length,2*4320*2041)
  if(kind==='day')compare(bytes,gunzipSync(packDaily(Buffer.from(text,'base64'),'flow')),name+' flow alias')
  if(packets){
   const onDisk=readFileSync(resolve(packets,name),'ascii').trim()
   compare(bytes,gunzipSync(Buffer.from(onDisk,'base64')),name+' on disk')
  }
  totals[0]+=text.length;totals[1]+=smaller.length
  return [old,bytes]
 }
 const [oldFlow,flow]=pair('day'),[oldTemp,temp]=pair('temp')
 const heat=unpackHeat(oldTemp),data=unpackDay(oldFlow,heat)
 const current=await prepareDaily(flow,temp,()=>true)
 compare(heat,current.heat,year+' temperature')
 compare(data,current.data,year+' RGBA')
 compare(unpackDay(oldFlow),unpackDay(flow),year+' RGBA without heat')
 assert.equal(await prepareDaily(flow,temp,()=>false),null)
 assert.throws(()=>unpackHeat(temp.subarray(0,-2)))
 assert.throws(()=>unpackDay(flow.subarray(0,-2),heat))
 console.log(year,'exact heat and texture bytes',heat.byteLength+data.byteLength)
}
console.log('Daily base64 bytes',totals[0],'->',totals[1],((1-totals[1]/totals[0])*100).toFixed(2)+'% smaller')
