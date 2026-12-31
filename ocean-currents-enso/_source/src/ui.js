import {labels,years,sign,course,basins,worldTemp,temp,delta,zcol,sal,climate,india,band,worldSample} from './data.js'
import {PAC,stations,routeAt,counterID,oceanSeason,worldDate} from './tropics.js'
import {groups,inPair} from './observations.js'
import {months,january,july,sample,cellAt} from './monsoon.js'
import {thermalScale} from './daily.js'
import {regions,favorites,siteName} from './regions.js'
export const $=q=>document.querySelector(q)
const icons={
 wipe:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M12 2v20M8 10l-2 2 2 2m8-4 2 2-2 2"/>',
 duo:'<circle cx="5.5" cy="17.5" r="3.2"/><circle cx="18.5" cy="6.5" r="3.2"/><path d="m8 15.5 8-7" stroke-dasharray="2.1 2.1"/>',
 lens:'<path d="M4 17c2.6 3.4 8.6 4.3 12.7 1.4 3.3-2.2 4.9-7.6 1-10.6-3.8-3-9.6-.7-9.5 3.1.1 3.2 4.5 3.6 5.3 1.1M3 13c-1-7.6 9-13 16-8M12 16c3 .3 5-2.2 4.7-4.4"/>',
 locate:'<circle cx="12" cy="12" r="9.2"/><path d="M9.7 9.7 17 7l-2.7 7.3L7 17Z"/>',
 grid:'<circle cx="12" cy="12" r="9.5"/><path d="M3 9h18M3 15h18M12 2.5a13 13 0 0 0 0 19 13 13 0 0 0 0-19Z"/>',
 light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
 minus:'<path d="M5 12h14"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 gyre:'<path d="M3 10a9 8 0 0 1 16-3l1.8 3m-.1-5v5h-5M21 14a9 8 0 0 1-16 3l-1.8-3m.1 5v-5h5"/>',
 earth:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15.4 15.4 0 0 1 0 18A15.4 15.4 0 0 1 12 3Z"/>',
 box:'<path d="m12 2 9.5 5v10L12 22 2.5 17V7L12 2ZM2.5 7l9.5 5 9.5-5M12 12v10M2.5 12l9.5 5 9.5-5"/>',
 flow:'<path d="M2 7c4 0 5-5 10-2s6 3 10 0M2 13c4 0 5-5 10-2s6 3 10 0M2 19c4 0 5-5 10-2s6 3 10 0"/>',
 layers:'<path d="M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="2.8"/>',
 play:'<path d="M7 4v16l13-8L7 4Z" stroke-width="2"/>',
 undo:'<path d="M4 10a8 8 0 1 1 1.2 7M4 4v6h6" />',
 eye:'<path d="M2 12S5.5 5 12 5s10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 full:'<path d="M3.5 9V3.5H9M15 3.5h5.5V9M20.5 15v5.5H15M9 20.5H3.5V15"/>',
 exit:'<path d="M3 9h6V3M15 3v6h6M21 15h-6v6M9 21v-6H3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v-.2" stroke-width="2.1"/>',
 front:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 14c6 0 11-3 20-4"/>',
 path:'<path d="M3 18c6-13 11 6 17-11m-6 2 6-2 1 6"/>',
 text:'<path d="M4 8V5h16v3M12 5v14M8 19h8"/>',
 wind:'<path d="M2 8h10a3 3 0 1 0-3-3m-7 7h17a3 3 0 1 0-3-3M3 16h8a3 3 0 1 1-3 3"/>',
 drops:'<path d="M6 14a4 4 0 1 1 1-7.9 5.5 5.5 0 0 1 10.5 1A3.5 3.5 0 0 1 18 14ZM7 18l-1 2m6-2-1 2m6-2-1 2"/>',
 up:'<path d="M6 20V5m-4 4 4-4 4 4m7 11V5m-4 4 4-4 4 4"/>',
 compare:'<path d="M2 16C11 16 13 6 22 6M2 8h3m4 1 3 2m4 2 2 1 4 1"/>',
 close:'<path d="M6 6l12 12M18 6 6 18"/>',
 ruler:'<path d="m5 20-2-2a2 2 0 0 1 0-3L15 3a2 2 0 0 1 3 0l3 3a2 2 0 0 1 0 3L9 21a2 2 0 0 1-3 0ZM6 12l3 3M10 8l3 3M14 4l3 3"/>',
 temp:'<path d="M14.5 13V5a3 3 0 1 0-6 0v8a5 5 0 1 0 6 0ZM11.5 9v9m7-12h3m-3 4h2"/>',
 flat:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2V5ZM9 3v15m6-12v15"/>',
 reset:'<path d="M5 12h14M12 5v14"/>'
}
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>'
const btn=(k,name,on,ico='',a='',title=name)=>'<button data-a="'+k+'" '+(on==null?'':'aria-pressed="'+on+'" ')+a+' title="'+title+'">'+(ico?svg(ico):'')+name+'</button>'
const pair=(k1,k2,n1,n2,second)=>'<div class="seg">'+btn(k1,n1,!second)+btn(k2,n2,second)+'</div>'
const key=(label,col,dash='')=>'<span><i class="'+dash+'" style="color:'+col+'"></i>'+label+'</span>'
const keys=(...items)=>'<div class="keys">'+items.join('')+'</div>'
function bar(stops,vals,unit){
 const lo=stops[0][0],hi=stops.at(-1)[0],pos=x=>(x-lo)*100/(hi-lo)+'%'
 return '<div class="barWrap">'+unit+'<div class="bar" style="background:linear-gradient(90deg,'+stops.map(([x,c])=>c+' '+pos(x)).join(',')+')">'+vals.map(x=>'<span style="left:'+pos(x)+'">'+x+'</span>').join('')+'</div></div>'
}
const swap=(id,s)=>{const el=$(id);if(el.innerHTML!==s)el.innerHTML=s}
function locationList(){
 const entries=(list,type)=>list.map(([id,name])=>'<button data-'+type+'="'+id+'">'+name+'</button>').join('')
 const topic=(k,short,full)=>'<button data-basin="'+k+'" aria-label="'+full+'" title="'+full+'">'+short+'</button>'
 return '<div><h3>'+svg('earth')+'环流全景</h3>'+entries(regions,'basin')+'</div>'+
  '<div><h3>'+svg('lens')+'流场特写</h3>'+entries(favorites,'site')+'</div>'+
  '<section class="topics" aria-label="流向对照">'+
  '<h3>'+svg('compare')+'赤道逆流</h3>'+topic('pc','太平洋','太平洋赤道逆流')+topic('ac','大西洋','大西洋赤道逆流')+
  '<h3>'+svg('wind')+'北印度洋季风</h3>'+topic('winter','冬季 · 1 月','北印度洋冬季季风洋流，2013 年 1 月')+topic('summer','夏季 · 7 月','北印度洋夏季季风洋流，2013 年 7 月')+'</section>'
}
function viewControls(a){
 const choose='<button class="tool" data-a="places" aria-expanded="false" aria-controls="places" title="海域定位">'+svg('locate')+'海域定位'+svg('down')+'</button>'
 return '<div class="seg" role="group" aria-label="地图视图">'+
  btn('round','地球',!a.flat&&!a.detail)+btn('flat','展开图',a.flat&&!a.detail)+
  btn('lens','流场特写',a.detail,'lens')+'</div>'+choose
}
function zoomButtons(){
 return '<div class="seg zoomButtons" role="group" aria-label="流场缩放">'+
  '<button data-a="out" title="缩小" aria-label="缩小">'+svg('minus')+'</button>'+
  '<button data-a="home" title="缩至全球" aria-label="缩至全球">'+svg('earth')+'<span id="magnification">1×</span></button>'+
  '<button data-a="in" title="放大" aria-label="放大">'+svg('reset')+'</button></div>'
}
export function startUI(){
 $('#places').innerHTML=locationList()
 for(let b of document.querySelectorAll('[data-icon]'))b.insertAdjacentHTML('afterbegin',svg(b.dataset.icon))
 for(let b of document.querySelectorAll('button[title]'))b.setAttribute('aria-label',b.title)
}
export function tools(g){
 const motion=$('[data-a=play]'),full=$('[data-a=full]')
 motion.title=g.play?'暂停流动（空格）':'继续流动（空格）'
 if(g.transition?.type==='cut')motion.title=g.play?'暂停展开（空格）':'继续过渡（空格）'
 motion.setAttribute('aria-label',motion.title);motion.innerHTML=svg(g.play?'pause':'play')
 full.innerHTML=svg(document.fullscreenElement?'exit':'full')
 full.setAttribute('aria-label',full.title=document.fullscreenElement?'退出全屏（F）':'全屏（F）')
}
function layerList(g){
 const s=g.s,a=band(g),data=s.scene==='ocean'&&a.detail?[
 ['traceLine','点选流线','lens'],['bearings','流向箭头','path'],['graticule','经纬网','grid'],['bright','投影增亮','light']
 ]:s.scene==='ocean'?[
 ['paths','洋流主干','path'],['names','洋流名称','text'],['streams','5 m 流场','flow'],['wind','盛行风','wind']
 ]:s.scene==='indian'?[['arrows','流向箭头','path'],['streams','流场','flow'],['box','区域均值','front']]:
 [['wind','信风','wind'],['rain','降水','drops'],['vertical','上升运动','up'],['warm','28 ℃ 暖水东界','temp'],...(inPair(g)?[]:[['values','区域均深','ruler'],['compare','2013 年参照','compare']])]
 const rate=s.scene==='ocean'?'<div class="flowRate">动画速度<div class="seg" role="group" aria-label="动画速度">'+
   btn('slow','0.5×',a.rate===.5)+btn('normal','1×',a.rate===1)+btn('fast','1.5×',a.rate===1.5)+'</div></div>':''
 return '<h3>显示图层<button class="ico" data-a="layers" aria-label="收起图层">'+svg('close')+'</button></h3>'+data.map(([id,label,k])=>{
  const disabled=(s.scene==='pacific'&&!inPair(g)&&a.sheet&&['wind','rain','vertical','warm'].includes(id))||(id==='compare'&&s.date==='201312')
  return '<button data-layer="'+id+'" class="toggle" aria-pressed="'+(!disabled&&a[id])+'" '+(disabled?'disabled':'')+'>'+svg(k)+label+'<i></i></button>'
 }).join('')+rate
}
function annual(g,a){
 // A diverging chart makes a sign change readable at the same station.
 const data=months.map(key=>sample(g.d.indian[key],a.pin)?.u??null)
 const top=Math.max(10,Math.ceil(Math.max(...data.map(x=>Math.abs(x??0)))/10)*10)
 const bars=data.map((x,i)=>{
   const selected=a.seasons?i===0||i===6:months[i]===a.month
   const value=x==null?'无数据':sign(x,1)+' cm/s'
   const label=(i+1)+' 月　'+value
   const h=x==null?0:Math.max(.8,Math.abs(x)/top*47)
   return '<button tabindex="-1" data-annual="'+months[i]+'" aria-label="'+label+'" title="'+label+'" class="'+(selected?'chosen ':'')+(x<0?'west':'east')+'"><b style="height:'+h+'%"></b><small>'+([0,3,6,9,11].includes(i)?i+1:'')+'</small></button>'
 }).join('')
 return '<div class="eastTitle"><span>东向分量</span><span>cm/s</span></div><div class="bars"><div class="eastAxis"><span>+'+top+'</span><span>0</span><span>−'+top+'</span></div>'+bars+'</div>'
}
function pickers(g){
 const s=g.s,isIndia=s.scene==='indian'
 if(inPair(g))return groups.map(([i,j],idx)=>{
   const name=k=>years[k].slice(0,4)+' 年 12 月'+labels[k]
   const title=name(i)+'与'+name(j)
   const duo=k=>'<span class="focusMonth c'+k+'">'+labels[k]+'</span>'
   return '<button data-climates="'+idx+'" aria-label="'+title+'" aria-pressed="'+(s.pacific.pairIndex===idx)+'" title="'+title+'">'+duo(i)+'<i></i>'+duo(j)+'</button>'
 }).join('')
 if(s.scene==='ocean'&&s.ocean.detail)return years.map(t=>'<button data-date="'+t+'" style="--tint:var(--aqua)" aria-pressed="'+(s.date===t)+'"><span>'+t.slice(0,4)+'.12.15</span></button>').join('')
 const yearsHTML=years.map((t,i)=>'<button data-date="'+t+'" style="--tint:var('+['--aqua','--warm','--cool'][i]+')" aria-pressed="'+(s.date===t)+'"><i></i><span>'+t.slice(0,4)+'.12</span>'+labels[i]+'</button>').join('')
 if(s.scene==='ocean'){
   const o=s.ocean
   if(oceanSeason(s)){
     const month=(k,label,color)=>'<button data-a="'+k+'" aria-pressed="'+(o.season===k)+'" style="--tint:var(--'+color+')" aria-label="2013 年 '+label+'"><span>'+label+'</span></button>'
     return '<span class="seasonYear">2013 年</span>'+month(january,'1 月 · 冬季','cool')+month(july,'7 月 · 夏季','warm')
   }
  const scope=o.heat?(o.streams?'流场与海温':'月均海温'):o.streams?'5 m 月均流场':'查看距平'
  return '<span class="timeScope">'+scope+'</span>'+years.map(t=>'<button data-date="'+t+'" style="--tint:var(--aqua)" aria-label="'+scope+' '+t.slice(0,4)+' 年 12 月" aria-pressed="'+((o.streams||o.heat)&&s.date===t)+'"><span>'+t.slice(0,4)+'.12</span></button>').join('')
 }
 if(isIndia)return months.map((t,i)=>{
  const on=s.indian.seasons?(i===0||i===6):s.indian.month===t
  const tint=i===0?'var(--cool)':i===6?'var(--warm)':'var(--aqua)'
  return '<button style="--tint:'+tint+'" data-month="'+t+'" aria-label="2013 年 '+(i+1)+' 月" aria-pressed="'+on+'"><span>'+(i+1)+'<em>月</em></span></button>'
 }).join('')
 return yearsHTML
}
export function atlasLabel(a){
 const el=$('#switches [data-a="lens"]')
 if(!el)return
 const near=(a.flat?a.mapScale:a.zoom)>1.12,match=near||a.gyre
 const label=!a.detail&&stations[a.focus]?'12 月特写':match?'原位特写':'流场特写'
 if(el.lastChild?.nodeValue!==label)el.lastChild.nodeValue=label
 el.title=match||a.focus==null?'查看当前海域 12 月 15 日的日均流场':'定位到所选洋流的日均特写'
 el.toggleAttribute('data-here',near)
}
export function update(g){
 const s=g.s,a=band(g),isIndia=s.scene==='indian',isWorld=s.scene==='ocean',d=climate(g)
 const focus=document.activeElement
 const fkey=focus?.closest('button')?.dataset
 let selector=fkey?.a?'[data-a="'+fkey.a+'"]':fkey?.climates!=null?'[data-climates="'+fkey.climates+'"]':fkey?.month?'[data-month="'+fkey.month+'"]':fkey?.date?'[data-date="'+fkey.date+'"]':fkey?.layer?'[data-layer="'+fkey.layer+'"]':''
 const isDetail=isWorld&&a.detail
 const viaDaily=s.scene==='pacific'&&s.ocean.detail
 const pairView=inPair(g)
 document.body.toggleAttribute('data-pair',pairView)
 if(pairView){
   for(const [k,v] of Object.entries({role:'slider','aria-valuemin':142,'aria-valuemax':274,'aria-orientation':'horizontal'}))g.ui.ink.setAttribute(k,v)
 }else{
   for(const k of ['role','aria-valuemin','aria-valuemax','aria-orientation','aria-valuenow','aria-valuetext'])g.ui.ink.removeAttribute(k)
   g.pairReading=null
 }
 const worldTab=$('nav [data-scene=ocean]')
 worldTab.lastChild.nodeValue=viaDaily?'返回流场':'全球洋流'
 worldTab.title=viaDaily?'回到当前年份的 12 月 15 日，保留原取样点':'全球洋流'
 document.body.dataset.scene=s.scene
 document.body.toggleAttribute('data-detail',isDetail)
 document.body.toggleAttribute('data-atlas',isWorld&&!isDetail)
 document.body.toggleAttribute('data-seasonal',oceanSeason(s))
 document.body.toggleAttribute('data-counter',isWorld&&!isDetail&&counterID(a.focus))
 document.body.toggleAttribute('data-linked',viaDaily)
 document.body.toggleAttribute('data-duo',isDetail&&a.duo)
 document.body.toggleAttribute('data-thermal',isDetail&&a.thermal)
 document.body.toggleAttribute('data-bright',isDetail&&a.bright)
 $('#dates').setAttribute('aria-label',pairView?'对照样本':isDetail?'日均流场日期':isIndia?'2013 年月均流场，可左右拖动切月':oceanSeason(s)?'北印度洋冬夏切换，2013 年':'历史月份')
 $('#seasonGrip').hidden=!(isIndia&&a.seasons)
 $('#monsoonGraph').hidden=!isIndia||(!a.box&&a.pin==null)
 if(isIndia&&!$('#monsoonGraph').hidden)swap('#monsoonGraph',annual(g,a))
 g.ui.ink.setAttribute('aria-label',pairView?'对照经度，左右键每次调整 2 度':isDetail?'日均流场。方向键旋转，按加减号缩放，点按取样。':isIndia?'西印度洋月均流场。点击或拖动海面取样，左右键切月，按 Esc 返回框内平均。':isWorld?'可旋转的全球洋流图':'可旋转的赤道太平洋水体，左右键移动探针，点击固定经度')
 for(let b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(s.scene===b.dataset.scene))
 tools(g)
 swap('#dates',pickers(g))
 let sw='',title='',legend='',note='',data='',extras='',modes=''
 const cap=t=>'<div class="caption">'+t+'</div>',detail=t=>'<div class="small">'+t+'</div>'
 const group=(t,v)=>'<span>'+t+'<b>'+v+'</b></span>'
 const sst=()=>s.anom?bar(delta,[-5,0,5],'海温距平 ℃'):bar(isWorld?worldTemp:temp,isWorld?[-2,10,20,30]:[10,15,20,25,30],isWorld?'海温 ℃':'水温 ℃')
 if(isDetail){
   sw=viewControls(a)
   title=cap('日均流场 · 0.49 m')+'<h2>'+(a.extension?'黑潮延伸体':siteName(g,a.site))+'</h2>'
   if(a.frameLink)title+=btn('origin',a.frameLink==='flat'?'回到展开图':'回到原视角',null,'undo','class="linkGyre"')
   else if(a.site===1)title+=btn('extension',a.extension?'回到黑潮':'放大涡旋',a.extension,'lens','class="linkGyre"')
   else if(a.site==null)title+=btn('kuroshio','近看黑潮',null,'lens','class="linkGyre"')
   title+='<button class="linkGyre" data-a="monthly" hidden></button>'
   legend='<div id="dailyProbe" aria-live="off">点按海面查看流向、流速和位温</div>'
   data=(a.thermal?bar(thermalScale,[-3,5,15,25,34],'位温 ℃'):'')+'<span id="distance" title="按画面中心估算"></span>'
   note=a.duo?'拖动标记调整位置':a.thermal?'':'拖动旋转　·　滚轮或双指缩放'
   extras=btn('bearings','流向箭头',a.bearings,'path','aria-label="流向箭头" data-short="流向"')+btn('duo','双点比较',a.duo,'duo','aria-label="双点比较" data-short="双点"')
   modes=pair('flowTone','heatTone','流纹','位温',a.thermal)+zoomButtons()
 }else if(isWorld){
   sw=viewControls(a)
   const month=worldDate(s),monsoon=oceanSeason(s),counter=counterID(a.focus)
   const pick=a.focus==null?null:routeAt(g.d,a.focus,month)
   const basin=pick&&basins[pick[0]]
   const page=a.heat?'海表温度'+(s.anom?'距平':''):'全球海洋'
   if(monsoon){
    const [x,y,axis,area]=stations[a.focus]
    const m=g.d.indian[month],v=sample(m,cellAt(m,x,y))[axis]
    const dir=axis==='v'?(v<0?'南':'北'):(v<0?'西':'东')
    const coordinate=x+'°E　'+Math.abs(y)+'°'+(y<0?'S':'N')
    title=cap('北印度洋　·　'+(month===july?'西南季风':'东北季风'))+'<h2>'+pick[1]+'</h2>'
    title+=detail(area+'向'+dir+'流　·　主干示意')
    title+=btn('stationPair','同点对照',null,'wipe','class="linkGyre" aria-label="对照'+area+'同一位置的冬夏流向"','打开 '+coordinate+' 1 月与 7 月的完整流向和流速')+
      btn('unpinSeason',g.w<375?'返回':'回到 12 月',null,'undo','class="linkGyre toDetail" aria-label="退出冬夏切换，恢复原月份"','返回原来的 12 月样本')
    data='<div class="spotValue"><span>'+coordinate+'　·　5 m</span><span>'+(axis==='v'?'南北':'东西')+'分量<b>向'+dir+' '+Math.abs(v).toFixed(1)+' cm/s</b></span></div>'
   }else if(counter){
    title=cap((a.focus===PAC?'太平洋':'大西洋')+'　·　自西向东')+'<h2>赤道逆流</h2>'
    title+=btn('gyre',a.gyre?'回到单支':'三支对照',a.gyre,'compare','class="linkGyre"','对照南北赤道暖流与赤道逆流')+
     btn('nearRoute','近看流场',null,'lens','class="linkGyre toDetail"','定位到赤道逆流附近的日均流场')
   }else if(pick){
    const region=pick[2]==='环'?'南大洋':basin
    const caption=(a.gyre?basin:((region?region+'　·　':'')+(pick[2]==='环'?'自西向东':pick[2]+'流')))+(g.w>=920?'　·　示意':'')
    title=cap(caption)+'<h2>'+(a.gyre?'副热带环流':pick[1])+'</h2>'
    if(basin)title+=btn('gyre',a.gyre?'回到单支':'查看环流',a.gyre,'gyre','class="linkGyre"')
    title+=btn('nearRoute','近看流场',null,'lens','class="linkGyre toDetail" aria-label="近看'+pick[1]+'流场"','定位到'+pick[1]+'的日均流场')
   }else{
    title=cap(page)+'<h2>'+(a.paths?'表层环流':a.streams?'近表层流场':a.wind?'盛行风':a.heat?'海温分布':'陆地与海底地形')+'</h2>'
    title+=detail(a.paths?(a.streams?'主干示意　·　细纹为月均流场':'主干示意'):a.streams?'5 m 月平均':'')
   }
   const form=a.flat?'arrow':'current'
   legend=keys(...(a.paths?[key('暖流',course[0],form),key('寒流',course[1],form),key('绕极流',course[2],form),key(g.w<660?'逆流与季风流':'逆流与季风洋流',course[3],form)]:[]),...(a.wind?[key('盛行风','#f9ffff','dashed')]:[]))
   if(a.heat)legend+=sst()
   if(!monsoon)data=a.heat?group('Niño 3.4',sign(worldSample(g).nino)+' ℃'):''
   note=a.flat?(a.heat?'':'滚轮缩放　·　拖动平移'):'拖动旋转　·　滚轮缩放'
   if(!a.flat&&a.paths&&!a.heat&&g.w>=1050)note+='　·　点击洋流聚焦'
   if(pick||a.names||a.heat&&g.w<1800||a.wind&&g.w<1370||g.w<1060)note=''
   modes='<div class="seg">'+btn('plain','地形',!a.heat)+btn('absolute','海温',a.heat&&!s.anom)+btn('anomaly','距平',a.heat&&s.anom)+'</div>'
   extras=btn('names','名称',a.names,'text')+btn('streams','月均流场',a.streams,'flow')
 }else if(isIndia){
   const position=sample(india(g),a.pin)
   const reading=(m,k='')=>{
    if(!m)return '无读数'
    const pos=m.index==null?'区域平均':m.x+'°E，'+(Math.abs(m.y)<.05?'赤道':Math.abs(Math.round(m.y*10)/10)+'°'+(m.y<0?'S':'N'))
    return k+pos+'，流向'+m.direction+'，流速'+m.speed.toFixed(1)+' cm/s'+(a.salt&&m.salt!=null?'，盐度'+m.salt.toFixed(2)+' ‰':'')
   }
   const compare=a.seasons,selected=a.pin!=null
   const label=compare?(g.w<480?'冬夏':'1 月与 7 月'):Number(a.month.slice(4))+' 月'
   title=cap('2013 年 '+label+'　·　5 m')+'<h2>季风洋流</h2>'
   title+=detail(compare?'拖动分界线对照冬夏':'点选海面，拖动取样')
   title+=btn('somali',selected?'返回区域均值':'索马里沿岸取样',null,selected?'undo':'locate','class="linkGyre"')
   title+='<span class="reading">'+(compare?[january,july].map((k,i)=>reading(sample(g.d.indian[k],a.pin),i?'7 月':'1 月')).join('。'):selected||a.box?reading(position):'')+'</span>'
   sw=pair('velocity','salt','流场','叠加盐度',a.salt)+
    btn('seasonMap','冬夏主干',null,'earth','class="tool" aria-label="在全球图上查看北印度洋冬夏主干"','在全球图上切换 1 月和 7 月的季风洋流')
   legend=a.salt?bar(sal,[31,33,35,37,39],'盐度 ‰'):keys(key('5 m 近表层流向','#89dfd6','arrow'))
   if(compare){
    if(selected&&a.salt){
     const show=k=>{const v=sample(g.d.indian[k],a.pin)?.salt;return v!=null?v.toFixed(2)+' ‰':'无数据'}
     data=group('1 月',show(january))+group('7 月',show(july))
    }
    note=''
   }else if((a.box||selected)&&position){
    data=group('东向',sign(position.u,1))+group('北向',sign(position.v,1)+' cm/s')
   }
   extras=btn('box','区域均值',a.box&&!selected,'front','aria-label="区域均值"')
   modes=btn('seasons','冬夏对照',compare,'wipe','class="tool" aria-label="冬夏对照"')
 }else if(pairView){
   sw='<div class="seg">'+btn('volume','海水剖面',false)+btn('sheet','20 ℃ 等温面',false)+btn('paired','海气对照',true)+'</div>'
   title='<h2>海气对照</h2><span class="hints">拖动经度线，比较同一位置</span>'
   legend=bar(temp,[10,15,20,25,30],'位温 ℃')+keys(key('20 ℃ 等温面','#f7ffff'),...(a.warm?[key('28 ℃ 暖水东界','#ffe1a0')]:[]))
   data='<span>相同深度比例　·　垂直尺度已夸大</span>'
   modes='<span class="inspectLabel">立体查看</span>'+btn('upperMonth','上图',null,'box','aria-label="上图的立体剖面"')+btn('lowerMonth','下图',null,'box','aria-label="下图的立体剖面"')
 }else{
   const n=years.indexOf(s.date),angle=a.pitch<.8&&Math.abs(a.yaw)<.8
   sw='<div class="seg">'+btn('volume','海水剖面',!a.sheet)+btn('sheet','20 ℃ 等温面',a.sheet)+btn('paired','海气对照',false)+'</div>'+btn('angle',angle?'立体':'正视',angle,angle?'box':'front','class="tool"')
   title=cap('Niño 3.4　海温距平')+'<strong class="'+['aqua','coral','blue'][n]+'">'+sign(d.nino)+' <small>℃</small></strong>'
   legend=a.sheet?bar(zcol,[0,50,100,150,200,260],'深度 m'):bar(temp,[10,15,20,25,30],s.ocean.heat&&!s.anom?'水温 ℃':'位温 ℃')
   if(!a.sheet&&s.anom)legend+=bar(delta,[-5,0,5],'海温距平 ℃')
   if(!a.sheet&&a.vertical)data=group('东部 50 m 上升速度',d.section.w50.toFixed(2)+' m/日')
   if(a.sheet)data=group('东西均深差',(d.section.west-d.section.east).toFixed(1)+' m')
   legend+=keys(key(a.sheet?'赤道边缘':'20 ℃ 等温面','#eefeff'),...(!viaDaily&&!a.sheet&&a.warm&&g.w>1080&&!s.anom?[key('28 ℃ 暖水东界','#ffe1a0')]:[]),...(a.compare&&n!==0?[key('2013 参照','#ded4ff','dashed')]:[]))
   if((!s.anom||a.sheet)&&g.w>1320)note='垂直尺度已夸大'
   extras=btn('compare','2013 参照',a.compare&&n!==0,'compare',n===0?'disabled':'')
   modes=a.sheet?'':'<div class="seg">'+btn('plain','水面',!s.ocean.heat,'','aria-label="示意水面，剖面保留实际位温"')+btn('absolute','海温',s.ocean.heat&&!s.anom)+btn('anomaly','距平',s.ocean.heat&&s.anom)+'</div>'
 }
 swap('#switches',sw);swap('#readout',title);swap('#legend',legend);swap('#note',note)
 swap('#instrument',data);swap('#extras',extras);swap('#modes',modes);swap('#layers',layerList(g))
 if(isWorld&&!isDetail)atlasLabel(a)
 if(!$('#places').hidden)$('[data-a=places]')?.setAttribute('aria-expanded','true')
 g.switchWidth=$('#switches').offsetWidth
 if(selector&&focus!==document.activeElement)$(selector)?.focus({preventScroll:true})
}
export function showInfo(g){
 const s=g.s.scene
 let desc=s==='ocean'?
 '<p><b>洋流主干</b>　地球上的浅色标记和展开图箭头都指向下游。点选洋流聚焦，点空白取消。珊瑚色、蓝色表示暖流和寒流，青绿表示南极绕极流。浅金标出赤道逆流和北印度洋随季风变化的三段流向，不编码水温。主干、盛行风为大尺度示意，动画快慢不代表实际流速。</p>'+
 '<p><b>赤道逆流</b>　在「海域定位」选择太平洋或大西洋。赤道逆流位于南北赤道暖流之间，在赤道以北向东流，与两侧暖流反向。它是近表层海流，与赤道潜流不同。大西洋这支逆流有明显季节变化，1 月不画横贯海盆的主干。</p>'+
 '<p><b>北印度洋</b>　点选浅金色季风洋流，切换 2013 年 1 月与 7 月。斯里兰卡以南的季风洋流冬季向西、夏季向东，索马里沿岸冬季向南、夏季向北。赤道以南的东向逆流与夏季西向流表示不同月份的典型流向。三段示意不代表同一水团的闭合轨迹。</p>'+
 '<p><b>怎样读数</b>　圆标处取 GODAS 原网格 5 m 月均流速的一个水平分量。「同点对照」打开当地两个月的合成流向和流速。点返回或空白处恢复原 12 月样本。流场特写和赤道剖面仍使用 12 月资料。</p>'+
 '<p><b>细流线</b>　根据 NCEP GODAS 5 m 月平均水平流速绘制，只代表当月局部流向，速度差异已压缩。细流线和鼠标近似读数使用 1° 采样，和示意主干、原网格单点读数会有差别。冬夏切换时海温、距平和月均流场同步更新。</p>':
 s==='indian'?'<p><b>西印度洋</b>　点「冬夏主干」可在全球图上对照典型流向。NOAA NCEP GODAS，2013 年 1 至 12 月，5 m 深度。沿月份栏或分量图拖动切换月份。选择「冬夏对照」可拖动分界线，左边为 1 月，右边为 7 月。月份均为当年独立的月均场。</p><p><b>同地比较</b>　点海面或拖动圆标，取最近速度格点，缺测或陆地不取样。盐度为质量分数乘 1000，取相邻盐度网格的值。经纬度显示到约 0.1°。箭头长度经过压缩。流纹按当月局地流速插值，不表示跨月漂流。</p><p><b>区域均值</b>　框示 3°–8°N、48°–54°E 的索马里外海。85 个有效速度格点按纬度余弦加权，先平均东向、北向分量，再求合成速度和方向。方位名按 16 个方位近似，指针按实际分量定向。东、北为正。东向分量图中，零线以上向东，以下向西。</p>':
 '<p><b>水体</b>　140.5°E 至 85.5°W，赤道至 20°N。正面为 2°S–2°N 纬带平均的 GODAS 位温，采用平行投影，垂直尺度与南北宽度均夸大。侧面、海表和等温面的浅灰缺口表示陆地或无有效网格。20 ℃ 等温面用于指示温跃层位置。</p><p><b>等温面</b>　每隔 1° 取一个中心纬度，以南北各 2° 范围求平均位温，在相邻深度之间线性估计首次穿过 20 ℃ 的深度。西部 150°–170°E，东部 120°–100°W。探针按同一条经线取海表格点和剖面插值。</p><p><b>海气</b>　云雨疏密表示 GPCP 赤道带（5°S–5°N）月平均降水的相对分布。信风按 CPC 中部 850 hPa 指数相对常年示意。单支上升箭头表示东部 2°S–2°N、120°–100°W 区域内 50 m 深处的垂向流速均值，取自 GODAS。箭长只在该指标的不同月份间比较，不能与风箭头或水平流速直接比较。云形、粒子和运动时间示意。</p>'
 const common='<p><b>资料</b>　NOAA ERSSTv5 海表温度与 CPC Niño 3.4，距平以 1991–2020 年同期为基准。历史样本供比较，不能用单月值认定事件。地形由 GMT Earth Relief 06m（SRTM15+ v2.7，Tozer 等，2019）与 Natural Earth 1∶5000 万陆地边界绘制。</p>'
 if(s==='ocean')desc='<p><b>A—B 赤道剖面</b>　点按进入。选区完整可见时，可按住虚线下拉，松手停住。用滑杆控制展开程度，切换样本可比较同一深度范围。</p>'+desc
 if(s==='ocean'&&g.s.ocean.detail){
  desc='<p><b>海表日均流场</b>　2013、2015、2022 年 12 月 15 日各一张，水深约 0.49 m。来自 Copernicus Marine GLORYS12V1 再分析，水平网格 1/12°。此处使用日均值，地球和展开图中的细流线使用 GODAS 5 m 月均值。两者可有差异。</p>'+
  '<p><b>怎样读图</b>　流丝沿当日的局部水平流向移动，强流通常更亮。亮度也受纹理影响，动画速度经过压缩。海域名称用于定位，流丝不表示跨日水团轨迹，也不表示海温。切换日期后，取样点和视角保持不变。</p>'+
  '<p><b>点选流线</b>　点按海面固定一个格点，沿该日日均速度场向前、向后计算局部流线。金色箭头标示方向。遇到陆地、无效网格或流速很小的区域时停止。它不能预测浮标今后的行程。图层可关闭此功能。</p><p><b>读取流速</b>　按最近格点显示近似值，缺测处留空。方位从正北顺时针计，90° 表示流向正东。打开流向箭头可检查局部流向。点按固定，再点同一处清除。比例尺按画面中心估算。</p>'+
  '<p><b>从海面看赤道剖面</b>　在赤道太平洋 2°S–2°N、140.5°E 至 85.5°W 之间固定一个海面点，可进入同月的赤道剖面。按钮显示实际探针经度，按最接近的可用 2° 经度取样。剖面为 GODAS 纬带月平均。点「返回流场」保留原点，显示当前年份的 12 月 15 日。</p>'+
  '<p><b>位温与双点比较</b>　底色和读数采用同一天、同一深度的海水位温。位温以海面为参考压力，格点值保留到 0.1 ℃。选「双点比较」后点按两处海面，或拖动两枚标记。从「海域定位」打开特写可使用该海域的预设点。切换日期保留坐标，切换特写海域会换用当地的预设点。点按缩放倍数可返回全球。温差为两读数之差的绝对值，距离按球面大圆计算。温度不同于寒暖流分类，判断寒暖性质还需比较周边水域。</p>'+
  '<p><b>资料</b>　Generated using E.U. Copernicus Marine Service Information<br>GLORYS12V1 · GLOBAL_MULTIYEAR_PHY_001_030<br>DOI 10.48670/moi-00021<br>地形来自 GMT Earth Relief 01m、06m 与 Natural Earth 1∶1000 万、1∶5000 万海岸。</p>'
 }else if(s==='ocean'){
  desc='<p><b>海域定位</b>　选择海域后镜头平滑移至该处。缩放时可用滚轮、双指或右侧加减按钮。展开图放大后可拖动平移。点倍率或按 0 还原视野。选中洋流后点「近看流场」，查看同年 12 月 15 日约 0.49 m 深的日均流场。点「原位特写」从当前地点查看日均场。地球沿用原有视角，展开图进入球面时保留地图中心。点「回到原视角」或「回到展开图」恢复选择和倍率。</p>'+desc
 }
 if(s==='pacific')desc='<p><b>海表与剖面</b>　「水面」用蓝色表现水波和反光。选「海温」或「距平」可查看海表数据，正视时显示在 0 m 线上方的窄色带。水下始终按位温着色。点击剖面固定经度，再点同一格取消。</p>'+desc
 if(s==='pacific')desc='<p><b>海气对照</b>　上、下图各是一年 12 月的月均资料，使用相同经度、深度和温标。选两期样本，点海面或拖动竖线，左右键每次移动 2°。选「上图」或「下图」可沿同一经度回到立体剖面。历史样本用来对照分布，不能追踪同一团水。</p>'+
  '<p><b>暖水东界</b>　金线标出 GODAS 赤道南北各 2° 平均、5 m 深处从西端连片延伸的 28 ℃ 及以上暖水。边界在相邻格点间插值，位置取整度。对照图读数与金线使用同一份 5 m 位温。立体剖面另列 ERSSTv5 赤道海表格点，两者的深度和平均范围不同。</p>'+
  '<p><b>强雨带与读数</b>　GPCP 月均降水取赤道南北各 5° 的纬带。横括线标出图内连续 4 格、约 10° 经度的最高平均降水区。单点读数在相邻格点间插值，单位为毫米每天。信风与东部上升速度均为区域指标，不随经度线改变。</p>'+desc
 const actions='<p class="small">空格暂停　R 复位　H 专注　F 全屏　Esc 返回<br>数据快照及复算方法保存在项目资料目录。</p>'
 $('#details article').innerHTML='<h2>数据与表示方法</h2>'+desc+(s==='ocean'&&g.s.ocean.detail?'':s==='indian'?'<p>地形来自 GMT Earth Relief 06m 与 Natural Earth。</p>':common)+actions
 $('#details').showModal()
}
