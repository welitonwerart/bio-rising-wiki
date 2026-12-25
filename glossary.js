import {bindSheetGesture,sheetHandle} from './sheet-gesture.js?v=1';
import {attributeIcons} from './attribute-icons.js?v=1';

// These associations only identify nodes that explicitly modify the specified spell
// or its named invocation. Do not infer a spell change from a general passive.
const spellNodes={
 predador:{
  cambalhota:['predador_cambalhota'],especialista_agil:['predador_especialista_agil'],
  jogo_de_corpo:['predador_jogo_de_corpo'],exterminador:['predador_exterminador'],
  imobilidade:['predador_imobilidade'],em_sombras:['predador_em_sombras'],
  sede_de_dor:['predador_sede_de_dor'],alvo_que_alvo:['predador_alvo_que_alvo']
 },
 especialista:{
  toque_desestabilizador:['especialista_toque_desestabilizador','especialista_mente','especialista_visionario'],
  passo_no_limite:['especialista_passo_no_limite'],corte_de_ritmo:['especialista_corte_de_ritmo'],
  laco_de_impulso:['especialista_laco_de_impulso'],troca_de_sinergia:['especialista_troca_de_sinergia','especialista_mente'],
  super_nova:['especialista_super_nova','especialista_visionario'],aposta_quebrada:['especialista_aposta_quebrada','especialista_visionario']
 },
 luminar:{
  respingo_luminoso:['luminar_respingo_luminoso','luminar_protetor_oceano'],
  afogamento_lucido:['luminar_afogamento_lucido'],bolha_da_alvorada:['luminar_bolha_da_alvorada'],
  ecos_de_vitalidade:['luminar_ecos_de_vitalidade'],polvo_da_penumbra:['luminar_polvo_da_penumbra','luminar_domador_mares'],
  mergulho_cintilante:['luminar_mergulho_cintilante'],sacramento_abissal:['luminar_sacramento_abissal'],
  tsunami_da_epifania:['luminar_tsunami_da_epifania'],tentaculo_pegajoso:['luminar_polvo_da_penumbra','luminar_domador_mares']
 },
 corruptor:{
  presas_cortantes:['presas_cortantes'],abraco_necrotico:['ordem_benevolente'],antidoto_maleficio:['quarentena'],
  solo_contaminado:['solo_contaminado','biomobilidade'],colapso_silencioso:['colapso_silencioso'],
  deterioracao_sanguinea:['deterioracao_sanguinea']
 },
 vigia:{
  tiro_precisao:['vigia_aprimorar_tiro_precisao'],disparo_refratado:['vigia_aprimorar_disparo_refratado'],
  tiro_calculado:['vigia_aprimorar_tiro_calculado'],execucao_longa:['vigia_execucao_fria'],
  rajada_supressao:['vigia_aprimorar_rajada_supressao'],flecha_ancoradora:['vigia_aprimorar_flecha_ancoradora'],
  chuva_tatica:['vigia_aprimorar_chuva_tatica']
 },
 reverente:{
  crosta_viva:['reverente_crosta_viva'],contracorrente:['reverente_contracorrente'],
  vertente_partilhada:['reverente_vertente_partilhada'],fenda_termica:['reverente_fenda_termica'],
  passo_etereo:['reverente_passo_etereo']
 }
};
function nodes(klass,ids){return [...new Set(ids)].map(id=>klass?.tree?.find(n=>n.id===id)).filter(Boolean)}
export function relatedMutations(klass,skill){
 return nodes(klass,spellNodes[klass?.id]?.[skill?.id]??[]);
}
// Resource interactions are conditional and deliberately separate from direct spell
// modifications. For the Reverente these affect reactions, not the spell's base effects.
export function relatedResourceMutations(klass,skill){
 const k=klass?.id,h=skill?.id;if(!h)return [];
 let ids=[];
 if(k==='reverente'&&['brasa_perfurante','fenda_termica','peso_de_rocha','vertente_partilhada','contracorrente','passo_etereo','rajada_cortante'].includes(h)){
  ids=['reverente_drenagem','reverente_explosao_elemental','reverente_contagio','reverente_sedimentacao','reverente_ciclo_perfeito','reverente_resplendor_elemental'];
 }else if(k==='vigia'){
  // Mark applicators support Salva; Tiro Calculado and Disparo may add/copy
  // marks only with their own explicit mutation. Consumers trigger the innate.
  if(['tiro_precisao','passo_recuado','rajada_supressao','tiro_calculado','disparo_refratado'].includes(h))ids.push('vigia_aprimorar_marca_foco','vigia_mata_gigantes','vigia_mata_hordas');
  if(['tiro_calculado','execucao_longa','flecha_ancoradora'].includes(h))ids.push('vigia_respiracao_controlada')
 }else if(k==='corruptor'&&['filtragem_peconhenta','antidoto_maleficio','putrefacao_organica'].includes(h)){
  ids=['vestigios','biotoxina_aprimorada']
 }else if(k==='luminar'&&['respingo_luminoso','afogamento_lucido','bolha_da_alvorada','mergulho_cintilante','tsunami_da_epifania','sacramento_abissal'].includes(h)){
  ids=['luminar_malevolencia']
 }else if(k==='especialista'&&['passo_no_limite','laco_de_impulso','troca_de_sinergia'].includes(h)){
  ids=['especialista_liberdade']
 }
 return nodes(klass,ids);
}

// Plain-language summaries of the published project's approved attributes; names
// and meanings from Brain/Documentos/GAME_DESIGN/Atributos.md, docs/SISTEMAS/
// unidades_atributos.md, dano.md and scripts/unit.gd. Not new rules or formulas.
export const attributes=[
 ['hp','PV / HP','Pontos de vida','Vida da unidade. Ao zerar, personagens elegíveis entram em Nocaute.'],
 ['armadura','Armadura','Defesa','Absorve o dano antes dos PV, depois das reduções aplicáveis. Alguns golpes ignoram Armadura.'],
 ['pa','PA','Pontos de ação','Recurso para conjurar habilidades. Retorna ao máximo no ciclo de turno.'],
 ['pm','PM','Pontos de movimento','Recurso para se mover pelo grid. Retorna ao máximo no ciclo de turno.'],
 ['pe','PE','Pontos de energia','Recurso especial que não reseta ao máximo por turno: regenera 1 PE a cada 2 turnos próprios completos. Fragmentos e Genomas têm regras especiais.'],
 ['alcance','Alcance (AL)','Alcance modificável','Bônus ao alcance efetivo das habilidades cujo alcance é modificável.'],
 ['iniciativa','Iniciativa','Ordem de turno','Participa do cálculo da ordem de turno das unidades e do intercalamento entre equipes.'],
 ['dano_fisico','Dano Físico','Ofensivo','Maestria que aumenta o valor dos golpes físicos. Também compõe as maestrias da cura normal.'],
 ['dano_magico','Dano Mágico','Ofensivo','Maestria que aumenta o valor dos golpes mágicos. Também compõe as maestrias da cura normal.'],
 ['resistencia_fisica','Resistência Física','Defensivo','Reduz o dano físico recebido.'],
 ['resistencia_magica','Resistência Mágica','Defensivo','Reduz o dano mágico recebido.'],
 ['resistencia_geral','Resistência Geral','Defensivo · bônus combinado','Bônus que beneficia tanto a Resistência Física como a Resistência Mágica.'],
 ['dano_causado','Dano Causado','Ofensivo','Modificador percentual aplicado ao dano causado depois das maestrias.'],
 ['acerto_critico','Acerto Crítico','Combate','Chance de um evento receber o bônus de acerto crítico; regras específicas podem garantir ou impedir esse crítico.'],
 ['parada','Parada','Combate','Chance de reduzir um evento de dano em 20% antes da Armadura. Cada golpe de um multi-hit verifica sua própria Parada.'],
 ['evasao','Evasão','Combate','Diminui a chance de sofrer Retaliação ao abandonar voluntariamente o contato de um inimigo.'],
 ['controle','Controle','Combate','Aumenta a chance de Retaliação contra uma unidade que abandona voluntariamente seu contato.'],
 ['vontade','Vontade','Combate','Influencia as tentativas de retirar PA e PM. Quanto maior a Vontade do alvo, mais difícil retirar seus recursos.'],
 ['dano_corpo_a_corpo','Dano Corpo a Corpo','Especialização','Maestria posicional usada em ações classificadas como corpo a corpo. Em geral, considera distância de até duas células, salvo regra específica.'],
 ['dano_distancia','Dano à Distância','Especialização','Maestria posicional usada em ações à distância, em geral a mais de duas células, salvo regra específica.'],
 ['resistencia_critica','Resistência Crítica','Especialização','Reduz o bônus de dano recebido de golpes críticos.'],
 ['resistencia_costas','Resistência Costas','Especialização','Reduz o bônus de dano recebido quando o golpe acerta pelas costas.'],
 ['dano_indireto','Dano Indireto','Especialização','Bônus de maestria aos efeitos classificados como indiretos, como certos estados, zonas e gatilhos.'],
 ['roubo_de_vida','Roubo de Vida','Especialização','Recupera PV a partir de uma porcentagem do dano efetivamente causado, sob regras próprias.'],
 ['cura','Cura','Especialização','Maestria somada ao conjunto de maestrias que aumentam o valor da cura normal.'],
 ['curas_realizadas','Curas Realizadas','Especialização','Multiplicador percentual da cura normal realizada pela fonte.'],
 ['curas_recebidas','Curas Recebidas','Especialização','Modificador percentual da cura normal recebida pelo alvo.'],
 ['armadura_concedida','Armadura Concedida','Especialização','Modificador percentual da Armadura concedida pela fonte.'],
 ['armadura_recebida','Armadura Recebida','Especialização','Modificador percentual da Armadura que o alvo recebe.']
];
const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const sections=[['all','Todos'],['attributes','Atributos'],['resources','Recursos'],['states','Estados']];
const marker='brtGlossary';
const baseHash=()=>location.hash||'#/classes';

// The attributes have their own approved 32 px reductions, embedded below so
// this module stays self-contained and works in an offline Android snapshot.
export function initGlossary({classes,guides,states,esc,route}){
 if(document.querySelector('#glossary-dialog'))return;
 const groups={
  attributes:attributes.map(([id,name,label,description])=>({id,name,label,description,icon:attributeIcons[id]})),
  resources:classes.map(c=>({id:c.id,name:c.resource,label:c.name,description:guides[c.id]?.recurso?.resumo||c.resourceText,icon:c.art,href:route(c.id,'visao','recurso')})),
  states:Object.entries(states).map(([id,d])=>({id,name:d.name,label:d.type||'Estado de combate',description:d.description,icon:d.icon,aliases:d.aliases||[]}))
 };
 const dialog=document.createElement('dialog');
 dialog.id='glossary-dialog';dialog.setAttribute('aria-labelledby','glossary-title');
 dialog.innerHTML='<div class="glossary-head">'+sheetHandle('Fechar glossário')+'<div class="glossary-heading"><div><p class="eyebrow">Dossiê de Classes</p><h2 id="glossary-title">Glossário</h2></div><button class="glossary-close" type="button" aria-label="Fechar glossário">×</button></div><label class="glossary-search"><span class="sr-only">Buscar no glossário</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input type="search" autocomplete="off" placeholder="Ex.: PA, Resistência, Marca de Foco"></label><div class="glossary-segments" role="group" aria-label="Categoria de consulta"></div></div><div class="glossary-body" tabindex="0" aria-label="Resultados do glossário"><p class="glossary-count" role="status"></p><div class="glossary-results"></div></div>';
 document.body.append(dialog);
 const input=dialog.querySelector('input'),segments=dialog.querySelector('.glossary-segments'),results=dialog.querySelector('.glossary-results'),count=dialog.querySelector('.glossary-count'),body=dialog.querySelector('.glossary-body');
 let anchor=null,category='all',query='',closing=false,programmatic=false,scrollFrame=0;
 const gesture=bindSheetGesture(dialog,{dragSelector:'.glossary-heading',close:()=>dismiss()});
 function record(){
  const state=history.state?.[marker];
  if(state?.baseHash!==baseHash()||!dialog.open)return;
  history.replaceState({...history.state,[marker]:{...state,category,query,scroll:body.scrollTop}},'',location.href);
 }
 function image(d){return d.icon?'<img src="'+esc(d.icon)+'" width="36" height="36" alt=""'+(d.icon.startsWith('art/attributes/')?' style="object-fit:scale-down"':'')+'>':'<span class="glossary-fallback" aria-hidden="true">'+esc(d.name.slice(0,2))+'</span>'}
 function stateCard(d){
  return '<button class="glossary-card glossary-action state-ref" type="button" data-state="'+esc(d.id)+'" aria-haspopup="dialog" aria-controls="state-dialog" aria-expanded="false">'+image(d)+'<span class="glossary-card-copy"><strong>'+esc(d.name)+'</strong><small>'+esc(d.label)+'</small></span><span class="glossary-arrow" aria-hidden="true">›</span></button>'
 }
 function resourceCard(d){return '<a class="glossary-card glossary-action" href="'+esc(d.href)+'">'+image(d)+'<span class="glossary-card-copy"><strong>'+esc(d.name)+'</strong><small>'+esc(d.label)+'</small><span>'+esc(d.description)+'</span></span><span class="glossary-arrow" aria-hidden="true">›</span></a>'}
 function attributeCard(d){return '<details class="glossary-card glossary-attribute"><summary>'+image(d)+'<span class="glossary-card-copy"><strong>'+esc(d.name)+'</strong><small>'+esc(d.label)+'</small></span><span class="glossary-arrow" aria-hidden="true">⌄</span></summary><p>'+esc(d.description)+'</p></details>'}
 const card={attributes:attributeCard,resources:resourceCard,states:stateCard};
 function render(reset=true){
  if(reset)body.scrollTop=0;
  const words=norm(query).trim().split(/\s+/).filter(Boolean);
  const selected=category==='all'?Object.keys(groups):[category];
  // Short acronyms should not match arbitrary substrings (PA in 'participa').
  const shortExact=words.length===1&&words[0].length<=2&&selected.some(key=>groups[key].some(d=>norm(d.name).split(/[^a-z0-9]+/).includes(words[0])));
  const matched=selected.map(key=>[key,groups[key].filter(d=>{
   const s=norm([d.name,d.label,d.description,...(d.aliases||[])].join(' '));
   return shortExact?s.split(/[^a-z0-9]+/).includes(words[0]):words.every(w=>s.includes(w))
  })]);
  const total=matched.reduce((n,[,rows])=>n+rows.length,0);
  // Preserve segment focus/identity while filtering.
  if(!segments.children.length)segments.innerHTML=sections.map(([id,title])=>'<button type="button" data-glossary-category="'+id+'">'+title+'</button>').join('');
  for(const b of segments.children)b.setAttribute('aria-pressed',String(b.dataset.glossaryCategory===category));
  count.textContent=total+' '+(total===1?'termo':'termos');
  results.innerHTML=matched.filter(([,rows])=>rows.length).map(([key,rows])=>(category==='all'?'<h3 class="glossary-group-title">'+sections.find(([id])=>id===key)[1]+'</h3>':'')+rows.map(card[key]).join('')).join('')||'<div class="glossary-empty"><strong>Nenhum termo nesta categoria.</strong><p>Tente outro nome, sigla ou categoria.</p><button type="button" class="btn" data-glossary-clear>Limpar busca</button></div>';
 }
 function show(saved={},focus=false){
  gesture.reset();category=saved.category==='all'||groups[saved.category]?saved.category:'all';query=String(saved.query||'').slice(0,100);input.value=query;
  render();if(!dialog.open){dialog.showModal();document.documentElement.classList.add('glossary-open')}
  body.scrollTop=saved.scroll||0;
  if(focus)dialog.querySelector(matchMedia('(max-width:840px)').matches?'.sheet-gesture-handle':'.glossary-close').focus({preventScroll:true});
 }
 function hide(restore=true){
  if(!dialog.open)return;
  programmatic=true;dialog.close();document.documentElement.classList.remove('glossary-open');
  if(restore&&anchor?.isConnected)anchor.focus({preventScroll:true});anchor=null;
  // close event is asynchronous; no further history update in it.
 }
 function dismiss(){
  if(closing||!dialog.open)return;const state=history.state?.[marker];
  hide();
  if(state?.baseHash===baseHash()&&state.owned){closing=true;history.back();}
  else if(state){const next={...history.state};delete next[marker];history.replaceState(next,'',location.href)}
 }
 function reconcile(){
  closing=false;const state=history.state?.[marker];
  if(state?.baseHash===baseHash()){if(!dialog.open)show(state)}else hide(false)
 }
 function open(button){
  if(dialog.open||closing)return;anchor=button;programmatic=false;
  const selected=button.dataset.glossaryCategory||'all',q=button.dataset.glossaryQuery||'';
  const state={baseHash:baseHash(),owned:true,category:selected==='all'||groups[selected]?selected:'all',query:q,scroll:0};
  history.pushState({...history.state,[marker]:state},'',location.href);show(state,true)
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-open-glossary]');if(!button)return;e.preventDefault();open(button)
 });
 input.addEventListener('input',()=>{query=input.value.slice(0,100);render();record()});
 dialog.addEventListener('click',e=>{
  const segment=e.target.closest('[data-glossary-category]');if(segment){category=segment.dataset.glossaryCategory;render();record();return}
  if(e.target.closest('[data-glossary-clear]')){input.value='';query='';render();record();input.focus({preventScroll:true});return}
  if(e.target.closest('.glossary-close'))dismiss();
  else if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}
  const a=e.target.closest('a.glossary-action');
  if(a&&!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault();record();
   if(a.hash===baseHash())dismiss();else{hide(false);location.hash=a.hash}
  }
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 dialog.addEventListener('close',()=>{
  document.documentElement.classList.remove('glossary-open');
  if(programmatic){programmatic=false;return}
  const state=history.state?.[marker];if(state?.baseHash===baseHash()&&state.owned){closing=true;history.back()}
 });
 body.addEventListener('scroll',()=>{if(!scrollFrame&&dialog.open)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;record()})},{passive:true});
 window.addEventListener('popstate',reconcile);window.addEventListener('hashchange',reconcile);
 reconcile();
 return {open,dismiss};
}
