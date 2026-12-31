import {gunzipSync,gzipSync} from 'node:zlib'
import {packDaily} from './pack-daily.mjs'
import {encodeBinary,decodeBinary,restoreHeight} from './src/binary.js'
import { readFileSync,writeFileSync,existsSync,mkdirSync } from 'node:fs'
import { dirname,resolve } from 'node:path'
import { fileURLToPath,pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
const home=dirname(fileURLToPath(import.meta.url))
const local=createRequire(import.meta.url)
const dep=name=>local.resolve(name)
const {build}=await import(pathToFileURL(dep('vite')))
const plugin=await import(pathToFileURL(dep('vite-plugin-singlefile')))
const single=plugin.viteSingleFile || plugin.default?.viteSingleFile
const three=resolve(dirname(dep('three')),'three.module.js')
if(!existsSync(three))throw Error('Please install the dependencies listed in package.json.')
// Development and scientific checks keep the source base64 files untouched.
// Only the offline build turns raw imports into inert HTML data blocks.
const assets=new Map([
 ['terrain','terrain'],['ocean','ocean'],['currents','currents'],
 ['monsoon/monsoon','monsoon'],['seasons','seasons'],['fallback','fallback']
])
const results=await build({
  root:home,configFile:false,base:'./',publicDir:false,logLevel:'warn',
  plugins:[{
    name:'local-binary-blocks',enforce:'pre',
    // In the portable file the module executes after the data blocks parse.
    load(id){
      for(const [path,key] of assets)if(id.endsWith('/data/'+path+'.b64?raw'))
        return 'export default document.getElementById("payload-'+key+'").textContent'
    }
  },single({removeViteModuleLoader:true})],
  resolve:{alias:{'three':three}},
  build:{target:'es2022',write:false,cssCodeSplit:false,assetsInlineLimit:20000000,chunkSizeWarningLimit:15000}
})
const files=(Array.isArray(results)?results:[results]).flatMap(b=>b.output)
let html=files.find(f=>f.fileName==='index.html').source
if(typeof html!=='string')html=Buffer.from(html).toString('utf8')
// Keep each gzip member outside the JS bundle. Decode only the selected date.
function packed(raw){
 const item=encodeBinary(raw)
 if(!raw.equals(decodeBinary(item)))throw Error('Binary packet mismatch')
 return item
}
const fields=[2013,2015,2022].flatMap(year=>['flow','temp'].map(kind=>{
 const data=readFileSync(resolve(home,'data/'+(kind==='flow'?'day':'temp')+'-'+year+'.b64'),'ascii').trim()
 if(!data.startsWith('H4sI')||!/^[a-zA-Z0-9+/]+=*$/.test(data))throw Error('Invalid daily field '+year)
 return '<script type="application/octet-stream" id="'+kind+'-'+year+'">'+packed(packDaily(Buffer.from(data,'base64'),kind))+'</script>'
}))
const shade=readFileSync(resolve(home,'data/relief/shading.b64'),'ascii').trim()
const maps=shade.split(/\s+/).map(t=>packed(Buffer.from(t,'base64')))
if(maps.length!==17)throw Error('Relief packet count')
fields.push('<script type="application/octet-stream" id="hillshade">'+maps.join('\n')+'</script>')
const heights=gunzipSync(Buffer.from(readFileSync(resolve(home,'data/terrain.b64'),'ascii'),'base64'))
if(heights.length!==3600*1800)throw Error('Terrain size')
const delta=Buffer.from(heights)
for(let y=0;y<delta.length;y+=3600){
 for(let i=y+1;i<y+3600;i++){
  const left=heights[i-1]
  delta[i]-=y?(left+heights[i-3600])>>>1:left
 }
}
const compressed=gzipSync(delta,{level:9})
if(!heights.equals(restoreHeight(gunzipSync(compressed))))throw Error('Terrain prediction mismatch')
for(const [path,key] of assets){
 const raw=key==='terrain'?compressed:Buffer.from(readFileSync(resolve(home,'data/'+path+'.b64'),'ascii'),'base64')
 fields.push('<script type="application/octet-stream" id="payload-'+key+'">'+packed(raw)+'</script>')
}
html=html.replace('</body>',()=>fields.join('\n')+'\n</body>')
const license=readFileSync(resolve(dirname(three),'..','LICENSE'),'utf8')
html=html.replace('</body>','<!-- Three.js\n'+license+'-->\n</body>')
if(/<(?:script|img|link)[^>]+(?:src|href)="(?:\.\/assets|https?:)/.test(html))throw Error('The local build still has an external dependency')
mkdirSync(resolve(home,'dist'),{recursive:true})
const out=resolve(home,'dist/index.html')
writeFileSync(out,html)
console.log('Offline HTML',Buffer.byteLength(html),'bytes')
