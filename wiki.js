import {createStatePopovers} from './state-popovers.js?v=7'
import {mountMutation} from './mutation-map.js?v=7'
import {sheetStats,areaMarkup,targetIcon,areaIcon} from './ficha.js?v=1'
import {buildStateIndex,mountStateSearch} from './states-search.js?v=5'
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const fold=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
const textMarkup=s=>esc(s).replace(/\[(\/?)(b|i|u|s)\]/gi,(_,close,tag)=>{
  const n={b:'strong',i:'em',u:'u',s:'s'}[tag.toLowerCase()];return '<'+close+n+'>'
}).replace(/\[(?:\/)?(?:color|font_size|center)(?:=[^\]]*)?\]/gi,'').replace(/\[br\]/gi,'<br>')
const tiers={visao:'Visão geral',kit:'Habilidades',mutacao:'Mutação',combos:'Combos'}
const tierShort={visao:'Visão',kit:'Kit',mutacao:'Mutação',combos:'Combos'}
const wide=matchMedia('(min-width: 841px)')
const targets={inimigo:'Inimigo',aliado:'Aliado',si:'Lançador',proprio:'Lançador',lancador:'Lançador',self:'Lançador',caster:'Lançador',alvo:'Alvo',invocacao:'Invocação'}
const element={brasa_perfurante:'Fogo',fenda_termica:'Fogo',peso_de_rocha:'Terra',crosta_viva:'Terra',vertente_partilhada:'Água',contracorrente:'Água',passo_etereo:'Ar',rajada_cortante:'Ar'}
const forms={hematurgo:[['','Estável'],['hematurgo_fluxo_crescente','Crescente'],['hematurgo_fluxo_sanguinario','Sanguinário']],fragmentado:[['','Forma base'],['fragmentado_primordial','Forma Primordial']]}
const routes={vigia:{i:'Mira Paciente',ii:'Patrulha Móvel'},corruptor:{i:'Epidemia',ii:'Campo Tóxico'}}
const state={level:100,filter:'all',query:'',tab:'efeitos',form:'',id:'',section:'',skill:''}
const dlg=$('#skill-dialog')
let classes=[], guides={}, maps={}, current, mutationView=null, stateIndex=null, statusUI=null
let blockClose=false
const route=(c,s='visao',h='')=>'#/'+c+'/'+s+(h?'/'+h:'')
const snapshot=h=>h.variants[h.levels[state.level-1]]
const classById=id=>classes.find(c=>c.id===id)
const spellById=id=>current.skills.find(x=>x.id===id)
function grid(){const total=classes.reduce((n,c)=>n+c.skills.length,0);$('#roster-kpi').textContent=classes.length+' classes · '+total+' habilidades';$('#classes').innerHTML=classes.map(c=>'<a href="'+route(c.id)+'" style="--tile:'+guides[c.id].accent+'"'+(c.id===current.id?' aria-current="page"':'')+'><img src="'+esc(c.art)+'" alt=""><span>'+esc(c.name)+'</span></a>').join('');$('#class-select').innerHTML=classes.map(c=>'<option value="'+c.id+'"'+(c.id===current.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')}
const meters={
 vigia:{cells:3,note:'até 3 níveis por alvo, dura 3 turnos'},
 corruptor:{cells:5,note:'no máximo, o alvo perde 1 PM'},
 encantador:{cells:2,note:'um 3º vínculo causa Sobrecarga'},
 fragmentado:{cells:3,note:'cada fragmento reserva 20% da vida máxima'},
 manipulador:{cells:10,note:'+5 Res. Geral por nível, Inerte no 10'},
 reverente:{cells:4,labels:['Água','Terra','Fogo','Ar'],note:'o Ciclo Elemental'},
 especialista:{bar:[0,130],ticks:[50,85,130],note:'0 a 130'},
 luminar:{bar:[0,50],note:'0 a 50'},
 predador:{bar:[0,100],note:'0 a 100'},
 transmutador:{bar:[0,50],unit:'%',note:'até +50%'},
 hematurgo:{zones:[['Sanguinário','40–1',40],['Crescente','70–41',30],['Estável','100–71',30]],note:'quanto menos Fluxo, mais forte'}
}
function meter(){
 const m=meters[current.id];if(!m)return ''
 const head='<div class="meter-head"><strong>'+esc(current.resource)+'</strong><span>'+esc(m.note)+'</span></div>'
 let body=''
 if(m.cells){body='<div class="meter-cells" aria-hidden="true">'+Array.from({length:m.cells},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div>';if(m.labels)body+='<div class="meter-scale cols" aria-hidden="true">'+m.labels.map(l=>'<span>'+esc(l)+'</span>').join('')+'</div>'}
 else if(m.bar){const [a,b]=m.bar,u=m.unit||'',pct=v=>((v-a)/(b-a)*100).toFixed(2)+'%';body='<div class="meter-bar" aria-hidden="true"><i></i>'+(m.ticks||[]).filter(t=>t<b).map(t=>'<b style="left:'+pct(t)+'"></b>').join('')+'</div>';const marks=[a,...(m.ticks||[]).filter(t=>t<b),b];body+='<div class="meter-scale ticks" aria-hidden="true">'+marks.map(t=>'<span style="left:'+pct(t)+'">'+t+u+'</span>').join('')+'</div>'}
 else if(m.zones){body='<div class="meter-zones" aria-hidden="true" style="grid-template-columns:'+m.zones.map(z=>z[2]+'fr').join(' ')+'">'+m.zones.map((z,i)=>'<i style="--i:'+i+';--o:'+(1-i*.28)+'"></i>').join('')+'</div><div class="meter-scale cols" aria-hidden="true" style="grid-template-columns:'+m.zones.map(z=>z[2]+'fr').join(' ')+'">'+m.zones.map(z=>'<span>'+esc(z[0])+' '+esc(z[1])+'</span>').join('')+'</div>'}
 return '<div class="meter" role="img" aria-label="'+esc(current.resource+': '+m.note)+'">'+head+body+'</div>'
}
function hero(){
  const g=guides[current.id],f=forms[current.id]
  const formsMarkup=f?'<select aria-label="Forma da classe" class="form-select">'+f.map(([id,n])=>'<option value="'+esc(id)+'"'+(state.form===id?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':''
  $('#class-hero').innerHTML='<div class="hero-copy"><p class="eyebrow">Recurso de classe · '+esc(current.resource)+'</p><h2 id="class-name">'+esc(current.name)+'</h2>'+(current.role?'<p class="role">'+esc(current.role)+'</p>':'')+'<p class="lead">'+esc(g.lead)+'</p><div class="tags">'+g.tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>'+meter()+'</div><div class="hero-visual"><img src="'+esc(state.form?'art/'+state.form+'.png':current.art)+'" alt="'+esc(current.name+' na guarda de combate')+'" width="384" height="416">'+formsMarkup+'</div>'
  $('#class-hero .form-select')?.addEventListener('change',e=>{state.form=e.target.value;$('#class-hero img').src=state.form?'art/'+state.form+'.png':current.art})
}
function tabbar(){ $('#tabs').innerHTML=Object.entries(tiers).filter(([k])=>k!=='mutacao'||current.tree.length).map(([k,v])=>'<a href="'+route(current.id,k)+'"'+(state.section===k?' aria-current="page"':'')+'><span class="tab-long">'+v+'</span><span class="tab-short" aria-hidden="true">'+tierShort[k]+'</span></a>').join('') }
function markOpenSkill(){for(const a of document.querySelectorAll('#spell-grid .spell')){if(a.dataset.skill===state.skill&&dlg.open)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}}
function openSkill(){
 const modal=!wide.matches
 if(dlg.open&&dlg.matches(':modal')!==modal){blockClose=true;dlg.close();blockClose=false}
 if(!dlg.open){modal?dlg.showModal():dlg.show();if(!modal)dlg.querySelector('.close')?.focus({preventScroll:true,focusVisible:false})}
 document.body.classList.toggle('panel-open',!modal)
 markOpenSkill()
}
function overview(){
 let content=current.resourceText.split(/\n+/).map(s=>s.trim().replace(/^-\s*/,'')).filter(Boolean)
 if(current.id==='manipulador') content[0]='Habilidades específicas geram Inércia, até 10 níveis. Consulte a ficha para ver quanto cada ação gera; Movimento Cinético, Impacto Psiônico e Provocação Ardilosa são exemplos.'
 if(current.id==='vigia') content.push('Com uma página de Mutação aplicada, as condições da Salva mudam. Veja os dois caminhos na aba Mutação.')
 return '<div class="overview"><section class="panel"><h2>'+esc(current.resource)+'</h2><ul class="resource-list">'+content.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul></section><section class="panel"><h2>Como jogar</h2><ol class="play-list">'+guides[current.id].play.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol><a class="action" href="'+route(current.id,'combos')+'">Ver sequências de habilidades</a></section></div>'+reactions()
}
function reactions(){
 const r=guides[current.id].reactions;if(!r)return ''
 const table='<div class="table-scroll"><table><caption>Vestígio presente × elemento do novo golpe</caption><thead><tr><th scope="col">Vestígio</th>'+r.elements.map(e=>'<th scope="col">'+esc(e)+'</th>').join('')+'</tr></thead><tbody>'+r.elements.map((from,i)=>'<tr><th scope="row">'+esc(from)+'</th>'+r.elements.map((e,j)=>'<td>'+esc(r.detail.find(x=>x.offset===(j-i+4)%4).name)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 return '<section class="panel reactions"><h2 id="reaction-elementais">Reações elementais</h2>'+table+'<dl>'+r.detail.map(v=>'<dt id="reaction-'+fold(v.name).replace(/[^a-z0-9]+/g,'_')+'">'+esc(v.name)+'</dt><dd>'+esc(v.description)+(v.augment?' '+esc(v.augment):'')+(v.node?' <a href="'+route(current.id,'mutacao',v.node)+'">Ver nó de Mutação</a>':'')+'</dd>').join('')+'</dl><p class="soft">'+esc(r.fluency)+'</p></section>'
}
function icon(h,cls='icon'){return h.icon?'<img width="50" height="50" src="'+esc(h.icon)+'" alt="">':'<span class="'+cls+'" aria-hidden="true">'+(current.name[0]||'•')+'</span>'}
function kit(){
 if(state.filter==='Invocação'&&!current.skills.some(x=>x.group===state.filter))state.filter='all'
 if(element[current.skills[0]?.id]===undefined&&Object.values(element).includes(state.filter))state.filter='all'
 return '<h2>Kit de habilidades</h2><p class="lede">Fichas base, sem o efeito de Mutação. O nível ajusta os valores exibidos, não a disponibilidade da habilidade.</p>'+(guides[current.id].reactions?'<p><a class="action" href="'+route(current.id,'visao','elementais')+'">Consultar as reações elementais</a></p>':'')+'<div class="toolbar"><label class="skill-search">Buscar no kit<input id="search" type="search" placeholder="Ex.: alcance, dano, marca" value="'+esc(state.query)+'"></label><label>Nível da ficha<input class="level" type="number" min="1" max="100" step="1" id="level" value="'+state.level+'"></label></div><div class="pillset" id="filters" aria-label="Filtrar habilidades"></div><p id="count" class="soft" role="status"></p><div class="spell-grid" id="spell-grid"></div>'
}
function layoutKit(){if(!$('#spell-grid'))return
 const filters=[['all','Todas'],['Ativas','Ativas'],...(current.skills.some(x=>x.group==='Invocação')?[['Invocação','Invocações']]:[]),...(current.id==='reverente'?['Água','Terra','Fogo','Ar'].map(x=>[x,x]):[])]
 $('#filters').innerHTML=filters.map(([id,name])=>'<button type="button" data-filter="'+esc(id)+'" aria-pressed="'+(id===state.filter)+'">'+esc(name)+'</button>').join('')
 const q=fold(state.query.trim())
 const list=current.skills.filter(h=>(state.filter==='all'||state.filter===h.group||state.filter===element[h.id])&&(!q||fold(h.name+' '+h.type+' '+snapshot(h)[2].map(x=>x.texto).join(' ')+' '+snapshot(h)[4].map(x=>x.texto).join(' ')).includes(q)))
 $('#count').textContent=list.length+' '+(list.length===1?'habilidade':'habilidades')
 $('#spell-grid').innerHTML=list.length?list.map(h=>{const v=snapshot(h);return '<a class="spell" data-skill="'+esc(h.id)+'" href="'+route(current.id,'kit',h.id)+'">'+icon(h)+'<span><b>'+esc(h.name)+'</b><small>'+textMarkup(v[0])+' · '+esc(v[1])+(element[h.id]?' · '+element[h.id]:'')+(h.group==='Invocação'?' · Invocação':'')+'</small></span></a>'}).join(''):'<p class="soft">Nenhuma habilidade para esse filtro.</p>'
 markOpenSkill()
}
function tree(){
 return '<h2>Árvore de Mutação</h2><p class="lede">A mesma disposição de passivas do jogo. Toque num ícone para ver a ficha. Arraste o mapa, use os controles para aproximar ou abra em tela cheia.</p><section class="native-map" aria-label="Mapa circular de Mutação"><div class="map-toolbar"><strong>Rede de passivas</strong><div class="map-buttons"><button type="button" class="btn" data-zoom="out" aria-label="Afastar">−</button><output class="zoom-scale" aria-live="polite">100%</output><button type="button" class="btn" data-zoom="in" aria-label="Aproximar">+</button><button type="button" class="btn" data-zoom="fit">Centralizar</button><button type="button" class="btn map-full-btn" data-zoom="full" aria-pressed="false" aria-label="Tela cheia" title="Tela cheia"><svg class="ico-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><svg class="ico-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg></button></div></div><div class="map-stage" tabindex="0" aria-label="Mapa de passivas; setas movem, + e − mudam o zoom"><div class="map-plane"></div><aside class="map-passive" id="map-passive" aria-labelledby="map-passive-title" hidden></aside></div></section>'
}
function combos(){return '<h2>Combos e sequência de turno</h2><p class="lede">Exemplos de jogo, não rota obrigatória. Confira os custos, o alcance e a condição de cada passo; algumas sequências passam por mais de um turno.</p><div class="combo-grid">'+guides[current.id].combos.map(([name,ids,note])=>'<article class="combo"><h3>'+esc(name)+'</h3><ol class="sequence">'+ids.map(id=>'<li><a href="'+route(current.id,'combos',id)+'">'+esc(spellById(id)?.name??id)+'</a></li>').join('')+'</ol><p>'+esc(note)+'</p></article>').join('')+'</div>'}
function listRows(rows,semArea=false){return rows.length?'<ul class="rows">'+rows.map(x=>'<li class="effect-row" data-target="'+esc(x.alvo)+'" data-indent="'+(x.indent===true)+'" style="--recuo:'+(x.recuo??(x.indent?1:0))+'"><span class="target">'+targetIcon(x.alvo)+esc(targets[x.alvo]??'')+'</span><span class="text">'+textMarkup(x.texto)+(x.area&&semArea?'<small class="row-area">'+areaIcon()+esc(x.area)+'</small>':'')+'</span></li>').join('')+'</ul>':'<p class="soft">Nenhuma condição adicional registrada na ficha.</p>'}
const areaOf=v=>state.tab==='condicoes'?'':areaMarkup(v[8]?.area,esc,{noLancador:v[8]?.alcance.max===0})
function dialogContent(h){const v=snapshot(h);const hasCrit=JSON.stringify(v[2])!==JSON.stringify(v[3]);const panes=[['efeitos','Efeitos'],...(hasCrit?[['critico','Crítico']]:[]),['condicoes','Condições']];if(!panes.some(x=>x[0]===state.tab))state.tab='efeitos'
 if(!dlg.querySelector('.dialog-top')||dlg.dataset.skill!==h.id){
  dlg.dataset.skill=h.id;dlg.innerHTML='<div class="dialog-top"><div class="dialog-title">'+icon(h)+'<h2>'+esc(h.name)+'</h2><button class="close" type="button" aria-label="Fechar ficha">×</button></div><div class="dialog-meta"></div><div class="dialog-sheet"></div><div class="pillset dialog-tabs" aria-label="Dados da ficha"></div></div><div class="dialog-body"></div>'
 }
 dlg.querySelector('.dialog-meta').innerHTML=(v[8]?'':textMarkup(v[0])+' · '+esc(v[1]))+' <label class="dialog-level">Nível <input class="btn dialog-level-input" type="number" min="1" max="100" value="'+state.level+'" style="width:4.55rem"></label>'
 dlg.querySelector('.dialog-sheet').innerHTML=sheetStats(v[8])
 dlg.querySelector('.dialog-tabs').innerHTML=panes.map(([id,n])=>'<button data-pane="'+id+'" type="button" aria-pressed="'+(id===state.tab)+'">'+n+'</button>').join('')
 const rows=state.tab==='efeitos'?v[2]:state.tab==='critico'?v[3]:v[4]
 dlg.querySelector('.dialog-body').innerHTML=areaOf(v)+listRows(rows,!v[8]?.area)+(state.tab==='condicoes'&&v[5].length?'<h3>Estados relacionados</h3>'+listRows(v[5]):'')
 statusUI?.decorate(dlg, '.effect-row .text')
}
function patchDialogTab(h,tab){
 state.tab=tab;const v=snapshot(h)
 for(const e of dlg.querySelectorAll('[data-pane]'))e.setAttribute('aria-pressed',String(e.dataset.pane===tab))
 dlg.querySelector('.dialog-body').innerHTML=areaOf(v)+listRows(tab==='efeitos'?v[2]:tab==='critico'?v[3]:v[4],!v[8]?.area)+(tab==='condicoes'&&v[5].length?'<h3>Estados relacionados</h3>'+listRows(v[5]):'')
 statusUI?.decorate(dlg, '.effect-row .text')
}
function update(){
 const parts=location.hash.replace(/^#\/?/,'').split('/')
 const isSearch=parts[0]==='buscar'
 if(isSearch){
  if(!current){current=classById('vigia')??classes[0];grid()}
  if(dlg.open){state.skill='';dlg.close()}
  mutationView?.dispose();mutationView=null
  $('#class-hero').hidden=true;$('#tabs').hidden=true;$('#state-nav').setAttribute('aria-current','page')
  state.section='buscar'
  $('#section').innerHTML='<div id="global-state-content"></div>'
  mountStateSearch($('#global-state-content'),stateIndex,{esc,route})
  document.title='Busca por estado | Dossiê de Classes'
  return
 }
 $('#class-hero').hidden=false;$('#tabs').hidden=false;$('#state-nav').removeAttribute('aria-current')
 const c=classById(parts[0])??classById('vigia')??classes[0]
 const next=Object.hasOwn(tiers,parts[1])&&!(parts[1]==='mutacao'&&!c.tree.length)?parts[1]:'visao'
 const h=c.skills.find(h=>h.id===parts[2])
 const classChange=c.id!==state.id,nextSection=next!==state.section
 if(classChange){state.form=''; state.filter='all';state.query=''}
 current=c;state.id=c.id;state.section=next
 if(classChange){document.documentElement.style.setProperty('--class',guides[c.id].accent);hero();grid()}
 if(classChange||nextSection){
  tabbar();mutationView?.dispose();mutationView=null
  $('#section').innerHTML=({visao:overview,kit,mutacao:tree,combos})[next]()
  if(next==='kit')layoutKit()
  if(next==='visao')statusUI?.decorate($('#section'), '.resource-list li,.reactions dd')
  if(next==='mutacao')mutationView=mountMutation($('.native-map'),maps.classes[c.id],c,{esc,textMarkup,initial:parts[2],decorate:statusUI.decorate,areaOf:n=>n.area?areaMarkup(n.area,esc,{titulo:'Nova área · '+(c.skills.find(h=>h.id===n.area.habilidade)?.name??'')}):''})
  if(!classChange&&!h)(wide.matches?$('#tabs'):$('#section')).scrollIntoView({block:wide.matches?'nearest':'start'})
 }
 if(next==='visao'&&parts[2])document.getElementById('reaction-'+parts[2])?.scrollIntoView({block:'center'})
 if(next==='mutacao'&&parts[2]&&!classChange&&!nextSection)mutationView?.open(parts[2])
 if(h){if(state.skill!==h.id)state.tab='efeitos';state.skill=h.id;dialogContent(h);openSkill()}
 else{state.skill='';if(dlg.open){blockClose=true;dlg.close();blockClose=false}}
 document.title=(h?h.name+' · ':'')+c.name+' | Dossiê de Classes'
}
function setLevel(input){
 const n=Number(input.value);if(!Number.isFinite(n)||!input.value)return
 state.level=Math.max(1,Math.min(100,Math.round(n))); input.value=String(state.level)
 const form=$('#level');if(form)form.value=state.level
 layoutKit()
 if(state.skill){dialogContent(spellById(state.skill));dlg.querySelector('.dialog-level-input')?.focus()}
}
$('#class-select').addEventListener('change',e=>{location.hash=route(e.target.value)})
$('#section').addEventListener('input',e=>{if(e.target.id==='search'){state.query=e.target.value;layoutKit()}})
$('#section').addEventListener('change',e=>{if(e.target.id==='level')setLevel(e.target)})
$('#section').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(b){state.filter=b.dataset.filter;layoutKit();Array.from($('#filters').children).find(x=>x.dataset.filter===state.filter)?.focus()}})
dlg.addEventListener('click',e=>{const b=e.target.closest('[data-pane]');if(b)patchDialogTab(spellById(state.skill),b.dataset.pane);if(e.target.closest('.close')||(e.target===dlg&&dlg.matches(':modal')))dlg.close()})
dlg.addEventListener('change',e=>{if(e.target.classList.contains('dialog-level-input'))setLevel(e.target)})
dlg.addEventListener('close',()=>{document.body.classList.remove('panel-open');markOpenSkill();const back=document.querySelector('#spell-grid .spell[data-skill="'+CSS.escape(state.skill)+'"]');if(!blockClose&&state.skill){location.replace(route(current.id,state.section));back?.focus({preventScroll:true})}})
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;const sd=$('#state-dialog');if(sd.open&&!sd.matches(':modal')){sd.close();e.preventDefault()}else if(dlg.open&&!dlg.matches(':modal')){dlg.close();e.preventDefault()}})
wide.addEventListener('change',()=>{if(dlg.open)openSkill()})
window.addEventListener('hashchange',update)
async function boot(){
 const data=await Promise.all(['kit.json','guias.json','mapas.json','estados-detalhes.json'].map(async p=>{const r=await fetch(p,{cache:'no-cache'});if(!r.ok)throw Error(p);return r.json()}));[classes,guides,maps]=data;statusUI=createStatePopovers(data[3],{esc,textMarkup});stateIndex=buildStateIndex(classes,maps.states,guides);classes.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));update()
}
boot().catch(e=>{$('#section').textContent='Não deu para abrir as fichas. Atualize esta página para tentar de novo.';console.error(e)})

