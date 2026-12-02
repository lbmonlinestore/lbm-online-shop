(function(){
"use strict";
const URL="https://toovotqrcsulhgdrcsmn.supabase.co";
const KEY="sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg";
if(!window.supabase)return;
const db=window.supabase.createClient(URL,KEY);
function slug(name){return String(name||"").trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function safe(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}
async function load(){
 const [{data:setting,error:settingError},{data:products,error:productsError}]=await Promise.all([
  db.from("site_settings").select("setting_value").eq("setting_key","store_categories").maybeSingle(),
  db.from("products").select("category")
 ]);
 if(settingError)throw settingError;if(productsError)throw productsError;
 let categories=[];try{categories=JSON.parse(setting?.setting_value||"[]");}catch(_){}
 if(!Array.isArray(categories)||!categories.length)return;
 const params=new URLSearchParams(location.search);
 const requestedSlug=params.get("category");
 if(requestedSlug){
  const selected=categories.find(item=>String(item.slug||slug(item.name))===requestedSlug);
  if(selected){
   const heading=document.getElementById("department-title");
   const description=document.getElementById("department-description");
   if(heading)heading.textContent=selected.name;
   if(description)description.textContent=selected.description||"Explore products in this category.";
   document.title=selected.name+" | LBM Online Store";
  }
 }
 const counts={};(products||[]).forEach(p=>{const key=String(p.category||"").toLowerCase();counts[key]=(counts[key]||0)+1;});
 const cards=document.querySelector(".category-tiles.lbm-department-grid");
 if(cards)cards.innerHTML=categories.map((c,index)=>{
  const image=c.image_url?'<img src="'+safe(c.image_url)+'" alt="'+safe(c.name)+'" loading="'+(index<2?"eager":"lazy")+'" decoding="async" fetchpriority="'+(index===0?"high":"auto")+'">':"";
  const count=counts[String(c.name).toLowerCase()]||0;
  return '<a class="category-tile lbm-department-card" href="department.html?category='+encodeURIComponent(c.slug||slug(c.name))+'">'+image+'<span>'+String(index+1).padStart(2,"0")+'</span><strong>'+safe(c.name.toUpperCase())+'</strong><small>'+safe(c.description||count+" product(s)")+'</small></a>';
 }).join("");
 const menu=document.getElementById("lbm-department-menu");
 if(menu){
  menu.querySelectorAll('a[href*="department.html?department="], [data-managed-category]').forEach(node=>node.remove());
  const divider=menu.querySelector(".lbm-menu-divider");
  categories.forEach(c=>{const link=document.createElement("a");link.className="lbm-menu-link";link.dataset.managedCategory="true";link.href="department.html?category="+encodeURIComponent(c.slug||slug(c.name));link.textContent=c.name;menu.insertBefore(link,divider||null);});
 }
 const departmentMenu=document.querySelector(".department-menu");
 if(departmentMenu){
  departmentMenu.innerHTML=categories.map(c=>'<a href="department.html?category='+encodeURIComponent(c.slug||slug(c.name))+'">'+safe(c.name)+'</a>').join("")+'<a href="lay-bay/index.html">LBM Lay-Bay</a>';
 }
 const footer=document.querySelector(".lbm-footer-accordions details");
 if(footer){const container=footer.querySelector("div");if(container)container.innerHTML=categories.map(c=>'<a href="department.html?category='+encodeURIComponent(c.slug||slug(c.name))+'">'+safe(c.name)+'</a>').join("");}
}
load().catch(error=>console.warn("Managed store categories could not be displayed:",error));
})();