import {bindSheetGesture,sheetHandle} from './sheet-gesture.js?v=1'
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const pathNames={inata:'Inata',i:'Caminho I',ii:'Caminho II',hibrido:'Híbrido'}
const pathMarks={inata:'N',i:'I',ii:'II',hibrido:'H'}
const storageKey='brt-mutation-view-v1'
function readViews(){try{const data=JSON.parse(localStorage.getItem(storageKey)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}}
function readView(id){return readViews()[id]||{}}
function writeView(id,value){try{const data=readViews();data[id]=value;localStorage.setItem(storageKey,JSON.stringify(data))}catch{}}
const finite=(v,fallback=0)=>typeof v==='number'&&Number.isFinite(v)?v:fallback
export function mountMutation(root, meta, klass, deps){
 const {esc,textMarkup,initial,decorate,areaOf,favoriteMarkup,iconOf}=deps
 const stage=root.querySelector('.map-stage'), plane=root.querySelector('.map-plane'), panel=root.querySelector('.map-passive')
 const position=meta?.points?.map(p=>({...p,node:klass.tree.find(n=>n.id===p.id)})).filter(p=>p.node)||[]
 if(!position.length||!stage||!plane||!panel)return
 const stored=readView(klass.id)
 let zoom=clamp(finite(stored.zoom,1),1,4),dx=0,dy=0,selected=null,fit=0,pointers=new Map(),moved=false,denyClicksUntil=0,glide=0,disposed=false
 let pendingPan={x:clamp(finite(stored.x),-meta.width*2,meta.width*2),y:clamp(finite(stored.y),-meta.height*2,meta.height*2)},saveTimer=0
 const calm=matchMedia('(prefers-reduced-motion: reduce)')
 const narrow=matchMedia('(max-width:840px)')
 const panelGesture=bindSheetGesture(panel,{dragSelector:'.map-passive header',isOpen:()=>!panel.hidden,close:()=>close(true)})
 const fullBtn=root.querySelector('[data-zoom=full]')
 const notice=root.querySelector('.zoom-scale')
 const legend=document.createElement('div')
 legend.className='map-legend'
 legend.setAttribute('aria-label','Legenda dos caminhos')
 legend.innerHTML=Object.keys(pathNames).map(path=>'<span class="map-path-key" data-path="'+path+'"><span class="map-path-symbol" aria-hidden="true">'+pathMarks[path]+'</span>'+pathNames[path]+'</span>').join('')
 root.querySelector('.map-toolbar').after(legend)
 const shortcut=document.createElement('p')
 shortcut.className='map-shortcuts'
 shortcut.id='map-shortcuts-'+klass.id
 shortcut.textContent='Toque em um nó para consultar. Arraste ou use as setas para mover; use + e − para aproximar ou afastar.'
 shortcut.hidden=true
 root.append(shortcut)
 stage.setAttribute('aria-describedby',shortcut.id)
 plane.innerHTML='<img draggable="false" alt="" src="'+esc(meta.image)+'">'+position.map(p=>'<button type="button" class="map-node" data-node="'+esc(p.id)+'" data-path="'+esc(p.node.path)+'" aria-label="'+esc(p.node.name+' · '+(pathNames[p.node.path]||''))+'" title="'+esc(p.node.name)+'" aria-expanded="false" aria-controls="map-passive">'+(meta.live_icons&&iconOf?.(p.node)?'<img class="map-node-live-icon" draggable="false" alt="" src="'+esc(iconOf(p.node))+'">':'')+'<span class="map-node-mark" aria-hidden="true">'+esc(pathMarks[p.node.path]||'')+'</span></button>').join('')+'<span class="map-node-label" aria-hidden="true" hidden></span>'
 const label=plane.querySelector('.map-node-label')
 const byId=new Map(Array.from(plane.querySelectorAll('button')).map(b=>[b.dataset.node,b]))
 const layers=()=>{
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return null
  const nextFit=Math.min(w/meta.width,h/meta.height)*.97
  if(pendingPan){dx=pendingPan.x*nextFit*zoom;dy=pendingPan.y*nextFit*zoom;pendingPan=null}
  else if(fit&&nextFit!==fit){dx*=nextFit/fit;dy*=nextFit/fit}
  fit=nextFit
  return {w,h,s:fit*zoom}
 }
 function keepPannable(l){const {w,h,s}=l,mx=Math.max(w*.38,meta.width*s*.5+w*.12),my=Math.max(h*.38,meta.height*s*.5+h*.42);dx=clamp(dx,-mx,mx);dy=clamp(dy,-my,my)}
 function locate(p,l){const {w,h,s}=l;return {x:w/2+dx+(p.x-meta.width/2)*s,y:h/2+dy+(p.y-meta.height/2)*s}}
 function getState(){const s=fit*zoom;return {zoom,x:pendingPan?.x??(s?dx/s:0),y:pendingPan?.y??(s?dy/s:0),selected:selected?.id||null}}
 function save(){clearTimeout(saveTimer);saveTimer=0;if(!disposed)writeView(klass.id,getState())}
 function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(save,140)}
 function draw(){
  const l=layers();if(!l)return
  keepPannable(l)
  const {w,h,s}=l,img=plane.querySelector('img')
  Object.assign(img.style,{width:meta.width*s+'px',height:meta.height*s+'px',left:w/2+dx-meta.width*s/2+'px',top:h/2+dy-meta.height*s/2+'px'})
  for(const p of position){
   const b=byId.get(p.id),q=locate(p,l),target=Math.max(44,meta.node_size*s)
   Object.assign(b.style,{left:q.x+'px',top:q.y+'px',width:target+'px',height:target+'px'})
   b.style.setProperty('--focus-size',Math.max(26,meta.node_size*s)+'px')
   if(meta.live_icons)b.style.setProperty('--live-icon-size',meta.node_size*s*.93+'px')
  }
  if(selected){
   const q=locate(selected,l),marker=Math.max(44,meta.node_size*s),labelWidth=Math.min(192,w-16)
   label.textContent=selected.node.name;label.hidden=false
   Object.assign(label.style,{maxWidth:labelWidth+'px',left:clamp(q.x,labelWidth/2+8,w-labelWidth/2-8)+'px',top:(q.y-marker/2-5>30?q.y-marker/2-5:q.y+marker/2+4)+'px'})
   label.dataset.below=String(q.y-marker/2-5<=30)
  }else label.hidden=true
  notice.textContent=Math.round(zoom*100)+'%'
  root.querySelector('[data-zoom=out]').disabled=zoom<=1
  root.querySelector('[data-zoom=in]').disabled=zoom>=4
 }
 // Visible area in stage coordinates, avoiding sticky header, dock and sheet.
 function visibleBand(){
  if(!narrow.matches)return {x:stage.clientWidth/2,y:stage.clientHeight/2,top:0,bottom:stage.clientHeight}
  const box=stage.getBoundingClientRect(),vh=innerHeight
  let top=Math.max(box.top,0),bottom=Math.min(box.bottom,vh)
  if(!root.classList.contains('is-full')){
   const header=document.querySelector('.site-header .header-row')?.getBoundingClientRect()
   if(header)top=Math.max(top,header.bottom+8)
   const tab=document.querySelector('#tabs:not([hidden])')?.getBoundingClientRect()
   if(tab){
    if(matchMedia('(min-width: 841px)').matches)top=Math.max(top,tab.bottom+8)
    else bottom=Math.min(bottom,tab.top-8)
   }
  }
  if(!panel.hidden&&narrow.matches)bottom=Math.min(bottom,panel.getBoundingClientRect().top-8)
  if(bottom-top<80){top=Math.max(box.top,0);bottom=Math.min(box.bottom,vh)}
  return {x:stage.clientWidth/2,y:(top+bottom)/2-box.top,top:top-box.top,bottom:bottom-box.top}
 }
 function focusOn(p){
  const l=layers();if(!l)return
  const {w,h,s}=l,t=visibleBand()
  const tx=t.x-w/2-(p.x-meta.width/2)*s,ty=t.y-h/2-(p.y-meta.height/2)*s
  cancelAnimationFrame(glide);glide=0
  if(calm.matches){dx=tx;dy=ty;draw();saveSoon();return}
  const fx=dx,fy=dy,t0=performance.now(),ms=260
  const step=now=>{const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);dx=fx+(tx-fx)*e;dy=fy+(ty-fy)*e;draw();if(k<1)glide=requestAnimationFrame(step);else{glide=0;saveSoon()}}
  glide=requestAnimationFrame(step)
 }
 function ensureVisible(p){const l=layers();if(!l)return;const q=locate(p,l),band=visibleBand(),r=Math.max(22,meta.node_size*l.s/2);if(q.x-r<0||q.x+r>l.w||q.y-r<band.top||q.y+r>band.bottom)focusOn(p)}
 function open(p,focus=false,preserveView=false){
  panelGesture.reset();selected=p;const n=p.node
  for(const [id,b] of byId)b.setAttribute('aria-expanded',String(id===p.id))
  const requires=(n.requires??[]).map(id=>klass.tree.find(x=>x.id===id)?.name).filter(Boolean)
  const rank=n.path==='inata'?'Inata · sem custo':(pathNames[n.path]||'Mutação')+' · Nível '+n.level+' · '+(n.cost||1)+' ponto'+(n.cost>1?'s':'')
  const alt=(n.replaces??[]).map(id=>klass.tree.find(x=>x.id===id)?.name).filter(Boolean)
  const bonuses=[n.bonusPA?'+'+n.bonusPA+' PA':'',n.bonusPM?'+'+n.bonusPM+' PM':''].filter(Boolean)
  panel.innerHTML='<header>'+sheetHandle('Fechar descrição')+'<div class="org-map-title">'+(iconOf?.(n)?'<img class="org-map-icon" src="'+esc(iconOf(n))+'" alt="" width="44" height="44">':'')+'<div><p class="map-path-rank" data-path="'+esc(n.path)+'"><span class="map-path-symbol" aria-hidden="true">'+esc(pathMarks[n.path]||'')+'</span>'+esc(rank)+'</p><h3 id="map-passive-title">'+esc(n.name)+'</h3></div></div><div class="map-panel-actions">'+(favoriteMarkup?.(n)||'')+'<button type="button" class="map-close" aria-label="Fechar descrição">×</button></div></header><div class="map-passive-text"><p>'+textMarkup(n.effect)+'</p>'+(areaOf?.(n)??'')+(requires.length?'<p class="map-note"><strong>'+ (n.any?'Requer um destes:':'Requer:')+'</strong> '+esc(requires.join(n.any?' ou ':', '))+'</p>':'')+(alt.length?'<p class="map-note"><strong>Alternativa a:</strong> '+esc(alt.join(' ou '))+'</p>':'')+(bonuses.length?'<p class="map-note"><strong>Bônus da rota:</strong> '+esc(bonuses.join(' · '))+'</p>':'')+'</div>'
  decorate?.(panel,".map-passive-text p:first-child")
  panel.hidden=false;panel.scrollTop=0
  draw()
  if(preserveView)ensureVisible(p);else focusOn(p)
  if(focus)panel.querySelector(narrow.matches?'.sheet-gesture-handle':'.map-close')?.focus({preventScroll:true})
  saveSoon()
  root.dispatchEvent(new CustomEvent('mutation-node-open',{bubbles:true,detail:{classId:klass.id,nodeId:n.id,restored:preserveView}}))
 }
 function close(restore=false){
  const b=selected&&byId.get(selected.id);selected=null;panel.hidden=true;panelGesture.reset()
  for(const b of byId.values())b.setAttribute('aria-expanded','false')
  label.hidden=true
  if(restore)b?.focus({preventScroll:true})
  saveSoon()
 }
 function zoomAt(next,px,py){
  const l=layers();if(!l)return;cancelAnimationFrame(glide);glide=0
  const n=clamp(next,1,4),r=n/zoom,{w,h}=l
  dx=px-w/2-(px-w/2-dx)*r;dy=py-h/2-(py-h/2-dy)*r;zoom=n;draw();saveSoon()
 }
 function center(){cancelAnimationFrame(glide);glide=0;zoom=1;dx=0;dy=0;pendingPan=null;close();draw();saveSoon()}
 function setFull(on){
  root.classList.toggle('is-full',on);document.body.classList.toggle('map-full',on)
  if(fullBtn){fullBtn.setAttribute('aria-pressed',String(on));fullBtn.setAttribute('aria-label',on?'Sair da tela cheia':'Tela cheia');fullBtn.title=on?'Sair da tela cheia (Esc)':'Tela cheia'}
  requestAnimationFrame(()=>{if(disposed)return;draw();if(selected)ensureVisible(selected);saveSoon()})
 }
 const onKey=e=>{if(e.key==='Escape'&&root.classList.contains('is-full')&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){if(selected)close(true);else setFull(false)}}
 document.addEventListener('keydown',onKey)
 root.querySelector('.map-toolbar').addEventListener('click',e=>{
  const cmd=e.target.closest('[data-zoom]')?.dataset.zoom;if(!cmd)return
  if(cmd==='full')setFull(!root.classList.contains('is-full'));else if(cmd==='fit')center();else zoomAt(zoom*(cmd==='in'?1.3:1/1.3),stage.clientWidth/2,stage.clientHeight/2)
 })
 stage.addEventListener('click',e=>{
  const b=e.target.closest('[data-node]')
  if(b&&performance.now()>=denyClicksUntil){
   const n=position.find(x=>x.id===b.dataset.node)
   if(selected?.id===n.id)close(e.detail===0);else open(n,e.detail===0,!narrow.matches)
  }else if(e.target.closest('.map-close'))close(true)
 })
 panel.addEventListener('click',e=>{if(e.target.closest('.map-close'))close(true)})
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}})
 stage.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&selected){e.preventDefault();close(true);return}
  const b=e.target.closest('[data-node]')
  if(b&&e.key.startsWith('Arrow')){
   const source=position.find(p=>p.id===b.dataset.node);if(!source)return
   const ux=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,uy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0
   const ranked=position.filter(p=>p!==source).map(p=>{const x=p.x-source.x,y=p.y-source.y;return {p,d:x*ux+y*uy,c:Math.abs(x*uy-y*ux)}}).filter(x=>x.d>0).sort((a,b)=>(a.d+a.c*2.2)-(b.d+b.c*2.2))
   if(ranked.length){e.preventDefault();const p=ranked[0].p;byId.get(p.id)?.focus({preventScroll:true});ensureVisible(p)}
   return
  }
  if(e.target!==stage&&!b)return
  if(e.key==='+'||e.key==='='){e.preventDefault();zoomAt(zoom*1.3,stage.clientWidth/2,stage.clientHeight/2)}
  else if(e.key==='-'){e.preventDefault();zoomAt(zoom/1.3,stage.clientWidth/2,stage.clientHeight/2)}
  else if(e.key==='0'){e.preventDefault();center()}
  else if(e.key.startsWith('Arrow')){e.preventDefault();cancelAnimationFrame(glide);glide=0;dx+=e.key==='ArrowLeft'?28:e.key==='ArrowRight'?-28:0;dy+=e.key==='ArrowUp'?28:e.key==='ArrowDown'?-28:0;draw();saveSoon()}
 })
 stage.addEventListener('wheel',e=>{
  if(e.target.closest('.map-passive')||!e.ctrlKey)return
  e.preventDefault();const box=stage.getBoundingClientRect()
  zoomAt(zoom*(e.deltaY<0?1.16:1/1.16),e.clientX-box.left,e.clientY-box.top)
 },{passive:false})
 function span(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
 stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('.map-passive')||(e.pointerType==='mouse'&&e.button!==0))return
  if(!pointers.size){moved=false;cancelAnimationFrame(glide);glide=0}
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
  else{dx+=next.x-old.x;dy+=next.y-old.y;draw();saveSoon()}
  pointers.set(e.pointerId,next)
 })
 function end(e){if(moved){denyClicksUntil=performance.now()+180;saveSoon()}pointers.delete(e.pointerId)}
 stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end)
 stage.addEventListener('pointerleave',e=>{if(!stage.hasPointerCapture(e.pointerId))pointers.delete(e.pointerId)})
 const ro=new ResizeObserver(()=>{draw()});ro.observe(stage);draw()
 const picked=position.find(x=>x.id===(initial||stored.selected))
 if(picked)open(picked,false,!initial)
 return {
  dispose(){save();disposed=true;clearTimeout(saveTimer);panelGesture.dispose();ro.disconnect();cancelAnimationFrame(glide);document.removeEventListener('keydown',onKey);document.body.classList.remove('map-full')},
  open(id){const p=position.find(x=>x.id===id);if(p)open(p)},
  close,getState
 }
}
