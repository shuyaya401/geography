import {model,readWords,invalid,littleEndian} from './grid-ans.js'
const nx=4320,ny=2041,half=nx/2,stride=half+2,plane=nx*ny,texWidth=stride,texHeight=ny*2

// The gzip member contains O9, a row mask and one or two 16-bit rANS streams.
// Each half-row has a list of disjoint, half-open wet spans. At its west edge
// the left and north-west predictors restart at zero. Blank cells stay zero.
function packet(bytes,channels){
 const words=readWords(bytes)
 if(words[0]!==0x394f||words[1]!==channels||words[3]!==0)invalid()
 const end=6+words[2]
 let p=6
 for(let row=0;row<2*ny;row++){
  let last=0
  for(let n=words[p++];n>0;n--){
   const from=words[p++],to=words[p++]
   if(from<last||from>=to||to>half||p>end)invalid()
   last=to
  }
 }
 if(p!==end||end>=words.length)invalid()
 return words
}

export function *packedHeatRows(bytes){
 const words=packet(bytes,1),off=6+words[2]
 if(off+words[4]+65536*words[5]!==words.length)invalid()
 const t=model(words,off,words.length,512),table=t.table
 const heat=new Uint16Array(plane)
 let x=t.state,r=t.pos,map=6
 for(let j=0;j<ny;j++){
  const up=j?nx:0
  for(let h=0;h<2;h++){
   const base=j*nx+h*half
   for(let d=words[map++];d>0;d--){
    const start=words[map++],stop=base+words[map++]
    let i=base+start,w=0,c=start?heat[i-up-1]:0
    for(;i<stop;i++){
     const n=heat[i-up]
     const g=31-Math.clz32(1+Math.abs(w-c)+Math.abs(n-c))
     const slot=x&2047,symbol=table[(g<<11)|slot]
     w=heat[i]=(w+n-c+symbol)&511
     c=n
     x=Math.imul((symbol>>9)&2047,x>>>11)+slot-(symbol>>>20)
     if(x<32768)x=x<<16|words[r++]
    }
   }
  }
  if(j%48===47)yield
 }
 if(x!==32768||r!==words.length)invalid()
 return heat
}

// Decode both components together, straight into the padded texture. Temperature
// values remain exact tenths for probes. Only the shader uses the 8-bit alpha.
const tint=new Uint32Array(512)
for(let i=0;i<tint.length;i++)tint[i]=0x00ff0000|Math.round(i*2/3)<<24
export function *packedVelocityRows(bytes,heat){
 const words=packet(bytes,2),off=6+words[2],split=off+words[4]+65536*words[5]
 const a=model(words,off,split,256),b=model(words,split,words.length,256)
 const ut=a.table,vt=b.table
 let x=a.state,y=b.state,r=a.pos,s=b.pos,map=6
 const out=new Uint32Array(texWidth*texHeight)
 if(!heat)out.fill(0xff000000)
 for(let j=0;j<ny;j++){
  const left=j*stride,right=(j+ny)*stride,up=j?stride:0
  for(let h=0;h<2;h++){
   const base=h?right+1:left+1,z=j*nx+h*half-base
   for(let d=words[map++];d>0;d--){
    const start=words[map++],stop=base+words[map++]
    let i=base+start,u=0,v=0
    const prev=start?out[i-up-1]:0
    let cu=prev&255,cv=(prev>>8)&255
    for(;i<stop;i++){
     const north=out[i-up],nu=north&255,nv=(north>>8)&255
     const gu=31-Math.clz32(1+Math.abs(u-cu)+Math.abs(nu-cu))
     const gv=31-Math.clz32(1+Math.abs(v-cv)+Math.abs(nv-cv))
     const su=x&2047,sv=y&2047,wu=ut[(gu<<11)|su],wv=vt[(gv<<11)|sv]
     u=(u+nu-cu+wu)&255
     v=(v+nv-cv+wv)&255
     cu=nu;cv=nv
     out[i]=u|(v<<8)|(heat?tint[heat[z+i]]:0xffff0000)
     x=Math.imul((wu>>9)&2047,x>>>11)+su-(wu>>>20)
     y=Math.imul((wv>>9)&2047,y>>>11)+sv-(wv>>>20)
     if(x<32768)x=x<<16|words[r++]
     if(y<32768)y=y<<16|words[s++]
    }
   }
  }
  out[left]=out[right+half];out[left+half+1]=out[right+1]
  out[right]=out[left+half];out[right+half+1]=out[left+1]
  if(j%32===31)yield
 }
 if(x!==32768||y!==32768||r!==split||s!==words.length)invalid()
 if(!littleEndian){
  const view=new DataView(out.buffer)
  for(let i=0;i<out.length;i++)view.setUint32(i*4,out[i],true)
 }
 return new Uint8Array(out.buffer)
}
