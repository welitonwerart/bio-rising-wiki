const trigger=document.querySelector('#wiki-update-trigger'),menu=document.querySelector('#wiki-update-menu'),action=document.querySelector('#wiki-update-action'),version=document.querySelector('#wiki-update-version'),status=document.querySelector('#wiki-update-status');
const inApp=location.hostname==='appassets.androidplatform.net',apk='https://github.com/welitonwerart/bio-rising-wiki/releases/download/android-v1.1.2/Bio-Rising-Wiki.apk';
let native=window.__brtWikiUpdate||null;
function paint(){
 if(native){version.textContent=native.version;status.textContent=native.message;action.href='/wiki/__update';action.querySelector('span').textContent=native.busy?'Verificando…':'Verificar atualização';action.setAttribute('aria-disabled',String(!!native.busy));return}
 version.textContent='Wiki v50';status.textContent=inApp?'Instale a versão mais recente do aplicativo para verificar atualizações por aqui.':'Recarregue a wiki para consultar o conteúdo publicado.';
 action.href=inApp?apk:location.href;action.querySelector('span').textContent=inApp?'Atualizar aplicativo':'Atualizar página';action.setAttribute('aria-disabled','false');
}
function close(restore=false){if(menu.hidden)return;menu.hidden=true;trigger.setAttribute('aria-expanded','false');if(restore)trigger.focus({preventScroll:true})}
trigger.addEventListener('click',()=>{if(!menu.hidden){close();return}paint();menu.hidden=false;trigger.setAttribute('aria-expanded','true')});
action.addEventListener('click',event=>{if(action.getAttribute('aria-disabled')==='true'){event.preventDefault();return}if(!inApp){event.preventDefault();location.reload()}});
document.addEventListener('pointerdown',event=>{if(!menu.hidden&&!menu.contains(event.target)&&!trigger.contains(event.target))close()},true);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();close(true)}});
window.addEventListener('hashchange',()=>close());window.addEventListener('brt-native-update',event=>{native=event.detail;paint()});
paint();
