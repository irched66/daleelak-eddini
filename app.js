const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
let daleelInstallPrompt=null;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();daleelInstallPrompt=event;document.querySelector("#installBtn")?.removeAttribute("hidden")});
window.addEventListener("appinstalled",()=>{daleelInstallPrompt=null});
const PRAYERS=[["الفجر","Fajr"],["الشروق","Sunrise"],["الظهر","Dhuhr"],["العصر","Asr"],["المغرب","Maghrib"],["العشاء","Isha"]];
const WILAYAS=[["01","أدرار","Adrar"],["02","الشلف","Chlef"],["03","الأغواط","Laghouat"],["04","أم البواقي","Oum El Bouaghi"],["05","باتنة","Batna"],["06","بجاية","Bejaia"],["07","بسكرة","Biskra"],["08","بشار","Bechar"],["09","البليدة","Blida"],["10","البويرة","Bouira"],["11","تمنراست","Tamanrasset"],["12","تبسة","Tebessa"],["13","تلمسان","Tlemcen"],["14","تيارت","Tiaret"],["15","تيزي وزو","Tizi Ouzou"],["16","الجزائر","Algiers"],["17","الجلفة","Djelfa"],["18","جيجل","Jijel"],["19","سطيف","Setif"],["20","سعيدة","Saida"],["21","سكيكدة","Skikda"],["22","سيدي بلعباس","Sidi Bel Abbes"],["23","عنابة","Annaba"],["24","قالمة","Guelma"],["25","قسنطينة","Constantine"],["26","المدية","Medea"],["27","مستغانم","Mostaganem"],["28","المسيلة","M'Sila"],["29","معسكر","Mascara"],["30","ورقلة","Ouargla"],["31","وهران","Oran"],["32","البيض","El Bayadh"],["33","إليزي","Illizi"],["34","برج بوعريريج","Bordj Bou Arreridj"],["35","بومرداس","Boumerdes"],["36","الطارف","El Tarf"],["37","تندوف","Tindouf"],["38","تيسمسيلت","Tissemsilt"],["39","الوادي","El Oued"],["40","خنشلة","Khenchela"],["41","سوق أهراس","Souk Ahras"],["42","تيبازة","Tipaza"],["43","ميلة","Mila"],["44","عين الدفلى","Ain Defla"],["45","النعامة","Naama"],["46","عين تموشنت","Ain Temouchent"],["47","غرداية","Ghardaia"],["48","غليزان","Relizane"],["49","تيميمون","Timimoun"],["50","برج باجي مختار","Bordj Badji Mokhtar"],["51","أولاد جلال","Ouled Djellal"],["52","بني عباس","Beni Abbes"],["53","عين صالح","In Salah"],["54","عين قزام","In Guezzam"],["55","تقرت","Touggourt"],["56","جانت","Djanet"],["57","المغير","El M'Ghair"],["58","المنيعة","El Meniaa"],["59","أفلو","Aflou"],["60","بريكة","Barika"],["61","القنطرة","El Kantara"],["62","بئر العاتر","Bir El Ater"],["63","العريشة","El Aricha"],["64","قصر الشلالة","Ksar Chellala"],["65","عين وسارة","Ain Oussera"],["66","مسعد","Messaad"],["67","قصر البخاري","Ksar El Boukhari"],["68","بوسعادة","Bou Saada"],["69","الأبيض سيدي الشيخ","El Abiodh Sidi Cheikh"]];
const state={lat:36.365,lon:6.6147,city:"قسنطينة",cityLatin:"Constantine",country:"Algeria",wilayaCode:"25",locationMode:"city",method:19,school:0,times:null};
/* Restore the user's saved country, city and GPS coordinates before any prayer request. */
try{
 state.country=localStorage.getItem("daleel-country")||state.country;
 state.cityLatin=localStorage.getItem("daleel-city")||state.cityLatin;
 state.city=state.cityLatin;
 const savedMode=localStorage.getItem("daleel-location-mode");
 if(savedMode==="gps"||savedMode==="manual")state.locationMode=savedMode==="gps"?"gps":"city";
 const savedLat=Number(localStorage.getItem("daleel-gps-lat")),savedLon=Number(localStorage.getItem("daleel-gps-lon"));
 if(Number.isFinite(savedLat)&&Number.isFinite(savedLon)&&Math.abs(savedLat)<=90&&Math.abs(savedLon)<=180){state.lat=savedLat;state.lon=savedLon;}
}catch{}

/* Independent prayer-time and city recovery.
   This safety net runs even if a later optional UI initializer fails. */
(()=>{
 let recoveryBusy=false;
 const rows=[["الفجر","Fajr","🌅"],["الشروق","Sunrise","☀️"],["الظهر","Dhuhr","🌞"],["العصر","Asr","🌤️"],["المغرب","Maghrib","🌇"],["العشاء","Isha","🌙"]];
 const hasTimes=()=>!!document.querySelector("#prayerGrid .prayer-item");
 async function recover(force=false){
  const grid=document.querySelector("#prayerGrid");
  if(!grid||recoveryBusy||(!force&&hasTimes()))return;
  recoveryBusy=true;
  let timer;
  try{
   const url=new URL("./api/prayer",location.href);
   url.searchParams.set("mode",state.locationMode||"city");
   if(state.locationMode==="gps"){
    url.searchParams.set("latitude",String(state.lat));
    url.searchParams.set("longitude",String(state.lon));
   }else{
    url.searchParams.set("city",state.cityLatin||"Constantine");
    url.searchParams.set("country","Algeria");
   }
   url.searchParams.set("method",String(state.method||19));
   url.searchParams.set("school",String(state.school||0));
   const controller=new AbortController();
   timer=setTimeout(()=>controller.abort(),12000);
   const response=await fetch(url.toString(),{cache:"no-store",signal:controller.signal});
   if(!response.ok)throw new Error("HTTP "+response.status);
   const payload=await response.json();
   const timings=payload?.data?.timings;
   if(payload?.code!==200||!timings||!["Fajr","Dhuhr","Asr","Maghrib","Isha"].every(k=>String(timings[k]||"").length>=5))throw new Error("Invalid prayer-time data");
   state.times=payload.data;
   try{if(typeof renderPrayer==="function")renderPrayer(payload.data)}catch(error){console.warn("Prayer renderer fallback:",error)}
   if(!hasTimes()){
    const now=new Date(),current=algeriaMinutesNow();
    const clean=v=>String(v||"—").split(" ")[0];
    const next=rows.filter(x=>x[1]!=="Sunrise").find(x=>{const [h,m]=clean(timings[x[1]]).split(":").map(Number);return h*60+m>current})||rows[0];
    grid.innerHTML=rows.map(([name,key,icon])=>'<div class="prayer-item '+(key===next[1]?"active":"")+'"><span class="prayer-icon" aria-hidden="true">'+icon+'</span><strong>'+name+'</strong><span>'+clean(timings[key])+'</span></div>').join("");
    const strip=document.querySelector("#prayerStrip");
    if(strip)strip.innerHTML=rows.map(([name,key])=>'<span class="'+(key===next[1]?"active":"")+'">'+name+" "+clean(timings[key])+"</span>").join("");
    const nextLabel=document.querySelector("#nextPrayer");
    if(nextLabel)nextLabel.textContent="الصلاة القادمة: "+next[0]+" · "+clean(timings[next[1]]);
    const heroName=document.querySelector("#prayerHeroName");
    if(heroName)heroName.textContent=next[0];
    const heroNext=document.querySelector("#prayerHeroNext");
    if(heroNext)heroNext.textContent="الصلاة القادمة: "+next[0]+" · "+clean(timings[next[1]]);
    const heroCity=document.querySelector("#prayerHeroCity");
    if(heroCity)heroCity.textContent=state.locationMode==="gps"?"موقعي الحالي":state.city;
   }
   try{localStorage.setItem("daleel-prayer-cache",JSON.stringify({date:new Date().toISOString().slice(0,10),data:payload.data,city:state.city,mode:state.locationMode}))}catch{}
   const status=document.querySelector("#locationStatus");
   if(status)status.textContent="تم تحديث مواقيت الصلاة بنجاح.";
  }catch(error){
   console.error("Independent prayer recovery failed:",error);
   if(!hasTimes()){
    grid.textContent="تعذر تحميل المواقيت حالياً. تحقق من الاتصال ثم اضغط «تحديث المواقيت».";
    const nextLabel=document.querySelector("#nextPrayer");
    if(nextLabel)nextLabel.textContent="المواقيت غير متاحة مؤقتاً";
   }
  }finally{
   if(timer)clearTimeout(timer);
   recoveryBusy=false;
  }
 }
 const schedule=()=>setTimeout(()=>recover(false),3500);
 if(document.readyState==="complete")schedule();
 else window.addEventListener("load",schedule,{once:true});
 document.addEventListener("DOMContentLoaded",()=>{
  renderAudioLibrarySettings();
  const city=document.querySelector("#city");
  city?.addEventListener("change",()=>{
   const previous=state.times;
   const selected=WILAYAS.find(w=>w[0]===city.value);
   if(selected){
    state.wilayaCode=selected[0];state.city=selected[1];state.cityLatin=selected[2];state.locationMode="city";
   }
   setTimeout(()=>{if(state.times===previous||!hasTimes())recover(true)},2200);
  });
  const refresh=document.querySelector("#refreshPrayer");
  refresh?.addEventListener("click",()=>{
   const previous=state.times;
   setTimeout(()=>{if(state.times===previous||!hasTimes())recover(true)},2500);
  });
  const gps=document.querySelector("#gpsBtn");
  gps?.addEventListener("click",()=>{
   const previous=state.times;
   setTimeout(()=>{if(state.times===previous||!hasTimes())recover(true)},18000);
  });
 });
 window.addEventListener("online",()=>setTimeout(()=>recover(false),1200));
})();
const panels={
quran:["القرآن الكريم",'<div class="quran-tools"><label>اختر السورة <select id="surahSelect"><option>جارٍ تحميل السور…</option></select></label><label>القارئ <select id="quranReciter"><option value="ar.alafasy">مشاري العفاسي</option><option value="ar.abdurrahmaansudais">عبد الرحمن السديس</option><option value="ar.mahermuaiqly">ماهر المعيقلي</option><option value="ar.minshawi">محمد صديق المنشاوي</option><option value="ar.abdulbasitmurattal">عبد الباسط عبد الصمد – مرتل</option><option value="ar.abdulbasitmujawwad">عبد الباسط عبد الصمد – مجود</option><option value="ar.husary">محمود خليل الحصري</option><option value="ar.ghamdi">سعد الغامدي</option><option value="ar.ahmedajamy">أحمد العجمي</option><option value="ar.muhammadayyoub">محمد أيوب</option><option value="ar.shaatree">أبو بكر الشاطري</option><option value="ar.saoodshuraym">سعود الشريم</option></select></label><button class="button primary" id="loadSurah" type="button">عرض السورة</button></div><div class="quran-audio-tools"><button class="button primary" id="playSurah" type="button" disabled>▶ الاستماع إلى السورة</button><button class="button outline" id="pauseSurah" type="button" disabled>إيقاف مؤقت</button><button class="button outline" id="downloadSurah" type="button" disabled>⬇ تنزيل السورة دون إنترنت</button><span id="quranAudioStatus" class="small-note" aria-live="polite">اختر سورة لتحميل النص والتلاوة.</span></div><audio id="quranAudio" preload="none"></audio><div id="surahText" aria-live="polite"><p>اختر سورة لعرض آياتها والاستماع إليها.</p></div><p class="small-note">التلاوات تُحمّل عند الطلب من واجهة AlQuran Cloud؛ يلزم الإنترنت للاستماع الأول، ويمكن للتطبيق تخزين ما تم تحميله مؤقتاً.</p>'],
adhkar:["الأذكار",'<div class="rituals-guide"><h3>أذكار الصباح والمساء</h3><p>أذكار ثابتة مختارة، ويُستحسن الرجوع إلى كتاب «حصن المسلم» ومصادر التخريج عند التوسع.</p><article class="dhikr-item"><p>﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ﴾ — آية الكرسي، البقرة: 255.</p><small>المصدر: القرآن الكريم.</small></article><article class="dhikr-item"><p>﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ و﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ﴾ و﴿قُلْ أَعُوذُ بِرَبِّ النَّاسِ﴾.</p><small>تُقرأ ثلاث مرات صباحاً ومساءً. المصدر: سنن أبي داود والترمذي.</small></article><article class="dhikr-item"><p>أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.</p><small>المصدر: صحيح مسلم، كتاب الذكر والدعاء.</small></article><article class="dhikr-item"><p>اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور.</p><small>المصدر: سنن أبي داود والترمذي.</small></article><article class="dhikr-item"><p>رضيت بالله رباً، وبالإسلام ديناً، وبمحمد ﷺ نبياً.</p><small>ثلاث مرات. المصدر: سنن أبي داود والترمذي.</small></article><article class="dhikr-item"><p>سبحان الله وبحمده.</p><small>مئة مرة. المصدر: صحيح البخاري وصحيح مسلم.</small></article><h3>عداد التسبيح</h3><div class="tasbeeh"><strong id="tasbeehCount">0</strong><button class="button primary" id="tasbeehTap" type="button">تسبيح</button><button class="button outline" id="tasbeehReset" type="button">تصفير</button></div><p class="small-note">تنبيه: أذكار الصباح والمساء لها ألفاظ وأعداد متعددة في الروايات؛ راجع المصدر عند الحفظ والتعليم.</p></div>'],
qibla:["اتجاه القبلة",'<div class="qibla-compass-wrap"><div id="qiblaCompass" class="qibla-compass" role="img" aria-label="بوصلة اتجاه القبلة"><div class="compass-ring"><span class="north">ش</span><span class="east">ق</span><span class="south">ج</span><span class="west">غ</span><div id="qiblaNeedle" class="qibla-needle"><span>▲</span></div><div class="compass-center">🕋</div></div></div><p id="qiblaBearing" class="qibla-bearing">اتجاه القبلة غير محدد</p></div><p>فعّل الموقع ثم اسمح باستخدام مستشعر اتجاه الهاتف. إذا لم يدعم جهازك البوصلة فسيظهر اتجاه القبلة الحسابي فقط.</p><button class="button primary" id="qiblaLocate" type="button">تحديد القبلة وتشغيل البوصلة</button><p id="qiblaResult" class="muted" aria-live="polite"></p>'],
mosques:["المساجد القريبة منك",'<p>اسمح بتحديد الموقع للبحث عن المساجد القريبة وترتيبها حسب المسافة، أو أدخل الإحداثيات يدوياً إذا تعذر GPS.</p><div class="mosque-tools"><label>نطاق البحث <select id="mosqueRadius"><option value="1000">1 كم</option><option value="3000">3 كم</option><option value="5000" selected>5 كم</option><option value="10000">10 كم</option></select></label><button class="button primary" id="findMosques" type="button">📍 تحديد موقعي والبحث</button></div><div class="mosque-tools"><label>خط العرض <input id="mosqueLat" type="number" step="any" inputmode="decimal" placeholder="خط العرض"></label><label>خط الطول <input id="mosqueLon" type="number" step="any" inputmode="decimal" placeholder="خط الطول"></label><button class="button outline" id="manualMosqueSearch" type="button">البحث بالإحداثيات</button></div><p id="mosqueStatus" class="small-note" aria-live="polite">لن نطلب موقعك إلا بعد الضغط على زر تحديد الموقع.</p><div id="mosqueResults"></div><p class="small-note">المواقع من OpenStreetMap وقد تكون البيانات ناقصة أو غير محدثة. تحقق من المسجد قبل التوجه إليه.</p>'],
robot:["المساعد الديني الذكي",'<div class="rituals-guide religious-ai"><p class="religious-ai-intro">🤖 اسأل المساعد عن العبادات والقرآن والحديث والحج والعمرة. يجيبك باللغة التي تكتب بها، مع التنبيه إلى المسائل التي تحتاج إلى فتوى مختصة.</p><form id="religiousBotForm"><label for="religiousBotQuestion">اكتب سؤالك</label><textarea id="religiousBotQuestion" rows="3" maxlength="1200" required placeholder="اكتب سؤالك هنا..."></textarea><div class="religious-ai-actions"><span class="small-note">العربية · Français · English</span><button class="button primary" id="religiousBotSubmit" type="submit">إرسال السؤال</button></div></form><div id="religiousBotAnswer" class="religious-bot-messages" aria-live="polite" aria-relevant="additions text"><p class="religious-ai-welcome">مرحباً بك. اكتب سؤالك وسأحاول مساعدتك مع ذكر المصادر عند توفرها.</p></div><p class="religious-ai-disclaimer">تنبيه: المساعد أداة تعليمية، وليس مفتياً. لا يعتمد عليه وحده في الفتاوى الشخصية أو المسائل المختلف فيها؛ راجع إماماً أو جهة إفتاء موثوقة.</p></div>'],
hadith:["الحديث النبوي",'<div class="rituals-guide"><p class="small-note">أحاديث مختارة من الصحيحين، مع ذكر المصدر المختصر. يُرجى الرجوع إلى كتب الحديث للتحقق من الألفاظ والروايات.</p><article class="hadith-item"><p>«إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى».</p><small>صحيح البخاري (1)، وصحيح مسلم (1907).</small></article><article class="hadith-item"><p>«من كان يؤمن بالله واليوم الآخر فليقل خيراً أو ليصمت».</p><small>صحيح البخاري (6018)، وصحيح مسلم (47).</small></article><article class="hadith-item"><p>«لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه».</p><small>صحيح البخاري (13)، وصحيح مسلم (45).</small></article><article class="hadith-item"><p>«الطهور شطر الإيمان».</p><small>صحيح مسلم (223).</small></article><article class="hadith-item"><p>«الكلمة الطيبة صدقة».</p><small>صحيح البخاري (2989)، وصحيح مسلم (1009).</small></article><article class="hadith-item"><p>«يسروا ولا تعسروا، وبشروا ولا تنفروا».</p><small>صحيح البخاري (69)، وصحيح مسلم (1734).</small></article><article class="hadith-item"><p>«من لا يرحم لا يُرحم».</p><small>صحيح البخاري (5997)، وصحيح مسلم (2318).</small></article><article class="hadith-item"><p>«الدين النصيحة».</p><small>صحيح مسلم (55).</small></article><article class="hadith-item"><p>«من سلك طريقاً يلتمس فيه علماً سهل الله له به طريقاً إلى الجنة».</p><small>صحيح مسلم (2699).</small></article><article class="hadith-item"><p>«اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن».</p><small>سنن الترمذي (1987)، وقال: حسن صحيح.</small></article></div>'],
learn:["الوضوء والصلاة",'<div class="rituals-guide"><h3>💧 صفة الوضوء</h3><ol><li>النية بالقلب والتسمية.</li><li>غسل الكفين ثلاثاً.</li><li>المضمضة والاستنشاق.</li><li>غسل الوجه كاملاً ثلاثاً.</li><li>غسل اليدين إلى المرفقين، اليمنى ثم اليسرى.</li><li>مسح الرأس والأذنين.</li><li>غسل القدمين إلى الكعبين، اليمنى ثم اليسرى.</li></ol><h3>بعد الوضوء</h3><p>يُسن قول: «أشهد أن لا إله إلا الله وحده لا شريك له، وأشهد أن محمداً عبده ورسوله».</p><h3>🕌 خطوات الصلاة</h3><ol><li>استقبال القبلة والقيام للقادر.</li><li>تكبيرة الإحرام وقراءة الفاتحة وما تيسر.</li><li>الركوع والاعتدال.</li><li>السجود والجلوس بين السجدتين.</li><li>إتمام الركعات والتشهد والسلام.</li></ol><p class="small-note">هذا تلخيص تعليمي، وتفاصيل بعض الهيئات تختلف باختلاف المذاهب؛ اسأل أهل العلم عند الحاجة.</p></div>'],
tayammum:["التيمم",'<div class="rituals-guide"><h3>🤲 متى يُشرع التيمم؟</h3><p>يُشرع عند فقد الماء أو تعذر استعماله لضرر معتبر، وفق الأحكام الشرعية.</p><h3>صفة التيمم إجمالاً</h3><ol><li>استحضار النية.</li><li>ضرب الكفين على صعيد طاهر مما يصح التيمم به.</li><li>مسح الوجه.</li><li>مسح الكفين وفق الصفة المعتمدة في المذهب.</li></ol><p>يبطل التيمم بما يبطل الوضوء، وبوجود الماء والقدرة على استعماله قبل الصلاة وفق التفصيل الفقهي.</p><p class="small-note">تختلف بعض تفاصيل التيمم بين المذاهب؛ يرجى الرجوع إلى إمام موثوق أو جهة إفتاء معتمدة.</p></div>'],
hajj:["منصة الحج والعمرة وخدمات الحرمين الشريفين",'<div class="rituals-guide hajj-platform"><div class="hajj-welcome"><h3>🕋 رحلتك إلى بيت الله الحرام والمسجد النبوي</h3><p class="hajj-intro-copy">دليل رقمي للحاج والمعتمر الجزائري: التسجيل الرسمي، التأشيرات، باقات العمرة، تصريح الروضة الشريفة، التنقل، الخرائط، والخدمات الضرورية في مكة والمدينة.</p><p class="hajj-official-note">دليلك الديني يشرح الإجراءات ويوصلك إلى الجهات الرسمية؛ أما الحسابات والتأشيرات والمدفوعات والتصاريح فتتم حصراً في المواقع والتطبيقات الحكومية المعتمدة.</p></div><h3>🇩🇿 أولاً: التسجيل للحج من الجزائر</h3><p>بالنسبة للحج ضمن الحصة الجزائرية، ابدأ بإنشاء حسابك في البوابة الوطنية للخدمات الرقمية الحكومية، ثم اتبع تعليمات الديوان الوطني للحج والعمرة لاستكمال التسجيل والملف والإجراءات الخاصة بالموسم.</p><ol><li>إنشاء/تفعيل الحساب في بوابة الخدمات الرقمية الحكومية.</li><li>الدخول إلى البوابة الجزائرية للحج ومتابعة فتح التسجيل والآجال الرسمية.</li><li>متابعة نتائج القرعة، الفحوصات الطبية، الوثائق، الدفع، الرحلة والإقامة حسب تعليمات الديوان.</li><li>احتفظ بوصولاتك وبطاقة الحاج والوثائق الرسمية، وتابع المستجدات من الديوان فقط.</li></ol><div class="hajj-action-links"><a class="button primary" href="https://dzds.dz/" target="_blank" rel="noopener noreferrer">فتح بوابة الخدمات الرقمية الجزائرية</a><a class="button primary" href="https://bawabetelhadj.dz/" target="_blank" rel="noopener noreferrer">البوابة الجزائرية للحج – التسجيل والمتابعة</a><a class="button outline" href="https://onpo.dz/" target="_blank" rel="noopener noreferrer">الديوان الوطني للحج والعمرة</a></div><h3>🌙 ثانياً: العمرة من الجزائر إلى السعودية</h3><p>يمكنك الاطلاع على خيارات التقديم المباشر عبر «نسك عمرة» بحسب جنسيتك ودولة إقامتك، أو التعامل مع وكالة سياحة وأسفار جزائرية مرخصة لتنظيم العمرة. تحقق من اعتماد الوكالة والعقد والخدمات قبل الدفع.</p><ol><li>اختر الجنسية الجزائرية ودولة الإقامة في صفحة خيارات تأشيرة العمرة.</li><li>قارن الباقات والخدمات: التأشيرة، الطيران، الفندق في مكة والمدينة، النقل والخدمات الأرضية.</li><li>اقرأ شروط الإلغاء والاسترجاع، وتأكد من تفاصيل السكن والنقل قبل إتمام الدفع.</li><li>بعد استكمال متطلبات الدخول، راجع تطبيق نسك للتصاريح والمواعيد والتعليمات.</li></ol><div class="hajj-action-links"><a class="button primary" href="https://umrah.nusuk.sa/" target="_blank" rel="noopener noreferrer">التقديم المباشر عبر نسك عمرة</a><a class="button outline" href="https://www.nusuk.sa/umrah-visa/" target="_blank" rel="noopener noreferrer">معرفة خيارات تأشيرة العمرة</a><a class="button outline" href="https://onpo.dz/" target="_blank" rel="noopener noreferrer">معلومات وتنظيم العمرة في الجزائر</a></div><h3>🌿 ثالثاً: حجز زيارة الروضة الشريفة</h3><p>حجز الصلاة في الروضة الشريفة بالمسجد النبوي يتم عبر تطبيق/منصة نسك، للرجال والنساء، حسب المواعيد المتاحة. أنشئ حساباً، ثم اختر خدمة الروضة، وحدد نوع التصريح والمرافقين والموعد المتاح، وأصدر التصريح واحتفظ برمز الدخول.</p><ol><li>حمّل تطبيق نسك الرسمي وأنشئ حساباً أو سجّل الدخول.</li><li>افتح قسم الروضة الشريفة، ثم اختر تصريح الصلاة للرجال أو النساء.</li><li>اختر التاريخ والوقت المتاحين وأضف المرافقين إن كانت الخدمة تسمح.</li><li>راجع البيانات والتعليمات، ثم أكد الحجز واحفظ رمز QR.</li><li>تحقق من تأكيد الحضور وشروط الموعد في التطبيق، واحضر مبكراً وفق التعليمات.</li></ol><div class="hajj-action-links"><a class="button primary" href="https://www.nusuk.sa/service-details/151" target="_blank" rel="noopener noreferrer">إصدار تصريح الروضة الشريفة</a><a class="button outline" href="https://www.nusuk.sa/rawdah/" target="_blank" rel="noopener noreferrer">الدليل الرسمي لزيارة الروضة</a><a class="button outline" href="https://onelink.to/nusuk" target="_blank" rel="noopener noreferrer">تحميل تطبيق نسك</a></div><h3>🕌 رابعاً: دخول المسجد الحرام والمسجد النبوي</h3><p>الدخول العام إلى المسجد النبوي للصلاة لا يحتاج إلى حجز موعد مسبق بحسب أسئلة نسك الرسمية. أما الصلاة في الروضة فلها تصريح مستقل. وفي المسجد الحرام، تابع تطبيق نسك والتعليمات الموسمية بشأن تصريح العمرة وأي تنظيمات مؤقتة للصلاة أو الدخول؛ فالتعليمات قد تتغير في مواسم الحج والعمرة.</p><a class="button outline" href="https://www.nusuk.sa/all-services" target="_blank" rel="noopener noreferrer">استعراض خدمات وتصاريح نسك الرسمية</a><h3>🚄 خامساً: حجز التنقل بين مكة والمدينة</h3><p>للتنقل بالقطار السريع بين مكة المكرمة والمدينة المنورة وجدة ومطار الملك عبدالعزيز، راجع جدول الرحلات والأسعار والمقاعد من الموقع الرسمي لقطار الحرمين.</p><a class="button primary" href="https://sar.hhr.sa/" target="_blank" rel="noopener noreferrer">حجز قطار الحرمين السريع</a><h3>📍 سادساً: GPS والخرائط والخدمات القريبة</h3><p>اسمح بالموقع عند الحاجة لترتيب أهم الوجهات حسب قربك منك، ثم افتح الاتجاهات في الخرائط. لا يتم حفظ موقعك أو تتبعه من المنصة.</p><button class="button primary" id="ritualGps" type="button">📍 تحديد موقعي وترتيب الوجهات</button><p id="ritualGpsStatus" class="small-note" aria-live="polite">لم يتم طلب موقعك بعد.</p><div id="ritualGpsResults" class="ritual-gps-results"></div><p>البحث عن خدمات قريبة في الخرائط:</p><div class="ritual-nearby-actions"><button class="button outline" data-nearby="hospital" type="button">مستشفى</button><button class="button outline" data-nearby="pharmacy" type="button">صيدلية</button><button class="button outline" data-nearby="toilet" type="button">دورات مياه</button><button class="button outline" data-nearby="parking" type="button">مواقف</button><button class="button outline" data-nearby="restaurant" type="button">مطاعم</button><button class="button outline" data-nearby="wheelchair accessible entrance" type="button">مداخل مهيأة</button></div><h3>📖 سابعاً: مختصر مناسك العمرة والحج</h3><h4>العمرة</h4><ol><li>الإحرام من الميقات المناسب لطريق القدوم، مع النية والتلبية.</li><li>الطواف حول الكعبة سبعة أشواط.</li><li>السعي بين الصفا والمروة سبعة أشواط.</li><li>الحلق أو التقصير للتحلل من العمرة.</li></ol><h4>الحج</h4><p>تختلف تفاصيل الأعمال باختلاف نوع النسك (تمتع أو قران أو إفراد)، وتشمل الوقوف بعرفة والمبيت بمزدلفة ومنى ورمي الجمرات والطواف والسعي بحسب حال الحاج. اتبع دليل الحاج الرسمي ومرافقي الحملة واسأل أهل العلم في مسائل النسك والفدية.</p><a class="button outline" href="https://haj.gov.sa/" target="_blank" rel="noopener noreferrer">وزارة الحج والعمرة – الأدلة والتوعية</a><div class="hajj-safety-note"><strong>تنبيه لحماية الحجاج والمعتمرين:</strong> لا تعطِ كلمة المرور أو رمز التحقق لأي وسيط، ولا تشترِ موعد الروضة أو تصريحاً من حسابات مجهولة. لا تدفع إلا عبر القنوات الرسمية، وتأكد من عنوان الموقع قبل إدخال بياناتك.</div><section class="hajj-media-launch"><button class="button primary" id="openHajjMedia" type="button">🎞️ المعرض المرئي للحرمين والمناسك</button><p class="small-note">صور وفيديوهات تعليمية؛ اضغط لفتح المعرض ثم × للإغلاق.</p></section><div class="hajj-media-overlay" id="hajjMediaOverlay" hidden><section class="hajj-media-dialog" role="dialog" aria-modal="true" aria-labelledby="hajjMediaTitle"><header class="hajj-media-head"><div><h3 id="hajjMediaTitle">المعرض المرئي للحرمين والمناسك</h3><p>صور وفيديوهات مرخّصة مع ذكر أصحابها</p></div><button class="hajj-media-close" id="closeHajjMedia" type="button" aria-label="إغلاق">×</button></header><div class="hajj-media-content"><article class="hajj-media-video"><h4>فيديو تعريفي بمناسك الحج والطواف</h4><video controls playsinline preload="none" poster="https://commons.wikimedia.org/wiki/Special:FilePath/Kaaba.jpg"><source src="https://commons.wikimedia.org/wiki/Special:FilePath/Hajj.ogv" type="video/ogg">متصفحك لا يدعم تشغيل الفيديو.</video><p>المصدر: Wikimedia Commons · ملف Hajj.ogv · ترخيص CC BY-SA 2.5.</p><a href="https://commons.wikimedia.org/wiki/File:Hajj.ogv" target="_blank" rel="noopener noreferrer">تفاصيل الفيديو والترخيص</a></article><div class="hajj-media-grid"><figure><img loading="lazy" src="https://commons.wikimedia.org/wiki/Special:FilePath/The_Kaaba_during_Hajj.jpg" alt="الكعبة والطائفون"><figcaption>الكعبة المشرفة والطواف · Adli Wahid · CC BY-SA 4.0 · <a href="https://commons.wikimedia.org/wiki/File:The_Kaaba_during_Hajj.jpg" target="_blank" rel="noopener">المصدر</a></figcaption></figure><figure><img loading="lazy" src="https://commons.wikimedia.org/wiki/Special:FilePath/Kaaba.jpg" alt="المسلمون يطوفون حول الكعبة"><figcaption>الطواف حول الكعبة · Benjamin Richter · CC BY-SA 4.0 · <a href="https://commons.wikimedia.org/wiki/File:Kaaba.jpg" target="_blank" rel="noopener">المصدر</a></figcaption></figure><figure><img loading="lazy" src="https://commons.wikimedia.org/wiki/Special:FilePath/Kaaba_at_al-Haram_Mosque.jpg" alt="المسجد الحرام والكعبة"><figcaption>المسجد الحرام · Al Jazeera English · CC BY-SA 2.0 · <a href="https://commons.wikimedia.org/wiki/File:Kaaba_at_al-Haram_Mosque.jpg" target="_blank" rel="noopener">المصدر</a></figcaption></figure></div><p class="hajj-media-credit">تُعرض هذه الوسائط من Wikimedia Commons مباشرة ولا تُنسخ إلى مستودع GitHub في هذه الخطوة. يُرجى إبقاء نسب الصور وتراخيصها ظاهرة عند إعادة الاستخدام.</p></div></section></div></div>'],
dua:["أدعية متنوعة",'<p>رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.</p><p>اللهم أعنّا على ذكرك وشكرك وحسن عبادتك.</p>'],
dailyFiqh:["فقه يومي",'<h3>فقه الطهارة والصلاة</h3><p>تعلم أحكام الطهارة والصلاة خطوة بخطوة، مع التنبيه إلى أن المسائل الخلافية والفتاوى الخاصة تُرجع فيها إلى أهل العلم.</p><ul><li>المحافظة على شروط الصلاة وأركانها.</li><li>تعلم صفة الوضوء الصحيحة.</li><li>سؤال أهل العلم عند الاشتباه.</li></ul>'],
occasions:["المناسبات الإسلامية",'<h3>المناسبات الإسلامية القادمة</h3><p class="small-note">مواعيد تقديرية محسوبة بالتقويم الهجري، وقد تتقدم أو تتأخر يوماً حسب رؤية الهلال والإعلان الرسمي في الجزائر.</p><div id="islamicOccasionsList" class="islamic-occasions-list"><p>جارٍ حساب المناسبات القادمة…</p></div><p class="small-note">ليلة القدر تُلتمس في العشر الأواخر، ولا يمكن الجزم بأنها ليلة 27 وحدها.</p>'],
zakat:["حاسبة الزكاة",'<p>أدخل قيمة المال الذي حال عليه الحول وقيمة النصاب المعتمدة محلياً لحساب تقديري.</p><label>المال الخاضع للزكاة <input id="zakatAmount" type="number" min="0" step="0.01" placeholder="0"></label><label>قيمة النصاب <input id="zakatNisab" type="number" min="0" step="0.01" placeholder="أدخل قيمة النصاب"></label><button class="button primary" id="zakatCalc" type="button">احسب الزكاة</button><p id="zakatResult" aria-live="polite"></p><p class="small-note">الحساب تقديري بنسبة 2.5% عند بلوغ النصاب وحولان الحول، وتُراجع الحالات الخاصة مع مختص شرعي.</p>'],
fasting:["الصيام",'<h3>دليل الصيام</h3><ul><li>النية والإمساك عن المفطرات من طلوع الفجر إلى غروب الشمس.</li><li>المحافظة على الصلاة والذكر وحسن الخلق.</li><li>تعجيل الفطر عند تحقق الغروب.</li></ul><p>أحكام المرض والسفر والقضاء والكفارة تحتاج إلى سؤال أهل العلم بحسب الحالة.</p>'],
travelDua:["دعاء السفر",'<h3>دعاء السفر</h3><p>«الله أكبر، الله أكبر، الله أكبر، سبحان الذي سخّر لنا هذا وما كنا له مقرنين، وإنا إلى ربنا لمنقلبون».</p><p>اللهم إنا نسألك في سفرنا هذا البر والتقوى ومن العمل ما ترضى.</p>'],
archive:["الأرشيف",'<h3>المكتبة والأرشيف</h3><div id="publicArchive"><p>جارٍ تحميل المواد المنشورة…</p></div>'],
settings:["الإعدادات",'<div class="settings-prayer-container"><h3>طريقة حساب مواقيت الصلاة</h3><label>طريقة الحساب <select id="calcMethod"><option value="19">الجزائر (19)</option><option value="3">رابطة العالم الإسلامي (3)</option><option value="2">ISNA (2)</option><option value="5">الهيئة المصرية (5)</option></select></label><p><label>المذهب في حساب العصر <select id="schoolSelect"><option value="0">الشافعي / المالكي / الحنبلي</option><option value="1">الحنفي</option></select></label></p></div>'],
notifications:["الإشعارات",'<section class="settings-prayer-container"><h3>🔔 الإشعارات وإعدادات الصلاة</h3><p class="small-note">اضبط الأذان والإقامة وصوت المؤذن والموقع ومواقيت الصلاة والتنبيهات.</p><div class="prayer-method-settings"><h4>🧮 طريقة حساب مواقيت الصلاة</h4><label for="notificationCalcMethod">طريقة الحساب</label><select id="notificationCalcMethod" aria-label="طريقة حساب مواقيت الصلاة"><option value="19">الجزائر (19)</option><option value="3">رابطة العالم الإسلامي (3)</option><option value="2">ISNA (2)</option><option value="5">الهيئة المصرية (5)</option></select><label for="notificationSchoolSelect">المذهب في حساب العصر</label><select id="notificationSchoolSelect" aria-label="المذهب في حساب صلاة العصر"><option value="0">الشافعي / المالكي / الحنبلي</option><option value="1">الحنفي</option></select><p class="small-note">يُعاد حساب المواقيت وجدولة التنبيهات عند تغيير أي خيار.</p></div><div id="prayerSettingsMount"></div></section>']
};
const ADHAN_VOICES={
 sabah:{label:"صباح فخري · سوريا",url:"https://upload.wikimedia.org/wikipedia/commons/2/27/Call_to_prayer_by_Sabah_Fakhry.mp3",credit:"صباح فخري · Wikimedia Commons · الملكية العامة في البلدان التي ينطبق فيها ذلك. المصدر: https://commons.wikimedia.org/wiki/File:Call_to_prayer_by_Sabah_Fakhry.mp3"},
 aqib:{label:"Aaqib Azeez · تسجيل مستقل",url:"https://upload.wikimedia.org/wikipedia/commons/7/7d/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3",credit:"تسجيل بعنوان The Adhan – Aaqib Azeez · Wikimedia Commons · CC BY-SA 4.0 · https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3"},
 medina:{label:"أذان المسجد النبوي · المدينة المنورة",url:"https://upload.wikimedia.org/wikipedia/commons/7/7c/33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg",credit:"تسجيل أذان من المسجد النبوي، رُفع باسم ejaz215 · Wikimedia Commons · CC BY 3.0 · https://creativecommons.org/licenses/by/3.0/ · https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg"},
 classic:{label:"أذان كلاسيكي · أداء مستقل",url:"https://upload.wikimedia.org/wikipedia/commons/b/b0/Beautiful_adhan.ogg",credit:"Beautiful adhan · أداء Adam-synagda · Wikimedia Commons · CC0 1.0 · https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg"},
 muslim:{label:"أذان بصوت مؤذن · أداء مستقل",url:"https://upload.wikimedia.org/wikipedia/commons/a/a9/Muslim_calling_to_prayer.ogg",credit:"Muslim calling to prayer · أداء Aishatu98 · Wikimedia Commons · CC0 1.0 · https://commons.wikimedia.org/wiki/File:Muslim_calling_to_prayer.ogg"},
 short:{label:"نداء الأذان · تسجيل قصير",url:"https://upload.wikimedia.org/wikipedia/commons/e/e7/Adhan.ogg",credit:"Adhan.ogg · أداء Aishatu98 · Wikimedia Commons · CC0 1.0 · تسجيل قصير مدته نحو 42 ثانية وليس أذاناً كاملاً. https://commons.wikimedia.org/wiki/File:Adhan.ogg"},
 azanFull:{label:"أذان كامل · تسجيل مستقل (3 دقائق)",url:"https://upload.wikimedia.org/wikipedia/commons/8/86/Azan.ogg",credit:"Azan.ogg · أداء Andrewler · Wikimedia Commons · CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/ · https://commons.wikimedia.org/wiki/File:Azan.ogg"},
 aliMulla:{label:"الشيخ علي أحمد ملا · مؤذن الحرم المكي",labelFr:"Cheikh Ali Ahmed Mulla · Haram de La Mecque",labelEn:"Sheikh Ali Ahmed Mulla · Grand Mosque, Makkah",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Ali_Ibn_Ahmad_Mala_HQ.mp3",credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · المصدر والملف: Ali Ibn Ahmad Mala HQ."},
 faruq:{label:"فاروق عبدالرحمن حضراوي · الحرم المكي",labelFr:"Faruq Abdul Rahman Hadrawe · Haram de La Mecque",labelEn:"Faruq Abdul Rahman Hadrawe · Grand Mosque, Makkah",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Faruq_Abdul_Rahman_Hadrawe_-_Al_Haram_Al_Maki_(فاروق_عبدالرحمن_حضراوي_-_الحرم_المكي).mp3"),credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · أذان الحرم المكي."},
 khaleelRaml:{label:"محمد خليل رمل · الحرم المكي",labelFr:"Muhammad Khaleel Raml · Haram de La Mecque",labelEn:"Muhammad Khaleel Raml · Grand Mosque, Makkah",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Muhammad_Khaleel_Raml_-_Al_Haram_Al_Maki_(محمد_خليل_رمل_-_الحرم_المكي).mp3"),credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · أذان الحرم المكي."},
 qatami:{label:"ناصر القطامي · السعودية",labelFr:"Nasser Al-Qatami · Arabie saoudite",labelEn:"Nasser Al-Qatami · Saudi Arabia",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Nasser_Al_Qatami_-_HQ_(ناصر_القطامي).mp3"),credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · تسجيل أذان منسوب إلى ناصر القطامي."},
 najie:{label:"ناجي قزاز · المسجد الأقصى",labelFr:"Najee Qazaz · Mosquée Al-Aqsa",labelEn:"Najee Qazaz · Al-Aqsa Mosque",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Najee_Qazaz_-_Al_Aqsa_Jerusalem_(ناجي_قزاز_-_المسجد_الأقصى_القدس).mp3"),credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · المسجد الأقصى."},
 mishary:{label:"مشاري راشد العفاسي · الكويت",labelFr:"Mishary Rashid Alafasy · Koweït",labelEn:"Mishary Rashid Alafasy · Kuwait",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Mishary_Rashid_Alafasy_1_-_Kuwait_(مشاري_راشد_العفاسي_-_الكويت).mp3"),credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · الكويت."},
 yasser:{label:"ياسر الدوسري · السعودية",labelFr:"Yasser Al-Dosari · Arabie saoudite",labelEn:"Yasser Al-Dosari · Saudi Arabia",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Yasser_Al-Dosari_-_Saudi_Arabia_(ياسر_الدوسري_-_المملكة_العربية_السعودية).mp3"),credit:"تسجيل من مجموعة Kiwifu/adhan-mp3 · السعودية."},
 egyptFajr:{label:"أذان الفجر · الجزائر",labelFr:"Adhan du Fajr · Algérie",labelEn:"Fajr Adhan · Algeria",url:"https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/"+encodeURIComponent("Adhan_Fajr_Algeria_(أذان_الفجر_الجزائر).mp3"),credit:"تسجيل أذان الفجر من الجزائر · مجموعة Kiwifu/adhan-mp3."}
};
let adhanPlayingPrayerKey=null;
function syncPrayerStopButtons(){document.querySelectorAll("[data-prayer-stop]").forEach(button=>{button.hidden=adhanAudio.paused||button.dataset.prayerStop!==adhanPlayingPrayerKey;});const heroButton=$("#heroStopAdhan");if(heroButton){heroButton.hidden=false;heroButton.disabled=adhanAudio.paused||!adhanPlayingPrayerKey;heroButton.setAttribute("aria-label",adhanAudio.paused?"لا يوجد أذان قيد التشغيل":"إيقاف الأذان");}}
let selectedAdhanVoice=localStorage.getItem("daleel-adhan-voice")||"sabah";
if(!ADHAN_VOICES[selectedAdhanVoice])selectedAdhanVoice="classic";
const adhanAudio=new Audio(ADHAN_VOICES[selectedAdhanVoice].url);adhanAudio.preload="auto";
function vibrateForAdhan(){
 try{if(typeof navigator!=="undefined"&&typeof navigator.vibrate==="function")navigator.vibrate([500,250,500,250,800]);}catch{}
}
function stopAdhanNow(){
 try{if(typeof navigator!=="undefined"&&typeof navigator.vibrate==="function")navigator.vibrate(0)}catch{}
 adhanAudio.pause();adhanAudio.currentTime=0;adhanPlayPending=false;adhanPlayingPrayerKey=null;syncPrayerStopButtons();
 const stopButton=$("#stopAdhanNow");if(stopButton)stopButton.hidden=true;
 const testButton=$("#testAdhan");if(testButton){testButton.textContent="تجربة صوت الأذان";testButton.disabled=false}
 const status=$("#adhanStatus")||$("#adhanQuickStatus");if(status)status.textContent="تم إيقاف الأذان يدوياً.";
 prayerAlertAudioKey=null;clearTimeout(prayerAlertHideTimer);
 document.getElementById("prayerTimeAlert")?.classList.remove("is-visible");
}
adhanAudio.addEventListener("play",()=>{const b=$("#stopAdhanNow");if(b)b.hidden=false;syncPrayerStopButtons()});
document.addEventListener("DOMContentLoaded",()=>{$("#heroStopAdhan")?.addEventListener("click",stopAdhanNow);syncPrayerStopButtons()});
adhanAudio.addEventListener("pause",()=>{const b=$("#stopAdhanNow");if(b)b.hidden=true;adhanPlayingPrayerKey=null;syncPrayerStopButtons()});
adhanAudio.addEventListener("ended",()=>{const b=$("#stopAdhanNow");if(b)b.hidden=true;adhanPlayingPrayerKey=null;syncPrayerStopButtons()});
adhanAudio.volume=Math.min(1,Math.max(0,Number(localStorage.getItem("daleel-adhan-volume")??100)/100));adhanAudio.muted=localStorage.getItem("daleel-adhan-muted")==="1";
let adhanObjectUrl=null;
async function applyAdhanAudioSource(key,autoplay=false){
 const voice=ADHAN_VOICES[key];if(!voice)return;
 let source=voice.url;
 try{const cache=await caches.open("daleel-adhan-audio-v1");const saved=await cache.match(voice.url);if(saved){if(adhanObjectUrl)URL.revokeObjectURL(adhanObjectUrl);adhanObjectUrl=URL.createObjectURL(await saved.blob());source=adhanObjectUrl}}catch{}
 adhanAudio.src=source;adhanAudio.load();if(autoplay)try{await adhanAudio.play()}catch{}
}
function setAdhanVoice(key){
 if(!ADHAN_VOICES[key])return;
 const wasPlaying=!adhanAudio.paused;adhanAudio.pause();adhanAudio.currentTime=0;selectedAdhanVoice=key;localStorage.setItem("daleel-adhan-voice",key);
 const credit=$("#adhanVoiceCredit");if(credit)credit.textContent=ADHAN_VOICES[key].credit;
 const status=$("#adhanStatus");if(status)status.textContent="تم اختيار "+ADHAN_VOICES[key].label+". اضغط تجربة صوت الأذان للاستماع.";
 applyAdhanAudioSource(key,wasPlaying);
}
async function downloadSelectedAdhan(){
 const status=$("#adhanQuickStatus")||$("#adhanStatus");const buttons=[$("#downloadAdhanOffline"),$("#downloadQuickAdhanOffline")].filter(Boolean);buttons.forEach(b=>b.disabled=true);
 try{if(!("caches" in window))throw Error("التخزين دون إنترنت غير مدعوم في هذا المتصفح.");const response=await fetch(ADHAN_VOICES[selectedAdhanVoice].url,{mode:"cors",cache:"no-store"});if(!response.ok||response.type==="opaque")throw Error("تعذر تنزيل التسجيل من مصدره.");const cache=await caches.open("daleel-adhan-audio-v1");await cache.put(ADHAN_VOICES[selectedAdhanVoice].url,response.clone());await applyAdhanAudioSource(selectedAdhanVoice,false);if(status)status.textContent="تم حفظ "+ADHAN_VOICES[selectedAdhanVoice].label+" على هذا الجهاز. أصبح الملف قابلاً للتشغيل دون إنترنت.";buttons.forEach(b=>b.textContent="✓ تم الحفظ دون إنترنت")}
 catch(e){if(status)status.textContent=e.message||"تعذر تنزيل الأذان. تحقق من الاتصال والمساحة ثم أعد المحاولة."}
 finally{buttons.forEach(b=>b.disabled=false)}
 const settingsStatus=$("#adhanStatus"),quickStatus=$("#adhanQuickStatus");if(settingsStatus&&status!==settingsStatus&&status?.textContent)settingsStatus.textContent=status.textContent;if(quickStatus&&status!==quickStatus&&status?.textContent)quickStatus.textContent=status.textContent;
}

applyAdhanAudioSource(selectedAdhanVoice,false);

adhanAudio.addEventListener("error",()=>{const status=$("#adhanStatus");if(status)status.textContent="تعذر تحميل ملف الأذان. تحقق من اتصال الإنترنت ثم اضغط إعادة التجربة."});
// Use the prayer location's timezone when supplied by the prayer API.
function prayerClockParts(date=new Date()){
 const zone=state.times?.meta?.timezone;
 let parts;
 try{
  parts=new Intl.DateTimeFormat("en-GB",{timeZone:zone||undefined,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(date);
 }catch{
  parts=new Intl.DateTimeFormat("en-GB",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(date);
 }
 const value=type=>parts.find(part=>part.type===type)?.value||"00";
 return {date:value("year")+"-"+value("month")+"-"+value("day"),hour:Number(value("hour")),minute:Number(value("minute")),second:Number(value("second"))};
}
let adhanPlayPending=false;
function requestAdhanNotifications(){
 if(!("Notification" in window))return Promise.resolve("unsupported");
 if(Notification.permission==="default")return Notification.requestPermission();
 return Promise.resolve(Notification.permission);
}
const MEDINA_PRAYER_IMAGE="https://commons.wikimedia.org/wiki/Special:FilePath/Green_Dome,_Masjid_Al_Nabawi.jpg?width=1600";
let prayerAlertHideTimer=null,prayerAlertAudioKey=null;
function prayerAlertText(prayerName){
 const lang=(document.documentElement.lang||"ar").slice(0,2);
 const key=({الفجر:"Fajr",الظهر:"Dhuhr",العصر:"Asr",المغرب:"Maghrib",العشاء:"Isha"})[prayerName]||prayerName;
 const names={ar:{Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"},fr:{Fajr:"Fajr",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha"},en:{Fajr:"Fajr",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha"}};
 const city=lang==="ar"?"مدينة قسنطينة وما جاورها":(lang==="fr"?"Constantine et ses environs":"Constantine and its surrounding areas");
 const p=(names[lang]||names.ar)[key]||prayerName;
 const copy={
  ar:{title:"حان الآن وقت صلاة "+p,place:"في "+city},
  fr:{title:"C’est l’heure de la prière de "+p,place:"À "+city},
  en:{title:"It is time for "+p+" prayer",place:"In "+city}
 };
 return (copy[lang]||copy.ar);
}
function showPrayerAlertCard(prayerName,eventKey){
 let card=document.getElementById("prayerTimeAlert");
 if(!card){
  card=document.createElement("section");card.id="prayerTimeAlert";card.className="prayer-time-alert";card.setAttribute("role","status");card.setAttribute("aria-live","assertive");
  card.innerHTML='<div class="prayer-time-alert__shade"></div><div class="prayer-time-alert__content"><h2 class="prayer-time-alert__title"></h2><p class="prayer-time-alert__place"></p></div>';
  document.body.appendChild(card);
 }
 const copy=prayerAlertText(prayerName);
 card.querySelector(".prayer-time-alert__title").textContent=copy.title;
 card.querySelector(".prayer-time-alert__place").textContent=copy.place;
 card.classList.add("is-visible");
 clearTimeout(prayerAlertHideTimer);
 if(!adhanAudio.paused){prayerAlertAudioKey=eventKey;}
 else{prayerAlertAudioKey=null;prayerAlertHideTimer=setTimeout(()=>card.classList.remove("is-visible"),10000);}
}
adhanAudio.addEventListener("ended",()=>{
 if(!prayerAlertAudioKey)return;
 prayerAlertAudioKey=null;
 clearTimeout(prayerAlertHideTimer);
 prayerAlertHideTimer=setTimeout(()=>document.getElementById("prayerTimeAlert")?.classList.remove("is-visible"),10000);
});
async function showPrayerNotification(prayerName,eventKey){
 if(localStorage.getItem("daleel-adhan-notice")===eventKey)return;
 localStorage.setItem("daleel-adhan-notice",eventKey);
 showPrayerAlertCard(prayerName,eventKey);
 if(!("Notification" in window)||Notification.permission!=="granted")return;
 const copy=prayerAlertText(prayerName);
 const options={body:copy.place+"\\n"+copy.accept,image:MEDINA_PRAYER_IMAGE,icon:"./icon-192.png",tag:eventKey,renotify:false,requireInteraction:false,vibrate:[250,120,250]};
 try{
  if("serviceWorker" in navigator){
   const registration=await navigator.serviceWorker.ready;
   await registration.showNotification(copy.title,options);
  }else new Notification(copy.title,options);
 }catch{}
}
let adhanEnabled=localStorage.getItem("daleel-adhan")!=="0";
let iqamaEnabled=localStorage.getItem("daleel-iqama")!=="0";
let iqamaDelayMinutes=Math.min(60,Math.max(1,Number(localStorage.getItem("daleel-iqama-delay")||10)));
function saveIqamaPending(value){if(value&&Object.keys(value).length)localStorage.setItem("daleel-iqama-pending",JSON.stringify(value));else localStorage.removeItem("daleel-iqama-pending")}
function getIqamaPending(){try{const v=JSON.parse(localStorage.getItem("daleel-iqama-pending")||"{}");return Array.isArray(v)?Object.fromEntries(v.map(x=>[x.key,x])):v||{}}catch{return {}}}
function updateIqamaStatus(){
 const status=$("#iqamaStatus");if(!status)return;
 if(!iqamaEnabled){status.textContent="تنبيه الإقامة متوقف.";return}
 const pending=Object.values(getIqamaPending());
 if(!pending.length){status.textContent="إعداد مستقل للأذان والإقامة لكل صلاة؛ يبدأ العدّاد عند دخول وقتها.";return}
 status.textContent=pending.map(p=>{
  const remaining=Math.max(0,Math.ceil((p.at-Date.now())/1000));
  if(!remaining)return "حان الآن وقت إقامة صلاة "+p.prayer;
  return "إقامة "+p.prayer+" بعد "+String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");
 }).join(" • ");
}
function getPrayerAlertSettings(){
 try{return JSON.parse(localStorage.getItem("daleel-prayer-alert-settings")||"{}")}catch{return {}}
}
function prayerAlertSettings(key){
 const all=getPrayerAlertSettings();
 return {adhan:all[key]?.adhan!==false,iqama:all[key]?.iqama!==false,delay:Math.min(60,Math.max(1,Number(all[key]?.delay)||iqamaDelayMinutes))};
}
function savePrayerAlertSetting(key,patch){
 const all=getPrayerAlertSettings();all[key]={...prayerAlertSettings(key),...patch};
 localStorage.setItem("daleel-prayer-alert-settings",JSON.stringify(all));
 syncNativePrayerSchedule();
}
let nativePrayerSyncBusy=false;
function nativePrayerPlugin(){return window.Capacitor?.Plugins?.PrayerAlarm||null}
function zonedPrayerTimestamp(dateText,timeText,timeZone){
 const [year,month,day]=dateText.split("-").map(Number),[hour,minute]=timeText.split(":").map(Number);
 const target=Date.UTC(year,month-1,day,hour,minute,0);
 let guess=target;
 for(let i=0;i<3;i++){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(new Date(guess));
  const v=k=>Number(parts.find(x=>x.type===k)?.value||0);
  const represented=Date.UTC(v("year"),v("month")-1,v("day"),v("hour"),v("minute"),v("second"));
  guess+=target-represented;
 }
 return guess;
}
async function syncNativePrayerSchedule(){
 const native=nativePrayerPlugin();
 if(!native||!state.times?.timings||nativePrayerSyncBusy)return;
 nativePrayerSyncBusy=true;
 try{
  const status=await native.status();
  if(!status?.exactAlarmAllowed||!status?.notificationsAllowed)return;
  const zone=state.times?.meta?.timezone||"Africa/Algiers";
  const today=prayerClockParts().date;
  const [year,month,dayNum]=today.split("-").map(Number);
  const months=[{year,month}],end=new Date(year,month-1,dayNum+6);
  if(end.getMonth()+1!==month)months.push({year:end.getFullYear(),month:end.getMonth()+1});
  const days=[];
  for(const item of months){
   const url=new URL("./api/prayer",location.href);
   url.searchParams.set("kind","calendar");url.searchParams.set("year",String(item.year));url.searchParams.set("month",String(item.month));
   url.searchParams.set("mode",state.locationMode||"city");
   if(state.locationMode==="gps"){url.searchParams.set("latitude",String(state.lat));url.searchParams.set("longitude",String(state.lon))}
   else{url.searchParams.set("city",state.cityLatin||"Constantine");url.searchParams.set("country",state.country||"Algeria")}
   url.searchParams.set("method",String(state.method));url.searchParams.set("school",String(state.school));
   const response=await fetch(url.toString(),{cache:"no-store"});
   if(!response.ok)throw Error("calendar");
   const payload=await response.json();if(payload.code!==200||!Array.isArray(payload.data))throw Error("calendar");
   days.push(...payload.data);
  }
  const events=[];
  for(const day of days){
   const raw=String(day.date?.gregorian?.date||""),match=raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
   if(!match)continue;
   const dateText=match[3]+"-"+match[2]+"-"+match[1];
   const dayDate=new Date(Number(match[3]),Number(match[2])-1,Number(match[1]));
   const todayDate=new Date(year,month-1,dayNum);
   const delta=Math.floor((dayDate-todayDate)/86400000);if(delta<0||delta>6)continue;
   const timings={...(day.timings||{})};
   if(dateText===today){const manual=getManualPrayerTimes();for(const key of ["Fajr","Dhuhr","Asr","Maghrib","Isha"])if(manual[key])timings[key]=manual[key]}
   for(const [name,key] of PRAYERS.filter(x=>x[1]!=="Sunrise")){
    const time=cleanTime(timings[key]||"");if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))continue;
    const prayerAt=zonedPrayerTimestamp(dateText,time,zone),manualAdhan=getManualAdhanTimes(),adhanTime=dateText===today&&manualAdhan[key]?manualAdhan[key]:time,adhanAt=zonedPrayerTimestamp(dateText,adhanTime,zone),cfg=prayerAlertSettings(key),eventBase=dateText+"-"+key;
    if(adhanEnabled&&cfg.adhan&&adhanAt>Date.now()+1000)events.push({id:eventBase+"-adhan",at:adhanAt,prayer:name,type:"adhan",audioUrl:ADHAN_VOICES[selectedAdhanVoice]?.url||"",volume:Math.max(0,Math.min(1,Number(localStorage.getItem("daleel-adhan-volume")??100)/100)),muted:localStorage.getItem("daleel-adhan-muted")==="1",stopOnFlip:localStorage.getItem("daleel-stop-on-flip")==="1"});
    if(iqamaEnabled&&cfg.iqama){const iqamaAt=prayerAt+cfg.delay*60000;if(iqamaAt>Date.now()+1000)events.push({id:eventBase+"-iqama",at:iqamaAt,prayer:name,type:"iqama"})}
   }
  }
  if(events.length)await native.scheduleEvents({events});else await native.cancelAll();
  const label=$("#nativeAlarmStatus");if(label)label.textContent="تمت جدولة "+events.length+" تنبيهاً أصلياً للأيام السبعة القادمة.";
 }catch(error){const label=$("#nativeAlarmStatus");if(label)label.textContent="تعذر تحديث تنبيهات Android. افتح المنصة مع اتصال بالإنترنت ثم أعد المحاولة."}
 finally{nativePrayerSyncBusy=false}
}

function renderPrayerAlertSettings(){
 const root=$("#prayerAlertRows");if(!root)return;
 const lang=document.documentElement.lang||"ar";
 const labels={ar:{adhan:"الأذان",iqama:"الإقامة",after:"بعد",minutes:"د",aria:"مدة الإقامة لصلاة"},fr:{adhan:"Adhan",iqama:"Iqama",after:"Après",minutes:"min",aria:"Durée de l’iqama pour"},en:{adhan:"Adhan",iqama:"Iqama",after:"After",minutes:"min",aria:"Iqama delay for"}};
 const t=labels[lang]||labels.ar;
 const prayerLabels={ar:{Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"},fr:{Fajr:"Fajr",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha"},en:{Fajr:"Fajr",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha"}};
 root.innerHTML=PRAYERS.filter(([,key])=>key!=="Sunrise").map(([name,key])=>{
  const cfg=prayerAlertSettings(key),display=prayerLabels[lang]?.[key]||name;
  return '<div class="prayer-alert-row" data-prayer="'+key+'"><strong>'+display+'</strong><label><input type="checkbox" data-alert="adhan" '+(cfg.adhan?"checked":"")+'> '+t.adhan+'</label><label><input type="checkbox" data-alert="iqama" '+(cfg.iqama?"checked":"")+'> '+t.iqama+'</label><label class="prayer-delay">'+t.after+' <select data-alert="delay" aria-label="'+t.aria+' '+display+'">'+[5,10,15,20,30,40,45,60].map(n=>'<option value="'+n+'" '+(cfg.delay===n?"selected":"")+'>'+n+' '+t.minutes+'</option>').join("")+'</select></label></div>';
 }).join("");
 root.querySelectorAll("[data-prayer]").forEach(row=>{
  const key=row.dataset.prayer;
  row.querySelectorAll("[data-alert]").forEach(control=>control.addEventListener("change",()=>{
   const type=control.dataset.alert;
   savePrayerAlertSetting(key,{[type]:type==="delay"?Number(control.value):control.checked});
   updateIqamaStatus();
  }));
 });
}
function scheduleIqama(prayerName,eventKey,prayerKey){
 const cfg=prayerAlertSettings(prayerKey);
 if(!iqamaEnabled||!cfg.iqama)return;
 const all=getIqamaPending()||{};
 if(all[eventKey])return;
 all[eventKey]={key:eventKey,prayer:prayerName,at:Date.now()+cfg.delay*60000,prayerKey};
 saveIqamaPending(all);
 updateIqamaStatus();
}
async function showIqamaNotification(pending){
 const noticeKey="daleel-iqama-notice";
 if(localStorage.getItem(noticeKey)===pending.key)return;
 localStorage.setItem(noticeKey,pending.key);
 const title="دليلك الديني";
 const body="حان الآن وقت إقامة صلاة "+pending.prayer;
 try{
  if("Notification" in window&&Notification.permission==="granted"&&"serviceWorker" in navigator){
   const registration=await navigator.serviceWorker.ready;
   await registration.showNotification(title,{body,tag:"iqama-"+pending.key,renotify:false,requireInteraction:true,vibrate:[300,150,300]});
  }else if("Notification" in window&&Notification.permission==="granted"){
   new Notification(title,{body,tag:"iqama-"+pending.key});
  }
 }catch{}
}
function announceIqama(pending){
 const message="حان الآن وقت إقامة صلاة "+pending.prayer;
 const status=$("#iqamaStatus");
 if(status)status.textContent=message;
 if(!adhanAudio.muted&&"speechSynthesis" in window){
  try{
   window.speechSynthesis.cancel();
   const utterance=new SpeechSynthesisUtterance(message);
   utterance.lang="ar-SA";utterance.rate=.88;utterance.volume=Math.max(.2,adhanAudio.volume);
   const voices=window.speechSynthesis.getVoices();
   const arabic=voices.find(voice=>voice.lang?.toLowerCase().startsWith("ar"));
   if(arabic)utterance.voice=arabic;
   window.speechSynthesis.speak(utterance);
  }catch{}
 }
 showIqamaNotification(pending);
}
function checkIqama(){
 const pending=getIqamaPending();let changed=false;
 if(!iqamaEnabled){saveIqamaPending(null);updateIqamaStatus();return}
 for(const item of Object.values(pending)){
  if(Date.now()>=Number(item.at)){
   delete pending[item.key];changed=true;
   if(localStorage.getItem("daleel-iqama-completed-"+item.key)!=="1"){
    localStorage.setItem("daleel-iqama-completed-"+item.key,"1");
    announceIqama(item);
   }
  }
 }
 if(changed)saveIqamaPending(pending);
 updateIqamaStatus();
}
function checkAdhan(){
 if(!state.times?.timings)return;
 const clock=prayerClockParts();
 const current=clock.hour*60+clock.minute;
 const matches=PRAYERS.filter(([,key])=>key!=="Sunrise").filter(([,key])=>minutes(state.times.timings[key])===current);
 if(!matches.length)return;
 for(const match of matches){
  const eventKey=clock.date+"-"+match[1],cfg=prayerAlertSettings(match[1]);
  scheduleIqama(match[0],eventKey,match[1]);
  if(!adhanEnabled||!cfg.adhan||adhanPlayPending||localStorage.getItem("daleel-last-adhan")===eventKey)continue;
  adhanPlayingPrayerKey=match[1];
  if(adhanAudio.muted||adhanAudio.volume<=0){
   const status=$("#adhanStatus")||$("#adhanQuickStatus");
   if(status)status.textContent="دخل وقت "+match[0]+"، لكن صوت الأذان مكتوم أو مستوى الصوت صفر.";
   continue;
  }
  adhanPlayPending=true;adhanAudio.currentTime=0;
  adhanAudio.play().then(()=>{
   vibrateForAdhan();
   localStorage.setItem("daleel-last-adhan",eventKey);
   showPrayerNotification(match[0],eventKey);
   const status=$("#adhanStatus")||$("#adhanQuickStatus");
   if(status)status.textContent="بدأ الأذان عند دخول وقت "+match[0]+".";
  }).catch(()=>{
   const status=$("#adhanStatus")||$("#adhanQuickStatus");
   if(status)status.textContent="حان وقت "+match[0]+". اضغط تجربة الصوت للسماح بالتشغيل.";
   showPrayerNotification(match[0],eventKey);
  }).finally(()=>{adhanPlayPending=false});
 }
 return;
}

function distanceKm(a,b,c,d){const r=Math.PI/180,da=(c-a)*r,dl=(d-b)*r,x=Math.sin(da/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dl/2)**2;return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
function mapLink(lat,lon){return "https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(lat+","+lon)}
async function findNearbyMosques(lat,lon,radius){
 const status=$("#mosqueStatus"),out=$("#mosqueResults");
 status.textContent="جارٍ البحث عن المساجد حول موقعك عبر خدمة الخرائط…";out.replaceChildren();
 try{
  const params=new URLSearchParams({lat:String(lat),lon:String(lon),radius:String(radius)});
  const response=await fetch("./api/mosques?"+params.toString(),{headers:{"Accept":"application/json"},cache:"no-store"});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||("HTTP "+response.status));
  const places=(data.elements||[]).map(el=>{
   const p=el.center||el,t=el.tags||{};
   return {name:t["name:ar"]||t.name||t["name:fr"]||"مسجد دون اسم مسجل",lat:p.lat,lon:p.lon,d:distanceKm(lat,lon,p.lat,p.lon),type:t.amenity==="place_of_worship"?"مكان عبادة مسجل":"مسجد مسجل"};
  }).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.lat>=-90&&p.lat<=90&&p.lon>=-180&&p.lon<=180&&p.d<=radius/1000).sort((a,b)=>a.d-b.d);
  const unique=places.filter((p,i)=>places.findIndex(x=>Math.abs(x.lat-p.lat)<0.00001&&Math.abs(x.lon-p.lon)<0.00001)===i);
  if(!unique.length){status.textContent="لم تُسجّل خريطة OpenStreetMap مساجد ضمن "+(radius/1000)+" كم من موقعك. جرّب توسيع النطاق؛ وقد تكون بعض المساجد غير مضافة إلى الخريطة.";return}
  status.textContent="عُثر على "+unique.length+" مسجد/مكان عبادة ضمن "+(radius/1000)+" كم، مرتبة من الأقرب.";
  out.replaceChildren();
  unique.slice(0,40).forEach(p=>{
   const card=document.createElement("article");card.className="mosque-result";
   const info=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
   name.textContent=p.name;meta.textContent=p.d.toFixed(2)+" كم تقريباً · "+p.type;info.append(name,meta);
   const link=document.createElement("a");link.className="button outline small";link.href=mapLink(p.lat,p.lon);link.target="_blank";link.rel="noopener";link.textContent="الاتجاهات";
   card.append(info,link);out.append(card);
  });
 }catch(error){status.textContent="تعذر جلب بيانات المساجد من خدمة الخرائط حالياً. "+(error.message||"أعد المحاولة بعد قليل.");}
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
// لا توقف صوت الأذان عند تدوير الهاتف؛ تغيير اتجاه الشاشة لا يعني طلب إيقاف الصوت.
const ALGERIA_TIME_ZONE="Africa/Algiers";
function algeriaTimeParts(date=new Date()){const p=new Intl.DateTimeFormat("en-GB",{timeZone:ALGERIA_TIME_ZONE,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(date);return Object.fromEntries(p.map(x=>[x.type,x.value]))}
function algeriaMinutesNow(){const p=algeriaTimeParts();return Number(p.hour)*60+Number(p.minute)}
function algeriaDateKey(date=new Date()){const p=new Intl.DateTimeFormat("en-CA",{timeZone:ALGERIA_TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return v.year+"-"+v.month+"-"+v.day}
function updateClock(){const now=new Date(),language=document.documentElement.lang||"ar",locale=language==="fr"?"fr-FR":language==="en"?"en-GB":"ar-DZ",dateOptions={timeZone:ALGERIA_TIME_ZONE,weekday:"long",day:"numeric",month:"long",year:"numeric",numberingSystem:"latn"};$("#clockBar").textContent=new Intl.DateTimeFormat("en-GB",{timeZone:ALGERIA_TIME_ZONE,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23",numberingSystem:"latn"}).format(now);$("#gregBar").textContent=new Intl.DateTimeFormat(locale+"-u-nu-latn",dateOptions).format(now);try{const hijriLocale=language==="fr"?"fr-FR-u-ca-islamic-nu-latn":language==="en"?"en-US-u-ca-islamic-nu-latn":"ar-SA-u-ca-islamic-nu-latn";$("#hijriBar").textContent=new Intl.DateTimeFormat(hijriLocale,dateOptions).format(now)}catch{$("#hijriBar").textContent="—"}$("#todayLabel").textContent=new Intl.DateTimeFormat(locale,{timeZone:ALGERIA_TIME_ZONE,weekday:"long"}).format(now);updatePrayerDisplay()}
function updatePrayerDisplay(){
 const clock=$("#prayerHeroClock");if(!clock)return;
 const now=new Date(),language=document.documentElement.lang||"ar",locale=language==="fr"?"fr-FR":language==="en"?"en-GB":"ar-DZ";
 clock.textContent=new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",numberingSystem:"latn"}).format(now);
 const greg=$("#gregBar"),hijri=$("#hijriBar");
 $("#prayerHeroGregorian").textContent=greg?.textContent||"—";
 $("#prayerHeroHijri").textContent=hijri?.textContent||"—";
 $("#prayerHeroCity").textContent=language==="ar"?(state.city||"—"):(state.locationMode==="gps"?(language==="fr"?"Ma position actuelle":"My current location"):(state.cityLatin||state.city||"—"));
 if(state.times?.timings){
  const current=algeriaMinutesNow();
  const prayerTimes=PRAYERS.filter(([,key])=>key!=="Sunrise");
  const next=prayerTimes.find(([,key])=>minutes(state.times.timings[key])>current)||["الفجر","Fajr"];
  const exact=prayerTimes.find(([,key])=>minutes(state.times.timings[key])===current);
  const currentPrayer=[...prayerTimes].reverse().find(([,key])=>minutes(state.times.timings[key])<=current);
  $("#prayerHeroStatus").textContent=exact?"حان الآن وقت صلاة":currentPrayer?"وقت صلاة":"الصلاة القادمة";
  $("#prayerHeroName").textContent=(exact||currentPrayer||next)[0];
  const secondsNow=Number(new Intl.DateTimeFormat("en-GB",{timeZone:ALGERIA_TIME_ZONE,second:"2-digit",numberingSystem:"latn"}).format(now));
  let remaining=minutes(state.times.timings[next[1]])*60-(current*60+secondsNow);
  if(remaining<=0)remaining+=24*60*60;
  const hh=String(Math.floor(remaining/3600)).padStart(2,"0"),mm=String(Math.floor((remaining%3600)/60)).padStart(2,"0"),ss=String(remaining%60).padStart(2,"0");
  const countdown=language==="fr"?"Temps restant : ":language==="en"?"Time remaining: ":"المتبقي: ";
  const nextLabel=language==="fr"?"Prochaine prière : ":language==="en"?"Next prayer: ":"الصلاة القادمة: ";
  $("#prayerHeroNext").textContent=nextLabel+next[0]+" · "+countdown+hh+":"+mm+":"+ss;
 }else{
  $("#prayerHeroStatus").textContent="جارٍ تحميل مواقيت الصلاة";
  $("#prayerHeroName").textContent="دليلك الديني";
  $("#prayerHeroNext").textContent="ستظهر الصلاة القادمة بعد تحميل المواقيت";
 }
 updatePrayerHeroControls();
}
function updatePrayerHeroControls(){
 const toggle=$("#prayerHeroAdhanToggle"),mute=$("#prayerHeroMute"),volume=$("#prayerHeroVolume");
 if(toggle){toggle.textContent=adhanEnabled?"إيقاف الأذان":"تفعيل الأذان";toggle.setAttribute("aria-pressed",String(adhanEnabled))}
 if(mute){mute.setAttribute("aria-pressed",String(adhanAudio.muted));$("#prayerHeroMuteIcon").textContent=adhanAudio.muted?"🔇":"🔊";$("#prayerHeroMuteText").textContent=adhanAudio.muted?"إلغاء كتم الصوت":"كتم الصوت"}
 if(volume&&document.activeElement!==volume)volume.value=String(Math.round(adhanAudio.volume*100));
 const quick=$("#adhanQuickEnabled");if(quick)quick.checked=adhanEnabled;
 const settings=$("#adhanEnabled");if(settings)settings.checked=adhanEnabled;
}
function manualPrayerStorageKey(){
 const date=new Intl.DateTimeFormat("en-CA",{timeZone:ALGERIA_TIME_ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const place=state.locationMode==="gps"?(Number(state.lat).toFixed(3)+","+Number(state.lon).toFixed(3)):(state.wilayaCode||state.cityLatin||"city");
 return "daleel-manual-prayer-times-v1:"+date+":"+place;
}
function getManualPrayerTimes(){
 try{return JSON.parse(localStorage.getItem(manualPrayerStorageKey())||"{}")}catch{return {}}
}
function applyManualPrayerTimes(data){
 const manual=getManualPrayerTimes();
 const copy={...data,timings:{...data.timings}};
 for(const key of ["Fajr","Dhuhr","Asr","Maghrib","Isha"]){
  if(/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(String(manual[key]||"")))copy.timings[key]=manual[key];
 }
 return copy;
}
function renderManualPrayerControls(){
 const root=$("#manualPrayerRows");if(!root)return;
 const manual=getManualPrayerTimes(),lang=document.documentElement.lang||"ar";
 const names={ar:{Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"},fr:{Fajr:"Fajr",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha"},en:{Fajr:"Fajr",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha"}};
 const auto={ar:"اتركه فارغاً لاستخدام الوقت التلقائي",fr:"Laisser vide pour utiliser le calcul automatique",en:"Leave blank to use automatic calculation"};
 root.innerHTML=PRAYERS.filter(([,key])=>key!=="Sunrise").map(([name,key])=>'<label class="manual-prayer-row"><span data-prayer-key="'+key+'">'+(names[lang]?.[key]||name)+'</span><input type="time" data-manual-prayer="'+key+'" value="'+(manual[key]||"")+'" aria-label="'+(names[lang]?.[key]||name)+'"><small>'+auto[lang]+'</small></label>').join("");
 root.querySelectorAll("[data-manual-prayer]").forEach(input=>input.addEventListener("change",()=>{
  const values=getManualPrayerTimes(),key=input.dataset.manualPrayer;
  if(input.value)values[key]=input.value;else delete values[key];
  try{localStorage.setItem(manualPrayerStorageKey(),JSON.stringify(values))}catch{}
  if(state.times)renderPrayer(state.times);
  const status=$("#manualPrayerStatus");
  if(status)status.textContent=input.value?({ar:"تم حفظ التوقيت اليدوي لهذا اليوم وهذه المدينة.",fr:"Heure manuelle enregistrée pour aujourd’hui et cette ville.",en:"Manual time saved for today and this city."}[lang]):({ar:"تمت استعادة التوقيت التلقائي لهذه الصلاة.",fr:"Calcul automatique rétabli pour cette prière.",en:"Automatic time restored for this prayer."}[lang]);
 }));
}

function cleanTime(v){return (v||"").split(" ")[0]}
function minutes(v){const [h,m]=cleanTime(v).split(":").map(Number);return h*60+m}
function renderPrayer(data){
 data=applyManualPrayerTimes(data);state.times=data;const current=algeriaMinutesNow();
 let next=PRAYERS.filter(([n,k])=>k!=="Sunrise").find(([n,k])=>minutes(data.timings[k])>current);if(!next)next=["الفجر","Fajr"];
 const lang=document.documentElement.lang||"ar";
 const labels={
  ar:{Fajr:"الفجر",Sunrise:"الشروق",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء",next:"الصلاة القادمة",stop:"⏹ إيقاف الأذان"},
  fr:{Fajr:"Fajr",Sunrise:"Lever du soleil",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha",next:"Prochaine prière",stop:"⏹ Arrêter l’adhan"},
  en:{Fajr:"Fajr",Sunrise:"Sunrise",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha",next:"Next prayer",stop:"⏹ Stop adhan"}
 }[lang]||null;
 const t=labels||{Fajr:"Fajr",Sunrise:"Sunrise",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha",next:"Next prayer"};
 $("#nextPrayer").textContent=t.next+": "+t[next[1]]+" · "+cleanTime(data.timings[next[1]]);
 const symbols={Fajr:'🌅',Sunrise:'☀️',Dhuhr:'🌞',Asr:'🌤️',Maghrib:'🌇',Isha:'🌙'};
 $("#prayerGrid").innerHTML=PRAYERS.map(([name,key])=>{
  const active=key===next[1],prayerName=t[key]||name;
  return '<div class="prayer-item '+(active?"active":"")+'"><span class="prayer-icon" aria-hidden="true">'+symbols[key]+'</span><strong>'+prayerName+'</strong><span class="prayer-time">'+cleanTime(data.timings[key])+'</span><button class="stop-adhan-card" type="button" data-prayer-stop="'+key+'" '+(adhanAudio.paused||adhanPlayingPrayerKey!==key?"hidden":"")+'>'+t.stop+'</button></div>';
 }).join("");
 const prayerGrid=$("#prayerGrid");
 if(prayerGrid&&!prayerGrid.dataset.stopAdhanBound){prayerGrid.dataset.stopAdhanBound="1";prayerGrid.addEventListener("click",event=>{if(event.target.closest("[data-prayer-stop]"))stopAdhanNow()})}
 syncPrayerStopButtons();
 $("#prayerStrip").innerHTML=PRAYERS.map(([name,key])=>'<span class="'+(key===next[1]?"active":"")+'">'+(t[key]||name)+' '+cleanTime(data.timings[key])+'</span>').join("");
 $("#prayerNote").textContent="مواقيت "+(data.date?.readable||"اليوم")+" · طريقة الحساب: "+state.method+" · يرجى مطابقتها مع الرزنامة الرسمية المحلية.";updatePrayerDisplay()
}
async function downloadPrayerWeekOffline(){
 const status=$("#locationStatus"),button=$("#downloadPrayerWeek");
 if(button)button.disabled=true;
 try{
  const today=new Date(),months=[new Date(today.getFullYear(),today.getMonth(),1)];
  const end=new Date(today);end.setDate(end.getDate()+6);
  if(end.getMonth()!==today.getMonth())months.push(new Date(end.getFullYear(),end.getMonth(),1));
  const all=[];
  for(const month of months){
   const year=month.getFullYear(),m=month.getMonth()+1;
   let url;
   if(state.locationMode==="gps"){
    url=new URL("./api/prayer",location.href);
    url.searchParams.set("kind","calendar");url.searchParams.set("year",String(year));url.searchParams.set("month",String(m));url.searchParams.set("mode","gps");
    url.searchParams.set("latitude",state.lat);url.searchParams.set("longitude",state.lon);
   }else{
    url=new URL("./api/prayer",location.href);
    url.searchParams.set("kind","calendar");url.searchParams.set("year",String(year));url.searchParams.set("month",String(m));url.searchParams.set("mode","city");
    url.searchParams.set("city",state.cityLatin);url.searchParams.set("country",state.country||"Algeria");
   }
   url.searchParams.set("method",state.method);url.searchParams.set("school",state.school);
   const response=await fetch(url.toString(),{cache:"no-store"});
   if(!response.ok)throw Error("تعذر جلب تقويم المواقيت.");
   const json=await response.json();if(json.code!==200||!Array.isArray(json.data))throw Error("لم تصل بيانات التقويم.");
   all.push(...json.data);
  }
  const start=new Date(today);start.setHours(0,0,0,0);
  const saved={location:state.locationMode==="gps"?{mode:"gps",lat:state.lat,lon:state.lon}:{mode:"city",city:state.city,cityLatin:state.cityLatin},method:state.method,school:state.school,days:{}};
  for(const day of all){
   const parts=String(day.date?.gregorian?.date||"").split("-");
   if(parts.length!==3)continue;
   const key=parts[2]+"-"+parts[1]+"-"+parts[0];
   const date=new Date(Number(parts[2]),Number(parts[1])-1,Number(parts[0]));
   const delta=Math.floor((date-start)/86400000);
   if(delta>=0&&delta<7)saved.days[key]=day;
  }
  if(Object.keys(saved.days).length<6)throw Error("لم تكتمل بيانات الأيام السبعة.");
  localStorage.setItem("daleel-prayer-week-v1",JSON.stringify(saved));
  if(status)status.textContent="تم حفظ مواقيت الأيام السبعة القادمة لهذا الموقع على جهازك للاستعمال دون إنترنت.";
 }catch(e){if(status)status.textContent=e.message||"تعذر حفظ مواقيت الأسبوع. تحقق من الإنترنت ثم أعد المحاولة."}
 finally{if(button)button.disabled=false}
}
async function loadPrayer(){const grid=$("#prayerGrid");grid.innerHTML='<p class="muted">جارٍ تحميل المواقيت…</p>';const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const url=new URL("./api/prayer",location.href);url.searchParams.set("mode",state.locationMode);if(state.locationMode==="gps"){url.searchParams.set("latitude",state.lat);url.searchParams.set("longitude",state.lon)}else{url.searchParams.set("city",state.cityLatin);url.searchParams.set("country",state.country||"Algeria")}url.searchParams.set("method",state.method);url.searchParams.set("school",state.school);const r=await fetch(url,{signal:controller.signal,cache:"no-store"});if(!r.ok)throw Error("تعذر الاتصال بمصدر المواقيت");const j=await r.json();if(j.code!==200||!j.data?.timings)throw Error("لم تصل بيانات المواقيت");renderPrayer(j.data);try{localStorage.setItem("daleel-prayer-cache",JSON.stringify({date:new Date().toISOString().slice(0,10),data:j.data,city:state.city,mode:state.locationMode}))}catch{}}catch(e){const todayKey=(()=>{const d=new Date();return String(d.getFullYear())+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")})();const cached=(()=>{try{return JSON.parse(localStorage.getItem("daleel-prayer-cache")||"null")}catch{return null}})();const week=(()=>{try{return JSON.parse(localStorage.getItem("daleel-prayer-week-v1")||"null")}catch{return null}})();const weeklyData=week?.days?.[todayKey];if(weeklyData?.timings){renderPrayer(weeklyData);$("#prayerNote").textContent+=" · مواقيت محفوظة دون اتصال"}else if(cached?.date===new Date().toISOString().slice(0,10)&&cached.data?.timings){renderPrayer(cached.data);$("#prayerNote").textContent+=" · بيانات محفوظة دون اتصال"}else grid.innerHTML='<p class="muted">'+(e.name==="AbortError"?"انتهت مهلة تحميل المواقيت. تحقق من الإنترنت ثم اضغط تحديث.":'تعذر تحميل المواقيت لهذه المدينة حالياً. جرّب GPS أو مدينة أخرى.')+'</p>';$("#nextPrayer").textContent="المواقيت غير متاحة"}finally{clearTimeout(timer)}}
function applyGpsPosition(p){state.lat=p.coords.latitude;state.lon=p.coords.longitude;state.city="موقعي الحالي";state.locationMode="gps";const status=$("#locationStatus");if(status)status.textContent="تم تحديث موقعك بنجاح؛ جارٍ تحديث مواقيت الصلاة حسب إحداثيات GPS.";loadPrayer().then(()=>{if(status)status.textContent="تم تحديث الموقع ومواقيت الصلاة حسب مكانك الحالي. لن يتم تتبع موقعك في الخلفية."})}function locate(){const status=$("#locationStatus");if(!navigator.geolocation){if(status)status.textContent="الموقع الجغرافي غير مدعوم في هذا الجهاز.";return}if(status)status.textContent="جارٍ تحديد موقعك؛ يرجى السماح للمتصفح باستخدام GPS.";navigator.geolocation.getCurrentPosition(applyGpsPosition,error=>{if(status)status.textContent=error.code===1?"لم تسمح بإذن الموقع. يمكنك اختيار الولاية يدوياً.":"تعذر تحديد الموقع حالياً. تحقق من GPS والصلاحيات ثم أعد المحاولة.";},{enableHighAccuracy:true,timeout:15000,maximumAge:60000})}

const LOCAL_ARCHIVE=[
{title:"أركان الإسلام الخمسة",body:"شهادة أن لا إله إلا الله وأن محمداً رسول الله، وإقام الصلاة، وإيتاء الزكاة، وصوم رمضان، وحج البيت لمن استطاع إليه سبيلاً. المصدر: صحيح البخاري، كتاب الإيمان؛ وصحيح مسلم."},
{title:"المحافظة على الصلاة",body:"الصلاة عماد الدين، ويجب أداؤها في أوقاتها مع استكمال شروطها وأركانها. قال تعالى: ﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا﴾ [النساء: 103]."},
{title:"صفة الوضوء",body:"النية بالقلب، غسل الكفين، المضمضة والاستنشاق، غسل الوجه، غسل اليدين إلى المرفقين، مسح الرأس، وغسل القدمين إلى الكعبين. المصدر: صفة وضوء النبي ﷺ في صحيح البخاري وصحيح مسلم."},
{title:"أحكام التيمم",body:"يشرع التيمم عند فقد الماء أو تعذر استعماله لضرر معتبر. قال تعالى: ﴿فَتَيَمَّمُوا صَعِيدًا طَيِّبًا﴾ [النساء: 43]. تفاصيل الصفة ومبطلاته تُراجع في المذهب المعتمد."},
{title:"زكاة المال",body:"الأصل في زكاة الأموال النقدية بلوغ النصاب وحولان الحول، ومقدارها ربع العشر (2.5%) في الحالة المعتادة. تقدير النصاب يتغير بحسب قيمة الذهب أو الفضة والفتوى المعتمدة محلياً."},
{title:"مناسك الحج بإيجاز",body:"الإحرام، ثم أعمال يوم التروية وعرفة ومزدلفة، ورمي الجمار، والهدي لمن وجب عليه، والحلق أو التقصير، وطواف الإفاضة والسعي بحسب النسك. راجع دليل وزارة الحج والعمرة والديوان الوطني للحج والعمرة للتعليمات الموسمية."}
];
async function loadPublicArchive(){const box=$("#publicArchive");if(!box)return;try{const r=await fetch("./api/content",{headers:{"Accept":"application/json"}});if(!r.ok)throw Error();const j=await r.json();const items=j.items?.length?j.items:LOCAL_ARCHIVE;box.replaceChildren();const note=document.createElement("p");note.className="small-note";note.textContent=j.items?.length?"مواد منشورة من إدارة المنصة.":"مكتبة إرشادية أولية موثقة بمراجعها المختصرة؛ ستظهر المواد التي يعتمدها المشرف هنا عند نشرها.";box.append(note);items.forEach(item=>{const article=document.createElement("article");article.className="archive-item";const title=document.createElement("h3");title.textContent=item.title;const body=document.createElement("p");body.textContent=item.body;article.append(title,body);box.append(article)})}catch{box.replaceChildren();const note=document.createElement("p");note.textContent="تعذر الاتصال بالأرشيف المنشور؛ إليك المكتبة الإرشادية المحفوظة داخل التطبيق.";box.append(note);LOCAL_ARCHIVE.forEach(item=>{const article=document.createElement("article");article.className="archive-item";const title=document.createElement("h3"),body=document.createElement("p");title.textContent=item.title;body.textContent=item.body;article.append(title,body);box.append(article)})}}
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
  const backgrounds=Array.isArray(data.backgrounds)?data.backgrounds:(data.active?[data.active]:[]);
  backgrounds.forEach(item=>{if(["site","prayer","intro"].includes(item.target))mountMediaBackground(item.target,item)});
  const site=backgrounds.find(item=>item.target==="site");document.body.classList.toggle("media-bg-active",!!site);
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
   const activate=document.createElement("button");activate.type="button";activate.className="button primary small";const activeTargets=item.activeTargets||[];activate.textContent=activeTargets.length?"معتمدة: "+activeTargets.join("، "):"اعتماد كخلفية";
   activate.disabled=activeTargets.includes($("#mediaTarget").value);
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
 $("#mediaResetBackground")?.addEventListener("click",async()=>{if(!confirm("استعادة الخلفية الافتراضية للمنصة؟"))return;try{await mediaApi("media/reset",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});await loadActiveBackground();$("#adminMessage").textContent="تمت استعادة الخلفية الافتراضية."}catch(e){$("#adminMessage").textContent=e.message}});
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

const QURAN_RECITERS=[["ar.alafasy","مشاري راشد العفاسي"],["ar.abdurrahmaansudais","عبد الرحمن السديس"],["ar.mahermuaiqly","ماهر المعيقلي"],["ar.minshawi","محمد صديق المنشاوي"],["ar.abdulbasitmurattal","عبد الباسط عبد الصمد – مرتل"],["ar.abdulbasitmujawwad","عبد الباسط عبد الصمد – مجود"],["ar.husary","محمود خليل الحصري"],["ar.ghamdi","سعد الغامدي"],["ar.ahmedajamy","أحمد العجمي"],["ar.muhammadayyoub","محمد أيوب"],["ar.shaatree","أبو بكر الشاطري"],["ar.saoodshuraym","سعود الشريم"]];
function renderAudioLibrarySettings(){
 const host=$("#audioLibrarySettings");if(!host)return;const lang=(document.documentElement.lang||"ar").slice(0,2);
 const words={ar:{choose:"اختر المؤذّن",preview:"تجربة صوت المؤذّن",save:"تنزيل الأذان المختار",qrec:"قارئ القرآن للتنزيل",open:"فتح المصحف واختيار السورة",manage:"إدارة الملفات المحفوظة",adhan:"الأذان",quran:"مقاطع القرآن",clearA:"حذف الأذان المحفوظ",clearQ:"حذف القرآن المحفوظ",note:"ستُضاف صور المؤذنين عند توفر صور موثوقة ومسموح باستخدامها؛ لن نعرض صوراً غير مؤكدة."},fr:{choose:"Choisir le muezzin",preview:"Écouter l’adhan",save:"Télécharger l’adhan choisi",qrec:"Récitant du Coran",open:"Ouvrir le Coran et choisir une sourate",manage:"Gérer les fichiers enregistrés",adhan:"Adhan",quran:"Extraits du Coran",clearA:"Supprimer l’adhan",clearQ:"Supprimer le Coran",note:"Les portraits seront ajoutés lorsque des images fiables et autorisées seront disponibles."},en:{choose:"Choose the muezzin",preview:"Preview adhan",save:"Download selected adhan",qrec:"Quran reciter",open:"Open Quran and choose a surah",manage:"Manage saved files",adhan:"Adhan",quran:"Quran clips",clearA:"Delete saved adhan",clearQ:"Delete saved Quran",note:"Portraits will be added when reliable, permitted images are available."}};
 const t=words[lang]||words.ar;
 const voices=Object.entries(ADHAN_VOICES).map(([key,v])=>'<option value="'+key+'">'+(lang==="fr"?(v.labelFr||v.label):lang==="en"?(v.labelEn||v.label):v.label)+'</option>').join("");
 const reciters=QURAN_RECITERS.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join("");
 host.innerHTML='<div class="audio-library-grid"><label>'+t.choose+'<select id="adhanVoiceSelect">'+voices+'</select></label><div class="audio-reciter-avatar" aria-hidden="true">🎙️</div></div><p class="small-note">'+t.note+'</p><p id="adhanVoiceCredit" class="small-note"></p><div class="prayer-settings-actions"><button id="testAdhan" class="button outline" type="button">'+t.preview+'</button><button id="stopAdhanNow" class="button outline" type="button" hidden>⏹ إيقاف الأذان</button><button id="downloadAdhanOffline" class="button primary" type="button">⬇ '+t.save+'</button></div><p id="adhanStatus" class="small-note" role="status" aria-live="polite"></p><hr><label class="audio-reciter-label">'+t.qrec+'<select id="offlineQuranReciter">'+reciters+'</select></label><div class="prayer-settings-actions"><button id="openQuranForOffline" class="button outline" type="button">'+t.open+'</button></div><h4>'+t.manage+'</h4><p id="offlineAudioStatus" class="small-note" role="status" aria-live="polite">…</p><div class="prayer-settings-actions"><button id="clearAdhanOffline" class="button outline" type="button">'+t.clearA+'</button><button id="clearQuranOffline" class="button outline" type="button">'+t.clearQ+'</button></div>';
 const voiceSelect=$("#adhanVoiceSelect");voiceSelect.value=selectedAdhanVoice;$("#adhanVoiceCredit").textContent=ADHAN_VOICES[selectedAdhanVoice].credit;
 voiceSelect.addEventListener("change",e=>setAdhanVoice(e.target.value));
 $("#stopAdhanNow").addEventListener("click",stopAdhanNow);
 $("#testAdhan").addEventListener("click",async()=>{const status=$("#adhanStatus"),button=$("#testAdhan");if(!adhanAudio.paused){adhanAudio.pause();adhanAudio.currentTime=0;button.textContent=t.preview;status.textContent="تم إيقاف صوت الأذان.";return}button.disabled=true;status.textContent="جارٍ تحميل صوت الأذان…";try{adhanAudio.pause();adhanAudio.currentTime=0;await adhanAudio.play();button.textContent="إيقاف صوت الأذان";status.textContent="يعمل صوت الأذان الآن. اضغط الزر مرة أخرى لإيقافه."}catch(e){button.textContent="إعادة تجربة صوت الأذان";status.textContent="فشل التشغيل: تحقق من الاتصال وارفع صوت الوسائط ثم أعد المحاولة."}finally{button.disabled=false}});
 const reciterSelect=$("#offlineQuranReciter");reciterSelect.value=localStorage.getItem("daleel-quran-reciter")||"ar.alafasy";reciterSelect.addEventListener("change",e=>localStorage.setItem("daleel-quran-reciter",e.target.value));

 $("#downloadAdhanOffline").addEventListener("click",downloadSelectedAdhan);$("#openQuranForOffline").addEventListener("click",()=>openPanel("quran"));
 $("#clearAdhanOffline").addEventListener("click",async()=>{await caches.delete("daleel-adhan-audio-v1");if(adhanObjectUrl){URL.revokeObjectURL(adhanObjectUrl);adhanObjectUrl=null}await applyAdhanAudioSource(selectedAdhanVoice,false);refreshOfflineAudioStatus()});
 $("#clearQuranOffline").addEventListener("click",async()=>{await caches.delete("daleel-quran-audio-v1");Object.keys(localStorage).filter(k=>k.startsWith("daleel-quran-list-")).forEach(k=>localStorage.removeItem(k));refreshOfflineAudioStatus()});
 refreshOfflineAudioStatus();
}
async function refreshOfflineAudioStatus(){const out=$("#offlineAudioStatus");if(!out)return;try{const ac=await caches.open("daleel-adhan-audio-v1"),qc=await caches.open("daleel-quran-audio-v1");const [a,q]=await Promise.all([ac.keys(),qc.keys()]);out.textContent=(document.documentElement.lang==="ar"?"الأذان: ":"Adhan: ")+a.length+" · "+(document.documentElement.lang==="ar"?"مقاطع القرآن: ":"Quran clips: ")+q.length}catch{out.textContent="تعذر قراءة الملفات المحفوظة."}}
let quranAyahs=[],quranAudioIndex=0;
async function initQuranPanel(){const select=$("#surahSelect"),box=$("#surahText");if(!select||select.dataset.ready)return;try{const res=await fetch("https://api.alquran.cloud/v1/surah");const json=await res.json();if(json.code!==200)throw Error();select.innerHTML=json.data.map(s=>'<option value="'+s.number+'">'+s.number+' - '+s.name+' ('+s.englishName+')</option>').join("");select.dataset.ready="1";const savedReciter=localStorage.getItem("daleel-quran-reciter");if(savedReciter&&[...$("#quranReciter").options].some(o=>o.value===savedReciter))$("#quranReciter").value=savedReciter;$("#loadSurah").addEventListener("click",loadSurah);$("#playSurah").addEventListener("click",playQuranSurah);$("#pauseSurah").addEventListener("click",()=>$("#quranAudio").pause());$("#downloadSurah").addEventListener("click",downloadCurrentSurahOffline);$("#quranReciter").addEventListener("change",e=>{localStorage.setItem("daleel-quran-reciter",e.target.value);loadSurah()});$("#quranAudio").addEventListener("ended",()=>{quranAudioIndex++;playQuranAyah()});$("#quranAudio").addEventListener("timeupdate",updateQuranReadingProgress);$("#quranAudio").addEventListener("loadedmetadata",updateQuranReadingProgress);await loadSurah()}catch{select.innerHTML='<option value="">تعذر تحميل الفهرس</option>';box.textContent="تعذر الاتصال بمصدر القرآن. يمكنك فتح المصحف من الرابط الخارجي."}}
async function loadSurah(){const n=$("#surahSelect")?.value;if(!n)return;const box=$("#surahText"),status=$("#quranAudioStatus"),reciter=$("#quranReciter")?.value||"ar.alafasy";box.textContent="جارٍ تحميل السورة…";status.textContent="جارٍ تحميل نص السورة وروابط التلاوة…";$("#playSurah").disabled=true;try{const [textRes,audioRes]=await Promise.all([fetch("https://api.alquran.cloud/v1/surah/"+n+"/quran-uthmani"),fetch("https://api.alquran.cloud/v1/surah/"+n+"/"+encodeURIComponent(reciter))]);const [textData,audioData]=await Promise.all([textRes.json(),audioRes.json()]);if(textData.code!==200||audioData.code!==200)throw Error();quranAyahs=audioData.data.ayahs.map(a=>a.audio).filter(Boolean);quranAudioIndex=0;box.innerHTML='<h3>'+textData.data.name+'</h3>'+textData.data.ayahs.map((a,i)=>'<p class="ayah" data-quran-ayah-index="'+i+'">'+escapeHtml(a.text)+' <span class="ayah-number">۞ '+a.numberInSurah+'</span></p>').join("");$("#playSurah").disabled=!quranAyahs.length;$("#pauseSurah").disabled=!quranAyahs.length;$("#downloadSurah").disabled=!quranAyahs.length;status.textContent=quranAyahs.length+" آية جاهزة للاستماع · القارئ: "+$("#quranReciter").selectedOptions[0].textContent+" · يمكنك تنزيل السورة للاستماع دون إنترنت."; }catch{const saved=(()=>{try{return JSON.parse(localStorage.getItem("daleel-quran-list-"+reciter+"-"+n)||"null")}catch{return null}})();if(Array.isArray(saved)&&saved.length){try{const textRes=await fetch("https://api.alquran.cloud/v1/surah/"+n+"/quran-uthmani");const textData=await textRes.json();if(textData.code!==200)throw Error();quranAyahs=saved;quranAudioIndex=0;box.innerHTML="<h3>"+textData.data.name+"</h3>"+textData.data.ayahs.map(a=>"<p class=\"ayah\">"+escapeHtml(a.text)+" <span class=\"ayah-number\">۞ "+a.numberInSurah+"</span></p>").join("");$("#playSurah").disabled=false;$("#pauseSurah").disabled=false;$("#downloadSurah").disabled=false;status.textContent="نسخة محفوظة: يمكنك الاستماع إلى هذه السورة دون إنترنت · "+$("#quranReciter").selectedOptions[0].textContent;return}catch{}}box.textContent="تعذر تحميل السورة. اتصل بالإنترنت أول مرة أو افتح سورة سبق تنزيلها.";status.textContent="لا توجد نسخة محفوظة لهذه السورة والقارئ."}}
async function downloadCurrentSurahOffline(){
 const button=$("#downloadSurah"),status=$("#quranAudioStatus");
 if(!button||!quranAyahs.length)return;
 if(!("caches" in window)){status.textContent="التنزيل دون إنترنت غير مدعوم في هذا المتصفح.";return}
 button.disabled=true;const original=button.textContent;let saved=0;
 try{
  const cache=await caches.open("daleel-quran-audio-v1");
  localStorage.setItem("daleel-quran-list-"+($("#quranReciter")?.value||"ar.alafasy")+"-"+($("#surahSelect")?.value||""),JSON.stringify(quranAyahs));
  for(let i=0;i<quranAyahs.length;i++){
   const url=quranAyahs[i];
   const existing=await cache.match(url);
   if(!existing){const response=await fetch(url,{mode:"cors"});if(!response.ok)throw Error("HTTP "+response.status);await cache.put(url,response.clone())}
   saved++;status.textContent="جارٍ حفظ التلاوة على جهازك… "+saved+" / "+quranAyahs.length+" آية";
  }
  status.textContent="اكتمل تنزيل السورة ("+saved+" آية). يمكنك الاستماع إليها دون إنترنت من هذا الجهاز.";
  button.textContent="✓ تم تنزيل السورة";
 }catch(error){status.textContent="توقف التنزيل بعد "+saved+" آية. تحقق من المساحة والاتصال ثم أعد المحاولة."}
 finally{button.disabled=false;if(button.textContent===original)button.textContent=original}
}
function playQuranSurah(){if(!quranAyahs.length)return;quranAudioIndex=Math.max(0,quranAudioIndex);playQuranAyah()}
let quranObjectUrl=null;function updateQuranReadingProgress(){const audio=$("#quranAudio"),active=$("#surahText .ayah.ayah-reading-active");if(!audio||!active)return;const duration=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:0;const progress=duration?Math.min(1,Math.max(0,audio.currentTime/duration)):0;active.style.setProperty("--reading-progress",String(progress));}function highlightQuranAyah(index){document.querySelectorAll("#surahText .ayah").forEach((el,i)=>{el.classList.toggle("ayah-reading-active",i===index);if(i===index)el.style.setProperty("--reading-progress","0")});const active=$("#surahText .ayah[data-quran-ayah-index=\""+index+"\"]");active?.scrollIntoView({behavior:"smooth",block:"center"});}async function playQuranAyah(){const audio=$("#quranAudio");if(!audio||quranAudioIndex>=quranAyahs.length){$("#quranAudioStatus").textContent="اكتملت تلاوة السورة.";return}highlightQuranAyah(quranAudioIndex);const remote=quranAyahs[quranAudioIndex];let source=remote;try{const cache=await caches.open("daleel-quran-audio-v1"),saved=await cache.match(remote);if(saved){if(quranObjectUrl)URL.revokeObjectURL(quranObjectUrl);quranObjectUrl=URL.createObjectURL(await saved.blob());source=quranObjectUrl}}catch{}audio.src=source;audio.play().then(()=>{$("#quranAudioStatus").textContent="الاستماع إلى الآية "+(quranAudioIndex+1)+" من "+quranAyahs.length}).catch(()=>{$("#quranAudioStatus").textContent="تعذر تشغيل التلاوة. نزّل السورة أولاً للاستماع دون إنترنت."})}
function initTasbeeh(){let count=Number(localStorage.getItem("daleel-tasbeeh")||0);const out=$("#tasbeehCount");if(!out)return;out.textContent=count;$("#tasbeehTap").addEventListener("click",()=>{count++;out.textContent=count;localStorage.setItem("daleel-tasbeeh",count)});$("#tasbeehReset").addEventListener("click",()=>{count=0;out.textContent=count;localStorage.setItem("daleel-tasbeeh","0")})}
function renderIslamicOccasions(){
 const host=$("#islamicOccasionsList");if(!host)return;
 const events=[
  {m:1,d:1,t:"رأس السنة الهجرية",desc:"بداية العام الهجري الجديد."},
  {m:1,d:10,t:"يوم عاشوراء",desc:"يوم صيام مستحب، ويُستحب صيام التاسع معه."},
  {m:3,d:12,t:"ذكرى المولد النبوي",desc:"تاريخ يحييه كثير من المسلمين، مع وجود اختلاف في حكم الاحتفال به."},
  {m:7,d:27,t:"ذكرى الإسراء والمعراج",desc:"تُذكر بهذه المناسبة سيرة الإسراء والمعراج، مع التنبيه إلى اختلاف أهل العلم في تخصيص هذه الليلة."},
  {m:8,d:15,t:"ليلة النصف من شعبان",desc:"تذكير بالإكثار من الطاعة دون تخصيص عبادة لم تثبت."},
  {m:9,d:1,t:"أول شهر رمضان",desc:"بداية شهر الصيام، ويُثبت دخوله بالإعلان الرسمي."},
  {m:9,d:17,t:"ذكرى غزوة بدر",desc:"وقعت غزوة بدر في رمضان من السنة الثانية للهجرة."},
  {m:9,d:21,t:"العشر الأواخر من رمضان",desc:"الاجتهاد في العبادة وتحري ليلة القدر في الليالي الوترية."},
  {m:10,d:1,t:"عيد الفطر المبارك",desc:"فرحة إتمام الصيام وأداء زكاة الفطر."},
  {m:12,d:9,t:"يوم عرفة",desc:"من أفضل أيام السنة، ويُستحب لغير الحاج صيامه."},
  {m:12,d:10,t:"عيد الأضحى المبارك",desc:"يوم النحر، وتليه أيام التشريق."}
 ];
 const fmt=new Intl.DateTimeFormat("en-u-ca-islamic-nu-latn",{day:"numeric",month:"numeric",year:"numeric"});
 const greg=new Intl.DateTimeFormat("ar-DZ",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const hijri=new Intl.DateTimeFormat("ar-SA-u-ca-islamic-nu-latn",{day:"numeric",month:"long",year:"numeric"});
 const now=new Date();now.setHours(0,0,0,0);const found=[];
 for(let i=0;i<=390;i++){const date=new Date(now);date.setDate(now.getDate()+i);const p=Object.fromEntries(fmt.formatToParts(date).filter(x=>x.type!=="literal").map(x=>[x.type,Number(x.value)]));for(const e of events)if(p.month===e.m&&p.day===e.d)found.push({...e,date:new Date(date),hy:p.year});}
 if(!found.length){host.innerHTML="<p>تعذر حساب المناسبات حالياً. يرجى تحديث الصفحة.</p>";return}
 host.innerHTML=found.map(e=>'<article class="islamic-occasion-card"><div class="occasion-date"><strong>'+escapeHtml(greg.format(e.date))+'</strong><span>'+escapeHtml(hijri.format(e.date))+'</span></div><div class="occasion-info"><h4>'+escapeHtml(e.t)+'</h4><p>'+escapeHtml(e.desc)+'</p></div></article>').join("");
}
function openPanel(key){const item=panels[key];if(!item)return;const prayerParking=$("#prayerSettingsParking");const existingPrayerSettings=prayerParking?.querySelector(".adhan-quick-access")||$("#contentBody .adhan-quick-access");if(prayerParking&&existingPrayerSettings&&existingPrayerSettings.parentElement!==prayerParking)prayerParking.append(existingPrayerSettings);$("#contentTitle").textContent=item[0];$("#contentBody").innerHTML=item[1];if(key==="occasions")renderIslamicOccasions();if(key==="hajj"){const overlay=$("#hajjMediaOverlay"),open=$("#openHajjMedia"),close=$("#closeHajjMedia"),video=overlay?.querySelector("video");const hide=()=>{if(!overlay)return;overlay.hidden=true;video?.pause()};open?.addEventListener("click",()=>{overlay.hidden=false;close?.focus()});close?.addEventListener("click",hide);overlay?.addEventListener("click",e=>{if(e.target===overlay)hide()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&overlay&&!overlay.hidden)hide()},{once:false})}$("#contentPanel").hidden=false;if(key==="notifications"){renderAudioLibrarySettings();const notificationMethod=$("#notificationCalcMethod"),notificationSchool=$("#notificationSchoolSelect");if(notificationMethod){notificationMethod.value=String(state.method);notificationMethod.addEventListener("change",e=>{state.method=Number(e.target.value);localStorage.setItem("daleel-method",String(state.method));loadPrayer()})}if(notificationSchool){notificationSchool.value=String(state.school);notificationSchool.addEventListener("change",e=>{state.school=Number(e.target.value);localStorage.setItem("daleel-school",String(state.school));loadPrayer()})}const parking=document.getElementById("prayerSettingsParking");let mount=document.getElementById("prayerSettingsMount");if(!mount){const host=document.querySelector("#contentBody .settings-prayer-container");if(host){mount=document.createElement("div");mount.id="prayerSettingsMount";host.append(mount)}}if(mount&&parking){mount.replaceChildren(parking);parking.hidden=false;parking.style.cssText+=";display:block!important;visibility:visible!important;opacity:1!important;width:100%;height:auto;max-height:none;overflow:visible";const details=parking.querySelector(".adhan-quick-access");if(details){details.open=true;details.hidden=false;details.style.cssText+=";display:block!important;visibility:visible!important;opacity:1!important;width:100%;height:auto;max-height:none;overflow:visible"}parking.querySelectorAll(".adhan-quick-content, .notification-settings, .iqama-settings, .location-settings, .manual-prayer-settings").forEach(node=>{node.hidden=false;node.style.cssText+=";display:block!important;visibility:visible!important;opacity:1!important;height:auto;max-height:none;overflow:visible"});parking.querySelectorAll("details").forEach(node=>{node.open=true;node.hidden=false});mount.hidden=false;mount.style.cssText+=";display:block!important;visibility:visible!important;opacity:1!important;width:100%;height:auto;max-height:none;overflow:visible";renderManualPrayerControls();renderPrayerAlertSettings();if(!parking.querySelector("#prayerAlertRows")||!parking.querySelector("#manualPrayerRows")){console.error("Prayer settings controls are incomplete after mounting");} }else if(mount){mount.innerHTML='<p class="small-note">تعذر العثور على إعدادات الصلاة الأصلية.</p>';console.error("Prayer settings parking or mount missing",!!parking,!!mount)}}$("#contentPanel").scrollIntoView({behavior:"smooth",block:"start"});if(key==="robot"){
 const form=$("#religiousBotForm"),answer=$("#religiousBotAnswer"),question=$("#religiousBotQuestion"),submit=$("#religiousBotSubmit");
 const history=[];
 const addMessage=(role,text)=>{const item=document.createElement("article");item.className="religious-bot-message "+(role==="user"?"is-user":"is-assistant");const label=document.createElement("strong");label.className="religious-bot-speaker";label.textContent=role==="user"?"أنت":"المساعد الديني الذكي";const body=document.createElement("p");body.textContent=text;item.append(label,body);answer.append(item);answer.scrollTop=answer.scrollHeight;return body};
 form?.addEventListener("submit",async e=>{
  e.preventDefault();
  const q=question.value.trim();if(!q)return;
  if(q.length>1200){addMessage("assistant","يرجى اختصار السؤال إلى 1200 حرف.");return}
  question.value="";question.disabled=true;submit.disabled=true;
  addMessage("user",q);
  const pending=addMessage("assistant","جارٍ إعداد الإجابة…");
  try{
   const outgoing=[...history,{role:"user",content:q}].slice(-8);
   const response=await fetch("/api/ai/chat",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({messages:outgoing,language:document.documentElement.lang||"ar"})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"تعذر الاتصال بالمساعد حالياً. حاول مجدداً بعد قليل.");
   const reply=String(data.answer||"").trim();
   if(!reply)throw new Error("لم تصل إجابة من خدمة الذكاء الاصطناعي. حاول مرة أخرى.");
   pending.textContent=reply;
   history.push({role:"user",content:q},{role:"assistant",content:reply});
   if(history.length>12)history.splice(0,history.length-12);
  }catch(error){pending.textContent=error.message||"تعذر الحصول على إجابة. تحقق من الاتصال وحاول مجدداً."}
  finally{question.disabled=false;submit.disabled=false;question.focus();answer.scrollTop=answer.scrollHeight}
 });
 }if(key==="mosques"){const radius=()=>Number($("#mosqueRadius")?.value||5000),gps=$("#findMosques"),manual=$("#manualMosqueSearch"),status=$("#mosqueStatus");const run=async(lat,lon,button)=>{if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180){status.textContent="الإحداثيات غير صحيحة. تحقق من خط العرض والطول.";return}if(button)button.disabled=true;try{await findNearbyMosques(lat,lon,radius())}finally{if(button)button.disabled=false}};gps?.addEventListener("click",()=>{gps.disabled=true;status.textContent="جارٍ تحديد الموقع… تأكد من تشغيل GPS والسماح للموقع باستخدامه.";if(!navigator.geolocation){status.textContent="المتصفح لا يدعم GPS. استخدم البحث اليدوي.";gps.disabled=false;return}navigator.geolocation.getCurrentPosition(p=>{if($("#mosqueLat"))$("#mosqueLat").value=p.coords.latitude.toFixed(6);if($("#mosqueLon"))$("#mosqueLon").value=p.coords.longitude.toFixed(6);run(p.coords.latitude,p.coords.longitude,gps).finally(()=>gps.disabled=false)},e=>{status.textContent=e.code===1?"رفضت صلاحية الموقع. اسمح للموقع من إعدادات المتصفح أو استخدم الإحداثيات اليدوية.":e.code===2?"تعذر تحديد الموقع. شغّل GPS وأوقف وضع الطيران، ثم جرّب البحث اليدوي.":"انتهت مهلة GPS. جرّب مجدداً أو أدخل الإحداثيات يدوياً.";gps.disabled=false},{enableHighAccuracy:false,timeout:18000,maximumAge:120000})});manual?.addEventListener("click",()=>run(Number($("#mosqueLat")?.value),Number($("#mosqueLon")?.value),manual));}if(key==="hajj"){const places=[{name:"المسجد الحرام – مكة المكرمة",lat:21.4225,lon:39.8262},{name:"المسجد النبوي – المدينة المنورة",lat:24.4672,lon:39.6112},{name:"مسجد قباء – المدينة المنورة",lat:24.4395,lon:39.6173},{name:"مسجد القبلتين – المدينة المنورة",lat:24.4844,lon:39.5780},{name:"جبل أحد – المدينة المنورة",lat:24.5010,lon:39.6110},{name:"مسجد التنعيم – مكة المكرمة",lat:21.4790,lon:39.8050}];const status=$("#ritualGpsStatus"),out=$("#ritualGpsResults");const km=(a,b,c,d)=>{const r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,z=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 6371*2*Math.atan2(Math.sqrt(z),Math.sqrt(1-z))};$("#ritualGps")?.addEventListener("click",()=>{if(!navigator.geolocation){status.textContent="المتصفح لا يدعم GPS.";return}status.textContent="جارٍ تحديد موقعك…";out.replaceChildren();navigator.geolocation.getCurrentPosition(pos=>{const lat=pos.coords.latitude,lon=pos.coords.longitude;status.textContent="تم تحديد موقعك. رُتبت الوجهات حسب المسافة التقريبية.";places.map(p=>({...p,d:km(lat,lon,p.lat,p.lon)})).sort((x,y)=>x.d-y.d).forEach(p=>{const card=document.createElement("div");card.className="ritual-gps-card";const title=document.createElement("strong");title.textContent=p.name;const dist=document.createElement("span");dist.textContent=" · "+p.d.toFixed(1)+" كم";const link=document.createElement("a");link.className="button outline";link.href="https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(lat+","+lon)+"&destination="+encodeURIComponent(p.lat+","+p.lon);link.target="_blank";link.rel="noopener";link.textContent="الاتجاهات";card.append(title,dist,document.createElement("br"),link);out.append(card)})},e=>{status.textContent=e.code===1?"لم تسمح بالموقع. اسمح للمتصفح باستخدام GPS ثم أعد المحاولة.":e.code===2?"تعذر تحديد موقعك. شغّل GPS وحاول مجدداً.":"انتهت مهلة تحديد الموقع؛ أعد المحاولة."},{enableHighAccuracy:true,timeout:25000,maximumAge:30000})});$("[data-nearby]").forEach(b=>b.addEventListener("click",()=>{window.open("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(b.dataset.nearby+" near me"),"_blank")}))}if(key==="quran")initQuranPanel();if(key==="adhkar")initTasbeeh();if(key==="archive")loadPublicArchive();if(key==="zakat")$("#zakatCalc")?.addEventListener("click",()=>{const amount=Number($("#zakatAmount").value),nisab=Number($("#zakatNisab").value);$("#zakatResult").textContent=amount>0&&nisab>0?(amount>=nisab?"الزكاة التقديرية: "+(amount*.025).toFixed(2):"لم يبلغ المال النصاب المُدخل."):"أدخل القيمتين بشكل صحيح."});if(key==="notifications"){const voiceSelect=$("#adhanVoiceSelect");if(voiceSelect){voiceSelect.value=selectedAdhanVoice;const credit=$("#adhanVoiceCredit");if(credit)credit.textContent=ADHAN_VOICES[selectedAdhanVoice].credit;voiceSelect.addEventListener("change",e=>setAdhanVoice(e.target.value))}$("#testAdhan")?.addEventListener("click",async()=>{const status=$("#adhanStatus"),button=$("#testAdhan");if(!adhanAudio.paused){adhanAudio.pause();adhanAudio.currentTime=0;button.textContent="تجربة صوت الأذان";status.textContent="تم إيقاف صوت الأذان.";return}button.disabled=true;status.textContent="جارٍ تحميل صوت الأذان…";try{adhanAudio.pause();adhanAudio.currentTime=0;await adhanAudio.play();button.textContent="إيقاف صوت الأذان";status.textContent="يعمل صوت الأذان الآن. اضغط الزر مرة أخرى لإيقافه.";}catch(e){button.textContent="إعادة تجربة صوت الأذان";status.textContent="فشل التشغيل: تحقق من الإنترنت، وأوقف وضع الصامت وارفع صوت الوسائط، ثم أعد المحاولة.";}finally{button.disabled=false}});$("#downloadAdhanOffline")?.addEventListener("click",downloadSelectedAdhan);const toggle=$("#adhanEnabled");toggle.checked=adhanEnabled;toggle.addEventListener("change",async()=>{adhanEnabled=toggle.checked;localStorage.setItem("daleel-adhan",adhanEnabled?"1":"0");syncNativePrayerSchedule();const status=$("#adhanStatus");if(!adhanEnabled){adhanAudio.pause();adhanAudio.currentTime=0;if(status)status.textContent="تم إيقاف الأذان التلقائي."}else{if(status)status.textContent="جارٍ تهيئة صوت الأذان…";try{await adhanAudio.play();adhanAudio.pause();adhanAudio.currentTime=0;if(status)status.textContent="تم تفعيل الأذان وتهيئة الصوت. اترك المنصة مفتوحة للسماح بالتنبيه عند المواقيت."}catch(e){if(status)status.textContent="تم تفعيل التنبيه، لكن اضغط تجربة صوت الأذان مرة واحدة للسماح للمتصفح بالصوت."}}})}if(key==="settings"){const method=$("#calcMethod"),school=$("#schoolSelect");if(method){method.value=String(state.method);method.addEventListener("change",e=>{state.method=Number(e.target.value);localStorage.setItem("daleel-method",state.method);loadPrayer()})}if(school){school.value=String(state.school);school.addEventListener("change",e=>{state.school=Number(e.target.value);localStorage.setItem("daleel-school",state.school);loadPrayer()})}}if(key==="qibla"){let qiblaBearing=0,deviceHeading=null;const bearingOut=$("#qiblaBearing"),result=$("#qiblaResult"),needle=$("#qiblaNeedle"),compass=$("#qiblaCompass");const updateNeedle=()=>{if(needle)needle.style.transform="rotate("+(qiblaBearing-(deviceHeading||0))+"deg)";if(bearingOut)bearingOut.textContent="اتجاه القبلة: "+Math.round(qiblaBearing)+"° من الشمال"+(deviceHeading===null?" · الاتجاه الحسابي":" · البوصلة مفعّلة")};const orientation=e=>{let heading=Number.isFinite(e.webkitCompassHeading)?e.webkitCompassHeading:e.absolute&&Number.isFinite(e.alpha)?(360-e.alpha)%360:null;if(heading!==null){deviceHeading=heading;updateNeedle()}};const startCompass=async()=>{try{if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"){const permission=await DeviceOrientationEvent.requestPermission();if(permission!=="granted")throw Error("لم تمنح إذن البوصلة")}window.addEventListener("deviceorientationabsolute",orientation,true);window.addEventListener("deviceorientation",orientation,true);result.textContent="تم طلب مستشعر الاتجاه. حرّك الهاتف بشكل مسطح وابتعد عن المعادن."; }catch(e){result.textContent=e.message||"البوصلة غير مدعومة؛ سيبقى الاتجاه الحسابي ظاهراً."}};$("#qiblaLocate")?.addEventListener("click",()=>{if(!navigator.geolocation){result.textContent="المتصفح لا يدعم تحديد الموقع.";return}result.textContent="جارٍ تحديد موقعك…";navigator.geolocation.getCurrentPosition(async p=>{const lat=p.coords.latitude*Math.PI/180,lon=p.coords.longitude*Math.PI/180,kLat=21.4225*Math.PI/180,kLon=39.8262*Math.PI/180,y=Math.sin(kLon-lon),x=Math.cos(lat)*Math.tan(kLat)-Math.sin(lat)*Math.cos(kLon-lon);qiblaBearing=(Math.atan2(y,x)*180/Math.PI+360)%360;updateNeedle();await startCompass();},e=>{result.textContent=e.code===1?"اسمح للموقع باستخدام GPS لتحديد القبلة.":"تعذر تحديد موقعك؛ تحقق من GPS وحاول مجدداً."},{enableHighAccuracy:true,timeout:15000,maximumAge:60000})})}}
window.openPanel=openPanel;
window.daleelPanels=panels;

function initIntro(){
 const intro=$("#intro"),video=$("#introVideo"),skip=$("#introSkip"),sound=$("#introSound");
 if(!intro)return;
 let finished=false;
 const close=()=>{if(finished)return;finished=true;video?.pause();intro.classList.add("done");setTimeout(()=>intro.remove(),800)};
 skip?.addEventListener("click",close);
 if(!video){if(sound)sound.hidden=true;return}
 video.muted=true;video.defaultMuted=true;video.volume=0;video.playsInline=true;video.preload="auto";
 ["muted","playsinline","webkit-playsinline","autoplay"].forEach(a=>video.setAttribute(a,""));
 if(sound)sound.hidden=true;
 video.addEventListener("ended",close,{once:true});
 video.addEventListener("error",()=>{intro.classList.add("intro-video-error");const status=$("#introVideoStatus");if(status)status.textContent="تعذر تحميل فيديو الافتتاحية. تحقق من الاتصال ثم أعد المحاولة."},{once:true});
 const start=async()=>{
  if(finished||!document.body.contains(intro))return;
  try{
   if(video.readyState===0)video.load();
   await video.play();
   intro.classList.remove("intro-video-tap-required");
  }catch(error){
   intro.classList.add("intro-video-tap-required");
   const status=$("#introVideoStatus");if(status)status.textContent="اضغط على الفيديو لبدء الافتتاحية.";
  }
 };
 video.addEventListener("canplay",start,{once:true});
 video.addEventListener("loadeddata",start,{once:true});
 intro.addEventListener("click",event=>{if(event.target.closest("button"))return;if(video.paused)start()});
 if(video.readyState>=2)start();else video.load();
}
function populateWilayas(){const select=$("#city");select.innerHTML=WILAYAS.map(w=>'<option value="'+w[0]+'" '+(w[0]==="25"?"selected":"")+'>('+w[0]+') '+w[1]+'</option>').join("");}
function initDaily(){const checks=$$(".daily-check");checks.forEach((c,i)=>{const key="daleel-daily-active-"+i;c.checked=localStorage.getItem(key)==="1";c.addEventListener("change",()=>{localStorage.setItem(key,c.checked?"1":"0");c.closest("label")?.classList.toggle("daily-done",c.checked);progress()});c.closest("label")?.classList.toggle("daily-done",c.checked)});function progress(){const done=checks.filter(c=>c.checked).length;const out=$("#dailyProgress");if(out)out.textContent=done+" / "+checks.length}progress()}
function initInstall(){const top=$("#installBtn"),dock=$("#dockInstall");const setLabel=()=>{const l=document.documentElement.lang||"ar";if(top)top.textContent=l==="fr"?"⬇ Installer l’application":l==="en"?"⬇ Install app":"⬇ تثبيت التطبيق"};window.addEventListener("appinstalled",()=>{if(top){top.textContent=document.documentElement.lang==="fr"?"Application installée":document.documentElement.lang==="en"?"App installed":"تم تثبيت التطبيق";top.disabled=true}});async function install(){if((window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone){alert(document.documentElement.lang==="fr"?"L’application est déjà installée.":document.documentElement.lang==="en"?"The app is already installed.":"التطبيق مثبت بالفعل على هذا الجهاز.");return}if(daleelInstallPrompt){const prompt=daleelInstallPrompt;daleelInstallPrompt=null;try{await prompt.prompt();const choice=await prompt.userChoice;if(choice?.outcome==="accepted"&&top)top.disabled=true;else if(top)top.disabled=false}catch(error){console.warn("Install prompt failed",error);showManual()}return}showManual()}function showManual(){const l=document.documentElement.lang||"ar";const msg=l==="fr"?"Pour installer : ouvrez ce lien dans Google Chrome, appuyez sur ⋮ puis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Pour le fichier APK Android, utilisez le lien « Télécharger APK » dans l’en-tête.":l==="en"?"To install: open this site in Google Chrome, tap ⋮, then choose “Install app” or “Add to Home screen”. For the Android APK file, use “Download APK” in the header.":"للتثبيت: افتح المنصة في Google Chrome، اضغط ⋮ ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». لتنزيل ملف APK الخاص بأندرويد، اضغط «تنزيل APK» في أعلى الصفحة.";alert(msg)}if(top)top.addEventListener("click",install);if(dock)dock.addEventListener("click",install);setLabel()}
let prayerLoadDate=new Date().toDateString();
document.addEventListener("visibilitychange",()=>{if(!document.hidden){const today=new Date().toDateString();if(today!==prayerLoadDate){prayerLoadDate=today;loadPrayer()}}});
document.addEventListener("DOMContentLoaded",()=>{initAdmin();state.method=Number(localStorage.getItem("daleel-method")||19);state.school=Number(localStorage.getItem("daleel-school")||0);updateClock();setInterval(updateClock,1000);const native=nativePrayerPlugin();if(native?.cancelAll)native.cancelAll().catch(()=>{});const parentDuaModal=$("#parentDuaModal"),parentDuaVideo=$("#parentDuaVideo");
 const openParentDua=()=>{if(!parentDuaModal)return;parentDuaModal.hidden=false;if(parentDuaVideo){parentDuaVideo.load();parentDuaVideo.play().catch(error=>{console.warn("Parent dua video playback was blocked or unavailable:",error);});}$("#closeParentDua")?.focus()};
 const closeParentDua=()=>{if(!parentDuaModal)return;parentDuaModal.hidden=true;if(parentDuaVideo){parentDuaVideo.pause();parentDuaVideo.currentTime=0}};
 $("#openParentDua")?.addEventListener("click",openParentDua);$("#parentDuaPreview")?.addEventListener("click",openParentDua);
 $("#closeParentDua")?.addEventListener("click",closeParentDua);
 parentDuaModal?.addEventListener("click",e=>{if(e.target===parentDuaModal)closeParentDua()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&parentDuaModal&&!parentDuaModal.hidden)closeParentDua()});
 $("[data-panel]").forEach(b=>b.addEventListener("click",()=>openPanel(b.dataset.panel)));$("#closePanel").addEventListener("click",()=>$("#contentPanel").hidden=true);$("#dockHome").addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));initDaily();initInstall();initIntro();loadActiveBackground();loadPrayer();const requestedPanel=new URLSearchParams(location.search).get("panel");if(requestedPanel&&panels[requestedPanel])openPanel(requestedPanel);if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js?v=47").catch(()=>{}))});

/* Real UI language switch: translate visible and dynamically-created text nodes. */
(()=> {
 const dict={"إسكات الأذان عند قلب الهاتف على الشاشة":"Mute the adhan when the phone is turned face down","في تطبيق Android، يؤدي وضع الهاتف على وجهه إلى إيقاف الأذان الجاري فقط؛ تبقى مواعيد الصلوات التالية مجدولة.":"In the Android app, turning the phone face down stops only the current adhan; upcoming prayer alerts remain scheduled.","🔊 الأذان — اختر صوت المؤذن":"🔊 Adhan — choose the muezzin","إظهار / إغلاق":"Show / Hide","صوت الأذان":"Adhan voice","قائمة أصوات الأذان":"Adhan voice list","اختر صوت الأذان":"Choose the adhan voice","أذان كلاسيكي · أداء مستقل":"Classic Adhan · independent recording","أذان المسجد النبوي · المدينة المنورة":"Adhan from the Prophet’s Mosque · Madinah","أذان بصوت مؤذن · أداء مستقل":"Adhan by a muezzin · independent recording","نداء الأذان · تسجيل قصير":"Short call to prayer","الشيخ علي أحمد ملا · مؤذن الحرم المكي":"Sheikh Ali Ahmed Mulla · Muezzin of the Grand Mosque","فاروق عبدالرحمن حضراوي · الحرم المكي":"Faruq Abdul Rahman Hadrawe · Grand Mosque, Makkah","محمد خليل رمل · الحرم المكي":"Muhammad Khaleel Raml · Grand Mosque, Makkah","ناصر القطامي · السعودية":"Nasser Al-Qatami · Saudi Arabia","ناجي قزاز · المسجد الأقصى":"Najee Qazaz · Al-Aqsa Mosque","مشاري راشد العفاسي · الكويت":"Mishary Rashid Alafasy · Kuwait","ياسر الدوسري · السعودية":"Yasser Al-Dosari · Saudi Arabia","أذان الفجر · الجزائر":"Fajr Adhan · Algeria","▶ تجربة الصوت":"▶ Test adhan","▶ تجربة صوت الأذان":"▶ Test adhan","تفعيل الأذان":"Enable adhan","تفعيل الأذان عند دخول وقت الصلاة (نزّل التسجيل أولاً للاستماع إليه دون إنترنت؛ يجب أن تبقى المنصة مفتوحة)":"Enable adhan at prayer time (download the recording first for offline listening; keep the platform open)","اختر الصوت ثم جرّبه. يُحفظ اختيارك تلقائياً.":"Choose a voice and test it. Your selection is saved automatically.","اختر من التسجيلات المتاحة، ثم اضغط تجربة صوت الأذان للاستماع قبل اعتماد اختيارك.":"Choose from the available recordings, then test the adhan before setting it as your alert.","دليلك الديني":"Your Religious Guide","صدقة جارية عن والدينا رحمهما الله":"Ongoing charity in memory of our parents, may Allah have mercy on them","بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيم":"In the name of Allah, the Most Compassionate, the Most Merciful","نورٌ يهدي، وعلمٌ ينفع، وأجرٌ يبقى":"A light that guides, knowledge that benefits, and a lasting reward","تشغيل الصوت":"Enable sound","الدخول إلى المنصة":"Enter the platform","الجمعية الوطنية لمتقاعدي سوناطراك":"National Association of Sonatrach Retirees","تثبيت وتنزيل التطبيق":"Install and download the app","تثبيت التطبيق":"Install app","⬇ تثبيت التطبيق":"⬇ Install app","📍 تحديث الموقع ومواقيت الصلاة عند الحاجة":"📍 Update location and prayer times when needed","افتح هذه الخانة عند الانتقال إلى مدينة أخرى. حدّد موقعك عبر GPS لتحديث مواقيت الصلاة تلقائياً حسب مكانك الحالي، أو اختر الولاية يدوياً. لا يُطلب موقعك إلا عند الضغط على الزر.":"Open this section when you move to another city. Use GPS to update prayer times for your current location, or select a wilaya manually. Your location is requested only when you press the button.","الولاية / المدينة":"Wilaya / City","تحديث المواقيت":"Refresh prayer times","الموقع مضبوط على المدينة المختارة. اضغط «تحديد موقعي» لاستخدام GPS.":"Location is set to the selected city. Press “Locate me” to use GPS.","تم تحديث موقعك بنجاح؛ جارٍ تحديث مواقيت الصلاة حسب إحداثيات GPS.":"Your location was updated. Prayer times are being refreshed using your GPS coordinates.","تم تحديث الموقع ومواقيت الصلاة حسب مكانك الحالي. لن يتم تتبع موقعك في الخلفية.":"Location and prayer times have been updated. Your location will not be tracked in the background.","جارٍ تحديد موقعك؛ يرجى السماح للمتصفح باستخدام GPS.":"Finding your location; please allow the browser to use GPS.","لم تسمح بإذن الموقع. يمكنك اختيار الولاية يدوياً.":"Location permission was denied. You can select a wilaya manually.","تعذر تحديد الموقع حالياً. تحقق من GPS والصلاحيات ثم أعد المحاولة.":"Unable to determine your location. Check GPS and permissions, then try again.","الموقع الجغرافي غير مدعوم في هذا الجهاز.":"Geolocation is not supported on this device.","إضافة إلى الشاشة الرئيسية أو تثبيت التطبيق.":"Add to Home screen or install the app.","مرحباً بكم في":"Welcome to","رفيقك اليومي للعبادة والمعرفة والذكر.":"Your daily companion for worship, knowledge, and remembrance.","مؤسس المنصة: علاوة العيد فيصل":"Platform founder: Allaoua Laid Faisal","صدقة جارية على روح الوالدين":"Ongoing charity in memory of our parents","التوقيت المحلي":"Local time","اليوم":"Today","على موعد مع الصلاة":"Next prayer","مواقيت الصلاة":"Prayer times","جارٍ تحديد الصلاة القادمة…":"Finding the next prayer…","المدينة":"City","تحديد موقعي":"Locate me","تحديث":"Refresh","جارٍ تحميل مواقيت الصلاة…":"Loading prayer times…","القرآن الكريم":"The Holy Quran","قراءة واستماع":"Read and listen","الأذكار":"Dhikr","أذكار الصباح والمساء":"Morning and evening adhkar","القبلة":"Qibla","اتجاه الكعبة":"Direction of the Kaaba","مسجدي القريب":"Nearby mosques","تحديد المسجد عبر GPS":"Find mosques using GPS","الحديث النبوي":"Prophetic Hadith","أحاديث مختارة":"Selected hadiths","الوضوء والصلاة":"Ablution and prayer","تعليم عملي خطوة بخطوة":"Step-by-step practical guide","التيمم":"Tayammum","الأحكام والصفة الصحيحة":"Rules and correct method","مناسك الحج والعمرة":"Hajj and Umrah rites","الدليل خطوة بخطوة":"Step-by-step guide","أدعية متنوعة":"Various supplications","أدعية مأثورة":"Authentic supplications","فقه يومي":"Daily Islamic jurisprudence","تعلم العبادات":"Learn acts of worship","المناسبات":"Islamic occasions","التقويم الهجري":"Hijri calendar","حاسبة الزكاة":"Zakat calculator","حساب تقديري":"Estimate","الصيام":"Fasting","أحكام وتذكير":"Rules and reminders","دعاء السفر":"Travel supplication","الأرشيف":"Archive","المكتبة الدينية":"Islamic library","الإعدادات":"Settings","الأذان والمظهر والموقع":"Adhan, appearance, and location","إذاعة القرآن الكريم السعودية":"Saudi Quran Radio","بث مباشر · اضغط تشغيل للاستماع":"Live stream · Press play to listen","متصفحك لا يدعم مشغل البث المباشر.":"Your browser does not support live audio playback.","اضغط زر التشغيل. قد يستغرق الاتصال بالبث بضع ثوانٍ.":"Press play. Connecting to the stream may take a few seconds.","فتح البث عبر منصة الإذاعات السعودية الرسمية":"Open the stream on the official Saudi radio platform","الخدمة":"Service","إغلاق":"Close","خطوة كل يوم":"A step every day","وردك اليومي":"Your daily routine","أذكار الصباح":"Morning adhkar","قراءة القرآن الكريم":"Read the Quran","أذكار المساء":"Evening adhkar","الصلاة على النبي ﷺ":"Send blessings upon the Prophet ﷺ","إدارة المنصة":"Platform administration","إنشاء حساب المشرف الأول":"Create the first administrator account","دخول المشرف":"Administrator login","البريد الإلكتروني":"Email address","كلمة المرور":"Password","تسجيل الدخول":"Log in","تسجيل الخروج":"Log out","العنوان":"Title","النص":"Text","الحالة":"Status","منشور":"Published","مسودة":"Draft","حفظ المحتوى":"Save content","إدارة خلفية المنصة والصور والفيديوهات":"Manage platform backgrounds, images, and videos","اختر ملفاً من هاتفك، عاينه، ثم ارفعه وحدد أين تريد عرضه.":"Choose a file from your phone, preview it, upload it, and select where it appears.","لا يستطيع الزوار رفع الملفات أو تغيير الخلفية.":"Visitors cannot upload files or change the background.","اختيار صورة أو فيديو":"Choose an image or video","ستظهر المعاينة هنا بعد اختيار الملف.":"A preview will appear here after you choose a file.","مكان العرض":"Display location","خلفية المنصة كاملة":"Entire platform background","قسم مواقيت الصلاة":"Prayer times section","الشاشة الافتتاحية":"Intro screen","المعرض فقط دون تغيير الخلفية":"Gallery only, without changing the background","رفع الملف إلى المنصة":"Upload file to platform","الملفات المرفوعة":"Uploaded files","تحديث القائمة":"Refresh list","استعادة الخلفية الافتراضية":"Restore default background","جارٍ تحميل الملفات…":"Loading files…","الصور: JPEG وPNG وWebP وAVIF. الفيديوهات: MP4 وWebM. الحد الأقصى للصورة 15 ميغابايت وللفيديو 120 ميغابايت.":"Images: JPEG, PNG, WebP, AVIF. Videos: MP4, WebM. Maximum size: 15 MB per image and 120 MB per video.","نسأل الله القبول والنفع.":"May Allah accept this work and make it beneficial.","الرئيسية":"Home","سبح":"Tasbih","من":"De","إلى":"À","اختر":"Choisir","بحث":"Search","حفظ":"Save","إلغاء":"Cancel","تشغيل":"Play","إيقاف":"Stop","إيقاف مؤقت":"Pause","تحميل":"Loading","جارٍ التحميل…":"Loading…","تعذر":"Unable to","نجاح":"Success","خطأ":"Error","⬇ تنزيل السورة دون إنترنت":"⬇ Download surah offline","✓ تم تنزيل السورة":"✓ Surah downloaded","جارٍ حفظ التلاوة على جهازك…":"Saving recitation to your device…","اكتمل تنزيل السورة (":"Surah download complete ("," آية). يمكنك الاستماع إليها دون إنترنت من هذا الجهاز.":" verses). You can listen offline on this device.","توقف التنزيل بعد ":"Download stopped after "," آية. تحقق من المساحة والاتصال ثم أعد المحاولة.":" verses. Check storage and connection, then try again.","⬇ تنزيل الأذان دون إنترنت":"⬇ Download adhan offline","تم حفظ ":"Saved "," على هذا الجهاز. يمكن تشغيله دون إنترنت ما دام التطبيق مثبتاً وملفات الموقع محفوظة.":" on this device. It can play offline while the app and site files remain installed.","تعذر تنزيل الأذان. تحقق من الاتصال والمساحة ثم أعد المحاولة.":"Could not download the adhan. Check your connection and storage, then try again.","نزّل التسجيل أولاً للاستماع إليه دون إنترنت؛ يجب أن تبقى المنصة مفتوحة":"Download the recording first for offline listening; keep the platform open","⬇ تثبيت التطبيق":"⬇ Install app","من قائمة المتصفح اختر: إضافة إلى الشاشة الرئيسية أو تثبيت التطبيق.":"From your browser menu, choose Add to Home screen or Install app."};
 const frDict={"إسكات الأذان عند قلب الهاتف على الشاشة":"Couper l’adhan lorsque le téléphone est retourné écran vers le bas","في تطبيق Android، يؤدي وضع الهاتف على وجهه إلى إيقاف الأذان الجاري فقط؛ تبقى مواعيد الصلوات التالية مجدولة.":"Dans l’application Android, retourner le téléphone écran vers le bas arrête uniquement l’adhan en cours ; les prochaines alertes restent programmées.","🔊 الأذان — اختر صوت المؤذن":"🔊 Adhan — choisir le muezzin","إظهار / إغلاق":"Afficher / Masquer","صوت الأذان":"Voix de l’adhan","قائمة أصوات الأذان":"Liste des voix de l’adhan","اختر صوت الأذان":"Choisir la voix de l’adhan","أذان كلاسيكي · أداء مستقل":"Adhan classique · enregistrement indépendant","أذان المسجد النبوي · المدينة المنورة":"Adhan de la Mosquée du Prophète · Médine","أذان بصوت مؤذن · أداء مستقل":"Adhan par un muezzin · enregistrement indépendant","نداء الأذان · تسجيل قصير":"Appel à la prière · enregistrement court","الشيخ علي أحمد ملا · مؤذن الحرم المكي":"Cheikh Ali Ahmed Mulla · muezzin du Haram de La Mecque","فاروق عبدالرحمن حضراوي · الحرم المكي":"Faruq Abdul Rahman Hadrawe · Haram de La Mecque","محمد خليل رمل · الحرم المكي":"Muhammad Khaleel Raml · Haram de La Mecque","ناصر القطامي · السعودية":"Nasser Al-Qatami · Arabie saoudite","ناجي قزاز · المسجد الأقصى":"Najee Qazaz · Mosquée Al-Aqsa","مشاري راشد العفاسي · الكويت":"Mishary Rashid Alafasy · Koweït","ياسر الدوسري · السعودية":"Yasser Al-Dosari · Arabie saoudite","أذان الفجر · الجزائر":"Adhan du Fajr · Algérie","▶ تجربة الصوت":"▶ Tester l’adhan","▶ تجربة صوت الأذان":"▶ Tester l’adhan","تفعيل الأذان":"Activer l’adhan","تفعيل الأذان عند دخول وقت الصلاة (نزّل التسجيل أولاً للاستماع إليه دون إنترنت؛ يجب أن تبقى المنصة مفتوحة)":"Activer l’adhan à l’heure de la prière (téléchargez d’abord l’enregistrement pour l’écoute hors ligne ; gardez la plateforme ouverte)","اختر الصوت ثم جرّبه. يُحفظ اختيارك تلقائياً.":"Choisissez une voix et testez-la. Votre choix est enregistré automatiquement.","اختر من التسجيلات المتاحة، ثم اضغط تجربة صوت الأذان للاستماع قبل اعتماد اختيارك.":"Choisissez un enregistrement, puis testez l’adhan avant de le définir comme alerte.",
 "دليلك الديني":"Votre guide religieux","صدقة جارية عن والدينا رحمهما الله":"Une aumône continue à la mémoire de nos parents, qu’Allah leur fasse miséricorde","بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيم":"Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux","نورٌ يهدي، وعلمٌ ينفع، وأجرٌ يبقى":"Une lumière qui guide, un savoir utile et une récompense durable","تشغيل الصوت":"Activer le son","الدخول إلى المنصة":"Accéder à la plateforme","الجمعية الوطنية لمتقاعدي سوناطراك":"Association nationale des retraités de Sonatrach","تثبيت وتنزيل التطبيق":"Installer l’application","تثبيت التطبيق":"Installer l’application","⬇ تثبيت التطبيق":"⬇ Installer l’application","📍 تحديث الموقع ومواقيت الصلاة عند الحاجة":"📍 Actualiser la position et les horaires si nécessaire","افتح هذه الخانة عند الانتقال إلى مدينة أخرى. حدّد موقعك عبر GPS لتحديث مواقيت الصلاة تلقائياً حسب مكانك الحالي، أو اختر الولاية يدوياً. لا يُطلب موقعك إلا عند الضغط على الزر.":"Ouvrez cette rubrique lorsque vous changez de ville. Utilisez le GPS pour actualiser les horaires selon votre position, ou choisissez une wilaya manuellement. Votre position n’est demandée qu’après avoir appuyé sur le bouton.","الولاية / المدينة":"Wilaya / Ville","تحديث المواقيت":"Actualiser les horaires","الموقع مضبوط على المدينة المختارة. اضغط «تحديد موقعي» لاستخدام GPS.":"La ville sélectionnée est utilisée. Appuyez sur « Me localiser » pour utiliser le GPS.","تم تحديث موقعك بنجاح؛ جارٍ تحديث مواقيت الصلاة حسب إحداثيات GPS.":"Votre position est actualisée ; les horaires de prière sont en cours de mise à jour selon vos coordonnées GPS.","تم تحديث الموقع ومواقيت الصلاة حسب مكانك الحالي. لن يتم تتبع موقعك في الخلفية.":"La position et les horaires de prière ont été actualisés. Votre position ne sera pas suivie en arrière-plan.","جارٍ تحديد موقعك؛ يرجى السماح للمتصفح باستخدام GPS.":"Localisation en cours ; veuillez autoriser le navigateur à utiliser le GPS.","لم تسمح بإذن الموقع. يمكنك اختيار الولاية يدوياً.":"L’autorisation de localisation a été refusée. Vous pouvez choisir une wilaya manuellement.","تعذر تحديد الموقع حالياً. تحقق من GPS والصلاحيات ثم أعد المحاولة.":"Impossible de déterminer votre position. Vérifiez le GPS et les autorisations, puis réessayez.","الموقع الجغرافي غير مدعوم في هذا الجهاز.":"La géolocalisation n’est pas prise en charge sur cet appareil.","إضافة إلى الشاشة الرئيسية أو تثبيت التطبيق.":"Ajouter à l’écran d’accueil ou installer l’application.","مرحباً بكم في":"Bienvenue sur","رفيقك اليومي للعبادة والمعرفة والذكر.":"Votre compagnon quotidien pour l’adoration, le savoir et le rappel d’Allah.","مؤسس المنصة: علاوة العيد فيصل":"Fondateur de la plateforme : Allaoua Laid Faisal","صدقة جارية على روح الوالدين":"Une aumône continue à la mémoire de nos parents","التوقيت المحلي":"Heure locale","اليوم":"Aujourd’hui","على موعد مع الصلاة":"À l’heure de la prière","مواقيت الصلاة":"Horaires de prière","جارٍ تحديد الصلاة القادمة…":"Calcul de la prochaine prière…","المدينة":"Ville","تحديد موقعي":"Me localiser","تحديث":"Actualiser","جارٍ تحميل مواقيت الصلاة…":"Chargement des horaires de prière…","القرآن الكريم":"Le Saint Coran","قراءة واستماع":"Lecture et écoute","الأذكار":"Invocations (Adhkâr)","أذكار الصباح والمساء":"Invocations du matin et du soir","القبلة":"Qibla","اتجاه الكعبة":"Direction de la Kaaba","مسجدي القريب":"Mosquées à proximité","تحديد المسجد عبر GPS":"Trouver les mosquées par GPS","الحديث النبوي":"Hadith prophétique","أحاديث مختارة":"Hadiths sélectionnés","الوضوء والصلاة":"Ablutions et prière","تعليم عملي خطوة بخطوة":"Guide pratique étape par étape","التيمم":"Tayammum","الأحكام والصفة الصحيحة":"Règles et méthode correcte","مناسك الحج والعمرة":"Rites du Hajj et de la Omra","الدليل خطوة بخطوة":"Guide étape par étape","أدعية متنوعة":"Invocations diverses","أدعية مأثورة":"Invocations rapportées","فقه يومي":"Jurisprudence au quotidien","تعلم العبادات":"Apprendre les actes d’adoration","المناسبات":"Événements islamiques","التقويم الهجري":"Calendrier hégirien","حاسبة الزكاة":"Calculateur de zakat","حساب تقديري":"Estimation","الصيام":"Jeûne","أحكام وتذكير":"Règles et rappels","دعاء السفر":"Invocation du voyage","الأرشيف":"Archives","المكتبة الدينية":"Bibliothèque islamique","الإعدادات":"Paramètres","الأذان والمظهر والموقع":"Adhan, apparence et localisation","إذاعة القرآن الكريم السعودية":"Radio du Saint Coran","بث مباشر · اضغط تشغيل للاستماع":"Diffusion en direct · Appuyez sur Lecture pour écouter","متصفحك لا يدعم مشغل البث المباشر.":"Votre navigateur ne prend pas en charge la lecture audio en direct.","اضغط زر التشغيل. قد يستغرق الاتصال بالبث بضع ثوانٍ.":"Appuyez sur Lecture. La connexion peut prendre quelques secondes.","فتح البث عبر منصة الإذاعات السعودية الرسمية":"Écouter sur la plateforme officielle des radios saoudiennes","الخدمة":"Service","إغلاق":"Fermer","خطوة كل يوم":"Un pas chaque jour","وردك اليومي":"Votre routine quotidienne","أذكار الصباح":"Invocations du matin","قراءة القرآن الكريم":"Lire le Saint Coran","أذكار المساء":"Invocations du soir","الصلاة على النبي ﷺ":"Prière sur le Prophète ﷺ","إدارة المنصة":"Administration de la plateforme","إنشاء حساب المشرف الأول":"Créer le premier compte administrateur","دخول المشرف":"Connexion administrateur","البريد الإلكتروني":"Adresse e-mail","كلمة المرور":"Mot de passe","تسجيل الدخول":"Se connecter","تسجيل الخروج":"Se déconnecter","العنوان":"Titre","النص":"Texte","الحالة":"Statut","منشور":"Publié","مسودة":"Brouillon","حفظ المحتوى":"Enregistrer le contenu","إدارة خلفية المنصة والصور والفيديوهات":"Gérer les arrière-plans, les images et les vidéos","اختر ملفاً من هاتفك، عاينه، ثم ارفعه وحدد أين تريد عرضه.":"Choisissez un fichier sur votre téléphone, prévisualisez-le, puis téléversez-le et choisissez son emplacement.","لا يستطيع الزوار رفع الملفات أو تغيير الخلفية.":"Les visiteurs ne peuvent ni téléverser des fichiers ni modifier l’arrière-plan.","اختيار صورة أو فيديو":"Choisir une image ou une vidéo","ستظهر المعاينة هنا بعد اختيار الملف.":"L’aperçu apparaîtra ici après la sélection du fichier.","مكان العرض":"Emplacement d’affichage","خلفية المنصة كاملة":"Arrière-plan de toute la plateforme","قسم مواقيت الصلاة":"Section des horaires de prière","الشاشة الافتتاحية":"Écran d’accueil","المعرض فقط دون تغيير الخلفية":"Galerie uniquement, sans changer l’arrière-plan","رفع الملف إلى المنصة":"Téléverser le fichier sur la plateforme","الملفات المرفوعة":"Fichiers téléversés","تحديث القائمة":"Actualiser la liste","استعادة الخلفية الافتراضية":"Restaurer l’arrière-plan par défaut","جارٍ تحميل الملفات…":"Chargement des fichiers…","نسأل الله القبول والنفع.":"Qu’Allah accepte cette œuvre et la rende bénéfique.","الرئيسية":"Accueil","سبح":"Tasbih","من":"De","إلى":"À","اختر":"Choisir","بحث":"Rechercher","حفظ":"Enregistrer","إلغاء":"Annuler","تشغيل":"Lecture","إيقاف":"Arrêter","إيقاف مؤقت":"Pause","تحميل":"Chargement","جارٍ التحميل…":"Chargement…","تعذر":"Impossible de","نجاح":"Succès","خطأ":"Erreur","⬇ تنزيل السورة دون إنترنت":"⬇ Télécharger la sourate hors ligne","✓ تم تنزيل السورة":"✓ Sourate téléchargée","جارٍ حفظ التلاوة على جهازك…":"Enregistrement de la récitation sur votre appareil…","اكتمل تنزيل السورة (":"Téléchargement de la sourate terminé ("," آية). يمكنك الاستماع إليها دون إنترنت من هذا الجهاز.":" versets). Vous pouvez l’écouter hors ligne sur cet appareil.","توقف التنزيل بعد ":"Téléchargement interrompu après "," آية. تحقق من المساحة والاتصال ثم أعد المحاولة.":" versets. Vérifiez l’espace et la connexion, puis réessayez.","⬇ تنزيل الأذان دون إنترنت":"⬇ Télécharger l’adhan hors ligne","تم حفظ ":"Enregistré "," على هذا الجهاز. يمكن تشغيله دون إنترنت ما دام التطبيق مثبتاً وملفات الموقع محفوظة.":" sur cet appareil. Lecture hors ligne possible tant que l’application et ses fichiers sont conservés.","تعذر تنزيل الأذان. تحقق من الاتصال والمساحة ثم أعد المحاولة.":"Impossible de télécharger l’adhan. Vérifiez la connexion et l’espace, puis réessayez.","نزّل التسجيل أولاً للاستماع إليه دون إنترنت؛ يجب أن تبقى المنصة مفتوحة":"Téléchargez d’abord l’enregistrement pour l’écouter hors ligne ; gardez la plateforme ouverte","⬇ تثبيت التطبيق":"⬇ Installer l’application","من قائمة المتصفح اختر: إضافة إلى الشاشة الرئيسية أو تثبيت التطبيق.":"Dans le menu du navigateur, choisissez Ajouter à l’écran d’accueil ou Installer l’application.",
 "المساعد الديني الذكي":"Assistant religieux intelligent","اسأل عن العبادات والمناسك":"Posez vos questions sur le culte et les rites","المساجد القريبة منك":"Mosquées près de vous","اسمح بتحديد الموقع للبحث عن المساجد القريبة وترتيبها حسب المسافة، أو أدخل الإحداثيات يدوياً إذا تعذر GPS.":"Autorisez la géolocalisation pour trouver les mosquées proches et les classer par distance, ou saisissez les coordonnées manuellement si le GPS échoue.","نطاق البحث":"Rayon de recherche","تحديد موقعي والبحث":"Me localiser et rechercher","البحث بالإحداثيات":"Rechercher par coordonnées","خط العرض":"Latitude","خط الطول":"Longitude","لن نطلب موقعك إلا بعد الضغط على زر تحديد الموقع.":"Votre position ne sera demandée qu’après avoir appuyé sur le bouton de localisation.","تم إسكات الأذان عند قلب الهاتف. اضغط تجربة الصوت إذا أردت تشغيله يدوياً.":"L’adhan a été mis en sourdine lorsque le téléphone a été retourné. Appuyez sur Tester le son pour le lancer manuellement.","اختر صوت المؤذن وجرّب الأذان":"Choisissez la voix du muezzin et écoutez l’adhan","اختيار صوت الأذان":"Choisir la voix de l’adhan","تجربة الصوت":"Tester le son","تفعيل الأذان":"Activer l’adhan","تم تفعيل الأذان. قد يمنع المتصفح التشغيل التلقائي؛ جرّب الصوت مرة واحدة للسماح بالتشغيل.":"L’adhan est activé. Le navigateur peut bloquer la lecture automatique ; appuyez une fois sur Tester le son.","تم إيقاف الأذان التلقائي.":"L’adhan automatique est désactivé."
 };
 const buttons=[...document.querySelectorAll(".language-switch [data-language]")];
 let lang="ar",busy=false;
 const originals=new WeakMap();
 const hajjGalleryEnglish={"🎞️ المعرض المرئي للحرمين والمناسك":"🎞️ Haramain & Hajj Visual Gallery","صور وفيديوهات تعليمية؛ اضغط لفتح المعرض ثم × للإغلاق.":"Educational photos and videos; open the gallery, then press × to close.","فيديو تعريفي بمناسك الحج والطواف":"Introductory video: Hajj rituals and Tawaf","المعرض المرئي للحرمين والمناسك":"Haramain & Hajj Visual Gallery","صور وفيديوهات مرخّصة مع ذكر أصحابها":"Licensed photos and videos with creator credits","متصفحك لا يدعم تشغيل الفيديو.":"Your browser does not support video playback.","الكعبة المشرفة والطواف · Adli Wahid · CC BY-SA 4.0 · ":"The Kaaba and Tawaf · Adli Wahid · CC BY-SA 4.0 · ","الطواف حول الكعبة · Benjamin Richter · CC BY-SA 4.0 · ":"Tawaf around the Kaaba · Benjamin Richter · CC BY-SA 4.0 · ","المسجد الحرام · Al Jazeera English · CC BY-SA 2.0 · ":"Masjid al-Haram · Al Jazeera English · CC BY-SA 2.0 · ","تُعرض هذه الوسائط من Wikimedia Commons مباشرة ولا تُنسخ إلى مستودع GitHub في هذه الخطوة. يُرجى إبقاء نسب الصور وتراخيصها ظاهرة عند إعادة الاستخدام.":"Media is streamed from Wikimedia Commons and has not been copied into GitHub in this step. Keep creator credits and licenses visible when reusing it.","إغلاق":"Close","تفاصيل الفيديو والترخيص":"Video and license details","المصدر":"Source"};
 const hajjGalleryFrench={"🎞️ المعرض المرئي للحرمين والمناسك":"🎞️ Galerie visuelle des Lieux saints et des rites","صور وفيديوهات تعليمية؛ اضغط لفتح المعرض ثم × للإغلاق.":"Photos et vidéos pédagogiques ; ouvrez la galerie puis appuyez sur × pour fermer.","فيديو تعريفي بمناسك الحج والطواف":"Vidéo de présentation du Hajj et du Tawaf","المعرض المرئي للحرمين والمناسك":"Galerie visuelle des Lieux saints et des rites","صور وفيديوهات مرخّصة مع ذكر أصحابها":"Photos et vidéos sous licence avec crédits des auteurs","متصفحك لا يدعم تشغيل الفيديو.":"Votre navigateur ne prend pas en charge la lecture vidéo.","الكعبة المشرفة والطواف · Adli Wahid · CC BY-SA 4.0 · ":"La Kaaba et le Tawaf · Adli Wahid · CC BY-SA 4.0 · ","الطواف حول الكعبة · Benjamin Richter · CC BY-SA 4.0 · ":"Le Tawaf autour de la Kaaba · Benjamin Richter · CC BY-SA 4.0 · ","المسجد الحرام · Al Jazeera English · CC BY-SA 2.0 · ":"La Mosquée sacrée · Al Jazeera English · CC BY-SA 2.0 · ","تُعرض هذه الوسائط من Wikimedia Commons مباشرة ولا تُنسخ إلى مستودع GitHub في هذه الخطوة. يُرجى إبقاء نسب الصور وتراخيصها ظاهرة عند إعادة الاستخدام.":"Les médias sont diffusés depuis Wikimedia Commons et ne sont pas copiés dans GitHub à cette étape. Conservez les crédits et licences lors de leur réutilisation.","إغلاق":"Fermer","تفاصيل الفيديو والترخيص":"Détails de la vidéo et de la licence","المصدر":"Source"};
 const hajjEnglish={"🕋 رحلتك إلى بيت الله الحرام والمسجد النبوي":"🕋 Your journey to the Sacred House and the Prophet’s Mosque","دليل رقمي للحاج والمعتمر الجزائري: التسجيل الرسمي، التأشيرات، باقات العمرة، تصريح الروضة الشريفة، التنقل، الخرائط، والخدمات الضرورية في مكة والمدينة.":"A digital guide for Algerian pilgrims: official registration, visas, Umrah packages, Rawdah permits, transport, maps, and essential services in Makkah and Madinah.","دليلك الديني يشرح الإجراءات ويوصلك إلى الجهات الرسمية؛ أما الحسابات والتأشيرات والمدفوعات والتصاريح فتتم حصراً في المواقع والتطبيقات الحكومية المعتمدة.":"Daleelak Eddini explains the procedures and directs you to official authorities. Accounts, visas, payments, and permits are handled only through approved government websites and apps.","🇩🇿 أولاً: التسجيل للحج من الجزائر":"🇩🇿 1. Hajj registration from Algeria","بالنسبة للحج ضمن الحصة الجزائرية، ابدأ بإنشاء حسابك في البوابة الوطنية للخدمات الرقمية الحكومية، ثم اتبع تعليمات الديوان الوطني للحج والعمرة لاستكمال التسجيل والملف والإجراءات الخاصة بالموسم.":"For Hajj under Algeria’s national quota, create your account on the national digital services portal, then follow the National Office for Hajj and Umrah instructions for registration, documents, and seasonal procedures.","إنشاء/تفعيل الحساب في بوابة الخدمات الرقمية الحكومية.":"Create or activate your account on the government digital services portal.","الدخول إلى البوابة الجزائرية للحج ومتابعة فتح التسجيل والآجال الرسمية.":"Visit the Algerian Hajj portal and follow registration opening dates and deadlines.","متابعة نتائج القرعة، الفحوصات الطبية، الوثائق، الدفع، الرحلة والإقامة حسب تعليمات الديوان.":"Follow lottery results, medical checks, documents, payments, travel, and accommodation instructions issued by the Office.","احتفظ بوصولاتك وبطاقة الحاج والوثائق الرسمية، وتابع المستجدات من الديوان فقط.":"Keep your receipts, pilgrim card, and official documents. Follow updates only from the competent authority.","فتح بوابة الخدمات الرقمية الجزائرية":"Open Algeria’s digital services portal","البوابة الجزائرية للحج – التسجيل والمتابعة":"Algerian Hajj portal – registration and tracking","الديوان الوطني للحج والعمرة":"National Office for Hajj and Umrah","🌙 ثانياً: العمرة من الجزائر إلى السعودية":"🌙 2. Umrah from Algeria to Saudi Arabia","يمكنك الاطلاع على خيارات التقديم المباشر عبر «نسك عمرة» بحسب جنسيتك ودولة إقامتك، أو التعامل مع وكالة سياحة وأسفار جزائرية مرخصة لتنظيم العمرة. تحقق من اعتماد الوكالة والعقد والخدمات قبل الدفع.":"Explore direct application options through Nusuk Umrah according to your nationality and country of residence, or use a licensed Algerian travel agency. Verify the agency, contract, and services before paying.","اختر الجنسية الجزائرية ودولة الإقامة في صفحة خيارات تأشيرة العمرة.":"Select Algerian nationality and your country of residence on the Umrah visa options page.","قارن الباقات والخدمات: التأشيرة، الطيران، الفندق في مكة والمدينة، النقل والخدمات الأرضية.":"Compare packages and services: visa, flights, hotels in Makkah and Madinah, transport, and ground services.","اقرأ شروط الإلغاء والاسترجاع، وتأكد من تفاصيل السكن والنقل قبل إتمام الدفع.":"Read cancellation and refund terms. Confirm accommodation and transport details before payment.","بعد استكمال متطلبات الدخول، راجع تطبيق نسك للتصاريح والمواعيد والتعليمات.":"After meeting entry requirements, check the Nusuk app for permits, appointments, and instructions.","التقديم المباشر عبر نسك عمرة":"Apply directly through Nusuk Umrah","معرفة خيارات تأشيرة العمرة":"View Umrah visa options","معلومات وتنظيم العمرة في الجزائر":"Umrah information and arrangements in Algeria","🌿 ثالثاً: حجز زيارة الروضة الشريفة":"🌿 3. Booking a visit to Al-Rawdah Al-Sharifah","حجز الصلاة في الروضة الشريفة بالمسجد النبوي يتم عبر تطبيق/منصة نسك، للرجال والنساء، حسب المواعيد المتاحة. أنشئ حساباً، ثم اختر خدمة الروضة، وحدد نوع التصريح والمرافقين والموعد المتاح، وأصدر التصريح واحتفظ برمز الدخول.":"Appointments for prayer in Al-Rawdah at the Prophet’s Mosque are requested through the Nusuk app/platform, for men and women, subject to availability. Create an account, select the Rawdah service and permit type, choose an available time, then save your entry permit.","حمّل تطبيق نسك الرسمي وأنشئ حساباً أو سجّل الدخول.":"Download the official Nusuk app and create an account or sign in.","افتح قسم الروضة الشريفة، ثم اختر تصريح الصلاة للرجال أو النساء.":"Open Al-Rawdah Al-Sharifah and select the men’s or women’s prayer permit.","اختر التاريخ والوقت المتاحين وأضف المرافقين إن كانت الخدمة تسمح.":"Choose an available date and time, and add companions if the service allows.","راجع البيانات والتعليمات، ثم أكد الحجز واحفظ رمز QR.":"Review the details and instructions, confirm the booking, and save the QR code.","تحقق من تأكيد الحضور وشروط الموعد في التطبيق، واحضر مبكراً وفق التعليمات.":"Check attendance confirmation and appointment conditions in the app, and arrive early as instructed.","إصدار تصريح الروضة الشريفة":"Issue an Al-Rawdah permit","الدليل الرسمي لزيارة الروضة":"Official Al-Rawdah visit guide","تحميل تطبيق نسك":"Download the Nusuk app","🕌 رابعاً: دخول المسجد الحرام والمسجد النبوي":"🕌 4. Access to the Grand Mosque and the Prophet’s Mosque","الدخول العام إلى المسجد النبوي للصلاة لا يحتاج إلى حجز موعد مسبق بحسب أسئلة نسك الرسمية. أما الصلاة في الروضة فلها تصريح مستقل. وفي المسجد الحرام، تابع تطبيق نسك والتعليمات الموسمية بشأن تصريح العمرة وأي تنظيمات مؤقتة للصلاة أو الدخول؛ فالتعليمات قد تتغير في مواسم الحج والعمرة.":"General entry to the Prophet’s Mosque for prayer does not require an advance appointment according to Nusuk’s official FAQs. Prayer in Al-Rawdah requires a separate permit. At the Grand Mosque, check Nusuk and seasonal instructions for Umrah permits and any temporary entry or prayer arrangements; rules may change during Hajj and Umrah seasons.","استعراض خدمات وتصاريح نسك الرسمية":"View official Nusuk services and permits","🚄 خامساً: حجز التنقل بين مكة والمدينة":"🚄 5. Travel between Makkah and Madinah","للتنقل بالقطار السريع بين مكة المكرمة والمدينة المنورة وجدة ومطار الملك عبدالعزيز، راجع جدول الرحلات والأسعار والمقاعد من الموقع الرسمي لقطار الحرمين.":"For high-speed train travel between Makkah, Madinah, Jeddah, and King Abdulaziz Airport, check schedules, fares, and seats on the official Haramain High Speed Railway website.","حجز قطار الحرمين السريع":"Book the Haramain High Speed Railway","📍 سادساً: GPS والخرائط والخدمات القريبة":"📍 6. GPS, maps, and nearby services","اسمح بالموقع عند الحاجة لترتيب أهم الوجهات حسب قربك منك، ثم افتح الاتجاهات في الخرائط. لا يتم حفظ موقعك أو تتبعه من المنصة.":"Allow location access when needed to sort key destinations by distance, then open directions in maps. The platform does not store or track your location.","📍 تحديد موقعي وترتيب الوجهات":"📍 Locate me and sort destinations","لم يتم طلب موقعك بعد.":"Your location has not been requested.","البحث عن خدمات قريبة في الخرائط:":"Find nearby services on maps:","مستشفى":"Hospital","صيدلية":"Pharmacy","دورات مياه":"Restrooms","مواقف":"Parking","مطاعم":"Restaurants","مداخل مهيأة":"Accessible entrances","📖 سابعاً: مختصر مناسك العمرة والحج":"📖 7. Brief guide to Hajj and Umrah rites","العمرة":"Umrah","الإحرام من الميقات المناسب لطريق القدوم، مع النية والتلبية.":"Enter Ihram at the appropriate Miqat for your route, make the intention, and recite the Talbiyah.","الطواف حول الكعبة سبعة أشواط.":"Perform seven circuits around the Kaaba.","السعي بين الصفا والمروة سبعة أشواط.":"Walk seven times between Safa and Marwah.","الحلق أو التقصير للتحلل من العمرة.":"Shave or shorten the hair to complete Umrah.","الحج":"Hajj","تختلف تفاصيل الأعمال باختلاف نوع النسك (تمتع أو قران أو إفراد)، وتشمل الوقوف بعرفة والمبيت بمزدلفة ومنى ورمي الجمرات والطواف والسعي بحسب حال الحاج. اتبع دليل الحاج الرسمي ومرافقي الحملة واسأل أهل العلم في مسائل النسك والفدية.":"The rites vary by Hajj type (Tamattu, Qiran, or Ifrad). They include standing at Arafat, staying at Muzdalifah and Mina, stoning the Jamarat, and performing Tawaf and Sa’i as applicable. Follow the official pilgrim guide and your group leaders, and consult qualified scholars about ritual rulings and penalties.","وزارة الحج والعمرة – الأدلة والتوعية":"Ministry of Hajj and Umrah – guides and awareness","تنبيه لحماية الحجاج والمعتمرين:":"Important safety notice for pilgrims:","لا تعطِ كلمة المرور أو رمز التحقق لأي وسيط، ولا تشترِ موعد الروضة أو تصريحاً من حسابات مجهولة. لا تدفع إلا عبر القنوات الرسمية، وتأكد من عنوان الموقع قبل إدخال بياناتك.":"Never share your password or verification code with an intermediary, and never buy Rawdah appointments or permits from unknown accounts. Pay only through official channels and verify the website address before entering personal information."};
 const hajjFrench={"🕋 رحلتك إلى بيت الله الحرام والمسجد النبوي":"🕋 Votre voyage vers la Maison sacrée et la Mosquée du Prophète","دليل رقمي للحاج والمعتمر الجزائري: التسجيل الرسمي، التأشيرات، باقات العمرة، تصريح الروضة الشريفة، التنقل، الخرائط، والخدمات الضرورية في مكة والمدينة.":"Guide numérique pour les pèlerins algériens : inscription officielle, visas, forfaits Omra, autorisation de la Rawda, transports, cartes et services essentiels à La Mecque et à Médine.","دليلك الديني يشرح الإجراءات ويوصلك إلى الجهات الرسمية؛ أما الحسابات والتأشيرات والمدفوعات والتصاريح فتتم حصراً في المواقع والتطبيقات الحكومية المعتمدة.":"Daleelak Eddini explique les démarches et vous oriente vers les autorités officielles. Les comptes, visas, paiements et autorisations s’effectuent uniquement sur les sites et applications gouvernementaux agréés.","🇩🇿 أولاً: التسجيل للحج من الجزائر":"🇩🇿 1. Inscription au Hajj depuis l’Algérie","بالنسبة للحج ضمن الحصة الجزائرية، ابدأ بإنشاء حسابك في البوابة الوطنية للخدمات الرقمية الحكومية، ثم اتبع تعليمات الديوان الوطني للحج والعمرة لاستكمال التسجيل والملف والإجراءات الخاصة بالموسم.":"Pour le Hajj dans le quota national algérien, créez votre compte sur le portail national des services numériques, puis suivez les consignes de l’Office national du Hajj et de la Omra pour l’inscription, le dossier et les démarches de la saison.","إنشاء/تفعيل الحساب في بوابة الخدمات الرقمية الحكومية.":"Créer ou activer votre compte sur le portail gouvernemental des services numériques.","الدخول إلى البوابة الجزائرية للحج ومتابعة فتح التسجيل والآجال الرسمية.":"Consultez le portail algérien du Hajj et suivez l’ouverture des inscriptions et les délais officiels.","متابعة نتائج القرعة، الفحوصات الطبية، الوثائق، الدفع، الرحلة والإقامة حسب تعليمات الديوان.":"Suivez les résultats du tirage au sort, les examens médicaux, les documents, les paiements, le voyage et l’hébergement selon les consignes de l’Office.","احتفظ بوصولاتك وبطاقة الحاج والوثائق الرسمية، وتابع المستجدات من الديوان فقط.":"Conservez vos reçus, votre carte de pèlerin et vos documents officiels. Suivez uniquement les annonces de l’autorité compétente.","فتح بوابة الخدمات الرقمية الجزائرية":"Ouvrir le portail algérien des services numériques","البوابة الجزائرية للحج – التسجيل والمتابعة":"Portail algérien du Hajj – inscription et suivi","الديوان الوطني للحج والعمرة":"Office national du Hajj et de la Omra","🌙 ثانياً: العمرة من الجزائر إلى السعودية":"🌙 2. Omra depuis l’Algérie vers l’Arabie saoudite","يمكنك الاطلاع على خيارات التقديم المباشر عبر «نسك عمرة» بحسب جنسيتك ودولة إقامتك، أو التعامل مع وكالة سياحة وأسفار جزائرية مرخصة لتنظيم العمرة. تحقق من اعتماد الوكالة والعقد والخدمات قبل الدفع.":"Consultez les possibilités de demande directe via Nusuk Omra selon votre nationalité et votre pays de résidence, ou faites appel à une agence de voyages algérienne agréée. Vérifiez l’agrément, le contrat et les prestations avant tout paiement.","اختر الجنسية الجزائرية ودولة الإقامة في صفحة خيارات تأشيرة العمرة.":"Sélectionnez la nationalité algérienne et votre pays de résidence sur la page des options de visa Omra.","قارن الباقات والخدمات: التأشيرة، الطيران، الفندق في مكة والمدينة، النقل والخدمات الأرضية.":"Comparez les forfaits et prestations : visa, vols, hôtels à La Mecque et Médine, transport et services au sol.","اقرأ شروط الإلغاء والاسترجاع، وتأكد من تفاصيل السكن والنقل قبل إتمام الدفع.":"Lisez les conditions d’annulation et de remboursement. Vérifiez l’hébergement et le transport avant de payer.","بعد استكمال متطلبات الدخول، راجع تطبيق نسك للتصاريح والمواعيد والتعليمات.":"Après avoir rempli les conditions d’entrée, consultez l’application Nusuk pour les autorisations, rendez-vous et consignes.","التقديم المباشر عبر نسك عمرة":"Demande directe via Nusuk Omra","معرفة خيارات تأشيرة العمرة":"Consulter les options de visa Omra","معلومات وتنظيم العمرة في الجزائر":"Informations et organisation de la Omra en Algérie","🌿 ثالثاً: حجز زيارة الروضة الشريفة":"🌿 3. Réserver la visite d’Al-Rawda Al-Charifa","حجز الصلاة في الروضة الشريفة بالمسجد النبوي يتم عبر تطبيق/منصة نسك، للرجال والنساء، حسب المواعيد المتاحة. أنشئ حساباً، ثم اختر خدمة الروضة، وحدد نوع التصريح والمرافقين والموعد المتاح، وأصدر التصريح واحتفظ برمز الدخول.":"Les rendez-vous de prière dans la Rawda de la Mosquée du Prophète se demandent via l’application/la plateforme Nusuk, pour les hommes et les femmes, selon les disponibilités. Créez un compte, choisissez le service et le type d’autorisation, sélectionnez un créneau disponible puis conservez votre autorisation d’accès.","حمّل تطبيق نسك الرسمي وأنشئ حساباً أو سجّل الدخول.":"Téléchargez l’application officielle Nusuk et créez un compte ou connectez-vous.","افتح قسم الروضة الشريفة، ثم اختر تصريح الصلاة للرجال أو النساء.":"Ouvrez la rubrique Al-Rawda Al-Charifa et choisissez l’autorisation de prière pour hommes ou femmes.","اختر التاريخ والوقت المتاحين وأضف المرافقين إن كانت الخدمة تسمح.":"Choisissez une date et une heure disponibles et ajoutez des accompagnants si le service le permet.","راجع البيانات والتعليمات، ثم أكد الحجز واحفظ رمز QR.":"Vérifiez les informations et consignes, confirmez la réservation et conservez le QR code.","تحقق من تأكيد الحضور وشروط الموعد في التطبيق، واحضر مبكراً وفق التعليمات.":"Vérifiez la confirmation de présence et les conditions du rendez-vous dans l’application, puis arrivez à l’avance.","إصدار تصريح الروضة الشريفة":"Obtenir une autorisation pour la Rawda","الدليل الرسمي لزيارة الروضة":"Guide officiel de visite de la Rawda","تحميل تطبيق نسك":"Télécharger l’application Nusuk","🕌 رابعاً: دخول المسجد الحرام والمسجد النبوي":"🕌 4. Accès à la Mosquée sacrée et à la Mosquée du Prophète","الدخول العام إلى المسجد النبوي للصلاة لا يحتاج إلى حجز موعد مسبق بحسب أسئلة نسك الرسمية. أما الصلاة في الروضة فلها تصريح مستقل. وفي المسجد الحرام، تابع تطبيق نسك والتعليمات الموسمية بشأن تصريح العمرة وأي تنظيمات مؤقتة للصلاة أو الدخول؛ فالتعليمات قد تتغير في مواسم الحج والعمرة.":"L’accès général à la Mosquée du Prophète pour la prière ne nécessite pas de rendez-vous préalable selon la FAQ officielle de Nusuk. La prière dans la Rawda exige une autorisation distincte. À la Mosquée sacrée, consultez Nusuk et les consignes saisonnières concernant l’autorisation de Omra et toute mesure temporaire d’accès ou de prière ; les règles peuvent changer pendant les saisons du Hajj et de la Omra.","استعراض خدمات وتصاريح نسك الرسمية":"Consulter les services et autorisations officiels de Nusuk","🚄 خامساً: حجز التنقل بين مكة والمدينة":"🚄 5. Transport entre La Mecque et Médine","للتنقل بالقطار السريع بين مكة المكرمة والمدينة المنورة وجدة ومطار الملك عبدالعزيز، راجع جدول الرحلات والأسعار والمقاعد من الموقع الرسمي لقطار الحرمين.":"Pour voyager en train à grande vitesse entre La Mecque, Médine, Djeddah et l’aéroport international Roi-Abdelaziz, consultez les horaires, tarifs et places sur le site officiel du train Haramain.","حجز قطار الحرمين السريع":"Réserver le train à grande vitesse Haramain","📍 سادساً: GPS والخرائط والخدمات القريبة":"📍 6. GPS, cartes et services à proximité","اسمح بالموقع عند الحاجة لترتيب أهم الوجهات حسب قربك منك، ثم افتح الاتجاهات في الخرائط. لا يتم حفظ موقعك أو تتبعه من المنصة.":"Autorisez la localisation si nécessaire pour classer les principaux lieux par distance, puis ouvrez l’itinéraire dans les cartes. La plateforme n’enregistre ni ne suit votre position.","📍 تحديد موقعي وترتيب الوجهات":"📍 Me localiser et classer les destinations","لم يتم طلب موقعك بعد.":"Votre position n’a pas encore été demandée.","البحث عن خدمات قريبة في الخرائط:":"Rechercher des services à proximité sur les cartes :","مستشفى":"Hôpital","صيدلية":"Pharmacie","دورات مياه":"Toilettes","مواقف":"Parking","مطاعم":"Restaurants","مداخل مهيأة":"Accès adaptés","📖 سابعاً: مختصر مناسك العمرة والحج":"📖 7. Bref guide des rites du Hajj et de la Omra","العمرة":"La Omra","الإحرام من الميقات المناسب لطريق القدوم، مع النية والتلبية.":"Entrer en état d’ihram au miqat adapté à votre itinéraire, formuler l’intention et réciter la Talbiya.","الطواف حول الكعبة سبعة أشواط.":"Effectuer sept tours autour de la Kaaba.","السعي بين الصفا والمروة سبعة أشواط.":"Effectuer sept parcours entre Safa et Marwa.","الحلق أو التقصير للتحلل من العمرة.":"Se raser ou raccourcir les cheveux pour achever la Omra.","الحج":"Le Hajj","تختلف تفاصيل الأعمال باختلاف نوع النسك (تمتع أو قران أو إفراد)، وتشمل الوقوف بعرفة والمبيت بمزدلفة ومنى ورمي الجمرات والطواف والسعي بحسب حال الحاج. اتبع دليل الحاج الرسمي ومرافقي الحملة واسأل أهل العلم في مسائل النسك والفدية.":"Les rites varient selon le type de Hajj (Tamattu, Qiran ou Ifrad). Ils comprennent la station à Arafat, le séjour à Muzdalifa et Mina, la lapidation des Jamarat, ainsi que le Tawaf et le Sa’i selon le cas. Suivez le guide officiel du pèlerin et les responsables de votre groupe ; consultez des savants qualifiés pour les questions rituelles et les compensations.","وزارة الحج والعمرة – الأدلة والتوعية":"Ministère du Hajj et de la Omra – guides et sensibilisation","تنبيه لحماية الحجاج والمعتمرين:":"Avertissement important pour les pèlerins :","لا تعطِ كلمة المرور أو رمز التحقق لأي وسيط، ولا تشترِ موعد الروضة أو تصريحاً من حسابات مجهولة. لا تدفع إلا عبر القنوات الرسمية، وتأكد من عنوان الموقع قبل إدخال بياناتك.":"Ne communiquez jamais votre mot de passe ou code de vérification à un intermédiaire et n’achetez pas de rendez-vous Rawda ou d’autorisations auprès de comptes inconnus. Payez uniquement par les canaux officiels et vérifiez l’adresse du site avant de saisir vos données personnelles."};
 const prayerHeroEnglish={"حان الآن وقت صلاة":"Prayer time now","وقت صلاة":"Prayer time","الصلاة القادمة":"Next prayer","موعد الصلاة القادمة: ":"Next prayer: ","ستظهر الصلاة القادمة بعد تحميل المواقيت":"Prayer times will appear after loading","جارٍ تحميل مواقيت الصلاة":"Loading prayer times","دليلك الديني":"Your religious guide","قسنطينة":"Constantine","موقعي الحالي":"My current location","إيقاف الأذان":"Stop adhan","تفعيل الأذان":"Enable adhan","كتم الصوت":"Mute sound","إلغاء كتم الصوت":"Unmute sound","مستوى الصوت":"Volume","يعمل التنبيه عند بقاء المنصة مفتوحة؛ قد تمنع إعدادات الهاتف أو المتصفح التشغيل في الخلفية.":"The alert works while the platform remains open; phone or browser settings may block background playback."};
 const prayerHeroFrench={"حان الآن وقت صلاة":"Heure de prière actuelle","وقت صلاة":"Prière en cours","الصلاة القادمة":"Prochaine prière","موعد الصلاة القادمة: ":"Prochaine prière : ","ستظهر الصلاة القادمة بعد تحميل المواقيت":"Les horaires apparaîtront après le chargement","جارٍ تحميل مواقيت الصلاة":"Chargement des horaires de prière","دليلك الديني":"Votre guide religieux","قسنطينة":"Constantine","موقعي الحالي":"Ma position actuelle","إيقاف الأذان":"Arrêter l’adhan","تفعيل الأذان":"Activer l’adhan","كتم الصوت":"Couper le son","إلغاء كتم الصوت":"Rétablir le son","مستوى الصوت":"Volume","يعمل التنبيه عند بقاء المنصة مفتوحة؛ قد تمنع إعدادات الهاتف أو المتصفح التشغيل في الخلفية.":"L’alerte fonctionne lorsque la plateforme reste ouverte ; les paramètres du téléphone ou du navigateur peuvent bloquer la lecture en arrière-plan."};
 Object.assign(dict,hajjGalleryEnglish,hajjEnglish,prayerHeroEnglish);
 Object.assign(frDict,hajjGalleryFrench,hajjFrench,prayerHeroFrench);
 Object.assign(dict,{
  "اسأل المساعد عن العبادات والقرآن والحديث والحج والعمرة. يجيبك باللغة التي تكتب بها، مع التنبيه إلى المسائل التي تحتاج إلى فتوى مختصة.":"Ask about worship, the Quran, Hadith, Hajj and Umrah. The assistant replies in your language and flags questions that need a qualified fatwa.",
  "اكتب سؤالك هنا...":"Write your question here...",
  "العربية · Français · English":"Arabic · Français · English",
  "إرسال السؤال":"Send question",
  "مرحباً بك. اكتب سؤالك وسأحاول مساعدتك مع ذكر المصادر عند توفرها.":"Welcome. Ask your question and I will try to help, citing sources when available.",
  "تنبيه: المساعد أداة تعليمية، وليس مفتياً. لا يعتمد عليه وحده في الفتاوى الشخصية أو المسائل المختلف فيها؛ راجع إماماً أو جهة إفتاء موثوقة.":"Notice: This assistant is an educational tool, not a mufti. Do not rely on it alone for personal fatwas or disputed matters; consult a qualified imam or fatwa authority.",
  "أنت":"You",
  "المساعد الديني الذكي":"Religious AI assistant",
  "جارٍ إعداد الإجابة…":"Preparing your answer…",
  "يرجى اختصار السؤال إلى 1200 حرف.":"Please shorten your question to 1,200 characters."
 });
 Object.assign(frDict,{
  "اسأل المساعد عن العبادات والقرآن والحديث والحج والعمرة. يجيبك باللغة التي تكتب بها، مع التنبيه إلى المسائل التي تحتاج إلى فتوى مختصة.":"Posez vos questions sur le culte, le Coran, les hadiths, le Hajj et la Omra. L’assistant répond dans votre langue et signale les questions nécessitant une fatwa qualifiée.",
  "اكتب سؤالك هنا...":"Écrivez votre question ici...",
  "العربية · Français · English":"Arabe · Français · Anglais",
  "إرسال السؤال":"Envoyer la question",
  "مرحباً بك. اكتب سؤالك وسأحاول مساعدتك مع ذكر المصادر عند توفرها.":"Bienvenue. Posez votre question et je tenterai de vous aider en citant des sources lorsqu’elles sont disponibles.",
  "تنبيه: المساعد أداة تعليمية، وليس مفتياً. لا يعتمد عليه وحده في الفتاوى الشخصية أو المسائل المختلف فيها؛ راجع إماماً أو جهة إفتاء موثوقة.":"Attention : cet assistant est un outil éducatif, pas un mufti. Ne vous fiez pas à lui seul pour les fatwas personnelles ou les questions controversées ; consultez un imam ou une autorité de fatwa qualifiée.",
  "أنت":"Vous",
  "المساعد الديني الذكي":"Assistant religieux intelligent",
  "جارٍ إعداد الإجابة…":"Préparation de la réponse…",
  "يرجى اختصار السؤال إلى 1200 حرف.":"Veuillez limiter la question à 1 200 caractères."
 });

 Object.assign(dict,{
  "ذكرى ودعاء":"Remembrance and supplication",
  "دعاء للوالدين":"A supplication for parents",
  "صدقة جارية عن والدينا رحمهما الله":"Ongoing charity in memory of our parents, may Allah have mercy on them",
  "▶ مشاهدة الفيديو وقراءة الدعاء":"▶ Watch the video and read the supplication",
  "فتح فيديو الدعاء وقراءة الدعاء":"Open the supplication video and read the supplication",
  "دعاء من القرآن الكريم · سورة إبراهيم، الآية 41":"A Quranic supplication · Surah Ibrahim, verse 41",
  "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ":"Our Lord, forgive me, my parents, and the believers on the Day the judgment is established.",
  "ربنا اغفر لي ولوالدي وللمؤمنين يوم يقوم الحساب.":"Our Lord, forgive me, my parents, and the believers on the Day the judgment is established."
 });
 Object.assign(frDict,{
  "ذكرى ودعاء":"Souvenir et invocation",
  "دعاء للوالدين":"Invocation pour les parents",
  "صدقة جارية عن والدينا رحمهما الله":"Aumône continue à la mémoire de nos parents, qu’Allah leur fasse miséricorde",
  "▶ مشاهدة الفيديو وقراءة الدعاء":"▶ Voir la vidéo et lire l’invocation",
  "فتح فيديو الدعاء وقراءة الدعاء":"Ouvrir la vidéo d’invocation et lire le texte",
  "دعاء من القرآن الكريم · سورة إبراهيم، الآية 41":"Invocation coranique · Sourate Ibrahim, verset 41",
  "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ":"Seigneur, pardonne-moi, ainsi qu’à mes parents et aux croyants, le Jour où se dressera le compte.",
  "ربنا اغفر لي ولوالدي وللمؤمنين يوم يقوم الحساب.":"Seigneur, pardonne-moi, ainsi qu’à mes parents et aux croyants, le Jour où se dressera le compte."
 });
 const mapText=(value)=>{if(lang==="ar")return value;const trimmed=value.trim();if(!trimmed)return value;const activeDict=lang==="fr"?frDict:dict;const mapped=activeDict[trimmed];if(mapped)return value.replace(trimmed,mapped);let out=value;for(const [ar,to] of Object.entries(activeDict).sort((a,b)=>b[0].length-a[0].length))out=out.split(ar).join(to);return out};
 function walk(root){if(!root||busy)return;busy=true;try{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!originals.has(n))originals.set(n,n.nodeValue);const original=originals.get(n);n.nodeValue=lang==="ar"?original:mapText(original)};root.querySelectorAll?.("[placeholder],[aria-label],[title]").forEach(el=>{for(const attr of ["placeholder","aria-label","title"]){if(!el.hasAttribute(attr))continue;const key=attr+":"+el.getAttribute(attr);if(!el.dataset["orig"+attr.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())])el.dataset["orig"+attr.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]=el.getAttribute(attr);el.setAttribute(attr,lang==="ar"?el.dataset["orig"+attr.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]:mapText(el.dataset["orig"+attr.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]))}})}finally{busy=false}}
 function setLanguage(next){lang=next;document.documentElement.lang=next;document.documentElement.dir=next==="ar"?"rtl":"ltr";document.body.dir=document.documentElement.dir;buttons.forEach(b=>{const active=b.dataset.language===next;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});const install=$("#installBtn");if(install)install.textContent=next==="fr"?"⬇ Installer l’application":next==="en"?"⬇ Install app":"⬇ تثبيت التطبيق";try{localStorage.setItem("daleel-language",next)}catch(e){};walk(document.body);if(typeof updateClock==="function")updateClock()}
 buttons.forEach(b=>b.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();setLanguage(b.dataset.language)}));
 const saved=(()=>{try{return localStorage.getItem("daleel-language")||"ar"}catch(e){return "ar"}})();
 setLanguage(["ar","fr","en"].includes(saved)?saved:"ar");
 new MutationObserver(records=>{for(const r of records){if(r.type==="childList")r.addedNodes.forEach(n=>{if(n.nodeType===1)walk(n);else if(n.nodeType===3&&lang!=="ar"){if(!originals.has(n))originals.set(n,n.nodeValue);n.nodeValue=mapText(originals.get(n))}})}}).observe(document.body,{childList:true,subtree:true});
 window.addEventListener("daleel:language",e=>setLanguage(e.detail));
})();



/* Rebuilt trilingual prayer settings and aggregate platform counters. */
(()=>{
 const $id=id=>document.getElementById(id);
 const psDict={
  ar:{eyebrow:"إعدادات الصلاة والموقع",title:"الإعدادات اليدوية ومواقيت الصلاة",shortcut:"⚙️ إعدادات الصلاة والأذان",hide:"إخفاء الإعدادات",show:"إظهار الإعدادات",closeSettings:"✕ إغلاق الإعدادات",country:"الدولة",countryManual:"أو أدخل اسم الدولة",city:"المدينة أو الولاية",locationMode:"طريقة تحديد الموقع",manual:"تحديد يدوي",gpsMode:"GPS تلقائي",gps:"تحديد موقعي عبر GPS",applyLocation:"اعتماد الدولة والمدينة يدوياً",manualPrayer:"التعديل اليدوي لمواقيت الصلاة",manualPrayerHint:"أدخل الوقت لكل صلاة؛ اترك الخانة فارغة للعودة إلى الوقت المحسوب تلقائياً.",manualAdhan:"التعديل اليدوي لأوقات الأذان",manualAdhanHint:"أوقات مستقلة لتنبيه الأذان على Android، دون تغيير مواقيت العرض.",alerts:"الإشعارات والأذان والإقامة",enableAdhan:"تفعيل تنبيه الأذان",enableIqama:"تفعيل تنبيه الإقامة",adhanVoice:"صوت الأذان",iqamaDelay:"مدة الانتظار بعد الأذان (دقيقة)",allowNotifications:"السماح بإشعارات الهاتف",exactAlarm:"السماح بالتنبيهات الدقيقة في Android",save:"حفظ جميع الإعدادات",reset:"استعادة الإعدادات التلقائية",visitors:"إجمالي الزوار",downloads:"إجمالي التنزيلات",saved:"تم حفظ الإعدادات وتحديث مواقيت الصلاة.",locationSaved:"تم اعتماد الدولة والمدينة وتحديث المواقيت.",gpsOk:"تم تحديد موقعك عبر GPS وتحديث المواقيت.",gpsFail:"تعذر تحديد GPS؛ تحقق من إذن الموقع أو أدخل المدينة يدوياً.",manualSaved:"تم حفظ وقت الصلاة اليدوي.",adhanSaved:"تم حفظ وقت الأذان اليدوي.",permission:"حالة إذن الإشعارات: ",countryOther:"اكتب اسم الدولة بالإنجليزية",cityPlaceholder:"اكتب اسم المدينة بالإنجليزية",auto:"تلقائي"},
  fr:{eyebrow:"Réglages de prière et de localisation",title:"Réglages manuels et horaires de prière",shortcut:"⚙️ Réglages de prière et adhan",hide:"Masquer les réglages",show:"Afficher les réglages",closeSettings:"✕ Fermer les réglages",country:"Pays",countryManual:"Ou saisir le nom du pays",city:"Ville ou région",locationMode:"Mode de localisation",manual:"Manuel",gpsMode:"GPS automatique",gps:"Me localiser par GPS",applyLocation:"Appliquer le pays et la ville",manualPrayer:"Correction manuelle des horaires de prière",manualPrayerHint:"Saisissez l’heure de chaque prière ; laissez vide pour revenir au calcul automatique.",manualAdhan:"Réglage manuel des heures de l’adhan",manualAdhanHint:"Heures indépendantes pour l’alerte adhan Android, sans modifier l’affichage des prières.",alerts:"Notifications, adhan et iqama",enableAdhan:"Activer l’alerte adhan",enableIqama:"Activer l’alerte iqama",adhanVoice:"Voix de l’adhan",iqamaDelay:"Délai après l’adhan (minutes)",allowNotifications:"Autoriser les notifications du téléphone",exactAlarm:"Autoriser les alarmes exactes Android",save:"Enregistrer tous les réglages",reset:"Rétablir les réglages automatiques",visitors:"Visiteurs totaux",downloads:"Téléchargements totaux",saved:"Réglages enregistrés et horaires actualisés.",locationSaved:"Pays et ville appliqués ; horaires actualisés.",gpsOk:"Position GPS détectée ; horaires actualisés.",gpsFail:"GPS indisponible ; autorisez la localisation ou saisissez la ville.",manualSaved:"Heure de prière enregistrée.",adhanSaved:"Heure de l’adhan enregistrée.",permission:"Autorisation des notifications : ",countryOther:"Saisissez le pays en anglais",cityPlaceholder:"Saisissez la ville en anglais",auto:"Automatique"},
  en:{eyebrow:"Prayer and location settings",title:"Manual settings and prayer times",shortcut:"⚙️ Prayer & adhan settings",hide:"Hide settings",show:"Show settings",closeSettings:"✕ Close settings",country:"Country",countryManual:"Or enter country name",city:"City or region",locationMode:"Location method",manual:"Manual",gpsMode:"Automatic GPS",gps:"Use GPS location",applyLocation:"Apply country and city",manualPrayer:"Manual prayer-time adjustment",manualPrayerHint:"Enter a time for each prayer; leave blank to use the calculated time.",manualAdhan:"Manual adhan-time adjustment",manualAdhanHint:"Separate times for Android adhan alerts; displayed prayer times remain unchanged.",alerts:"Notifications, adhan and iqama",enableAdhan:"Enable adhan alert",enableIqama:"Enable iqama alert",adhanVoice:"Adhan voice",iqamaDelay:"Delay after adhan (minutes)",allowNotifications:"Allow phone notifications",exactAlarm:"Allow exact Android alarms",save:"Save all settings",reset:"Restore automatic settings",visitors:"Total visitors",downloads:"Total downloads",saved:"Settings saved and prayer times refreshed.",locationSaved:"Country and city applied; prayer times refreshed.",gpsOk:"GPS location detected; prayer times refreshed.",gpsFail:"GPS unavailable; allow location access or enter a city manually.",manualSaved:"Manual prayer time saved.",adhanSaved:"Manual adhan time saved.",permission:"Notification permission: ",countryOther:"Enter country name in English",cityPlaceholder:"Enter city name in English",auto:"Automatic"}
 };
 const prayers=[["Fajr","الفجر","Fajr","Fajr"],["Dhuhr","الظهر","Dhuhr","Dhuhr"],["Asr","العصر","Asr","Asr"],["Maghrib","المغرب","Maghrib","Maghrib"],["Isha","العشاء","Isha","Isha"]];
 let currentLang=document.documentElement.lang||"ar";
 const tr=k=>(psDict[currentLang]||psDict.ar)[k]||psDict.ar[k]||k;
 function applyLanguage(){
  currentLang=document.documentElement.lang||"ar";
  renderManualPrayerControls();renderAdhanRows();renderPrayerAlertSettings();
  document.querySelectorAll("[data-ps]").forEach(el=>{const key=el.dataset.ps;if(psDict[currentLang][key])el.textContent=psDict[currentLang][key]});
  const city=$id("prayerCityManual"),country=$id("prayerCountryManual");
  if(city)city.placeholder=tr("cityPlaceholder");if(country)country.placeholder=tr("countryOther");
  const mode=$id("prayerLocationMode");if(mode){mode.options[0].text=tr("manual");mode.options[1].text=tr("gpsMode")}
  const countrySelect=$id("prayerCountry");
  if(countrySelect){const names={Algeria:["الجزائر","Algérie","Algeria"],France:["فرنسا","France","France"],"Saudi Arabia":["السعودية","Arabie saoudite","Saudi Arabia"],Morocco:["المغرب","Maroc","Morocco"],Tunisia:["تونس","Tunisie","Tunisia"],Egypt:["مصر","Égypte","Egypt"],"United Kingdom":["المملكة المتحدة","Royaume-Uni","United Kingdom"],"United States":["الولايات المتحدة","États-Unis","United States"],Turkey:["تركيا","Turquie","Türkiye"],Other:["دولة أخرى","Autre pays","Other country"]};for(const option of countrySelect.options){const row=names[option.value];if(row)option.text=row[currentLang==="ar"?0:currentLang==="fr"?1:2]}}
  const toggle=$id("prayerSettingsToggle");if(toggle)toggle.textContent=$id("prayerSettingsBody").hidden?tr("show"):tr("hide");
  document.querySelectorAll(".manual-prayer-row small").forEach(el=>el.textContent=currentLang==="ar"?"اتركه فارغاً لاستخدام الوقت التلقائي":currentLang==="fr"?"Laisser vide pour utiliser le calcul automatique":"Leave blank to use automatic calculation");
  const prayerNames={ar:{Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"},fr:{Fajr:"Fajr",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha"},en:{Fajr:"Fajr",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha"}};
  document.querySelectorAll("[data-prayer-key]").forEach(el=>{const key=el.dataset.prayerKey;el.textContent=prayerNames[currentLang]?.[key]||key});
  const alertNames={ar:{Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"},fr:{Fajr:"Fajr",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha"},en:{Fajr:"Fajr",Dhuhr:"Dhuhr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Isha"}};
  document.querySelectorAll(".prayer-alert-row strong").forEach(el=>{const key=el.closest("[data-prayer]")?.dataset.prayer;if(key)el.textContent=alertNames[currentLang]?.[key]||key});
 }
 function manualAdhanKey(){return "daleel-manual-adhan-times-v1:"+manualPrayerStorageKey().split(":").slice(-2).join(":")}
 function getManualAdhanTimes(){try{return JSON.parse(localStorage.getItem(manualAdhanKey())||"{}")}catch{return {}}}
 window.getManualAdhanTimes=getManualAdhanTimes;
 function renderAdhanRows(){
  const root=$id("manualAdhanRows");if(!root)return;const saved=getManualAdhanTimes();
  root.innerHTML=prayers.map(([key,ar,en])=>'<label class="manual-prayer-row"><span>'+ (currentLang==="ar"?ar:currentLang==="fr"?({Fajr:"Fajr",Dhuhr:"Dhohr",Asr:"Asr",Maghrib:"Maghrib",Isha:"Icha"}[key]):en) +'</span><input type="time" data-manual-adhan="'+key+'" value="'+(saved[key]||"")+'"><small>'+tr("auto")+'</small></label>').join("");
  root.querySelectorAll("[data-manual-adhan]").forEach(input=>input.addEventListener("change",()=>{
   const values=getManualAdhanTimes(),key=input.dataset.manualAdhan;if(input.value)values[key]=input.value;else delete values[key];
   localStorage.setItem(manualAdhanKey(),JSON.stringify(values));const status=$id("manualAdhanStatus");if(status)status.textContent=tr("adhanSaved");
   if(typeof syncNativePrayerSchedule==="function")syncNativePrayerSchedule();
  }));
 }
 function updateStats(data){if(!data)return;const v=$id("totalVisitors"),d=$id("totalDownloads");if(v)v.textContent=Number(data.visitors||0).toLocaleString("en-US");if(d)d.textContent=Number(data.downloads||0).toLocaleString("en-US")}
 async function stats(action){try{const r=await fetch("./api/stats",{method:action?"POST":"GET",headers:action?{"content-type":"application/json"}:undefined,body:action?JSON.stringify({action}):undefined,cache:"no-store"});if(r.ok)updateStats(await r.json())}catch{}}
 function init(){
  if(!$id("prayerSettingsPanel"))return;
  renderManualPrayerControls();renderAdhanRows();renderPrayerAlertSettings();
  const savedCountry=localStorage.getItem("daleel-country")||"Algeria",savedCity=localStorage.getItem("daleel-city")||"Constantine",savedMode=localStorage.getItem("daleel-location-mode")||"manual";
  const country=$id("prayerCountry"),countryManual=$id("prayerCountryManual"),city=$id("prayerCityManual"),mode=$id("prayerLocationMode");
  country?.addEventListener("change",()=>{if(country.value!=="Other"&&countryManual)countryManual.value=""});
  if(country)country.value=[...country.options].some(o=>o.value===savedCountry)?savedCountry:"Other";
  if(countryManual)countryManual.value=country?.value==="Other"?savedCountry:"";
  if(city)city.value=savedCity;if(mode)mode.value=savedMode;
  const adhan=$id("prayerAdhanEnabled"),iqama=$id("prayerIqamaEnabled"),delay=$id("prayerIqamaDelay");
  if(adhan)adhan.checked=adhanEnabled;if(iqama)iqama.checked=iqamaEnabled;if(delay)delay.value=String(iqamaDelayMinutes);
  const voice=$id("prayerAdhanVoice");if(voice)voice.value=localStorage.getItem("daleel-adhan-voice")||"sabah";
  $id("prayerSettingsShortcut")?.addEventListener("click",()=>{const body=$id("prayerSettingsBody"),panel=$id("prayerSettingsPanel"),toggle=$id("prayerSettingsToggle");if(body)body.hidden=false;if(toggle)toggle.setAttribute("aria-expanded","true");applyLanguage();panel?.scrollIntoView({behavior:"smooth",block:"start"});$id("prayerCountry")?.focus({preventScroll:true})});
  $id("prayerSettingsToggle")?.addEventListener("click",()=>{const body=$id("prayerSettingsBody"),toggle=$id("prayerSettingsToggle");body.hidden=!body.hidden;if(toggle)toggle.setAttribute("aria-expanded",String(!body.hidden));applyLanguage()});
  $id("closePrayerSettings")?.addEventListener("click",()=>{const body=$id("prayerSettingsBody"),toggle=$id("prayerSettingsToggle");if(body)body.hidden=true;if(toggle)toggle.setAttribute("aria-expanded","false");applyLanguage();$id("prayerSettingsPanel")?.scrollIntoView({behavior:"smooth",block:"start"});});
  $id("prayerApplyLocation")?.addEventListener("click",async()=>{
   const typedCountry=(countryManual?.value||"").trim(),countryValue=typedCountry||country?.value||"Algeria",cityValue=(city?.value||"").trim();
   if(!countryValue||!cityValue){$id("prayerSettingsStatus").textContent=currentLang==="ar"?"أدخل الدولة والمدينة أولاً.":"Enter both country and city first.";return}
   state.country=countryValue;state.cityLatin=cityValue;state.city=cityValue;state.locationMode="city";localStorage.removeItem("daleel-gps-lat");localStorage.removeItem("daleel-gps-lon");renderManualPrayerControls();renderAdhanRows();
   localStorage.setItem("daleel-country",countryValue);localStorage.setItem("daleel-city",cityValue);localStorage.setItem("daleel-location-mode","manual");
   if(mode)mode.value="manual";await loadPrayer();$id("prayerSettingsStatus").textContent=tr("locationSaved");
  });
  $id("prayerLocationMode")?.addEventListener("change",()=>{if(mode.value==="gps")$id("prayerSettingsStatus").textContent=currentLang==="ar"?"اضغط زر GPS لمنح الإذن وتحديد موقعك.":"Press the GPS button to grant permission and locate your device."});
  $id("prayerGpsSettings")?.addEventListener("click",()=>{
   if(!navigator.geolocation){$id("prayerSettingsStatus").textContent=tr("gpsFail");return}
   $id("prayerSettingsStatus").textContent=currentLang==="ar"?"جارٍ طلب إذن الموقع…":currentLang==="fr"?"Demande d’autorisation de localisation…":"Requesting location permission…";
   navigator.geolocation.getCurrentPosition(async p=>{
    state.lat=p.coords.latitude;state.lon=p.coords.longitude;state.locationMode="gps";localStorage.setItem("daleel-location-mode","gps");localStorage.setItem("daleel-gps-lat",String(state.lat));localStorage.setItem("daleel-gps-lon",String(state.lon));if(mode)mode.value="gps";
    await loadPrayer();$id("prayerSettingsStatus").textContent=tr("gpsOk");
   },()=>{$id("prayerSettingsStatus").textContent=tr("gpsFail")},{enableHighAccuracy:true,timeout:18000,maximumAge:60000});
  });
  $id("savePrayerSettings")?.addEventListener("click",()=>{
   adhanEnabled=!!adhan?.checked;iqamaEnabled=!!iqama?.checked;iqamaDelayMinutes=Math.max(1,Math.min(60,Number(delay?.value)||10));
   localStorage.setItem("daleel-adhan",adhanEnabled?"1":"0");localStorage.setItem("daleel-iqama",iqamaEnabled?"1":"0");localStorage.setItem("daleel-iqama-delay",String(iqamaDelayMinutes));
   localStorage.setItem("daleel-adhan-voice",voice?.value||"default");selectedAdhanVoice=voice?.value||selectedAdhanVoice;if(ADHAN_VOICES[selectedAdhanVoice])adhanAudio.src=ADHAN_VOICES[selectedAdhanVoice].url;
   localStorage.setItem("daleel-country",state.country||"Algeria");localStorage.setItem("daleel-city",state.cityLatin||"Constantine");
   if(typeof syncNativePrayerSchedule==="function")syncNativePrayerSchedule();
   $id("prayerSettingsStatus").textContent=tr("saved");
  });
  $id("resetPrayerSettings")?.addEventListener("click",()=>{
   ["daleel-manual-adhan-times-v1:"+manualPrayerStorageKey().split(":").slice(-2).join(":"),manualPrayerStorageKey()].forEach(k=>localStorage.removeItem(k));
   renderManualPrayerControls();renderAdhanRows();loadPrayer();
   $id("prayerSettingsStatus").textContent=currentLang==="ar"?"تمت استعادة المواقيت المحسوبة تلقائياً.":currentLang==="fr"?"Les horaires automatiques sont rétablis.":"Automatic prayer times restored.";
  });
  $id("prayerNotificationPermission")?.addEventListener("click",async()=>{
   const native=nativePrayerPlugin();let result;
   try{if(native?.requestNotificationPermission){const permission=await native.requestNotificationPermission();result=permission?.granted?"granted":"denied"}else result=await requestAdhanNotifications()}catch{result="error"}
   $id("nativeAlarmStatus").textContent=tr("permission")+result;
   if(typeof syncNativePrayerSchedule==="function")syncNativePrayerSchedule();
  });
  $id("prayerExactAlarmPermission")?.addEventListener("click",async()=>{
   const native=nativePrayerPlugin();if(!native){$id("nativeAlarmStatus").textContent=currentLang==="ar"?"هذا الخيار متاح داخل تطبيق Android المثبت.":currentLang==="fr"?"Cette option est disponible dans l’application Android installée.":"This option is available in the installed Android app.";return}
   try{const status=await native.status();if(status?.exactAlarmAllowed){$id("nativeAlarmStatus").textContent=currentLang==="ar"?"التنبيهات الدقيقة مسموح بها بالفعل.":"Exact alarms are already allowed."}else{await native.openExactAlarmSettings();$id("nativeAlarmStatus").textContent=currentLang==="ar"?"فعّل السماح بالتنبيهات الدقيقة ثم ارجع إلى التطبيق.":currentLang==="fr"?"Autorisez les alarmes exactes puis revenez à l’application.":"Allow exact alarms, then return to the app."}}catch{$id("nativeAlarmStatus").textContent=currentLang==="ar"?"تعذر فتح إعدادات التنبيهات الدقيقة.":"Could not open exact alarm settings."}
  });
  $id("manualPrayerRows")?.addEventListener("change",()=>{$id("manualPrayerStatus").textContent=tr("manualSaved");if(typeof syncNativePrayerSchedule==="function")syncNativePrayerSchedule()});
  if(!localStorage.getItem("daleel-visitor-counted-v1")){localStorage.setItem("daleel-visitor-counted-v1","1");stats("visit")}setTimeout(()=>stats(null),1200);
  window.addEventListener("appinstalled",()=>stats("download"));
  document.addEventListener("daleel:language",applyLanguage);
  document.querySelectorAll(".language-switch [data-language]").forEach(b=>b.addEventListener("click",()=>setTimeout(applyLanguage,0)));
  applyLanguage();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();

/* Prayer-time recovery: retry independently if the main initializer stalls. */
(()=>{
 const loadFallback=async()=>{
  const grid=document.getElementById("prayerGrid");
  if(!grid)return;
  const text=(grid.textContent||"").trim();
  if(!/جارٍ تحميل|Loading prayer/i.test(text))return;
  try{
   if(typeof loadPrayer==="function"){
    await Promise.race([loadPrayer(),new Promise((_,reject)=>setTimeout(()=>reject(new Error("prayer timeout")),11000))]);
    if(!/جارٍ تحميل|Loading prayer/i.test(grid.textContent||""))return;
   }
  }catch(error){console.warn("Prayer loader retry:",error?.message||"failed")}
  try{
   const city=(typeof state!=="undefined"&&state.cityLatin)||"Constantine";
   const method=(typeof state!=="undefined"&&state.method)||19;
   const school=(typeof state!=="undefined"&&state.school)||0;
   const url=new URL("https://api.aladhan.com/v1/timingsByCity");
   url.searchParams.set("city",city);url.searchParams.set("country","Algeria");
   url.searchParams.set("method",String(method));url.searchParams.set("school",String(school));
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
   let response;
   try{response=await fetch(url,{cache:"no-store",signal:controller.signal})}finally{clearTimeout(timer)}
   if(!response.ok)throw new Error("HTTP "+response.status);
   const payload=await response.json();
   if(payload.code!==200||!payload.data?.timings)throw new Error("Invalid prayer-time response");
   if(typeof renderPrayer==="function")renderPrayer(payload.data);
   else{
    const prayers=[["الفجر","Fajr","🌅"],["الشروق","Sunrise","☀️"],["الظهر","Dhuhr","🌞"],["العصر","Asr","🌤️"],["المغرب","Maghrib","🌇"],["العشاء","Isha","🌙"]];
    grid.innerHTML=prayers.map(([name,key,icon])=>'<div class="prayer-item"><span class="prayer-icon" aria-hidden="true">'+icon+'</span><strong>'+name+'</strong><span>'+String(payload.data.timings[key]||"—").replace(/\s*\([^)]*\)/g,"")+'</span></div>').join("");
    const strip=document.getElementById("prayerStrip");
    if(strip)strip.innerHTML=prayers.map(([name,key])=>'<span>'+name+' '+String(payload.data.timings[key]||"—")+'</span>').join("");
    const next=document.getElementById("nextPrayer");if(next)next.textContent="تم تحديث مواقيت الصلاة";
   }
   try{localStorage.setItem("dalee-prayer-cache",JSON.stringify({date:new Date().toISOString().slice(0,10),data:payload.data,city:"قسنطينة",mode:"city"}))}catch{}
  }catch(error){
   console.error("Prayer-time recovery failed:",error?.message||error);
   if(/جارٍ تحميل|Loading prayer/i.test(grid.textContent||""))grid.textContent="تعذر تحميل المواقيت الآن. تحقق من الاتصال ثم اضغط «تحديث المواقيت».";
  }
 };
 const schedule=()=>{setTimeout(loadFallback,9000);window.addEventListener("online",()=>setTimeout(loadFallback,800));};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",schedule,{once:true});else schedule();
})();

/* Recovery layer: delegated navigation and reliable intro exit. */
(()=>{
  const install=()=>{
    document.addEventListener("keydown",event=>{
      if(event.key==="Escape"){
        const panel=document.getElementById("contentPanel");
        if(panel&&!panel.hidden){panel.hidden=true;}
      }
    });
    document.addEventListener("click",event=>{
      const target=event.target instanceof Element?event.target:null;
      if(!target)return;
      const closePanel=target.closest("#closePanel");
      if(closePanel){
        event.preventDefault();
        event.stopImmediatePropagation();
        const panel=document.getElementById("contentPanel");
        if(panel)panel.hidden=true;
        return;
      }
      const skip=target.closest("#introSkip");
      if(skip){
        event.preventDefault();
        const intro=document.getElementById("intro");
        const video=document.getElementById("introVideo");
        video?.pause();
        if(intro){intro.classList.add("done");setTimeout(()=>intro.remove(),250);}
        document.getElementById("mainContent")?.scrollIntoView({behavior:"smooth",block:"start"});
        return;
      }
      const button=target.closest("[data-panel]");
      if(!button)return;
      const key=button.dataset.panel;
      const item=window.daleelPanels?.[key];
      if(!item)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      try{
        if(typeof window.openPanel==="function")window.openPanel(key);
        else{
          const title=document.getElementById("contentTitle");
          const body=document.getElementById("contentBody");
          const panel=document.getElementById("contentPanel");
          if(title)title.textContent=item[0];
          if(body)body.innerHTML=item[1];
          if(panel){panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});}
        }
      }catch(error){
        const panel=document.getElementById("contentPanel");
        const title=document.getElementById("contentTitle");
        const body=document.getElementById("contentBody");
        if(panel)panel.hidden=false;
        if(title)title.textContent=item[0]||"الخدمة";
        // Keep the requested service readable and available even if its optional
        // interactive setup fails. Never replace the service with a blank error panel.
        if(body)body.innerHTML=item[1];
        if(panel){panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});}
        console.error("Panel recovery (content preserved):",error);
      }
    },true);

    const intro=document.getElementById("intro");
    const video=document.getElementById("introVideo");
    if(intro&&video){
      video.muted=true;video.defaultMuted=true;video.playsInline=true;
      video.setAttribute("playsinline","");
      const tryPlay=()=>video.play().catch(()=>{
        intro.classList.add("intro-video-tap-required");
        const status=document.getElementById("introVideoStatus");
        if(status)status.textContent="اضغط على الفيديو لبدء العرض، أو اختر الدخول إلى المنصة.";
      });
      video.addEventListener("click",tryPlay);
      if(video.readyState>=2)tryPlay();
      else video.addEventListener("loadeddata",tryPlay,{once:true});
      video.addEventListener("error",()=>{
        intro.classList.add("intro-video-error");
        const status=document.getElementById("introVideoStatus");
        if(status)status.textContent="تعذر تحميل الفيديو حالياً. يمكنك الدخول إلى المنصة مباشرة.";
      },{once:true});
    }
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install,{once:true});
  else install();
})();

// Notifications panel repair build marker: 2026-12-14.
