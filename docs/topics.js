const seriesRules=[
 ['赛车未来',/赛车未来|赛车初音|racingmiku/],['雪未来',/雪未来|雪初音|雪miku/],
 ['魔法未来',/魔法未来|magicalmirai/],['未来有你',/未来有你/],
 ['樱未来',/樱未来|樱miku|樱初音|樱花初音/],['公式服',/公式服|公式初音/],
 ['MIKU EXPO',/expo/],['初音未来交响乐',/交响乐/],['Digital Stars',/digitalstars?/],
 ['草莓初音',/草莓(初音|miku|音|未来)/],['玉桂狗联动',/玉桂/],['宝可梦联动',/宝可梦/],
 ['千本樱',/千本樱/],['啤酒烧烤',/啤酒烧烤/],['私设 / 自设',/私设|自设/]
]
const roles=[
 ['初音未来',/初音|miku|赛车未来|雪未来|樱未来|草莓音/],['巡音流歌',/巡音/],['镜音铃',/镜音铃|镜音双子/],
 ['镜音连',/镜音连|镜音双子/],['重音 Teto',/重音|teto/],['洛天依',/洛天依/],['KAITO',/kaito/],['MEIKO',/meiko/]
]
const brands='兰博基尼 凯迪拉克 斯巴鲁 英菲尼迪 特斯拉 保时捷 马自达 比亚迪 雷克萨斯 路特斯 雪佛兰 迈凯轮 科尔维特 阿维塔 方程豹 斯柯达 丰田 本田 日产 长安 长城 奔驰 宝马 奥迪 大众 领克 小米 小鹏 深蓝 吉利 极氪 蔚来 五菱 福特 铃木 雷诺 现代 别克 沃尔沃 川崎 传祺 哈弗 荣威 名爵 腾势 智界 享界 春风 赛力斯 问界 零跑 埃安 红旗 东风 哪吒 奇瑞 捷豹 宝骏 标致 三菱 MINI KTM'.split(' ')
const topics=new Map()
const garages=new Map()
const ownerKey=c=>JSON.stringify([c[0],c[1]])
for(const c of cars){
 const raw=rankKey(c[3])
 const model=rankLabel(2,c[2])
 const brand=brands.find(b=>rankKey(model).startsWith(rankKey(b)))||(/^广汽传祺/.test(model)?'传祺':'')
 const series=seriesRules.filter(([,r])=>r.test(raw)).map(([v])=>v)
 const characters=roles.filter(([,r])=>r.test(raw)).map(([v])=>v)
 const years=[...new Set(raw.match(/(?:19|20)\d{2}/g)||[])].map(y=>y+' 年')
 topics.set(c[5],{series,characters,years,brand:brand?[brand]:[]})
 const k=ownerKey(c)
 if(!garages.has(k))garages.set(k,[])
 garages.get(k).push(c)
}
function tagList(c){return Object.values(topics.get(c[5])).flat()}
const seriesCounts=seriesRules.map(([label])=>[label,cars.filter(c=>topics.get(c[5]).series.includes(label)).length]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1])
