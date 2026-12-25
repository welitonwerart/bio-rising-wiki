import {mutationListIcon} from './mutation-list-icons.js?v=1'
import {bindSheetGesture,sheetHandle} from './sheet-gesture.js?v=1';

const PROFILE_KEY='brt-personal-tools-v1';
const HISTORY_KEY='brtPersonalSheet';
const sectionLabels={visao:'Visão geral',kit:'Habilidades',mutacao:'Mutação',combos:'Combos'};
const targets={inimigo:'Inimigo',aliado:'Aliado',lancador:'Lançador',si:'Lançador',proprio:'Lançador',caster:'Lançador',self:'Lançador',alvo:'Alvo',invocacao:'Invocação'};
const normalize=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const trimMarkup=s=>String(s??'').replace(/\[(?:\/?)[a-z_]+(?:=[^\]]*)?\]/gi,'');
const glyph={
 star:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.2.9-4.5 4.3 1.1 6.2-5.5-3-5.5 3 1.1-6.2L3.1 9.5l6.2-.9Z"/></svg>',
 compare:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/><path d="M6 9h1M6 12h1M17 9h1M17 12h1"/></svg>',
 compact:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>',
 recent:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>',
 resume:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14l13-7Z"/></svg>'
};
export function initPersonalTools(deps){
 const {classes,guides,route,esc,snapshot,getContext,decorateStates,renderArea}=deps;
 const markup=deps.textMarkup||((s)=>esc(trimMarkup(s)));
 const allSkills=classes.flatMap(c=>c.skills.map(h=>({kind:'skill',cid:c.id,id:h.id})));
 const classById=id=>classes.find(c=>c.id===id);
 const activeLevel=()=>Math.max(1,Math.min(100,Math.round(+getContext?.()?.level||100)));
 function ref(kind,cid,id=''){return {kind,cid,id}}
 function key(r){return [r.kind,r.cid,r.id||''].join('/')}
 function resolve(r){
  const c=classById(r?.cid);if(!c)return null;
  if(r.kind==='class')return {r,c,name:c.name,sub:c.role||'Classe',art:c.art,href:route(c.id,'kit')};
  if(r.kind==='skill'){const h=c.skills.find(x=>x.id===r.id);return h?{r,c,h,name:h.name,sub:c.name+' · Habilidade',art:h.icon,href:route(c.id,'kit',h.id)}:null;}
  if(r.kind==='mutation'){const n=c.tree.find(x=>x.id===r.id);return n?{r,c,n,name:n.name,sub:c.name+' · Mutação',art:mutationListIcon(c.id,n),href:route(c.id,'mutacao',n.id)}:null;}
  return null;
 }
 function deserialize(){
  let raw={};try{raw=JSON.parse(localStorage.getItem(PROFILE_KEY)||'{}')||{}}catch{}
  const refs=(a,max)=>Array.isArray(a)?a.filter(x=>resolve(x)).slice(0,max).map(x=>ref(x.kind,x.cid,x.id||'')):[];
  const favorites=refs(raw.favorites,200), compare=refs(raw.compare,2).filter(x=>x.kind==='skill');
  const recent=Array.isArray(raw.recent)?raw.recent.filter(h=>typeof h==='string'&&routeInfo(h)).slice(0,12):[];
  return {favorites,compare,recent,compact:raw.compact===true};
 }
 function routeInfo(hash){
  if(typeof hash!=='string')return null;
  if(hash.startsWith('#/jogo/')){const info=deps.worldEntries?.find(x=>x.href===hash);return info?{name:info.name,sub:info.group||'Conteúdo do jogo',art:info.icon,href:info.href}:null;}
  const p=hash.replace(/^#\/?/,'').split('/');const c=classById(p[0]);const section=p[1];
  if(!c||!Object.hasOwn(sectionLabels,section))return null;
  if(section==='mutacao'&&!c.tree.length)return null;
  if(p[2]){
   const h=c.skills.find(x=>x.id===p[2]);
   if(h&&(section==='kit'||section==='combos'))return {name:h.name,sub:c.name+' · '+sectionLabels[section],art:h.icon,href:route(c.id,section,h.id),r:ref('skill',c.id,h.id)};
   const n=c.tree.find(x=>x.id===p[2]);if(n&&section==='mutacao')return resolve(ref('mutation',c.id,n.id));
   if(section!=='visao')return null;
  }
  return {name:c.name,sub:sectionLabels[section],art:c.art,href:route(c.id,section),r:ref('class',c.id)};
 }
 let profile=deserialize(),home=null,savedRoot=null,mode='personal',pickerSlot=-1,choiceQuery='',chosenClass='',comparePane='effects',closing=false,priorFocus=null,noticeTimer=0;
 const dialog=document.createElement('dialog');dialog.id='personal-dialog';dialog.className='personal-sheet';dialog.setAttribute('aria-labelledby','personal-sheet-title');
 dialog.innerHTML='<header class="personal-sheet-head">'+sheetHandle('Fechar painel pessoal')+'<div><p class="eyebrow">Minha wiki</p><h2 id="personal-sheet-title"></h2></div><button class="personal-icon personal-close" type="button" data-personal-action="close" aria-label="Fechar painel">×</button></header><div class="personal-sheet-body"></div><div class="personal-sheet-status" role="status" aria-live="polite"></div>';
 document.body.append(dialog);
 const body=dialog.querySelector('.personal-sheet-body'),title=dialog.querySelector('h2');
 const live=document.createElement('div');live.id='personal-announcement';live.className='sr-only';live.setAttribute('role','status');live.setAttribute('aria-live','polite');document.body.append(live);
 const gesture=bindSheetGesture(dialog,{dragSelector:'.personal-sheet-head',close:()=>dismiss()});
 function persist(){try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile))}catch{}}
 function announce(s){live.textContent='';const local=dialog.querySelector('.personal-sheet-status');if(dialog.open){local.textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>local.textContent='',3000)}requestAnimationFrame(()=>live.textContent=s)}
 function same(a,b){return key(a)===key(b)}
 function has(list,r){return list.some(x=>same(x,r))}
 function buttonData(action,r){return 'data-personal-action="'+action+'" data-personal-kind="'+esc(r.kind)+'" data-personal-cid="'+esc(r.cid)+'" data-personal-id="'+esc(r.id||'')+'"'}
 function favoriteMarkup(kind,cid,id=''){
  const r=ref(kind,cid,id),item=resolve(r);if(!item)return '';
  const on=has(profile.favorites,r);
  return '<button type="button" class="personal-icon personal-favorite" '+buttonData('favorite',r)+' aria-label="'+esc((on?'Remover favorito: ':'Favoritar: ')+item.name)+'" title="'+(on?'Remover favorito':'Favoritar')+'" aria-pressed="'+on+'">'+glyph.star+'</button>';
 }
 function compareMarkup(cid,id){
  const r=ref('skill',cid,id);const item=resolve(r);if(!item)return '';
  const on=has(profile.compare,r);
  return '<button type="button" class="personal-action personal-compare-toggle" '+buttonData('compare-toggle',r)+' aria-pressed="'+on+'" aria-label="'+esc((on?'Remover da comparação: ':'Adicionar à comparação: ')+item.name)+'">'+glyph.compare+'<span>'+(on?'Na comparação':'Comparar')+'</span></button>';
 }
 function compactMarkup(){
  return '<button type="button" class="personal-action personal-compact-toggle" data-personal-action="compact" aria-label="Modo de leitura compacta" aria-pressed="'+profile.compact+'">'+glyph.compact+'<span>Compacta</span></button>';
 }
 function controlsMarkup(){
  return '<nav class="personal-controls" aria-label="Ferramentas pessoais"><button type="button" class="personal-action" data-personal-action="personal">'+glyph.star+'<span>Salvos</span></button><button type="button" class="personal-action personal-compare-open" data-personal-action="compare">'+glyph.compare+'<span>Comparar</span><small data-personal-count aria-label="'+profile.compare.length+' habilidades selecionadas">'+profile.compare.length+'/2</small></button>'+compactMarkup()+'<button type="button" class="personal-action ux-glossary-btn" data-open-glossary aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6c2 0 2 2 2 2s0-2 2-2h6v14h-6c-2 0-2 2-2 2s0-2-2-2H4zM12 7v13"/></svg><span>Glossário</span></button></nav>';
 }
 function image(item){return item.art?'<img src="'+esc(item.art)+'" alt="" width="40" height="40" loading="lazy" decoding="async">':'<span class="personal-placeholder" aria-hidden="true">'+item.name[0]+'</span>'}
 function entry(item,{favorite=false,kind=''}={}){
  return '<li class="personal-entry"><a class="personal-entry-link" href="'+esc(item.href)+'">'+image(item)+'<span><b>'+esc(item.name)+'</b><small>'+esc(item.sub)+'</small></span><span class="personal-arrow" aria-hidden="true">›</span></a>'+(favorite&&item.r?favoriteMarkup(item.r.kind,item.r.cid,item.r.id):'')+'</li>';
 }
 function section(name,items,opts){return '<section class="personal-group"><h3>'+esc(name)+'</h3><ul class="personal-items">'+items.map(x=>entry(x,opts)).join('')+'</ul></section>'}
 function homeMarkup(){
  const recent=profile.recent.map(routeInfo).filter(Boolean),favorites=profile.favorites.map(resolve).filter(Boolean);
  return '<div class="personal-home">'+(recent.length?'<a class="personal-resume" href="'+esc(recent[0].href)+'">'+image(recent[0])+'<span><small>Continuar de onde parou</small><b>'+esc(recent[0].name)+'</b><small>'+esc(recent[0].sub)+'</small></span>'+glyph.resume+'</a>':'')+'</div>';
 }
 function mountHome(container){if(!container)return;home=container;container.innerHTML=homeMarkup();refresh()}
 function refreshHome(){if(home?.isConnected&&home.querySelector('.personal-home')){const action=document.activeElement?.dataset?.personalAction;home.innerHTML=homeMarkup();if(action)home.querySelector('[data-personal-action="'+CSS.escape(action)+'"]')?.focus({preventScroll:true})}}
 function refresh(){
  document.documentElement.classList.toggle('wiki-compact',profile.compact);
  document.querySelectorAll('[data-personal-action="favorite"],[data-personal-action="compare-toggle"]').forEach(b=>{
   const r=ref(b.dataset.personalKind,b.dataset.personalCid,b.dataset.personalId);const item=resolve(r);if(!item)return;
   const favorite=b.dataset.personalAction==='favorite',on=has(favorite?profile.favorites:profile.compare,r);
   b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(favorite?(on?'Remover favorito: ':'Favoritar: '):(on?'Remover da comparação: ':'Adicionar à comparação: '))+item.name);
   if(favorite){b.title=on?'Remover favorito':'Favoritar';const label=b.querySelector('.org-save-label');if(label)label.textContent=on?'Remover dos salvos':'Salvar habilidade'}else b.querySelector('span').textContent=on?'Na comparação':'Comparar';
  });
  document.querySelectorAll('.personal-compact-toggle').forEach(b=>b.setAttribute('aria-pressed',String(profile.compact)));document.querySelectorAll('[data-compact-state]').forEach(b=>b.textContent=profile.compact?'Ativa':'Inativa');
  document.querySelectorAll('[data-personal-count]').forEach(b=>{b.textContent=profile.compare.length+'/2';b.setAttribute('aria-label',profile.compare.length+' habilidades selecionadas')});
 }
 function recordRoute(hash=location.hash){const info=routeInfo(hash);if(!info)return;profile.recent=[info.href,...profile.recent.filter(x=>x!==info.href)].slice(0,12);persist()}
 function savedMarkup(){
  const favorites=profile.favorites.map(resolve).filter(Boolean),recent=profile.recent.map(routeInfo).filter(Boolean);
  const categories=[['class','Classes'],['skill','Habilidades'],['mutation','Mutações']];
  return '<p class="personal-muted">Seus favoritos e preferências ficam neste dispositivo.</p>'+(recent.length?'<a class="personal-resume" href="'+esc(recent[0].href)+'">'+image(recent[0])+'<span><small>Continuar de onde parou</small><b>'+esc(recent[0].name)+'</b><small>'+esc(recent[0].sub)+'</small></span>'+glyph.resume+'</a>':'')+'<section class="personal-group saved-section"><h3>Favoritos</h3>'+(favorites.length?categories.map(([kind,label])=>{const set=favorites.filter(x=>x.r?.kind===kind);return set.length?'<h4 class="saved-category">'+label+'</h4><ul class="personal-items">'+set.map(item=>entry(item,{favorite:true})).join('')+'</ul>':''}).join(''):'<p class="personal-muted">Toque na estrela de uma classe, habilidade ou mutação para guardar sua consulta.</p>')+'</section>'
  +'<section class="personal-group saved-section"><h3>Ferramentas</h3><div class="saved-tools"><button type="button" class="personal-action saved-tool" data-personal-action="compare">'+glyph.compare+'<span>Comparar habilidades</span><small data-personal-count>'+profile.compare.length+'/2</small></button><button type="button" class="personal-action saved-tool personal-compact-toggle" data-personal-action="compact" aria-pressed="'+profile.compact+'">'+glyph.compact+'<span>Leitura compacta</span><small data-compact-state>'+(profile.compact?'Ativa':'Inativa')+'</small></button></div></section>'
  +'<section class="personal-group saved-section"><div class="saved-section-head"><h3>Consultas recentes</h3>'+(recent.length?'<button class="personal-link-button" type="button" data-personal-action="clear-recent">Limpar</button>':'')+'</div>'+(recent.length?'<ul class="personal-items">'+recent.map(item=>entry(item)).join('')+'</ul>':'<p class="personal-muted">Suas últimas páginas aparecerão aqui.</p>')+'</section>';
 }
 function renderPersonal(){ title.textContent='Salvos';body.innerHTML=savedMarkup(); }
 function mountSaved(container){savedRoot=container;container.innerHTML='<div class="saved-page"><header class="saved-header"><h1>Salvos</h1></header>'+savedMarkup()+'</div>';refresh();}
 function refreshSaved(){if(savedRoot?.isConnected&&savedRoot.querySelector('.saved-page')){const active=document.activeElement,kind=active?.dataset?.personalAction,refid=active?.dataset?.personalId||'';savedRoot.innerHTML='<div class="saved-page"><header class="saved-header"><h1>Salvos</h1></header>'+savedMarkup()+'</div>';if(kind){[...savedRoot.querySelectorAll('[data-personal-action]')].find(x=>x.dataset.personalAction===kind&&(x.dataset.personalId||'')===refid)?.focus({preventScroll:true})}}}
 function compareOpenMarkup(){return '<button type="button" class="personal-action personal-compare-open" data-personal-action="compare" aria-label="Comparar habilidades">'+glyph.compare+'<span>Comparar</span><small data-personal-count>'+profile.compare.length+'/2</small></button>';}
 function skillVariant(item){
  const lv=activeLevel(),h=item.h;
  return h.variants?.[h.levels?.[lv-1]]||snapshot?.(h,lv)||[];
 }
 function launchFacts(v){
  const f=v[8];
  if(!f)return '';
  const r=f.alcance, tags=[];
  if(r){tags.push(r.modificavel?'Alcance modificável':'Alcance fixo',r.linha_de_visao?'Linha de visão':'Sem linha de visão');if(r.em_linha)tags.push('Em linha');}
  if(f.recarga)tags.push('Recarga: '+f.recarga+' turno(s)');
  if(f.usos_por_turno)tags.push(f.usos_por_turno+' uso(s) por turno');
  if(f.usos_por_alvo)tags.push(f.usos_por_alvo+' uso(s) por alvo');
  return tags.length?'<ul class="personal-compare-facts">'+tags.map(tag=>'<li>'+esc(tag)+'</li>').join('')+'</ul>':'<span class="personal-muted">—</span>';
 }
 function rows(arr){
  if(!arr?.length)return '<span class="personal-muted">Sem registro adicional.</span>';
  return '<ul class="personal-compare-effects">'+arr.map(r=>'<li'+((r.indent||r.recuo)?' class="personal-effect-indent"':'')+'>'+(targets[r.alvo]?'<small class="personal-target" data-target="'+esc(r.alvo)+'">'+esc(targets[r.alvo])+'</small>':'')+'<span class="personal-effect-text">'+markup(r.texto)+'</span>'+(r.area?'<small class="personal-muted">Área: '+esc(r.area)+'</small>':'')+'</li>').join('')+'</ul>';
 }
 function skillTitle(item,i){
  return item?'<article class="personal-compare-title">'+image(item)+'<div><b>'+esc(item.name)+'</b><small>'+esc(item.c.name)+'</small></div><button type="button" class="personal-action personal-compare-pick" data-personal-action="pick" data-personal-slot="'+i+'">Trocar</button></article>':'<button type="button" class="personal-empty-slot" data-personal-action="pick" data-personal-slot="'+i+'"'+(!profile.compare[0]&&i===1?' disabled':'')+'>'+(!profile.compare[0]&&i===1?'Selecione a primeira habilidade':'+ Selecionar habilidade '+(i+1))+'</button>';
 }
 function colRow(label,values){return '<section class="personal-compare-row"><h3>'+esc(label)+'</h3><div class="personal-compare-grid">'+values.map(s=>'<div>'+s+'</div>').join('')+'</div></section>'}
 function renderCompare(){
  title.textContent='Comparar habilidades';
  const picks=[resolve(profile.compare[0]),resolve(profile.compare[1])],vals=picks.map(i=>i?skillVariant(i):null);const both=picks.every(Boolean);
  const paneButtons=[['effects','Efeitos'],['critical','Crítico'],['conditions','Condições']].map(([id,label])=>'<button type="button" data-personal-action="compare-pane" data-personal-pane="'+id+'" aria-pressed="'+(id===comparePane)+'">'+label+'</button>').join('');
  body.innerHTML='<p class="personal-muted">Fichas base no mesmo nível: <strong>'+activeLevel()+'</strong>. Mutações não são aplicadas nesta comparação.</p><div class="personal-compare-grid personal-compare-titles">'+picks.map(skillTitle).join('')+'</div>'
   +(picks.some(Boolean)?colRow('Custo',vals.map(v=>v?markup(v[0]):'—'))+colRow('Alcance',vals.map(v=>v?esc(v[1]):'—')):'')
   +(picks.some(Boolean)?'<div class="personal-compare-panes" aria-label="Dados para comparação">'+paneButtons+'</div>'+(comparePane==='conditions'?colRow('Regras de lançamento',vals.map(v=>v?launchFacts(v):'—')):'')+colRow(comparePane==='critical'?'Efeito crítico':comparePane==='conditions'?'Condições':'Efeitos',vals.map(v=>v?rows(v[comparePane==='critical'?3:comparePane==='conditions'?4:2]):'—')):'')
   +(comparePane==='conditions'&&vals.some(v=>v?.[5]?.length)?colRow('Estados relacionados',vals.map(v=>v?rows(v[5]):'—')):'')
   +(vals.some(v=>v?.[8]?.area)&&renderArea?colRow('Área',vals.map(v=>v?.[8]?.area?renderArea(v[8].area):'—')):'')
   +(both?'<div class="personal-compare-grid personal-compare-links">'+picks.map(item=>'<a class="personal-action" href="'+esc(item.href)+'">Abrir ficha ›</a>').join('')+'</div>':'<p class="personal-muted">Selecione duas habilidades para comparar lado a lado.</p>')
   +(picks.some(Boolean)?'<button class="personal-link-button" type="button" data-personal-action="clear-compare">Limpar comparação</button>':'');
  decorateStates?.(body);
 }
 function filteredChoices(){
  const q=normalize(choiceQuery).split(/\s+/).filter(Boolean);
  return allSkills.map(resolve).filter(item=>(!chosenClass||chosenClass===item.c.id)&&q.every(t=>normalize(item.name+' '+item.c.name).includes(t)));
 }
 function renderChoices(){
  title.textContent='Escolher habilidade '+(pickerSlot+1);
  body.innerHTML='<div class="personal-choice-tools"><button type="button" class="personal-action" data-personal-action="back-compare">‹ Comparar</button><label class="personal-choice-search">Buscar classe ou habilidade<input type="search" id="personal-choice-query" autocomplete="off" placeholder="Ex.: Vigia, Tiro…" value="'+esc(choiceQuery)+'"></label></div>'
  +'<label class="personal-choice-class">Classe<select id="personal-choice-class"><option value="">Todas as classes</option>'+classes.map(c=>'<option value="'+esc(c.id)+'"'+(chosenClass===c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label><p class="personal-muted" id="personal-choice-count" role="status"></p><div class="personal-choices"></div>';
  paintChoices();
 }
 function paintChoices(){
  const list=filteredChoices(),choices=body.querySelector('.personal-choices');
  body.querySelector('#personal-choice-count').textContent=list.length+' habilidade(s)';
  choices.innerHTML=list.length?list.map(item=>{
   const duplicate=profile.compare.some((r,i)=>i!==pickerSlot&&same(r,item.r));return '<button type="button" class="personal-choice" '+buttonData('pick-skill',item.r)+(duplicate?' disabled':'')+'>'+image(item)+'<span><b>'+esc(item.name)+'</b><small>'+esc(item.c.name)+(duplicate?' · Já selecionada':'')+'</small></span><span aria-hidden="true">›</span></button>';
  }).join(''):'<p class="personal-muted">Nenhuma habilidade encontrada. Tente outro nome ou classe.</p>';
 }
 function render(){if(mode==='compare'&&pickerSlot>=0)renderChoices();else if(mode==='compare')renderCompare();else renderPersonal();refresh()}
 function renderKeepingFocus(){const el=document.activeElement,action=el?.dataset?.personalAction;const cid=el?.dataset?.personalCid,id=el?.dataset?.personalId;const scroll=body.scrollTop;render();body.scrollTop=scroll;if(action){const buttons=[...body.querySelectorAll('[data-personal-action]')];(buttons.find(x=>x.dataset.personalAction===action&&x.dataset.personalCid===cid&&x.dataset.personalId===id)||buttons.find(x=>x.dataset.personalAction===action))?.focus({preventScroll:true})}}
 function open(which,push=true){
  mode=which;pickerSlot=-1;comparePane='effects';choiceQuery='';chosenClass='';if(!dialog.open){priorFocus=document.activeElement;gesture.reset();if(push&&!history.state?.[HISTORY_KEY])history.pushState({...history.state,[HISTORY_KEY]:{mode:which,hash:location.hash}},'',location.href);dialog.showModal();}
  render();body.scrollTop=0;dialog.querySelector(matchMedia('(max-width:840px)').matches?'.sheet-gesture-handle':'.personal-close')?.focus({preventScroll:true});
 }
 function dismiss(){if(!dialog.open)return;dialog.close()}
 function clearMarker(){const state={...(history.state||{})};delete state[HISTORY_KEY];return Object.keys(state).length?state:null}
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});dialog.addEventListener('close',()=>{if(closing){closing=false;return}if(history.state?.[HISTORY_KEY]){closing=true;history.back()}priorFocus?.focus({preventScroll:true})});
 window.addEventListener('popstate',()=>{const marker=history.state?.[HISTORY_KEY];closing=false;if(marker&&marker.hash===location.hash&&!dialog.open)open(marker.mode,false);else if(dialog.open&&!marker){closing=true;dialog.close();priorFocus?.focus({preventScroll:true})}});
 window.addEventListener('hashchange',()=>{if(dialog.open&&!history.state?.[HISTORY_KEY]){closing=true;dialog.close()}});
 dialog.addEventListener('click',e=>{if(e.target===dialog){dismiss();return}const link=e.target.closest('a[href^="#/"]');if(!link)return;e.preventDefault();const dest=link.getAttribute('href');if(dest===location.hash){dismiss();return}const oldURL=location.href;closing=true;dialog.close();history.replaceState(clearMarker(),'',dest);window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));});
 dialog.addEventListener('input',e=>{if(e.target.id==='personal-choice-query'){choiceQuery=e.target.value;paintChoices()}});dialog.addEventListener('change',e=>{if(e.target.id==='personal-choice-class'){chosenClass=e.target.value;paintChoices()}});
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-personal-action]');if(!b)return;
  const a=b.dataset.personalAction,r=ref(b.dataset.personalKind,b.dataset.personalCid,b.dataset.personalId);
  if(a==='favorite'||a==='compare-toggle'){
   const item=resolve(r);if(!item)return;const list=a==='favorite'?profile.favorites:profile.compare,on=has(list,r);
   if(on){if(a==='favorite')profile.favorites=list.filter(x=>!same(x,r));else profile.compare=list.filter(x=>!same(x,r));announce(item.name+' removida da '+(a==='favorite'?'lista de favoritos.':'comparação.'))}
   else if(a==='compare-toggle'&&list.length>=2){announce('Duas habilidades já estão selecionadas. Abra Comparar para trocar uma delas.');return}
   else {list.push(r);announce(a==='favorite'?item.name+' adicionada aos favoritos.':item.name+' adicionada à comparação. Abra Comparar no Kit ou em Salvos.')}
   persist();refresh();refreshHome();refreshSaved();if(dialog.open&&mode==='personal')renderKeepingFocus();return;
  }
  if(a==='compact'){profile.compact=!profile.compact;persist();refresh();announce(profile.compact?'Leitura compacta ativada.':'Leitura compacta desativada.');return}
  if(a==='personal'||a==='compare'){open(a);return}
  if(a==='close'){dismiss();return}
  if(a==='clear-recent'){profile.recent=[];persist();refreshHome();refreshSaved();if(dialog.open)renderKeepingFocus();announce('Consultas recentes limpas.');return}
  if(a==='clear-compare'){profile.compare=[];persist();renderKeepingFocus();announce('Comparação limpa.');return}
  if(a==='pick'){pickerSlot=+b.dataset.personalSlot;choiceQuery='';chosenClass=getContext?.()?.classId||'';render();body.scrollTop=0;body.querySelector('#personal-choice-query')?.focus({preventScroll:true});return}
  if(a==='back-compare'){pickerSlot=-1;render();body.scrollTop=0;return}
  if(a==='pick-class'){chosenClass=b.dataset.personalCid;body.querySelectorAll('[data-personal-action="pick-class"]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.personalCid===chosenClass)));paintChoices();return}
  if(a==='pick-skill'){if(!resolve(r)||profile.compare.some((x,i)=>i!==pickerSlot&&same(x,r)))return;profile.compare[pickerSlot]=r;profile.compare=profile.compare.filter(Boolean);persist();pickerSlot=-1;render();body.scrollTop=0;announce('Habilidade selecionada para comparação.');return}
  if(a==='compare-pane'){comparePane=b.dataset.personalPane;renderKeepingFocus();return}
 });
 refresh();return {mountHome,homeMarkup,mountSaved,compareOpenMarkup,recordRoute,controlsMarkup,favoriteMarkup,compareMarkup,compactMarkup,refresh,open};
}
