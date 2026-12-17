# دليلك الديني — مساحة Android مستقلة

هذه مساحة Android معزولة عن الموقع الحالي. لا ننقل قاعدة البيانات ولا نغيّر مشروع ANRSH MAGAZINE أو ANRSH DIGITAL.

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

يقوم `install-native` بنسخ ملفات Java الخاصة بتنبيهات الصلاة وخدمة تشغيل الأذان إلى مشروع Android ودمج الصلاحيات ومستقبلات إعادة التشغيل في AndroidManifest.xml. لا تستبدل ملف manifest يدوياً.

## مصدر واجهة نسخة Android

غلاف Capacitor مضبوط على معاينة فرع الإصلاح `repair-notifications-2026-12-17` عبر `https://repair-notifications-2026-12-17.dalilek-anrsh.pages.dev`، وليس على الموقع الإنتاجي القديم. يجب أن تكون معاينة الفرع منشورة ومتاحة قبل اختبار التطبيق. لا يُغيّر هذا الإعداد الموقع العام ولا قاعدة بياناته.

## الأذان الأصلي في Android

- تُجلب مواقيت الأيام السبعة القادمة وتُجدول كمنبهات Android دقيقة.
- تُستعاد المواعيد بعد إعادة تشغيل الهاتف أو تغيير الساعة/المنطقة الزمنية.
- عند وقت الصلاة، يستقبل Android الحدث ويبدأ خدمة تشغيل أمامية للصوت، مع إشعار نظام يتضمن إجراء «إيقاف الأذان».
- يهتز الهاتف أثناء تشغيل الأذان، ويتوقف الاهتزاز عند انتهاء الصوت أو إيقافه.
- يحتاج الأذان الصوتي إلى اتصال بالإنترنت حالياً؛ التخزين الأصلي للتسجيلات للاستماع دون إنترنت لم يكتمل.
- يجب منح إذن الإشعارات والسماح بالتنبيهات الدقيقة من إعدادات Android. قد تتطلب أجهزة Infinix/XOS أيضاً السماح بالتشغيل التلقائي وإلغاء تقييد البطارية.

الواجهة البرمجية الأصلية:
- `PrayerAlarm.status()`
- `PrayerAlarm.requestNotificationPermission()`
- `PrayerAlarm.openExactAlarmSettings()`
- `PrayerAlarm.scheduleEvents({events})`
- `PrayerAlarm.stopAdhan()`
- `PrayerAlarm.cancelAll()`

كل حدث يستخدم `{id, at, prayer, type, audioUrl, volume, muted, stopOnFlip}`؛ `at` توقيت Unix بالميلي ثانية، و`type` إما `adhan` أو `iqama`.

## بناء APK تجريبي تلقائياً

يوجد مسار GitHub Actions باسم `Android debug APK`. شغّله من تبويب Actions بعد دفع فرع الإصلاح؛ ينشئ مشروع Capacitor Android، يدمج ملفات الأذان الأصلية، ثم يبني APK تجريبياً ويرفعه كملف artifact. هذا لا يغني عن تثبيته واختباره على الهاتف.

## التحقق قبل التسليم

نجاح بناء APK لا يثبت وحده وصول الأذان على الهاتف. يجب تثبيت النسخة التجريبية، منح الأذونات، وجدولة أذان قادم، ثم اختبار إغلاق الشاشة والخروج من التطبيق وإعادة تشغيل الهاتف على جهاز Android 13. لم يُعتمد الإصدار النهائي قبل هذا الاختبار الواقعي.
