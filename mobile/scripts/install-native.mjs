import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const here = resolve('.');
const source = resolve(here, 'android-template/app/src/main/java/dz/anrsh/daleelak');
const target = resolve(here, 'android/app/src/main/java/dz/anrsh/daleelak');
const files = ['MainActivity.java', 'PrayerAlarmPlugin.java', 'PrayerAlarmScheduler.java', 'PrayerAlarmReceiver.java', 'PrayerBootReceiver.java', 'AdhanPlaybackService.java'];

mkdirSync(target, { recursive: true });
for (const file of files) cpSync(resolve(source, file), resolve(target, file));

const manifestPath = resolve(here, 'android/app/src/main/AndroidManifest.xml');
let manifest = readFileSync(manifestPath, 'utf8');
const permissions = [
  '  <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />',
  '  <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />',
  '  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
  '  <uses-permission android:name="android.permission.VIBRATE" />',
  '  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
  '  <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />'
];
for (const permission of permissions) {
  const name = permission.match(/android:name="([^"]+)"/)[1];
  if (!manifest.includes(name)) manifest = manifest.replace('</manifest>', permission + '\n</manifest>');
}
const receivers = `
        <service android:name="dz.anrsh.daleelak.AdhanPlaybackService" android:enabled="true" android:exported="false" android:foregroundServiceType="mediaPlayback" />
        <receiver android:name="dz.anrsh.daleelak.PrayerAlarmReceiver" android:enabled="true" android:exported="false" />
        <receiver android:name="dz.anrsh.daleelak.PrayerBootReceiver" android:enabled="true" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />
            </intent-filter>
        </receiver>
`;
if (!manifest.includes('dz.anrsh.daleelak.PrayerAlarmReceiver')) {
  manifest = manifest.replace('</application>', receivers + '\n    </application>');
}
writeFileSync(manifestPath, manifest);
console.log('Installed native prayer alarm sources and merged manifest permissions/receivers.');
