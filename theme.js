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

 function injectPaymentMethods(){
  if(document.getElementById("lbm-shared-payment-methods"))return;
  var section=document.createElement("section");
  section.id="lbm-shared-payment-methods";
  section.className="lbm-shared-payment-methods";
  section.setAttribute("aria-labelledby","lbm-shared-payment-title");
  section.innerHTML='<div class="lbm-shared-payment-inner"><p class="lbm-payment-eyebrow">LBM ONLINE SHOP · PAYMENT OPTIONS</p><h2 id="lbm-shared-payment-title">Payment Methods</h2><p class="lbm-payment-intro">These are the payment methods recognised across LBM Online Shop and Lay-Bay. Always check the recipient name before sending money.</p><div class="lbm-shared-payment-grid"><article class="lbm-shared-payment-card"><h3>MTN MoMo</h3><p class="lbm-payment-recipient">+260 969 034 955</p><p>Bernard Mwansa</p><span class="lbm-payment-state">Recipient details available · verification pending</span></article><article class="lbm-shared-payment-card"><h3>Airtel Money</h3><p class="lbm-payment-recipient">+260 975 004 041</p><p>Bernard Mwansa</p><p class="lbm-payment-recipient">+260 571 662 060</p><p>Langson Malama</p><span class="lbm-payment-state">Recipient details available · verification pending</span></article><article class="lbm-shared-payment-card"><h3>Zamtel Kwacha</h3><p>Recipient details have not yet been supplied.</p><span class="lbm-payment-state is-pending">Setup pending</span></article><article class="lbm-shared-payment-card"><h3>Bank Transfer</h3><p>Bank name and account details have not yet been supplied.</p><span class="lbm-payment-state is-pending">Setup pending</span></article><article class="lbm-shared-payment-card"><h3>Physical Cash</h3><p>Cash on delivery or agreed collection, where offered at checkout.</p><span class="lbm-payment-state">LBM must confirm actual receipt</span></article></div><p class="lbm-payment-safety">Payment safety: a screenshot, SMS, receipt image or customer-entered reference alone is not proof of payment. MTN and Airtel electronic orders remain pending until the transaction is verified. Do not send money to unlisted recipients.</p></div>';
  var style=document.createElement("style");
  style.id="lbm-shared-payment-styles";
  style.textContent='.lbm-shared-payment-methods{width:min(1120px,calc(100% - 32px));margin:30px auto;padding:26px 22px;border:1px solid #b8962e;border-radius:16px;background:#111;color:#f5f0e3;box-sizing:border-box}.lbm-shared-payment-inner{max-width:1000px;margin:auto}.lbm-payment-eyebrow{margin:0 0 7px;color:#d4af37;font-size:11px;font-weight:800;letter-spacing:1.5px}.lbm-shared-payment-methods h2{margin:0 0 8px;color:#e7cc78;font-size:clamp(21px,3vw,28px)}.lbm-payment-intro,.lbm-payment-safety{color:#ddd6c9;line-height:1.6;font-size:13px}.lbm-shared-payment-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px;margin:18px 0}.lbm-shared-payment-card{min-width:0;padding:16px;border:1px solid #514a3a;border-radius:11px;background:#1b1b1b;overflow-wrap:anywhere}.lbm-shared-payment-card h3{margin:0 0 10px;color:#f2d46e;font-size:16px}.lbm-shared-payment-card p{margin:5px 0;color:#eee8dc;font-size:13px;line-height:1.45}.lbm-shared-payment-card .lbm-payment-recipient{font-size:16px;font-weight:800;color:#fff}.lbm-payment-state{display:block;margin-top:11px;color:#d8c68e;font-size:11px;font-weight:700;line-height:1.4}.lbm-payment-state.is-pending{color:#ffc18c}.lbm-payment-safety{margin:12px 0 0;padding-top:12px;border-top:1px solid #514a3a}.lbm-light-theme .lbm-shared-payment-methods,.lbm-light-theme .lbm-shared-payment-methods{background:#fff;color:#202020}.lbm-light-theme .lbm-shared-payment-methods h2{color:#674b12}.lbm-light-theme .lbm-payment-intro,.lbm-light-theme .lbm-payment-safety{color:#444}.lbm-light-theme .lbm-shared-payment-card{background:#f8f6f0;border-color:#ded8ca}.lbm-light-theme .lbm-shared-payment-card h3{color:#674b12}.lbm-light-theme .lbm-shared-payment-card p{color:#292929}.lbm-light-theme .lbm-shared-payment-card .lbm-payment-recipient{color:#171717}.lbm-light-theme .lbm-payment-state{color:#5c4712}.lbm-light-theme .lbm-payment-state.is-pending{color:#8a4510}@media(max-width:520px){.lbm-shared-payment-methods{padding:20px 15px;width:calc(100% - 20px)}.lbm-shared-payment-grid{grid-template-columns:1fr}}';
  document.head.appendChild(style);
  var footer=document.querySelector("footer");
  var main=document.querySelector("main");
  if(footer)footer.parentNode.insertBefore(section,footer);
  else if(main)main.appendChild(section);
  else document.body.appendChild(section);
 }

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