(function(){
 const $=id=>document.getElementById(id);
 const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
 // A weapon skill and the matching Ash of War are one combat ability in the character sheet.
 const previousAdd=window.addCombatAbility;
 window.addCombatAbility=function(item){const c=char();c.combatAbilities=Array.isArray(c.combatAbilities)?c.combatAbilities:[];const key=norm(item.name);const old=c.combatAbilities.find(x=>norm(x.name)===key);if(old){if((!old.description||old.description.includes('не найдено'))&&item.description)old.description=item.description;if((!Number(old.cost))&&Number(item.cost))old.cost=Number(item.cost);if(!old.source)old.source=item.source;save();renderCombatAbilities();return;}c.combatAbilities.push(item);save();renderCombatAbilities()};
 // Merge treasury and squad runes into one navigation section without changing their data IDs.
 function mergeTreasury(){const shared=$('shared'),treasury=$('treasury');if(!shared||!treasury||$('treasuryMerged'))return;const nav=document.querySelector('.navbtn[data-view="shared"]');if(nav)nav.textContent='▣ Сокровищница и руны';const oldNav=document.querySelector('.navbtn[data-view="treasury"]');if(oldNav)oldNav.remove();const h=shared.querySelector('h2');if(h)h.textContent='Сокровищница и руны отряда';const wrap=document.createElement('div');wrap.id='treasuryMerged';wrap.className='treasury-merged';const title=document.createElement('h3');title.textContent='Руны отряда';wrap.appendChild(title);while(treasury.firstChild)wrap.appendChild(treasury.firstChild);shared.appendChild(wrap);treasury.remove();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mergeTreasury,{once:true});else mergeTreasury();
})();
