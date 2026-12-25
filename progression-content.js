import {attributeIcons,treeAttributeIds} from './attribute-icons.js?v=1';
// Content extension for Bio Rising Wiki; only already implemented systems.
// The consumed JSON is extracted from the actual project snapshot.
const text=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=x=>Number(x).toLocaleString('pt-BR');
const pct=x=>fmt(Math.round(Number(x)*10000)/100)+'%';
const norm=x=>String(x??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const rarities={mitico:['Mítico','#FC5404'],lendario:['Lendário','#FFC308'],exaltado:['Exaltado','#BB0E22'],prismatico:['Prismático','#C7D3F5']};
const families={bacterias:'Bactérias',protistas:'Protistas',fungica:'Fungos',plantae:'Plantae'};
const labels={dano:'Dano',debilitacao:'Debilitação',defesa:'Defesa',suporte:'Suporte',movimento:'Movimento',percepcao:'Percepção'};
const stateLabels={remove_pm:'Retirada de PM',choque:'Choque',biotoxina:'Biotoxina',cegueira:'Cegueira',camuflado:'Camuflado',espinhos:'Espinhos',exposicao:'Exposição',degeneracao:'Degeneração',amplificacao:'Amplificação',inflamado:'Inflamado',contracao:'Contração',ancorado:'Ancorado',estrela_regenerativa:'Estrela Regenerativa',supressao:'Supressão'};
const levelKey='brt-level', prefKey='brt-game-genomes-v1';
const defaults={q:'',rarity:'all',type:'all',family:'all'};
const getPrefs=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(prefKey)||'{}')}}catch{return {...defaults}}};
function savePrefs(p){try{localStorage.setItem(prefKey,JSON.stringify(p))}catch{}}
function clampLevel(n){return Math.max(1,Math.min(100,Math.round(Number(n)||100)))}
function getLevel(deps){try{return clampLevel(deps.getLevel?.()??localStorage.getItem(levelKey)??100)}catch{return 100}}
function saveLevel(n,deps){try{deps.setLevel?.(n);localStorage.setItem(levelKey,String(n))}catch{}}
function stateName(s){const n=String(s??'').replaceAll('_',' ');return stateLabels[s]||n.charAt(0).toUpperCase()+n.slice(1)}
function heading(title,description,eyebrow='Guia do jogo'){return '<header class="pg-heading"><div><p class="eyebrow">'+text(eyebrow)+'</p><h2>'+text(title)+'</h2><p class="lede compact">'+text(description)+'</p></div></header>'}
function section(title,content){return '<section class="pg-panel"><h3>'+text(title)+'</h3>'+content+'</section>'}
function attributeVisual(id,name){const src=attributeIcons[id];return src?'<span class="pg-attribute-label" style="display:inline-flex;gap:7px;align-items:center"><img src="'+text(src)+'" width="22" height="22" alt="" style="object-fit:contain;flex:0 0 22px"><span>'+text(name)+'</span></span>':text(name)}
function tag(s){return '<span class="pg-tag">'+text(s)+'</span>'}
function rarity(r){const [name,accent]=rarities[r]??[r,'var(--line)'];return '<span class="pg-rarity" style="--rarity:'+accent+'"><i aria-hidden="true"></i>'+text(name)+'</span>'}

// Source for passive effects: GenomeEffectSystem, Unit and actual .tres.
// Source for active effects: battle.gd::executar_genoma and .tres effect dictionary.
// Distinguish source UI copy from verified code when the two diverge.
function passiveEffects(e){
 const b=pct(e.bonus||0),r=pct(e.reducao||0);
 switch(e.passiva){
 case 'paramecio_pm':return ['Ao conjurar um Genoma de até 3 PA: recupera '+fmt(e.pm)+' PM, uma vez por turno.'];
 case 'libelula_pm_genoma':return ['Ao conjurar um Genoma: recupera '+fmt(e.pm)+' PM, uma vez por turno.'];
 case 'coruja_dano_distancia':return ['Dano de Genomas a 3 células ou mais: +'+b+' de dano causado.'];
 case 'lobo_cercado':return ['Ao atacar inimigo adjacente a pelo menos um aliado do lançador: +'+b+' de dano causado.'];
 case 'arqueia_vida_baixa':return ['Com 50% ou menos dos PV máximos, golpes classificados no código como corpo a corpo forçado: +'+b+' de dano causado.'];
 case 'tartaruga_pm_restante':return ['Ao encerrar o turno com PM sobrando: reduz o dano recebido em '+r+' até o próximo turno próprio.'];
 case 'vitoria_regia_distancia':return ['Dano recebido a 3 células ou mais: −'+r+'.'];
 case 'arvore_baoba_imunidade':return ['Imune a empurrões e puxões.','Reduz o dano recebido em '+r+'.'];
 case 'elefante_deslocamento':return ['Reduz deslocamentos sofridos em '+fmt(e.reducao_celulas)+' células.'];
 case 'tardigrado_sobrevida':return ['Sobrevive a um golpe letal com '+fmt(e.hp)+' PV, uma vez por combate.','Fica invulnerável até o fim do turno global atual.'];
 case 'morcego_revelacao':return ['Revela inimigos camuflados em raio '+fmt(e.raio)+'.','No início do próprio turno, remove Camuflado dos inimigos nessa área.'];
 case 'formiga_cooperacao':return ['+'+b+' de dano causado por aliado a até 3 células (máximo de dois aliados).'];
 case 'castor_obstaculo':return ['Junto a uma célula bloqueada ou borda do mapa: reduz o dano recebido em '+r+'.','Se iniciar o turno nessa condição, recupera '+fmt(e.pm)+' PM.'];
 case 'camaleao_pantera_evasao':return ['Ao causar dano a até 2 células: +'+fmt(e.valor)+' de Evasão (máximo '+fmt(e.max)+').','O bônus é removido no início do próximo turno próprio.'];
 case 'deinococcus_remocao':return ['Ao receber ou renovar um estado negativo elegível: '+pct(e.chance)+' de chance de agendar a remoção de um efeito negativo aleatório no início do próximo turno próprio.'];
 case 'axolote_regeneracao':return ['Ao sofrer um golpe de pelo menos '+pct(e.gatilho_pct)+' dos PV máximos: agenda cura de '+pct(e.cura_pct)+' dos PV máximos para o início do próximo turno próprio.','O gatilho só é armado uma vez entre turnos próprios.'];
 case 'mimosa_postura':return ['Ao sofrer o primeiro dano do turno global: aplica Postura nível '+fmt(e.nivel)+' por '+fmt(e.duracao)+' turnos em si.'];
 default:return []
 }
}
function discrepancy(e){
 switch(e.passiva){
 case 'arvore_baoba_imunidade':return 'Reduz '+pct(e.reducao)+' a chance de sofrer deslocamento.';
 case 'libelula_pm_genoma':
 case 'paramecio_pm':return 'Concede +'+fmt(e.pm)+' PM máximo.';
 case 'axolote_regeneracao':return 'Recupera '+pct(e.cura_pct)+' dos PV ao ficar abaixo de '+pct(e.gatilho_pct)+' de vida.';
 case 'coruja_dano_distancia':return 'Concede +'+pct(e.bonus)+' de dano à distância.';
 default:return ''
 }
}
function effectLines(g){
 const e=g.efeito||{};if(e.passiva)return passiveEffects(e);
 const a=[],o=e.operacao,t=e.tipo==='fisico'?'físico':'mágico';
 if(e.dano!=null)a.push('Dano base '+t+': '+fmt(e.dano)+(e.ignora_armadura?', ignorando Armadura':'')+'.');
 if(e.danos?.length)a.push('Dano base '+t+' em '+e.danos.length+' golpes: '+e.danos.map(fmt).join(' + ')+'.');
 if(e.adicional_costas)a.push('Pelas costas: +'+fmt(e.adicional_costas)+' de dano base.');
 if(e.adicional_sem_adjacentes)a.push('Se o alvo não tiver inimigo adjacente: +'+fmt(e.adicional_sem_adjacentes)+' de dano base.');
 if(e.adicional_debuff)a.push('Contra alvo com estado negativo: +'+fmt(e.adicional_debuff)+' de dano base.');
 if(e.teleporte_adjacente)a.push('Teleporta para a célula adjacente escolhida.');
 if(o==='dano_empurrao'||o==='dano_puxao')a.push('Ao causar dano: '+(o==='dano_empurrao'?'empurra':'puxa')+' '+fmt(e.celulas)+' células.');
 if(o==='dano_cadeia')a.push('Atinge até '+fmt(e.limite)+' alvos, em raio '+fmt(e.raio)+' do alvo principal.');
 if(o==='area_dano_estado'||o==='area_dano_revelar'){
  const area=e.area==='cruz'?'Cruz, raio '+fmt(e.raio||2):e.area==='cone_135'?'Cone de 3 células de profundidade':'Raio '+fmt(e.raio||2);
  a.push('Área: '+area+'.');
  if(o==='area_dano_revelar')a.push('Remove Camuflado dos inimigos atingidos e os revela na rodada.');
 }
 if(o==='area_buff')a.push('Em si e aliados a até 2 células.');
 if(e.estado&&e.estado!=='remove_pm')a.push('Aplica '+stateName(e.estado)+' (nível '+fmt(e.nivel||1)+', '+fmt(e.duracao||1)+' turno(s)).');
 if(e.estado==='remove_pm')a.push('Tenta retirar '+fmt(e.nivel||1)+' PM.');
 if(e.cura!=null)a.push(o==='buff_cura_turno'?'Cura base por turno: '+fmt(e.cura)+' PV.':'Cura base: '+fmt(e.cura)+' PV.');
 if(e.armadura!=null)a.push('Armadura base: '+fmt(e.armadura)+'.');
 if(o==='cura_remocao'||o==='armadura_remocao')a.push('Remove um efeito negativo aleatório.');
 if(e.dano_reflexo!=null)a.push('Ao sofrer dano de atacante a até 2 células, reflete '+fmt(e.dano_reflexo)+' de dano base físico.');
 if(e.pm!=null)a.push('Concede +'+fmt(e.pm)+' PM atuais e máximos pelo mesmo período do estado, se o bônus não estiver ativo.');
 if(e.meta==='proximo_genoma')a.push('Próximo Genoma ativo: +'+pct(e.bonus)+' ao dano ou cura que o efeito calcular; o bônus é consumido no uso.');
 return a;
}
function effects(g){
 const lines=effectLines(g),div=discrepancy(g.efeito||{});
 return section(div?'Comportamento verificado no código':'Efeitos', (div?'<p class="pg-note"><strong>Em revisão</strong> · O texto da ficha do jogo diverge da resolução atual. As duas versões são apresentadas sem alterar a mecânica.</p><p><strong>Texto cadastrado na interface:</strong> '+text(div)+'</p>':'')+'<ul class="pg-effects">'+lines.map(x=>'<li>'+text(x)+'</li>').join('')+'</ul>');
}
function genomeCard(g){
 const h=g.habilidade,art=h?.icone||g.icone,main=effectLines(g)[0]||g.descricao,review=discrepancy(g.efeito||{});
 return '<a class="pg-genome-card" href="#/jogo/genomas/'+encodeURIComponent(g.id)+'" style="--rarity:'+rarities[g.raridade][1]+'"><img src="'+text(art)+'" alt="" width="48" height="48" loading="lazy"><span class="pg-genome-copy"><strong>'+text(g.nome)+'</strong><span class="pg-card-meta">'+rarity(g.raridade)+' · '+(g.tipo==='ativo'?'Ativo':'Passivo')+'</span>'+(review?'<small class="pg-review">Em revisão</small>':'')+'<small>'+text(main)+'</small>'+(h?'<small class="pg-card-cost">'+fmt(h.custo_pa)+' PA'+(h.custo_pe?' · '+fmt(h.custo_pe)+' PE':'')+'</small>':'')+'</span><span class="pg-chevron" aria-hidden="true">›</span></a>'
}
function buildGenomes(root,data,id){
 const g=id?data.genomas.find(x=>x.id===id):null;
 if(id&&g){
  const h=g.habilidade;const mechanics=effects(g);const type=g.tipo==='ativo'?'Ativo':'Passivo';
  const cost=h?section('Conjuração','<dl class="pg-facts"><div><dt>PA</dt><dd>'+fmt(h.custo_pa)+'</dd></div><div><dt>PE</dt><dd>'+fmt(h.custo_pe)+'</dd></div><div><dt>Alcance</dt><dd>'+fmt(h.alcance_min)+(h.alcance_max!==h.alcance_min?'–'+fmt(h.alcance_max):'')+'</dd></div><div><dt>Linha de visão</dt><dd>'+(h.requer_ldv?'Exige':'Não exige')+'</dd></div></dl><div class="pg-tags">'+tag(h.fixo?'Alcance fixo':'Alcance modificável')+(h.usos_por_turno?tag(h.usos_por_turno+'× por turno'):'')+(h.usos_por_alvo?tag(h.usos_por_alvo+'× por alvo'):'')+(h.recarga?tag('Recarga: '+h.recarga+' turno(s)'):'')+'</div>'):'';
  root.innerHTML='<div class="pg-content"><a class="pg-back" href="#/jogo/genomas">‹ Todos os Genomas</a>'+heading(g.nome,type+' · '+families[g.familia],'Genomas')+'<div class="pg-genome-hero" style="--rarity:'+rarities[g.raridade][1]+'"><img src="'+text(h?.icone||g.icone)+'" width="80" height="80" alt=""><div>'+rarity(g.raridade)+'<p class="pg-detail-label">Nível '+fmt(g.nivel)+' · '+type+'</p><div class="pg-tags">'+g.etiquetas.map(x=>tag(labels[x]||x)).join('')+'</div></div></div>'+cost+mechanics+section('Descrição do catálogo','<p>'+text(g.descricao)+'</p>')+'<p class="pg-note">Os valores são os dados base atuais; a resolução final depende dos atributos e das condições do combate. A família indica origem temática, não exclusividade de saque.</p></div>';
  return;
 }
 const pref=getPrefs();
 root.innerHTML='<div class="pg-content">'+heading('Genomas','Filtre os 50 Genomas disponíveis por raridade, tipo ou família.')+(id?'<p class="pg-note">Esse Genoma não está no catálogo atual.</p>':'')+'<div class="pg-search"><label class="sr-only" for="pg-genome-query">Buscar Genoma</label><input id="pg-genome-query" type="search" placeholder="Nome, efeito ou etiqueta" autocomplete="off"></div><details class="org-filter-details"><summary><span>Filtros</span><small id="pg-filter-summary">Todos</small><span aria-hidden="true">⌄</span></summary><div class="pg-rarity-grid">'+Object.entries(rarities).map(([k,[n,c]])=>'<button type="button" data-pg-rarity="'+k+'" class="pg-rarity-stat" style="--rarity:'+c+'" aria-pressed="false"><img src="art/genomas/'+k+'.png" width="30" height="30" alt=""><span>'+text(n)+'</span><strong>'+data.genomas.filter(x=>x.raridade===k).length+'</strong></button>').join('')+'</div><div class="pg-filter-row"><div class="pg-segments" role="group" aria-label="Tipo de Genoma">'+[['all','Todos'],['ativo','Ativos'],['passivo','Passivos']].map(([k,n])=>'<button type="button" data-pg-type="'+k+'" aria-pressed="false">'+n+'</button>').join('')+'</div><label class="pg-select-label"><span>Família</span><select id="pg-family" aria-label="Filtrar família"><option value="all">Todas</option>'+Object.entries(families).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></label></div><button type="button" class="btn org-filter-done" data-pg-filter-done>Concluir</button></details><div class="pg-list-status"><output role="status" id="pg-genome-count"></output><button type="button" data-pg-clear>Limpar filtros</button></div><div id="pg-genome-results" class="pg-genome-grid"></div><p class="pg-note">Pool de Genomas por raridade é universal. Os níveis 100 cadastrados são provisórios e servem à ordenação. A nova matriz ainda é prévia visual.</p></div>';
 const input=root.querySelector('#pg-genome-query'),select=root.querySelector('#pg-family'),grid=root.querySelector('#pg-genome-results'),count=root.querySelector('#pg-genome-count'),clear=root.querySelector('[data-pg-clear]');
 input.value=pref.q;select.value=pref.family;
 function paint(){
  const words=norm(pref.q).trim().split(/\s+/).filter(Boolean);
  const rows=data.genomas.filter(g=>{
   const s=norm([g.nome,g.descricao,...effectLines(g),families[g.familia],...g.etiquetas.map(k=>labels[k]||k)].join(' '));
   return (pref.rarity==='all'||g.raridade===pref.rarity)&&(pref.type==='all'||g.tipo===pref.type)&&(pref.family==='all'||g.familia===pref.family)&&words.every(w=>s.includes(w))
  }).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  for(const el of root.querySelectorAll('[data-pg-rarity]'))el.setAttribute('aria-pressed',String(pref.rarity===el.dataset.pgRarity));
  for(const el of root.querySelectorAll('[data-pg-type]'))el.setAttribute('aria-pressed',String(pref.type===el.dataset.pgType));
  root.querySelector('#pg-filter-summary').textContent=([pref.rarity,pref.type,pref.family].filter(x=>x!=='all').length||'Todos')+([pref.rarity,pref.type,pref.family].filter(x=>x!=='all').length?' ativos':'');count.textContent=rows.length+' '+(rows.length===1?'resultado':'resultados');clear.hidden=JSON.stringify(pref)===JSON.stringify(defaults);
  grid.innerHTML=rows.length?rows.map(genomeCard).join(''):'<div class="pg-empty"><b>Nenhum Genoma encontrado</b><p>Tente outro termo ou limpe os filtros.</p></div>';
  savePrefs(pref)
 }
 input.addEventListener('input',()=>{pref.q=input.value.slice(0,80);paint()});select.addEventListener('change',()=>{pref.family=select.value;paint()});
 for(const el of root.querySelectorAll('[data-pg-rarity]'))el.addEventListener('click',()=>{pref.rarity=pref.rarity===el.dataset.pgRarity?'all':el.dataset.pgRarity;paint()});
 for(const el of root.querySelectorAll('[data-pg-type]'))el.addEventListener('click',()=>{pref.type=el.dataset.pgType;paint()});
 root.querySelector('[data-pg-filter-done]').addEventListener('click',()=>{root.querySelector('.org-filter-details').open=false});clear.addEventListener('click',()=>{Object.assign(pref,defaults);input.value='';select.value='all';paint();input.focus({preventScroll:true})});paint();
}

function xpLevel(p,n){
 const r=p.xp[n-1];return '<div class="pg-level-title"><strong>Nível '+n+'</strong><span>'+fmt(r.xp_piso)+' XP acumulada</span></div><dl class="pg-facts pg-level-metrics"><div><dt>Próximo nível</dt><dd>'+(n===100?'Máximo':fmt(r.xp_proximo)+' XP')+'</dd></div><div><dt>PV de base</dt><dd>'+fmt(r.pv_base)+'</dd></div><div><dt>PA / PM / PE</dt><dd>'+p.base_universal.pa+' / '+p.base_universal.pm+' / '+p.base_universal.pe+'</dd></div><div><dt>XP base monstro</dt><dd>'+fmt(r.xp_monstro_base)+'</dd></div></dl><p class="pg-note">Atributos antes da distribuição, Genomas, mutações e demais bônus. XP de monstro antes da categoria, diferença de nível, modo e Potencial Evolutivo.</p>';
}
function attrLevel(data,n){
 const total=data.progressao.pontos_por_nivel[n];
 return '<div class="pg-point-totals">'+['vitalidade','potencia','mobilidade','precisao','especialidade'].map((k,i)=>'<div><small>'+(['Vitalidade','Potência','Mobilidade','Precisão','Especialidade'])[i]+'</small><strong>'+fmt(total[k])+'</strong></div>').join('')+'</div>'
}
function branches(data){
 const a=data.atributos;
 return '<div class="pg-branch-groups">'+a.arvores.map(g=>'<section class="pg-panel pg-branch"><h3>'+text(g.nome)+'</h3>'+g.ramos.map((r,i)=>'<details><summary><span>'+attributeVisual(treeAttributeIds[g.id]?.[i],r.nome)+'</span><small>'+fmt(r.ganhos_por_no.length)+' nós</small><span aria-hidden="true">⌄</span></summary><div class="pg-node-list">'+r.ganhos_por_no.map((v,i)=>'<div><small>Nó '+(i+1)+'</small><strong>+'+fmt(v)+'</strong><small>'+fmt(r.custos_por_no[i])+' '+(r.custos_por_no[i]===1?'ponto':'pontos')+'</small></div>').join('')+'</div></details>').join('')+'</section>').join('')+'</div>'+section('Especialidade','<p>Um ponto nos níveis '+a.marcos.join(', ')+'. As escolhas são independentes e não recebem os bônus dos emblemas.</p><ul class="pg-effects">'+a.especialidade.map((x,i)=>'<li>'+attributeVisual(treeAttributeIds.especialidade[i],x)+'</li>').join('')+'</ul>')+section('Emblemas dos grupos','<p>Bônus de '+a.selos_bonus_pct.slice(1).join('%, ')+'% conforme o tipo, dividido entre os atributos selecionados. O emblema corrompido beneficia um único atributo e penaliza o ramo pareado em '+a.selo_corrompido_penalidade_pct+'%; exige que o ramo penalizado tenha investimento.</p>')+'<p class="pg-note">Os valores exibidos são os ganhos por nó da rede de cinco grupos, não totais acumulados. Esta rede está ligada às seis classes com árvore de Mutação. Para as restantes, a distribuição legada possui valores distintos.</p>'
}
const legacyNames={pv_percentual:'PV máximos (%)',resistencia_geral:'Resistência Física e Mágica',barreira:'Barreira',curas_recebidas:'Curas Recebidas',armadura_percentual:'Armadura inicial (% PV)',dano_fisico:'Dano Físico',dano_elemental:'Dano Mágico',dano_corpo_a_corpo:'Dano Corpo a Corpo',dano_a_distancia:'Dano à Distância',pontos_de_vida:'PV brutos',controle:'Controle',evasao:'Evasão',bloqueio_e_esquiva:'Controle e Evasão',vontade:'Vontade',iniciativa:'Iniciativa',acerto_critico:'Acerto Crítico',parada:'Parada',cura:'Cura',resistencia_critica:'Resistência Crítica',resistencia_costas:'Resistência Costas',pa:'PA',pm_e_dano:'PM e dano',alcance_e_dano:'Alcance e dano',pe:'PE',danos_infligidos:'Dano Causado'};
function legacyLine(id,d){
 if(id==='controle'||id==='evasao')return '+6 · em revisão (o campo aplicado diverge do nome exibido)';
 if(d.especial==='barreira')return '+1 carga de Barreira';
 if(d.especial==='pv_percentual'||d.especial==='armadura_percentual'||d.especial==='parada')return '+'+pct(d.valor_especial);
 if(d.especial==='iniciativa')return '+'+fmt(d.valor_especial);
 const keys={resistencia_fisica:'Res. Física',resistencia_magica:'Res. Mágica',acerto_critico:'Crítico',curas_recebidas:'Curas Recebidas',dano_causado:'Dano Causado',dano_fisico:'Dano Físico',dano_magico:'Dano Mágico',dano_corpo_a_corpo:'Corpo a Corpo',dano_distancia:'Distância',max_hp:'PV',max_pa:'PA',max_pm:'PM',max_pe:'PE',alcance_bonus:'Alcance',esquiva:'Controle',bloqueio:'Evasão',vontade:'Vontade',cura:'Cura',resistencia_critica:'Resistência Crítica',resistencia_costas:'Resistência Costas'};
 const perc=new Set(['resistencia_fisica','resistencia_magica','acerto_critico','curas_recebidas','dano_causado']);
 return Object.entries(d.efeitos||{}).map(([k,v])=>'+'+(perc.has(k)?pct(v):fmt(v))+' '+(keys[k]||k)).join(' · ')
}
function legacy(data){
 const names={vitalidade:'Vitalidade',potencia:'Potência',mobilidade:'Mobilidade',precisao:'Precisão',principal:'Principal'};
 return '<details class="pg-panel pg-expand"><summary><b>Distribuição legada</b><span aria-hidden="true">⌄</span></summary><p>Para classes fora da rede atual, consultar o sistema de distribuição de pontos anterior.</p>'+Object.entries(data.atributos.legacy).map(([k,g])=>'<h4>'+text(names[k])+'</h4><dl class="pg-legacy-list">'+Object.entries(g).map(([id,d])=>'<div><dt>'+text(legacyNames[id]||id)+'</dt><dd>'+text(legacyLine(id,d))+'<small>'+ (d.limite===-1?'Sem limite':'Limite '+fmt(d.limite))+'</small></dd></div>').join('')+'</dl>').join('')+'</details>'
}
function buildProgression(root,data,deps,initialTab){
 const p=data.progressao;let n=getLevel(deps),mode=initialTab==='atributos'?'attributes':'xp';
 root.innerHTML='<div class="pg-content">'+heading('Progressão','Níveis, experiência, base universal e árvores de atributos.')+'<div class="pg-segments pg-page-segments" role="group" aria-label="Parte da progressão"><button type="button" data-pg-mode="xp" aria-pressed="true">Nível e XP</button><button type="button" data-pg-mode="attributes" aria-pressed="false">Atributos</button></div><div class="pg-level-control"><label for="pg-level">Nível de consulta</label><input id="pg-level" type="number" min="1" max="100" inputmode="numeric" value="'+n+'"><div class="pg-level-presets">'+[1,6,25,50,75,100].map(k=>'<button type="button" data-pg-level="'+k+'" aria-label="Consultar nível '+k+'">'+k+'</button>').join('')+'</div></div><div id="pg-level-output"></div><div id="pg-xp-detail">'+section('Como ganhar XP','<p>O perfil inicia no nível '+p.nivel_inicial_perfil+'; nível máximo '+p.nivel_maximo+'. A vitória concede XP; derrota e abandono não.</p><p>O ganho usa os monstros originais do encontro, o nível médio dos inimigos, a categoria, o multiplicador do modo e o Potencial Evolutivo (EVO).</p><dl class="pg-facts">'+Object.entries(p.fatores_xp_tipo).map(([k,v])=>'<div><dt>'+text(({mob:'Monstro',raro:'Raro',boss:'Chefe',ameaca_genetica:'Ameaça Genética',arquimonstro:'Arquimonstro'})[k]||k)+'</dt><dd>×'+fmt(v)+'</dd></div>').join('')+'</dl><p>Diferença de nível até '+p.diferenca_sem_penalidade+': sem penalidade; a partir de '+p.diferenca_multiplicador_minimo+', o multiplicador chega a '+pct(p.multiplicador_diferenca_minimo)+'. Entre os dois valores, reduz progressivamente. Cada ponto de EVO acrescenta '+p.evo_bonus_pct_por_ponto+'% de XP.</p>')+'<details class="pg-panel pg-expand"><summary><b>Tabela completa de XP</b><span aria-hidden="true">⌄</span></summary><div class="pg-xp-table"><table><thead><tr><th>Nível</th><th>XP acumulada</th><th>Próximo</th></tr></thead><tbody>'+p.xp.map(r=>'<tr><th scope="row">'+r.nivel+'</th><td>'+fmt(r.xp_piso)+'</td><td>'+(r.nivel===100?'—':fmt(r.xp_proximo))+'</td></tr>').join('')+'</tbody></table></div></details></div><div id="pg-attribute-detail" hidden>'+section('Distribuição de atributos','<p>Um ponto a cada nível, em rotação fixa de Vitalidade, Potência, Mobilidade e Precisão. Consulte os ganhos por nó em cada ramo.</p><button type="button" class="btn" data-open-glossary data-glossary-category="attributes">Abrir glossário de atributos</button>')+branches(data)+legacy(data)+'</div></div>';
 const input=root.querySelector('#pg-level'),output=root.querySelector('#pg-level-output'),xp=root.querySelector('#pg-xp-detail'),attributes=root.querySelector('#pg-attribute-detail');
 function paint(){
  input.value=n;output.innerHTML=mode==='xp'?xpLevel(p,n):attrLevel(data,n);
  xp.hidden=mode!=='xp';attributes.hidden=mode!=='attributes';
  for(const b of root.querySelectorAll('[data-pg-mode]'))b.setAttribute('aria-pressed',String(b.dataset.pgMode===mode));
  for(const b of root.querySelectorAll('[data-pg-level]'))b.setAttribute('aria-pressed',String(Number(b.dataset.pgLevel)===n));
 }
 for(const b of root.querySelectorAll('[data-pg-mode]'))b.addEventListener('click',()=>{mode=b.dataset.pgMode;paint()});
 for(const b of root.querySelectorAll('[data-pg-level]'))b.addEventListener('click',()=>{n=clampLevel(b.dataset.pgLevel);saveLevel(n,deps);paint()});
 input.addEventListener('change',()=>{n=clampLevel(input.value);saveLevel(n,deps);paint()});paint();
}
function buildInventory(root,data){
 const i=data.inventario;
 root.innerHTML='<div class="pg-content">'+heading('Inventário','Baú Universal compartilhado pelas classes.')+'<div class="pg-stock-summary"><div><strong>'+i.total_slots+'</strong><small>slots no total</small></div><div><strong>'+i.abas+'</strong><small>abas</small></div><div><strong>'+i.slots_por_aba+'</strong><small>slots por aba</small></div></div>'+section('Organizar itens','<ul class="pg-effects"><li>Buscar e filtrar itens por categoria, raridade e nível.</li><li>Ordenar por posição, nome, raridade, nível, quantidade ou categoria.</li><li>Mover itens entre abas, juntar ou dividir pilhas, selecionar múltiplas pilhas.</li><li>Bloquear pilhas individuais para protegê-las de movimentação e descarte; confirmar antes de excluir.</li><li>Consultar o item selecionado em sua ficha, com quantidade e metadados.</li></ul>')+section('Genomas equipados','<p>Quatro espaços fixos por classe, um por raridade. Genomas ativos são conjuráveis em combate; os passivos atuam conforme suas condições.</p><div class="pg-stock-genomes">'+Object.keys(rarities).map(k=>'<div style="--rarity:'+rarities[k][1]+'"><img src="art/genomas/'+k+'.png" alt="" width="42" height="42">'+rarity(k)+'</div>').join('')+'</div><a class="btn pg-primary-link" href="#/jogo/genomas">Consultar catálogo de Genomas ›</a>')+section('Cápsulas Genéticas','<p>Guardadas no Baú Universal. A cápsula da família correspondente é consumida para iniciar o combate contra sua Quimera no Regenerador Celular.</p>')+section('Limites da versão atual','<p><b>Equipamentos:</b> catálogo e dados legados preservados, mas sistema desligado no fluxo normal (sem saque nem bônus).</p><p><b>Nova Matriz de Genomas:</b> prévia visual; esta interface ainda não aplica os novos encaixes ao combate nem cria novas regras de equipagem.</p><p><b>Outros tipos:</b> a infraestrutura de armazenamento aceita recursos, consumíveis, missões e itens adicionais, mas não significa que exista um sistema de economia, crafting ou missões já disponível.</p>')+'</div>';
}
export function renderProgression(root,sectionName,data,deps={}){
 if(!root||!data)throw new Error('Progressão: contêiner ou dados ausentes');
 let [section,id]=String(sectionName||'progressao').split('/');id=id||deps.detail||deps.id||'';
 try{id=decodeURIComponent(id)}catch{}
 if(section==='genomas')buildGenomes(root,data,id);
 else if(section==='inventario')buildInventory(root,data);
 else buildProgression(root,data,deps,id);
 return root;
}

export const mountProgression=renderProgression;
