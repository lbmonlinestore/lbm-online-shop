(function(){
 "use strict";
 var key="lbmColourTheme";
 function read(){try{return localStorage.getItem(key)||"dark"}catch(e){return "dark"}}
 function apply(mode){
  mode=mode==="light"?"light":"dark";
  document.documentElement.classList.toggle("lbm-light-theme",mode==="light");
  document.documentElement.classList.toggle("lbm-dark-theme",mode==="dark");
  document.querySelectorAll("[data-lb-theme-toggle]").forEach(function(button){
   button.textContent=mode==="light"?"☾ Dark":"☀ Light";
   button.setAttribute("aria-label",mode==="light"?"Switch to dark theme":"Switch to light theme");
   button.setAttribute("aria-pressed",String(mode==="light"));
  });
 }

 function injectPaymentMethods(){ /* Payment instructions are shown only in checkout after method selection. */ }

 function setup(){
  var header=document.querySelector(".topbar");if(!header){injectPaymentMethods();return;}
  var mount=document.getElementById("lbCustomerAvatarMount");
  var actions=header.querySelector(".lb-row,.lb-catalogue-actions");
  var button=document.createElement("button");
  button.type="button";button.className="lb-theme-toggle";button.setAttribute("data-lb-theme-toggle","");
  button.textContent="☀ Light";button.style.marginLeft="auto";button.style.order="998";
  if(actions){
   if(mount){actions.insertBefore(button,mount);actions.appendChild(mount);}
   else actions.insertBefore(button,actions.lastElementChild||null);
  }else{
   var lastLink=header.querySelector("a:last-of-type");
   if(lastLink)header.insertBefore(button,lastLink);else header.appendChild(button);
  }
  button.addEventListener("click",function(){var next=document.documentElement.classList.contains("lbm-light-theme")?"dark":"light";try{localStorage.setItem(key,next)}catch(e){}apply(next)});
  apply(read());
  injectPaymentMethods();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();