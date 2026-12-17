import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const here = resolve('.');
const source = resolve(here, 'android-template/app/src/main/java/dz/anrsh/daleelak');
const target = resolve(here, 'android/app/src/main/java/dz/anrsh/daleelak');
const files = ['MainActivity.java', 'PrayerAlarmPlugin.java', 'PrayerAlarmScheduler.java', 'PrayerAlarmReceiver.java', 'PrayerBootReceiver.java', 'AdhanPlaybackService.java'];

mkdirSync(target, { recursive: true });
for (const file of files) cpSync(resolve(source, file), resolve(target, file));

const logoSvgPath = resolve(here, 'www/brand-logo.svg');
const logoSvg = readFileSync(logoSvgPath, 'utf8');
const logoBase64 = logoSvg.split('href="data:image/jpeg;base64,')[1]?.split('"')[0];
if (!logoBase64) throw new Error('Approved ANRSH logo image is missing from brand-logo.svg');
const drawableDir = resolve(here, 'android/app/src/main/res/drawable-nodpi');
mkdirSync(drawableDir, { recursive: true });
const sourceLogo = resolve(drawableDir, 'ic_launcher_source.jpg');
const launcherLogo = resolve(drawableDir, 'ic_launcher.jpg');
writeFileSync(sourceLogo, Buffer.from(logoBase64, 'base64'));
// The supplied JPEG is a 512px gray canvas with the approved ANRSH mark in
// its upper central strip. Crop that mark and center it on a navy square.
execFileSync('convert', [sourceLogo, '-crop', '128x48+128+0', '+repage',
  '-background', '#08283e', '-gravity', 'center', '-extent', '128x128',
  '-resize', '512x512', launcherLogo]);
rmSync(sourceLogo, { force: true });

const manifestPath = resolve(here, 'android/app/src/main/AndroidManifest.xml');
let manifest = readFileSync(manifestPath, 'utf8');
manifest = manifest.replaceAll('android:icon="@mipmap/ic_launcher"', 'android:icon="@drawable/ic_launcher"').replaceAll('android:roundIcon="@mipmap/ic_launcher"', 'android:roundIcon="@drawable/ic_launcher"');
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
console.log('Installed the approved ANRSH launcher logo, native prayer alarms, and manifest permissions/receivers.');
