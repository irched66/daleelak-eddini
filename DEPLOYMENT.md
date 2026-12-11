# إطلاق منصة دليلك الديني

## الاستضافة
يوجد مشروع Cloudflare Pages باسم `dalilek-anrsh` على الحساب المرتبط، وعنوانه:
https://dalilek-anrsh.pages.dev

أُضيف سير عمل GitHub Actions للنشر من فرع `main`. قبل أول تشغيل، أضف في GitHub > Settings > Secrets and variables > Actions:
- `CLOUDFLARE_API_TOKEN`: رمز مخصص بصلاحية Cloudflare Pages: Edit للحساب المقصود فقط.
- `CLOUDFLARE_ACCOUNT_ID`: معرّف الحساب.

لا تضع الرمز داخل الملفات أو المحادثات. بعد حفظ السرّين، شغّل workflow "Deploy Daleelak Eddini to Cloudflare Pages" أو ادفع commit جديداً.

## قاعدة البيانات والمشرف
تم إنشاء D1 باسم `daleelak_eddini` في منطقة WEUR، وإعداد الجداول:
- admin_users وadmin_sessions
- login_attempts وadmin_audit_log
- site_content

كود Worker في `worker/index.js` وملف الربط في `wrangler.toml`. لم يُنشر الـWorker بعد، ولم يُنشأ حساب مشرف بعد. بعد نشره، اضبط سرّاً عشوائياً قوياً باسم `BOOTSTRAP_SECRET` باستخدام Cloudflare Worker Secrets، ثم نفّذ طلب التهيئة الأول مرة واحدة من نفس النطاق. اختر كلمة مرور طويلة (14 حرفاً على الأقل). بعد إنشاء أول مشرف، احذف سرّ التهيئة من إعدادات Worker فوراً. لا توجد كلمة مرور افتراضية أو تسجيل مفتوح للزوار.

أوامر النشر من جهاز المطوّر:
```bash
npx wrangler deploy
npx wrangler secret put BOOTSTRAP_SECRET
```
اضبط السرّ قبل فتح مسار التهيئة الأولية. اربط Worker بمسار API الخاص بالموقع أو نطاقه نفسه قبل استخدام لوحة الإدارة.

## فحص مواقيت الولايات
الملف `scripts/verify-prayer-cities.mjs` يفحص استجابة AlAdhan لجميع أسماء الولايات/المدن الـ69 باستخدام طريقة الجزائر (19)، ويوقف فحص GitHub Actions إذا تعذّر جلب وقت أساسي لأي مدينة. هذا اختبار اتصال/تغطية API وليس تصديقاً رسمياً للمواقيت؛ يجب مطابقة النتائج مع الرزنامة المحلية أو المسجد/الجهة الرسمية. قد تختلف طريقة الحساب أو التوقيت المحلي.

## الوسائط الأصلية
لا تُنشأ ملفات الفيديو أو الشعار أو صوت الأذان من مسارات وهمية. يجب إضافة الملفات الأصلية إلى:
- `assets/intro-opening.mp4`
- `assets/mosque.webp`
- `assets/interior.webp`
- `assets/prophets-mosque.webp`
- `assets/adhan.mp3`

لا يوجد في المستودع حالياً دليل على وجود هذه الملفات. الشعار الأصلي لم يُستبدل بأي شعار مؤقت.
