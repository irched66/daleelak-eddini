# Native Android prayer alarm module

These Java sources are a Capacitor Android integration template. After running `npx cap add android`, copy the Java files into:

`android/app/src/main/java/dz/anrsh/daleelak/`

Merge `app/src/main/AndroidManifest-prayer-snippet.xml` into the generated manifest (do not replace the manifest). Ensure AndroidX Core is available; Capacitor Android normally provides it.

The plugin is registered by `MainActivity.java`. It exposes:
- `PrayerAlarm.status()`
- `PrayerAlarm.requestNotificationPermission()`
- `PrayerAlarm.openExactAlarmSettings()`
- `PrayerAlarm.scheduleDaily({prayers, timezone, adhanEnabled, iqamaEnabled})`
- `PrayerAlarm.cancelAll()`

Each prayer object uses `{key, name, hour, minute, adhan, iqama, delay}`. The scheduler stores the schedule locally and schedules the next eight days. The receiver refreshes the rolling schedule after each alarm and the boot receiver restores it after reboot/time changes.

Important limitations:
- This first native milestone posts system notifications; it does not yet play a full adhan audio file.
- Android exact-alarm access and notification permission must be granted by the user.
- OEM battery restrictions (including Infinix/XOS) may still affect delivery and require on-device testing.
- The Java template has not yet been compiled against a generated Android project. Do not distribute an APK until it is compiled and tested.
