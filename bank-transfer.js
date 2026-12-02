/* LBM PAYMENT-FIRST CHECKOUT — shared by homepage and dynamic department pages.
   Electronic payments remain disabled until verified provider adapters are configured. */
(function(){
 "use strict";
 if(window.LBM_PAYMENT_FIRST_CHECKOUT)return;window.LBM_PAYMENT_FIRST_CHECKOUT=true;
 const $=id=>document.getElementById(id),PHONE="260969034955";
 let active=null;
 const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const money=v=>"K"+Number(v||0).toLocaleString("en-ZM",{minimumFractionDigits:2,maximumFractionDigits:2});
 const PAYMENT_APPS={
  "MTN Mobile Money":{name:"MTN MoMo",url:"https://appbiz.momo.africa",icon:"https://play-lh.googleusercontent.com/opQUKWOnbiOdFx5nzV60TZvwSBrBLhdE_px2_cN47FmFOFfyeWz_sIn9X8Frj408MYk17R4FGUdjrtjzz00doBk=w240-h480"},
  "Airtel Money":{name:"My Airtel",url:"https://airtelafricaone.page.link",icon:"https://play-lh.googleusercontent.com/6oh2-7M8x7cGe411dzTjvtQInFg-oANWiNmaS3949nVyhcQJTMsfgf6JbGxmk_lHzum3jGayVvrVBgkgybNG8w=w240-h480"},
 };
 function paymentAppMarkup(method){
  const app=PAYMENT_APPS[method];if(!app)return "";
  return '<a class="lbmPayAppLink" href="'+app.url+'" target="_blank" rel="noopener noreferrer"><img src="'+app.icon+'" alt="'+esc(app.name)+' app icon" loading="lazy"><span><strong>'+esc(app.name)+'</strong><small>Open app</small></span><span aria-hidden="true">↗</span></a>';
 }
 function paymentAppHelpMarkup(){
  const mtn=PAYMENT_APPS["MTN Mobile Money"],airtel=PAYMENT_APPS["Airtel Money"];
  const zamtelIcon="https://play-lh.googleusercontent.com/uyTD7epco_kUb_NUfheiSMrtJ3_ggylkx95WdQTkBaTc3rdcCkbS37O9VwNs-enYJGdprWF2xRDXir2ZeYzYnw=w240-h480";
  return '<div class="lbmPayAppDirectory" aria-label="Mobile money app shortcuts">'+
   '<a class="lbmPayAppLink" href="'+mtn.url+'" target="_blank" rel="noopener noreferrer"><img src="'+mtn.icon+'" alt="MTN MoMo app icon"><span><strong>MTN MoMo</strong><small>Open app</small></span><span aria-hidden="true">↗</span></a>'+
   '<a class="lbmPayAppLink" href="'+airtel.url+'" target="_blank" rel="noopener noreferrer"><img src="'+airtel.icon+'" alt="Airtel Money app icon"><span><strong>Airtel Money</strong><small>Open app</small></span><span aria-hidden="true">↗</span></a>'+
   '<div class="lbmPayAppLink lbmPayAppUnavailable"><img src="'+zamtelIcon+'" alt="Zamtel Kwacha app icon"><span><strong>Zamtel Kwacha</strong><small>App launch link not configured</small></span></div>'+
   '</div><p class="lbmPayNote">App shortcuts only open provider apps. They do not enable payment submission or verify a transaction.</p>';
 }
 function recipientMarkup(number,name){
  if(!number)return "";
  const clean=String(number).replace(/\s+/g,"");
  return '<div class="lbmPayRecipient"><div><strong>'+esc(number)+'</strong>'+(name?'<small>Account name: '+esc(name)+'</small>':'')+'</div><button type="button" class="lbmPayCopy" data-copy="'+esc(clean)+'">Copy number</button></div>';
 }
 function paymentDetailsMarkup(method,cfg){
  let rows="";
  if(method==="MTN Mobile Money")rows=recipientMarkup(cfg.mtn?.number||"+260 969 034 955",cfg.mtn?.name||"Bernard Mwansa");
  if(method==="Airtel Money")rows=(cfg.airtel?.recipients||[{number:"+260 975 004 041",name:"Bernard Mwansa"},{number:"+260 571 662 060",name:"Langson Malama"}]).map(x=>recipientMarkup(x.number,x.name)).join("");
  if(method==="Zamtel Kwacha")rows=recipientMarkup(cfg.zamtel?.recipient||"","");
  const app=paymentAppMarkup(method);
  const note=method==="Cash on Delivery"?"LBM must confirm that the physical cash has actually been received.":"Electronic payments remain pending until the actual transaction is securely verified. A reference, SMS or screenshot alone is not proof of payment.";
  return (app?'<div class="lbmPayAppWrap">'+app+'</div>':"")+rows+'<p class="lbmPayNote">'+note+'</p>';
 }
 function wirePaymentCopy(container){
  container.querySelectorAll("[data-copy]").forEach(btn=>btn.addEventListener("click",async()=>{
   const value=btn.getAttribute("data-copy")||"",original=btn.textContent;
   try{await navigator.clipboard.writeText(value);btn.textContent="Copied";}
   catch(_){const input=document.createElement("textarea");input.value=value;input.style.position="fixed";input.style.opacity="0";document.body.appendChild(input);input.select();const ok=document.execCommand("copy");input.remove();btn.textContent=ok?"Copied":"Copy unavailable";}
   window.setTimeout(()=>btn.textContent=original,1800);
  }));
 }

 function style(){if($("lbmPayStyles"))return;const s=document.createElement("style");s.id="lbmPayStyles";s.textContent=`#lbmPayModal{display:none;position:fixed;inset:0;z-index:100100;background:#000c;padding:14px;align-items:center;justify-content:center}#lbmPayModal.open{display:flex}.lbmPayDialog{background:var(--card,#fff);color:var(--text,#171717);border-radius:14px;padding:18px;width:min(560px,100%);max-height:94vh;overflow:auto}.lbmPayHead{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #ddd;padding-bottom:12px}.lbmPayHead h2{margin:0;font-size:20px}.lbmPayHead p{margin:5px 0;color:inherit;font-size:13px}.lbmPayClose{border:0;border-radius:50%;background:#111;color:#d4af37;width:34px;height:34px;font-size:22px}.lbmPayForm label{display:block;font-weight:700;font-size:13px;margin:11px 0 5px}.lbmPayForm input,.lbmPayForm textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #bbb;border-radius:7px;font:inherit}.lbmPayMethods{display:grid;gap:8px}.lbmPayMethods label{border:1px solid #ddd;border-radius:7px;padding:10px;margin:0}.lbmPayMethods input{width:auto}.lbmPayBtn{width:100%;padding:14px;margin-top:14px;background:#111;color:#d4af37;border:0;border-radius:7px;font-weight:800}.lbmPayBtn:disabled{opacity:.5}.lbmPayNote{font-size:12px;line-height:1.55}.lbmPayError{background:#fff0f0;color:#a11;padding:10px;margin:10px 0;border-radius:7px}.lbmPaySuccess{background:#edf8ef;color:#176b32;padding:12px;margin:10px 0;border-radius:7px}.lbmPayRef{padding:12px;background:#171717;color:#d4af37;text-align:center;border-radius:7px;font-weight:bold;margin:12px 0}.lbmPayHelp{margin-top:14px;font-size:13px}.lbmPayHelp a{margin-right:12px}
html.lbm-dark-theme .lbmPayDialog{background:#171717!important;color:#f5f0e3!important;border:1px solid #51462b}
html.lbm-dark-theme .lbmPayHead{border-bottom-color:#51462b!important}
html.lbm-dark-theme .lbmPayHead h2{color:#f5f0e3!important}
html.lbm-dark-theme .lbmPayHead p,html.lbm-dark-theme .lbmPayForm label,html.lbm-dark-theme .lbmPayNote,html.lbm-dark-theme .lbmPayHelp{color:#ddd6c9!important}
html.lbm-dark-theme .lbmPayForm input,html.lbm-dark-theme .lbmPayForm textarea{background:#242424!important;color:#fff!important;border-color:#81775f!important}
html.lbm-dark-theme .lbmPayForm input::placeholder,html.lbm-dark-theme .lbmPayForm textarea::placeholder{color:#bdb7aa!important;opacity:1}
html.lbm-dark-theme .lbmPayMethods label{color:#f5f0e3!important;background:#202020!important;border-color:#62583f!important}
html.lbm-dark-theme .lbmPayError{background:#451f23!important;color:#ffdadd!important;border:1px solid #a95760}
html.lbm-dark-theme .lbmPaySuccess{background:#173b28!important;color:#d5ffe2!important;border:1px solid #398457}
html.lbm-dark-theme .lbmPayRef{background:#080808!important;color:#f2d46e!important;border:1px solid #8c7432}
html.lbm-dark-theme .lbmPayHelp a{color:#f2d46e!important}
html.lbm-dark-theme .lbmPayClose,html.lbm-dark-theme .lbmPayBtn{background:#e7cc78!important;color:#171717!important}
html.lbm-dark-theme .lbmPayBtn:disabled{background:#756b50!important;color:#f5f0e3!important;opacity:1!important}
/* LBM CHECKOUT DARK-MODE CONTRAST */

.lbmPayMethods label{display:flex;align-items:center;gap:10px}
.lbmPayMethodBrand{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
.lbmPayMethodBrand img{width:38px;height:38px;object-fit:contain;border-radius:9px;background:#fff;padding:2px}
.lbmPayMethodBrand span{font-weight:700}
.lbmPayMethods label>a{font-size:12px;font-weight:700;white-space:nowrap;color:#8a6a12;text-decoration:underline}
html.lbm-dark-theme .lbmPayMethods label>a{color:#f2d46e!important}
.lbmPayAppLink{display:flex;align-items:center;gap:11px;padding:10px;border:1px solid #d3bd75;border-radius:10px;text-decoration:none;color:inherit;background:rgba(212,175,55,.08);margin:8px 0}
.lbmPayAppLink img{width:48px;height:48px;object-fit:contain;border-radius:11px;background:#fff;padding:3px;box-sizing:border-box}
.lbmPayAppDirectory{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:7px;margin-top:8px}
.lbmPayAppUnavailable{cursor:default;opacity:.8}
.lbmPayHelpNotice{padding:11px 13px;margin:10px 0;border:1px solid #b89532;border-radius:9px;background:#fff9e8;color:#30270f;font-size:13px;line-height:1.5}
.lbmPayHelpNotice strong{display:block;margin-bottom:3px}
html.lbm-dark-theme .lbmPayHelpNotice{background:#282211!important;color:#fff0bf!important;border-color:#8c7432!important}
html.lbm-light-theme .lbmPayHelpNotice{background:#fff9e8!important;color:#30270f!important;border-color:#b89532!important}
html.lbm-dark-theme .lbmPayAppLink{background:#211d10!important;color:#f5f0e3!important;border-color:#8c7432!important}
html.lbm-light-theme .lbmPayAppLink{background:#fffaf0!important;color:#202020!important;border-color:#b89532!important}
.lbmPayAppLink span:nth-child(2){display:flex;flex:1;flex-direction:column;gap:3px}
.lbmPayAppLink small,.lbmPayRecipient small{font-size:11px;opacity:.8}
.lbmPayRecipient{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;margin:7px 0;border:1px solid #c9b46d;border-radius:9px}
.lbmPayRecipient>div{display:flex;flex-direction:column;gap:3px;min-width:0;overflow-wrap:anywhere}
.lbmPayCopy{border:1px solid #b89532;border-radius:7px;padding:8px 11px;background:#e7cc78;color:#171717;font-weight:800;white-space:nowrap}
html.lbm-dark-theme .lbmPayRecipient{border-color:#75663e;background:#222}
html.lbm-dark-theme .lbmPayRecipient small{color:#ddd6c9}
@media(max-width:420px){.lbmPayRecipient{align-items:flex-start;flex-direction:column}.lbmPayCopy{width:100%}.lbmPayMethods label>a{font-size:11px}}
@media(max-width:420px){.lbmPayDialog{padding:13px}}`;document.head.appendChild(s);}
 function modal(){style();let m=$("lbmPayModal");if(m)return m;m=document.createElement("div");m.id="lbmPayModal";m.innerHTML='<section class="lbmPayDialog" role="dialog" aria-modal="true"><div class="lbmPayHead"><div><h2 id="lbmPayTitle">Secure checkout</h2><p id="lbmPaySub"></p></div><button class="lbmPayClose" type="button" aria-label="Close">×</button></div><div id="lbmPayBody"></div></section>';document.body.appendChild(m);m.querySelector(".lbmPayClose").onclick=()=>m.classList.remove("open");m.onclick=e=>{if(e.target===m)m.classList.remove("open");};return m;}
 function error(form,msg){let e=form.querySelector(".lbmPayError");if(!e){e=document.createElement("div");e.className="lbmPayError";form.prepend(e);}e.textContent=msg;}
 function set(title,sub,html){const m=modal();$("lbmPayTitle").textContent=title;$("lbmPaySub").textContent=sub;$("lbmPayBody").innerHTML=html;m.classList.add("open");}
 function itemsAndTotal(){if(!Array.isArray(cart)||!cart.length)throw Error("Your shopping cart is empty.");let total=0;const items=[];for(const line of cart){const p=products.find(x=>String(x.id)===String(line.id));if(!p)throw Error("A product is no longer available. Refresh the shop.");const quantity=Number(line.quantity),price=Number(p.price);if(!Number.isInteger(quantity)||quantity<1||quantity>getStock(p))throw Error("Please correct the quantity for "+p.name+".");const size=line.selectedSize||"",colour=line.selectedColour||"",sizes=getProductSizes(p),colours=getProductColours(p);if(sizes.length&&!sizes.includes(size))throw Error("Choose an available size for "+p.name+".");if(colours.length&&!colours.includes(colour))throw Error("Choose an available colour for "+p.name+".");const subtotal=price*quantity;total+=subtotal;items.push({product_id:p.id,name:p.name,price,quantity,subtotal,image_url:line.selectedImageUrl||line.image_url||getProductImages(p)[Number(line.selectedImageIndex||0)]||getProductImages(p)[0]||"",image_index:Number(line.selectedImageIndex||0)+1,style:line.style||"Selected picture",selected_size:size||null,selected_colour:colour||null});}return{items,total};}
 async function showCheckout(){
  let o;try{o=itemsAndTotal();}catch(e){alert(e.message);return;}
  const cfg=await (window.getLbmPaymentConfig?window.getLbmPaymentConfig():Promise.resolve(window.LBM_PAYMENT_DEFAULTS||{}));window._lbmMainPaymentConfig=cfg;
  const choices=[];
  if(cfg.cash?.enabled!==false)choices.push(['Cash on Delivery','Physical cash — administrator confirms receipt','']);
  if(cfg.mtn?.enabled)choices.push(['MTN Mobile Money','MTN MoMo', (cfg.mtn.number||'')+' — '+(cfg.mtn.name||'')]);
  if(cfg.airtel?.enabled)choices.push(['Airtel Money','Airtel Money',(cfg.airtel.recipients||[]).map(x=>x.number+' — '+x.name).join(' / ')]);
  if(cfg.zamtel?.enabled)choices.push(['Zamtel Kwacha','Zamtel Kwacha',cfg.zamtel.recipient||'']);
  if(cfg.bank?.enabled)choices.push(['Bank Transfer','Bank Transfer',[cfg.bank.bankName,cfg.bank.accountName,cfg.bank.accountNumber,cfg.bank.branch].filter(Boolean).join(' · ')]);
  const methodHtml=choices.map((x,i)=>{const app=PAYMENT_APPS[x[0]];const brand=app?'<span class="lbmPayMethodBrand"><img src="'+app.icon+'" alt="'+esc(app.name)+' app icon" loading="lazy"><span>'+esc(x[1])+'</span></span>':'<span class="lbmPayMethodBrand"><span>'+esc(x[1])+'</span></span>';return '<label><input type="radio" name="lbmPayMethod" value="'+esc(x[0])+'" '+(i===0?'checked':'')+'>'+brand+'</label>';}).join('');
  if(!choices.length){alert("LBM has not enabled any payment methods. Please contact the shop.");return;}
  const m=modal();$("lbmPayTitle").textContent="Secure LBM checkout";$("lbmPaySub").textContent="Your order is saved before payment begins.";
  $("lbmPayBody").innerHTML='<form id="lbmPayDetails" class="lbmPayForm"><label>Full name</label><input id="lbmPayName" required maxlength="120" autocomplete="name"><label>Phone number</label><input id="lbmPayPhone" type="tel" required maxlength="30" autocomplete="tel"><label>Delivery address or pickup location</label><textarea id="lbmPayAddress" required maxlength="500" rows="2"></textarea><label>Payment method</label><div class="lbmPayMethods">'+methodHtml+'</div><div id="lbmPayInstructions" class="lbmPayNote" aria-live="polite"></div><p><strong>Order total: '+formatPrice(o.total)+'</strong></p><div class="lbmPayHelpNotice"><strong>Need help during checkout?</strong> Expand “Need help? Click here” below for the payment guide or LBM support. Keep this page open until your order is saved and its status is checked.</div>'+paymentAppHelpMarkup()+'<p class="lbmPayNote">Your order is saved first. Do not close this browser before saving your order number and recovery code. Electronic payments remain pending until the actual transaction is securely verified. A transfer, SMS, screenshot or customer-entered reference alone does not complete checkout.</p><button class="lbmPayBtn" type="submit">SAVE ORDER AND CONTINUE</button></form><details class="lbmPayHelp"><summary>Have a question? Need help?</summary><p>Contact LBM if you need assistance with payment or order recovery.</p><a href="https://wa.me/'+PHONE+'" target="_blank" rel="noopener">WhatsApp LBM</a><a href="tel:+260969034955">Call LBM</a></details><hr><details class="lbmPayHelp"><summary>Already saved an order? Resume checkout</summary><form id="lbmPayRecoverForm" class="lbmPayForm"><label>Order number</label><input id="lbmRecoverOrderId" inputmode="numeric" pattern="[0-9]+" required><label>Recovery code</label><input id="lbmRecoverCode" autocomplete="off" minlength="64" maxlength="64" required><button class="lbmPayBtn" type="submit">RECOVER SAVED ORDER</button></form></details>';
  const showInstructions=()=>{const selected=$("lbmPayDetails").querySelector('input[name="lbmPayMethod"]:checked')?.value;const item=choices.find(x=>x[0]===selected);const box=$("lbmPayInstructions");box.innerHTML=item?paymentDetailsMarkup(selected,cfg):"Select a payment method.";wirePaymentCopy(box);};
  $("lbmPayDetails").querySelectorAll('input[name="lbmPayMethod"]').forEach(x=>x.addEventListener("change",showInstructions));
  showInstructions();$("lbmPayDetails").onsubmit=submitOrder;$("lbmPayRecoverForm").onsubmit=resumeOrder;m.classList.add("open");
 }
 async function submitOrder(e){e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button[type="submit"]'),method=f.querySelector('input[name="lbmPayMethod"]:checked')?.value;const cfg=await (window.getLbmPaymentConfig?window.getLbmPaymentConfig():Promise.resolve(window.LBM_PAYMENT_DEFAULTS||{}));const enabled={"Cash on Delivery":cfg.cash?.enabled!==false,"MTN Mobile Money":cfg.mtn?.enabled===true,"Airtel Money":cfg.airtel?.enabled===true,"Zamtel Kwacha":cfg.zamtel?.enabled===true,"Bank Transfer":cfg.bank?.enabled===true};if(!enabled[method])return error(f,"This payment method is disabled by LBM. Please choose another method.");let o;try{o=itemsAndTotal();}catch(x){return error(f,x.message);}const name=$("lbmPayName").value.trim(),phone=$("lbmPayPhone").value.trim(),address=$("lbmPayAddress").value.trim();if(!name||!phone||!address)return error(f,"Complete your name, phone number and delivery address.");btn.disabled=true;btn.textContent="SAVING YOUR ORDER...";try{const r=await supabaseClient.rpc("create_lbm_checkout_order_secure",{p_customer_name:name,p_phone:phone,p_address:address,p_items:o.items,p_total:o.total,p_payment_method:method});if(r.error)throw r.error;const d=r.data;if(!d?.success||!d.recovery_code)throw Error("The server did not return secure order recovery details.");active={id:Number(d.order_id),code:d.recovery_code,method};showPending(d);}catch(x){error(f,x.message||"Your order could not be saved. Your cart has been preserved.");btn.disabled=false;btn.textContent="SAVE ORDER AND CONTINUE";}}
 async function resumeOrder(e){e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button[type="submit"]'),id=Number($("lbmRecoverOrderId").value),code=$("lbmRecoverCode").value.trim();if(!Number.isSafeInteger(id)||id<1||!/^[0-9a-fA-F]{64}$/.test(code))return error(f,"Enter the correct order number and 64-character recovery code.");btn.disabled=true;btn.textContent="RECOVERING...";try{const r=await supabaseClient.rpc("get_lbm_checkout_order_secure",{p_order_id:id,p_recovery_code:code});if(r.error)throw r.error;if(!r.data?.success)throw Error("The order could not be recovered.");active={id,code};showPending(r.data);}catch(x){error(f,x.message||"Could not recover this order.");btn.disabled=false;btn.textContent="RECOVER SAVED ORDER";}}
 function showPending(d){
  const ref=d.payment_reference||("LBM-"+d.order_id),status=d.payment_status||"Awaiting confirmation",method=d.payment_method||active?.method||"Cash on Delivery";
  const cfg=window._lbmMainPaymentConfig||{};
  const instruction=paymentDetailsMarkup(method,cfg);
  set("Order saved — payment pending","Order "+ref,
   '<div class="lbmPaySuccess">Your order details have been saved securely. Do not close this browser before finishing checkout.</div>'+
   '<div class="lbmPayRef">ORDER NUMBER<br>'+esc(d.order_id)+'</div>'+
   '<div class="lbmPayRef">RECOVERY CODE<br><span style="overflow-wrap:anywhere">'+esc(active.code)+'</span></div>'+
   '<p class="lbmPayNote">Save both the order number and recovery code. You will need them if you close this page or change devices.</p>'+
   '<p><strong>Payment method:</strong> '+esc(method)+'</p><p><strong>Payment status:</strong> '+esc(status)+'</p>'+
   '<section class="lbmPayPaymentInstructions">'+instruction+'</section>'+
   '<p class="lbmPayNote">A payment reference, SMS, receipt screenshot or customer statement is not proof of a successful transaction. Checkout and WhatsApp order handoff remain locked until payment is verified.</p>'+
   '<button id="lbmCheckPayment" class="lbmPayBtn" type="button">CHECK PAYMENT STATUS</button>'+
   '<details class="lbmPayHelp"><summary>Need help? Click here</summary><p><a href="customer-guide.html#payments">Open the step-by-step payment guide</a></p><p><a href="https://wa.me/'+PHONE+'" target="_blank" rel="noopener">Contact LBM on WhatsApp</a> <a href="tel:+260969034955">Call LBM</a></p></details>');
  wirePaymentCopy($("lbmPayBody"));$("lbmCheckPayment").onclick=checkAndComplete;
 }
 async function checkAndComplete(){const btn=$("lbmCheckPayment");if(!active)return;btn.disabled=true;btn.textContent="CHECKING PAYMENT...";try{const r=await supabaseClient.rpc("get_lbm_checkout_order_secure",{p_order_id:active.id,p_recovery_code:active.code});if(r.error)throw r.error;const d=r.data;if(d.payment_status!=="Paid"){showPending(d);$("lbmPayBody").insertAdjacentHTML("afterbegin",'<div class="lbmPayError">Payment has not yet been confirmed. Checkout remains locked. Please try again after LBM confirms receipt.</div>');return;}const done=await supabaseClient.rpc("complete_lbm_checkout_secure",{p_order_id:active.id,p_recovery_code:active.code});if(done.error)throw done.error;if(!done.data?.success)throw Error("The server did not confirm checkout completion.");const o=done.data,rows=(Array.isArray(o.items)?o.items:[]).map(i=>(i.name||"Product")+" — "+(i.style||"Selected item")+(i.selected_size?", Size: "+i.selected_size:"")+(i.selected_colour?", Colour: "+i.selected_colour:"")+", Qty: "+i.quantity+", Subtotal: "+formatPrice(i.subtotal??Number(i.price||0)*Number(i.quantity||0)));const msg=["CONFIRMED LBM ONLINE SHOP ORDER","","ORDER REFERENCE: "+(o.payment_reference||("LBM-"+o.order_id)),"Customer: "+o.customer_name,"Phone: "+o.phone,"Address: "+(o.address||"Not specified"),"Payment method: "+o.payment_method,"Payment status: VERIFIED","","ORDER DETAILS:",...rows,"","TOTAL: "+formatPrice(o.total),"","Payment has been verified by LBM. Please confirm delivery arrangements."].join("\n");cart=[];saveCart();updateCart();if(cartSection)cartSection.classList.remove("open");set("Checkout completed","Payment verified for "+(o.payment_reference||("LBM-"+o.order_id)),'<div class="lbmPaySuccess">Payment verified. Your order is ready to be sent to LBM on WhatsApp.</div><button id="lbmSendWhatsApp" class="lbmPayBtn" type="button">SEND CONFIRMED ORDER TO WHATSAPP</button>');$("lbmSendWhatsApp").onclick=()=>window.open("https://wa.me/"+PHONE+"?text="+encodeURIComponent(msg),"_blank","noopener");active=null;}catch(x){showPending({order_id:active.id,payment_status:"Verification could not be completed"});$("lbmPayBody").insertAdjacentHTML("afterbegin",'<div class="lbmPayError">'+esc(x.message||"Verification failed. Please retry.")+'</div>');}finally{const b=$("lbmCheckPayment");if(b){b.disabled=false;b.textContent="CHECK PAYMENT AND FINISH CHECKOUT";}}}
 function intercept(e){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();if(!Array.isArray(cart)||!cart.length){alert("Your shopping cart is empty.");return;}showCheckout().catch(error=>{console.error("LBM checkout could not open:",error);alert("Checkout could not be opened. Your cart has been preserved. Please refresh the page and try again.");});}
 function install(){
  if(window.LBM_PAYMENT_FIRST_CHECKOUT_READY)return;
  document.addEventListener("click",function(e){
   const target=e.target;
   const button=target&&typeof target.closest==="function"?target.closest("#checkout-button"):null;
   if(!button)return;
   intercept(e);
  },true);
  window.LBM_PAYMENT_FIRST_CHECKOUT_READY=true;
  const b=$("checkout-button");
  if(b){b.textContent="PROCEED TO CHECKOUT";b.type="button";}
 }
 install();
})();