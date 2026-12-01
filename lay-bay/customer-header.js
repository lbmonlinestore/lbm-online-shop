(function(){
 "use strict";
 const SUPABASE_URL="https://toovotqrcsulhgdrcsmn.supabase.co";
 const SUPABASE_KEY="sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg";
 const BUCKET="customer-avatars";
 const mount=document.getElementById("lbCustomerAvatarMount");
 if(!mount||!window.supabase||!window.supabase.createClient)return;
 const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 function makeAvatar(){
  const link=document.createElement("a");
  link.className="lb-customer-avatar";
  link.href="profile-settings.html";
  link.setAttribute("aria-label","Open your Lay-Bay profile settings");
  link.title="Profile settings";
  link.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"></circle><path d="M4.5 20c.7-4 3.2-6 7.5-6s6.8 2 7.5 6"></path></svg>';
  return link;
 }
 db.auth.getSession().then(async function(result){
  const session=result.data&&result.data.session;
  if(!session)return;
  const avatar=makeAvatar();
  const path=session.user.user_metadata&&session.user.user_metadata.avatar_path;
  if(path){
   const signed=await db.storage.from(BUCKET).createSignedUrl(path,3600);
   if(!signed.error&&signed.data&&signed.data.signedUrl){
    const image=document.createElement("img");
    image.src=signed.data.signedUrl;
    image.alt="";
    avatar.replaceChildren(image);
   }
  }
  mount.replaceChildren(avatar);
  mount.hidden=false;
  document.querySelectorAll(".lb-catalogue-actions a[href=\"login.html\"],.lb-catalogue-actions a[href=\"signup.html\"]").forEach(function(link){link.hidden=true;});
  mount.querySelectorAll("a").forEach(a=>a.addEventListener("click",function(){a.setAttribute("aria-label","Opening your Lay-Bay profile settings");}));
 }).catch(function(error){console.warn("Lay-Bay customer avatar could not be loaded:",error);});
})();