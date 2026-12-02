/* Shared LBM payment configuration. Public checkout reads display settings only.
   MTN/Airtel remain fail-closed until real provider verification is connected. */
(function(){
 "use strict";
 const PROVIDER_VERIFICATION_CONNECTED=false;
 const defaults={
  cash:{enabled:true},
  mtn:{enabled:false,number:"+260 969 034 955",name:"Bernard Mwansa"},
  airtel:{enabled:false,recipients:[{number:"+260 975 004 041",name:"Bernard Mwansa"},{number:"+260 571 662 060",name:"Langson Malama"}]},
  zamtel:{enabled:false,recipient:""},
  bank:{enabled:false,bankName:"",accountName:"",accountNumber:"",branch:""}
 };
 function merge(raw){
  let p=raw;
  try{if(typeof p==="string")p=JSON.parse(p);}catch(e){p=null;}
  if(!p||typeof p!=="object")p={};
  return {
   cash:{enabled:p.cash?.enabled!==false},
   mtn:{enabled:PROVIDER_VERIFICATION_CONNECTED && p.mtn?.enabled===true,number:String(p.mtn?.number||defaults.mtn.number),name:String(p.mtn?.name||defaults.mtn.name)},
   airtel:{enabled:PROVIDER_VERIFICATION_CONNECTED && p.airtel?.enabled===true,recipients:Array.isArray(p.airtel?.recipients)?p.airtel.recipients.filter(x=>x&&x.number&&x.name).slice(0,2):defaults.airtel.recipients},
   zamtel:{enabled:p.zamtel?.enabled===true,recipient:String(p.zamtel?.recipient||"")},
   bank:{enabled:p.bank?.enabled===true,bankName:String(p.bank?.bankName||""),accountName:String(p.bank?.accountName||""),accountNumber:String(p.bank?.accountNumber||""),branch:String(p.bank?.branch||"")}
  };
 }
 window.LBM_PAYMENT_DEFAULTS=defaults;
 window.LBM_PAYMENT_CONFIG_READY=(async function(){
  try{
   if(!window.supabase||!window.supabase.createClient)return merge(defaults);
   const url="https://toovotqrcsulhgdrcsmn.supabase.co";
   const key="sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg";
   const client=window.supabase.createClient(url,key);
   const {data,error}=await client.from("site_settings").select("setting_value").eq("setting_key","payment_methods").maybeSingle();
   if(error)throw error;
   return merge(data?.setting_value||defaults);
  }catch(e){console.warn("LBM payment settings could not be loaded; using safe defaults.",e);return merge(defaults);}
 })();
 window.getLbmPaymentConfig=function(){return window.LBM_PAYMENT_CONFIG_READY;};
})();
