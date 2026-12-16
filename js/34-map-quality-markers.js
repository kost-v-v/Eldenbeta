/* Shared map controls: native-resolution zoom and marker editing for every participant. */
(function(){
'use strict';
const $=id=>document.getElementById(id),frame=$('mapFrame'),img=$('worldMapImage');
if(!frame||!img||typeof data==='undefined')return;
mapGM=true;
const master=$('mapMaster');
if(master){master.textContent='Метки доступны всем';master.title='Все участники могут редактировать метки';master.onclick=()=>{mapGM=true;master.textContent='Метки доступны всем';renderMapPins()};}
const priorShow=show;let mapOpened=false;
show=function(id){const saved={s:mapScale,x:mapX,y:mapY};priorShow(id);if(id==='worldmap'&&mapOpened)requestAnimationFrame(()=>{mapScale=saved.s;mapX=saved.x;mapY=saved.y;mapApply()});if(id==='worldmap')mapOpened=true};
const clamp=v=>Math.max(.08,Math.min(1,v));
function zoomAt(x,y,f){const r=frame.getBoundingClientRect(),px=x-r.left,py=y-r.top,old=mapScale,n=clamp(old*f);mapScale=n;mapX=px-(px-mapX)*n/old;mapY=py-(py-mapY)*n/old;mapApply()}
function zoomCenter(f){const r=frame.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,f)}
$('mapZoomIn').onclick=()=>zoomCenter(1.2);$('mapZoomOut').onclick=()=>zoomCenter(1/1.2);$('mapFit').onclick=mapFit;
frame.onwheel=e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.15:1/1.15)};
function coords(x,y){if(!img.naturalWidth||!img.naturalHeight)return null;const r=frame.getBoundingClientRect(),a=(x-r.left-mapX)/mapScale/img.naturalWidth,b=(y-r.top-mapY)/mapScale/img.naturalHeight;return a>=0&&b>=0&&a<=1&&b<=1?{x:a,y:b}:null}
function place(x,y){const p=coords(x,y);if(!p)return;if(mapMoveIndex!==null&&data.mapMarks[mapMoveIndex]){Object.assign(data.mapMarks[mapMoveIndex],p);mapMoveIndex=null;save();renderMapPins();$('mapDetails').textContent='Метка перемещена.';return}
const type=$('mapMarkMode')?.value||'place',ci=$('mapMarkCharacter')?.value;let name=type==='player'?(data.chars[Number(ci)]?.name||prompt('Имя персонажа для метки')):prompt(type==='target'?'Название цели':'Название отметки');if(!name)return;const desc=prompt('Описание / примечание (необязательно)')||'';data.mapMarks=data.mapMarks||[];data.mapMarks.push({x:p.x,y:p.y,name,type,desc,charIndex:type==='player'?Number(ci):null});save();renderMapPins();$('mapDetails').textContent='Метка добавлена.'}
frame.oncontextmenu=e=>{e.preventDefault();if(!e.target.closest('.map-pin'))place(e.clientX,e.clientY)};
let add=$('mapAddMarker');if(!add){add=document.createElement('button');add.id='mapAddMarker';add.type='button';add.className='btn';add.textContent='＋ Поставить метку';$('mapFit').insertAdjacentElement('afterend',add)}
let pending=false;add.onclick=()=>{pending=!pending;add.classList.toggle('active',pending);add.textContent=pending?'Нажми на карту…':'＋ Поставить метку';$('mapDetails').textContent=pending?'Коснись нужного места на карте.':'Выбери отметку на карте.'};
const active=new Map();let gesture=null;
frame.onpointerdown=e=>{if(e.target.closest('.map-pin')||(e.pointerType==='mouse'&&e.button!==0))return;frame.setPointerCapture?.(e.pointerId);active.set(e.pointerId,{x:e.clientX,y:e.clientY});if(active.size===1)gesture={kind:'pan',x:e.clientX,y:e.clientY,mx:mapX,my:mapY,moved:false};else if(active.size===2){const a=[...active.values()],d=Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)||1;gesture={kind:'pinch',d,s:mapScale,mx:mapX,my:mapY,cx:(a[0].x+a[1].x)/2,cy:(a[0].y+a[1].y)/2}}};
frame.onpointermove=e=>{if(!active.has(e.pointerId))return;active.set(e.pointerId,{x:e.clientX,y:e.clientY});if(active.size===2){const a=[...active.values()],d=Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)||1,cx=(a[0].x+a[1].x)/2,cy=(a[0].y+a[1].y)/2,r=frame.getBoundingClientRect(),n=clamp(gesture.s*d/gesture.d),k=n/gesture.s;mapScale=n;mapX=cx-r.left-((gesture.cx-r.left)-gesture.mx)*k;mapY=cy-r.top-((gesture.cy-r.top)-gesture.my)*k;mapApply()}else if(gesture?.kind==='pan'){if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>4)gesture.moved=true;mapX=gesture.mx+e.clientX-gesture.x;mapY=gesture.my+e.clientY-gesture.y;mapApply()}};
function finish(e){const tap=active.size===1&&gesture?.kind==='pan'&&!gesture.moved;active.delete(e.pointerId);if(tap&&(pending||mapMoveIndex!==null)&&!e.target.closest('.map-pin')){place(e.clientX,e.clientY);pending=false;add.classList.remove('active');add.textContent='＋ Поставить метку'}if(!active.size)gesture=null;else if(active.size===1){const p=[...active.values()][0];gesture={kind:'pan',x:p.x,y:p.y,mx:mapX,my:mapY,moved:true}}}
frame.onpointerup=finish;frame.onpointercancel=finish;
const filter=$('mapFilter');if(filter)filter.onchange=renderMapPins;
renderMapPins();
})();