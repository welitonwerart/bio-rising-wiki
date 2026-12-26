import {mountStateSearch} from './states-search.js?v=11'

// URL stays on the current class/ficha. An owned history entry restores search on Back.
export function initHeaderSearch(index,deps){
 const header=document.querySelector('.site-header'),row=header.querySelector('.header-row'),trigger=document.querySelector('#state-nav'),classTrigger=document.querySelector('#class-trigger'),form=document.querySelector('#header-search-form'),input=document.querySelector('#state-query'),cancel=document.querySelector('#header-search-cancel'),panel=document.querySelector('#header-search-results');
 const key='brtInlineSearch';let opened=false,restoring=false,closing=false,scrollFrame=0;
 const normalizedHash=()=>location.hash||'#/classes';
 const marker=()=>history.state?.[key];
 const blank={term:'',filter:'all',relation:'all',scroll:0};
 const save=s=>{const m=marker();if(!opened||restoring||!m||m.baseHash!==normalizedHash())return;history.replaceState({...history.state,[key]:{...m,...s}},'',location.href)};
 const renderer=mountStateSearch(panel,index,{...deps,inlineInput:input,onState:save});
 function fit(){const h=window.visualViewport?.height||innerHeight,top=header.getBoundingClientRect().bottom,dock=document.querySelector('.global-dock')?.getBoundingClientRect(),reserve=dock&&dock.bottom<=h+5&&dock.bottom>h/2?Math.max(12,h-dock.top+8):12;panel.style.setProperty('--available-search',Math.max(112,h-top-reserve)+'px')}
 function paint(open){
  opened=open;header.classList.toggle('search-expanded',open);row.classList.toggle('search-expanded',open);trigger.setAttribute('aria-expanded',String(open));
  for(const el of [form,panel]){el.inert=!open;el.setAttribute('aria-hidden',String(!open))}
  classTrigger.inert=open;trigger.inert=open;
  if(open)fit();else input.blur();
 }
 function show(m,focus=false){restoring=true;paint(true);renderer.restore(m);restoring=false;if(focus)input.focus({preventScroll:true});else requestAnimationFrame(()=>{if(opened)panel.scrollTop=m.scroll||0})}
 function hide(focus=false){if(!opened)return;paint(false);if(focus)trigger.focus({preventScroll:true})}
 function open(){if(opened||closing)return;const existing=marker();if(existing?.baseHash===normalizedHash()){show(existing,true);return}const m={...blank,baseHash:normalizedHash(),owned:true};history.pushState({...history.state,[key]:m},'',location.href);show(m,true)}
 function dismiss(focus=true){if(!opened)return;renderer.remember();const m=marker();hide(focus);if(m?.owned&&m.baseHash===normalizedHash()){closing=true;history.back()}else if(m){const s={...history.state};delete s[key];history.replaceState(s,'',location.href)}}
 function reconcile(){closing=false;const m=marker();if(m?.baseHash===normalizedHash()){if(!opened)show(m,false)}else if(opened){renderer.remember();hide(false)}}
 trigger.addEventListener('click',e=>{e.preventDefault();open()});cancel.addEventListener('click',()=>dismiss(true));
 panel.addEventListener('click',e=>{const link=e.target.closest('a.search-result');if(!link||!opened)return;if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();save(renderer.snapshot());if(link.hash===normalizedHash()){dismiss(true);return}hide(false);location.hash=link.hash});
 panel.addEventListener('scroll',()=>{if(!opened||scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;save(renderer.snapshot())})},{passive:true});
 document.addEventListener('click',e=>{
  if(!opened||header.contains(e.target)||document.querySelector('dialog[open]'))return;
  const destination=e.target.closest('#wiki-destinations a[data-destination]:not(#state-nav)');
  if(destination){e.preventDefault();e.stopImmediatePropagation();const dest=destination.hash;renderer.remember();const m=marker();hide(false);if(dest===normalizedHash()){if(m?.owned)history.back();else history.replaceState(null,'',location.href);return}const oldURL=location.href;history.replaceState(null,'',dest);window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));return}
  e.preventDefault();e.stopImmediatePropagation();dismiss(false)
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();dismiss(true)}},true);
 window.addEventListener('popstate',reconcile);window.addEventListener('hashchange',reconcile);window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
 if(marker()?.baseHash===normalizedHash())show(marker(),false);
 return {openLegacy(term){const m={...blank,term,baseHash:normalizedHash(),owned:false};history.replaceState({...history.state,[key]:m},'',location.href);show(m,false)},dismiss};
}