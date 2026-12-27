export const littleEndian=new Uint8Array(Uint16Array.of(1).buffer)[0]===1
export const invalid=()=>{throw Error('日均格点数据异常')}
export function readWords(bytes){
 if(bytes.byteLength<12||(bytes.byteLength&1))invalid()
 let words
 if(littleEndian&&!(bytes.byteOffset&1))words=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
 else{
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  words=new Uint16Array(bytes.byteLength/2)
  for(let i=0;i<words.length;i++)words[i]=view.getUint16(2*i,true)
 }
 return words
}

// Ten gradient classes. Each slot packs cumulative frequency, frequency and
// residual into 11 + 11 + 9 bits. State stays in [2^15, 2^31) after refill.
export function model(words,pos,end,alphabet){
 if(pos+10*alphabet+2>end||end>words.length)invalid()
 const table=new Uint32Array(2048*10)
 for(let offset=0;offset<table.length;offset+=2048){
  let sum=0
  for(let i=0;i<alphabet;i++){
   const freq=words[pos++]
   if(!freq)continue
   if(freq>2047||sum+freq>2048)invalid()
   table.fill((sum<<20)|(freq<<9)|i,offset+sum,offset+sum+freq)
   sum+=freq
  }
  if(sum&&sum!==2048)invalid()
 }
 const state=words[pos]|words[pos+1]<<16
 if(state<32768)invalid()
 return {table,state,pos:pos+2}
}
