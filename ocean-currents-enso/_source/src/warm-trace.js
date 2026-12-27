// The gold trace and the probe use the very same projected meridian in
// both section renderers. Depth is projected first, not painted at y=0.
import {lon,clamp} from './data.js'
import {font,path,text} from './draw.js'
export function warmTrace(c,{left,right,x,y,angle,fs,depth,short=false,brief=false,tiny=false,probe=null}){
 const span=right-left
 if(!(span>0)||x==null)return
 path(c,[[left,y],[x,y]],'#502e2194',fs*.40)
 path(c,[[left,y],[x,y]],'#ffe1a0',fs*.25)
 path(c,[[x-fs*.40,y-1],[x+fs*.4,y-1],[x,y+fs*.62]],null,0,[],'#ffe1a0')
 if(tiny)return
 const a=lon(Math.round(angle))
 const label=brief?a:'28 ℃ 暖水东界  '+a
 const size=fs*(short?.83:.92)
 c.font=font(size,600)
 const wd=c.measureText(label).width
 const side=x>left+span*.57?-1:1
 const px=clamp(x+side*(wd/2+fs*.48),left+wd/2+3,right-wd/2-3)
 const py=y+Math.min(fs*1.31,depth*.26)
 path(c,[[x,y+fs*.5],[x,py],[px-side*(wd/2+.1*fs),py]],'#4f3424bf',1.35)
 if(probe!=null&&Math.abs(px-probe)<wd/2+.15*fs){
  c.beginPath();c.roundRect(px-wd/2-fs*.28,py-size*.68,wd+fs*.56,size*1.36,size*.29)
  c.fillStyle='#622e21b3';c.fill()
 }
 text(c,label,px,py,size,'#fff2ca','center',600,'#602d24db')
}
