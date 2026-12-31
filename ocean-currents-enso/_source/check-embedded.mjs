// Read the exact strings shipped in the stand-alone file. The build-time
// encoder and the browser decoder are also checked against the unchanged
// pre-09 base64 sources, not just against one another.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {decodeBinary,encodeBinary,restoreHeight} from './src/binary.js'
import {unpackDay,unpackHeat} from './src/daily.js'
const read=(name,enc)=>readFileSync(new URL(name,import.meta.url),enc)
const src=read('./dist/index.html','utf8')
const block=id=>{
 const begin='<script type="application/octet-stream" id="'+id+'">'
 const index=src.indexOf(begin)
 assert.ok(index>0&&src.indexOf(begin,index+1)<0,id+' must occur exactly once')
 const end=src.indexOf('<',index+begin.length)
 assert.ok(src.startsWith('</script>',end),id+' malformed tag')
 return src.slice(index+begin.length,end)
}
const original=name=>Buffer.from(read('data/'+name+'.b64','ascii'),'base64')
const member=text=>{
 assert.ok(text.startsWith('~')&&!/[^!-~]|[<$]/.test(text),'raw text safety')
 return decodeBinary(text)
}
const equal=(a,b,k)=>{
 assert.equal(a.byteLength,b.byteLength,k+' length')
 assert.ok(Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(b),k)
}
for(let n=0;n<520;n++){
 const bytes=Uint8Array.from({length:n},(_,i)=>(i*157+n*17)&255)
 const text=encodeBinary(bytes)
 equal(bytes,member(text),'payload alignment '+n)
 equal(bytes,decodeBinary(Buffer.from(bytes).toString('base64')),'development mode')
}
for(const bad of ['~','~Z','~A!','~A$<','~F~~','~F@@'])assert.throws(()=>decodeBinary(bad),bad)
for(const name of ['ocean','currents','monsoon','seasons','terrain','fallback']){
 const current=member(block('payload-'+name))
 const base=original(name==='monsoon'?'monsoon/monsoon':name)
 if(name==='terrain')equal(gunzipSync(base),restoreHeight(gunzipSync(current)),name)
 else equal(base,current,name)
}
const maps=block('hillshade').split(/\s+/)
const shade=read('data/relief/shading.b64','ascii').trim().split(/\s+/)
assert.equal(maps.length,17)
for(let i=0;i<17;i++)equal(Buffer.from(shade[i],'base64'),member(maps[i]),'relief '+i)
for(const year of [2013,2015,2022]){
 const heat=unpackHeat(gunzipSync(original('temp-'+year)))
 const data=unpackDay(gunzipSync(original('day-'+year)),heat)
 const packedHeat=unpackHeat(gunzipSync(member(block('temp-'+year))))
 const packedDay=unpackDay(gunzipSync(member(block('flow-'+year))),packedHeat)
 equal(new Uint8Array(heat.buffer),new Uint8Array(packedHeat.buffer),year+' potential temperature')
 equal(data,packedDay,year+' complete RGBA texture')
}
console.log('Standalone file matches all source fields, temperature grids, seams, terrain, relief tiles and fallback.')
