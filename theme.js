(function(){
 "use strict";
 var key="lbmColourTheme";
 function read(){try{return localStorage.getItem(key)||"dark"}catch(e){return "dark"}}
 function save(value){try{localStorage.setItem(key,value)}catch(e){}}
 function apply(value){
  var mode=value==="light"?"light":"dark";
  document.documentElement.classList.toggle("lbm-light-theme",mode==="light");
  document.documentElement.classList.toggle("lbm-dark-theme",mode==="dark");
  document.documentElement.style.colorScheme=mode;
  if(document.body){
   document.body.classList.toggle("lbm-light-theme",mode==="light");
   document.body.classList.toggle("lbm-dark-theme",mode==="dark");
  }
  document.querySelectorAll("[data-lbm-theme-toggle],#lbm-theme-toggle").forEach(function(button){
   button.textContent=mode==="light"?"☾ Dark":"☀ Light";
   button.setAttribute("aria-label",mode==="light"?"Switch to dark theme":"Switch to light theme");
   button.setAttribute("aria-pressed",String(mode==="light"));
  });
 }

 function injectPaymentMethods(){ /* Payment instructions are shown only in checkout after method selection. */ }

 function setup(){
  var header=document.querySelector("header");
  var button=document.getElementById("lbm-theme-toggle");
  if(!button&&header){
   button=document.createElement("button");button.type="button";button.className="lbm-theme-toggle";button.id="lbm-theme-toggle";
   button.setAttribute("data-lbm-theme-toggle","");button.textContent="☀ Light";button.style.marginLeft="auto";
   header.appendChild(button);
  }
  document.querySelectorAll("#lbm-theme-toggle").forEach(function(control){
   if(control.dataset.themeBound)return;control.dataset.themeBound="1";
   control.addEventListener("click",function(){var next=document.body.classList.contains("lbm-light-theme")?"dark":"light";save(next);apply(next)});
  });
  apply(read());
  injectPaymentMethods();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();