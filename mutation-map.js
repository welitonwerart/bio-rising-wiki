const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export function mountMutation(root, meta, klass, deps){
 const {esc,textMarkup,initial,decorate}=deps
 const stage=root.querySelector('.map-stage'), plane=root.querySelector('.map-plane'), panel=root.querySelector('.map-passive')
 const position=meta.points.map(p=>({...p,node:klass.tree.find(n=>n.id===p.id)})).filter(p=>p.node)
 if(!position.length)return
 let zoom=1, dx=0, dy=0, selected=null, fit=1, pointers=new Map(), moved=false, denyClicksUntil=0
 const notice=root.querySelector('.zoom-scale')
 plane.innerHTML='<img draggable="false" alt="" src="'+esc(meta.image)+'">'+position.map(p=>'<button type="button" class="map-node" data-node="'+esc(p.id)+'" aria-label="'+esc(p.node.name)+'" title="'+esc(p.node.name)+'" aria-expanded="false" aria-controls="map-passive"></button>').join('')
 const byId=new Map(Array.from(plane.querySelectorAll('button')).map(b=>[b.dataset.node,b]))
 const layers=()=>{const w=stage.clientWidth,h=stage.clientHeight;fit=Math.min(w/meta.width,h/meta.height)*.97;return {w,h,s:fit*zoom}}
 function keepPannable(){const {w,h,s}=layers();dx=clamp(dx,-Math.max(w*.38,meta.width*s*.47),Math.max(w*.38,meta.width*s*.47));dy=clamp(dy,-Math.max(h*.38,meta.height*s*.47),Math.max(h*.38,meta.height*s*.47))}
 function locate(p){
  const {w,h,s}=layers()
  return {x:w/2+dx+(p.x-meta.width/2)*s,y:h/2+dy+(p.y-meta.height/2)*s}
 }
 function draw(){
  keepPannable()
  const {w,h,s}=layers(),img=plane.querySelector('img')
  Object.assign(img.style,{width:meta.width*s+'px',height:meta.height*s+'px',left:w/2+dx-meta.width*s/2+'px',top:h/2+dy-meta.height*s/2+'px'})
  for(const p of position){
   const b=byId.get(p.id),q=locate(p),target=Math.max(44,meta.node_size*s)
   Object.assign(b.style,{left:q.x+'px',top:q.y+'px',width:target+'px',height:target+'px'})
   b.style.setProperty('--focus-size',Math.max(26,meta.node_size*s)+'px')
  }
  notice.textContent=Math.round(zoom*100)+'%'
  root.querySelector('[data-zoom=out]').disabled=zoom<=1
  root.querySelector('[data-zoom=in]').disabled=zoom>=4
  if(selected)place()
 }
 function place(){
  const {w,h,s}=layers(), q=locate(selected),g=Math.max(22,meta.node_size*s/2)+10
  const pw=panel.offsetWidth,ph=panel.offsetHeight
  const right=w-q.x>=q.x
  const x=clamp(right?q.x+g:q.x-g-pw,8,Math.max(8,w-pw-8))
  const y=clamp(q.y-37,8,Math.max(8,h-ph-8))
  Object.assign(panel.style,{left:x+'px',top:y+'px'})
 }
 function open(p,focus=false){
  selected=p;const n=p.node
  for(const [id,b] of byId)b.setAttribute('aria-expanded',String(id===p.id))
  const deps=(n.requires??[]).map(id=>klass.tree.find(x=>x.id===id)?.name).filter(Boolean)
  const rank=n.path==='inata'?'Inata · sem custo':'Nível '+n.level+' · '+(n.cost||1)+' ponto'+(n.cost>1?'s':'')
  const alt=(n.replaces??[]).map(id=>klass.tree.find(x=>x.id===id)?.name).filter(Boolean)
  const bonuses=[n.bonusPA?'+'+n.bonusPA+' PA':'',n.bonusPM?'+'+n.bonusPM+' PM':''].filter(Boolean)
  panel.innerHTML='<header><div><p>'+esc(rank)+'</p><h3 id="map-passive-title">'+esc(n.name)+'</h3></div><button type="button" class="map-close" aria-label="Fechar descrição">×</button></header><div class="map-passive-text"><p>'+textMarkup(n.effect)+'</p>'+(deps.length?'<p class="map-note"><strong>'+ (n.any?'Requer um destes:':'Requer:')+'</strong> '+esc(deps.join(n.any?' ou ':', '))+'</p>':'')+(alt.length?'<p class="map-note"><strong>Alternativa a:</strong> '+esc(alt.join(' ou '))+'</p>':'')+(bonuses.length?'<p class="map-note"><strong>Bônus da rota:</strong> '+esc(bonuses.join(' · '))+'</p>':'')+'</div>'
  decorate?.(panel,".map-passive-text p:first-child")
  panel.hidden=false
  const {w}=layers(),q=locate(p),half=Math.max(22,meta.node_size*fit*zoom/2)+13
  const right=q.x<=w/2
  const required=panel.offsetWidth+half+8
  if((right?w-q.x:q.x)<required){const safe=right?Math.max(26,w-required):Math.min(w-26,required);dx+=safe-q.x}
  draw()
  if(focus)panel.querySelector('.map-close').focus()
 }
 function close(restore=false){
  const b=selected&&byId.get(selected.id);selected=null;panel.hidden=true
  for(const b of byId.values())b.setAttribute('aria-expanded','false')
  if(restore)b?.focus({preventScroll:true})
 }
 function zoomAt(next, px,py){
  const n=clamp(next,1,4),r=n/zoom,{w,h}=layers()
  dx=px-w/2-(px-w/2-dx)*r;dy=py-h/2-(py-h/2-dy)*r;zoom=n;draw()
 }
 function center(){zoom=1;dx=0;dy=0;close();draw()}
 root.querySelector('.map-toolbar').addEventListener('click',e=>{
  const cmd=e.target.closest('[data-zoom]')?.dataset.zoom;if(!cmd)return
  if(cmd==='fit')center();else zoomAt(zoom*(cmd==='in'?1.3:1/1.3),stage.clientWidth/2,stage.clientHeight/2)
 })
 stage.addEventListener('click',e=>{
  const b=e.target.closest('[data-node]')
  if(b&&performance.now()>=denyClicksUntil){
   const n=position.find(x=>x.id===b.dataset.node)
   if(selected?.id===n.id)close(e.detail===0);else open(n,e.detail===0)
  }else if(e.target.closest('.map-close'))close(true)
 })
 stage.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&selected){e.stopPropagation();close(true);return}
  if(e.target!==stage)return
  if(e.key==='+'||e.key==='='){e.preventDefault();zoomAt(zoom*1.3,stage.clientWidth/2,stage.clientHeight/2)}
  else if(e.key==='-'){e.preventDefault();zoomAt(zoom/1.3,stage.clientWidth/2,stage.clientHeight/2)}
  else if(e.key==='0'){e.preventDefault();center()}
  else if(e.key.startsWith('Arrow')){e.preventDefault();dx+=e.key==='ArrowLeft'?28:e.key==='ArrowRight'?-28:0;dy+=e.key==='ArrowUp'?28:e.key==='ArrowDown'?-28:0;draw()}
 })
 stage.addEventListener('wheel',e=>{
  if(e.target.closest('.map-passive')||!e.ctrlKey)return
  e.preventDefault();const box=stage.getBoundingClientRect()
  zoomAt(zoom*(e.deltaY<0?1.16:1/1.16),e.clientX-box.left,e.clientY-box.top)
 },{passive:false})
 function span(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
 stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('.map-passive')||(e.pointerType==='mouse'&&e.button!==0))return
  if(!pointers.size)moved=false
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY})
 })
 stage.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return
  const old=pointers.get(e.pointerId),next={...old,x:e.clientX,y:e.clientY}
  if(!moved&&(Math.hypot(next.x-old.sx,next.y-old.sy)>5||pointers.size>1))moved=true
  if(!moved)return
  if(!stage.hasPointerCapture(e.pointerId))stage.setPointerCapture(e.pointerId)
  const other=Array.from(pointers).find(([id])=>id!==e.pointerId)?.[1]
  if(other){const box=stage.getBoundingClientRect();const dist=span(old,other);if(dist>8)zoomAt(zoom*span(next,other)/dist,(next.x+other.x)/2-box.left,(next.y+other.y)/2-box.top)}
  else{dx+=next.x-old.x;dy+=next.y-old.y;draw()}
  pointers.set(e.pointerId,next)
 })
 function end(e){if(moved)denyClicksUntil=performance.now()+180;pointers.delete(e.pointerId)}
 stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end)
 stage.addEventListener('pointerleave',e=>{if(!stage.hasPointerCapture(e.pointerId))pointers.delete(e.pointerId)})
 const ro=new ResizeObserver(draw);ro.observe(stage);draw()
 if(initial){const picked=position.find(x=>x.id===initial);if(picked)open(picked)}
 return {dispose(){ro.disconnect()},open(id){const p=position.find(x=>x.id===id);if(p)open(p)},close}
}
