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
 const {esc,route,classes=[],catalog={},onQuery,inlineInput,onState}=deps
 const {index,nameList}=list
 const examples=['Exposição','Supressão','Inflamado','Biotoxina','Ressonância','Marca de Foco'];let filter=inlineInput?'all':history.state?.brtSearch?.filter||'all',relation=inlineInput?'all':history.state?.brtSearch?.relation||'all';let term;
 try{term=decodeURIComponent(location.hash.replace(/^#\/buscar\/?,?/,''))}catch{term=''}
 const examplesMarkup='<div class="pillset state-examples" aria-label="Sugestões de busca">'+examples.map(x=>'<button type="button" data-example="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>'
 const resultsMarkup='<div id="state-results" class="state-results"></div>'
 root.innerHTML=inlineInput?'<p class="eyebrow header-search-caption">Buscar em toda a wiki</p>'+examplesMarkup+resultsMarkup:'<div class="search-head"><p class="eyebrow">Consulta rápida</p><h2>Buscar na wiki</h2><p class="lede compact">Classes, habilidades, mutações e estados.</p><form id="global-search"><label for="state-query" class="sr-only">O que você procura?</label><div class="search-fields"><input id="state-query" type="search" autocomplete="off" maxlength="85" placeholder="Ex.: Especialista, Toque, Exposição" value="'+esc(term)+'"><button type="submit" class="btn">Buscar</button></div></form>'+examplesMarkup+'</div>'+resultsMarkup
 const input=inlineInput||root.querySelector('#state-query'),res=root.querySelector('#state-results');
 const titleHit=(name,q)=>norm(name).includes(norm(q));
 function markupResult(z){const href=route(z.cid,z.area,z.id);return '<a class="search-result" href="'+href+'">'+(z.icon?'<img src="'+esc(z.icon)+'" width="48" height="48" alt="">':'<span class="search-icon" aria-hidden="true">'+esc(z.klass[0])+'</span>')+'<div><small>'+esc(z.klass)+' · '+esc(z.group==='Ativas'?'Habilidade':z.group)+'</small><strong>'+esc(z.name)+'</strong>'+(z.snippet?'<p>'+esc(z.snippet)+'</p>':'')+'</div>'+(z.kind?'<span class="result-kind '+z.kind+'">'+(z.kind==='apply'?'Aplica / concede':'Interage')+'</span>':'<span class="result-arrow" aria-hidden="true">›</span>')+'</a>'}
 function group(title,rows){return rows.length?'<section class="search-group"><h3>'+title+' <small>'+rows.length+'</small></h3><div class="result-list">'+rows.join('')+'</div></section>':''}
 function update(){
  const q=input.value.trim();root.querySelector('.state-examples').hidden=q.length>=2;
  if(q.length<2){res.innerHTML='<p class="soft state-empty" role="status">Digite o nome de uma classe, habilidade, mutação ou estado.</p>';return}
  const rank=(z)=>norm(z.name)===norm(q)?0:norm(z.name).startsWith(norm(q))?1:2;
  const classHits=classes.filter(c=>titleHit(c.name,q)).sort((a,b)=>rank(a)-rank(b));
  const named=index.filter(z=>titleHit(z.name,q)).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'pt-BR'));
  const skillHits=named.filter(z=>z.area==='kit'||z.area==='visao'),mutHits=named.filter(z=>z.area==='mutacao');
  const defs=Object.entries(catalog).filter(([id,d])=>[d.name,...(d.aliases??[])].some(n=>titleHit(n,q))).sort((a,b)=>rank(a[1])-rank(b[1]));
  const namedKeys=new Set(named.map(z=>z.cid+'/'+z.id));const related=searchState(index,q);const visibleRelated=filter==='states'?related:related.filter(z=>!namedKeys.has(z.cid+'/'+z.id));
  const options=[['all','Tudo',classHits.length+skillHits.length+mutHits.length+defs.length+visibleRelated.length],['classes','Classes',classHits.length],['skills','Habilidades',skillHits.length],['mutations','Mutações',mutHits.length],['states','Estados',defs.length+related.length]];
  let html='<div class="results-top"><div class="pillset" aria-label="Tipo de consulta">'+options.filter(([k,_,n])=>k==='all'||k===filter||n>0).map(([k,label,n])=>'<button type="button" data-result-type="'+k+'" aria-pressed="'+(filter===k)+'">'+label+' · '+n+'</button>').join('')+'</div></div>';
  const yes=k=>filter==='all'||filter===k;
  if(yes('classes'))html+=group('Classes',classHits.map(c=>'<a class="search-result" href="'+route(c.id,'kit')+'"><img src="'+esc(c.art)+'" alt="" width="48" height="48"><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.role)+'</small></div><span class="result-arrow" aria-hidden="true">›</span></a>'));
  if(yes('skills'))html+=group('Habilidades e reações',skillHits.map(markupResult));
  if(yes('mutations'))html+=group('Mutações',mutHits.map(markupResult));
  if(yes('states')){html+=group('Definições de estados',defs.map(([id,d])=>'<button class="search-result state-ref state-definition" type="button" data-state="'+esc(id)+'" aria-haspopup="dialog" aria-controls="state-dialog" aria-expanded="false">'+(d.icon?'<img src="'+esc(d.icon)+'" width="48" height="48" alt="">':'<span class="search-icon">◇</span>')+'<div><strong>'+esc(d.name)+'</strong><small>'+esc(d.type||'Estado')+'</small></div><span class="result-arrow" aria-hidden="true">›</span></button>'));
   if(visibleRelated.length){const applied=visibleRelated.filter(z=>z.kind==='apply').length;html+='<section class="search-group"><h3>Onde aparece <small>'+visibleRelated.length+'</small></h3><div class="pillset" aria-label="Interações do estado">'+[['all','Todas',visibleRelated.length],['apply','Aplica / concede',applied],['mentions','Interage',visibleRelated.length-applied]].map(([k,label,n])=>'<button type="button" data-relation="'+k+'" aria-pressed="'+(relation===k)+'">'+label+' · '+n+'</button>').join('')+'</div><div class="result-list">'+visibleRelated.filter(z=>relation==='all'||z.kind===relation).map(markupResult).join('')+'</div></section>'}
  }
  if(!options.find(x=>x[0]===filter)?.[2])html+='<p class="state-empty soft" role="status">Nenhum resultado nesse filtro. Experimente outra palavra ou volte para Tudo.</p>';
  res.innerHTML=html;
 }
 function snapshot(){return {term:input.value,filter,relation,scroll:root.scrollTop}}
 function saveFilters(){if(inlineInput)onState?.(snapshot());else history.replaceState({brtSearch:{filter,relation}},'',location.hash)}
 function sync(){const q=input.value.trim();filter='all';relation='all';if(inlineInput){root.scrollTop=0;update();onState?.(snapshot());return}const hash=q?'#/buscar/'+encodeURIComponent(q):'#/buscar';history.replaceState({brtSearch:{filter,relation}},'',hash);onQuery?.(hash);update()}
 input.addEventListener('input',sync);input.form?.addEventListener('submit',e=>{e.preventDefault();sync();input.blur()});
 root.addEventListener('click',e=>{const ex=e.target.closest('[data-example]');if(ex){input.value=ex.dataset.example;sync();return}const b=e.target.closest('[data-result-type]');if(b){filter=b.dataset.resultType;relation='all';update();res.querySelector('[data-result-type="'+filter+'"]')?.focus({preventScroll:true});saveFilters();return}const r=e.target.closest('[data-relation]');if(r){relation=r.dataset.relation;update();res.querySelector('[data-relation="'+relation+'"]')?.focus({preventScroll:true});saveFilters()}});
 update();
 return {snapshot,restore(saved={}){input.value=saved.term||'';filter=saved.filter||'all';relation=saved.relation||'all';update();root.scrollTop=saved.scroll||0;}}
}
