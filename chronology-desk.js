(function(root){
  'use strict';
  function validYear(value,composing){return !composing&&String(value).trim()==='辛酉';}
  function matchYear(stem,branch){for(let year=601;year<=660;year++)if((year-4)%10===stem&&(year-4)%12===branch)return year;return null;}
  function access(step,premiseReady,aligned){
    if(step==='reasoning')return {allowed:true,message:''};
    if(!premiseReady)return {allowed:false,message:'First complete the reasoning paper at the top of the desk. Place both clues before using the calendar.'};
    if(step==='draft'&&!aligned)return {allowed:false,message:'Next align both calendar rings with the anchor year. Then write and assemble the draft.'};
    return {allowed:true,message:''};
  }
  const api={validYear:validYear,matchYear:matchYear,access:access};
  root.NSChronologyDesk=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
