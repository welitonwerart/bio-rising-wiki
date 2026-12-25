/* Mobile sheets: gesture starts on the handle/header, not the scrollable body. */
export function sheetHandle(label){return '<button type="button" class="sheet-gesture-handle" aria-label="'+label+' (toque ou arraste para baixo)"><span aria-hidden="true"></span></button>'}
export function bindSheetGesture(sheet,{dragSelector,close,isOpen=()=>sheet.open}){
 const narrow=matchMedia('(max-width:840px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),abort=new AbortController();
 let drag=null,timer=0,suppressUntil=0,dismissing=false;
 function reset(){clearTimeout(timer);timer=0;drag=null;dismissing=false;suppressUntil=0;sheet.classList.remove('sheet-gesture-dragging','sheet-gesture-settling','sheet-gesture-closed','sheet-gesture-interacted');sheet.style.removeProperty('--sheet-gesture-y');}
 function move(y){sheet.style.setProperty('--sheet-gesture-y',y+'px')}
 function finish(dismiss){
  if(!drag)return;
  const moved=drag.moved;drag=null;
  if(!moved)return;
  sheet.classList.add('sheet-gesture-interacted');suppressUntil=performance.now()+400;
  sheet.classList.remove('sheet-gesture-dragging');sheet.classList.add('sheet-gesture-settling');
  if(dismiss){
   dismissing=true;move(sheet.offsetHeight+32);
   timer=setTimeout(()=>{if(!isOpen()){reset();return}sheet.classList.add('sheet-gesture-closed');close();},reduced.matches?80:235);
  }else{
   move(0);timer=setTimeout(()=>{sheet.classList.remove('sheet-gesture-settling');sheet.style.removeProperty('--sheet-gesture-y')},reduced.matches?0:235);
  }
 }
 const on=(event,cb,capture=false)=>sheet.addEventListener(event,cb,{capture,signal:abort.signal});
 on('pointerdown',e=>{
  if(!narrow.matches||!isOpen()||drag||dismissing||!e.isPrimary||e.button!==0)return;
  const handle=e.target.closest('.sheet-gesture-handle'),header=e.target.closest(dragSelector);
  if(!handle&&!header)return;
  if(!handle&&e.target.closest('button,input,a,select,textarea,label,[role="button"]'))return;
  clearTimeout(timer);sheet.classList.remove('sheet-gesture-settling');
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,lastY:e.clientY,lastTime:performance.now(),velocity:0};
  (handle||header).setPointerCapture(e.pointerId);
 });
 on('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dy=e.clientY-drag.y,dx=e.clientX-drag.x;
  if(!drag.moved&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.25){drag.moved=true;finish(false);return}
  if(!drag.moved&&Math.abs(dy)<6)return;
  drag.moved=true;sheet.classList.add('sheet-gesture-dragging');move(Math.max(0,dy));
  const now=performance.now(),elapsed=now-drag.lastTime;if(elapsed>0)drag.velocity=(e.clientY-drag.lastY)/elapsed;drag.lastTime=now;drag.lastY=e.clientY;
 });
 on('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const distance=Math.max(0,e.clientY-drag.y),threshold=Math.min(110,Math.max(65,sheet.offsetHeight*.26));
  const fling=distance>=45&&drag.velocity>.65&&performance.now()-drag.lastTime<100;
  finish(drag.moved&&(distance>=threshold||fling));
 });
 on('pointercancel',e=>{if(drag?.id===e.pointerId)finish(false)});
 on('lostpointercapture',e=>{if(drag?.id===e.pointerId)finish(false)});
 on('click',e=>{
  if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();return}
  if(narrow.matches&&e.target.closest('.sheet-gesture-handle')){e.preventDefault();e.stopImmediatePropagation();close()}
 },true);
 on('close',()=>{if(!sheet.classList.contains('sheet-gesture-closed'))reset()});
 const onResize=()=>{if(!narrow.matches)reset()};narrow.addEventListener('change',onResize);
 return {reset,dispose(){abort.abort();narrow.removeEventListener('change',onResize);reset()}};
}