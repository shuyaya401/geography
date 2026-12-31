// Test-only loader for the same offline assets and projections as the app.
import {readFileSync} from 'node:fs'
import {registerHooks,createRequire} from 'node:module'
import {dirname,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
const root=dirname(fileURLToPath(import.meta.url))
const local=createRequire(import.meta.url)
const threePath=local.resolve('three')
const threeUrl=pathToFileURL(resolve(dirname(threePath),'three.module.js')).href
registerHooks({
 resolve(spec,ctx,next){
  if(spec!=='three')return next(spec,ctx)
  return {shortCircuit:true,url:threeUrl}
 },
 load(url,ctx,next){
  if(!url.endsWith('.b64?raw'))return next(url,ctx)
  return {shortCircuit:true,format:'module',source:'export default ""'}
 }
})

import {withTropics,readSeasons,MONSOON,summer} from './src/tropics.js'
const {compileRoutes,parts}=await import('./src/globe.js')
const {projection}=await import('./src/atlas.js')
const {years}=await import('./src/data.js')
const unpack=k=>gunzipSync(Buffer.from(readFileSync(resolve(root,'data',k+'.b64'),'ascii'),'base64'))
const d=JSON.parse(unpack('ocean'))
d.routes=withTropics(d.routes)
const seasonal=unpack('seasons')
d.seasons=readSeasons(seasonal.buffer.slice(seasonal.byteOffset,seasonal.byteOffset+seasonal.byteLength))
d.terrain=new Uint8Array(unpack('terrain'))
const bytes=unpack('currents'),size=140*360*2
d.fields=years.map((_,i)=>new Int8Array(bytes.buffer,bytes.byteOffset+i*size,size))
const routes=compileRoutes(d.routes,d.terrain)
const summerRoutes=compileRoutes([...d.routes.slice(0,MONSOON),...summer],d.terrain)
const allPaths=[...routes,...summerRoutes.slice(MONSOON)]
export {routes,summerRoutes,allPaths,parts,projection,d,years}
