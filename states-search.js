export const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s+/g,' ').trim()
const plain=s=>String(s??'').replace(/\[\/?[a-z_]+(?:=[^\]]*)?\]/gi,'').trim()
const words=s=>norm(s).split(/\W+/).filter(Boolean)
const unique=a=>[...new Set(a)]
function findTerm(s,term){const a=norm(s),q=norm(term);let i=a.indexOf(q);while(i>=0){if((!i||!/[a-z0-9]/.test(a[i-1]))&&(i+q.length===a.length||!/[a-z0-9]/.test(a[i+q.length])))return i;i=a.indexOf(q,i+1)}return -1}
function lines(s){return s.split(/\n/).map(plain).filter(Boolean)}
const trigger=/\b(?:se|sem|quando|contra|com|ao|apos|depois|enquanto)\b/
const applying=/\b(?:aplica(?:m|ndo)?|concede(?:m)?|ganha(?:m)?|inflige|recebe(?:m)?|reaplica|adiciona|impoe|ativa|transmite|espalha|gera|poe)\b/
const actionOther=/\b(?:nao|consome|consumir|remove|sofrer|retira|perde|gasta|copiar|resiste)\b/
const leadState=/^(?:[\d.]+[%]?\s+(?:de\s+)?)?(?:a |o |um |uma )?/
function kind(line,term){
 const a=norm(line),i=findTerm(a,term)
 if(i<0)return 'mentions'
 const pre=a.slice(0,i),after=a.slice(i+norm(term).length)
 const local=pre.includes(':')?pre.slice(pre.lastIndexOf(':')+1).trim():pre
 const tagged=/^(?:\s*[:(]?\s*[+−-]?\s*(?:\d|niv\b|(?:iv|v|iii|ii|i)\b))/i.test(after)
 if(!actionOther.test(local)&&applying.test(local))return 'apply'
 if(!local.replace(leadState,'').trim()&&tagged)return 'apply'
 if(trigger.test(local))return 'mentions'
 return 'mentions'
}
export function buildStateIndex(classes,stateNames,guides={}) {
 const nameList=unique([...Object.values(stateNames), 'Armadura','Blindagem','Exposição','Marca de Foco','Vínculo Ofensivo','Vínculo Protetor','Fluxo Sanguíneo','Inflamado','Supressão','Ressonância','Aquecimento','Inércia'].filter(Boolean)).sort((a,b)=>a.localeCompare(b,'pt-BR'))
 const index=[]
 for(const klass of classes){
  for(const h of klass.skills){
   const at100=h.variants[h.levels[99]]
   const effectLines=unique([...at100[2],...h.variants.flatMap(v=>v[2])].map(x=>plain(x.texto)).filter(Boolean))
   const conditionLines=unique(at100[4].map(x=>plain(x.texto)).filter(Boolean))
   index.push({klass:klass.name,cid:klass.id,id:h.id,name:h.name,area:'kit',group:h.group,icon:h.icon,effectLines,conditionLines})
  }
  for(const reaction of guides[klass.id]?.reactions?.detail??[]){
   const id=norm(reaction.name).replace(/[^a-z0-9]+/g,'_')
   index.push({klass:klass.name,cid:klass.id,id,name:reaction.name,area:'visao',group:'Reação elemental',icon:'',effectLines:[reaction.description].filter(Boolean).flatMap(x=>x.split(/(?<=\.)\s+/)),conditionLines:[]})
  }
  for(const n of klass.tree)index.push({klass:klass.name,cid:klass.id,id:n.id,name:n.name,area:'mutacao',group:'Mutação',icon:n.icon,effectLines:lines(n.effect),conditionLines:[]})
 }
 return {index,nameList}
}
export function searchState(index,term){
 const q=norm(term)
 if(q.length<2)return []
 const tokens=words(q)
 const out=[]
 for(const rec of index){
  let score=0,best='',typ='mentions'
  for(const line of rec.effectLines){
   const at=findTerm(line,q)
   let rank=0,t='mentions'
   if(at>=0){t=kind(line,q);rank=t==='apply'?55:38}
   else if(tokens.length===1&&norm(line).includes(q))rank=20
   if(rank>score){score=rank;best=line;typ=t}
  }
  for(const line of rec.conditionLines)if(findTerm(line,q)>=0&&score<29){score=29;best=line;typ='mentions'}
  if(score)out.push({...rec,snippet:best,score,kind:typ})
 }
 return out.sort((a,b)=>b.score-a.score||a.klass.localeCompare(b.klass,'pt-BR')||a.name.localeCompare(b.name,'pt-BR'))
}
export function mountStateSearch(root,list,deps){
 const {esc,route}=deps
 const {index,nameList}=list
 const examples=['Exposição','Supressão','Inflamado','Biotoxina','Ressonância','Marca de Foco']
 let filter='all'
 let term
 try{term=decodeURIComponent(location.hash.replace(/^#\/buscar\/?/,''))}catch{term=''}
 root.innerHTML='<div class="search-head"><p class="eyebrow">Consulta entre classes</p><h2>Busca por estado</h2><p class="lede">Encontre habilidades e nós de Mutação que aplicam, consomem ou reagem a um estado.</p><form id="global-search"><label for="state-query">Nome do estado</label><div class="search-fields"><input id="state-query" type="search" autocomplete="off" maxlength="85" placeholder="Ex.: Exposição" list="state-names" value="'+esc(term)+'"><button type="submit" class="btn">Buscar</button></div><datalist id="state-names">'+nameList.map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist></form><div class="pillset state-examples" aria-label="Exemplos de estados">'+examples.map(x=>'<button type="button" data-example="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div></div><div id="state-results" class="state-results"></div>'
 const input=root.querySelector('#state-query'),res=root.querySelector('#state-results')
 function mark(line,s){
  const start=norm(line).indexOf(norm(s))
  if(start<0)return esc(line)
  return esc(line.slice(0,start))+'<mark>'+esc(line.slice(start,start+s.length))+'</mark>'+esc(line.slice(start+s.length))
 }
 function update(){
  const q=input.value.trim()
  const all=searchState(index,q)
  const apply=all.filter(x=>x.kind==='apply').length
  if(q.length<2){res.innerHTML='<p class="soft state-empty" role="status">Escolha um estado acima ou comece a digitar.</p>';return}
  const shown=filter==='all'?all:all.filter(x=>x.kind===filter)
  const filters=[['all','Todos',all.length],['apply','Aplica / concede',apply],['mentions','Interage',all.length-apply]]
  res.innerHTML='<div class="results-top"><p class="soft" role="status">'+all.length+' '+(all.length===1?'resultado':'resultados')+' em '+new Set(all.map(x=>x.cid)).size+' '+(new Set(all.map(x=>x.cid)).size===1?'classe':'classes')+'</p><div class="pillset" aria-label="Tipo de interação">'+filters.map(([k,label,n])=>'<button type="button" data-result-type="'+k+'" aria-pressed="'+(filter===k)+'">'+label+' · '+n+'</button>').join('')+'</div></div>'+
    (shown.length?'<div class="result-list">'+shown.map(z=>'<a class="search-result" href="'+route(z.cid,z.area,z.id)+'">'+(z.icon?'<img src="'+esc(z.icon)+'" width="48" height="48" alt="">':'<span class="search-icon" aria-hidden="true">'+esc(z.klass[0])+'</span>')+'<div><small>'+esc(z.klass)+' · '+esc(z.group==='Ativas'?'Habilidade':z.group)+'</small><strong>'+esc(z.name)+'</strong><p>'+mark(z.snippet,q)+'</p></div><span class="result-kind '+z.kind+'">'+(z.kind==='apply'?'Aplica / concede':'Interage')+'</span></a>').join('')+'</div>':'<p class="state-empty soft">Nenhum resultado nesse filtro. Tente o nome completo ou procure outro estado.</p>')
 }
 function sync(){
  const q=input.value.trim()
  history.replaceState(null,'',q?'#/buscar/'+encodeURIComponent(q):'#/buscar')
  filter='all';update()
 }
 input.addEventListener('input',sync)
 root.querySelector('form').addEventListener('submit',e=>{e.preventDefault();sync()})
 root.addEventListener('click',e=>{
  const example=e.target.closest('[data-example]')
  if(example){input.value=example.dataset.example;sync()}
  const b=e.target.closest('[data-result-type]')
  if(b){filter=b.dataset.resultType;update();res.querySelector('[data-result-type="'+filter+'"]')?.focus()}
 })
 update();
}
