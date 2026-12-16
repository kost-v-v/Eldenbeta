/* PWA installation helper for iOS, Android and desktop browsers. */
(()=>{
 'use strict';
 const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||window.navigator.standalone===true;
 function registerWorker(){
  if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
  window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(error=>console.warn('[Eldenbeta] Service worker registration failed:',error)),{once:true});
 }
 function addInstallControl(){
  const footer=document.querySelector('.cloud-auth-footer');
  if(!footer||document.getElementById('eldenPwaInstall')||isStandalone())return;
  const button=document.createElement('button');
  button.type='button';button.id='eldenPwaInstall';button.className='btn secondary pwa-install-button';button.textContent='Установить приложение';
  button.setAttribute('aria-label','Установить Eldenbeta как приложение');
  const isAppleMobile=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let installPrompt=null;
  const style=document.createElement('style');style.id='elden-pwa-install-styles';
  style.textContent='.pwa-install-button{margin:8px 8px 0 0;font-size:12px}';
  document.head.appendChild(style);footer.appendChild(button);
  button.addEventListener('click',async()=>{
   if(installPrompt){
    installPrompt.prompt();
    try{const choice=await installPrompt.userChoice;if(choice&&choice.outcome==='accepted')button.hidden=true;}catch(_){}
    installPrompt=null;return;
   }
   if(isAppleMobile)alert('Чтобы установить Eldenbeta на iPhone или iPad:\n\n1. Открой сайт в Safari.\n2. Нажми «Поделиться» (квадрат со стрелкой вверх).\n3. Выбери «На экран Домой».\n4. Включи «Открывать как веб-приложение» и нажми «Добавить».');
   else alert('Открой меню браузера и выбери «Установить приложение» или «Добавить на главный экран».');
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;button.hidden=false;});
  window.addEventListener('appinstalled',()=>{button.hidden=true;installPrompt=null;});
 }
 registerWorker();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addInstallControl,{once:true});else addInstallControl();
})();
