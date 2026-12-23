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
  anchor?.setAttribute('aria-expanded','false');anchor=btn;anchor.setAttribute('aria-expanded','true')
  dialog.innerHTML='<header class="state-popup-head">'+(d.icon?'<img src="'+esc(d.icon)+'" alt="" width="42" height="42">':'')+'<div><p>'+esc(d.type||'Estado de combate')+'</p><h2 id="state-popup-title">'+esc(d.name)+'</h2></div><button type="button" aria-label="Fechar estado" class="state-popup-close" autofocus>×</button></header><div class="state-popup-body"><p>'+textMarkup(d.description)+'</p><small>O nível e a duração de cada aplicação ficam na ficha da habilidade.</small></div>'
  const skill=document.querySelector('#skill-dialog')
  const modal=!wide.matches||!!skill?.matches(':modal')
  if(dialog.open&&dialog.matches(':modal')!==modal)dialog.close()
  if(!dialog.open){modal?dialog.showModal():dialog.show()}
  dialog.querySelector('.state-popup-close')?.focus({preventScroll:true})
  position()
 }
 document.addEventListener('click',e=>{const button=e.target.closest?.('.state-ref');if(button){open(button);return}if(dialog.open&&!dialog.matches(':modal')&&!dialog.contains(e.target))dialog.close()})
 dialog.addEventListener('click',e=>{
  if(e.target.closest('.state-popup-close'))dialog.close()
  else if(e.target===dialog){const p=dialog.getBoundingClientRect();if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)dialog.close()}
 })
 dialog.addEventListener('close',()=>{
  anchor?.setAttribute('aria-expanded','false')
  if(anchor?.isConnected)anchor.focus({preventScroll:true});anchor=null
 })
 function schedule(){if(dialog.open&&!moveRequest)moveRequest=requestAnimationFrame(()=>{moveRequest=0;position()})}
 window.addEventListener('resize',schedule)
 window.addEventListener('scroll',schedule,{passive:true,capture:true})
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()})
 return {decorate}
}
