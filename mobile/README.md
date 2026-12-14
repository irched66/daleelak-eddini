# دليلك الديني — مساحة Android مستقلة

هذه مساحة Android معزولة عن الموقع الحالي. في مرحلة النموذج الأولي يفتح غلاف Capacitor الموقع المنشور من نفس النطاق حتى تبقى مسارات API والجلسات الحالية متوافقة؛ لا ننقل قاعدة البيانات ولا ننسخ بياناتها.

## إعداد بيئة البناء

يتطلب Node.js LTS وAndroid Studio وAndroid SDK.

```sh
cd mobile
npm install
npm run copy-web
npx cap add android
npm run install-native
npx cap sync android
npx cap open android
```

يقوم `install-native` بنسخ ملفات Kotlin/Java الخاصة بالتنبيهات إلى مشروع Android المنشأ ودمج صلاحيات المنبّهات ومستقبلات إعادة التشغيل في AndroidManifest.xml. لا تستبدل ملف manifest يدوياً.

## النموذج الأولي ومصدر الواجهة

يستخدم غلاف Capacitor حالياً `https://dalilek-anrsh.pages.dev` لعرض المنصة الحالية حتى تبقى مسارات API والجلسات متوافقة. يحتفظ `mobile/www` بنسخة من واجهة المنصة وملفاتها، لكنه ليس مصدر العرض في إعداد النموذج الأولي الحالي. قبل الإصدار سننقل الواجهة إلى حزمة محلية ونضبط API/CORS والجلسات بطريقة آمنة، ثم نختبرها.

## التنبيهات الأصلية

المكوّن الأصلي يوفّر حالة صلاحيات التنبيه، طلب إذن الإشعارات، فتح إعدادات Exact Alarms، جدولة مواقيت الصلاة والإقامة لمدة متحركة، واستعادة الجدولة بعد إعادة التشغيل وتغيير الوقت/المنطقة الزمنية.

الواجهة البرمجية الأصلية:
- `PrayerAlarm.status()`
- `PrayerAlarm.requestNotificationPermission()`
- `PrayerAlarm.openExactAlarmSettings()`
- `PrayerAlarm.scheduleDaily({prayers, timezone, adhanEnabled, iqamaEnabled})`
- `PrayerAlarm.cancelAll()`

كل عنصر صلاة: `{key, name, hour, minute, adhan, iqama, delay}`.

## ما لم يكتمل بعد

- هذا المكوّن يرسل إشعارات النظام؛ لا يشغّل بعد ملف الأذان الصوتي كاملاً.
- ربط واجهة المنصة بالمكوّن الأصلي واختباره يحتاج معاينة Android مبنية من هذا الفرع؛ الموقع المنشور الحالي لم يتغير ولن يحمل تعديلات هذا الفرع.
- لم يُنشأ APK ولم يُختبر المشروع بعد على Android Studio أو Infinix X6525 / Android 13.
- أذونات Android الدقيقة وإشعارات النظام مطلوبة، وقد تؤثر قيود XOS للبطارية والتشغيل التلقائي.
- لا تُغيّر إعدادات Cloudflare أو D1 من هذه المساحة، ولا تُحذف المنصة الحالية ولا يُغيّر فرع `main` قبل موافقة صريحة.
