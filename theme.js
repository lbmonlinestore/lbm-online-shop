(function(){
 "use strict";
 function forceLight(){
  var root=document.documentElement;
  root.classList.add("lbm-light-theme");
  root.classList.remove("lbm-dark-theme");
  root.style.colorScheme="light";
  if(document.body){
   document.body.classList.add("lbm-light-theme");
   document.body.classList.remove("lbm-dark-theme");
   document.body.style.colorScheme="light";
  }
  document.querySelectorAll("[data-lbm-theme-toggle],#lbm-theme-toggle,.lbm-theme-toggle").forEach(function(el){el.remove();});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",forceLight,{once:true});
 else forceLight();
})();
