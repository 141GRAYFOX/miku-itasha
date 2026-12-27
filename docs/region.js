const provinces=["北京", "天津", "河北", "山西", "内蒙古", "辽宁", "吉林", "黑龙江", "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南", "湖北", "湖南", "广东", "广西", "海南", "重庆", "四川", "贵州", "云南", "西藏", "陕西", "甘肃", "青海", "宁夏", "新疆", "台湾", "香港", "澳门"]
const cityPrefixes={
 广东:'东莞 深圳 佛山 广州 湛江 茂名 中山 惠州 珠海 汕头',
 江苏:'苏州 南京 邳州 徐州 泰州 扬州 盐城 无锡',
 浙江:'杭州 绍兴 宁波 温州 义乌',福建:'福州 厦门 南平',
 湖南:'长沙 株洲 邵阳',海南:'海口',四川:'成都',湖北:'武汉',
 安徽:'合肥',辽宁:'沈阳 大连',吉林:'长春 延边',江西:'南昌'
}
const citiesByName=new Map(Object.entries(cityPrefixes).flatMap(([p,names])=>names.split(' ').map(n=>[n,p+n])))
const placeCache=new Map()
function cityList(raw){
 if(placeCache.has(raw))return placeCache.get(raw)
 const pieces=raw.split(/[、，,／/;；|｜]+/).map(s=>s.trim()).filter(Boolean)
 const places=new Set()
 for(const piece of pieces){
  const name=citiesByName.get(piece)||piece
  places.add(rankLabel(1,name))
 }
 // A province and its own city refer to one activity location.
 for(const name of places)if(provinces.includes(name)&&[...places].some(p=>p!==name&&p.startsWith(name)))places.delete(name)
 const result=[...places]
 placeCache.set(raw,result)
 return result
}
function regionListFor(raw){
 return [...new Set(cityList(raw).map(place=>provinces.find(p=>place.startsWith(p))||'海外及其他'))]
}
