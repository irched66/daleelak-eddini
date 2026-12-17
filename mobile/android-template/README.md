# Native Android prayer alarm module

These Java sources are a Capacitor Android integration template. After running `npx cap add android`, copy the Java files into:

`android/app/src/main/java/dz/anrsh/daleelak/`

Merge `app/src/main/AndroidManifest-prayer-snippet.xml` into the generated manifest (do not replace the manifest). Ensure AndroidX Core is available; Capacitor Android normally provides it.

The plugin is registered by `MainActivity.java`. It exposes:
- `PrayerAlarm.status()`
- `PrayerAlarm.requestNotificationPermission()`
- `PrayerAlarm.openExactAlarmSettings()`
- `PrayerAlarm.scheduleEvents({events})`
- `PrayerAlarm.stopAdhan()`
- `PrayerAlarm.cancelAll()`

Each event uses `{id, at, prayer, type, audioUrl, volume, muted, stopOnFlip}`, where `at` is a Unix timestamp in milliseconds and `type` is `adhan` or `iqama`. Events are persisted locally and restored after reboot/time changes. Adhan events start a foreground media-playback service, play the selected HTTPS recording, vibrate while playing, and show an Android notification with a working stop action. The web app refreshes the next seven days when prayer data or settings change.

Important limitations:
- Adhan playback currently streams the selected HTTPS audio file; offline native audio storage is not implemented yet.
- Android exact-alarm access and notification permission must be granted by the user.
- OEM battery restrictions (including Infinix/XOS) may still affect delivery and require on-device testing.
- The Java template compiled successfully in the generated Android debug APK build. Do not treat background delivery as verified until the APK passes on-device tests.
