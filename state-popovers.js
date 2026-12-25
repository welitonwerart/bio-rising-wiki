const normalize=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
const escapeRx=s=>s.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&')
export function buildStateMatcher(catalog){
 const pairs=Object.entries(catalog).flatMap(([id,v])=>[v.name,...(v.aliases??[])].map(name=>[normalize(name),id]))
 const mapping=new Map(pairs.filter(p=>p[0]))
 const keys=[...mapping.keys()].sort((a,b)=>b.length-a.length).map(escapeRx)
 const pattern=new RegExp('(^|[^a-z0-9])('+keys.join('|')+')(?=$|[^a-z0-9])','g')
 return function matches(text){
  if(!keys.length)return []
  let plain='',starts=[],ends=[],offset=0
  for(const ch of text){
   const t=normalize(ch)
   for(let k=0;k<t.length;k++){starts.push(offset);ends.push(offset+ch.length)}
   plain+=t;offset+=ch.length
  }
  const result=[]
  for(const m of plain.matchAll(pattern)){
   const at=m.index+m[1].length,last=at+m[2].length-1
   if(starts[at]===undefined||ends[last]===undefined)continue
   const start=starts[at],end=ends[last], label=text.slice(start,end)
   if(m[2]==='postura'&&label[0]===label[0].toLowerCase())continue
   result.push({id:mapping.get(m[2]),start,end,label})
  }
  return result
 }
}

export function createStatePopovers(catalog,{esc,textMarkup}){
 const matches=buildStateMatcher(catalog)
 const dialog=document.querySelector('#state-dialog')
 let anchor=null, moveRequest=0
 const wide=matchMedia('(min-width: 841px)')
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
 let drag=null,settleTimer=0,suppressClickUntil=0,lastSwipe=0,reopenTap=null,reopenTimer=0
 function resetSwipe(){
  clearTimeout(settleTimer);settleTimer=0;drag=null;suppressClickUntil=0
  dialog.classList.remove('state-dragging','state-settling','state-swipe-closing')
  dialog.style.removeProperty('--state-drag-y');dialog.style.removeProperty('--state-backdrop-alpha')
 }
 function dragPosition(distance){
  dialog.style.setProperty('--state-drag-y',distance+'px')
  dialog.style.setProperty('--state-backdrop-alpha',String(Math.max(0,.6*(1-distance/Math.max(1,dialog.offsetHeight)))))
 }
 function finishDrag(dismiss){
  if(!drag)return
  const moved=drag.moved;drag=null
  if(moved)suppressClickUntil=performance.now()+350
  dialog.classList.remove('state-dragging')
  dialog.classList.add('state-settling')
  if(dismiss){
   lastSwipe=performance.now();
   dragPosition(dialog.offsetHeight+Math.max(16,innerHeight-dialog.getBoundingClientRect().bottom+16))
   const close=()=>{dialog.classList.add('state-swipe-closing');if(dialog.open)dialog.close()}
   settleTimer=setTimeout(close,reduceMotion.matches?80:235)
  }else{
   dragPosition(0)
   settleTimer=setTimeout(()=>{dialog.classList.remove('state-settling');dialog.style.removeProperty('--state-drag-y');dialog.style.removeProperty('--state-backdrop-alpha')},reduceMotion.matches?0:235)
  }
 }
 // Drag only the header/grabber; the scrollable definition stays untouched.
 dialog.addEventListener('pointerdown',e=>{
  if(wide.matches||!dialog.open||drag||dialog.classList.contains('state-swipe-closing')||!e.isPrimary||e.button!==0)return
  const head=e.target.closest('.state-popup-head');if(!head||e.target.closest('.state-popup-close'))return
  clearTimeout(settleTimer);dialog.classList.remove('state-settling')
  const capture=e.target.closest('.state-sheet-handle')||head
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,current:0,moved:false,lastY:e.clientY,lastTime:performance.now(),velocity:0}
  capture.setPointerCapture(e.pointerId)
 })
 dialog.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dy=e.clientY-drag.y,dx=e.clientX-drag.x
  if(!drag.moved&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.25){drag.moved=true;finishDrag(false);return}
  if(!drag.moved&&Math.abs(dy)<6)return
  drag.moved=true;dialog.classList.add('state-dragging');drag.current=Math.max(0,dy)
  const now=performance.now(),elapsed=now-drag.lastTime;if(elapsed>0)drag.velocity=(e.clientY-drag.lastY)/elapsed
  drag.lastTime=now;drag.lastY=e.clientY;dragPosition(drag.current)
 })
 dialog.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const distance=Math.max(0,e.clientY-drag.y),threshold=Math.min(110,Math.max(65,dialog.offsetHeight*.26))
  const quick=distance>=45&&drag.velocity>.65&&performance.now()-drag.lastTime<100
  finishDrag(drag.moved&&(distance>=threshold||quick))
 })
 dialog.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)finishDrag(false)})
 dialog.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)finishDrag(false)})
 wide.addEventListener('change',()=>{if(wide.matches)resetSwipe()})
 dialog.addEventListener('click',e=>{if(performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true)

 function decorate(root,selector){
  if(!root)return
  for(const el of root.querySelectorAll(selector)){
   const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   const nodes=[]
   while(walk.nextNode()){
    const n=walk.currentNode
    if(n.parentElement?.closest('button,a,code,script'))continue
    nodes.push(n)
   }
   for(const n of nodes){
    const hits=matches(n.data);if(!hits.length)continue
    const frag=document.createDocumentFragment()
    let pivot=0
    for(const hit of hits){
     if(hit.start>pivot)frag.append(document.createTextNode(n.data.slice(pivot,hit.start)))
     const btn=document.createElement('button')
     btn.type='button';btn.className='state-ref';btn.dataset.state=hit.id;btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls','state-dialog');btn.setAttribute('aria-expanded','false');btn.textContent=hit.label
     frag.append(btn);pivot=hit.end
    }
    if(pivot<n.data.length)frag.append(document.createTextNode(n.data.slice(pivot)))
    n.replaceWith(frag)
   }
  }
 }
 function position(){
  if(!dialog.open||!anchor?.isConnected)return
  if(!wide.matches){dialog.style.left='';dialog.style.top='';return}
  const a=anchor.getBoundingClientRect(), gap=12,w=dialog.offsetWidth,h=dialog.offsetHeight
  const vw=document.documentElement.clientWidth,vh=window.innerHeight
  const host=anchor.closest('#skill-dialog'),side=host&&!host.matches(':modal')?host.getBoundingClientRect():a
  const right=vw-side.right,left=side.left,moreSpace=right>=left
  let x,y
  if(vw>600&&(moreSpace?right:left)>=w+gap){
   x=moreSpace?side.right+gap:side.left-w-gap
   y=a.top-24
  }else{
   x=a.left+a.width/2-w/2
   y=vh-a.bottom>=h+gap?a.bottom+gap:a.top-h-gap
  }
  dialog.style.left=Math.max(gap,Math.min(vw-w-gap,x))+'px'
  dialog.style.top=Math.max(gap,Math.min(vh-h-gap,y))+'px'
 }
 function open(btn){
  const d=catalog[btn.dataset.state];if(!d)return
  resetSwipe();anchor?.setAttribute('aria-expanded','false');anchor=btn;anchor.setAttribute('aria-expanded','true')
  dialog.innerHTML='<header class="state-popup-head"><button type="button" class="state-sheet-handle" aria-label="Fechar estado: toque ou arraste para baixo"><span aria-hidden="true"></span></button>'+ (d.icon?'<img class="state-art-original" src="'+esc(d.icon)+'" alt="" width="44" height="44">':'')+'<div><p>'+esc(d.type||'Estado de combate')+'</p><h2 id="state-popup-title">'+esc(d.name)+'</h2></div><button type="button" aria-label="Fechar estado" class="state-popup-close">×</button></header><div class="state-popup-body"><p>'+textMarkup(d.description)+'</p><small>O nível e a duração de cada aplicação ficam na ficha da habilidade.</small></div>'
  const skill=document.querySelector('#skill-dialog')
  const modal=!wide.matches||!!skill?.matches(':modal')||!!document.querySelector('#glossary-dialog:modal,.personal-sheet:modal')
  if(dialog.open&&dialog.matches(':modal')!==modal)dialog.close()
  if(!dialog.open){modal?dialog.showModal():dialog.show()}
  dialog.querySelector(wide.matches?'.state-popup-close':'.state-sheet-handle')?.focus({preventScroll:true})
  position()
 }
 // On touch Chromium can suppress the first synthesized click immediately after a swipe.
 // Recover only a verified stationary primary tap on a state reference, never a scroll.
 document.addEventListener('pointerdown',e=>{
  const btn=e.target.closest?.('.state-ref');
  reopenTap=!dialog.open&&e.pointerType==='touch'&&e.isPrimary&&btn&&lastSwipe>0&&performance.now()-lastSwipe<600?{btn,id:e.pointerId,x:e.clientX,y:e.clientY,hash:location.hash}:null;
 },{passive:true});
 document.addEventListener('pointermove',e=>{if(reopenTap?.id===e.pointerId&&Math.hypot(e.clientX-reopenTap.x,e.clientY-reopenTap.y)>8)reopenTap=null},{passive:true});
 document.addEventListener('pointercancel',()=>{reopenTap=null},{passive:true});
 document.addEventListener('pointerup',e=>{
  const tap=reopenTap;reopenTap=null;if(!tap||tap.id!==e.pointerId||e.target.closest?.('.state-ref')!==tap.btn)return;
  clearTimeout(reopenTimer);reopenTimer=setTimeout(()=>{if(!dialog.open&&tap.btn.isConnected&&location.hash===tap.hash)open(tap.btn)},75);
 },{passive:true});
 document.addEventListener('click',e=>{const button=e.target.closest?.('.state-ref');if(button){clearTimeout(reopenTimer);open(button);return}if(dialog.open&&!dialog.matches(':modal')&&!dialog.contains(e.target))dialog.close()})
 dialog.addEventListener('click',e=>{
  if(e.target.closest('.state-popup-close,.state-sheet-handle'))dialog.close()
  else if(e.target===dialog){const p=dialog.getBoundingClientRect();if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)dialog.close()}
 })
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;resetSwipe();
  anchor?.setAttribute('aria-expanded','false')
  if(anchor?.isConnected)anchor.focus({preventScroll:true});anchor=null
 })
 function schedule(){if(dialog.open&&!moveRequest)moveRequest=requestAnimationFrame(()=>{moveRequest=0;position()})}
 window.addEventListener('resize',schedule)
 window.addEventListener('scroll',schedule,{passive:true,capture:true})
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()})
 return {decorate}
}
