/* Bestiário: verified runtime exports, no simulation/inferred mechanics. */
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const fold=v=>String(v??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim()
const cats={common:'Comum',rare:'Raro',boss:'Chefe',corrupted:'Chefe corrompido',chimera:'Quimera',threat:'Ameaça Genética',summon:'Invocação',training:'Treino'}
const familyNames={bacterias:'Bactérias',protistas:'Protistas',fungica:'Fungos',plantae:'Plantae',ameacas_geneticas:'Ameaças Genéticas',treino:'Treino'}
const rarity={mitico:'Mítico',lendario:'Lendário',exaltado:'Exaltado',prismatico:'Prismático'}
const statNames={dano_fisico:'Dano físico',dano_magico:'Dano mágico',dano_distancia:'Dano à distância',dano_corpo_a_corpo:'Dano corpo a corpo',dano_causado:'Dano causado',acerto_critico:'Acerto crítico',resistencia_fisica:'Resistência física',resistencia_magica:'Resistência mágica',esquiva:'Evasão',vontade:'Vontade',bloqueio:'Controle',resistencia_critica:'Resistência crítica',resistencia_costas:'Resistência costas',cura:'Cura',alcance_bonus:'Alcance',roubo_de_vida:'Roubo de vida',barreira_cargas_maximas:'Barreira',armadura_inicial_distribuicao_pct:'Armadura inicial',iniciativa:'Iniciativa',parada:'Parada'}
const pctKeys=new Set(['dano_causado','acerto_critico','resistencia_fisica','resistencia_magica','roubo_de_vida','armadura_inicial_distribuicao_pct','parada'])
const num=v=>Number(v??0).toLocaleString('pt-BR',{maximumFractionDigits:1}),pct=v=>num(Number(v)*100)+'%',mult=v=>num(v)+'×'
const sessions=new WeakMap()
const memory={query:'',family:'all',category:'all',difficulty:{},context:{}}
try{Object.assign(memory,JSON.parse(sessionStorage.getItem('brt-bestiary-prefs')||'{}'))}catch{}
function persist(){try{sessionStorage.setItem('brt-bestiary-prefs',JSON.stringify(memory))}catch{}}
const route=(section,id='')=>'#/jogo/'+section+(id?'/'+encodeURIComponent(id):'')
const chev='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'
const searchIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>'
const generic='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-3l3-2 1-5 4 3 4-3 1 5 3 2v3l-3 6-5 2-5-2-3-6ZM8 12h1m6 0h1M10 17h4"/></svg>'
export function mountBestiary(root,section,data,deps={}){
 if(!root)return
 sessions.get(root)?.abort();const ctrl=new AbortController();sessions.set(root,ctrl)
 const signal=ctrl.signal,esc=deps.esc||escape
 const markup=v=>deps.textMarkup?deps.textMarkup(v):esc(v).replace(/\[(\/?)(b|i|u|s)\]/gi,(_,slash,tag)=>'<'+slash+tag.toLowerCase()+'>').replace(/\[br\]/gi,'<br>')
 const [page,inlineId]=String(section||'bestiario').replace(/^#?\/?(?:jogo\/)?/,'').split('/')
 const id=deps.detail||inlineId||''
 const M=id=>data.monsters[id], F=id=>data.families.find(f=>f.id===id),name=f=>familyNames[f]||f
 const all=Object.values(data?.monsters||{})
 const desc=m=>m.category==='common'?m.archetype||'Comum':cats[m.category]||m.archetype||'Inimigo'
 const image=(m,cls='bc-portrait')=>'<span class="'+cls+'">'+(m?.sprite?'<img src="'+esc(m.sprite)+'" alt="" width="'+(m.spriteSize?.[0]||144)+'" height="'+(m.spriteSize?.[1]||144)+'" loading="lazy" decoding="async">':generic)+'</span>'
 const head=(eyebrow,title,lead)=>'<header class="bc-head"><p class="bc-eyebrow">'+esc(eyebrow)+'</p><h2>'+esc(title)+'</h2>'+(lead?'<p>'+esc(lead)+'</p>':'')+'</header>'
 const back=(s,r)=>'<a class="bc-back" href="'+r+'">‹ '+esc(s)+'</a>'
 const wrap=html=>{root.innerHTML='<section class="bc-page">'+html+'</section>'}
 const card=m=>'<a class="bc-card" href="'+route('bestiario',m.id)+'">'+image(m)+'<div><strong>'+esc(m.name)+'</strong><small>'+esc(desc(m))+'</small></div>'+chev+'</a>'
 const fcard=f=>'<a class="bc-family" href="'+route('dungeons',f.id)+'">'+image(M(f.boss))+'<div><strong>'+esc(f.name)+'</strong><small>Nv. '+f.dungeonRange.nivel_alvo+' · '+f.dungeonRange.min+'–'+f.dungeonRange.max+'</small><small>'+esc(M(f.boss).name)+'</small></div>'+chev+'</a>'
 const options=(dict,active,initial)=>'<option value="all">'+esc(initial)+'</option>'+Object.entries(dict).map(([k,v])=>'<option value="'+k+'"'+(active===k?' selected':'')+'>'+esc(v)+'</option>').join('')
 function catalog(){
  wrap(head('Inimigos','Bestiário','Criaturas, habilidades e variações de combate.')+
  '<div class="bc-search">'+searchIcon+'<input id="bc-query" type="search" value="'+esc(memory.query)+'" placeholder="Monstro, habilidade ou família" aria-label="Buscar criaturas"><button type="button" data-bc-clear aria-label="Limpar busca">×</button></div><details class="org-filter-details"><summary><span>Filtros</span><small id="bc-filter-summary">Todos</small><span aria-hidden="true">⌄</span></summary><div class="bc-filters"><label>Família<select id="bc-family">'+options(familyNames,memory.family,'Todas as famílias')+'</select></label><label>Categoria<select id="bc-category">'+options(cats,memory.category,'Todas')+'</select></label><button type="button" class="btn org-filter-done" data-close-bc-filters>Concluir</button></div></details><p class="bc-count" id="bc-count" role="status"></p><div id="bc-list"></div>')
  const query=root.querySelector('#bc-query'),family=root.querySelector('#bc-family'),category=root.querySelector('#bc-category')
  function update(){const words=fold(memory.query).split(/\s+/).filter(Boolean)
   const matches=all.filter(m=>(memory.family==='all'||m.displayFamily===memory.family)&&(memory.category==='all'||m.category===memory.category)&&words.every(w=>fold([m.name,name(m.displayFamily),desc(m),...m.abilities.map(a=>a.name),...m.passives.map(p=>p[0])].join(' ')).includes(w)))
   root.querySelector('#bc-filter-summary').textContent=([memory.family,memory.category].filter(x=>x!=='all').length||'Todos')+([memory.family,memory.category].filter(x=>x!=='all').length?' ativos':'');root.querySelector('#bc-count').textContent=matches.length+' '+(matches.length===1?'criatura':'criaturas')
   root.querySelector('#bc-list').innerHTML=matches.length?Object.entries(familyNames).map(([f,n])=>{const ms=matches.filter(m=>m.displayFamily===f).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));return ms.length?'<section class="bc-section"><h3>'+esc(n)+' <small>'+ms.length+'</small></h3><div class="bc-grid">'+ms.map(card).join('')+'</div></section>':''}).join(''):'<p class="bc-empty">Nenhuma criatura corresponde aos filtros.</p><button class="bc-action" data-bc-reset type="button">Limpar filtros</button>'
   persist()
  }
  query.addEventListener('input',()=>{memory.query=query.value;update()},{signal})
  family.addEventListener('change',()=>{memory.family=family.value;update()},{signal})
  category.addEventListener('change',()=>{memory.category=category.value;update()},{signal})
  root.addEventListener('click',e=>{if(e.target.closest('[data-close-bc-filters]')){root.querySelector('.org-filter-details').open=false;return}if(e.target.closest('[data-bc-clear]')){memory.query=query.value='';update();query.focus()}if(e.target.closest('[data-bc-reset]')){memory.query=query.value='';memory.family=family.value='all';memory.category=category.value='all';update()}},{signal})
  update()
 }
 function contexts(m){
  const out=[],f=F(m.family)
  if(f)for(const d of f.difficulties)if(d.monsters.includes(m.id))out.push({id:'dungeon:'+d.id,label:'Dungeon · '+d.name+' · Nv. '+d.level,level:d.level,stats:d.stats[m.id],type:'dungeon'})
  if(f?.chimera.id===m.id)out.push({id:'chimera',label:'Regenerador · Nv. '+f.chimera.level,level:f.chimera.level,stats:f.chimera.stats,type:'chimera'})
  const exp=data.expedition.blocks.some(b=>b.rooms.some(r=>r.monsters.includes(m.id)))||data.expedition.threats.some(t=>t.id===m.id)
  if(exp)for(const l of m.levels)out.push({id:'expedition:'+l,label:'Expedição · Nv. '+l,level:l,stats:m.baseStats[String(l)],type:'expedition'})
  if(!out.length&&!m.summon)for(const l of m.levels)out.push({id:'reference:'+l,label:'Recurso de referência · Nv. '+l,level:l,stats:m.baseStats[String(l)],type:'reference'})
  return out
 }
 function stats(s){if(!s)return ''
  return '<div class="bc-vitals">'+[['PV','max_hp'],['PA','max_pa'],['PM','max_pm'],['PE','max_pe']].map(([n,k])=>'<div><small>'+n+'</small><b>'+num(s[k])+'</b></div>').join('')+'</div><details class="bc-disclosure"><summary>Atributos detalhados '+chev+'</summary><dl class="bc-stat-list">'+Object.entries(statNames).filter(([k])=>s[k]!==undefined&&(s[k]!==0||['resistencia_fisica','resistencia_magica','dano_fisico','dano_magico'].includes(k))).map(([k,n])=>'<div><dt>'+n+'</dt><dd>'+(pctKeys.has(k)?pct(s[k]):num(s[k]))+'</dd></div>').join('')+'</dl></details>'+(s.resistencia_fisica_efetiva_corrupcao!==undefined?'<p class="bc-note">Com Corrupção: resistência física '+pct(s.resistencia_fisica_efetiva_corrupcao)+', mágica '+pct(s.resistencia_magica_efetiva_corrupcao)+'; +50% de dano causado no combate.</p>':'')
 }
 const rows=ls=>'<ul class="bc-effects">'+ls.map(x=>'<li'+(x.recuo?' class="bc-nested"':'')+'>'+markup(x.texto||'')+'</li>').join('')+'</ul>'
 function ability(h,lvl,owner){
  const v=h.variants[String(lvl)]||Object.values(h.variants)[0];if(!v)return ''
  const cost=[v.pa?v.pa+' PA':'',v.pe?v.pe+' PE':'',v.hpCostPct?pct(v.hpCostPct)+' PV':''].filter(Boolean).join(' · '),r=v.rangeMin===v.rangeMax?String(v.rangeMax):v.rangeMin+'–'+v.rangeMax,crit=JSON.stringify(v.normal)!==JSON.stringify(v.critical)
  const meta=[v.fixedRange?'Alcance fixo':'Alcance modificável',v.lineOfSight?'Linha de visão':'Sem linha de visão',v.usesTurn?v.usesTurn+'× por turno':'',v.usesTarget?v.usesTarget+'× por alvo':'',v.cooldown?'Recarga '+v.cooldown+' turnos':''].filter(Boolean)
  return '<details class="bc-ability" data-ability="'+esc(h.id)+'"'+(h.id===deps.abilityId?' open':'')+'><summary>'+(h.icon?'<img class="bc-ability-icon" src="'+esc(h.icon)+'" width="52" height="52" alt="" loading="lazy">':'<span class="bc-ability-icon bc-fallback">'+generic+'</span>')+'<div><strong>'+esc(h.name)+'</strong>'+(h.id===deps.abilityId?'<small>'+esc(owner.name)+'</small>':'')+'<small>'+(cost||'Sem custo declarado')+' · Alcance '+r+'</small>'+(h.phaseMin>1?'<small>A partir da fase '+h.phaseMin+'</small>':'')+'</div>'+chev+'</summary><div class="bc-ability-body"><div class="bc-badges">'+meta.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+rows(v.normal)+(crit?'<details class="bc-disclosure"><summary>Efeito crítico '+chev+'</summary>'+rows(v.critical)+'</details>':'')+(v.conditions.length?'<h4>Condições</h4>'+rows(v.conditions):'')+'</div></details>'
 }
 function monster(m){
  document.title=(m.abilities.find(a=>a.id===deps.abilityId)?.name?m.abilities.find(a=>a.id===deps.abilityId).name+' · ':'')+m.name+' | Bio Rising Tactics';
  const choices=contexts(m),selected=choices.find(c=>c.id===memory.context[m.id])||choices[0]
  wrap(back('Bestiário',route('bestiario'))+'<div class="bc-hero">'+image(m,'bc-hero-art')+'<div><p class="bc-eyebrow">'+esc(name(m.displayFamily))+'</p><h2>'+esc(m.name)+'</h2><p>'+esc(desc(m))+'</p></div></div><div id="bc-detail"></div>')
  const target=root.querySelector('#bc-detail')
  function paint(ctx){
   if(m.summon){target.innerHTML='<section class="bc-section"><h3>Invocação</h3><div class="bc-panel"><p>'+esc(m.summon.hp)+' · '+m.summon.pa+' PA · '+m.summon.pm+' PM</p><p class="bc-note">'+esc(m.summon.resistance)+'. '+esc(m.summon.damage)+'</p><p>'+esc(m.summon.blocksSight?'Bloqueia linha de visão.':'Não bloqueia linha de visão.')+'</p></div></section><section class="bc-section"><h3>Invocador</h3>'+card(M(m.summon.boss))+'</section>';return}
   const lvl=ctx?.level||m.levels[0]
   target.innerHTML='<section class="bc-section"><h3>Atributos iniciais</h3>'+(choices.length>1?'<label class="bc-context">Modo e nível<select id="bc-context">'+choices.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===ctx?.id?' selected':'')+'>'+esc(c.label)+'</option>').join('')+'</select></label>':ctx?'<p class="bc-note">'+esc(ctx.label)+'</p>':'')+(ctx?.type==='expedition'?'<p class="bc-note">Atributos base, sem dificuldade acumulada ou modificadores de fase da Expedição.</p>':ctx?.type==='reference'?'<p class="bc-note">Valores do recurso de treino; o combate pode usar configuração distinta.</p>':'')+stats(ctx?.stats)+'</section>'+(m.abilities.length?'<section class="bc-section"><h3>Habilidades <small>'+m.abilities.length+'</small></h3><div class="bc-stack">'+m.abilities.map(h=>ability(h,lvl,m)).join('')+'</div></section>':'')+(m.passives.length?'<section class="bc-section"><h3>Passivas <small>'+m.passives.length+'</small></h3><div class="bc-stack">'+m.passives.map(p=>'<article class="bc-panel"><h4>'+esc(p[0])+'</h4><p>'+markup(p[1]).replace(/\n/g,'<br>')+'</p></article>').join('')+'</div></section>':'')+(m.geneticLock?'<p class="bc-note">Trava Genética: as habilidades e atributos podem mudar com a fase do combate.</p>':'')
   target.querySelector('#bc-context')?.addEventListener('change',e=>{memory.context[m.id]=e.target.value;persist();paint(choices.find(c=>c.id===e.target.value));target.querySelector('#bc-context')?.focus({preventScroll:true})},{signal})
   deps.decorate?.(target,'.bc-effects li,.bc-panel p')
  }
  paint(selected)
 }
 function rooms(r,kind,context=''){
  const count=[...new Set(r.counts)].join('–')
  return '<article class="bc-room"><div class="bc-row-head"><h4>'+(kind==='boss'?'Sala do chefe':'Sala '+r.number)+'</h4><small>'+count+' inimigo'+(count==='1'?'':'s')+'</small></div><div class="bc-mini-grid">'+r.monsters.map(id=>'<a href="'+route('bestiario',id)+'" data-bc-context-link="'+esc(context)+'" data-monster-id="'+esc(id)+'">'+image(M(id),'bc-mini-art')+'<span>'+esc(M(id).name)+'</span></a>').join('')+'</div>'+(r.layouts.length>1?'<details class="bc-disclosure"><summary>Formações possíveis ('+r.layouts.length+') '+chev+'</summary><ol class="bc-formations">'+r.layouts.map((lay,i)=>{const counts={};for(const s of lay)counts[s.monster]=(counts[s.monster]||0)+1;return '<li><b>Formação '+(i+1)+'</b><div>'+Object.entries(counts).map(([id,c])=>'<span>'+c+'× '+esc(M(id).name)+'</span>').join('')+'</div></li>'}).join('')+'</ol></details>':'')+'</article>'
 }
 function dungeonList(){
  wrap(head('Modos de combate','Dungeons','Quatro famílias · duas salas · três dificuldades.')+'<div class="bc-family-grid">'+data.families.map(fcard).join('')+'</div><p class="bc-note bc-info">O nível de cada Dungeon é fixo pela família. De 1 a 4 classes. Há um intervalo de preparação antes do chefe.</p><section class="bc-section"><h3>Outros modos</h3><a class="bc-action" href="'+route('modos','regenerador')+'">Regenerador Celular '+chev+'</a><a class="bc-action" href="'+route('modos','expedicao')+'">Expedição '+chev+'</a></section>')
 }
 function dungeon(f){
  const initial=Number(memory.difficulty[f.id])||1
  wrap(back('Dungeons',route('dungeons'))+'<div class="bc-hero">'+image(M(f.boss),'bc-hero-art')+'<div><p class="bc-eyebrow">Dungeon</p><h2>'+esc(f.name)+'</h2><p>Nível '+f.dungeonRange.nivel_alvo+' · Faixa '+f.dungeonRange.min+'–'+f.dungeonRange.max+'</p></div></div><div class="bc-segment" role="group" aria-label="Dificuldade">'+f.difficulties.map(d=>'<button type="button" data-bc-grade="'+d.id+'" aria-pressed="'+String(d.id===initial)+'">'+esc(d.name)+'</button>').join('')+'</div><div id="bc-dungeon"></div>')
  function paint(grade){
   const d=f.difficulties.find(x=>x.id===grade)||f.difficulties[0],g=d.multipliers,b=f.id==='bacterias'
   const damage=b?mult(g.dano_bacterias)+' golpe final':(g.dano>=1?'+':'')+num((g.dano-1)*100)+' p.p.'
   root.querySelector('#bc-dungeon').innerHTML='<section class="bc-section"><h3>Modificadores</h3><div class="bc-vitals bc-mods">'+[['Vida máxima',b?'Por monstro':mult(g.pv)],['Dano '+(b?'':'causado'),damage],['XP',mult(g.xp)],['Saque',mult(g.saque)]].map(([n,v])=>'<div><small>'+n+'</small><b>'+v+'</b></div>').join('')+'</div><div class="bc-rarities"><small>Raridades permitidas</small>'+g.raridades.map(r=>'<span data-rarity="'+esc(r)+'">'+esc(rarity[r]||r)+'</span>').join('')+'</div><p class="bc-note">Exaltado e Prismático são exclusivos do chefe. Os PV abaixo já consideram a dificuldade; estados e fases podem alterar os atributos.</p></section><section class="bc-section"><h3>Salas</h3><div class="bc-stack">'+d.rooms.map((r,i)=>rooms(r,i?'boss':'normal','dungeon:'+d.id)).join('')+'</div></section><section class="bc-section"><h3>Bestiário desta dificuldade</h3><div class="bc-stack">'+d.monsters.map(id=>'<a class="bc-creature" href="'+route('bestiario',id)+'" data-bc-context-link="dungeon:'+d.id+'" data-monster-id="'+esc(id)+'">'+image(M(id),'bc-mini-art')+'<div><strong>'+esc(M(id).name)+'</strong><small>'+esc(desc(M(id)))+'</small></div><b>'+num(d.stats[id].max_hp)+' PV</b></a>').join('')+'</div></section><section class="bc-section"><h3>Regenerador da família</h3><p class="bc-note">Quimera · Nv. '+f.chimera.level+'</p>'+card(M(f.chimera.id))+'</section>'
   for(const b of root.querySelectorAll('[data-bc-grade]'))b.setAttribute('aria-pressed',String(+b.dataset.bcGrade===d.id))
  }
  root.addEventListener('click',e=>{const b=e.target.closest('[data-bc-grade]');if(!b)return;memory.difficulty[f.id]=+b.dataset.bcGrade;persist();paint(+b.dataset.bcGrade)},{signal});paint(initial)
 }
 function modes(){
  const exp=data.expedition,nav=id?back('Modos',route('modos')):'',title=data.modes.find(m=>m.id===id)?.name||'Modos de jogo'
  const list='<div class="bc-family-grid">'+data.modes.map(m=>'<a class="bc-family bc-mode" href="'+(m.id==='dungeon'?route('dungeons'):route('modos',m.id))+'"><div><strong>'+esc(m.name)+'</strong><small>'+esc(m.description)+'</small></div>'+chev+'</a>').join('')+'</div>'
  const expedition='<section class="bc-section"><h3>Submodos</h3><div class="bc-stack">'+exp.submodes.map(s=>'<article class="bc-panel"><h4>'+esc(s.name)+'</h4><p>'+esc(s.description)+'</p></article>').join('')+'</div></section><section class="bc-section"><h3>Faixas de nível</h3><p class="bc-note">A faixa é definida pelo maior nível da equipe no início da run.</p><div class="bc-range-grid">'+exp.bands.map(b=>'<div><small>'+b.min+'–'+b.max+'</small><b>Nv. '+b.nivel_alvo+'</b></div>').join('')+'</div></section><section class="bc-section"><h3>Rota do ciclo</h3><p class="bc-note">'+exp.roomsPerCycle+' combates no ciclo principal · quatro blocos.</p><div class="bc-stack">'+exp.blocks.map(b=>'<details class="bc-block"><summary>'+image(M(F(b.family).boss),'bc-mini-art')+'<div><b>'+esc(name(b.family))+'</b><small>2 salas + chefe</small></div>'+chev+'</summary><div class="bc-stack">'+b.rooms.map((r,i)=>rooms(r,i===2?'boss':'normal')).join('')+'</div></details>').join('')+'</div></section><section class="bc-section"><h3>Ameaças Genéticas</h3><p class="bc-note">'+esc(exp.threatOffer)+'</p><div class="bc-grid">'+exp.threats.map(t=>card(M(t.id))).join('')+'</div></section>'
  const regenerador='<section class="bc-section"><h3>Câmaras</h3><p class="bc-note">Consome uma Cápsula Genética da família ao iniciar. Uma sala, sem comitiva. Esta luta não concede saque atualmente.</p><div class="bc-family-grid">'+data.families.map(f=>'<a class="bc-family" href="'+route('bestiario',f.chimera.id)+'">'+image(M(f.chimera.id))+'<div><strong>'+esc(M(f.chimera.id).name)+'</strong><small>Nv. '+f.chimera.level+' · '+f.chimeraRange.min+'–'+f.chimeraRange.max+'</small></div>'+chev+'</a>').join('')+'</div><p class="bc-note">Não existe checkpoint nem devolução da cápsula após derrota.</p></section>'
  const treino='<section class="bc-section"><h3>Unidades de treino</h3><p class="bc-note">Recursos de referência para treinamento e tutorial; não representam o balanceamento das Dungeons.</p><div class="bc-grid">'+all.filter(m=>m.category==='training').map(card).join('')+'</div></section>'
  wrap(nav+head('Modos de combate',title,id?'':'Consulte os modos já integrados ao jogo.')+(id==='expedicao'?expedition:id==='regenerador'?regenerador:id==='treino'?treino:list))
 }
 if(!data?.families?.length)wrap('<p class="bc-empty">Conteúdo do jogo indisponível nesta versão.</p>')
 else if(page==='bestiario'&&id&&M(id))monster(M(id))
 else if(page==='dungeons'&&id&&F(id))dungeon(F(id))
 else if(page==='dungeons')dungeonList()
 else if(page==='modos')modes()
 else catalog()
 root.addEventListener('click',e=>{const a=e.target.closest('[data-bc-context-link]');if(a?.dataset.bcContextLink){memory.context[a.dataset.monsterId]=a.dataset.bcContextLink;persist()}},{signal})
 return {dispose(){ctrl.abort()},section:page,id}
}
