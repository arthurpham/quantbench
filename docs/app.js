const $=id=>document.getElementById(id)
const pricing='https://developers.openai.com/api/docs/pricing/'
const meta={
 'GPT-6.3 Astra · medium':['A','#075985','#e0f2fe','8 / 0.40 / 40',pricing],
 'GPT-6.2 Sol · medium':['S','#9d174d','#fce7f3','2 / 0.10 / 10',pricing],
 'GPT-6 Luna · max':['L','#475569','#e2e8f0','0.10 / 0.01 / 0.50',pricing],
 'Mistral 5 Nano':['M','#b95a05','#fff0dc','0.105 / 0.0125 / 0.30','https://docs.mistral.ai/inference/pricing?currency=usd'],
 'SWE-2.1 Medium':['S','#6045ba','#f1edff','2 / 0.20 / 10','https://docs.devin.ai/desktop/models'],
 'Composer 2.5':['C','#176ab7','#e4f2fe','0.50 / 0.20 / 2.50','https://docs.grok.com/build/agents-window/models/cursor-composer-2-5'],
 'Grok 4.7':['G','#007661','#def5ee','2 / 0.50 / 6','https://docs.grok.com/build/agents-window/models/grok-4-7']
}
const styles=m=>'--c:'+meta[m][1]+';--tint:'+meta[m][2]
const fmt=n=>n==null?'—':n.toLocaleString('en-US')
const usd=n=>'$'+n.toFixed(5)
const flag=r=>r.partial&&r.tokens!=null?'≥':''
const badge=r=>'<span class="badge '+(r.status==='passed'?'':'miss')+'">'+({passed:'Pass',failed:'Fail',agent_timeout:'Timeout',compile_error:'Compile error',over_budget:'Over 2s',performance_timeout:'Run timeout',unstable:'Unstable',runtime_error:'Runtime error',no_submission:'No files'}[r.status])+'</span>'
const models=Object.keys(meta)
let view='Results',data,scope='All 140',metric='Result',sort='score',dir=-1,active,groups
function buttons(id,options,value,change){
 $(id).replaceChildren(...options.map(v=>{
 const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-pressed',v===value)
 b.onclick=()=>{change(v);for(let el of $(id).children)el.setAttribute('aria-pressed',el===b)}
 return b
 }))
}
function load(){
 active=models
 groups=new Map
 for(const row of data){
 if(scope==='Shared 104'?row.task>'QL-104':scope!=='All 140'&&row.suite!==scope)continue
 if(!groups.has(row.task))groups.set(row.task,[])
 groups.get(row.task).push(row)
 }
 for(const [t,a] of groups){
  const ordered=models.map(model=>a.find(r=>r.model===model)||
    {model,task:t,topic:a[0].topic,suite:a[0].suite,absent:true})
  groups.set(t,ordered)
 }
 const n=[...groups.values()].filter(a=>a.some(r=>r.absent)).length
 $('scope').textContent=scope==='All 140'?'All 14 suites':scope==='Shared 104'?'Shared tasks · QL-001–104':scope
 $('coverage').textContent=groups.size+' tasks  ·  7 configurations  ·  '+(groups.size*7-n)+' grades'
 $('note').textContent=n?'Nano’s allowance ended during QL-104. '+n+' unattempted tasks in this view carry no score or cost. Choose Shared 104 to rank all seven.':'All seven configurations attempted these tasks. Nano’s saved files count on QL-104.'
 board();matrix()
}
const seconds=n=>n==null?'—':n.toFixed(n<10?3:1)+' s'
const pct=(v,n)=>n?(100*v/n).toFixed(1).replace(/\.0$/,'')+'%':'—'
function board(){
 const rows=active.map(model=>{
 const a=[...groups.values()].flat().filter(r=>!r.absent&&r.model===model)
 const sum=k=>a.reduce((s,r)=>s+r[k],0)
 const times=a.filter(r=>r.completed&&r.seconds!=null).map(r=>r.seconds).sort((x,y)=>x-y)
 const i=Math.floor(times.length/2)
 const scale=a.filter(r=>r.suite==='Scale'||r.suite==='Extreme')
 const score=a.filter(r=>r.status==='passed').length
 return {model,score,n:a.length,full:a.length===groups.size,tokens:sum('tokens'),usd:sum('usd'),partial:a.some(r=>r.partial),
 speed:times.length?(times[i]+times[times.length-1-i])/2:null,
 target:scale.length?scale.filter(r=>r.target_met).length:null,
 tpp:score?sum('tokens')/score:null,cpp:score?sum('usd')/score:null}
 })
 const cols=view==='Results'?{score:'Correct',tokens:'Tokens',usd:'API equiv.'}:{score:'Correct',speed:'Median agent',...(['All 140','Shared 104','Scale','Extreme'].includes(scope)?{target:'≤10s target'}:{}),tpp:'Tokens / pass',cpp:'USD / pass'}
 if(!(sort in cols)){sort='score';dir=-1}
 rows.sort((a,b)=>b.full-a.full||(a[sort]==null)-(b[sort]==null)||(a[sort]-b[sort])*dir||a.usd-b.usd)
 $('board').tHead.innerHTML='<tr><th>Rank</th><th>Model</th>'+Object.entries(cols).map(([k,v])=>'<th aria-sort="'+(k!==sort?'none':dir===1?'ascending':'descending')+'"><button data-key="'+k+'">'+v+(k!==sort?' ↕':dir===1?' ↑':' ↓')+'</button></th>').join('')+'</tr>'
 for(const b of $('board').querySelectorAll('button'))b.onclick=()=>{const k=b.dataset.key;dir=sort===k?-dir:['score','target'].includes(k)?-1:1;sort=k;board();$('board').querySelector('[data-key="'+k+'"]').focus({preventScroll:true})}
 function cell(r,k){
  if(!r.n)return k==='score'?'Not run':'—'
  if(r[k]==null)return '—'
  if(k==='score')return pct(r.score,r.n)+' <small>('+r.score+'/'+r.n+')</small>'
  if(k==='speed')return seconds(r.speed)
  if(k==='target')return pct(r.target,['All 140','Shared 104'].includes(scope)?20:10)
  return flag(r)+(['usd','cpp'].includes(k)?usd(r[k]):fmt(Math.round(r[k])))+'<span class="bar"><i style="width:'+100*r[k]/Math.max(...rows.map(r=>r[k]))+'%"></i></span>'
 }
 $('board').tBodies[0].innerHTML=rows.map(r=>'<tr style="'+styles(r.model)+'"><td>'+(r.full?1+rows.filter(x=>x.full&&x.score>r.score).length:'—')+'</td><td><span class="model"><b>'+meta[r.model][0]+'</b>'+r.model+'</span>'+(!r.full?'<small>Unranked · '+r.n+'/'+groups.size+' attempted</small>':'')+'</td>'+Object.keys(cols).map(k=>'<td>'+cell(r,k)+'</td>').join('')+'</tr>').join('')
 $('fine').textContent=(view==='Results'?'Only complete entries rank. Totals cover attempted tasks. USD values are standard list-price estimates. ':'Agent time covers completed attempts. Usage per pass includes failed attempts. Scale and Extreme report a separate 10 s target. Discovery and later suites require a median ≤2 CPU seconds. ')+(rows.some(r=>r.partial)?'≥ marks incomplete usage.':'')
}
function labelCells(table){
 const labels=[...table.querySelectorAll('th')].map(h=>h.textContent)
 for(const row of table.tBodies[0].rows)
   for(const cell of row.cells)cell.dataset.title=labels[cell.cellIndex]
}
function matrix(){
 let rows=[...groups].filter(([t,a])=>(t+' '+a[0].topic).toLowerCase().includes($('query').value.trim().toLowerCase())&&(!$('miss').checked||a.some(r=>!r.absent&&r.status!=='passed')))
 $('count').textContent=rows.length+' of '+groups.size+' tasks'
 $('matrix').tHead.innerHTML='<tr><th>Task</th>'+active.map(m=>'<th>'+m+'</th>').join('')+'</tr>'
 $('matrix').tBodies[0].innerHTML=rows.map(([t,a])=>{
 const k=metric==='Tokens'?'tokens':'usd'
 const max=Math.max(1,...a.map(r=>r[k]??0))
 return '<tr data-task="'+t+'"><td><button class="task"><span class="id">'+t+'</span>'+a[0].topic+'</button></td>'+a.map(r=>r.absent?'<td class="na">Not run</td>':metric==='Result'?'<td>'+badge(r)+'</td>':r[k]==null?'<td class="na">Unknown</td>':'<td style="background:rgba(0,149,122,'+(.03+.19*r[k]/max)+')">'+flag(r)+(k==='tokens'?fmt(r.tokens):usd(r.usd))+'</td>').join('')+'</tr>'
 }).join('')||'<tr><td colspan="8">No matching tasks. Try clearing the search or the misses filter.</td></tr>'
 labelCells($('matrix'))
}
$('matrix').onclick=e=>{
 const t=e.target.closest('[data-task]')?.dataset.task
 if(!t)return
 const group=groups.get(t)
 const a=group.filter(r=>!r.absent)
 $('detail').innerHTML='<div class="eyebrow id">'+t+' · '+a[0].suite+'</div><h2>'+a[0].topic+'</h2><div class="scroll"><table><thead><tr><th>Model</th><th>Outcome</th><th>Agent</th><th>'+(t>='QL-071'?'CPU median':'Run median')+'</th><th>Calls</th><th>Fresh</th><th>Cached</th><th>Output</th><th>Tokens</th><th>USD equiv.</th></tr></thead><tbody>'+a.map(r=>'<tr><td>'+r.model+'</td><td>'+badge(r)+'</td><td>'+seconds(r.seconds)+'</td><td>'+seconds(r.execution_seconds)+'</td>'+['calls','fresh','cached','output','tokens'].map(k=>'<td>'+flag(r)+fmt(r[k])+'</td>').join('')+'<td>'+(r.usd==null?'—':flag(r)+'$'+r.usd.toFixed(9))+'</td></tr>').join('')+'</tbody></table></div><p class="small">'+(a.some(r=>r.partial)?'≥ Recorded usage only. ':'')+a.filter(r=>r.retry).map(r=>r.model+' · 45-minute retry ('+r.stop+'). Original files graded '+r.original.replaceAll('_',' ')+'.').join(' ')+'</p>'
 if(group.some(r=>r.absent))$('detail').insertAdjacentHTML('beforeend','<p>Mistral 5 Nano · Not run. No grade or usage.</p>')
 if(a.some(r=>r.tokens==null))$('detail').insertAdjacentHTML('beforeend','<p>Grok 4.7 timed out without usage counters. Its totals are lower bounds.</p>')
 if(t>='QL-071'){
  const changed=a.filter(r=>r.replay!==r.status)
  $('detail').insertAdjacentHTML('beforeend','<p class="small">This suite requires a median of at most 2 CPU seconds. The ranking uses the original grade. '+(changed.length?changed.map(r=>r.model+' changed on replay to '+badge({status:r.replay})+' ('+seconds(r.replay_seconds)+').').join(' '):'All grades matched on replay.')+'</p>')
 }
 for(const r of a.filter(r=>!r.completed&&!r.retry))
  $('detail').insertAdjacentHTML('beforeend','<p class="small">'+r.model+' · CLI '+r.stop.replaceAll('_',' ')+'. Saved code graded.</p>')
 labelCells($('detail').querySelector('table'))
 for(const r of a.filter(r=>r.model==='SWE-2.1 Medium'&&r.checkpoints)){
  const cells=Object.entries(r.checkpoints).map(([n,status])=>'<div><small>'+n+' min</small>'+badge({status})+'</div>').join('')
  $('detail').insertAdjacentHTML('beforeend','<h3 class="snap">'+r.model+' · saved files</h3><div class="trace">'+cells+'</div><p class="small">'+(r.completed?'Agent finished after ':'Deadline reached at ')+seconds(r.seconds)+'. '+(r.target_met===true?'Scale speed target met.':r.target_met===false?'Scale speed target missed.':'')+'</p>')
 }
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
fetch('./results.json?v=944').then(r=>r.json()).then(rows=>{
 data=rows
 buttons('tabs',['All 140','Shared 104',...new Set(rows.map(x=>x.suite))],scope,v=>{scope=v;$('query').value='';$('miss').checked=false;load()})
 buttons('views',['Results','Efficiency'],view,v=>{view=v;sort='score';dir=-1;board()})
 buttons('metrics',['Result','Tokens','API cost'],metric,v=>{metric=v;matrix()})
 $('query').oninput=matrix;$('miss').onchange=matrix;load()
}).catch(()=>{$('coverage').textContent='Could not load scores. Try the CSV download.'})
