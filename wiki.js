import {mutationListIcon} from './mutation-list-icons.js?v=4'
import {bindSheetGesture,sheetHandle} from './sheet-gesture.js?v=1'
import {createStatePopovers} from './state-popovers.js?v=10'
import {mountMutation} from './mutation-map.js?v=13'
import {buildStateIndex} from './states-search.js?v=11'
import {initHeaderSearch} from './header-search.js?v=6'
import {initPersonalTools} from './personal-tools.js?v=3'
import {initGlossary,relatedMutations,relatedResourceMutations} from './glossary.js?v=3'
import {mountWorld,worldLeave,worldRoute,validWorldSection,worldTitle,worldSelected} from './world-shell.js?v=4'
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const fold=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
// Match HabilidadeData.texto_com_nivel and the Reverente's current secondary damage curve.
const fichaValor=(top,level,piso)=>{const first=Math.max(1,Math.round(top*piso));const base=Math.ceil(first-(top-first)/99);return Math.floor(base+((top-base)/100+0.000001)*level)};
const resolveFicha=s=>{const level=Math.max(1,Math.min(100,state.level||100));return String(s??'').replace(/\{nivel:(\d+)\}/g,(_,n)=>fichaValor(+n,level,0.08)).replace(/\{armadura_nivel:(\d+)\}/g,(_,n)=>fichaValor(+n,level,85/2560)).replaceAll('{biotoxina}',String(Math.floor(4+level*0.11))).replaceAll('{explosao_secundario}',String(Math.floor(1+0.170001*level)))};
const textMarkup=s=>esc(resolveFicha(s)).replace(/\[(\/?)(b|i|u|s)\]/gi,(_,close,tag)=>{
  const n={b:'strong',i:'em',u:'u',s:'s'}[tag.toLowerCase()];return '<'+close+n+'>'
}).replace(/\[(?:\/)?(?:color|font_size|center)(?:=[^\]]*)?\]/gi,'').replace(/\[br\]/gi,'<br>')
const tiers={visao:'Visão geral',kit:'Habilidades',mutacao:'Mutação',combos:'Combos'}
const tierShort={visao:'Visão',kit:'Kit',mutacao:'Mutação',combos:'Combos'}
const wide=matchMedia('(min-width: 841px)')
const targets={inimigo:'Inimigo',aliado:'Aliado',si:'Lançador',proprio:'Lançador',lancador:'Lançador',self:'Lançador',caster:'Lançador',alvo:'Alvo',invocacao:'Invocação'}
const tone={inimigo:'enemy',aliado:'ally',lancador:'self',si:'self',proprio:'self',self:'self',caster:'self'}
const person=(k,label)=>'<svg class="who who-'+k+'" viewBox="0 0 16 16" role="img" aria-label="'+label+'"><circle cx="8" cy="4.2" r="2.7"/><path d="M3.2 14.5v-3.6c0-2.2 1.8-3.8 4.8-3.8s4.8 1.6 4.8 3.8v3.6z"/></svg>'
const glyph={
 area:'<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 14.5 8 8 14.5 1.5 8z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>',
 linha:'<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m10 4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 alcance:'<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.4 1.8"/><path d="M8 4.5v7M4.5 8h7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 fixo:'<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="1.8" fill="currentColor"/></svg>',
 usos:'<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M2.5 2.2v3.3h3.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
const uiIcon=(f,label)=>'<img class="ui-ico" src="art/'+(['pa','pm','pe'].includes(f)?'attributes':'ui')+'/'+f+'.png" alt="'+label+'" title="'+label+'" width="18" height="18">'
const fichaOf=v=>v[8]&&typeof v[8]==='object'?v[8]:null
const directional=new Set(['linha','cone','cone_invertido','linha_transversal','retangulo'])
function areaGrid(a){
 const cells=a.celulas||[];if(!cells.length)return ''
 const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]),dir=directional.has(a.forma)
 const minX=Math.min(0,...xs)-(dir?1:0),maxX=Math.max(0,...xs),minY=Math.min(0,...ys),maxY=Math.max(0,...ys)
 const w=maxX-minX+1,h=maxY-minY+1,u=Math.max(9,Math.min(18,Math.floor(132/Math.max(w,h))))
 const hit=new Set(cells.filter(c=>!(c[0]===0&&c[1]===0&&a.centro_afetado===false)).map(c=>c.join()))
 let out=''
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
  const on=hit.has(x+','+y),center=x===0&&y===0
  out+='<rect x="'+((x-minX)*u+1)+'" y="'+((y-minY)*u+1)+'" width="'+(u-2)+'" height="'+(u-2)+'" rx="2" class="'+(on?'cell on':'cell')+(center?' center':'')+'"/>'
 }
 if(a.lancador){const cx=(0-minX)*u+u/2,cy=(0-minY)*u+u/2;out+='<text x="'+cx+'" y="'+cy+'" dominant-baseline="central" text-anchor="middle" font-size="'+(u*.82)+'" fill="currentColor">★</text>'}
 if(a.alvo&&(a.alvo[0]!==0||a.alvo[1]!==0)){const cx=(a.alvo[0]-minX)*u+u/2,cy=(a.alvo[1]-minY)*u+u/2;out+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(u*.28)+'" stroke="currentColor" stroke-width="1.5" fill="none"/>'}
 if(dir){const cy=(0-minY)*u+u/2,cx=(-1-minX)*u+u/2;out+='<path class="aim" d="M'+(cx-u*.28)+' '+cy+'h'+(u*.5)+'m-'+(u*.22)+' -'+(u*.22)+' '+(u*.22)+' '+(u*.22)+'-'+(u*.22)+' '+(u*.22)+'"/>'}
 return '<svg class="area-grid" viewBox="0 0 '+(w*u)+' '+(h*u)+'" width="'+(w*u)+'" height="'+(h*u)+'" role="img" aria-label="'+esc(a.nome||'Área')+'">'+out+'</svg>'
}
function fichaHead(h,v){
 const f=fichaOf(v),c=f?.custo??{},r=f?.alcance
 const cost=[c.pa?'<span class="stat-val pa">'+uiIcon('pa','PA')+'<b>'+c.pa+' PA</b></span>':'',c.pe?'<span class="stat-val pe">'+uiIcon('pe','PE')+'<b>'+c.pe+' PE</b></span>':'',c.pm?'<span class="stat-val pm">'+uiIcon('pm','PM')+'<b>'+c.pm+' PM</b></span>':''].filter(Boolean).join('')||'<span class="stat-val">'+textMarkup(v[0])+'</span>'
 const range=r?(r.min===r.max?String(r.max):r.min+'–'+r.max):esc(v[1])
 const tags=[]
 if(r){
  tags.push('<span class="tag">'+(r.modificavel?glyph.alcance+'Alcance modificável':glyph.fixo+'Alcance fixo')+'</span>')
  tags.push('<span class="tag">'+(r.linha_de_visao?uiIcon('linha-visao','')+'Linha de visão':uiIcon('sem-linha-visao','')+'Sem linha de visão')+'</span>')
  if(r.em_linha)tags.push('<span class="tag">'+glyph.linha+'Em linha</span>')
 }
 if(f?.recarga)tags.push('<span class="tag">'+uiIcon('recarga','')+'Recarga: '+f.recarga+' turno'+(f.recarga>1?'s':'')+'</span>')
 if(f?.usos_por_turno)tags.push('<span class="tag">'+glyph.usos+f.usos_por_turno+'× por turno</span>')
 if(f?.usos_por_alvo)tags.push('<span class="tag">'+glyph.usos+f.usos_por_alvo+'× por '+(v[4].some(r=>r.texto.includes('uso por inimigo'))?'inimigo':'alvo')+'</span>')
 const who=h.target==='self'?person('self','Em si mesmo'):h.target==='aliado'?person('ally','Em um aliado'):''
 const a=f?.area
 return '<div class="ficha-head"><dl class="ficha-stats"><div><dt>Custo</dt><dd>'+cost+(a?'<span class="mark" title="Habilidade em área">'+glyph.area+'</span>':who?'<span class="mark">'+who+'</span>':'')+'</dd></div><div><dt>Alcance</dt><dd><span class="stat-val"><b>'+range+'</b></span></dd></div></dl>'+

  (tags.length?'<div class="ficha-tags">'+tags.join('')+'</div>':'')+'</div>'
}
const element={brasa_perfurante:'Fogo',fenda_termica:'Fogo',peso_de_rocha:'Terra',crosta_viva:'Terra',vertente_partilhada:'Água',contracorrente:'Água',passo_etereo:'Ar',rajada_cortante:'Ar'}
const forms={hematurgo:[['','Estável'],['hematurgo_fluxo_crescente','Crescente'],['hematurgo_fluxo_sanguinario','Sanguinário']],fragmentado:[['','Forma base'],['fragmentado_primordial','Forma Primordial']]}
const routes={vigia:{i:'Mira Paciente',ii:'Patrulha Móvel'},corruptor:{i:'Epidemia',ii:'Campo Tóxico'}}
const state={level:100,filter:'all',query:'',tab:'efeitos',form:'',id:'',section:'',skill:'',resTab:0}; try{const l=Number(localStorage.getItem('brt-level'));if(l>=1&&l<=100)state.level=Math.round(l)}catch{}
const dlg=$('#skill-dialog')
const skillGesture=bindSheetGesture(dlg,{dragSelector:'.dialog-title',close:()=>dlg.close()})
let classes=[], guides={}, maps={}, states={}, current, mutationView=null, stateIndex=null, statusUI=null, headerSearch=null,worldEntries=[]
let blockClose=false,personal=null,glossary=null,visibleSkills=[],skillSequence=[],pendingSequence=null;
const localGet=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const localSet=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const prefs=localGet('brt-ux-prefs-v1',{});
function getPref(id){return prefs[id]||{}}
function savePref(){if(!state.id)return;prefs[state.id]={...getPref(state.id),filter:state.filter,query:state.query,resTab:state.resTab,treeMode:getPref(state.id).treeMode||'map'};localSet('brt-ux-prefs-v1',prefs)}
const glossaryButton=()=>'<button type="button" class="btn ux-glossary-btn" data-open-glossary aria-haspopup="dialog">Glossário</button>';
const pageTools=()=>'';
const favorite=(kind,cid,id='')=>personal?.favoriteMarkup(kind,cid,id)||'';
const compare=(cid,id)=>personal?.compareMarkup(cid,id)||'';
const pathNames={inata:'Inata',i:'Caminho I',ii:'Caminho II',hibrido:'Híbrida'};
const cardCost=(h,v)=>{const f=fichaOf(v),c=f?.custo||{},r=f?.alcance;return '<span class="spell-cost">'+textMarkup(v[0])+'</span><span class="spell-range" aria-label="Alcance '+esc(v[1])+'">'+glyph.alcance+esc(v[1])+'</span>'+(f?.area?'<span class="spell-flag" aria-label="Área">'+glyph.area+' Área</span>':'')+(r?.em_linha?'<span class="spell-flag" aria-label="Em linha">'+glyph.linha+' Linha</span>':'')+(f?.recarga?'<span class="spell-flag">Recarga '+f.recarga+'t</span>':'')+(element[h.id]?'<span class="spell-flag">'+element[h.id]+'</span>':'')+(h.group==='Invocação'?'<span class="spell-flag">Invocação</span>':'')};
const classRole=c=>{const i={corruptor:2,transmutador:1,fragmentado:0,reverente:2}[c.id]||0;return guides[c.id]?.tags?.[i]||c.role};
function pageMotion(){const el=$('#section');if(motionAllowed()&&el.animate&&el.dataset.ready==='1'){el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.75,.25,1)'})}el.dataset.ready='1'}

const route=(c,s='visao',h='')=>'#/'+c+'/'+s+(h?'/'+h:'')
const snapshot=(h,level=state.level)=>h.variants[h.levels[Math.max(1,Math.min(100,Math.round(level)))-1]]
const classById=id=>classes.find(c=>c.id===id)
const spellById=id=>current.skills.find(x=>x.id===id)
// Approved artwork replaces class display sprites where it is available.
const classSplashes={
  corruptor:[756,1344],encantador:[756,1344],especialista:[756,1344],fragmentado:[756,1344],hematurgo:[756,1344],luminar:[756,1344],manipulador:[756,1344],predador:[756,1344],reverente:[756,1344],transmutador:[756,1344],vigia:[756,1344]
};
function classArtwork(c,form='',describe=false,fullCard=false){
 const splash=!form&&classSplashes[c.id],src=form?'art/'+form+'.png':splash?'art/splash/'+c.id+((describe||fullCard)?'.jpg':'-thumb.jpg'):c.art;
 const [w,h]=splash?((describe||fullCard)?splash:[192,Math.round(192*splash[1]/splash[0])]):[384,416];
 const alt=describe?c.name+(splash?' — splash art':' na guarda de combate'):'';
 return '<img '+(splash?'class="class-splash" data-sprite-fallback="'+esc(c.art)+'" ':'')+'src="'+esc(src)+'" alt="'+esc(alt)+'" width="'+w+'" height="'+h+'" decoding="async">';
}
document.addEventListener('error',event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement)||!img.dataset.spriteFallback)return;
 const fallback=img.dataset.spriteFallback;
 delete img.dataset.spriteFallback;
 img.classList.remove('class-splash');
 img.closest('.hero-visual')?.classList.remove('has-splash');
 img.width=384;img.height=416;
 if(img.alt)img.alt=img.alt.replace(' — splash art',' na guarda de combate');
 img.src=fallback;
},true);
function grid(){
 const total=classes.reduce((n,c)=>n+c.skills.length,0);$('#roster-kpi').textContent=classes.length+' classes · '+total+' habilidades';
 $('#classes').innerHTML=classes.map(c=>'<a href="'+route(c.id,'kit')+'" style="--tile:'+guides[c.id].accent+'">'+classArtwork(c,'',false,true)+'<span>'+esc(c.name)+'</span><small class="roster-role">'+esc(classRole(c))+'</small></a>').join('');
 updateClassTrigger(current);
}
function goTop(){window.scrollTo({top:0,behavior:'instant'})}
history.scrollRestoration='manual';
const positions=new Map(Object.entries(localGet('brt-positions-v1',{})));let lastHash='',skillOrigin='',closingSkill=false;
// Ao abrir a Wiki, a lista de classes começa do topo, não no rodapé da visita anterior.
positions.delete('#/classes');
function rememberScroll(){if(lastHash&&!state.skill){positions.set(lastHash,window.scrollY);localSet('brt-positions-v1',Object.fromEntries([...positions].slice(-80)))}}
function restoreScroll(hash){const y=positions.get(hash)??0;requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'}))}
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
 const g=guides[current.id],f=forms[current.id];
 const formsMarkup=f?'<select aria-label="Forma da classe" class="form-select">'+f.map(([id,n])=>'<option value="'+esc(id)+'"'+(state.form===id?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':'';
 $('#class-hero').innerHTML='<div class="hero-copy"><div class="ux-hero-title"><div><p class="eyebrow">Visão geral</p><h2 id="class-name">'+esc(current.name)+'</h2></div>'+favorite('class',current.id)+'</div><p class="role">'+esc(current.role||classRole(current))+'</p><div class="tags">'+g.tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div></div><div class="hero-visual'+(!state.form&&classSplashes[current.id]?' has-splash':'')+'">'+classArtwork(current,state.form,true)+formsMarkup+'</div><div class="ux-hero-meter">'+meter()+'</div>';
 $('#class-hero .form-select')?.addEventListener('change',e=>{state.form=e.target.value;$('#class-hero img').src=state.form?'art/'+state.form+'.png':current.art});
}
// Original vector affordances: kept separate from gameplay and state icon assets.
const navIcons={
 worldhome:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 worldbeast:'<path d="m7 5-3-2 1 7-2 4 4 6h10l4-6-2-4 1-7-3 2M7 12h2m6 0h2m-6 5h2"/>',
 worldmode:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4 4-2z"/>',
 worldgenome:'<path d="M6 3c0 5 12 6 12 11s-4 7-6 7M18 3c0 5-12 6-12 11s4 7 6 7M8 7h8M8 17h8M8 12h8"/>',
 visao:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M10 10v9"/>',
 kit:'<path d="m12 2-8 12h7l-1 8 10-13h-8z"/>',
 mutacao:'<circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m11 7.5-4 9M13 7.5l4 9M9 19h6"/>',
 combos:'<path d="M5 4v16M5 5h9l4 4-4 4H5M5 17h13m-3-3 3 3-3 3"/>'
}
const navIcon=k=>'<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">'+navIcons[k]+'</svg>'

/* Motion in the functional glass layer only. Never animate blur or paint the
   underlying data pages; the indicator uses FLIP and the light follows a single
   touched/hovered control at most once per animation frame. */
const motionReduced=matchMedia('(prefers-reduced-motion: reduce)');
const transparencyReduced=matchMedia('(prefers-reduced-transparency: reduce)');
const contrastIncreased=matchMedia('(prefers-contrast: more)');
const motionAllowed=()=>!motionReduced.matches;
const lightAllowed=()=>!transparencyReduced.matches&&!contrastIncreased.matches;
let indicatorAnimation=null,indicatorTarget='';
function positionTabIndicator(animate=false){
 const bar=$('#tabs'),indicator=bar.querySelector('.tab-indicator'),active=bar.querySelector('a[aria-current]');
 if(!indicator||!active||bar.hidden)return;
 const b=bar.getBoundingClientRect(),a=active.getBoundingClientRect();
 if(!b.width||!a.width)return;
 const x=a.left-b.left-bar.clientLeft,y=a.top-b.top-bar.clientTop,w=a.width,h=a.height;
 const target=[x,y,w,h].map(v=>Math.round(v*10)/10).join('/');
 if(target===indicatorTarget&&!indicator.hidden)return;
 const prev=indicator.hidden?null:indicator.getBoundingClientRect();
 indicatorAnimation?.cancel();indicatorAnimation=null;
 indicator.style.width=w+'px';indicator.style.height=h+'px';
 const end='translate3d('+x+'px,'+y+'px,0)';
 indicator.style.transform=end;indicator.hidden=false;indicatorTarget=target;
 if(animate&&prev?.width&&motionAllowed()&&lightAllowed()&&typeof indicator.animate==='function'){
  const oldX=prev.left-b.left-bar.clientLeft,oldY=prev.top-b.top-bar.clientTop;
  indicatorAnimation=indicator.animate([{transform:'translate3d('+oldX+'px,'+oldY+'px,0) scale('+prev.width/w+','+prev.height/h+')'}, {transform:end}],{duration:360,easing:'cubic-bezier(.19,.8,.22,1)'});
 }
}
const tabSizeObserver=new ResizeObserver(()=>positionTabIndicator());
tabSizeObserver.observe($('#tabs'));
// Android amplia o texto sem mudar a largura da tela; media queries não percebem.
const fitText=()=>document.documentElement.classList.toggle('big-text',innerWidth/parseFloat(getComputedStyle(document.documentElement).fontSize)<19);
addEventListener('resize',fitText);
// O nome no topo só aparece quando o título da página já saiu da tela, para não repetir.
const dupTitle=()=>{const h=document.querySelector('.world-home h1,.saved-header h1,.roster:not([hidden]) .roster-title h1');$('#header-context').classList.toggle('is-redundant',!!h&&h.getBoundingClientRect().bottom>60)};
addEventListener('scroll',dupTitle,{passive:true});addEventListener('hashchange',()=>requestAnimationFrame(dupTitle));
new MutationObserver(dupTitle).observe($('#section'),{childList:true});requestAnimationFrame(dupTitle);document.addEventListener('visibilitychange',fitText);fitText();
function renderTabs(entries,active){
 const bar=$('#tabs');
 let indicator=bar.querySelector('.tab-indicator');
 if(!indicator){indicator=document.createElement('span');indicator.className='tab-indicator';indicator.hidden=true;indicator.setAttribute('aria-hidden','true');bar.prepend(indicator);indicatorTarget='';}
 const oldLinks=new Map([...bar.querySelectorAll('a')].map(a=>[a.dataset.tab,a]));
 for(const [k,label,short,iconKey,href] of entries){
  let a=oldLinks.get(k);if(!a){a=document.createElement('a');a.dataset.tab=k;a.innerHTML=navIcon(iconKey)+'<span class="tab-long">'+label+'</span><span class="tab-short" aria-hidden="true">'+short+'</span>';}
  oldLinks.delete(k);a.href=href;if(active===k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  const i=entries.findIndex(e=>e[0]===k)+1;
  if(a.parentNode!==bar)bar.append(a);else if(a!==bar.children[i])bar.insertBefore(a,bar.children[i]||null);
 }
 for(const a of oldLinks.values())a.remove();
 requestAnimationFrame(()=>positionTabIndicator(true));
}
function tabbar(){ $('#tabs').setAttribute('aria-label','Áreas da classe');renderTabs(Object.entries(tiers).map(([k,v])=>[k,v,tierShort[k],k,route(current.id,k)]),state.section); }
function worldTabs(section){
 $('#tabs').setAttribute('aria-label','Conteúdo do jogo');
 renderTabs([['world-inicio','Jogo','Jogo','worldhome',worldRoute()],['world-bestiario','Bestiário','Monstros','worldbeast',worldRoute('bestiario')],['world-modos','Modos de jogo','Modos','worldmode',worldRoute('modos')],['world-genomas','Genomas','Genomas','worldgenome',worldRoute('genomas')]],'world-'+worldSelected(section));
}
// A barra inferior volta à última tela vista em cada área; tocar na área atual vai ao início dela.
const dockLinks=[...document.querySelectorAll('#wiki-destinations a[data-destination]')];
const dockRoot=Object.fromEntries(dockLinks.map(a=>[a.dataset.destination,a.getAttribute('href')])),dockLast={};
function dockRoute(where){
 const hash=location.hash||dockRoot[where];
 if(where!=='classes')return hash;
 const [cid,area]=hash.replace(/^#\/?/,'').split('/');
 return !cid||cid==='classes'?dockRoot.classes:'#/'+cid+'/'+(area||'kit');
}
$('#wiki-destinations').addEventListener('click',e=>{
 const a=e.target.closest('a[data-destination][aria-current]');if(!a)return;
 positions.delete(a.getAttribute('href'));if(a.hash===location.hash){e.preventDefault();goTop()}
});
function destinations(where){
 const nav=$('#wiki-destinations');nav.hidden=false;
 if(where in dockRoot){dockLast[where]=dockRoute(where);for(const a of dockLinks){const d=a.dataset.destination;a.setAttribute('href',d===where?dockRoot[d]:dockLast[d]||dockRoot[d])}}
 for(const a of nav.querySelectorAll('a')){if(a.dataset.destination===where)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
}
// Directional light spot: one tiny radial paint per frame, no dynamic blur,
// no animation loop while idle and no dependence on a GPU shader.
const glassControls='.personal-action,.personal-icon,.level-presets .btn,.header-row,.class-trigger,.draft-link,.tabbar a,.map-buttons .btn,.mutation-modes button,.dialog-tabs button,.dialog-title .close,.state-popup-close,.map-close,.class-picker-close,.class-picker-all,.class-option';
let lit=null,lightFrame=0,lightPoint=null,lightRelease=0;
function clearGlassLight(){if(lit)lit.classList.remove('glass-lit');lit=null;lightPoint=null;cancelAnimationFrame(lightFrame);lightFrame=0;clearTimeout(lightRelease);}
function updateGlassLight(e){
 if(!lightAllowed())return;
 const target=e.target.closest?.(glassControls);if(!target){clearGlassLight();return;}
 if(target!==lit){clearGlassLight();lit=target;lit.classList.add('glass-lit')}
 lightPoint={x:e.clientX,y:e.clientY};
 if(lightFrame)return;
 lightFrame=requestAnimationFrame(()=>{
  lightFrame=0;if(!lit||!lightPoint)return;const r=lit.getBoundingClientRect();
  lit.style.setProperty('--light-x',Math.max(0,Math.min(r.width,lightPoint.x-r.left))+'px');
  lit.style.setProperty('--light-y',Math.max(0,Math.min(r.height,lightPoint.y-r.top))+'px');
 });
}
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)updateGlassLight(e)},{passive:true});
document.addEventListener('pointerdown',updateGlassLight,{passive:true});
document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){clearTimeout(lightRelease);lightRelease=setTimeout(clearGlassLight,180)}},{passive:true});
document.addEventListener('pointercancel',clearGlassLight,{passive:true});
document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&lit&&!lit.contains(e.relatedTarget)&&!e.relatedTarget?.closest?.(glassControls))clearGlassLight()},{passive:true});
transparencyReduced.addEventListener('change',clearGlassLight);contrastIncreased.addEventListener('change',clearGlassLight);

/* Custom class chooser. Native dialog provides a focus trap; a history entry
   at the same URL lets Android/browser Back dismiss the sheet without changing
   the class or search route. Selecting a different class replaces that entry. */
const picker=$('#class-picker'),classTrigger=$('#class-trigger'),pickerGrid=$('#class-picker-grid');
// Measure the complete sticky stack, not a guessed viewport offset. This also
// accounts for Android/iOS safe areas and larger user text settings.
const navHeader=$('.site-header'),navDock=$('.global-dock');
const dockAnchor=document.createComment('mobile navigation position');
navDock.before(dockAnchor);
function placeDesktopNavigation(){
 if(wide.matches){if(navDock.parentElement!==$('.header-row'))$('.header-row').append(navDock)}
 else if(navDock.previousSibling!==dockAnchor)dockAnchor.after(navDock)
}
placeDesktopNavigation();
wide.addEventListener('change',placeDesktopNavigation);

function syncNavInsets(){
 const root=document.documentElement;
 root.style.setProperty('--nav-header-height',Math.ceil(navHeader.getBoundingClientRect().height)+'px');
 root.style.setProperty('--nav-dock-inset',(wide.matches?0:Math.ceil(navDock.getBoundingClientRect().height+Math.max(0,innerHeight-navDock.getBoundingClientRect().bottom)))+'px');
}
if('ResizeObserver' in window){const observer=new ResizeObserver(syncNavInsets);observer.observe(navHeader);observer.observe(navDock)}
window.addEventListener('resize',syncNavInsets,{passive:true});syncNavInsets();

const pickerGesture=bindSheetGesture(picker,{dragSelector:'.class-picker-head',close:()=>dismissPicker()});
const chooserMarker='brtClassPicker';
const gridGlyph='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';
const checkGlyph='<svg class="class-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12 4 4 8-8"/></svg>';
function updateClassTrigger(c){
 const header=$('.site-header'),context=$('#header-context');
 header.classList.toggle('has-class',!!c);
 classTrigger.hidden=!c;context.hidden=!!c;context.textContent=c?.name||'Classes';
 const portrait=classTrigger.querySelector('.trigger-visual');
 portrait.innerHTML=c?classArtwork(c):gridGlyph;
 classTrigger.querySelector('.trigger-name').textContent=c?.name||'Classes';
 classTrigger.setAttribute('aria-label',c?'Escolher classe: '+c.name:'Escolher classe');
 classTrigger.style.setProperty('--tile',c?guides[c.id].accent:'var(--brand-hi)');
}
function fillPicker(){
 pickerGrid.innerHTML=classes.map(c=>{
  const active=c.id===state.id;
  return '<button type="button" class="class-option" data-class-id="'+esc(c.id)+'" style="--tile:'+guides[c.id].accent+'"'+(active?' aria-current="true"':'')+'><span class="class-option-art">'+classArtwork(c,'',false,true)+'</span><span class="class-option-name">'+esc(c.name)+'</span>'+(active?checkGlyph:'')+'</button>';
 }).join('');
}
let pickerOrigin=null;
function showPicker(pushEntry=true){
 if(picker.open||!classes.length)return;
 pickerOrigin={hash:location.hash,y:window.scrollY};
 pickerGesture.reset();fillPicker();
 if(pushEntry&&!history.state?.[chooserMarker])history.pushState({...history.state,[chooserMarker]:true},'',location.href);
 picker.showModal();
 document.documentElement.classList.add('class-picker-open');
 classTrigger.setAttribute('aria-expanded','true');
 pickerGrid.scrollTop=0;
 const first=pickerGrid.querySelector('[aria-current=true]')||pickerGrid.querySelector('button');
 // The visible close target is the initial focus; selected art remains visible.
 picker.querySelector(wide.matches?'.class-picker-close':'.sheet-gesture-handle').focus({preventScroll:true});
 if(first){const a=first.getBoundingClientRect(),g=pickerGrid.getBoundingClientRect();if(a.bottom>g.bottom)pickerGrid.scrollTop+=a.bottom-g.bottom+5;else if(a.top<g.top)pickerGrid.scrollTop-=g.top-a.top+5}
}
let pickerClosing=false;
function hidePicker(restore=true){
 if(!picker.open)return;
 picker.close();
 document.documentElement.classList.remove('class-picker-open');
 if(pickerOrigin?.hash===location.hash)window.scrollTo({top:pickerOrigin.y,behavior:'instant'});pickerOrigin=null;
 classTrigger.setAttribute('aria-expanded','false');
 if(restore)classTrigger.focus({preventScroll:true});
 clearGlassLight();
}
function dismissPicker(){
 if(pickerClosing)return;
 pickerClosing=true;hidePicker();
 if(history.state?.[chooserMarker])history.back();else pickerClosing=false;
}
function choosePicker(id){
 if(pickerClosing)return;
 const c=classById(id);
 const next=c&&Object.hasOwn(tiers,state.section)?state.section:'kit';
 const dest=c?route(c.id,next):'#/classes';
 // Clicking the already selected class is a dismissal, not a new navigation.
 if(dest===location.hash||(c&&c.id===state.id)){dismissPicker();return}
 const hadEntry=history.state?.[chooserMarker];
 hidePicker(false);
 if(hadEntry)history.replaceState(null,'',dest);else history.pushState(null,'',dest);
 update();if(!classTrigger.hidden)classTrigger.focus({preventScroll:true});else $('#wiki-destinations [data-destination="classes"]')?.focus({preventScroll:true});
}
classTrigger.addEventListener('click',()=>showPicker());
picker.addEventListener('cancel',e=>{e.preventDefault();dismissPicker()});
picker.addEventListener('click',e=>{
 const choice=e.target.closest('[data-class-id]');
 if(choice){choosePicker(choice.dataset.classId);return}
 if(e.target.closest('.class-picker-all')){choosePicker('');return}
 if(e.target.closest('.class-picker-world')){
  const dest=worldRoute();if(dest===location.hash){dismissPicker();return}
  const had=history.state?.[chooserMarker];hidePicker(false);if(had)history.replaceState(null,'',dest);else history.pushState(null,'',dest);update();if(!classTrigger.hidden)classTrigger.focus({preventScroll:true});else $('#wiki-destinations [data-destination="classes"]')?.focus({preventScroll:true});return
 }
 if(e.target.closest('.class-picker-close')||e.target===picker)dismissPicker();
});
window.addEventListener('popstate',()=>{
 pickerClosing=false;
 if(history.state?.[chooserMarker])showPicker(false);else hidePicker();
});
window.addEventListener('hashchange',()=>{if(picker.open&&!history.state?.[chooserMarker])hidePicker(false)});


function markOpenSkill(){for(const a of document.querySelectorAll('#spell-grid .spell')){if(a.dataset.skill===state.skill&&dlg.open)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}}
function openSkill(){
 const modal=!wide.matches
 if(dlg.open&&dlg.matches(':modal')!==modal){blockClose=true;dlg.close();blockClose=false}
 if(!dlg.open){skillGesture.reset();modal?dlg.showModal():dlg.show();dlg.querySelector(modal?'.sheet-gesture-handle':'.close')?.focus({preventScroll:true,focusVisible:false})}
 document.body.classList.toggle('panel-open',!modal)
 markOpenSkill()
}
function overview(){
 let content=resolveFicha(current.resourceText).split(/\n+/).map(s=>s.trim().replace(/^[- ]+/, '')).filter(Boolean)
 if(current.id==='vigia') content.push('Com uma página de Mutação aplicada, as condições da Salva mudam. Veja os dois caminhos na aba Mutação.')
 return '<div id="resource-overview">'+(resourceCard()||'')+'</div>'+pageTools()+'<section class="panel how-to-play"><h2>Como jogar</h2><p class="lead">'+esc(guides[current.id].lead)+'</p><ol class="play-list">'+guides[current.id].play.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol><div class="ux-related"><a class="action" href="'+route(current.id,'kit')+'">Ver habilidades</a><a class="action" href="'+route(current.id,'combos')+'">Ver combos</a></div></section><details class="panel ux-disclosure" id="resource-original"><summary>Descrição completa de '+esc(current.resource)+'</summary><ul class="resource-list">'+content.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul></details>'+reactions()
}
function reactions(){
 const r=guides[current.id].reactions;if(!r)return ''
 const table='<div class="table-scroll"><table><caption>Vestígio presente × elemento do novo golpe</caption><thead><tr><th scope="col">Vestígio</th>'+r.elements.map(e=>'<th scope="col">'+esc(e)+'</th>').join('')+'</tr></thead><tbody>'+r.elements.map((from,i)=>'<tr><th scope="row">'+esc(from)+'</th>'+r.elements.map((e,j)=>'<td>'+esc(r.detail.find(x=>x.offset===(j-i+4)%4).name)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 return '<section class="panel reactions"><h2 id="reaction-elementais">Reações elementais</h2>'+table+'<dl>'+r.detail.map(v=>'<dt id="reaction-'+fold(v.name).replace(/[^a-z0-9]+/g,'_')+'">'+esc(v.name)+'</dt><dd>'+esc(v.description)+(v.augment?' '+esc(v.augment):'')+(v.node?' <a href="'+route(current.id,'mutacao',v.node)+'">Ver nó de Mutação</a>':'')+'</dd>').join('')+'</dl><p class="soft">'+esc(r.fluency)+'</p></section>'
}
function icon(h,cls='icon'){const src=h.path?mutationListIcon(current?.id,h):h.icon;return src?'<img width="50" height="50" decoding="async" src="'+esc(src)+'" alt="">':'<span class="'+cls+'" aria-hidden="true">◇</span>'}
function linkSkills(t){
 const names=[...current.skills].sort((x,y)=>y.name.length-x.name.length)
 const re=new RegExp('('+names.map(h=>esc(h.name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','g')
 return t.replace(re,m=>{const h=names.find(x=>esc(x.name)===m);return '<a class="res-skill" href="'+route(current.id,'kit',h.id)+'">'+m+'</a>'})
}
function resourceCard(){
 const r=guides[current.id].recurso;if(!r?.blocos?.length)return ''
 const i=Math.min(state.resTab||0,r.blocos.length-1),b=r.blocos[i]
 const rows=b.linhas.map(l=>'<li class="res-row"'+(l.indent?' data-indent="true"':'')+'>'+(l.indent?'<span class="res-nest" aria-hidden="true">↳</span>':'')+'<span class="text">'+linkSkills(esc(resolveFicha(l.texto)))+'</span></li>').join('')
 const terms=(r.termos||[]).filter(t=>states[t])
 return '<section class="panel res-card" aria-labelledby="res-title"><p class="eyebrow">Como funciona</p><h3 id="res-title">'+esc(current.resource)+'</h3>'+(r.resumo?'<p class="res-lead">'+esc(r.resumo)+'</p>':'')+'<div class="res-tabs" role="tablist" aria-label="Partes do recurso">'+r.blocos.map((x,j)=>'<button type="button" role="tab" id="res-tab-'+j+'" aria-controls="res-panel" aria-selected="'+(j===i)+'" tabindex="'+(j===i?0:-1)+'" data-res="'+j+'">'+esc(x.titulo)+'</button>').join('')+'</div><div class="res-panel" id="res-panel" role="tabpanel" aria-labelledby="res-tab-'+i+'"><ul class="res-rows">'+rows+'</ul></div>'+(terms.length?'<div class="res-terms"><span>Termos citados</span>'+terms.map(t=>'<button type="button" class="state-ref res-term" data-state="'+esc(t)+'" aria-haspopup="dialog" aria-controls="state-dialog" aria-expanded="false">'+esc(states[t].name)+'</button>').join('')+'</div>':'')+'</section>'
}
function paintResource(){const el=$('.res-card');if(!el)return;el.outerHTML=resourceCard();statusUI?.decorate($('.res-card'),'.res-row .text')}
function kit(){
 if(state.filter==='Invocação'&&!current.skills.some(x=>x.group===state.filter))state.filter='all'
 if(current.id!=='reverente'&&Object.values(element).includes(state.filter))state.filter='all'
 return '<div class="workspace-heading"><h2>Habilidades</h2><div class="ux-heading-actions">'+(personal?.compareOpenMarkup()||'')+'</div></div><div class="org-kit-tools"><label class="skill-search"><span class="sr-only">Filtrar habilidades</span><input id="search" type="search" placeholder="Filtrar habilidades" value="'+esc(state.query)+'"></label><details class="org-level-control"><summary aria-label="Nível das fichas"><span>Nível <b data-level-label>'+state.level+'</b></span><span aria-hidden="true">⌄</span></summary><div class="org-level-panel"><label>Escolher nível <input class="level" type="number" inputmode="numeric" min="1" max="100" step="1" id="level" value="'+state.level+'"></label><div class="level-presets" aria-label="Níveis rápidos">'+[1,50,100].map(n=>'<button type="button" class="btn" data-level-preset="'+n+'" aria-pressed="'+(n===state.level)+'">'+n+'</button>').join('')+'</div><button type="button" class="btn org-level-done" data-close-level>Concluir</button></div></details></div><div class="pillset" id="filters" aria-label="Filtrar habilidades"></div><p id="count" class="soft org-kit-count" role="status"></p><div class="spell-grid" id="spell-grid"></div>'+ (guides[current.id].reactions?'<p><a class="action" href="'+route(current.id,'visao','elementais')+'">Consultar as reações elementais</a></p>':'')+'<p class="soft kit-footnote">Fichas base. O nível altera os valores exibidos, não a disponibilidade da habilidade. Consulte Mutação para os aprimoramentos.</p>'
}
function layoutKit(){if(!$('#spell-grid'))return
 const filters=[['all','Todas'],['Ativas','Ativas'],...(current.skills.some(x=>x.group==='Invocação')?[['Invocação','Invocações']]:[]),...(current.id==='reverente'?['Água','Terra','Fogo','Ar'].map(x=>[x,x]):[])]
 $('#filters').hidden=filters.length===2;$('#filters').innerHTML=filters.map(([id,name])=>'<button type="button" data-filter="'+esc(id)+'" aria-pressed="'+(id===state.filter)+'">'+esc(name)+'</button>').join('')
 const q=wide.matches?[]:fold(state.query.trim()).split(/\s+/).filter(Boolean)
 const list=current.skills.filter(h=>{const v=snapshot(h);const text=fold(h.name+' '+h.type+' '+v[2].map(x=>x.texto).join(' ')+' '+v[4].map(x=>x.texto).join(' '));return (wide.matches||state.filter==='all'||state.filter===h.group||state.filter===element[h.id])&&q.every(t=>text.includes(t))})
 visibleSkills=list.map(h=>h.id)
 $('#count').textContent=list.length+' '+(list.length===1?'habilidade':'habilidades')
 $('#spell-grid').innerHTML=list.length?list.map(h=>{const v=snapshot(h);return '<article class="ux-spell-row"><a class="spell" data-skill="'+esc(h.id)+'" href="'+route(current.id,'kit',h.id)+'">'+icon(h)+'<span><b>'+esc(h.name)+'</b><small class="ux-spell-stats">'+cardCost(h,v)+'</small></span><span class="org-row-chevron" aria-hidden="true">›</span></a></article>'}).join(''):'<div class="panel empty-kit"><p>Nenhuma habilidade para esse filtro.</p><button type="button" class="btn" data-clear-kit>Limpar filtros</button></div>'
 markOpenSkill();savePref()
}

function tree(){
 if(!current.tree.length)return '<div class="workspace-heading"><div><h2>Mutação</h2></div></div>'+pageTools()+'<section class="panel ux-pending-tree"><h3>Árvore em desenvolvimento</h3><p>As mutações desta classe ainda não estão disponíveis na wiki. Consulte as habilidades base enquanto isso.</p><a class="action" href="'+route(current.id,'kit')+'">Ver habilidades</a></section>';
 return '<div class="workspace-heading"><div><h2>Mutação</h2></div><div class="pillset mutation-modes" aria-label="Visualização de mutações"><button type="button" data-tree-mode="map" aria-pressed="true">Mapa</button><button type="button" data-tree-mode="list" aria-pressed="false">Lista</button></div></div><p class="lede compact" id="tree-help">Selecione um ícone ou alterne para a lista. Use o zoom para ver detalhes.</p>'+pageTools()+'<label class="ux-tree-filter">Localizar mutação<input type="search" id="tree-query" placeholder="Nome ou efeito" autocomplete="off"></label><section class="native-map" aria-label="Mapa circular de Mutação"><div class="map-toolbar"><strong>Rede de passivas</strong><div class="map-buttons"><button type="button" class="btn" data-zoom="out" aria-label="Afastar">−</button><output class="zoom-scale" aria-live="polite">100%</output><button type="button" class="btn" data-zoom="in" aria-label="Aproximar">+</button><button type="button" class="btn" data-zoom="fit">Centralizar</button><button type="button" class="btn map-full-btn" data-zoom="full" aria-pressed="false" aria-label="Tela cheia" title="Tela cheia"><svg class="ico-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><svg class="ico-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg></button></div></div><div class="map-stage" tabindex="0" aria-label="Mapa de passivas; setas movem, + e − mudam o zoom"><div class="map-plane"></div></div><div class="map-inspector-empty"><strong>Descrição da mutação</strong><p>Selecione um nó para consultar seus efeitos e requisitos.</p></div><aside class="map-passive" id="map-passive" aria-labelledby="map-passive-title" hidden></aside></section><section id="mutation-list" hidden><p id="tree-empty" class="panel" role="status" hidden>Nenhuma mutação para esse termo.</p>'+mutationList()+'</section>'
}

function mutationList(){
 const names={inata:'Inata',i:'Caminho I',ii:'Caminho II',hibrido:'Nós híbridos'};
 return Object.entries(names).map(([key,label])=>'<section class="mutation-group"><h3>'+label+'</h3>'+current.tree.filter(n=>n.path===key).sort((a,b)=>a.rank-b.rank).map(n=>{
 const deps=(n.requires??[]).map(id=>current.tree.find(x=>x.id===id)?.name).filter(Boolean);const alt=(n.replaces??[]).map(id=>current.tree.find(x=>x.id===id)?.name).filter(Boolean);const bonus=[n.bonusPA?'+'+n.bonusPA+' PA':'',n.bonusPM?'+'+n.bonusPM+' PM':''].filter(Boolean);
 return '<details class="mutation-row" data-node-id="'+esc(n.id)+'"><summary>'+icon(n)+'<span><b>'+esc(n.name)+'</b><small>'+(n.path==='inata'?'Sem custo':'Nível '+n.level+' · '+n.cost+' ponto(s)')+'</small></span><span class="disclosure-chevron" aria-hidden="true">⌄</span></summary><div class="mutation-detail"><p>'+textMarkup(n.effect).replace(/\n/g,'<br>')+'</p>'+(n.area?'<figure class="ficha-area map-area">'+areaGrid(n.area)+'<figcaption>'+esc(n.area.nome)+'</figcaption></figure>':'')+(deps.length?'<p class="soft">Requer: '+esc(deps.join(n.any?' ou ':', '))+'</p>':'')+(alt.length?'<p class="soft">Alternativa a: '+esc(alt.join(' ou '))+'</p>':'')+(bonus.length?'<p class="soft">Bônus da rota: '+esc(bonus.join(' · '))+'</p>':'')+'<div class="ux-related">'+favorite('mutation',current.id,n.id)+'<button class="btn" type="button" data-show-node="'+esc(n.id)+'">Localizar no mapa</button></div></div></details>'}).join('')+'</section>').join('')
}
function setTreeMode(mode,{persist=true}={}){
 if(!$('.native-map'))return;const list=mode==='list';$('.native-map').hidden=list;$('#mutation-list').hidden=!list;$('#tree-help').textContent=list?'Expanda um nó para consultar seus efeitos e requisitos.':'Selecione um ícone ou amplie para ver detalhes.';
 for(const b of document.querySelectorAll('[data-tree-mode]'))b.setAttribute('aria-pressed',String(b.dataset.treeMode===mode));
 if(persist){prefs[current.id]={...getPref(current.id),treeMode:mode};localSet('brt-ux-prefs-v1',prefs)}
 if(!list)window.dispatchEvent(new Event('resize'));
}
function filterTree(value){const q=fold(value.trim());if(q)setTreeMode('list',{persist:false});else setTreeMode(getPref(current.id).treeMode||'map',{persist:false});
 for(const row of document.querySelectorAll('.mutation-row'))row.hidden=!!q&&!fold(row.textContent).includes(q);
 for(const group of document.querySelectorAll('.mutation-group'))group.hidden=![...group.querySelectorAll('.mutation-row')].some(x=>!x.hidden);$('#tree-empty').hidden=[...document.querySelectorAll('.mutation-row')].some(x=>!x.hidden);
}
function combos(){
 return '<div class="workspace-heading"><h2>Combos</h2></div>'+pageTools()+'<p class="lede">Exemplos de jogo, não rota obrigatória. A sequência pode passar por mais de um turno; confira as condições.</p><div class="combo-grid">'+guides[current.id].combos.map(([name,ids,note])=>'<article class="combo ux-combo"><h3>'+esc(name)+'</h3><ol class="ux-combo-sequence">'+ids.map((id,i)=>{const h=spellById(id);return '<li><a href="'+route(current.id,'combos',id)+'"><span class="ux-step-number">'+(i+1)+'</span>'+(h?icon(h):'')+'<span><b>'+esc(h?.name??id)+'</b><small>'+(h?cardCost(h,snapshot(h)):'')+'</small></span><span aria-hidden="true">›</span></a></li>'}).join('')+'</ol><div class="ux-combo-result"><h4>Condições e resultado</h4><p>'+esc(note)+'</p></div><small>Nível '+state.level+' · custos por ação, não por turno.</small></article>').join('')+'</div>'
}

function skillArea(v){const a=fichaOf(v)?.area;if(!a)return '';return '<details class="ux-area-disclosure" open><summary>Área · '+esc(v[2].find(x=>x.area)?.area||a.nome)+'</summary><figure class="ficha-area">'+areaGrid(a)+'<figcaption>'+esc(a.nome)+'</figcaption></figure></details>'}
function listRows(rows){return rows.length?'<ul class="rows">'+rows.map(x=>{const k=tone[x.alvo];return '<li class="effect-row" data-target="'+esc(x.alvo)+'" data-indent="'+(x.indent===true||x.recuo>0)+'"><span class="target">'+(x.indent===true||x.recuo>0?'<span class="nest" aria-hidden="true">↳</span>':'')+(k?person(k,targets[x.alvo]??''):'')+'</span><span class="text">'+textMarkup(x.texto)+'</span>'+(x.area?'<span class="row-area" title="'+esc(x.area)+'" role="img" aria-label="Área: '+esc(x.area)+'">'+glyph.area+'</span>':'')+'</li>'}).join('')+'</ul>':'<p class="soft">Nenhuma condição adicional registrada na ficha.</p>'}
// O kit continua exibindo as fichas base; os efeitos condicionados à árvore do Luminar
// são consultados da mesma fonte que os nós, sem duplicar regras ou números.
function classMutations(h){
 if(state.tab==='condicoes')return '';
 const nodes=relatedMutations(current,h),resourceNodes=relatedResourceMutations(current,h).filter(n=>!nodes.some(x=>x.id===n.id));
 const markup=(nodes,title)=>nodes.length?'<section class="ux-mutation-related"><h3>'+title+'</h3>'+nodes.map(n=>'<details class="ux-mutation-link"><summary>'+icon(n)+'<span><strong>'+esc(n.name)+'</strong><small>'+esc(pathNames[n.path]||'Mutação')+'</small></span><span aria-hidden="true">⌄</span></summary><div>'+listRows(n.effect.split('\n').map(line=>({alvo:'neutro',texto:line.replace(/^•\s*/,''),indent:line.startsWith('•')})))+(n.area?.habilidade===h.id?'<figure class="ficha-area">'+areaGrid(n.area)+'<figcaption>'+esc(n.area.nome)+'</figcaption></figure>':'')+'<a class="btn ux-node-link" href="'+route(current.id,'mutacao',n.id)+'">Ver na árvore</a></div></details>').join('')+'</section>':'';
 return markup(nodes,'Com Mutação aplicada')+markup(resourceNodes,'Interações com o recurso');
}

function dialogContent(h){const v=snapshot(h);const hasCrit=JSON.stringify(v[2])!==JSON.stringify(v[3]);const panes=[['efeitos','Efeitos'],...(hasCrit?[['critico','Crítico']]:[]),['condicoes','Condições']];if(!panes.some(x=>x[0]===state.tab)||wide.matches&&state.tab==='condicoes')state.tab='efeitos'
 if(!dlg.querySelector('.dialog-top')||dlg.dataset.skill!==h.id){
  dlg.dataset.skill=h.id;dlg.innerHTML='<div class="dialog-top">'+sheetHandle('Fechar ficha')+'<div class="dialog-title">'+icon(h)+'<h2>'+esc(h.name)+'</h2><details class="org-sheet-menu"><summary role="button" aria-label="Ações da habilidade">···</summary><div class="org-sheet-menu-panel">'+favorite('skill',current.id,h.id).replace('</button>','<span class="org-save-label">'+(favorite('skill',current.id,h.id).includes('aria-pressed="true"')?'Remover dos salvos':'Salvar habilidade')+'</span></button>')+compare(current.id,h.id)+'</div></details><button class="close" type="button" aria-label="Fechar ficha">×</button></div><div class="dialog-meta"></div><div class="pillset dialog-tabs" aria-label="Dados da ficha"></div></div><div class="dialog-body"></div>'
 }
 const sequence=skillSequence.includes(h.id)?skillSequence:current.skills.map(x=>x.id),idx=sequence.indexOf(h.id);dlg.querySelector('.dialog-meta').innerHTML=fichaHead(h,v)+'<div class="org-sheet-bar"><label class="dialog-level">Nível <input class="btn dialog-level-input" aria-label="Nível da habilidade" type="number" inputmode="numeric" min="1" max="100" value="'+state.level+'"></label><div class="skill-pager"><button type="button" class="btn" data-skill-step="-1" aria-label="Habilidade anterior" '+(idx===0?'disabled':'')+'>‹</button><small aria-label="'+(idx+1)+' de '+sequence.length+' habilidades'+(sequence.length===current.skills.length?'':' filtradas')+'">'+(idx+1)+' / '+sequence.length+'</small><button type="button" class="btn" data-skill-step="1" aria-label="Próxima habilidade" '+(idx===sequence.length-1?'disabled':'')+'>›</button></div></div>'

 const dialogPanes=wide.matches?panes.filter(x=>x[0]!=='condicoes'):panes;dlg.querySelector('.dialog-tabs').hidden=wide.matches&&dialogPanes.length===1;dlg.querySelector('.dialog-tabs').innerHTML=dialogPanes.map(([id,n])=>'<button data-pane="'+id+'" type="button" aria-pressed="'+(id===state.tab)+'">'+n+'</button>').join('')
 const rows=state.tab==='efeitos'?v[2]:state.tab==='critico'?v[3]:v[4]
 dlg.querySelector('.dialog-body').innerHTML=listRows(rows)+(state.tab==='efeitos'?skillArea(v):'')+(state.tab==='condicoes'&&v[5].length?'<h3>Estados relacionados</h3>'+listRows(v[5]):'')+desktopFichaExtra(v)+classMutations(h)
 statusUI?.decorate(dlg, '.effect-row .text')
}
function desktopFichaExtra(v){
 if(!wide.matches)return '';
 return (v[4].length?'<section class="desktop-ficha-section"><h3 class="desktop-ficha-heading">Condições</h3>'+listRows(v[4])+'</section>':'')+
 (v[5].length?'<details class="desktop-ficha-section"><summary>Estados da habilidade</summary>'+listRows(v[5])+'</details>':'');
}
function patchDialogTab(h,tab){
 state.tab=tab;const v=snapshot(h)
 for(const e of dlg.querySelectorAll('[data-pane]'))e.setAttribute('aria-pressed',String(e.dataset.pane===tab))
 dlg.querySelector('.dialog-body').innerHTML=listRows(tab==='efeitos'?v[2]:tab==='critico'?v[3]:v[4])+(tab==='efeitos'?skillArea(v):'')+(tab==='condicoes'&&v[5].length?'<h3>Estados relacionados</h3>'+listRows(v[5]):'')+desktopFichaExtra(v)+classMutations(h)
 statusUI?.decorate(dlg, '.effect-row .text')
}
function update(){
 const hash=location.hash||'#/classes',parts=hash.replace(/^#\/?/,'').split('/');
 const isSearch=parts[0]==='buscar',isHome=!parts[0]||parts[0]==='classes',isWorld=parts[0]==='jogo',isSaved=parts[0]==='salvos';
 if(isSearch){if(!headerSearch)return;let q='';try{q=decodeURIComponent(parts.slice(1).join('/'))}catch{}history.replaceState(null,'','#/classes');update();headerSearch.openLegacy(q);return}
 const before=lastHash,priorSkill=state.skill,priorSection=state.section,priorId=state.id;
 if(before!==hash){rememberScroll();savePref()}
 function closeSkillForRoute(){state.skill='';if(dlg.open){closingSkill=true;dlg.close()}}
 function common(showRoster,showTabs,showHero){$('.roster').hidden=!showRoster;$('#tabs').hidden=!showTabs;$('#class-hero').hidden=!showHero;}
 if(isWorld){
  const section=validWorldSection(parts[1])?parts[1]:'inicio';let detail='',abilityId='';try{detail=decodeURIComponent(parts[2]||'');if(section==='bestiario')abilityId=decodeURIComponent(parts[3]||'')}catch{}
  closeSkillForRoute();mutationView?.dispose();mutationView=null;common(false,false,false);$('#personal-home').hidden=true;
  state.section='world';state.id='';current=null;document.documentElement.dataset.route='world';document.documentElement.style.setProperty('--class','#B27EEA');
  updateClassTrigger(null);$('#header-context').textContent='Jogo';
  destinations('world');
  document.title=worldTitle(section)+' | Bio Rising Tactics';lastHash=hash;
  personal?.recordRoute(hash);
  mountWorld($('#section'),section,detail,{esc,route,textMarkup,abilityId,decorate:(root,selector)=>statusUI.decorate(root,selector),getLevel:()=>state.level,setLevel:v=>{state.level=Math.max(1,Math.min(100,Math.round(Number(v)||100)));localSet('brt-level',state.level)}}).then(()=>{if(location.hash===hash){const target=abilityId?[...$('#section').querySelectorAll('.bc-ability')].find(e=>e.dataset.ability===abilityId):null;if(target){target.open=true;requestAnimationFrame(()=>{if(location.hash===hash&&target.isConnected){target.scrollIntoView({block:'start',behavior:'instant'});target.querySelector('summary')?.focus({preventScroll:true})}})}else restoreScroll(hash);pageMotion()}});
  return
 }
 if(priorSection==='world')worldLeave();
 if(isSaved){
  destinations('saved');closeSkillForRoute();mutationView?.dispose();mutationView=null;common(false,false,false);updateClassTrigger(null);$('#header-context').textContent='Salvos';$('#personal-home').hidden=true;
  state.section='saved';state.id='';current=null;document.documentElement.dataset.route='saved';document.documentElement.style.setProperty('--class','#B27EEA');personal?.mountSaved($('#section'));document.title='Salvos | Bio Rising Tactics';lastHash=hash;restoreScroll(hash);return
 }
 if(isHome){
  destinations('classes');
  closeSkillForRoute();mutationView?.dispose();mutationView=null;common(isHome,false,false);updateClassTrigger(null);
  state.section='classes';state.id='';current=null;document.documentElement.dataset.route='classes';document.documentElement.style.setProperty('--class','#B27EEA');
  $('#personal-home').hidden=true;$('#section').innerHTML='';document.title='Classes | Dossiê de Classes';if(before!==hash)restoreScroll(hash);
  lastHash=hash;return;
 }
 const c=classById(parts[0]);if(!c){location.replace('#/classes');return}
 const next=Object.hasOwn(tiers,parts[1])?parts[1]:'kit';
 const h=c.skills.find(h=>h.id===parts[2]);
 const classChange=c.id!==priorId,nextSection=next!==priorSection;
 if(classChange){const pref=getPref(c.id);state.form='';state.filter=typeof pref.filter==='string'?pref.filter:'all';state.query=typeof pref.query==='string'?pref.query:'';state.resTab=Number.isInteger(pref.resTab)?pref.resTab:0;document.documentElement.style.setProperty('--class',guides[c.id].accent)}
 current=c;state.id=c.id;state.section=next;destinations('classes');document.documentElement.dataset.route=next;$('#personal-home').hidden=true;common(false,true,next==='visao');updateClassTrigger(c);
 if(classChange||nextSection){
  if(next==='visao')hero();tabbar();mutationView?.dispose();mutationView=null;
  $('#section').innerHTML=({visao:overview,kit,mutacao:tree,combos})[next]();
  if(next==='kit')layoutKit();
  if(next==='visao')statusUI?.decorate($('#section'),'.resource-list li,.reactions dd,.res-row .text');
  if(next==='mutacao'&&c.tree.length){mutationView=mountMutation($('.native-map'),maps.classes[c.id],c,{esc,textMarkup,initial:null,decorate:statusUI.decorate,favoriteMarkup:n=>favorite('mutation',c.id,n.id),iconOf:n=>mutationListIcon(c.id,n),areaOf:n=>n.area?'<figure class="ficha-area map-area">'+areaGrid(n.area)+'<figcaption><strong>Nova área'+(c.skills.find(h=>h.id===n.area.habilidade)?' · '+esc(c.skills.find(h=>h.id===n.area.habilidade).name):'')+'</strong>'+esc(n.area.nome)+'</figcaption></figure>':''});statusUI?.decorate($('#mutation-list'),'.mutation-detail p');setTreeMode(getPref(c.id).treeMode||'map',{persist:false});}
  if(!h)restoreScroll(hash);pageMotion();
 }
 if(next==='visao'&&parts[2]&&!h)requestAnimationFrame(()=>{const target=parts[2]==='recurso'?($('.res-card')?$('#resource-overview'):$('#resource-original')):document.getElementById('reaction-'+parts[2]);target?.scrollIntoView({block:'start'})});
 if(next==='mutacao'&&parts[2]&&!h&&c.tree.length){setTreeMode('map',{persist:false});const mounted=mutationView;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(mutationView===mounted)mounted?.open(parts[2])}));}
 if(h){if(!priorSkill||classChange){skillOrigin=before&&before!==hash?before:'';skillSequence=pendingSequence?.cid===c.id&&pendingSequence.ids.includes(h.id)?pendingSequence.ids:c.skills.map(x=>x.id);pendingSequence=null;}if(state.skill!==h.id)state.tab='efeitos';state.skill=h.id;dialogContent(h);openSkill();}
 else{closeSkillForRoute();skillOrigin='';}
 document.title=(h?h.name+' · ':'')+c.name+' | Dossiê de Classes';lastHash=hash;personal?.recordRoute(hash);
}
function setLevel(input){
 const n=Number(input.value);if(!Number.isFinite(n)||!input.value)return
 state.level=Math.max(1,Math.min(100,Math.round(n))); input.value=String(state.level);try{localStorage.setItem('brt-level',String(state.level))}catch{}
 const form=$('#level');if(form)form.value=state.level;for(const label of document.querySelectorAll('[data-level-label]'))label.textContent=state.level;for(const b of document.querySelectorAll('[data-level-preset]'))b.setAttribute('aria-pressed',String(+b.dataset.levelPreset===state.level))
 if(state.section==='combos')$('#section').innerHTML=combos();else layoutKit()
 if(state.skill){dialogContent(spellById(state.skill));if(!wide.matches||!$('#spell-grid'))dlg.querySelector('.dialog-level-input')?.focus()}
}
$('#section').addEventListener('input',e=>{if(e.target.id==='search'){state.query=e.target.value;layoutKit()}else if(e.target.id==='tree-query')filterTree(e.target.value)})
$('#section').addEventListener('change',e=>{if(e.target.id==='level')setLevel(e.target)})
$('#section').addEventListener('click',e=>{const link=e.target.closest('.spell[data-skill]');if(link){pendingSequence={cid:current.id,ids:[...visibleSkills]};}const preset=e.target.closest('[data-level-preset]');if(preset){$('#level').value=preset.dataset.levelPreset;setLevel($('#level'));$('.org-level-control').open=false;return}if(e.target.closest('[data-close-level]')){setLevel($('#level'));$('.org-level-control').open=false;return}if(e.target.closest('[data-clear-kit]')){state.query='';state.filter='all';$('#search').value='';layoutKit();$('#search').focus();return}const m=e.target.closest('[data-tree-mode]');if(m){if($('#tree-query')?.value){$('#tree-query').value='';filterTree('')}setTreeMode(m.dataset.treeMode);return}const n=e.target.closest('[data-show-node]');if(n){setTreeMode('map');requestAnimationFrame(()=>mutationView?.open(n.dataset.showNode));$('.native-map').scrollIntoView({block:'nearest'});return}const t=e.target.closest('[data-res]');if(t){state.resTab=+t.dataset.res;savePref();paintResource();$('#res-tab-'+state.resTab)?.focus();return}const b=e.target.closest('[data-filter]');if(b){state.filter=b.dataset.filter;layoutKit();Array.from($('#filters').children).find(x=>x.dataset.filter===state.filter)?.focus()}})
$('#section').addEventListener('keydown',e=>{const t=e.target.closest('[data-res]');if(!t||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=guides[current.id].recurso.blocos.length;state.resTab=e.key==='Home'?0:e.key==='End'?n-1:(+t.dataset.res+(e.key==='ArrowRight'?1:n-1))%n;savePref();paintResource();$('#res-tab-'+state.resTab)?.focus()})
dlg.addEventListener('click',e=>{const menu=dlg.querySelector('.org-sheet-menu[open]');if(menu&&(!menu.contains(e.target)||e.target.closest('.org-sheet-menu-panel button'))){requestAnimationFrame(()=>{if(menu.isConnected)menu.open=false})}const step=e.target.closest('[data-skill-step]');if(step){const seq=skillSequence.includes(state.skill)?skillSequence:current.skills.map(x=>x.id);const h=spellById(seq[seq.indexOf(state.skill)+Number(step.dataset.skillStep)]);if(h){history.replaceState(null,'',route(current.id,state.section,h.id));state.tab='efeitos';update();dlg.querySelector('.dialog-body').scrollTop=0;}return}const b=e.target.closest('[data-pane]');if(b)patchDialogTab(spellById(state.skill),b.dataset.pane);if(e.target.closest('.close')||(e.target===dlg&&dlg.matches(':modal')))dlg.close()})
dlg.addEventListener('change',e=>{if(e.target.classList.contains('dialog-level-input'))setLevel(e.target)})
dlg.addEventListener('close',()=>{document.body.classList.remove('panel-open');markOpenSkill();if(closingSkill){closingSkill=false;return}if(blockClose||!state.skill)return;const origin=skillOrigin;const back=document.querySelector('#spell-grid .spell[data-skill="'+CSS.escape(state.skill)+'"]');state.skill='';if(origin&&origin!==lastHash){history.back()}else{location.replace(route(current.id,state.section));back?.focus({preventScroll:true})}})
document.addEventListener('click',e=>{const level=$('.org-level-control[open]');if(level&&!level.contains(e.target))level.open=false;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dlg.querySelector('.org-sheet-menu[open]')){dlg.querySelector('.org-sheet-menu[open]').open=false;e.preventDefault();return}if(e.key==='Escape'&&$('.org-level-control[open]')){$('.org-level-control').open=false;return}if(e.key!=='Escape'||e.defaultPrevented||picker.open)return;const sd=$('#state-dialog');if(sd.open&&!sd.matches(':modal')){sd.close();e.preventDefault()}else if(dlg.open&&!dlg.matches(':modal')){dlg.close();e.preventDefault()}})
wide.addEventListener('change',()=>{if(current&&$('#spell-grid'))layoutKit();if(dlg.open&&current&&state.skill){dialogContent(spellById(state.skill));openSkill()}syncNavInsets()})
document.addEventListener('mutation-node-open',e=>{if(!e.detail?.restored&&e.detail?.nodeId)personal?.recordRoute(route(e.detail.classId,'mutacao',e.detail.nodeId))});window.addEventListener('hashchange',update);window.addEventListener('pagehide',()=>{rememberScroll();savePref()});
async function boot(){
 const searchTrigger=$('#state-nav');searchTrigger.setAttribute('aria-disabled','true');
 const extraIndex=fetch('world-index.json?v=3',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('world-index');return r.json()}).catch(()=>[]);
 const data=await Promise.all(['kit.json','guias.json','mapas.json','estados-detalhes.json'].map(async p=>{const r=await fetch(p+new URL(import.meta.url).search,{cache:'no-cache'});if(!r.ok)throw Error(p);return r.json()}));
 [classes,guides,maps,states]=data;worldEntries=await extraIndex;statusUI=createStatePopovers(data[3],{esc,textMarkup});classes.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 personal=initPersonalTools({classes,guides,route,esc,worldEntries,snapshot,getContext:()=>({classId:state.id,section:state.section,skillId:state.skill,level:state.level}),decorateStates:container=>statusUI.decorate(container,'.personal-effect-text'),renderArea:areaGrid,textMarkup});
 glossary=initGlossary({classes,guides,states,esc,route});
 grid();
 let searchReady=false;
 const prepareSearch=()=>{if(searchReady)return;searchReady=true;stateIndex=buildStateIndex(classes,maps.states,guides);headerSearch=initHeaderSearch(stateIndex,{esc,route,classes,catalog:states,worldEntries});searchTrigger.removeAttribute('aria-disabled');};
 const directSearch=location.hash.startsWith('#/buscar');if(directSearch)prepareSearch();
 update();document.documentElement.classList.remove('is-loading');
 if(!searchReady){
  searchTrigger.addEventListener('click',e=>{if(!searchReady){e.preventDefault();e.stopImmediatePropagation();prepareSearch();searchTrigger.click()}},{capture:true,once:true});
  const later=()=>prepareSearch();if('requestIdleCallback' in window)requestIdleCallback(later,{timeout:750});else setTimeout(later,80)
 }
}

boot().catch(e=>{$('#section').textContent='Não deu para abrir as fichas. Atualize esta página para tentar de novo.';console.error(e)})


// Only suggest the official APK on mobile Android browsers, never inside its own WebView.
function initAndroidAppSuggestion(){
 const suggestion=document.querySelector('#android-app-suggestion'),footer=document.querySelector('#android-app-footer'),dismiss=document.querySelector('#android-app-dismiss');
 if(!suggestion||!footer||!dismiss)return;
 const android=/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android';
 if(location.hostname==='appassets.androidplatform.net')return;
 footer.hidden=false;
 if(!android)return;
 const mobile=matchMedia('(max-width:840px)'),key='brt.android-app-suggestion.dismissed.5';let dismissed=false;
 try{dismissed=localStorage.getItem(key)==='1'}catch{}
 const paint=()=>{suggestion.hidden=!mobile.matches||dismissed};
 dismiss.addEventListener('click',e=>{dismissed=true;try{localStorage.setItem(key,'1')}catch{}paint();if(e.detail===0)document.querySelector('#class-trigger')?.focus({preventScroll:true})});
 mobile.addEventListener('change',paint);paint();
}
initAndroidAppSuggestion();
