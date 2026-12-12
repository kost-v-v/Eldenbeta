/* Spell effect-only descriptions and robust catalog text layout for desktop/mobile. */
(()=>{
 'use strict';

 // Keep the Grimoire description verbatim. The introductory lore and the
 // rules text are both part of the spell's description and must be displayed.
 window.eldenbetaSpellEffectText=raw=>String(raw??'');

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
