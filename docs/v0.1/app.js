const $=id=>document.getElementById(id)
const meta={
 'Mistral 5 Nano':['M','#b95a05','#fff0dc','0.105 / 0.0125 / 0.30','https://docs.mistral.ai/inference/pricing?currency=usd'],
 'SWE-2.1 Medium':['S','#6045ba','#f1edff','2 / 0.20 / 10','https://docs.devin.ai/desktop/models'],
 'Composer 2.5':['C','#176ab7','#e4f2fe','0.50 / 0.20 / 2.50','https://docs.grok.com/build/agents-window/models/cursor-composer-2-5'],
 'Grok 4.7':['G','#007661','#def5ee','2 / 0.50 / 6','https://docs.grok.com/build/agents-window/models/grok-4-7']
}
const styles=m=>'--c:'+meta[m][1]+';--tint:'+meta[m][2]
const fmt=n=>n.toLocaleString('en-US')
const usd=n=>'$'+n.toFixed(5)
const flag=r=>r.partial?'≥':''
const badge=r=>'<span class="badge '+(r.status==='passed'?'':'miss')+'">'+({passed:'Pass',failed:'Fail',agent_timeout:'Timeout',compile_error:'Compile error'}[r.status])+'</span>'
const models=Object.keys(meta)
let data,scope='Baseline',metric='Result',sort='score',dir=-1,active,groups
function buttons(id,options,value,change){
 $(id).replaceChildren(...options.map(v=>{
 const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-pressed',v===value)
 b.onclick=()=>{change(v);for(let el of $(id).children)el.setAttribute('aria-pressed',el===b)}
 return b
 }))
}
function load(){
 active=models.slice(0,scope==='Baseline'?4:2)
 groups=new Map
 for(const row of data){
 if(!active.includes(row.model)||scope!=='All 60'&&row.suite!==scope)continue
 if(!groups.has(row.task))groups.set(row.task,[])
 groups.get(row.task).push(row)
 }
 $('scope').textContent=scope==='All 60'?'All six suites':scope
 $('coverage').textContent=groups.size+' tasks  ·  '+active.length+' models  ·  Trial 1'
 $('note').textContent=scope==='Baseline'?'All four agents passed every public task. Tied scores share a rank.':'Only Nano and SWE-2.1 have published results across the held-out tasks. Missing models are excluded.'
 board();matrix()
}
function board(){
 const rows=active.map(model=>{
 const a=[...groups.values()].flat().filter(r=>r.model===model)
 const sum=k=>a.reduce((s,r)=>s+r[k],0)
 return {model,score:a.filter(r=>r.status==='passed').length,tokens:sum('tokens'),usd:sum('usd'),avg:sum('usd')/a.length,partial:a.some(r=>r.partial)}
 })
 rows.sort((a,b)=>(a[sort]-b[sort])*dir||a.usd-b.usd)
 const cols={score:'Passed',tokens:'Tokens',usd:'API equivalent',avg:'USD / task'}
 $('board').tHead.innerHTML='<tr><th>Rank</th><th>Model</th>'+Object.entries(cols).map(([k,v])=>'<th aria-sort="'+(k!==sort?'none':dir===1?'ascending':'descending')+'"><button data-key="'+k+'">'+v+(k!==sort?' ↕':dir===1?' ↑':' ↓')+'</button></th>').join('')+'</tr>'
 for(const b of $('board').querySelectorAll('button'))b.onclick=()=>{const k=b.dataset.key;dir=sort===k?-dir:k==='score'?-1:1;sort=k;board();$('board').querySelector('[data-key="'+k+'"]').focus({preventScroll:true})}
 function bar(row,k){return '<span class="bar"><i style="width:'+100*row[k]/Math.max(...rows.map(r=>r[k]))+'%"></i></span>'}
 $('board').tBodies[0].innerHTML=rows.map(r=>'<tr style="'+styles(r.model)+'"><td>'+(1+rows.filter(x=>x.score>r.score).length)+'</td><td><span class="model"><b>'+meta[r.model][0]+'</b>'+r.model+'</span></td><td class="pass">'+r.score+' / '+groups.size+'</td><td>'+flag(r)+fmt(r.tokens)+bar(r,'tokens')+'</td><td>'+flag(r)+usd(r.usd)+bar(r,'usd')+'</td><td>'+flag(r)+usd(r.avg)+'</td></tr>').join('')
 $('fine').textContent='Rank uses confirmed passes. Bars compare usage within each column. '+(rows.some(r=>r.partial)?'≥ includes partial usage from interrupted sessions. ':'')+'USD figures are standard list-price estimates, not charges.'
}
function labelCells(table){
 const labels=[...table.querySelectorAll('th')].map(h=>h.textContent)
 for(const row of table.tBodies[0].rows)
   for(const cell of row.cells)cell.dataset.title=labels[cell.cellIndex]
}
function matrix(){
 let rows=[...groups].filter(([t,a])=>(t+' '+a[0].topic).toLowerCase().includes($('query').value.trim().toLowerCase())&&(!$('miss').checked||a.some(r=>r.status!=='passed')))
 $('count').textContent=rows.length+' of '+groups.size+' tasks'
 $('matrix').tHead.innerHTML='<tr><th>Task</th>'+active.map(m=>'<th>'+m+'</th>').join('')+'</tr>'
 $('matrix').tBodies[0].innerHTML=rows.map(([t,a])=>{
 const k=metric==='Tokens'?'tokens':'usd'
 const max=Math.max(...a.map(r=>r[k]))
 return '<tr data-task="'+t+'"><td><button class="task"><span class="id">'+t+'</span>'+a[0].topic+'</button></td>'+a.map(r=>metric==='Result'?'<td>'+badge(r)+'</td>':'<td style="background:rgba(0,149,122,'+(.03+.19*r[k]/max)+')">'+flag(r)+(k==='tokens'?fmt(r.tokens):usd(r.usd))+'</td>').join('')+'</tr>'
 }).join('')||'<tr><td colspan="5">No matching tasks. Try clearing the search or the misses filter.</td></tr>'
 labelCells($('matrix'))
}
$('matrix').onclick=e=>{
 const t=e.target.closest('[data-task]')?.dataset.task
 if(!t)return
 const a=groups.get(t)
 $('detail').innerHTML='<div class="eyebrow id">'+t+' · '+a[0].suite+'</div><h2>'+a[0].topic+'</h2><div class="scroll"><table><thead><tr><th>Model</th><th>Outcome</th><th>Calls</th><th>Fresh</th><th>Cached</th><th>Output</th><th>Tokens</th><th>USD equiv.</th></tr></thead><tbody>'+a.map(r=>'<tr><td>'+r.model+'</td><td>'+badge(r)+'</td>'+['calls','fresh','cached','output','tokens'].map(k=>'<td>'+flag(r)+fmt(r[k])+'</td>').join('')+'<td>'+flag(r)+'$'+r.usd.toFixed(9)+'</td></tr>').join('')+'</tbody></table></div><p class="small">'+(a.some(r=>r.partial)?'≥ Recorded usage only. Timeouts count as misses. ':'')+a.filter(r=>r.replay).map(r=>r.model+' offline replay '+r.replay+'.').join(' ')+'</p>'
 labelCells($('detail').querySelector('table'))
 $('details').showModal()
}
function surface(){
 const point=(i,j)=>{
 const x=i/50,y=j/30
 const h=(a,b,c,d)=>Math.exp(-((x-a)**2/c+(y-b)**2/d))
 return [(410*x+202*y).toFixed(1),(126+105*y-48*x-118*h(.6,.39,.036,.17)+34*h(.32,.58,.022,.3)-60*h(.95,.8,.02,.12)).toFixed(1)].join(',')
 }
 let paths=''
 for(let j=0;j<=30;j++)paths+='<path opacity="'+(.25+j*.019)+'" d="M'+Array.from({length:51},(_,i)=>point(i,j)).join(' L')+'"/>'
 for(let i=0;i<=50;i++)paths+='<path opacity=".26" d="M'+Array.from({length:31},(_,j)=>point(i,j)).join(' L')+'"/>'
 $('surface').innerHTML='<defs><linearGradient id="wave"><stop stop-color="#60ebc4" stop-opacity="0"/><stop offset=".5" stop-color="#60ebc4"/><stop offset="1" stop-color="#b3ffdf"/></linearGradient></defs><g fill="none" stroke="url(#wave)" stroke-width="1">'+paths+'</g>'
}
surface()
$('rates').innerHTML='Fresh / cached / output<br>'+models.map(m=>'<a href="'+meta[m][4]+'">'+m+'</a> '+meta[m][3]).join('<br>')
fetch('./results.json').then(r=>r.json()).then(rows=>{
 data=rows
 buttons('tabs',[...new Set(rows.map(x=>x.suite)),'All 60'],scope,v=>{scope=v;$('query').value='';$('miss').checked=false;load()})
 buttons('metrics',['Result','Tokens','API cost'],metric,v=>{metric=v;matrix()})
 $('query').oninput=matrix;$('miss').onchange=matrix;load()
}).catch(()=>{$('coverage').textContent='Could not load scores. Try the CSV download.'})
