import {mutationListIcon} from './mutation-list-icons.js?v=1'
export const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s+/g,' ').trim()
import {attributes} from './glossary.js?v=2'
import {attributeIcons} from './attribute-icons.js?v=1'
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
  for(const n of klass.tree)index.push({klass:klass.name,cid:klass.id,id:n.id,name:n.name,area:'mutacao',group:'Mutação',icon:mutationListIcon(klass.id,n),effectLines:lines(n.effect),conditionLines:[]})
 }
 return {index,nameList}
}

// Match titles by exact phrase first, then prefix, unaccented token coverage,
// and finally conservative typo tolerance. Short acronyms are never fuzzy.
const stopWords=new Set(['a','o','as','os','de','da','do','das','dos','e','em','ao','aos','no','na','nos','nas','para','por','com','um','uma'])
const important=s=>{const all=words(s),use=all.filter(x=>!stopWords.has(x));return use.length?use:all}
function editDistance(a,b,limit=2){
 if(Math.abs(a.length-b.length)>limit)return limit+1;
 let last=Array.from({length:b.length+1},(_,i)=>i),before;
 for(let i=1;i<=a.length;i++){
  const row=[i];for(let j=1;j<=b.length;j++){
   row[j]=Math.min(row[j-1]+1,last[j]+1,last[j-1]+Number(a[i-1]!==b[j-1]));
   // Adjacent transpositions count as a single typo.
   if(before&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],before[j-2]+1);
  }
  before=last;last=row;
 }
 return last[b.length]
}
function tokenMatch(t,w,fuzzy,allowShort=false){
 if(t===w)return 5;
 if(t.length>=2&&w.startsWith(t))return 4;
 if(!fuzzy||t.length<(allowShort?3:4)||w.length<4)return 0;
 const limit=t.length>=8?2:1;
 const d=editDistance(t,w,limit);
 return d<=limit?2:0
}
function coverage(qtokens,nameTokens,fuzzy=false){
 if(!qtokens.length||!nameTokens.length)return 0;
 // A word in a result can satisfy only one distinct query token.
 const tokens=unique(qtokens),used=new Set();let score=0;
 for(const t of tokens){
  const candidates=nameTokens.map((w,i)=>({i,rank:used.has(i)?0:tokenMatch(t,w,fuzzy,tokens.length>1)})).sort((a,b)=>b.rank-a.rank);
  const best=candidates[0];if(!best?.rank)return 0;used.add(best.i);score+=best.rank
 }
 return score/tokens.length
}
export function titleRank(name,query){
 const n=norm(name),q=norm(query);
 if(q.length<2||!n)return 0;
 if(n===q)return 100;
 const qt=important(q),nt=important(n)
 if(qt.join(' ')===nt.join(' '))return 97;
 if(n.startsWith(q))return 94;
 if(n.includes(q))return 90;
 const literal=coverage(qt,nt);
 if(literal)return 80+literal+(qt.length===nt.length?2:0);
 const fuzzy=coverage(qt,nt,true);
 return fuzzy?55+fuzzy+(qt.length===nt.length?2:0):0
}
function relatedRank(line,q,qt){
 const at=findTerm(line,q);
 if(at>=0)return [kind(line,q)==='apply'?55:38,kind(line,q)];
 if(qt.length===1&&norm(line).includes(q))return [20,'mentions'];
 const matched=coverage(qt,words(line));
 return matched?[15+matched,'mentions']:[0,'mentions'];
}
export function searchState(index,term){
 const q=norm(term)
 if(q.length<2)return []
 const tokens=important(q),out=[];
 for(const rec of index){
  let score=0,best='',typ='mentions'
  for(const line of rec.effectLines){
   const [rank,t]=relatedRank(line,q,tokens);
   if(rank>score){score=rank;best=line;typ=t}
  }
  for(const line of rec.conditionLines){
   const hit=findTerm(line,q)>=0?29:coverage(tokens,words(line))?16:0;
   if(hit>score){score=hit;best=line;typ='mentions'}
  }
  if(score)out.push({...rec,snippet:best,score,kind:typ})
 }
 return out.sort((a,b)=>b.score-a.score||a.klass.localeCompare(b.klass,'pt-BR')||a.name.localeCompare(b.name,'pt-BR'))
}
const recentKey='brt-wiki-recent-searches-v1';
function recentQueries(){
 try{const a=JSON.parse(localStorage.getItem(recentKey)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'&&norm(x).length>=2&&x.length<=85).slice(0,8):[]}catch{return []}
}
function rememberQuery(q){
 q=q.trim().slice(0,85);if(norm(q).length<2)return;
 try{localStorage.setItem(recentKey,JSON.stringify([q,...recentQueries().filter(x=>norm(x)!==norm(q))].slice(0,8)))}catch{}
}
function clearRecent(){try{localStorage.removeItem(recentKey)}catch{}}
export function mountStateSearch(root,list,deps){
 const {esc,route,classes=[],catalog={},onQuery,inlineInput,onState,worldEntries=[]}=deps
 const {index,nameList}=list
 // A world entry is a direct link; it never becomes a spell or a state.
 // Allow a live array (or callback) so the encyclopedia may lazy-load.
 const getWorld=()=>{const raw=typeof worldEntries==='function'?worldEntries():worldEntries;return (Array.isArray(raw)?raw:[]).filter(z=>z&&typeof z.name==='string'&&z.name.trim()&&typeof z.href==='string'&&(z.href==='#/jogo'||z.href.startsWith('#/jogo/'))).map(z=>({...z,aliases:Array.isArray(z.aliases)?z.aliases.filter(a=>typeof a==='string'):[]}))};
 const worldHint=()=>getWorld().length?' e conteúdo do jogo':'';
 function exampleNames(){const base=['Exposição','Supressão','Inflamado','Biotoxina','Ressonância','Marca de Foco'];const added=[],groups=new Set();for(const z of getWorld()){const g=z.group||'Jogo';if(groups.has(g))continue;groups.add(g);added.push(z.name);if(added.length===2)break}return [...base,...added]}
 function worldRank(z,q){const title=Math.max(titleRank(z.name,q),...z.aliases.map(x=>titleRank(x,q)));if(title)return title;const n=norm(q);if(n.length<3)return 0;const desc=plain(String(z.description??''));if(findTerm(desc,n)>=0)return 42;const matched=coverage(important(n),words(desc));return matched?30+matched:0}
 const examples=exampleNames();let filter=inlineInput?'all':history.state?.brtSearch?.filter||'all',relation=inlineInput?'all':history.state?.brtSearch?.relation||'all';let term;
 try{term=decodeURIComponent(location.hash.startsWith('#/buscar/')?location.hash.slice(9):'')}catch{term=''}
 const examplesMarkup='<div class="state-examples search-start" aria-label="Sugestões de busca"><div class="recent-queries"></div><h3>Experimente buscar</h3><div class="pillset search-suggestions">'+examples.map(x=>'<button type="button" data-example="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div></div>'
 const resultsMarkup='<p class="sr-only search-live" role="status" aria-live="polite"></p><div id="state-results" class="state-results"></div>'
 root.innerHTML=inlineInput?'<p class="eyebrow header-search-caption">Buscar em toda a wiki</p>'+examplesMarkup+resultsMarkup:'<div class="search-head"><p class="eyebrow">Consulta rápida</p><h2>Buscar na wiki</h2><p class="lede compact">Classes, habilidades, mutações e estados'+worldHint()+'.</p><form id="global-search"><label for="state-query" class="sr-only">O que você procura?</label><div class="search-fields"><input id="state-query" type="search" autocomplete="off" maxlength="85" placeholder="Ex.: Especialista, Toque, Exposição" value="'+esc(term)+'"><button type="submit" class="btn">Buscar</button></div></form>'+examplesMarkup+'</div>'+resultsMarkup
 const input=inlineInput||root.querySelector('#state-query'),res=root.querySelector('#state-results'),live=root.querySelector('.search-live'),examplesEl=root.querySelector('.state-examples');
 const order=(a,b)=>b.rank-a.rank||a.name.localeCompare(b.name,'pt-BR')
 const candidateNames=()=>unique([...classes.map(c=>c.name),...index.map(z=>z.name),...Object.values(catalog).flatMap(d=>[d.name,...(d.aliases??[])]),...nameList,...getWorld().flatMap(z=>[z.name,...z.aliases])]).filter(Boolean)
 function markupResult(z){const href=route(z.cid,z.area,z.id);return '<a class="search-result" href="'+href+'">'+(z.icon?'<img src="'+esc(z.icon)+'" width="48" height="48" alt="">':'<span class="search-icon" aria-hidden="true">'+esc(z.klass[0])+'</span>')+'<div><small>'+esc(z.klass)+' · '+esc(z.group==='Ativas'?'Habilidade':z.group)+'</small><strong>'+esc(z.name)+'</strong>'+(z.snippet?'<p>'+esc(z.snippet)+'</p>':'')+'</div>'+(z.kind?'<span class="result-kind '+z.kind+'">'+(z.kind==='apply'?'Aplica / concede':'Interage')+'</span>':'<span class="result-arrow" aria-hidden="true">›</span>')+'</a>'}
 function classResult(c){return '<a class="search-result" href="'+route(c.id,'kit')+'"><img src="'+esc(c.art)+'" alt="" width="48" height="48"><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.role)+'</small></div><span class="result-arrow" aria-hidden="true">›</span></a>'}
 function stateResult(d){return '<button class="search-result state-ref state-definition" type="button" data-state="'+esc(d.id)+'" aria-haspopup="dialog" aria-controls="state-dialog" aria-expanded="false">'+(d.icon?'<img src="'+esc(d.icon)+'" width="48" height="48" alt="">':'<span class="search-icon" aria-hidden="true">◇</span>')+'<div><strong>'+esc(d.name)+'</strong><small>'+esc(d.stateType||'Estado')+'</small></div><span class="result-arrow" aria-hidden="true">›</span></button>'}
 function worldResult(z){const desc=plain(String(z.description??'')),short=desc.length>190?desc.slice(0,185).replace(/ +[^ ]*$/,'')+'…':desc;return '<a class="search-result world-result" href="'+esc(z.href)+'">'+(z.icon?'<img src="'+esc(z.icon)+'" width="48" height="48" alt="">':'<span class="search-icon" aria-hidden="true">◇</span>')+'<div><small>'+esc(z.group||'Jogo')+'</small><strong>'+esc(z.name)+'</strong>'+(short?'<p>'+esc(short)+'</p>':'')+'</div><span class="result-arrow" aria-hidden="true">›</span></a>'}
 function group(title,rows,cls=''){return rows.length?'<section class="search-group '+cls+'"><h3>'+title+' <small>'+rows.length+'</small></h3><div class="result-list">'+rows.join('')+'</div></section>':''}
 function paintRecent(){
  const host=root.querySelector('.recent-queries'),recent=recentQueries();
  host.innerHTML=recent.length?'<div class="search-recent-head"><h3>Buscas recentes</h3><button type="button" data-clear-recent aria-label="Limpar buscas recentes">Limpar</button></div><div class="search-recent-list">'+recent.map(x=>'<button type="button" data-example="'+esc(x)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg><span>'+esc(x)+'</span><span aria-hidden="true">›</span></button>').join('')+'</div>':'';
 }
 // Sigla digitada (PA, PM, PE, HP) responde com o próprio atributo, antes de nomes que só a contêm.
 const attributeHits=q=>attributes.filter(([id,name,label])=>{const n=norm(q);return norm(name).split(/[^a-z0-9]+/).includes(n)||norm(name)===n||norm(label)===n}).map(([id,name,label,description])=>({id,name,label,description,icon:attributeIcons[id],type:'attributes',rank:101}))
 function attributeResult(d){return '<div class="search-result attribute-result">'+(d.icon?'<img src="'+esc(d.icon)+'" width="48" height="48" alt="" style="object-fit:scale-down">':'<span class="search-icon" aria-hidden="true">◇</span>')+'<div><small>Atributo · '+esc(d.label)+'</small><strong>'+esc(d.name)+'</strong><p>'+esc(d.description)+'</p></div></div>'}
 const filterKeys=['all','classes','skills','mutations','states','world'],relations=['all','apply','mentions'];
 function update(){
  const q=input.value.trim(),valid=norm(q).length>=2;examplesEl.hidden=valid;
  if(!valid){root.querySelector('.search-start .search-suggestions').innerHTML=exampleNames().map(x=>'<button type="button" data-example="'+esc(x)+'">'+esc(x)+'</button>').join('');paintRecent();res.innerHTML='<p class="soft state-empty">'+(worldHint()?'Digite o nome de uma classe, habilidade, mutação, estado ou conteúdo do jogo.':'Digite o nome de uma classe, habilidade, mutação ou estado.')+'</p>';live.textContent='';return}
  const worldHits=getWorld().map(z=>({...z,type:'world',rank:worldRank(z,q)})).filter(z=>z.rank).sort(order);
  const classHits=classes.map(c=>({...c,rank:titleRank(c.name,q),type:'classes'})).filter(c=>c.rank).sort(order);
  const named=index.map(z=>({...z,rank:titleRank(z.name,q),type:z.area==='mutacao'?'mutations':'skills'})).filter(z=>z.rank).sort(order);
  const skillHits=named.filter(z=>z.type==='skills'),mutHits=named.filter(z=>z.type==='mutations');
  const defs=Object.entries(catalog).map(([id,d])=>({...d,id,stateType:d.type,type:'states',rank:Math.max(...[d.name,...(d.aliases??[])].map(n=>titleRank(n,q)))})).filter(d=>d.rank).sort(order);
  // Only resolve a partial/misspelled query to a canonical state when a unique
  // best definition exists. Relationship labels still use exact state wording.
  const bestDef=defs[0],resolved=bestDef&&(!defs[1]||bestDef.rank>defs[1].rank)&&bestDef.rank>=55?bestDef:null;
  const relatedTerms=resolved?[resolved.name,...(resolved.aliases??[])]:[q];
  const seenRelated=new Map();
  for(const t of relatedTerms)for(const z of searchState(index,t)){
   const key=z.cid+'/'+z.id,old=seenRelated.get(key);
   if(!old||z.score>old.score)seenRelated.set(key,z)
  }
  const related=[...seenRelated.values()].sort((a,b)=>b.score-a.score||a.klass.localeCompare(b.klass,'pt-BR')||a.name.localeCompare(b.name,'pt-BR'));
  const namedKeys=new Set(named.map(z=>z.cid+'/'+z.id)),dedupRelated=related.filter(z=>!namedKeys.has(z.cid+'/'+z.id));
  const visibleRelated=filter==='states'?related:dedupRelated;
  const options=[['all','Tudo',classHits.length+skillHits.length+mutHits.length+defs.length+dedupRelated.length+worldHits.length+attributeHits(q).length],['classes','Classes',classHits.length],['skills','Habilidades',skillHits.length],['mutations','Mutações',mutHits.length],['states','Estados',defs.length+related.length],['world','Conteúdo do jogo',worldHits.length]];
  const count=options.find(x=>x[0]===filter)?.[2]||0;
  live.textContent=count+' '+(count===1?'resultado':'resultados');
  let html='<div class="results-top"><div class="pillset search-type-filters" aria-label="Tipo de consulta">'+options.filter(([k,_,n])=>k==='all'||k===filter||n>0).map(([k,label,n])=>'<button type="button" data-result-type="'+k+'" aria-pressed="'+(filter===k)+'">'+label+' · '+n+'</button>').join('')+'</div></div>';
  const yes=k=>filter==='all'||filter===k;
  const typePriority={attributes:0,states:0,classes:1,skills:2,mutations:3,world:4};
  const attrs=attributeHits(q);
  const ranked=[...attrs,...classHits,...named,...defs,...worldHits].sort((a,b)=>b.rank-a.rank||typePriority[a.type]-typePriority[b.type]||a.name.localeCompare(b.name,'pt-BR'));
  // Promote the strongest title hit across entity types, rather than letting an
  // exact definition be buried below categories and relation results.
  const best=filter==='all'?ranked[0]:null;
  const render=z=>z.type==='attributes'?attributeResult(z):z.type==='classes'?classResult(z):z.type==='states'?stateResult(z):z.type==='world'?worldResult(z):markupResult(z);
  if(best)html+=group('Melhor resultado',[render(best)],'best-search-group');
  const withoutBest=arr=>arr.filter(z=>z!==best);
  if(yes('classes'))html+=group('Classes',withoutBest(classHits).map(classResult));
  if(yes('skills'))html+=group('Habilidades e reações',withoutBest(skillHits).map(markupResult));
  if(yes('mutations'))html+=group('Mutações',withoutBest(mutHits).map(markupResult));
  if(yes('world'))html+=group('Conteúdo do jogo',withoutBest(worldHits).map(worldResult));
  if(yes('states')){
   html+=group('Definições de estados',withoutBest(defs).map(stateResult));
   if(visibleRelated.length){const applied=visibleRelated.filter(z=>z.kind==='apply').length;html+='<section class="search-group"><h3>Onde aparece <small>'+visibleRelated.length+'</small></h3><div class="pillset search-relation-filters" aria-label="Interações do estado">'+[['all','Todas',visibleRelated.length],['apply','Aplica / concede',applied],['mentions','Interage',visibleRelated.length-applied]].map(([k,label,n])=>'<button type="button" data-relation="'+k+'" aria-pressed="'+(relation===k)+'">'+label+' · '+n+'</button>').join('')+'</div><div class="result-list">'+visibleRelated.filter(z=>relation==='all'||z.kind===relation).map(markupResult).join('')+'</div>'+(!visibleRelated.some(z=>relation==='all'||z.kind===relation)?'<p class="state-empty soft">Nenhuma relação deste tipo.</p>':'')+'</section>'}
  }
  if(!count){
   const qt=important(q),suggestions=candidateNames().map(name=>({name,rank:Math.max(titleRank(name,q),...qt.map(t=>titleRank(name,t)))})).filter(x=>x.rank&&norm(x.name)!==norm(q)).sort(order).slice(0,4);
   html+='<div class="search-no-results"><p class="state-empty">Nenhum resultado '+(filter==='all'?'para “'+esc(q)+'”':'neste filtro')+'.</p><p class="soft">Tente outra palavra, um nome conhecido ou volte para Tudo.</p>'+(suggestions.length?'<h3>Talvez você procure</h3><div class="pillset search-suggestions">'+suggestions.map(x=>'<button type="button" data-example="'+esc(x.name)+'">'+esc(x.name)+'</button>').join('')+'</div>':'')+'</div>';
  }
  res.innerHTML=html;
 }
 function snapshot(){return {term:input.value,filter,relation,scroll:root.scrollTop}}
 function saveFilters(){if(inlineInput)onState?.(snapshot());else history.replaceState({brtSearch:{filter,relation}},'',location.hash)}
 function remember(){rememberQuery(input.value)}
 function sync(){const q=input.value.trim();filter='all';relation='all';if(inlineInput){root.scrollTop=0;update();onState?.(snapshot());return}const hash=q?'#/buscar/'+encodeURIComponent(q):'#/buscar';history.replaceState({brtSearch:{filter,relation}},'',hash);onQuery?.(hash);update()}
 input.addEventListener('input',sync);
 input.form?.addEventListener('submit',e=>{e.preventDefault();sync();remember();input.blur()});
 input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const hit=res.querySelector('.search-result');if(hit){e.preventDefault();hit.focus()}}});
 root.addEventListener('click',e=>{
  const clear=e.target.closest('[data-clear-recent]');if(clear){clearRecent();paintRecent();input.focus({preventScroll:true});return}
  const ex=e.target.closest('[data-example]');if(ex){input.value=ex.dataset.example;sync();remember();return}
  const b=e.target.closest('[data-result-type]');if(b){filter=b.dataset.resultType;relation='all';update();res.querySelector('[data-result-type="'+filter+'"]')?.focus({preventScroll:true});saveFilters();return}
  const r=e.target.closest('[data-relation]');if(r){relation=r.dataset.relation;update();res.querySelector('[data-relation="'+relation+'"]')?.focus({preventScroll:true});saveFilters();return}
  if(e.target.closest('.search-result'))remember();
 });
 update();
 return {snapshot,remember,restore(saved={}){input.value=saved.term||'';filter=filterKeys.includes(saved.filter)?saved.filter:'all';relation=relations.includes(saved.relation)?saved.relation:'all';update();root.scrollTop=saved.scroll||0;}}
}
