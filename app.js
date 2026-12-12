const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const PRAYERS=[["الفجر","Fajr"],["الشروق","Sunrise"],["الظهر","Dhuhr"],["العصر","Asr"],["المغرب","Maghrib"],["العشاء","Isha"]];
const WILAYAS=[["01","أدرار","Adrar"],["02","الشلف","Chlef"],["03","الأغواط","Laghouat"],["04","أم البواقي","Oum El Bouaghi"],["05","باتنة","Batna"],["06","بجاية","Bejaia"],["07","بسكرة","Biskra"],["08","بشار","Bechar"],["09","البليدة","Blida"],["10","البويرة","Bouira"],["11","تمنراست","Tamanrasset"],["12","تبسة","Tebessa"],["13","تلمسان","Tlemcen"],["14","تيارت","Tiaret"],["15","تيزي وزو","Tizi Ouzou"],["16","الجزائر","Algiers"],["17","الجلفة","Djelfa"],["18","جيجل","Jijel"],["19","سطيف","Setif"],["20","سعيدة","Saida"],["21","سكيكدة","Skikda"],["22","سيدي بلعباس","Sidi Bel Abbes"],["23","عنابة","Annaba"],["24","قالمة","Guelma"],["25","قسنطينة","Constantine"],["26","المدية","Medea"],["27","مستغانم","Mostaganem"],["28","المسيلة","M'Sila"],["29","معسكر","Mascara"],["30","ورقلة","Ouargla"],["31","وهران","Oran"],["32","البيض","El Bayadh"],["33","إليزي","Illizi"],["34","برج بوعريريج","Bordj Bou Arreridj"],["35","بومرداس","Boumerdes"],["36","الطارف","El Tarf"],["37","تندوف","Tindouf"],["38","تيسمسيلت","Tissemsilt"],["39","الوادي","El Oued"],["40","خنشلة","Khenchela"],["41","سوق أهراس","Souk Ahras"],["42","تيبازة","Tipaza"],["43","ميلة","Mila"],["44","عين الدفلى","Ain Defla"],["45","النعامة","Naama"],["46","عين تموشنت","Ain Temouchent"],["47","غرداية","Ghardaia"],["48","غليزان","Relizane"],["49","تيميمون","Timimoun"],["50","برج باجي مختار","Bordj Badji Mokhtar"],["51","أولاد جلال","Ouled Djellal"],["52","بني عباس","Beni Abbes"],["53","عين صالح","In Salah"],["54","عين قزام","In Guezzam"],["55","تقرت","Touggourt"],["56","جانت","Djanet"],["57","المغير","El M'Ghair"],["58","المنيعة","El Meniaa"],["59","أفلو","Aflou"],["60","بريكة","Barika"],["61","القنطرة","El Kantara"],["62","بئر العاتر","Bir El Ater"],["63","العريشة","El Aricha"],["64","قصر الشلالة","Ksar Chellala"],["65","عين وسارة","Ain Oussera"],["66","مسعد","Messaad"],["67","قصر البخاري","Ksar El Boukhari"],["68","بوسعادة","Bou Saada"],["69","الأبيض سيدي الشيخ","El Abiodh Sidi Cheikh"]];
const state={lat:36.365,lon:6.6147,city:"قسنطينة",cityLatin:"Constantine",wilayaCode:"25",locationMode:"city",method:19,school:0,times:null};
const panels={
quran:["القرآن الكريم",'<div class="quran-tools"><label>اختر السورة <select id="surahSelect"><option>جارٍ تحميل السور…</option></select></label><button class="button primary" id="loadSurah" type="button">عرض السورة</button></div><div id="surahText" aria-live="polite"><p>اختر سورة لعرض آياتها.</p></div><p><a href="https://quran.com/ar" target="_blank" rel="noopener">المصحف والتلاوات عبر Quran.com</a></p>'],
adhkar:["الأذكار",'<h3>سبحان الله وبحمده</h3><p>سُبْحَانَ اللهِ وَبِحَمْدِهِ.</p><div class="tasbeeh"><strong id="tasbeehCount">0</strong><button class="button primary" id="tasbeehTap" type="button">تسبيح</button><button class="button outline" id="tasbeehReset" type="button">تصفير</button></div><p>أستغفر الله وأتوب إليه.</p><p>اللهم صل وسلم على نبينا محمد.</p>'],
qibla:["اتجاه القبلة",'<p>اسمح بالوصول إلى الموقع لتحديد اتجاه القبلة تقريبياً.</p><button class="button primary" id="qiblaLocate">تحديد الاتجاه</button><p id="qiblaResult" class="muted"></p>'],
mosques:["المساجد القريبة منك",'<p>اسمح باستخدام GPS للعثور على المساجد القريبة منك وترتيبها حسب المسافة.</p><div class="mosque-tools"><label>نطاق البحث <select id="mosqueRadius"><option value="1000">1 كم</option><option value="3000">3 كم</option><option value="5000" selected>5 كم</option><option value="10000">10 كم</option></select></label><button class="button primary" id="findMosques" type="button">تحديد موقعي والبحث</button></div><p id="mosqueStatus" class="small-note" aria-live="polite">لن يتم طلب موقعك إلا بعد الضغط على الزر.</p><div id="mosqueResults"></div><p class="small-note">المواقع من OpenStreetMap وقد تكون البيانات ناقصة أو غير محدثة. تحقق من المسجد قبل التوجه إليه.</p>'],
hadith:["الحديث النبوي",'<p>قال رسول الله ﷺ: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى» — متفق عليه.</p>'],
learn:["تعلم العبادات",'<h3>صفة الوضوء باختصار</h3><ol><li>النية والتسمية.</li><li>غسل الكفين والمضمضة والاستنشاق.</li><li>غسل الوجه واليدين إلى المرفقين.</li><li>مسح الرأس والأذنين.</li><li>غسل الرجلين إلى الكعبين.</li></ol><p>يرجى الرجوع إلى أهل العلم في المسائل التفصيلية.</p>'],
hajj:["مناسك الحج والعمرة والتصاريح",'<div class="rituals-guide"><h3>🇩🇿 البوابة الجزائرية للحج</h3><p>البوابة الرسمية التابعة للديوان الوطني للحج والعمرة، والمخصصة لإجراءات الحج للحجاج الجزائريين، مثل التسجيل وإنشاء الحساب ومتابعة الملف والخدمات الرقمية المتاحة حسب موسم الحج.</p><a class="button primary" href="https://bawabetelhadj.dz/" target="_blank" rel="noopener">الدخول إلى البوابة الجزائرية للحج</a><p><a href="https://onpo.dz/?page_id=3091" target="_blank" rel="noopener">التعريف بالخدمات عبر موقع الديوان الوطني للحج والعمرة</a></p><p class="small-note">تُفتح الخدمات والآجال وفق إعلانات الديوان لكل موسم؛ تحقق من البلاغات الرسمية ولا تعتمد على وسطاء.</p><hr><h3>🕋 تصريح العمرة ودخول المسجد الحرام</h3><p>لأداء مناسك العمرة، استخرج التصريح الرسمي من تطبيق «نسك» قبل التوجه إلى المسجد الحرام، واختر الموعد المتاح واتبع التعليمات الظاهرة في التطبيق. لا يصدر هذا الدليل تصاريح ولا يحجز مواعيد نيابةً عنك.</p><p class="small-note">تنظيم الدخول والطاقة الاستيعابية قد يتغيران حسب الموسم والتعليمات الرسمية؛ تحقق من نسك والجهات السعودية قبل الذهاب. لا نفترض وجود موعد عام مستقل لكل صلاة.</p><a class="button primary" href="https://www.nusuk.sa/service-details/174" target="_blank" rel="noopener">طلب تصريح العمرة عبر نسك</a><hr><h3>🌿 موعد الصلاة في الروضة الشريفة – المسجد النبوي</h3><p>حجز الروضة منفصل عن تصريح العمرة، ويكون للرجال والنساء وفق المواعيد المتاحة في نسك.</p><ol><li>افتح تطبيق نسك وسجّل الدخول.</li><li>من الصفحة الرئيسية اختر «الروضة».</li><li>اختر خدمة تصريح الصلاة في الروضة (رجال أو نساء).</li><li>حدد المرافقين إن وجدوا.</li><li>اختر التاريخ والوقت المتاحين.</li><li>راجع البيانات والتعليمات ثم أكّد إصدار التصريح.</li></ol><p class="small-note">الخدمة الرسمية مجانية بحسب صفحة نسك؛ لا تدفع لأي وسيط مقابل الموعد.</p><a class="button primary" href="https://www.nusuk.sa/service-details/152" target="_blank" rel="noopener">حجز موعد الروضة الشريفة</a><hr><h3>📲 افتح منصة نسك الرسمية</h3><p>تابع التصاريح والمواعيد من المصدر السعودي الرسمي، فقد تتغير الشروط والتوفر.</p><a class="button outline" href="https://www.nusuk.sa/" target="_blank" rel="noopener">موقع نسك الرسمي</a><p><a href="https://onelink.to/nusuk" target="_blank" rel="noopener">تحميل تطبيق نسك</a></p><h3>تنبيهات مهمة للمسافر</h3><ul><li>احتفظ بالتصريح ورمز QR على هاتفك، ويفضل حفظ نسخة متاحة دون إنترنت.</li><li>التزم بالتاريخ والوقت المحددين في التصريح وبمسارات الدخول.</li><li>تحقق من صلاحية التأشيرة ومتطلبات السفر والاشتراطات الصحية قبل المغادرة.</li><li>في حال عدم ظهور مواعيد، راجع التطبيق لاحقاً ولا تعتمد على روابط أو وسطاء غير رسميين.</li></ul><p class="small-note">المعلومات إرشادية مستندة إلى خدمات وزارة الحج والعمرة ومنصة نسك، وقد تتغير بحسب التعليمات والمواسم.</p></div>'],
dua:["أدعية متنوعة",'<p>رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.</p><p>اللهم أعنّا على ذكرك وشكرك وحسن عبادتك.</p>'],
dailyFiqh:["فقه يومي",'<h3>فقه الطهارة والصلاة</h3><p>تعلم أحكام الطهارة والصلاة خطوة بخطوة، مع التنبيه إلى أن المسائل الخلافية والفتاوى الخاصة تُرجع فيها إلى أهل العلم.</p><ul><li>المحافظة على شروط الصلاة وأركانها.</li><li>تعلم صفة الوضوء الصحيحة.</li><li>سؤال أهل العلم عند الاشتباه.</li></ul>'],
occasions:["المناسبات الإسلامية",'<h3>المناسبات والتذكير</h3><p>يعرض هذا القسم المناسبات الهجرية بعد ضبط التقويم المحلي. قد يختلف ثبوت بدايات الأشهر باختلاف الرؤية والجهات الرسمية.</p><p>تابع الإعلانات الرسمية في بلدك لتأكيد المناسبات.</p>'],
zakat:["حاسبة الزكاة",'<p>أدخل قيمة المال الذي حال عليه الحول وقيمة النصاب المعتمدة محلياً لحساب تقديري.</p><label>المال الخاضع للزكاة <input id="zakatAmount" type="number" min="0" step="0.01" placeholder="0"></label><label>قيمة النصاب <input id="zakatNisab" type="number" min="0" step="0.01" placeholder="أدخل قيمة النصاب"></label><button class="button primary" id="zakatCalc" type="button">احسب الزكاة</button><p id="zakatResult" aria-live="polite"></p><p class="small-note">الحساب تقديري بنسبة 2.5% عند بلوغ النصاب وحولان الحول، وتُراجع الحالات الخاصة مع مختص شرعي.</p>'],
fasting:["الصيام",'<h3>دليل الصيام</h3><ul><li>النية والإمساك عن المفطرات من طلوع الفجر إلى غروب الشمس.</li><li>المحافظة على الصلاة والذكر وحسن الخلق.</li><li>تعجيل الفطر عند تحقق الغروب.</li></ul><p>أحكام المرض والسفر والقضاء والكفارة تحتاج إلى سؤال أهل العلم بحسب الحالة.</p>'],
travelDua:["دعاء السفر",'<h3>دعاء السفر</h3><p>«الله أكبر، الله أكبر، الله أكبر، سبحان الذي سخّر لنا هذا وما كنا له مقرنين، وإنا إلى ربنا لمنقلبون».</p><p>اللهم إنا نسألك في سفرنا هذا البر والتقوى ومن العمل ما ترضى.</p>'],
archive:["الأرشيف",'<h3>المكتبة والأرشيف</h3><div id="publicArchive"><p>جارٍ تحميل المواد المنشورة…</p></div>'],
settings:["الإعدادات",'<label>طريقة حساب مواقيت الصلاة <select id="calcMethod"><option value="19">الجزائر (19)</option><option value="3">رابطة العالم الإسلامي (3)</option><option value="2">ISNA (2)</option><option value="5">الهيئة المصرية (5)</option></select></label><p><label>المذهب في حساب العصر <select id="schoolSelect"><option value="0">الشافعي / المالكي / الحنبلي</option><option value="1">الحنفي</option></select></label></p><p><label><input type="checkbox" id="adhanEnabled"> تفعيل الأذان عند دخول وقت الصلاة (يحتاج اتصالاً بالإنترنت)</label></p><p><button class="button outline" id="testAdhan" type="button">تجربة صوت الأذان</button> <span id="adhanStatus" class="small-note" aria-live="polite"></span></p><p class="small-note">مصدر التسجيل: Wikimedia Commons، تسجيل متاح للعموم. يلزم اتصال بالإنترنت؛ وقد يمنع الهاتف التشغيل التلقائي إذا كان التطبيق مغلقاً أو في الخلفية.</p>']
};
const ADHAN_AUDIO_URL="https://commons.wikimedia.org/wiki/Special:Redirect/file/Call_to_prayer_by_Sabah_Fakhry.mp3";const adhanAudio=new Audio(ADHAN_AUDIO_URL);adhanAudio.preload="auto";adhanAudio.volume=1;adhanAudio.addEventListener("error",()=>{const status=$("#adhanStatus");if(status)status.textContent="تعذر تحميل ملف الأذان. تحقق من اتصال الإنترنت ثم اضغط إعادة التجربة."});let lastAdhanKey="";let adhanEnabled=localStorage.getItem("daleel-adhan")==="1";
function checkAdhan(){if(!adhanEnabled||!state.times)return;const now=new Date();const key=now.toDateString()+"-"+now.getHours()+":"+now.getMinutes();const match=PRAYERS.filter(([n,k])=>k!=="Sunrise").find(([n,k])=>cleanTime(state.times.timings[k])===String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0"));if(match&&lastAdhanKey!==key){lastAdhanKey=key;adhanAudio.currentTime=0;adhanAudio.play().then(()=>{const status=$("#adhanStatus");if(status)status.textContent="بدأ الأذان عند دخول وقت "+match[0]+"."}).catch(()=>{const status=$("#adhanStatus");if(status)status.textContent="حان وقت "+match[0]+". اضغط «تجربة صوت الأذان» للسماح بالتشغيل؛ قد يمنع المتصفح التشغيل التلقائي."})}}

function distanceKm(a,b,c,d){const r=Math.PI/180,da=(c-a)*r,dl=(d-b)*r,x=Math.sin(da/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dl/2)**2;return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
function mapLink(lat,lon){return "https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(lat+","+lon)}
async function findNearbyMosques(lat,lon,radius){
 const status=$("#mosqueStatus"),out=$("#mosqueResults");
 status.textContent="جارٍ البحث عن المساجد حول موقعك…";out.replaceChildren();
 const query='[out:json][timeout:35];('+
 'nwr(around:'+radius+','+lat+','+lon+')["amenity"="place_of_worship"]["religion"~"^(muslim|islam)$",i];'+
 'nwr(around:'+radius+','+lat+','+lon+')["building"="mosque"];'+
 'nwr(around:'+radius+','+lat+','+lon+')["name"~"مسجد|mosque|masjid",i];'+
 ');out center tags;';
 const endpoints=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"];
 let data=null,lastError=null;
 for(const endpoint of endpoints){
  for(const method of ["POST","GET"]){
   try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
    let response;
    try{
     const options=method==="POST"?{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","Accept":"application/json"},body:"data="+encodeURIComponent(query),signal:controller.signal,cache:"no-store"}:{method:"GET",headers:{"Accept":"application/json"},signal:controller.signal,cache:"no-store"};
     response=await fetch(method==="GET"?endpoint+"?data="+encodeURIComponent(query):endpoint,options);
    }finally{clearTimeout(timer)}
    if(!response.ok)throw Error("HTTP "+response.status);
    data=await response.json();
    if(!Array.isArray(data.elements))throw Error("استجابة خريطة غير صالحة");
    break;
   }catch(e){lastError=e;data=null}
  }
  if(data)break;
 }
 if(!data){status.textContent="تعذر الاتصال بخدمة خرائط المساجد بعد تجربة أكثر من خادم. تحقق من الإنترنت وحاول مجدداً."+(lastError?.name==="AbortError"?" انتهت مهلة الاتصال.":"");return}
 const places=(data.elements||[]).map(el=>{
  const p=el.center||el,t=el.tags||{};
  return {name:t["name:ar"]||t.name||t["name:fr"]||"مسجد دون اسم مسجل",lat:p.lat,lon:p.lon,d:distanceKm(lat,lon,p.lat,p.lon),type:t.amenity==="place_of_worship"?"مكان عبادة مسجل":"مسجد مسجل"};
 }).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.lat>=-90&&p.lat<=90&&p.lon>=-180&&p.lon<=180)
 .sort((a,b)=>a.d-b.d);
 const unique=places.filter((p,i)=>places.findIndex(x=>Math.abs(x.lat-p.lat)<0.00001&&Math.abs(x.lon-p.lon)<0.00001)===i);
 if(!unique.length){status.textContent="لم تُسجّل خريطة OpenStreetMap مساجد ضمن "+(radius/1000)+" كم من موقعك. جرّب 10 كم؛ وقد تكون بعض المساجد غير مضافة إلى الخريطة.";return}
 status.textContent="عُثر على "+unique.length+" مسجد/مكان عبادة ضمن "+(radius/1000)+" كم، مرتبة من الأقرب.";
 out.innerHTML=unique.slice(0,40).map(p=>'<article class="mosque-result"><div><strong>'+escapeHtml(p.name)+'</strong><small>'+p.d.toFixed(2)+' كم تقريباً · '+p.type+'</small></div><a class="button outline small" href="'+mapLink(p.lat,p.lon)+'" target="_blank" rel="noopener">الاتجاهات</a></article>').join("");
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
window.addEventListener("orientationchange",()=>{adhanAudio.pause();adhanAudio.currentTime=0});
function updateClock(){const now=new Date();$("#clockBar").textContent=new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit",numberingSystem:"latn"}).format(now);$("#gregBar").textContent=new Intl.DateTimeFormat("ar-DZ-u-nu-latn",{weekday:"long",day:"numeric",month:"long",year:"numeric",numberingSystem:"latn"}).format(now);try{$("#hijriBar").textContent=new Intl.DateTimeFormat("ar-SA-u-ca-islamic-nu-latn",{day:"numeric",month:"long",year:"numeric",numberingSystem:"latn"}).format(now)}catch{$("#hijriBar").textContent="—"}$("#todayLabel").textContent=new Intl.DateTimeFormat("ar-DZ",{weekday:"long"}).format(now)}
function cleanTime(v){return (v||"").split(" ")[0]}
function minutes(v){const [h,m]=cleanTime(v).split(":").map(Number);return h*60+m}
function renderPrayer(data){state.times=data;const now=new Date(),current=now.getHours()*60+now.getMinutes();let next=PRAYERS.filter(([n,k])=>k!=="Sunrise").find(([n,k])=>minutes(data.timings[k])>current);if(!next)next=["الفجر","Fajr"];$("#nextPrayer").textContent="الصلاة القادمة: "+next[0]+" · "+cleanTime(data.timings[next[1]]);$("#prayerGrid").innerHTML=PRAYERS.map(([name,key])=>{const active=key===next[1];return '<div class="prayer-item '+(active?"active":"")+'"><strong>'+name+'</strong><span>'+cleanTime(data.timings[key])+'</span></div>'}).join("");$("#prayerStrip").innerHTML=PRAYERS.map(([name,key])=>'<span class="'+(key===next[1]?"active":"")+'">'+name+' '+cleanTime(data.timings[key])+'</span>').join("");$("#prayerNote").textContent="مواقيت "+(data.date?.readable||"اليوم")+" · طريقة الحساب: "+state.method+" · يرجى مطابقتها مع الرزنامة الرسمية المحلية."}
async function loadPrayer(){const grid=$("#prayerGrid");grid.innerHTML='<p class="muted">جارٍ تحميل المواقيت…</p>';const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const url=new URL(state.locationMode==="gps"?"https://api.aladhan.com/v1/timings":"https://api.aladhan.com/v1/timingsByCity");if(state.locationMode==="gps"){url.searchParams.set("latitude",state.lat);url.searchParams.set("longitude",state.lon)}else{url.searchParams.set("city",state.cityLatin);url.searchParams.set("country","Algeria")}url.searchParams.set("method",state.method);url.searchParams.set("school",state.school);const r=await fetch(url,{signal:controller.signal,cache:"no-store"});if(!r.ok)throw Error("تعذر الاتصال بمصدر المواقيت");const j=await r.json();if(j.code!==200||!j.data?.timings)throw Error("لم تصل بيانات المواقيت");renderPrayer(j.data)}catch(e){grid.innerHTML='<p class="muted">'+(e.name==="AbortError"?"انتهت مهلة تحميل المواقيت. تحقق من الإنترنت ثم اضغط تحديث.":'تعذر تحميل المواقيت لهذه المدينة حالياً. جرّب GPS أو مدينة أخرى.')+'</p>';$("#nextPrayer").textContent="المواقيت غير متاحة"}finally{clearTimeout(timer)}}
let gpsWatchId=null;let lastGpsPrayerUpdate=0;function applyGpsPosition(p){const lat=p.coords.latitude,lon=p.coords.longitude;const moved=Math.hypot((lat-state.lat)*111,(lon-state.lon)*85)>20;state.lat=lat;state.lon=lon;state.city="موقعي الحالي";state.locationMode="gps";if(moved||Date.now()-lastGpsPrayerUpdate>1800000){lastGpsPrayerUpdate=Date.now();loadPrayer()}}function locate(){if(!navigator.geolocation){alert("الموقع الجغرافي غير مدعوم في هذا الجهاز");return}navigator.geolocation.getCurrentPosition(p=>{applyGpsPosition(p);if(gpsWatchId===null&&navigator.geolocation.watchPosition){gpsWatchId=navigator.geolocation.watchPosition(applyGpsPosition,()=>{}, {enableHighAccuracy:false,maximumAge:120000,timeout:20000})}},()=>alert("تعذر تحديد الموقع. تحقق من صلاحية GPS."),{enableHighAccuracy:true,timeout:12000,maximumAge:60000})}

async function loadPublicArchive(){const box=$("#publicArchive");if(!box)return;try{const r=await fetch("./api/content",{headers:{"Accept":"application/json"}});if(!r.ok)throw Error();const j=await r.json();box.replaceChildren();if(!j.items?.length){box.textContent="لا توجد مواد منشورة في الأرشيف حالياً.";return}j.items.forEach(item=>{const article=document.createElement("article");article.className="archive-item";const title=document.createElement("h3");title.textContent=item.title;const body=document.createElement("p");body.textContent=item.body;article.append(title,body);box.append(article)})}catch{box.textContent="تعذر تحميل الأرشيف حالياً."}}
async function adminRequest(path,options={}){const r=await fetch("./api/admin/"+path,{credentials:"same-origin",headers:{"Accept":"application/json","Content-Type":"application/json",...(options.headers||{})},...options});const raw=await r.text();let data;try{data=raw?JSON.parse(raw):{}}catch{data={error:"استجابة الخادم ليست JSON صالحاً"}}if(!r.ok){const message=data.error||("تعذر تنفيذ الطلب (HTTP "+r.status+"). "+(r.status>=500?"الخدمة تواجه خطأً داخلياً؛ تحقق من إعدادات قاعدة البيانات وربط سر التهيئة.":"راجع البيانات وحاول مجدداً."));throw Error(message)}if(!data||typeof data!=="object")throw Error("استجابة الخادم غير صالحة.");return data}

function mediaElement(item){
 const el=document.createElement(item.media_kind==="video"?"video":"img");
 el.src=item.url;el.alt=item.title||"خلفية دليلك الديني";
 if(item.media_kind==="video"){el.autoplay=true;el.muted=true;el.loop=true;el.playsInline=true;el.setAttribute("playsinline","");el.addEventListener("error",()=>{el.replaceWith(document.createTextNode("تعذر تشغيل الفيديو الخلفي."))},{once:true});}
 else {el.loading="eager";el.decoding="async";}
 return el;
}
function mountMediaBackground(target,item){
 const ids={site:"siteBackground",prayer:"prayerPanelBackground",intro:"introBackground"};
 const host=document.getElementById(ids[target]);if(!host)return;
 host.replaceChildren();
 if(!item){host.hidden=true;return}
 host.hidden=false;host.append(mediaElement(item));
 if(target==="site")document.body.classList.add("media-bg-active");
}
async function loadActiveBackground(){
 try{
  const r=await fetch("./api/media/active",{headers:{"Accept":"application/json"}});
  if(!r.ok)return;const data=await r.json();
  for(const target of ["site","prayer","intro"])mountMediaBackground(target,null);
  if(data.active&&data.active.target!=="gallery")mountMediaBackground(data.active.target,data.active);
 }catch{}
}
async function mediaApi(path,options={}){
 const r=await fetch("./api/admin/"+path,{credentials:"same-origin",...options});
 const raw=await r.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{}
 if(!r.ok)throw Error(data.error||("تعذر تنفيذ العملية (HTTP "+r.status+")."));
 return data;
}
function mediaPreview(file){
 const box=$("#mediaPreview");if(!box)return;box.replaceChildren();
 if(!file){box.textContent="ستظهر المعاينة هنا بعد اختيار الملف.";return}
 const url=URL.createObjectURL(file),el=document.createElement(file.type.startsWith("video/")?"video":"img");
 el.src=url;el.className="media-preview-content";
 if(el.tagName==="VIDEO"){el.controls=true;el.muted=true;el.playsInline=true}
 else el.alt="معاينة الملف المحدد";
 box.append(el);
}
async function loadAdminMedia(){
 const box=$("#adminMediaList");if(!box)return;box.textContent="جارٍ تحميل الملفات…";
 try{
  const data=await mediaApi("media",{method:"GET"});box.replaceChildren();
  if(!data.items?.length){box.textContent="لم ترفع أي صور أو فيديوهات بعد.";return}
  data.items.forEach(item=>{
   const card=document.createElement("article");card.className="admin-media-item";
   const thumb=document.createElement(item.media_kind==="video"?"video":"img");thumb.src=item.url;thumb.className="admin-media-thumb";
   if(item.media_kind==="video"){thumb.muted=true;thumb.playsInline=true}
   else thumb.alt=item.title;
   const details=document.createElement("div");details.className="admin-media-details";
   const title=document.createElement("strong");title.textContent=item.title;
   const meta=document.createElement("small");meta.textContent=(item.media_kind==="video"?"فيديو":"صورة")+" · "+(item.size_bytes/1048576).toFixed(1)+" MB";
   details.append(title,meta);
   const actions=document.createElement("div");actions.className="admin-media-actions";
   const activate=document.createElement("button");activate.type="button";activate.className="button primary small";activate.textContent=item.active?"الخلفية المعتمدة": "اعتماد كخلفية";
   activate.disabled=!!item.active;
   activate.addEventListener("click",async()=>{
    const target=$("#mediaTarget").value;try{await mediaApi("media/"+encodeURIComponent(item.id)+"/activate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({target})});await loadAdminMedia();await loadActiveBackground();$("#adminMessage").textContent=target==="gallery"?"أضيف الملف إلى المعرض دون تغيير الخلفية.":"تم اعتماد الخلفية الجديدة للزوار."}catch(e){$("#adminMessage").textContent=e.message}
   });
   const del=document.createElement("button");del.type="button";del.className="button outline small";del.textContent="حذف";
   del.addEventListener("click",async()=>{if(!confirm("هل تريد حذف هذا الملف نهائياً؟"))return;try{await mediaApi("media/"+encodeURIComponent(item.id),{method:"DELETE"});await loadAdminMedia();await loadActiveBackground();$("#adminMessage").textContent="تم حذف الملف."}catch(e){$("#adminMessage").textContent=e.message}});
   actions.append(activate,del);card.append(thumb,details,actions);box.append(card);
  });
 }catch(e){box.textContent=e.message}
}
function initMediaAdmin(){
 const form=$("#mediaUploadForm"),file=$("#mediaFile"),refresh=$("#mediaRefresh");
 if(!form||form.dataset.ready)return;form.dataset.ready="1";
 file.addEventListener("change",()=>mediaPreview(file.files?.[0]));
 refresh.addEventListener("click",loadAdminMedia);
 form.addEventListener("submit",async e=>{
  e.preventDefault();const chosen=file.files?.[0];if(!chosen)return;
  const max=chosen.type.startsWith("video/")?120*1024*1024:15*1024*1024;
  if(chosen.size>max){$("#adminMessage").textContent="حجم الملف أكبر من الحد المسموح.";return}
  const button=form.querySelector('button[type="submit"]');button.disabled=true;$("#adminMessage").textContent="جارٍ رفع الملف…";
  try{
   const body=new FormData();body.append("file",chosen);body.append("title",$("#mediaTitle").value.trim());
   const data=await mediaApi("media",{method:"POST",body});
   $("#adminMessage").textContent="تم رفع الملف. اختر «اعتماد كخلفية» لتطبيقه.";
   form.reset();mediaPreview(null);await loadAdminMedia();
  }catch(err){$("#adminMessage").textContent=err.message}
  finally{button.disabled=false}
 });
 loadAdminMedia();
}

function initAdmin(){
 const area=$("#adminArea"),msg=$("#adminMessage"),setup=$("#adminSetup"),login=$("#adminLogin"),editor=$("#adminEditor");
 const say=t=>{msg.textContent=t||""};
 const show=(u,setupAvailable=false)=>{if(u)setup.hidden=true;login.hidden=!!u||setupAvailable;editor.hidden=!u;if(u){$("#adminIdentity").textContent="تم تسجيل الدخول: "+u.email+" · صلاحية "+u.role;initMediaAdmin()}};
 $("#adminOpen").addEventListener("click",async()=>{area.hidden=false;area.scrollIntoView({behavior:"smooth"});say("");try{const status=await fetch("./api/admin/status").then(r=>r.json());setup.hidden=!status.setupAvailable;const me=await adminRequest("me",{method:"GET"}).catch(()=>null);if(me?.admin)show(me.admin,false);else show(null,status.setupAvailable)}catch{setup.hidden=true;show(null);say("خدمة الإدارة غير متاحة حالياً. يرجى المحاولة لاحقاً.")}});
 $("#adminClose").addEventListener("click",()=>area.hidden=true);
 $("#adminSetupForm").addEventListener("submit",async e=>{e.preventDefault();say("جارٍ إنشاء حساب المشرف…");try{const data=await adminRequest("setup",{method:"POST",body:JSON.stringify({secret:$("#bootstrapSecret").value,email:$("#setupEmail").value,password:$("#setupPassword").value})});$("#bootstrapSecret").value="";$("#setupPassword").value="";setup.hidden=true;show(null,false);say(data.message+" يمكنك الآن تسجيل الدخول.");}catch(err){say(err.message)}});
 $("#adminLoginForm").addEventListener("submit",async e=>{e.preventDefault();say("جارٍ التحقق…");try{const u=await adminRequest("login",{method:"POST",body:JSON.stringify({email:$("#adminEmail").value,password:$("#adminPassword").value})});$("#adminPassword").value="";show({email:u.email,role:"admin"},false);say("تم تسجيل الدخول بنجاح.");}catch(err){say(err.message)}});
 $("#adminContentForm").addEventListener("submit",async e=>{e.preventDefault();say("جارٍ حفظ المحتوى…");try{await adminRequest("content/"+encodeURIComponent($("#contentSlug").value.trim()),{method:"PUT",body:JSON.stringify({title:$("#contentTitleInput").value,body:$("#contentBodyInput").value,status:$("#contentStatus").value})});say("تم حفظ المحتوى بنجاح.");}catch(err){say(err.message)}});
 $("#adminLogout").addEventListener("click",async()=>{try{await adminRequest("logout",{method:"POST",body:"{}"});show(null,false);say("تم تسجيل الخروج.")}catch(err){say(err.message)}});
}

async function initQuranPanel(){const select=$("#surahSelect"),box=$("#surahText");if(!select||select.dataset.ready)return;try{const res=await fetch("https://api.alquran.cloud/v1/surah");const json=await res.json();if(json.code!==200)throw Error();select.innerHTML=json.data.map(s=>'<option value="'+s.number+'">'+s.number+' - '+s.name+' ('+s.englishName+')</option>').join("");select.dataset.ready="1";$("#loadSurah").addEventListener("click",loadSurah);await loadSurah()}catch{select.innerHTML='<option value="">تعذر تحميل الفهرس</option>';box.textContent="تعذر الاتصال بمصدر القرآن. يمكنك فتح المصحف من الرابط الخارجي."}}
async function loadSurah(){const n=$("#surahSelect")?.value;if(!n)return;const box=$("#surahText");box.textContent="جارٍ تحميل السورة…";try{const r=await fetch("https://api.alquran.cloud/v1/surah/"+n+"/quran-uthmani");const j=await r.json();if(j.code!==200)throw Error();box.innerHTML='<h3>'+j.data.name+'</h3>'+j.data.ayahs.map(a=>'<p class="ayah">'+a.text+' <span class="ayah-number">۞ '+a.numberInSurah+'</span></p>').join("")}catch{box.textContent="تعذر تحميل السورة حالياً."}}
function initTasbeeh(){let count=Number(localStorage.getItem("daleel-tasbeeh")||0);const out=$("#tasbeehCount");if(!out)return;out.textContent=count;$("#tasbeehTap").addEventListener("click",()=>{count++;out.textContent=count;localStorage.setItem("daleel-tasbeeh",count)});$("#tasbeehReset").addEventListener("click",()=>{count=0;out.textContent=count;localStorage.setItem("daleel-tasbeeh","0")})}
function openPanel(key){const item=panels[key];if(!item)return;$("#contentTitle").textContent=item[0];$("#contentBody").innerHTML=item[1];$("#contentPanel").hidden=false;$("#contentPanel").scrollIntoView({behavior:"smooth",block:"start"});if(key==="mosques")$("#findMosques")?.addEventListener("click",()=>{const radius=Number($("#mosqueRadius").value||5000),button=$("#findMosques");button.disabled=true;$("#mosqueStatus").textContent="جارٍ تحديد موقعك بدقة…";if(!navigator.geolocation){$("#mosqueStatus").textContent="هذا المتصفح لا يدعم تحديد الموقع.";button.disabled=false;return}navigator.geolocation.getCurrentPosition(async p=>{try{await findNearbyMosques(p.coords.latitude,p.coords.longitude,radius)}finally{button.disabled=false}},e=>{$("#mosqueStatus").textContent=e.code===1?"لم تمنح إذن الموقع. افتح إعدادات الموقع في الهاتف واسمح لموقع dalilek-anrsh.pages.dev باستخدام الموقع.":e.code===2?"تعذر تحديد الإحداثيات. شغّل GPS وتأكد من عدم تفعيل وضع الطيران.":"انتهت مهلة تحديد الموقع. قرّب الهاتف من نافذة أو أعد المحاولة مع تشغيل GPS.";button.disabled=false},{enableHighAccuracy:true,timeout:30000,maximumAge:0});});if(key==="quran")initQuranPanel();if(key==="adhkar")initTasbeeh();if(key==="archive")loadPublicArchive();if(key==="zakat")$("#zakatCalc")?.addEventListener("click",()=>{const amount=Number($("#zakatAmount").value),nisab=Number($("#zakatNisab").value);$("#zakatResult").textContent=amount>0&&nisab>0?(amount>=nisab?"الزكاة التقديرية: "+(amount*.025).toFixed(2):"لم يبلغ المال النصاب المُدخل."):"أدخل القيمتين بشكل صحيح."});if(key==="settings"){$("#testAdhan")?.addEventListener("click",async()=>{const status=$("#adhanStatus"),button=$("#testAdhan");if(!adhanAudio.paused){adhanAudio.pause();adhanAudio.currentTime=0;button.textContent="تجربة صوت الأذان";status.textContent="تم إيقاف صوت الأذان.";return}button.disabled=true;status.textContent="جارٍ تحميل صوت الأذان…";try{adhanAudio.pause();adhanAudio.currentTime=0;await adhanAudio.play();button.textContent="إيقاف صوت الأذان";status.textContent="يعمل صوت الأذان الآن. اضغط الزر مرة أخرى لإيقافه.";}catch(e){button.textContent="إعادة تجربة صوت الأذان";status.textContent="فشل التشغيل: تحقق من الإنترنت، وأوقف وضع الصامت وارفع صوت الوسائط، ثم أعد المحاولة.";}finally{button.disabled=false}});$("#calcMethod").value=String(state.method);$("#calcMethod").addEventListener("change",e=>{state.method=Number(e.target.value);localStorage.setItem("daleel-method",state.method);loadPrayer()});const school=$("#schoolSelect");school.value=String(state.school);school.addEventListener("change",e=>{state.school=Number(e.target.value);localStorage.setItem("daleel-school",state.school);loadPrayer()});const toggle=$("#adhanEnabled");toggle.checked=adhanEnabled;toggle.addEventListener("change",async()=>{adhanEnabled=toggle.checked;localStorage.setItem("daleel-adhan",adhanEnabled?"1":"0");const status=$("#adhanStatus");if(!adhanEnabled){adhanAudio.pause();adhanAudio.currentTime=0;if(status)status.textContent="تم إيقاف الأذان التلقائي."}else{if(status)status.textContent="جارٍ تهيئة صوت الأذان…";try{await adhanAudio.play();adhanAudio.pause();adhanAudio.currentTime=0;if(status)status.textContent="تم تفعيل الأذان وتهيئة الصوت. اترك المنصة مفتوحة للسماح بالتنبيه عند المواقيت."}catch(e){if(status)status.textContent="تم تفعيل التنبيه، لكن اضغط تجربة صوت الأذان مرة واحدة للسماح للمتصفح بالصوت."}}})}if(key==="qibla")$("#qiblaLocate")?.addEventListener("click",()=>{if(!navigator.geolocation)return; navigator.geolocation.getCurrentPosition(p=>{const lat=p.coords.latitude*Math.PI/180,lon=p.coords.longitude*Math.PI/180,kLat=21.4225*Math.PI/180,kLon=39.8262*Math.PI/180;const y=Math.sin(kLon-lon),x=Math.cos(lat)*Math.tan(kLat)-Math.sin(lat)*Math.cos(kLon-lon);const deg=(Math.atan2(y,x)*180/Math.PI+360)%360;$("#qiblaResult").textContent="اتجاه القبلة من الشمال: "+Math.round(deg)+"° (تقريبي).";},()=>$("#qiblaResult").textContent="تعذر تحديد الموقع.")})}
function initIntro(){const intro=$("#intro"),video=$("#introVideo"),close=()=>{intro.classList.add("done");setTimeout(()=>intro.remove(),800)};$("#introSkip").addEventListener("click",close);if(!video){$("#introSound").hidden=true;return}$("#introSound").addEventListener("click",()=>{video.muted=!video.muted;$("#introSound").textContent=video.muted?"تشغيل الصوت":"كتم الصوت";if(video.paused)video.play().catch(()=>{})});video.addEventListener("ended",close);video.addEventListener("error",()=>{setTimeout(close,1800)});video.play().catch(()=>{});setTimeout(()=>{if(document.body.contains(intro)&&video.readyState===0)close()},5000)}
function populateWilayas(){const select=$("#city");select.innerHTML=WILAYAS.map(w=>'<option value="'+w[0]+'" '+(w[0]==="25"?"selected":"")+'>('+w[0]+') '+w[1]+'</option>').join("");}
function initDaily(){const checks=$$(".daily-check");checks.forEach((c,i)=>{c.checked=localStorage.getItem("daleel-daily-"+new Date().toDateString()+"-"+i)==="1";c.addEventListener("change",()=>{localStorage.setItem("daleel-daily-"+new Date().toDateString()+"-"+i,c.checked?"1":"0");progress()})});function progress(){$("#dailyProgress").textContent=checks.filter(c=>c.checked).length+" / "+checks.length}progress()}
function initInstall(){let promptEvent;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;$("#installBtn").hidden=false});async function install(){if(promptEvent){promptEvent.prompt();await promptEvent.userChoice;promptEvent=null}else alert("من قائمة المتصفح اختر: إضافة إلى الشاشة الرئيسية أو تثبيت التطبيق.")}$("#installBtn").addEventListener("click",install);$("#dockInstall").addEventListener("click",install)}
document.addEventListener("DOMContentLoaded",()=>{initAdmin();state.method=Number(localStorage.getItem("daleel-method")||19);state.school=Number(localStorage.getItem("daleel-school")||0);updateClock();setInterval(updateClock,1000);setInterval(checkAdhan,15000);populateWilayas();$("#city").addEventListener("change",e=>{const w=WILAYAS.find(x=>x[0]===e.target.value);if(!w)return;state.wilayaCode=w[0];state.city=w[1];state.cityLatin=w[2];state.locationMode="city";loadPrayer()});$("#gpsBtn").addEventListener("click",locate);$("#refreshPrayer").addEventListener("click",loadPrayer);$$("[data-panel]").forEach(b=>b.addEventListener("click",()=>openPanel(b.dataset.panel)));$("#closePanel").addEventListener("click",()=>$("#contentPanel").hidden=true);$("#dockHome").addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));initDaily();initInstall();initIntro();loadActiveBackground();loadPrayer();if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js?v=10").catch(()=>{}))});