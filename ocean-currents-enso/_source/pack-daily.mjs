// Build-time lossless transformation for existing day-*.b64 and temp-*.b64.
// Only Node built-ins are needed. Source grids remain the authoritative input.
import {gzipSync,gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const nx=4320,ny=2041,half=nx/2,plane=nx*ny

function read08(raw,kind){
 if(raw.length!==2*plane)throw Error('Expected an uncompressed 08 grid')
 const thermal=kind==='temp'
 if(!thermal&&kind!=='day'&&kind!=='flow')throw Error('Unknown field '+kind)
 const a=thermal?new Uint16Array(plane):new Uint8Array(plane)
 const b=thermal?null:new Uint8Array(plane)
 for(let row=0,i=0;row<ny;row++){
  let x=0,y=0
  for(let col=0;col<nx;col++,i++){
   if(thermal){
    const z=raw[i]|raw[i+plane]<<8
    x+=(z>>>1)^-(z&1)
    if(x<0||x>381)throw Error('Invalid temperature')
    a[i]=x
   }else{
    x=(x+raw[i])&255
    y=(y+raw[i+plane])&255
    if(!!x!==!!y)throw Error('Inconsistent U/V masks')
    a[i]=x;b[i]=y
   }
  }
 }
 return thermal?[a]:[a,b]
}

function spans(q){
 const out=[]
 for(let base=0;base<q.length;base+=half){
  const header=out.length
  out.push(0)
  for(let i=0;i<half;){
   while(i<half&&!q[base+i])i++
   if(i===half)break
   const start=i
   while(i<half&&q[base+i])i++
   out.push(start,i)
  }
  out[header]=(out.length-header-1)/2
 }
 if(out.length>65535)throw Error('Mask too large')
 return out
}

// Each active symbol retains at least one of the 2048 slots. Correct rounding
// against the largest frequencies. A degenerate class still uses 11-bit counts.
function normalize(hist,alphabet){
 const freq=new Uint16Array(hist.length),base=new Uint16Array(hist.length)
 for(let g=0;g<hist.length;g+=alphabet){
  const samples=hist.subarray(g,g+alphabet)
  const total=samples.reduce((a,b)=>a+b,0)
  if(!total)continue
  let used=0,top=0
  for(let i=0;i<alphabet;i++){
   if(samples[i]>samples[top])top=i
   if(!samples[i])continue
   freq[g+i]=Math.max(1,Math.round(samples[i]*2048/total))
   used+=freq[g+i]
  }
  if(used<2048)freq[g+top]+=2048-used
  while(used>2048){
   for(let i=0;i<alphabet;i++)if(freq[g+i]>freq[g+top])top=i
   const n=Math.min(used-2048,freq[g+top]-1)
   freq[g+top]-=n
   used-=n
  }
  if(freq[g+top]===2048){freq[g+top]=2047;freq[g+(top^1)]=1}
  let sum=0
  for(let i=0;i<alphabet;i++){base[g+i]=sum;sum+=freq[g+i]}
  if(sum!==2048)throw Error('Invalid frequency table')
 }
 return {freq,base}
}
export function littleWords(words){
 const buf=Buffer.from(words.buffer,words.byteOffset,words.byteLength)
 return new Uint8Array(Uint16Array.of(1).buffer)[0]===1?buf:Buffer.from(buf).swap16()
}

// 16-bit renormalizing rANS, 11 probability bits, lower state bound 2^15.
// Residual and probability class depend only on already decoded neighbours.
export function encodePlane(q,width,block,alphabet,skipZero=true,median=false){
 const mask=alphabet-1,hist=new Uint32Array(alphabet*10),tokens=new Uint16Array(q.length)
 let n=0
 for(let i=0;i<q.length;i++){
  if(skipZero&&!q[i])continue
  const left=i%block?q[i-1]:0,north=i>=width?q[i-width]:0
  const corner=i>=width&&i%block?q[i-width-1]:0
  const gradient=Math.abs(left-corner)+Math.abs(north-corner)
  const group=31-Math.clz32(1+gradient)
  let pred=left+north-corner
  if(median)pred=Math.max(Math.min(left,north),Math.min(Math.max(left,north),pred))
  const symbol=group*alphabet+((q[i]-pred)&mask)
  tokens[n++]=symbol
  hist[symbol]++
 }
 const {freq,base}=normalize(hist,alphabet)
 const out=new Uint16Array(n+2)
 let p=out.length,x=32768
 for(let i=n-1;i>=0;i--){
  const k=tokens[i],f=freq[k]
  if(x>=1048576*f){out[--p]=x;x>>>=16}
  x=(Math.floor(x/f)<<11)+x%f+base[k]
 }
 out[--p]=x>>>16
 out[--p]=x
 return Buffer.concat([littleWords(freq),littleWords(out.subarray(p))])
}

export function packRawDaily(raw,kind){
 const planes=read08(raw,kind),mask=spans(planes[0])
 const streams=planes.map(q=>encodePlane(q,nx,half,planes.length===1?512:256))
 const split=streams[0].length/2
 const header=Uint16Array.from([0x394f,planes.length,mask.length,0,split&65535,split>>>16,...mask])
 const packet=Buffer.concat([littleWords(header),...streams])
 if(packet.length===2*plane)throw Error('Packet conflicts with 08 length')
 return gzipSync(packet,{level:9})
}
export function packDaily(gzippedBuffer,kind){
 return packRawDaily(gunzipSync(gzippedBuffer),kind)
}
export function packDailyBase64(text,kind){
 return packDaily(Buffer.from(text,'base64'),kind).toString('base64')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [src,dest]=process.argv.slice(2)
 if(src==='--stdin'){
  process.stdout.write(packRawDaily(readFileSync(0),dest))
 }else{
  if(!src||!dest||resolve(src)===resolve(dest))throw Error('Usage: node pack-daily.mjs <08-data-dir> <new-output-dir>')
  mkdirSync(dest,{recursive:true})
  for(const year of [2013,2015,2022])for(const kind of ['day','temp']){
   const file=kind+'-'+year+'.b64'
   const input=readFileSync(resolve(src,file),'ascii').trim()
   const output=packDailyBase64(input,kind)
   writeFileSync(resolve(dest,file),output)
   console.log(file,input.length,'->',output.length)
  }
 }
}
