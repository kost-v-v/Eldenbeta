// v4: keep a full-frame source image separately from the square sheet portrait.
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 let img=null,zoom=1,x=0,y=0,drag=null,targetSlot=0,loadToken=0;
 function currentChar(){return typeof window.char==='function'?window.char():null}
 function paintPortrait(){
  const el=$('heroAvatar'),c=currentChar();if(!el||!c)return;
  const src=typeof c.avatarData==='string'?c.avatarData:'';
  let picture=el.querySelector('img.sheet-avatar-image');
  if(!src){picture?.remove();el.textContent='✦';el.classList.remove('has-photo');return}
  if(!picture){picture=document.createElement('img');picture.className='sheet-avatar-image';picture.alt='Портрет персонажа';el.replaceChildren(picture)}
  if(picture.src!==src)picture.src=src;
  el.classList.add('has-photo');
 }
 const originalRender=window.renderSheetHero;
 if(typeof originalRender==='function')window.renderSheetHero=function(){const r=originalRender.apply(this,arguments);paintPortrait();return r};
 function closeCrop(){loadToken++;if($('avatarCropModal'))$('avatarCropModal').hidden=true;img=null;targetSlot=0;if($('characterPhotoInput'))$('characterPhotoInput').value=''}
 function draw(){
  if(!img)return;const c=$('avatarCropCanvas'),ctx=c.getContext('2d'),w=640,h=640,scale=Math.max(w/img.width,h/img.height)*zoom,dw=img.width*scale,dh=img.height*scale;
  x=Math.min(0,Math.max(w-dw,x));y=Math.min(0,Math.max(h-dh,y));ctx.clearRect(0,0,w,h);ctx.fillStyle='#090807';ctx.fillRect(0,0,w,h);ctx.drawImage(img,x,y,dw,dh);
 }
 function compactOriginal(sourceImage){
  const max=1600,scale=Math.min(1,max/Math.max(sourceImage.width,sourceImage.height));
  const w=Math.max(1,Math.round(sourceImage.width*scale)),h=Math.max(1,Math.round(sourceImage.height*scale));
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  canvas.getContext('2d').drawImage(sourceImage,0,0,w,h);
  return canvas.toDataURL('image/jpeg',.84);
 }
 function save(){
  const source=$('avatarCropCanvas'),out=document.createElement('canvas');out.width=512;out.height=512;out.getContext('2d').drawImage(source,0,0,640,640,0,0,512,512);
  const c=typeof window.characterBySlot==='function'?window.characterBySlot(targetSlot):null;
  if(!c){alert('Исходный лист персонажа больше недоступен. Портрет не сохранён.');closeCrop();return}
  c.avatarData=out.toDataURL('image/jpeg',.84);
  c.avatarOriginalData=compactOriginal(img);
  if(typeof window.save==='function')window.save();
  if(typeof window.renderSheetHero==='function')window.renderSheetHero();
  if(typeof window.renderParty==='function')window.renderParty();
  closeCrop();
 }
 function setupCrop(){
  if($('avatarCropModal'))return;
  const m=document.createElement('div');m.id='avatarCropModal';m.className='avatar-crop-backdrop';m.hidden=true;
  m.innerHTML='<div class="avatar-crop-dialog" role="dialog" aria-modal="true"><div class="avatar-crop-head"><div><small>ПОРТРЕТ ПЕРСОНАЖА</small><h3>Выбери область изображения</h3></div><button class="avatar-crop-close" id="avatarCropX" type="button" aria-label="Закрыть">×</button></div><p>Перетаскивай изображение и настрой масштаб. Новый портрет заменит предыдущий.</p><div class="avatar-crop-stage" id="avatarCropStage"><canvas id="avatarCropCanvas" width="640" height="640"></canvas><i></i></div><label class="avatar-crop-zoom">Масштаб <input id="avatarCropZoom" type="range" min="1" max="3.5" step=".01" value="1"></label><div class="avatar-crop-actions"><button class="btn secondary" id="avatarCropCancel" type="button">Отмена</button><button class="btn" id="avatarCropSave" type="button">Использовать портрет</button></div></div>';
  document.body.appendChild(m);$('avatarCropX').onclick=$('avatarCropCancel').onclick=closeCrop;$('avatarCropSave').onclick=save;$('avatarCropZoom').oninput=e=>{zoom=+e.target.value;draw()};m.onclick=e=>{if(e.target===m)closeCrop()};
  const stage=$('avatarCropStage');stage.onpointerdown=e=>{drag={px:e.clientX,py:e.clientY,x,y};stage.setPointerCapture(e.pointerId)};stage.onpointermove=e=>{if(!drag)return;const f=640/stage.getBoundingClientRect().width;x=drag.x+(e.clientX-drag.px)*f;y=drag.y+(e.clientY-drag.py)*f;draw()};stage.onpointerup=stage.onpointercancel=()=>drag=null;
 }
 window.handleCharacterPhoto=function(e){
  const file=e.target.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')||file.size>12*1024*1024){alert('Выбери изображение размером до 12 МБ.');e.target.value='';return}
  let selectedSlot;try{selectedSlot=typeof window.currentCharacterSlot==='function'?Number(window.currentCharacterSlot()):Number(currentChar()?._slot)}catch(error){alert('Не удалось определить лист персонажа. Выбери персонажа заново.');e.target.value='';return}
  if(!Number.isInteger(selectedSlot)||selectedSlot<1){alert('Не удалось определить лист персонажа. Выбери персонажа заново.');e.target.value='';return}
  const token=++loadToken;
  const reader=new FileReader();reader.onload=()=>{if(token!==loadToken)return;const nextImage=new Image();nextImage.onload=()=>{if(token!==loadToken)return;if(typeof window.characterBySlot!=='function'||!window.characterBySlot(selectedSlot)){alert('Исходный лист персонажа больше недоступен. Портрет не загружен.');return}img=nextImage;targetSlot=selectedSlot;setupCrop();zoom=1;x=y=0;$('avatarCropZoom').value='1';$('avatarCropModal').hidden=false;draw()};nextImage.onerror=()=>{if(token===loadToken)alert('Не удалось прочитать изображение')};nextImage.src=reader.result};reader.onerror=()=>{if(token===loadToken)alert('Не удалось прочитать файл изображения')};reader.readAsDataURL(file);
 };
 function closePreview(){const m=$('avatarPreviewModal');if(m)m.classList.remove('open');document.removeEventListener('keydown',escPreview)}
 function escPreview(e){if(e.key==='Escape')closePreview()}
 window.openAvatarPreview=function(){
  const c=currentChar();if(!c?.avatarData&&!c?.avatarOriginalData)return;
  let m=$('avatarPreviewModal');
  if(!m){m=document.createElement('div');m.id='avatarPreviewModal';m.className='avatar-preview-backdrop';m.innerHTML='<div class="avatar-preview-card" role="dialog" aria-modal="true" aria-label="Портрет персонажа"><button class="avatar-preview-close" type="button" aria-label="Закрыть">×</button><img alt="Портрет персонажа"/></div>';document.body.appendChild(m);m.querySelector('button').onclick=closePreview;m.onclick=e=>{if(e.target===m)closePreview()}}
  m.querySelector('img').src=c.avatarOriginalData||c.avatarData;m.classList.add('open');document.addEventListener('keydown',escPreview);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paintPortrait,{once:true});else paintPortrait();
})();