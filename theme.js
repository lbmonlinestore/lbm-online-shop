(function(){
 "use strict";
 function forceLight(){
  var root=document.documentElement,body=document.body;
  root.classList.add("lbm-light-theme");root.classList.remove("lbm-dark-theme");root.style.colorScheme="light";
  if(body){body.classList.add("lbm-light-theme");body.classList.remove("lbm-dark-theme");body.style.colorScheme="light";}
  document.querySelectorAll("[data-lbm-theme-toggle],#lbm-theme-toggle,.lbm-theme-toggle").forEach(function(el){el.remove();});
 }
 function setup(){forceLight();var observer=new MutationObserver(forceLight);observer.observe(document.documentElement,{attributes:true,attributeFilter:["class"],childList:true,subtree:true});}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();
