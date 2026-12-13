# إطلاق منصة دليلك الديني

## الموقع المنشور
- Cloudflare Pages project: `dalilek-anrsh`
- Production URL: https://dalilek-anrsh.pages.dev
- GitHub source: `irched66/daleelak-eddini` (branch `main`)
- Latest verified deployment at the time of this update: `1ecc9aaf` — deployment stage `success`; Pages Functions enabled.

## قاعدة البيانات والإدارة
- D1 database: `daleelak_eddini` (WEUR)
- Pages Function route: `functions/api/[[path]].js`
- D1 binding in Pages: `DB`
- The first-admin setup endpoint is `/api/admin/setup`; it is exposed in the site UI under **دخول المشرف** only while the admin table is empty.
- The production and preview Pages environments have a generated `BOOTSTRAP_SECRET` secret. Use the one-time value supplied privately to the site owner in the setup form. Choose a private email and a password of at least 14 characters. Do not send the password in chat.
- After successful account creation, ask the maintainer to remove `BOOTSTRAP_SECRET` from Cloudflare Pages environment variables. The endpoint refuses further setup once an administrator exists.

## إدارة المحتوى
The administrator signs in through the same-origin Pages Function. The editor can save published content or drafts. Public visitors can read only published archive items. No credentials or admin password are stored in the repository.

## مواقيت الولايات الـ69
The site offers all 69 wilayas and uses AlAdhan calculation method 19 (Algeria) by default. A live check on 11-12-2026 queried all 69 city names; all 69 responses returned HTTP success and the five required prayer times. This verifies API response coverage, not official religious approval or exact local mosque timetables. The AlAdhan provider itself warns that its timings may not always match local mosques or government authorities. Always compare with the official local timetable. See https://aladhan.com/prayer-times-api.

The automated test is in `scripts/verify-prayer-cities.mjs`; it uses the local Algeria date and fails when a city lacks a valid response.

## GitHub Actions
- `Validate Daleelak Eddini` checks JavaScript syntax, manifest JSON, required files and all 69 prayer API responses.
- `Deploy Daleelak Eddini to Cloudflare Pages` is a manual workflow using `cloudflare/wrangler-action@v3`. It requires `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in GitHub Actions secrets.
- A previous validation run failed because of an escaped newline in the test script; the script was corrected afterwards, but a successful subsequent GitHub Actions run has not yet been observed.

## الوسائط
The original intro video, original logo, background images and adhan audio are still not confirmed in the deployed repository. Do not replace the approved logo with a generated substitute.


## المساعد الديني الذكي
- The assistant uses Cloudflare Workers AI through the Pages Function route `POST /api/religious-assistant`.
- In Cloudflare Dashboard, open Workers & Pages → Pages → `dalilek-anrsh` → Settings → Functions → Production → Bindings → Add → Workers AI. Set the variable name to `AI`, save, and redeploy. Repeat for Preview if preview deployments are used.
- No provider API key is placed in the browser or repository. The model is `@cf/meta/llama-3.1-8b-instruct-fast`; usage is subject to Cloudflare Workers AI account limits and pricing. The endpoint has a per-IP request limit and hashes IPs before storing rate-limit records.
