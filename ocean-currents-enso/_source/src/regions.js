import {PAC,ATL,MONSOON} from './tropics.js'
// The original 25 routes, the five additions, then the equatorial section.
// These are camera centres, not claims that a whole current has one velocity.
export const sites=[
 [-145,13,6.5], // 0 北赤道暖流
 [145.2,35.3,12], // 1 日本暖流
 [155,36.8,10.5], // 2 北太平洋暖流
 [-123.5,33,8.7], // 3 加利福尼亚寒流
 [-126,-5.5,6], // 4 南赤道暖流
 [155.6,-28.8,9], // 5 东澳大利亚暖流
 [-121,-48,6.7], // 6 南太平洋西风漂流
 [-78.6,-11.4,8.8], // 7 秘鲁寒流
 [-41,14,6.8], // 8 北赤道暖流
 [-72,35.7,11], // 9 墨西哥湾暖流
 [-38,47.3,6], // 10 北大西洋暖流
 [-16,27,8], // 11 加那利寒流
 [-20,-7.25,6.7], // 12 南赤道暖流
 [-45,-26,7.8], // 13 巴西暖流
 [-29,-42.2,7], // 14 南大西洋西风漂流
 [11,-25,7.6], // 15 本格拉寒流
 [76,-13.8,6.4], // 16 南赤道暖流
 [39.8,-19,8.2], // 17 莫桑比克暖流
 [26.2,-36.5,10], // 18 厄加勒斯暖流
 [49.6,-40.8,7.8], // 19 南印度洋西风漂流
 [109.8,-26.8,8], // 20 西澳大利亚寒流
 [150,43.2,10], // 21 千岛寒流
 [-142,56,8.3], // 22 阿拉斯加暖流
 [-53.8,53,7.7], // 23 拉布拉多寒流
 [-62,-58,7.8], // 24 南极绕极流
 [-145,6.5,8.2], // 25 太平洋赤道逆流
 [-31,6.4,9], // 26 大西洋赤道逆流
 [79,4,11], // 27 北印度洋季风洋流
 [49.4,4.4,10.4], // 28 索马里洋流
 [65,-3,9.1], // 29 印度洋赤道附近
 [-120,1.5,6], // 赤道太平洋剖面
]
export const equatorSite=sites.length-1
// Controlled map flights. Each member carries an independent zoom for the
// globe and the unfolded view. January and July share precisely the same pose.
export const topics=[
 ['pc','太平洋',-155,4,PAC,1.12,1.93],
 ['ac','大西洋',-33,4.5,ATL,1.78,3.5],
 ['winter','冬季',69,5.5,MONSOON,1.88,4.3,'201301'],
 ['summer','夏季',69,5.5,MONSOON,1.88,4.3,'201307']
]
export const regions=[
 ['np','北太平洋',-167,23,1],
 ['na','北大西洋',-42,27,9],
 ['sp','南太平洋',-130,-26,7],
 ['sa','南大西洋',-18,-24,13],
 ['si','南印度洋',73,-25,18],
 ['so','南大洋',-15,-76,24]
]
export const favorites=[
 [1,'日本暖流 · 黑潮'],[9,'墨西哥湾暖流'],[18,'厄加勒斯暖流'],
 [7,'秘鲁寒流'],[equatorSite,'赤道太平洋'],[24,'德雷克海峡']
]
export function siteName(g,id){
 if(id==null)return '表层流场'
 return favorites.find(x=>x[0]===id)?.[1]??g.d.routes[id][1]
}
