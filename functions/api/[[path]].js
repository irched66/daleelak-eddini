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

 if(path==="/api/prayer"&&request.method==="GET"){
  const mode=url.searchParams.get("mode")==="gps"?"gps":"city";
  const kind=url.searchParams.get("kind")==="calendar"?"calendar":"timings";
  const method=Number(url.searchParams.get("method")||19);
  const school=Number(url.searchParams.get("school")||0);
  if(!Number.isInteger(method)||method<0||method>23||![0,1].includes(school))return json({error:"إعدادات حساب المواقيت غير صالحة."},400);
  let endpoint;
  if(kind==="calendar"){
   const year=Number(url.searchParams.get("year")),month=Number(url.searchParams.get("month"));
   if(!Number.isInteger(year)||year<2020||year>2100||!Number.isInteger(month)||month<1||month>12)return json({error:"تاريخ التقويم غير صالح."},400);
   endpoint=mode==="gps"?`calendar/${year}/${month}`:`calendarByCity/${year}/${month}`;
  }else endpoint=mode==="gps"?"timings":"timingsByCity";
  const target=new URL("https://api.aladhan.com/v1/"+endpoint);
  if(mode==="gps"){
   const lat=Number(url.searchParams.get("latitude")),lon=Number(url.searchParams.get("longitude"));
   if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return json({error:"إحداثيات الموقع غير صالحة."},400);
   target.searchParams.set("latitude",String(lat));target.searchParams.set("longitude",String(lon));
  }else{
   const city=String(url.searchParams.get("city")||"Constantine").trim();
   const country=String(url.searchParams.get("country")||"Algeria").trim();
   const validPlaceName=value=>value.length>=2&&value.length<=80&&value.indexOf("<")<0&&value.indexOf(">")<0;
   if(!validPlaceName(city)||!validPlaceName(country))return json({error:"اسم المدينة أو الدولة غير صالح."},400);
   target.searchParams.set("city",city);target.searchParams.set("country",country);
  }
  target.searchParams.set("method",String(method));target.searchParams.set("school",String(school));
  try{
   const upstream=await fetch(target.toString(),{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
   const payload=await upstream.json().catch(()=>null);
   if(!upstream.ok||payload?.code!==200)return json({error:"تعذر جلب بيانات المواقيت من المصدر حالياً."},502);
   return json(payload,200,{"cache-control":"public, max-age=60"});
  }catch(error){
   console.error("PRAYER_PROVIDER_FAILURE",error?.name||"Error");
   return json({error:"مصدر مواقيت الصلاة غير متاح مؤقتاً."},502);
  }
 }

 if(path==="/api/location/reverse"&&request.method==="GET"){
  const lat=Number(url.searchParams.get("latitude")),lon=Number(url.searchParams.get("longitude"));
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return json({error:"إحداثيات الموقع غير صالحة."},400);
  const target=new URL("https://nominatim.openstreetmap.org/reverse");
  target.searchParams.set("format","jsonv2");target.searchParams.set("lat",String(lat));target.searchParams.set("lon",String(lon));target.searchParams.set("zoom","10");target.searchParams.set("addressdetails","1");
  const language=["ar","fr","en"].includes(url.searchParams.get("lang"))?url.searchParams.get("lang"):"ar";
  try{
   const upstream=await fetch(target.toString(),{headers:{Accept:"application/json","Accept-Language":language+",en;q=0.8","User-Agent":"DaleelakEddini/1.2 (https://dalilek-anrsh.pages.dev)"},signal:AbortSignal.timeout(9000)});
   const payload=await upstream.json().catch(()=>null);
   if(!upstream.ok||!payload?.address)return json({error:"تعذر تحديد اسم المدينة والدولة حالياً."},502);
   const address=payload.address;
   const city=address.city||address.town||address.village||address.municipality||address.county||address.state_district||address.state||"";
   const country=address.country||"";
   return json({city,country,display_name:payload.display_name||""},200,{"cache-control":"public, max-age=3600"});
  }catch(error){
   console.warn("LOCATION_REVERSE_LOOKUP_FAILED",error?.name||"Error");
   return json({error:"خدمة تحديد اسم المدينة غير متاحة مؤقتاً."},502);
  }
 }

 if(path==="/api/ai/chat"&&request.method==="POST"){
  if(!originOK(request))return json({error:"مصدر الطلب غير مسموح."},403);
  if(!env.AI||typeof env.AI.run!=="function")return json({error:"خدمة الذكاء الاصطناعي غير مفعّلة بعد. أضف Workers AI binding باسم AI إلى إعدادات مشروع Pages ثم أعد النشر."},503);
  const size=Number(request.headers.get("content-length")||0);
  if(size>16000)return json({error:"المحادثة طويلة جداً. ابدأ محادثة جديدة."},413);
  const data=await request.json().catch(()=>null);
  if(!data||!Array.isArray(data.messages))return json({error:"السؤال غير صالح."},400);
  const messages=data.messages.slice(-8).filter(m=>m&&["user","assistant"].includes(m.role)&&typeof m.content==="string").map(m=>({role:m.role,content:m.content.trim().slice(0,1200)})).filter(m=>m.content);
  if(!messages.length||messages[messages.length-1].role!=="user")return json({error:"اكتب سؤالك أولاً."},400);
  if(messages.reduce((n,m)=>n+m.content.length,0)>6000)return json({error:"المحادثة طويلة جداً. ابدأ محادثة جديدة."},413);
  const system="أنت مساعد ديني تعليمي لمنصة دليلك الديني. أجب بلغة السائل: العربية أو الفرنسية أو الإنجليزية. اشرح بوضوح واحترام. لا تخترع آيات أو أحاديث أو مصادر أو نسب أقوال. اذكر المصدر فقط عندما تكون واثقاً منه، وصرّح بعدم التأكد عند الشك. ميّز بين النص الشرعي والشرح، واذكر وجود الخلاف الفقهي عند الحاجة. لا تصدر فتاوى ملزمة في الطلاق والمواريث والنذور والكفارات والمعاملات والحالات الشخصية؛ وجّه السائل إلى إمام أو جهة إفتاء موثوقة. إذا لم تعرف، قل لا أعلم ولا تخمّن.";
  try{
   const result=await env.AI.run("@cf/zai-org/glm-4.7-flash",{messages:[{role:"system",content:system},...messages],max_tokens:850,temperature:0.25});
   const answer=String(result?.response||result?.choices?.[0]?.message?.content||"").trim();
   if(!answer)return json({error:"لم تصل إجابة من النموذج. حاول مجدداً."},502);
   return json({answer},200,{"cache-control":"no-store"});
  }catch(error){
   console.error("RELIGIOUS_AI_FAILURE",error?.name||"Error");
   return json({error:"تعذر تشغيل المساعد حالياً. حاول بعد قليل."},503);
  }
 }

 if(path==="/api/admin/status"&&request.method==="GET"){const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users").first();return json({setupAvailable:(row?.n||0)===0})}
 if(path==="/api/content"&&request.method==="GET"){const {results}=await env.DB.prepare("SELECT slug,title,body,updated_at FROM site_content WHERE status='published' ORDER BY updated_at DESC").all();return json({items:results||[]},200,{"cache-control":"public, max-age=60"})}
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
  const query='[out:json][timeout:20];(nwr(around:'+radius+','+lat+','+lon+')["amenity"="place_of_worship"]["religion"~"^(muslim|islam)$",i];nwr(around:'+radius+','+lat+','+lon+')["building"="mosque"];nwr(around:'+radius+','+lat+','+lon+')["name"~"مسجد|mosque|masjid",i];);out center tags;';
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
   const elements=rowsAll.filter(p=>(p.category==="amenity"&&p.type==="place_of_worship")||(p.category==="building"&&p.type==="mosque")||p.type==="mosque").map(p=>({type:"nominatim",id:p.place_id,lat:Number(p.lat),lon:Number(p.lon),tags:{name:p.name||p.display_name?.split(",")[0]||"مسجد مسجل",amenity:"place_of_worship",religion:"muslim",source:"Nominatim / OpenStreetMap"}})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&!seen.has(p.id)&&(seen.add(p.id),true));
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