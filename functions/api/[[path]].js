const encoder = new TextEncoder();
const SESSION_SECONDS = 43200;
const ITERATIONS = 100000;
const HASH_PASSES = 4;
const json = (data,status=200,headers={}) => new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const randomHex = (n=32) => [...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join("");
async function digest(value){const b=await crypto.subtle.digest("SHA-256",encoder.encode(value));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function passwordHash(password,salt,onStage=()=>{}){let material=encoder.encode(password);for(let pass=0;pass<HASH_PASSES;pass++){onStage(pass===0?"password-hash-import":"password-hash-derive");const key=await crypto.subtle.importKey("raw",material,"PBKDF2",false,["deriveBits"]);material=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:encoder.encode(`${salt}:${pass}`),iterations:ITERATIONS,hash:"SHA-256"},key,256));}return [...material].map(x=>x.toString(16).padStart(2,"0")).join("")}
function safeEqual(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0}
function cookie(value,maxAge){return `daleel_session=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`}
function rawCookie(req){return (req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("daleel_session="))?.slice(15)||""}
async function admin(req,env){const token=rawCookie(req);if(!token)return null;const row=await env.DB.prepare("SELECT u.id,u.email,u.role FROM admin_sessions s JOIN admin_users u ON u.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.active=1").bind(await digest(token)).first();if(row)await env.DB.prepare("UPDATE admin_sessions SET last_seen_at=datetime('now') WHERE token_hash=?").bind(await digest(token)).run();return row||null}
async function audit(env,id,action,target,ip){await env.DB.prepare("INSERT INTO admin_audit_log(admin_id,action,target,ip_hash) VALUES(?,?,?,?)").bind(id,action,target||null,await digest(ip||"unknown")).run()}
function originOK(req){const o=req.headers.get("Origin");return !o||o===new URL(req.url).origin}
export async function onRequest(context){
 const {request,env}=context;const url=new URL(request.url);const path=url.pathname;const ip=request.headers.get("CF-Connecting-IP")||"unknown";
 if(request.method==="OPTIONS")return new Response(null,{status:204});
 if(path==="/api/admin/status"&&request.method==="GET"){const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users").first();return json({setupAvailable:(row?.n||0)===0})}
 if(path==="/api/content"&&request.method==="GET"){const {results}=await env.DB.prepare("SELECT slug,title,body,updated_at FROM site_content WHERE status='published' ORDER BY updated_at DESC").all();return json({items:results||[]},200,{"cache-control":"public, max-age=60"})}
 if(path==="/api/assistant"&&request.method==="POST"){
  if(!originOK(request))return json({error:"مصدر الطلب غير مسموح."},403);
  const data=await request.json().catch(()=>null);
  const question=String(data?.question||"").trim(),requested=String(data?.provider||"auto");
  if(!question||question.length>2000)return json({error:"اكتب سؤالاً لا يتجاوز 2000 حرف."},400);
  const providers={
   openai:{key:env.OPENAI_API_KEY,name:"ChatGPT (OpenAI)"},
   anthropic:{key:env.ANTHROPIC_API_KEY,name:"Claude"},
   gemini:{key:env.GEMINI_API_KEY,name:"Gemini"}
  };
  if(!["auto","openai","anthropic","gemini"].includes(requested))return json({error:"محرك الإجابة غير معروف."},400);
  const order=requested==="auto"?["openai","anthropic","gemini"]:[requested];
  const available=order.filter(name=>providers[name].key);
  if(!available.length)return json({error:"لم تُضف مفاتيح API للمحركات بعد. أضف OPENAI_API_KEY و/أو ANTHROPIC_API_KEY و/أو GEMINI_API_KEY ضمن أسرار Cloudflare Pages."},503);
  // Eight questions per IP per minute; protects public API quotas.
  const ipHash=await digest(ip),now=Math.floor(Date.now()/1000);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS assistant_rate_limits (ip_hash TEXT PRIMARY KEY, window_start INTEGER NOT NULL, request_count INTEGER NOT NULL)").run();
  await env.DB.prepare("INSERT INTO assistant_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_start=CASE WHEN excluded.window_start-assistant_rate_limits.window_start>=60 THEN excluded.window_start ELSE assistant_rate_limits.window_start END,request_count=CASE WHEN excluded.window_start-assistant_rate_limits.window_start>=60 THEN 1 ELSE assistant_rate_limits.request_count+1 END").bind(ipHash,now).run();
  const rate=await env.DB.prepare("SELECT request_count FROM assistant_rate_limits WHERE ip_hash=?").bind(ipHash).first();
  if((rate?.request_count||0)>8)return json({error:"تم تجاوز عدد الأسئلة المسموح مؤقتاً. حاول بعد دقيقة."},429);
  const system="أنت مساعد تثقيفي ديني باللغة التي يكتب بها المستخدم. أجب بوضوح وتوازن، واستند إلى القرآن والسنة الصحيحة والمصادر الإسلامية المعروفة. لا تختلق آيات أو أحاديث أو أرقام تخريج أو أسماء علماء أو روابط. إذا لم تكن متأكداً من صحة نص أو مرجع فصرّح بذلك ولا تنسبه. بيّن وجود خلاف معتبر بين المذاهب عند الحاجة. لا تصدر فتوى ملزمة في الطلاق أو المواريث أو المعاملات المعقدة أو الحالات الشخصية؛ وجّه السائل إلى إمام أو جهة إفتاء موثوقة. لا تدّع أنك بحثت في مصادر مباشرة إن لم تفعل. لا تقدم إجابة تخمينية.";
  let lastError="تعذر الحصول على إجابة من المحركات المتاحة.";
  for(const name of available){
   try{
    let answer="";
    if(name==="openai"){
     const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+providers.openai.key,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-4.1-mini",temperature:0.2,max_tokens:1200,messages:[{role:"system",content:system},{role:"user",content:question}]})});
     const d=await r.json();if(!r.ok)throw new Error(d?.error?.message||"OpenAI API error");answer=d?.choices?.[0]?.message?.content||"";
    }else if(name==="anthropic"){
     const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":providers.anthropic.key,"anthropic-version":"2023-06-01","content-type":"application/json"},body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:1200,system,messages:[{role:"user",content:question}]})});
     const d=await r.json();if(!r.ok)throw new Error(d?.error?.message||"Anthropic API error");answer=(d?.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("\n");
    }else{
     const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="+encodeURIComponent(providers.gemini.key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:"user",parts:[{text:question}]}],generationConfig:{temperature:0.2,maxOutputTokens:1200}})});
     const d=await r.json();if(!r.ok)throw new Error(d?.error?.message||"Gemini API error");answer=(d?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||"").join("");
    }
    if(!answer.trim())throw new Error("وصل رد فارغ من المحرك.");
    return json({ok:true,answer:answer.trim(),provider:name,providerName:providers[name].name});
   }catch(error){lastError=String(error?.message||error).slice(0,200)}
  }
  return json({error:"تعذر الحصول على إجابة من المحركات المتاحة. "+lastError},502);
 }
 if(path.startsWith("/api/admin/")&&!originOK(request))return json({error:"مصدر الطلب غير مسموح"},403);
 if(path==="/api/admin/setup"&&request.method==="POST"){
  if(!env.BOOTSTRAP_SECRET)return json({error:"لم يُفعّل سرّ التهيئة على الخادم"},503);
  let setupStage="request";
  try{
   const data=await request.json().catch(()=>null);const supplied=String(data?.secret||"");
   if(!safeEqual(supplied,env.BOOTSTRAP_SECRET))return json({error:"سر التهيئة غير صحيح"},403);
   setupStage="database-check";
   const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users").first();if((count?.n||0)!==0)return json({error:"حساب المشرف موجود مسبقاً"},409);
   const email=String(data?.email||"").trim().toLowerCase(),password=String(data?.password||"");
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<14||password.length>256)return json({error:"البريد غير صحيح أو كلمة المرور أقل من 14 حرفاً"},400);
   setupStage="password-hash";
   const id=crypto.randomUUID(),salt=randomHex(16),hash=await passwordHash(password,salt,stage=>{setupStage=stage});
   setupStage="admin-insert";
   await env.DB.prepare("INSERT INTO admin_users(id,email,password_hash,password_salt,role) VALUES(?,?,?,?,'admin')").bind(id,email,hash,salt).run();
   setupStage="audit-log";
   await audit(env,id,"admin.initialized","admin_users",ip);
   return json({ok:true,message:"تم إنشاء حساب المشرف. التهيئة لم تعد متاحة بعد الآن."},201);
  }catch(error){
   console.error("ADMIN_SETUP_FAILURE",setupStage,error?.name||"Error",error?.message||"unknown");
   return json({error:"تعذر إنشاء حساب المشرف. رمز التشخيص: "+setupStage+(error?.name?" ("+error.name+")":"")},500);
  }
 }
 if(path==="/api/admin/login"&&request.method==="POST"){
  const data=await request.json().catch(()=>null);const email=String(data?.email||"").trim().toLowerCase(),password=String(data?.password||"");
  const ipHash=await digest(ip);const tries=await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash=? AND attempted_at>datetime('now','-15 minutes') AND succeeded=0").bind(ipHash).first();
  if((tries?.n||0)>=8)return json({error:"محاولات كثيرة. أعد المحاولة بعد 15 دقيقة."},429);
  const user=await env.DB.prepare("SELECT id,email,password_hash,password_salt FROM admin_users WHERE email=? AND active=1").bind(email).first();
  const candidate=user?await passwordHash(password,user.password_salt):await passwordHash(password||"invalid","dummy-salt-for-unknown-user");
  const ok=!!user&&safeEqual(candidate,user.password_hash);
  await env.DB.prepare("INSERT INTO login_attempts(ip_hash,succeeded) VALUES(?,?)").bind(ipHash,ok?1:0).run();
  if(!ok)return json({error:"البريد الإلكتروني أو كلمة المرور غير صحيحة"},401);
  const token=randomHex(32),hash=await digest(token),id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO admin_sessions(id,admin_id,token_hash,expires_at) VALUES(?,?,?,datetime('now','+12 hours'))").bind(id,user.id,hash).run();
  await audit(env,user.id,"admin.login","admin_sessions",ip);
  return json({ok:true,email:user.email},200,{"set-cookie":cookie(token,SESSION_SECONDS)});
 }
 if(path==="/api/admin/me"&&request.method==="GET"){const u=await admin(request,env);return u?json({ok:true,admin:u}):json({error:"غير مصرح"},401)}
 if(path==="/api/admin/logout"&&request.method==="POST"){const u=await admin(request,env);const token=rawCookie(request);if(token)await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await digest(token)).run();if(u)await audit(env,u.id,"admin.logout","admin_sessions",ip);return json({ok:true},200,{"set-cookie":cookie("",0)})}
 if(path==="/api/admin/content"&&request.method==="GET"){const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);const {results}=await env.DB.prepare("SELECT slug,title,body,status,updated_at FROM site_content ORDER BY updated_at DESC").all();return json({items:results||[]})}
 if(path.startsWith("/api/admin/content/")&&request.method==="PUT"){
  const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);
  const slug=path.slice("/api/admin/content/".length);if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug))return json({error:"معرّف غير صالح"},400);
  const d=await request.json().catch(()=>null);const title=String(d?.title||"").trim(),body=String(d?.body||""),status=d?.status==="draft"?"draft":"published";
  if(!title||title.length>180||body.length>100000)return json({error:"المحتوى غير صالح"},400);
  await env.DB.prepare("INSERT INTO site_content(slug,title,body,status,updated_by,updated_at) VALUES(?,?,?,?,?,datetime('now')) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,body=excluded.body,status=excluded.status,updated_by=excluded.updated_by,updated_at=datetime('now')").bind(slug,title,body,status,u.id).run();
  await audit(env,u.id,"content.upsert",slug,ip);return json({ok:true,slug})
 }

 if(path==="/api/mosques"&&request.method==="GET"){
  const lat=Number(url.searchParams.get("lat")),lon=Number(url.searchParams.get("lon")),radius=Number(url.searchParams.get("radius")||5000);
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180||![1000,3000,5000,10000].includes(radius))return json({error:"إحداثيات الموقع أو نطاق البحث غير صالح."},400);
  const query='[out:json][timeout:20];(nwr(around:'+radius+','+lat+','+lon+')[\\"amenity\\"=\\"place_of_worship\\"][\\"religion\\"~\\"^(muslim|islam)$\\",i];nwr(around:'+radius+','+lat+','+lon+')[\\"building\\"=\\"mosque\\"];nwr(around:'+radius+','+lat+','+lon+')[\\"name\\"~\\"مسجد|mosque|masjid\\",i];);out center tags;';
  const mirrors=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter"];
  const askOverpass=async endpoint=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
   try{
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","Accept":"application/json"},body:"data="+encodeURIComponent(query),signal:controller.signal});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const data=await response.json();
    if(!Array.isArray(data.elements))throw new Error("Invalid Overpass response");
    if(!data.elements.length)throw new Error("No mapped mosques from this mirror");
    return data.elements;
   }finally{clearTimeout(timer)}
  };
  // Race all independent mirrors; return as soon as one has actual results.
  try{
   const elements=await Promise.any(mirrors.map(askOverpass));
   return json({elements,source:"OpenStreetMap Overpass"},200,{"cache-control":"public, max-age=300, stale-while-revalidate=600"});
  }catch(error){console.warn("MOSQUE_OVERPASS_MIRRORS_FAILED",error?.name||"Error")}
  // Nominatim fallback: allow realistic response time instead of the previous 2-second timeout.
  try{
   const dLat=radius/111320,dLon=radius/(111320*Math.max(.15,Math.cos(lat*Math.PI/180)));
   const viewbox=[lon-dLon,lat+dLat,lon+dLon,lat-dLat].join(",");
   const rowsAll=[];
   for(const term of ["mosque","masjid","مسجد"]){
    const endpoint="https://nominatim.openstreetmap.org/search?format=jsonv2&q="+encodeURIComponent(term)+"&bounded=1&viewbox="+encodeURIComponent(viewbox)+"&limit=30&addressdetails=1";
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
    let response;
    try{response=await fetch(endpoint,{headers:{"Accept":"application/json","User-Agent":"DaleelakEddini/1.2 (mosque locator; https://dalilek-anrsh.pages.dev)"},signal:controller.signal})}finally{clearTimeout(timer)}
    if(response.ok){const rows=await response.json();if(Array.isArray(rows))rowsAll.push(...rows)}
    if(rowsAll.length>=30)break;
    if(term!=="مسجد")await new Promise(resolve=>setTimeout(resolve,1100));
   }
   const seen=new Set();
   const elements=rowsAll.map(p=>({type:"nominatim",id:p.place_id,lat:Number(p.lat),lon:Number(p.lon),tags:{name:p.name||p.display_name?.split(",")[0]||"مسجد مسجل",amenity:"place_of_worship",religion:"muslim",source:"Nominatim / OpenStreetMap"}})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&!seen.has(p.id)&&(seen.add(p.id),true));
   if(elements.length)return json({elements,source:"Nominatim / OpenStreetMap"},200,{"cache-control":"public, max-age=300"});
  }catch(error){console.warn("MOSQUE_NOMINATIM_FAILED",error?.name||"Error")}
  return json({error:"تعذر الوصول إلى مصادر خرائط المساجد حالياً. تحقق من الإنترنت وحاول مجدداً بعد قليل."},503);
 }
 if(path==="/api/media/active"&&request.method==="GET"){
  const setting=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='active_background'").first();
  if(!setting)return json({active:null,backgrounds:[]},200,{"cache-control":"public, max-age=30"});
  let selected;try{selected=JSON.parse(setting.setting_value)}catch{return json({active:null,backgrounds:[]})}
  const backgrounds=selected?.backgrounds&&typeof selected.backgrounds==="object"?selected.backgrounds:(selected?.id&&["site","prayer","intro"].includes(selected.target)?{[selected.target]:selected.id}:{});
  const items=[];
  for(const target of ["site","prayer","intro"]){
   const id=backgrounds[target];if(!id)continue;
   const item=await env.DB.prepare("SELECT id,title,content_type,size_bytes,media_kind FROM site_media WHERE id=?").bind(id).first();
   if(item)items.push({...item,target,url:"/api/media/file/"+encodeURIComponent(item.id)});
  }
  return json({active:items[0]||null,backgrounds:items},200,{"cache-control":"public, max-age=30"});
 }
 if(path.startsWith("/api/media/file/")&&request.method==="GET"){
  const id=path.slice("/api/media/file/".length);
  if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"ملف غير موجود"},404);
  const item=await env.DB.prepare("SELECT object_key,content_type FROM site_media WHERE id=?").bind(id).first();
  if(!item)return json({error:"ملف غير موجود"},404);
  if(!env.MEDIA)return json({error:"تخزين الوسائط غير مفعّل بعد"},503);
  const object=await env.MEDIA.get(item.object_key);if(!object)return json({error:"ملف غير موجود"},404);
  return new Response(object.body,{headers:{"content-type":item.content_type,"cache-control":"public, max-age=31536000, immutable","etag":object.httpEtag||"","x-content-type-options":"nosniff"}});
 }
 if(path==="/api/admin/media"&&request.method==="GET"){
  const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);
  const {results}=await env.DB.prepare("SELECT id,title,content_type,size_bytes,media_kind,created_at FROM site_media ORDER BY created_at DESC").all();
  const setting=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='active_background'").first();
  let selected={};try{selected=setting?JSON.parse(setting.setting_value):{}}catch{}
  const backgrounds=selected?.backgrounds&&typeof selected.backgrounds==="object"?selected.backgrounds:(selected?.id&&selected.target?{[selected.target]:selected.id}:{});
  return json({items:(results||[]).map(x=>({...x,url:"/api/media/file/"+encodeURIComponent(x.id),activeTargets:Object.keys(backgrounds).filter(k=>backgrounds[k]===x.id)}))});
 }
 if(path==="/api/admin/media"&&request.method==="POST"){
  const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);
  if(!env.MEDIA)return json({error:"تخزين الصور والفيديوهات غير مفعّل في Cloudflare R2 بعد. فعّل R2 ثم اربط مخزن MEDIA بالمشروع."},503);
  const length=Number(request.headers.get("content-length")||0);if(length>121*1024*1024)return json({error:"حجم الطلب أكبر من الحد المسموح."},413);
  const form=await request.formData();const file=form.get("file");
  if(!file||typeof file.stream!=="function")return json({error:"اختر صورة أو فيديو أولاً."},400);
  const type=String(file.type||"").toLowerCase(),isImage=["image/jpeg","image/png","image/webp","image/avif"].includes(type),isVideo=["video/mp4","video/webm"].includes(type);
  const limit=isVideo?120*1024*1024:15*1024*1024;
  if((!isImage&&!isVideo)||file.size<1||file.size>limit)return json({error:"نوع الملف غير مدعوم أو حجمه يتجاوز الحد المسموح."},415);
  const id=crypto.randomUUID(),key="media/"+id,rawTitle=String(form.get("title")||"").trim(),title=(rawTitle||String(file.name||"وسائط دليلك الديني")).slice(0,120);
  try{
   await env.MEDIA.put(key,file.stream(),{httpMetadata:{contentType:type,cacheControl:"public, max-age=31536000, immutable"},customMetadata:{mediaId:id,uploadedBy:u.id}});
   await env.DB.prepare("INSERT INTO site_media(id,object_key,title,content_type,size_bytes,media_kind,created_by) VALUES(?,?,?,?,?,?,?)").bind(id,key,title,type,file.size,isVideo?"video":"image",u.id).run();
   await audit(env,u.id,"media.upload",id,ip);
   return json({ok:true,id,url:"/api/media/file/"+id},201);
  }catch(error){await env.MEDIA.delete(key).catch(()=>{});console.error("MEDIA_UPLOAD_FAILED",error?.name||"Error");return json({error:"تعذر حفظ الملف في التخزين. تحقق من ربط R2 وحاول مجدداً."},500)}
 }
 if(path==="/api/admin/media/reset"&&request.method==="POST"){
  const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);
  await env.DB.prepare("DELETE FROM site_settings WHERE setting_key='active_background'").run();
  await audit(env,u.id,"media.background.reset","active_background",ip);
  return json({ok:true,message:"تمت استعادة الخلفية الافتراضية."});
 }
 if(path.startsWith("/api/admin/media/")&&path.endsWith("/activate")&&request.method==="POST"){
  const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);
  const id=path.slice("/api/admin/media/".length,-"/activate".length);
  if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"معرّف الملف غير صالح"},400);
  const item=await env.DB.prepare("SELECT id FROM site_media WHERE id=?").bind(id).first();if(!item)return json({error:"الملف غير موجود"},404);
  const d=await request.json().catch(()=>null),target=String(d?.target||"site");
  if(!["site","prayer","intro","gallery"].includes(target))return json({error:"مكان العرض غير صالح"},400);
  const existing=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='active_background'").first();
  let current={};try{current=existing?JSON.parse(existing.setting_value):{}}catch{}
  const backgrounds=current?.backgrounds&&typeof current.backgrounds==="object"?{...current.backgrounds}:(current?.id&&current.target?{[current.target]:current.id}:{});
  if(target==="gallery"){}
  else backgrounds[target]=id;
  const value=JSON.stringify({backgrounds});
  if(Object.keys(backgrounds).length)await env.DB.prepare("INSERT INTO site_settings(setting_key,setting_value,updated_by,updated_at) VALUES('active_background',?,?,datetime('now')) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=datetime('now')").bind(value,u.id).run();
  else await env.DB.prepare("DELETE FROM site_settings WHERE setting_key='active_background'").run();
  await audit(env,u.id,"media.activate",id,ip);return json({ok:true,target});
 }
 if(path.startsWith("/api/admin/media/")&&request.method==="DELETE"){
  const u=await admin(request,env);if(!u)return json({error:"غير مصرح"},401);
  const id=path.slice("/api/admin/media/".length);if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"معرّف الملف غير صالح"},400);
  const item=await env.DB.prepare("SELECT object_key FROM site_media WHERE id=?").bind(id).first();if(!item)return json({error:"الملف غير موجود"},404);
  const setting=await env.DB.prepare("SELECT setting_value FROM site_settings WHERE setting_key='active_background'").first();
  if(setting){try{const current=JSON.parse(setting.setting_value),backgrounds=current?.backgrounds&&typeof current.backgrounds==="object"?{...current.backgrounds}:(current?.id&&current.target?{[current.target]:current.id}:{});for(const target of Object.keys(backgrounds))if(backgrounds[target]===id)delete backgrounds[target];if(Object.keys(backgrounds).length)await env.DB.prepare("UPDATE site_settings SET setting_value=?,updated_by=?,updated_at=datetime('now') WHERE setting_key='active_background'").bind(JSON.stringify({backgrounds}),u.id).run();else await env.DB.prepare("DELETE FROM site_settings WHERE setting_key='active_background'").run()}catch{}}
  if(env.MEDIA)await env.MEDIA.delete(item.object_key);
  await env.DB.prepare("DELETE FROM site_media WHERE id=?").bind(id).run();
  await audit(env,u.id,"media.delete",id,ip);return json({ok:true});
 }

 return json({error:"المسار غير موجود"},404);
}