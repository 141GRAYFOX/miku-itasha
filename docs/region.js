const provinces=["北京", "天津", "河北", "山西", "内蒙古", "辽宁", "吉林", "黑龙江", "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南", "湖北", "湖南", "广东", "广西", "海南", "重庆", "四川", "贵州", "云南", "西藏", "陕西", "甘肃", "青海", "宁夏", "新疆", "台湾", "香港", "澳门"]
function region(city){
 const first=city.split(/[、，,／/]/)[0].trim()
 return provinces.find(v=>first.startsWith(v))||(/^佛山/.test(first)?'广东':/^苏州/.test(first)?'江苏':'海外及其他')
}
