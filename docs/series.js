const container=document.querySelector('#seriesList')
for(const [label,n] of seriesCounts){
 const row=el('a'),bar=el('div')
 row.href='index.html?tag='+encodeURIComponent(label)
 bar.style.width=100*n/seriesCounts[0][1]+'%'
 row.append(el('span',label),el('b',n),bar)
 container.append(row)
}
document.querySelector('#tagCoverage').textContent=cars.filter(c=>topics.get(c[5]).series.length).length+' 条记录 · '+seriesCounts.length+' 个系列'
