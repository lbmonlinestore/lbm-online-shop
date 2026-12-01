(function(){
"use strict";
const URL="https://toovotqrcsulhgdrcsmn.supabase.co",KEY="sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg",BUCKET="customer-avatars";
const db=window.supabase.createClient(URL,KEY),$=id=>document.getElementById(id);let user=null,profile=null,avatarPath=null;
function msg(id,text,ok=true){$(id).textContent=text;$(id).style.color=ok?"#D4AF37":"#ff7777";}
function placeholder(){return "data:image/svg+xml;charset=UTF-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100%" height="100%" fill="#222"/><circle cx="50" cy="36" r="19" fill="#D4AF37"/><path d="M15 100 Q18 62 50 62 Q82 62 85 100" fill="#D4AF37"/></svg>');}
async function start(){
 const {data,error}=await db.auth.getSession();if(error)throw error;if(!data.session){location.replace("login.html");return;}
 user=data.session.user;const result=await db.from("lay_bay_profiles").select("full_name,phone_number,username,account_status").eq("user_id",user.id).maybeSingle();if(result.error)throw result.error;profile=result.data;if(!profile||profile.account_status!=="active"){await db.auth.signOut();location.replace("login.html");return;}
 $("fullName").value=profile.full_name||user.user_metadata?.full_name||"";
 $("phone").value=profile.phone_number||"";$("username").value=profile.username||"";$("email").value=user.email||"";
 avatarPath=user.user_metadata?.avatar_path||null;await loadAvatar();
}
async function loadAvatar(){if(!avatarPath){$("avatar").src=placeholder();return;}const {data,error}=await db.storage.from(BUCKET).createSignedUrl(avatarPath,3600);if(error){msg("avatarMessage",error.message,false);return;}$("avatar").src=data.signedUrl;}
$("saveProfile").addEventListener("click",async()=>{
 const full_name=$("fullName").value.trim(),phone_number=$("phone").value.trim(),username=$("username").value.trim();
 if(!full_name||full_name.length>80){msg("profileMessage","Enter a valid full name (maximum 80 characters).",false);return;}
 if(phone_number.length>30){msg("profileMessage","Phone number must be 30 characters or fewer.",false);return;}
 if(username&&!/^[A-Za-z]{3,20}$/.test(username)){msg("profileMessage","Username must contain 3–20 letters only.",false);return;}
 const button=$("saveProfile");button.disabled=true;button.textContent="Saving...";
 try{
  const {error}=await db.from("lay_bay_profiles").update({full_name,phone_number}).eq("user_id",user.id);if(error)throw error;
  const {data:updated,error:metaError}=await db.auth.updateUser({data:{...(user.user_metadata||{}),full_name,name:full_name}});if(metaError)throw metaError;user=updated.user||user;
  if(username&&username.toLowerCase()!==(profile.username||"").toLowerCase()){
   const {error:usernameError}=await db.rpc("set_lay_bay_username",{p_username:username});if(usernameError)throw usernameError;
  }
  msg("profileMessage","Your personal information has been saved.");const {data:refreshed,error:refreshError}=await db.from("lay_bay_profiles").select("full_name,phone_number,username,account_status").eq("user_id",user.id).maybeSingle();if(refreshError)throw refreshError;profile=refreshed;$("username").value=profile.username||"";
 }catch(error){msg("profileMessage",error.message||"Could not save your profile.",false);}
 finally{button.disabled=false;button.textContent="Save Personal Information";}
});
$("uploadAvatar").addEventListener("click",async()=>{
 const file=$("avatarFile").files?.[0];if(!file){msg("avatarMessage","Choose a picture first.",false);return;}
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){msg("avatarMessage","Choose JPG, PNG or WEBP up to 5 MB.",false);return;}
 const button=$("uploadAvatar");button.disabled=true;button.textContent="Uploading...";
 const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path=user.id+"/avatar-"+Date.now()+"."+ext;
 try{const up=await db.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});if(up.error)throw up.error;
  const {data,error}=await db.auth.updateUser({data:{avatar_path:path}});if(error){await db.storage.from(BUCKET).remove([path]);throw error;}
  const old=avatarPath;user=data.user||user;avatarPath=path;if(old)await db.storage.from(BUCKET).remove([old]);await loadAvatar();msg("avatarMessage","Profile picture updated.");
 }catch(error){msg("avatarMessage",error.message||"Could not upload the picture.",false);}
 finally{button.disabled=false;button.textContent="Upload Picture";$("avatarFile").value="";}
});
$("removeAvatar").addEventListener("click",async()=>{
 if(!avatarPath){msg("avatarMessage","You do not have a profile picture.");return;}if(!confirm("Remove your profile picture?"))return;
 const button=$("removeAvatar");button.disabled=true;try{const {error}=await db.storage.from(BUCKET).remove([avatarPath]);if(error)throw error;const {data,error:metaError}=await db.auth.updateUser({data:{avatar_path:null}});if(metaError)throw metaError;user=data.user||user;avatarPath=null;$("avatar").src=placeholder();msg("avatarMessage","Profile picture removed.");}catch(error){msg("avatarMessage",error.message,false);}finally{button.disabled=false;}
});
$("changePassword").addEventListener("click",async()=>{
 const password=$("newPassword").value;if(password.length<8){msg("passwordMessage","Use a password with at least 8 characters.",false);return;}
 const button=$("changePassword");button.disabled=true;try{const {error}=await db.auth.updateUser({password});if(error)throw error;$("newPassword").value="";msg("passwordMessage","Password updated successfully.");}catch(error){msg("passwordMessage",error.message||"Could not update password.",false);}finally{button.disabled=false;}
});
db.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT")location.replace("login.html");});
start().catch(error=>msg("profileMessage",error.message||"Could not load profile settings.",false));
})();