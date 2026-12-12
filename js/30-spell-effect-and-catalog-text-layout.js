/* Spell effect-only descriptions and robust catalog text layout for desktop/mobile. */
(()=>{
 'use strict';

 // Catalog descriptions often start with lore/flavour text. The sheet popup
 // already displays spell metadata separately, so keep only the rules/effect
 // portion when a recognized lore preamble is present.
 const loreStart=/^(?:молитва(?:\s|$)|одна из молитв(?:\s|$)|высшая молитва(?:\s|$)|одни из чар(?:\s|$)|чары(?:\s|$)|магия(?:\s|$))/i;
 const effectStart=/^(?:вы(?:\s|$)|ваш(?:а|е|и|его|ему|им)(?:\s|$)|в вашей(?:\s|$)|из вашей(?:\s|$)|цель[,.\s]|существо[,.\s]|каждое(?:\s|$)|каждый(?:\s|$)|все выбранные(?:\s|$)|до (?:\d+|шести)(?:\s|$)|на время(?:\s|$)|пока(?:\s|$)|когда(?:\s|$)|совершите(?:\s|$)|бросьте(?:\s|$)|выберите(?:\s|$)|коснитесь(?:\s|$)|опишите(?:\s|$)|назовите(?:\s|$)|перед вами(?:\s|$)|вокруг вас(?:\s|$)|в области(?:\s|$)|согласное(?:\s|$)|видимое(?:\s|$)|невидимое(?:\s|$)|любое(?:\s|$)|любая(?:\s|$)|любые(?:\s|$)|в точке(?:\s|$)|в пределах(?:\s|$)|появляется(?:\s|$)|возникает(?:\s|$)|создаётся(?:\s|$)|создается(?:\s|$)|создаёт(?:\s|$)|создает(?:\s|$)|выбранное вами(?:\s|$)|аура(?:\s|$)|красная молния(?:\s|$)|над вашей головой(?:\s|$)|пузыри(?:\s|$)|из выбранной вами(?:\s|$)|из вашей спины(?:\s|$)|из вашей руки(?:\s|$)|из вашей ладони(?:\s|$)|три сияющих(?:\s|$)|три огромных(?:\s|$)|бонусным действием(?:\s|$)|магическая тьма(?:\s|$)|мстительные духи(?:\s|$)|кристаллы(?:\s|$)|разряд молнии(?:\s|$)|сияние(?:\s|$)|подобное пламени(?:\s|$)|ваша молитва(?:\s|$)|ваш голос(?:\s|$)|вспышка(?:\s|$)|огромный(?:\s|$)|магический(?:\s|$)|энергия(?:\s|$)|избранное(?:\s|$)|наконечник(?:\s|$)|над вами(?:\s|$)|на вашей ладони(?:\s|$)|все существа(?:\s|$)|каждая нить(?:\s|$)|существо, которого(?:\s|$)|до шести(?:\s|$)|из вашей головы(?:\s|$)|три огромных сияющих(?:\s|$)|оружие ближнего боя(?:\s|$)|облако(?:\s|$)|сфера(?:\s|$)|молния(?:\s|$)|три сияющих клинка(?:\s|$)|три огромных сияющих клинка(?:\s|$)|из выбранной точки(?:\s|$)|наконечника вашего посоха(?:\s|$)|бонусным действием(?:\s|$)|каждый осколок(?:\s|$)|мстительные духи(?:\s|$)|пламя собирается(?:\s|$)|создаёт перед заклинателем(?:\s|$)|создаёт вокруг заклинателя(?:\s|$))/i;
 function spellEffectText(raw){
  const value=String(raw??'').replace(/\r\n?/g,'\n').trim();
  if(!value||!loreStart.test(value))return value;
  const sentences=value.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[value];
  const index=sentences.findIndex((part,i)=>i>0&&effectStart.test(part.trim().replace(/^[»"'“”«\s]+/,'')));
  if(index<0)return value;
  return sentences.slice(index).join(' ').replace(/\s+/g,' ').trim();
 }
 window.eldenbetaSpellEffectText=spellEffectText;

 // Audit fixes for weaponry, artifacts and Ashes of War descriptions.
 // Keep source wording intact; only make wrapping, widths and spacing stable.
 if(!document.getElementById('eldenbeta-catalog-readable-text')){
  const style=document.createElement('style');
  style.id='eldenbeta-catalog-readable-text';
  style.textContent=`
   #weaponryIndex,#artifactIndex,#ashIndex,
   #weaponryResults,#artifactResults,#ashResults,
   #weaponryResults .db-entry,#artifactResults .db-entry,#ashResults .db-entry,
   #weaponryResults .db-entry>summary,#artifactResults .db-entry>summary,#ashResults .db-entry>summary,
   #weaponryResults .db-entry-body,#artifactResults .db-entry-body,#ashResults .db-entry-body,
   #ashResults .ash-fields,#ashResults .ash-fields>div,#ashResults .ash-description{
    min-width:0!important;max-width:100%!important;box-sizing:border-box!important;
   }
   #weaponryResults .db-entry-body,#artifactResults .db-entry-body,#ashResults .db-entry-body,
   #weaponryResults .db-entry-body p,#artifactResults .db-entry-body p,#ashResults .db-entry-body p,
   #ashResults .ash-description p{
    white-space:normal!important;text-align:left!important;text-align-last:auto!important;
    text-justify:auto!important;overflow-wrap:anywhere!important;word-break:normal!important;
    hyphens:auto!important;line-height:1.68!important;
   }
   #weaponryResults .db-entry>summary>div,#artifactResults .db-entry>summary>div,#ashResults .db-entry>summary>div,
   #weaponryResults .db-entry-title,#artifactResults .db-entry-title,#ashResults .db-entry-title,
   #weaponryResults .db-entry-meta,#artifactResults .db-entry-meta,#ashResults .db-entry-meta{
    min-width:0!important;max-width:100%!important;overflow-wrap:anywhere!important;
   }
   #weaponryResults .db-entry-body,#artifactResults .db-entry-body,#ashResults .db-entry-body{
    padding:14px 16px 17px!important;
   }
   @media(max-width:760px){
    #weaponryResults .db-entry-body,#artifactResults .db-entry-body,#ashResults .db-entry-body{padding:12px 13px 14px!important;font-size:13px!important;line-height:1.62!important}
    #weaponryResults .db-entry>summary,#artifactResults .db-entry>summary,#ashResults .db-entry>summary{gap:8px!important;padding:12px!important}
    #weaponryResults .db-entry>summary:after,#artifactResults .db-entry>summary:after,#ashResults .db-entry>summary:after{flex:0 0 auto;margin-left:4px}
    #weaponryResults .ash-fields{grid-template-columns:minmax(0,1fr)!important;gap:8px!important;padding:10px 0!important}
    #weaponryResults .ash-fields .ash-description{grid-column:1!important}
    #weaponryResults .ash-fields>div{padding:10px!important}
    #weaponryResults .catalog-actions .btn,#artifactResults .catalog-actions .btn,#ashResults .catalog-actions .btn{
     width:100%!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;
    }
   }
  `;
  document.head.appendChild(style);
 }
})();
