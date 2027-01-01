const $=id=>document.getElementById(id)
const pricing='https://developers.openai.com/api/docs/pricing/'
const opus='Claude Opus 5.6 · medium'
const meta={
 [opus]:['O','#006579','#d9f5fa','4 / 0.20 / 20','https://docs.grok.com/build/agents-window/models-and-pricing'],
 'GPT-6.3 Astra · medium':['A','#075985','#e0f2fe','8 / 0.40 / 40',pricing],
 'GPT-6.2 Sol · medium':['S','#9d174d','#fce7f3','2 / 0.10 / 10',pricing],
 'GPT-6 Luna · max':['L','#475569','#e2e8f0','0.10 / 0.01 / 0.50',pricing],
 'Mistral 5 Nano':['M','#b95a05','#fff0dc','0.105 / 0.0125 / 0.30','https://docs.mistral.ai/inference/pricing?currency=usd'],
 'Mistral 5 Flash':['F','#a83154','#fde5ed','0.21 / 0.025 / 0.60','https://docs.mistral.ai/inference/pricing?currency=usd'],
 'SWE-2.1 Medium':['S','#6045ba','#f1edff','2 / 0.20 / 10','https://docs.devin.ai/desktop/models'],
 'Composer 2.5':['C','#176ab7','#e4f2fe','0.50 / 0.20 / 2.50','https://docs.grok.com/build/agents-window/models/cursor-composer-2-5'],
 'Grok 4.7':['G','#007661','#def5ee','2 / 0.50 / 6','https://docs.grok.com/build/agents-window/models/grok-4-7']
}
const styles=m=>'--c:'+meta[m][1]+';--tint:'+meta[m][2]
const fmt=n=>n==null?'—':n.toLocaleString('en-US')
const usd=n=>'$'+n.toFixed(5)
const flag=r=>r.partial&&r.tokens!=null?'≥':''
// Grok Build stopped before an edit. The unchanged starter failed the grader.
const unchanged=r=>r.task==='QL-150'&&r.model==='Composer 2.5'&&r.stop==='cancelled'
const badge=r=>'<span class="badge '+(r.status==='passed'?'':'miss')+'">'+(unchanged(r)?'No edit':{passed:'Pass',failed:'Fail',agent_timeout:'Timeout',compile_error:'Compile error',over_budget:'Over 2s',performance_timeout:'Run timeout',unstable:'Unstable',runtime_error:'Runtime error',no_submission:'No files'}[r.status])+'</span>'
const display=m=>m.startsWith('Mistral 5 ')?m+' · high':m
const models=Object.keys(meta)
const cohorts=new Map()
let all, shared, suites, scope
let view='Results',data,metric='Result',sort='score',dir=-1,active,groups
function defineScopes(rows){
 const byTask=new Map()
 for(const row of rows){
  if(!models.includes(row.model))throw Error('Unknown model')
  if(!byTask.has(row.task))byTask.set(row.task,new Set())
  const seen=byTask.get(row.task)
  if(seen.has(row.model))throw Error('Duplicate grade')
  seen.add(row.model)
 }
 const ids=[...byTask.keys()].sort()
 const common=ids.filter(t=>byTask.get(t).size===models.length)
 all='All '+ids.length
 shared='Shared '+common.length
 cohorts.set(all,new Set(ids))
 cohorts.set(shared,new Set(common))
 // Keep the historical cohorts stable even if a model has gaps in later suites.
 for(const n of [104,140])cohorts.set('First '+n,new Set(ids.slice(0,n)))
 suites=[...new Set(rows.map(row=>row.suite))]
}
function scopeTitle(){
 if(scope===all)return 'All '+suites.length+' suites'
 if(!cohorts.has(scope))return scope
 const ids=[...cohorts.get(scope)]
 if(!ids.every((t,i)=>Number(t.slice(3))===i+1))return scope
 return scope+' · QL-001–'+ids.at(-1).slice(3)
}
function scopeFromUrl(){
 const request=new URL(location.href).searchParams.get('suite')
 return cohorts.has(request)||suites.includes(request)?request:all
}
function choose(next){
 scope=next
 $('query').value=''
 $('miss').checked=false
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.textContent===scope)
 load()
}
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
 if(cohorts.has(scope) ? !cohorts.get(scope).has(row.task) : row.suite!==scope)continue
 if(!groups.has(row.task))groups.set(row.task,[])
 groups.get(row.task).push(row)
 }
 for(const [t,a] of groups){
  const ordered=models.map(model=>a.find(r=>r.model===model)||
    {model,task:t,topic:a[0].topic,suite:a[0].suite,absent:true})
  groups.set(t,ordered)
 }
 const shown=[...groups.values()].flat().filter(r=>!r.absent)
 const n=new Set(shown.map(r=>r.model)).size
 const gaps=models.map(m=>[m,groups.size-shown.filter(r=>r.model===m).length]).filter(([,count])=>count)
 $('scope').textContent=scopeTitle()
 $('coverage').textContent=groups.size+' tasks  ·  '+n+' configurations  ·  '+fmt(shown.length)+' grades'
 const missing=gaps.map(([m,count])=>m.split(' · ')[0]+' ('+count+')').join(', ')
 $('note').textContent=gaps.length
   ? 'Unscored tasks in this view — '+missing+'. Choose '+shared+' to rank all nine on the same tasks.'
   : 'All nine configurations attempted these tasks. Tied scores share a rank.'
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
 targetCount:scale.length,target:scale.length?scale.filter(r=>r.target_met).length:null,
 tpp:score?sum('tokens')/score:null,cpp:score?sum('usd')/score:null}
 })
 charts(rows)
 const cols=view==='Results'?{score:'Correct',tokens:'Tokens',usd:'API equiv.'}:{score:'Correct',speed:'Median agent',...(rows.some(r=>r.targetCount)?{target:'≤10s target'}:{}),tpp:'Tokens / pass',cpp:'USD / pass'}
 if(!(sort in cols)){sort='score';dir=-1}
 rows.sort((a,b)=>b.full-a.full||(a[sort]==null)-(b[sort]==null)||(a[sort]-b[sort])*dir||a.usd-b.usd)
 $('board').tHead.innerHTML='<tr><th>Rank</th><th>Model</th>'+Object.entries(cols).map(([k,v])=>'<th aria-sort="'+(k!==sort?'none':dir===1?'ascending':'descending')+'"><button data-key="'+k+'">'+v+(k!==sort?' ↕':dir===1?' ↑':' ↓')+'</button></th>').join('')+'</tr>'
 for(const b of $('board').querySelectorAll('button'))b.onclick=()=>{const k=b.dataset.key;dir=sort===k?-dir:['score','target'].includes(k)?-1:1;sort=k;board();$('board').querySelector('[data-key="'+k+'"]').focus({preventScroll:true})}
 function cell(r,k){
  if(!r.n)return k==='score'?'Unscored':'—'
  if(r[k]==null)return '—'
  if(k==='score')return pct(r.score,r.n)+' <small>('+r.score+'/'+r.n+')</small>'
  if(k==='speed')return seconds(r.speed)
  if(k==='target')return pct(r.target,r.targetCount)
  return flag(r)+(['usd','cpp'].includes(k)?usd(r[k]):fmt(Math.round(r[k])))+'<span class="bar"><i style="width:'+100*r[k]/(Math.max(...rows.map(r=>r[k]))||1)+'%"></i></span>'
 }
 $('board').tBodies[0].innerHTML=rows.map(r=>'<tr style="'+styles(r.model)+'"><td>'+(r.full?1+rows.filter(x=>x.full&&x.score>r.score).length:'—')+'</td><td><span class="model"><b>'+meta[r.model][0]+'</b>'+display(r.model)+'</span>'+(!r.full?'<small>Unranked · '+r.n+'/'+groups.size+' attempted</small>':'')+'</td>'+Object.keys(cols).map(k=>'<td>'+cell(r,k)+'</td>').join('')+'</tr>').join('')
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
 $('matrix').tHead.innerHTML='<tr><th>Task</th>'+active.map(m=>'<th>'+display(m)+'</th>').join('')+'</tr>'
 $('matrix').tBodies[0].innerHTML=rows.map(([t,a])=>{
 const k=metric==='Tokens'?'tokens':'usd'
 const max=Math.max(1,...a.map(r=>r[k]??0))
 return '<tr data-task="'+t+'"><td><button class="task"><span class="id">'+t+'</span>'+a[0].topic+'</button></td>'+a.map(r=>r.absent?'<td class="na">Unscored</td>':metric==='Result'?'<td>'+badge(r)+(r.suite==='Dislocation'&&!r.completed?'<small class="stop">'+(r.stop==='timeout'?'45 min limit':'Cancelled')+'</small>':'')+'</td>':r[k]==null?'<td class="na">Unknown</td>':'<td style="background:rgba(0,149,122,'+(.03+.19*r[k]/max)+')">'+flag(r)+(k==='tokens'?fmt(r.tokens):usd(r.usd))+'</td>').join('')+'</tr>'
 }).join('')||'<tr><td colspan="10">No matching tasks. Try clearing the search or the misses filter.</td></tr>'
 labelCells($('matrix'))
}
$('matrix').onclick=e=>{
 const t=e.target.closest('[data-task]')?.dataset.task
 if(!t)return
 const group=groups.get(t)
 const a=group.filter(r=>!r.absent)
 const fields=['Model','Outcome','Tokens','USD equiv.','Agent',t>='QL-071'?'CPU median':'Run median','Calls','Fresh','Cache read','Cache write','Output']
 const details=a.map(r=>{
  const cost=r.usd==null?'—':flag(r)+'$'+r.usd.toFixed(9)
  const cells=[display(r.model),badge(r),flag(r)+fmt(r.tokens),cost,seconds(r.seconds),seconds(r.execution_seconds),
    ...['calls','fresh','cached','cache_write','output'].map(k=>flag(r)+fmt(r[k]))]
  return '<tr>'+cells.map(value=>'<td>'+value+'</td>').join('')+'</tr>'
 }).join('')
 const retries=a.filter(r=>r.retry).map(r=>r.original==null
  ? r.model+' · Clean retry after interruption. Usage covers the scored attempt only.'
  : r.model+' · 45-minute retry ('+r.stop+'). Original files graded '+r.original.replaceAll('_',' ')+'.').join(' ')
 $('detail').innerHTML='<div class="eyebrow id">'+t+' · '+a[0].suite+'</div><h2>'+a[0].topic+'</h2>'+
  '<div class="scroll"><table><thead><tr>'+fields.map(k=>'<th>'+k+'</th>').join('')+
  '</tr></thead><tbody>'+details+'</tbody></table></div><p class="small">'+
  (a.some(r=>r.partial)?'≥ Recorded usage only. ':'')+retries+'</p>'
 for(const r of group.filter(r=>r.absent))$('detail').insertAdjacentHTML('beforeend','<p>'+r.model+' · No published grade or usage.</p>')
 for(const r of a.filter(r=>r.tokens==null))$('detail').insertAdjacentHTML('beforeend','<p>'+r.model+' timed out without usage counters. Its totals are lower bounds.</p>')
 if(t>='QL-071'){
  const changed=a.filter(r=>r.replay!==r.status)
  $('detail').insertAdjacentHTML('beforeend','<p class="small">This suite requires a median of at most 2 CPU seconds. The ranking uses the original grade. '+(changed.length?changed.map(r=>r.model+' changed on replay to '+badge({status:r.replay})+' ('+seconds(r.replay_seconds)+').').join(' '):'All grades matched on replay.')+'</p>')
 }
 for(const r of a.filter(r=>!r.completed&&!r.retry))
  $('detail').insertAdjacentHTML('beforeend','<p class="small">'+r.model+' · CLI '+r.stop.replaceAll('_',' ')+'. '+(unchanged(r)?'The unchanged starter failed the grader.':'Saved code graded.')+'</p>')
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
// Charts consume the same scoped aggregates as the leaderboard.
const charts = (() => {
  const short = ['Opus 5.6', 'Astra', 'Sol', 'Luna', 'Nano', 'Flash', 'SWE-2.1', 'Composer', 'Grok 4.7']
  const symbols = ['O', 'A', 'S', 'L', 'N', 'F', 'W', 'C', 'G']
  const compact = new Intl.NumberFormat('en-US', {notation:'compact', maximumFractionDigits:1})
  const specs = {
    rate: ['Pass rate', 'Higher is better', v => pct(v, 1)],
    cost: ['Cost per task', 'API equivalent · lower is better', v => '$' + v.toFixed(4)],
    time: ['Median time', 'Completed attempts · lower is better', v => {
      const sec = Math.round(v)
      return sec < 60 ? sec + 's' : Math.floor(sec/60) + 'm ' + String(sec%60).padStart(2,'0') + 's'
    }],
    usage: ['Tokens per task', 'Includes cache reads', v => fmt(Math.round(v))]
  }
  let rows = [], axis = 'cost', selected = null
  function value(r, key) {
    if (r[key] == null) return '—'
    const lower = r.partial && (key === 'cost' || key === 'usage')
    return (lower ? '≥' : '') + specs[key][2](r[key])
  }
  function summary(r) {
    return r.model + ' · ' + r.score + '/' + r.n + ' passed · ' +
      value(r,'cost') + ' per task · ' + value(r,'time') + ' median · ' +
      value(r,'usage') + ' tokens per task' + (r.full ? '' : ' · partial coverage')
  }
  function button(r, kind, contents, style='') {
    return '<button type="button" class="' + kind + (r.full?'':' incomplete') +
      '" data-series="' + r.id + '" style="' + styles(r.model) + ';' + style +
      '" aria-label="' + summary(r) + '" title="' + summary(r) + '">' + contents + '</button>'
  }
  function bars(key) {
    const [title, sub] = specs[key]
    const max = key === 'rate' ? 1 : Math.max(...rows.map(r => r[key])) || 1
    const sorted = [...rows].sort((a,b) => b.full-a.full ||
      (a[key]==null)-(b[key]==null) || (key==='rate' ? b[key]-a[key] : a[key]-b[key]) || a.usd-b.usd)
    return '<section class="barcard"><h3>'+title+'</h3><p>'+sub+'</p>'+
      sorted.map(r => button(r,'barrow',
        '<span>'+short[r.id]+(r.full?'':' *')+'</span><span class="rail"><i style="width:'+
        (100*r[key]/max)+'%"></i></span><strong>'+value(r,key)+'</strong>')).join('')+'</section>'
  }
  // Keep a small anchor at the exact coordinates when nearby labels collide.
  function positionLabels() {
    const plot = $('plot')
    const dots = [...plot.querySelectorAll('.dot')]
    const positions = dots.map(dot => ({
      x: parseFloat(dot.style.left)*plot.clientWidth/100,
      y: parseFloat(dot.style.bottom)*plot.clientHeight/100
    }))
    const placed = []
    positions.forEach(({x,y}, i) => {
      const dot = dots[i]
      let dx=0, dy=0
      const clear = (u,v) => Math.hypot(u-x,v-y) >= 30
      if (!positions.every((p,j) => i===j || clear(p.x,p.y))) {
        const choices = []
        for (const distance of [22,38,56,74,92]) {
          for (const angle of [90,-90,0,180,45,135,-45,-135]) {
            const a = distance*Math.cos(angle*Math.PI/180)
            const b = distance*Math.sin(angle*Math.PI/180)
            if (x+a<0 || y+b<0 || x+a>plot.clientWidth || y+b>plot.clientHeight) continue
            if (positions.some(p => Math.hypot(x+a-p.x,y+b-p.y)<18)) continue
            if (placed.some(p => Math.hypot(x+a-p.x,y+b-p.y)<29)) continue
            choices.push([a,b])
          }
        }
        if (choices.length) [dx,dy] = choices[0]
      }
      placed.push({x:x+dx,y:y+dy})
      dot.style.setProperty('--dx', dx+'px')
      dot.style.setProperty('--dy', -dy+'px')
      dot.style.setProperty('--line', Math.hypot(dx,dy)+'px')
      dot.style.setProperty('--angle', Math.atan2(dy,-dx)+'rad')
      dot.classList.toggle('offset',!!(dx || dy))
    })
  }
  new ResizeObserver(positionLabels).observe($('plot'))
  function scatter() {
    const points = rows.filter(r => r[axis] > 0)
    if (!points.length) {
      $('plot').textContent='No measurements available.'
      $('xlabel').textContent=''
      $('key').replaceChildren()
      return
    }
    const logs = points.map(r => Math.log10(r[axis]))
    const lo = Math.floor(Math.min(...logs)*2)/2
    const hi = Math.max(lo+0.5, Math.ceil(Math.max(...logs)*2)/2)
    const x = log => (log-lo)/(hi-lo)*100
    const tick = v => axis==='cost' ? '$'+Number(v.toPrecision(2)) :
      axis==='usage' ? compact.format(v) : Number(v.toPrecision(2))+'s'
    let grid = ''
    for(let i=0; i<=4; i++) {
      grid += '<div class="hline" style="bottom:'+25*i+'%"><span>'+25*i+'%</span></div>'
    }
    const steps = Math.min(4, Math.round((hi-lo)*2))
    for(let i=0; i<=steps; i++) {
      const log = lo + (hi-lo)*i/steps
      grid += '<div class="vline" style="left:'+x(log)+'%"><span>'+tick(10**log)+'</span></div>'
    }
    $('plot').innerHTML = grid + points.map(r => button(r,'dot',symbols[r.id],
      'left:'+x(Math.log10(r[axis]))+'%;bottom:'+100*r.rate+'%')).join('')
    positionLabels()
    $('xlabel').textContent = specs[axis][0] + ' · log scale'
    $('key').innerHTML = rows.map(r => button(r,'keyrow',
      '<b>'+symbols[r.id]+'</b><span>'+short[r.id]+(r.full?'':' *')+'</span><span>'+
      value(r,axis)+'</span><strong>'+value(r,'rate')+'</strong>')).join('')
    highlight(selected)
  }
  function highlight(id) {
    for (const b of document.querySelectorAll('[data-series]')) {
      b.classList.toggle('lit', +b.dataset.series===id)
      b.classList.toggle('dim', id!==null && +b.dataset.series!==id)
      b.setAttribute('aria-pressed', +b.dataset.series===selected)
    }
    const r = rows.find(r => r.id===id)
    $('reading').textContent = r ? summary(r) :
      'Select a model to highlight it across charts. Upper left favors higher pass rates and lower resource use.'
  }
  for (const area of [$('bars'), $('trade')]) {
    const target = e => e.target.closest('[data-series]')
    area.onpointerover = area.onfocusin = e => {
      const b = target(e)
      if (b) highlight(+b.dataset.series)
    }
    area.onpointerleave = area.onfocusout = () => highlight(selected)
    area.onclick = e => {
      const b = target(e)
      if (!b) return
      const id = +b.dataset.series
      selected = selected===id ? null : id
      highlight(selected)
    }
  }
  const choices = {Cost:'cost', Time:'time', Tokens:'usage'}
  buttons('axes',Object.keys(choices),'Cost',k => {axis=choices[k];scatter()})
  return data => {
    rows = data.filter(r => r.n).map(r => ({
      ...r, id:models.indexOf(r.model), rate:r.score/r.n,
      cost:r.usd/r.n, time:r.speed, usage:r.tokens/r.n
    }))
    if (!rows.some(r => r.id===selected)) selected = null
    $('bars').innerHTML = ['rate','cost','time'].map(bars).join('')
    $('chartnote').textContent = [
      rows.some(r=>!r.full) ? '* Partial coverage. The striped bars use only attempted tasks.' : '',
      rows.some(r=>r.partial) ? '≥ Lower bound from incomplete usage records.' : '',
      'Costs include failed attempts. Time excludes interrupted attempts.'
    ].filter(Boolean).join(' ')
    scatter()
  }
})()

surface()
$('rates').innerHTML='Fresh / cache read / output<br>'+models.map(m=>'<a href="'+meta[m][4]+'">'+m+'</a> '+meta[m][3]).join('<br>')
fetch('./results.json?v=vibehigh150').then(r=>{
 if(!r.ok)throw Error('Missing results')
 return r.json()
}).then(rows=>{
 data=rows
 defineScopes(rows)
 scope=scopeFromUrl()
 buttons('tabs',[...cohorts.keys(),...suites],scope,next=>{
  if(next===scope)return
  const url=new URL(location.href)
  if(next===all)url.searchParams.delete('suite')
  else url.searchParams.set('suite',next)
  url.hash=''
  history.pushState(null,'',url)
  choose(next)
 })
 for(const b of $('tabs').children){
  if(cohorts.has(b.textContent))b.classList.add('cohort')
  if(b.textContent==='Dislocation')b.classList.add('latest')
 }
 window.addEventListener('popstate',()=>{
  const next=scopeFromUrl()
  if(next!==scope)choose(next)
 })
 buttons('views',['Results','Efficiency'],view,v=>{view=v;sort='score';dir=-1;board()})
 buttons('metrics',['Result','Tokens','API cost'],metric,v=>{metric=v;matrix()})
 $('query').oninput=matrix;$('miss').onchange=matrix;load()
}).catch(()=>{$('coverage').textContent='Could not load scores. Try the CSV download.'})
