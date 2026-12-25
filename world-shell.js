/* World navigation and lazy local catalogs. No derived gameplay rules live here. */
const modules={
 bestiario:{name:'Bestiário',title:'Monstros e ameaças',desc:'Famílias, habilidades e fichas dos inimigos.',art:'art/monsters/bacteriofago.png',nav:'bestiario'},
 dungeons:{name:'Dungeons',title:'Dungeons',desc:'Salas, dificuldades e chefes.',art:'art/monsters/cogunexo.png',nav:'modos'},
 modos:{name:'Modos de jogo',title:'Modos de jogo',desc:'Regenerador, Expedição e Arena de Treino.',art:'art/monsters/baoba.png',nav:'modos'},
 progressao:{name:'Progressão',title:'Progressão',desc:'Níveis, XP, atributos e árvores.',art:'art/attributes/pa.png',nav:'inicio'},
 genomas:{name:'Genomas',title:'Genomas',desc:'Catálogo de efeitos e raridades.',art:'art/genomas/prismatico.png',nav:'genomas'},
 inventario:{name:'Inventário',title:'Inventário',desc:'Pilhas, filtros e gerenciamento.',art:'art/world/inventario.svg',nav:'genomas'}
};
const worldRoute=(section='inicio',id='')=>'#/jogo/'+section+(id?'/'+encodeURIComponent(id):'');
const valid=s=>s==='inicio'||Object.hasOwn(modules,s);
const title=s=>modules[s]?.title||'Conteúdo do jogo';
const selected=s=>modules[s]?.nav||'inicio';
const fetchJSON=name=>fetch(name+'?v=1',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(name);return r.json()});
let bestiaryPromise=null,progressPromise=null,revision=0,teardown=null;
const loadBestiary=()=>bestiaryPromise??=(Promise.all([import('./bestiary-content.js?v=3'),fetchJSON('bestiary-data.json')]).catch(e=>{bestiaryPromise=null;throw e}));
const loadProgress=()=>progressPromise??=(Promise.all([import('./progression-content.js?v=2'),fetchJSON('progressao-genomas.json')]).catch(e=>{progressPromise=null;throw e}));
function home(esc){
 const card=key=>{const m=modules[key];return '<a class="world-card" data-world-kind="'+key+'" href="'+worldRoute(key)+'"><span class="world-card-art"><img src="'+esc(m.art)+'" alt="" width="92" height="92" decoding="async"></span><span><strong>'+esc(m.name)+'</strong><small>'+esc(m.desc)+'</small></span><span class="world-arrow" aria-hidden="true">›</span></a>'};
 const glossary='<button type="button" class="world-card world-glossary" data-open-glossary aria-haspopup="dialog"><span class="world-card-art"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6c2 0 2 2 2 2s0-2 2-2h6v14h-6c-2 0-2 2-2 2s0-2-2-2H4zM12 7v13"/></svg></span><span><strong>Glossário</strong><small>Atributos, recursos e estados.</small></span><span class="world-arrow" aria-hidden="true">›</span></button>';
 return '<div class="world-home"><header class="world-heading"><h1>Jogo</h1><p class="lede">Explore o universo e os sistemas do Bio Rising.</p></header><section class="world-group"><h2>Combate e exploração</h2><div class="world-grid">'+card('bestiario')+card('modos')+'</div></section><section class="world-group"><h2>Personagem e recursos</h2><div class="world-grid">'+card('progressao')+card('genomas')+card('inventario')+glossary+'</div></section><p class="world-source-note">Conteúdo extraído do jogo. Itens em desenvolvimento são identificados nas fichas.</p></div>';
}
export function worldLeave(){revision++;if(typeof teardown==='function')teardown();teardown=null}
export async function mountWorld(root,section='inicio',detail='',deps){
 worldLeave();const token=revision;if(!valid(section))section='inicio';
 if(section==='inicio'){root.innerHTML=home(deps.esc);return}
 root.innerHTML='<div class="world-loading" role="status"><span>Carregando '+deps.esc(title(section))+'…</span><div class="world-loading-block"></div><div class="world-loading-block"></div><div class="world-loading-block"></div></div>';
 try{
  const bestiary=['bestiario','dungeons','modos'].includes(section);
  const [m,data]=await(bestiary?loadBestiary():loadProgress());
  if(token!==revision||!root.isConnected)return;
  root.innerHTML=(detail?'':'<div class="world-subhead"><a href="'+worldRoute()+'" class="world-back">‹ Conteúdo</a></div>')+'<div id="world-body"></div>';
  const body=root.querySelector('#world-body');
  const fn=bestiary?m.mountBestiary:m.mountProgression;
  const result=await fn(body,section,data,{...deps,detail,worldRoute});
  const dispose=typeof result==='function'?result:typeof result?.dispose==='function'?()=>result.dispose():null;if(token===revision)teardown=dispose;else dispose?.()
 }catch(e){
  if(token!==revision)return;
  console.error(e);root.innerHTML='<div class="panel world-error"><h2>Não foi possível carregar '+deps.esc(title(section))+'</h2><p>Os dados locais não abriram. Tente novamente.</p><button type="button" class="btn" id="world-retry">Tentar novamente</button><a class="btn" href="'+worldRoute()+'">Voltar</a></div>';
  root.querySelector('#world-retry').addEventListener('click',()=>mountWorld(root,section,detail,deps),{once:true})
 }
}
export {worldRoute,valid as validWorldSection,title as worldTitle,selected as worldSelected};
