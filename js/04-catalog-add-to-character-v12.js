function addCatalogItem(kind,index){
 const map={weaponry:'weaponryData',artifact:'artifactData',ash:'ashData',spirit:'spiritData'};
 let arr=Array.isArray(window.ELDEN_CATALOG_DATA?.[kind])?window.ELDEN_CATALOG_DATA[kind]:[];
 const node=document.getElementById(map[kind]);
 if(!arr.length&&node){try{arr=JSON.parse(node.textContent)}catch(e){alert('Не удалось прочитать запись.');return}}
 const seen=new Set();arr=arr.filter(x=>{const k=String(x.title||x.ash||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru');if(!k||seen.has(k))return false;seen.add(k);return true});
 const x=arr[index];if(!x)return;
 let item={name:x.title||x.ash,qty:1,category:kind==='weaponry'?'Вооружение':kind==='artifact'?'Артефакт':kind==='ash'?'Пепел войны':'Прах духов',source:x.source||'Книга',description:x.body||'',catalogType:kind};
 if(kind==='ash'){item.name=x.ash||x.title;item.description=`Пепел: ${x.ash}\nСродство: ${x.affinity}\nСовместимое оружие: ${x.compatible}\nНавык: ${x.skillName}\nСтоимость: ${x.skillCost||'—'} ОЗ\n\n${x.skillDescription||'Отдельное описание навыка в книге не найдено.'}`;item.affinity=x.affinity;item.compatible=x.compatible;}
 const c=char();c.items=c.items||[];const existing=c.items.find(z=>z.name===item.name&&z.catalogType===item.catalogType);
 if(existing)existing.qty=(Number(existing.qty)||1)+1;else c.items.push(item);
 save();if(document.getElementById('personalList'))renderPersonal();
 alert(`«${item.name}» добавлен в лист персонажа: ${c.name||'Персонаж '+(current+1)}.`);
}