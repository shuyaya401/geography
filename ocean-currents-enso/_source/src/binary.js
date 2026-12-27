// Thirteen bits fit in a pair of printable, single-byte characters.
// No whitespace, '<' (HTML raw text terminator), '$' or '~' in the payload.
// '~' marks a packet, followed by 'A' + number of unused high bits.
const digit=new Uint8Array(91),low=new Uint16Array(128).fill(8192),high=low.slice()
for(let c=33,i=0;c<126;c++){
 if(c===36||c===60)continue
 digit[i]=c
 low[c]=i;high[c]=91*i++
}
export function encodeBinary(bytes){
 const count=Math.ceil(bytes.length*8/13),text=new Uint8Array(2+2*count)
 text[0]=126;text[1]=65+count*13-bytes.length*8
 for(let i=0,j=2,buffer=0,bits=0;j<text.length;j+=2){
  while(bits<13){buffer|=bytes[i++]<<bits;bits+=8}
  const pair=buffer&8191
  text[j]=digit[pair%91];text[j+1]=digit[(pair/91)|0]
  buffer>>>=13;bits-=13
 }
 return new TextDecoder().decode(text)
}
export function decodeBinary(text){
 if(text[0]!=='~'){
  // Source and Vite development mode keep the original base64.
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(text)
  const raw=atob(text),out=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
  return out
 }
 const pad=text.charCodeAt(1)-65,nbits=(text.length-2)/2*13-pad
 if(!(pad>=0&&pad<13)||text.length%2||nbits<0||nbits%8)throw Error('本地数据包长度异常')
 const result=new Uint8Array(nbits/8)
 let buffer=0,bits=0,at=0
 for(let i=2;i<text.length;i+=2){
  const pair=low[text.charCodeAt(i)]+high[text.charCodeAt(i+1)]
  if(!(pair<8192))throw Error('本地数据包字符异常')
  buffer|=pair<<bits
  bits+=13
  result[at++]=buffer
  buffer>>>=8;bits-=8
  if(bits>=8&&at<result.length){
    result[at++]=buffer
    buffer>>>=8;bits-=8
  }
 }
 if(buffer!==0||at!==result.length)throw Error('本地数据包结尾异常')
 return result
}

// Each 3,600-sample terrain row starts with an absolute height.
// The first row stores successive differences. The others predict from
// the average of the left and upper sample, rounded down, modulo 256.
export function restoreHeight(field){
 if(field.length!==3600*1800)throw Error('地形尺寸异常')
 for(let i=1;i<3600;i++)field[i]+=field[i-1]
 for(let j=3600;j<field.length;j+=3600){
  let value=field[j]
  for(let i=j+1;i<j+3600;i++)field[i]=value=(field[i]+((value+field[i-3600])>>>1))&255
 }
 return field
}
