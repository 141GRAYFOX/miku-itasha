// One bucket per vehicle and dimension. Never rewrite the source records.
const rankFields=['','area','model','theme']
const rankNames=['','地区','车型','主题']
const rankRules=[
 [],
 [['广东佛山','佛山'],['江苏苏州','苏州'],['江苏南京','江苏南京溧水'],['江苏扬州','江苏扬州江都'],['江苏苏州','江苏苏州张家港'],['海南海口','海南/海口'],['上海','上海市'],['重庆','重庆市'],['北京','北京市'],['天津','天津市']],
 [['小米SU7'],['小米SU7 Ultra'],['小米YU7'],['小米YU7 GT'],['大众CC'],['凯迪拉克CT5'],['哪吒GT'],['宝马325Li'],['宝马2系','宝马二系'],['斯巴鲁BRZ'],['深蓝SL03'],['深蓝S07'],['春风450SR'],['长安UNI-V','长安Univ'],['特斯拉 Model 3'],['特斯拉 Model Y'],['特斯拉 Model 3P'],['路特斯Emira'],['东风奕派eπ008','东风eπ008'],['比亚迪海豹06','海豹06'],['吉利银河E5','银河E5'],['吉利帝豪','帝豪'],['铃木北斗星','北斗星'],['本田幼兽','幼兽'],['蔚来萤火虫','萤火虫'],['奔驰AMG A35L','奔驰A35L'],['奔驰AMG GT50','奔驰GT50'],['广汽传祺影豹R','影豹R','传奇影豹R','传祺影豹R'],['川崎Ninja 400','ninja400','川崎忍4','忍者400'],['哈弗H6','哈佛H6'],['哈弗H5','哈佛H5']],
 [['草莓初音','草莓音','草莓miku','草莓未来','草莓初音未来'],['樱未来','樱miku','樱初音','樱花初音'],['雪未来','雪miku','雪初音'],['宝可梦联动','宝可梦miku','宝可梦初音'],['玉桂狗联动','玉桂miku','玉桂狗miku'],['初音未来交响乐','交响乐'],['重音Teto','重音'],['EXPO 2023'],['EXPO 2021'],['公式服','公式初音','公式服初音'],['赛车未来2022','赛车未来2022 （'],['雪未来2017','雪未来2017 注意：已撕车']]
]
function rankKey(v){
 return v.normalize('NFKC').toLowerCase().replace(/[\s\u200b]+/g,'').replace(/^(赛车未来|魔法未来|雪未来|未来有你):(?=\d{4}$)/,'$1')
}
const rankLabels=rankRules.map((rules,i)=>{
 const labels=new Map()
 for(const row of rules)for(const v of row)labels.set(rankKey(v),row[0])
 for(const c of cars){
  if(!i)continue
  const k=rankKey(c[i])
  if(!labels.has(k))labels.set(k,c[i].trim())
 }
 return labels
})
function rankLabel(i,v){return rankLabels[i].get(rankKey(v))||v}
