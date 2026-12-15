package dz.daleelak.eddini;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;

public class AdhanPlaybackService extends Service implements SensorEventListener {
    private static final String CHANNEL = "daleelak_adhan_playback";
    private static final int NOTIFICATION_ID = 702;
    private MediaPlayer player;
    private SensorManager sensorManager;
    private Sensor accelerometer;

    @Override public void onCreate() {
        super.onCreate();
        createChannel();
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        releasePlayer();
        if (sensorManager != null) sensorManager.unregisterListener(this);
        sensorManager = null;
        accelerometer = null;
        String raw = intent == null ? null : intent.getStringExtra("event");
        if (raw == null) { stopSelf(); return START_NOT_STICKY; }
        try {
            JSONObject event = new JSONObject(raw);
            String prayer = event.optString("prayer", "الصلاة");
            if (event.optBoolean("stopOnFlip", false)) {
                sensorManager = (SensorManager)getSystemService(SENSOR_SERVICE);
                accelerometer = sensorManager == null ? null : sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
                if (accelerometer != null) sensorManager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_NORMAL);
            }
            startForeground(NOTIFICATION_ID, buildNotification(prayer));
            if (event.optBoolean("muted", false) || event.optDouble("volume", 1.0) <= 0) {
                stopSelf(); return START_NOT_STICKY;
            }
            String url = event.optString("audioUrl", "");
            if (url.isEmpty()) { stopSelf(); return START_NOT_STICKY; }
            final MediaPlayer currentPlayer = new MediaPlayer();
            player = currentPlayer;
            currentPlayer.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            float volume = (float)Math.max(0, Math.min(1, event.optDouble("volume", 1.0)));
            currentPlayer.setVolume(volume, volume);
            currentPlayer.setDataSource(url);
            currentPlayer.setOnPreparedListener(mp -> {
                if (player == mp) mp.start();
                else mp.release();
            });
            currentPlayer.setOnCompletionListener(mp -> { if (player == mp) stopSelf(startId); });
            currentPlayer.setOnErrorListener((mp, what, extra) -> {
                if (player == mp) stopSelf(startId);
                return true;
            });
            currentPlayer.prepareAsync();
        } catch (Exception e) { stopSelf(); }
        return START_NOT_STICKY;
    }

    private Notification buildNotification(String prayer) {
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent pi = open == null ? null : PendingIntent.getActivity(this, 1, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("حان الآن وقت صلاة " + prayer)
            .setContentText("دليلك الديني")
            .setContentIntent(pi).setOngoing(true).setSilent(true).build();
    }

    static void postIqamaNotification(Context context, String prayer) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel("daleelak_iqama",
                "تنبيهات الإقامة", NotificationManager.IMPORTANCE_HIGH);
            manager.createNotificationChannel(channel);
        }
        // NotificationCompat also supports the app's minSdk (23); do not silently
        // disable iqama reminders on Android versions below API 26.
        Notification notification = new NotificationCompat.Builder(context, "daleelak_iqama")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("موعد الإقامة")
            .setContentText("حان موعد إقامة صلاة " + prayer)
            .setAutoCancel(true).build();
        manager.notify(prayer.hashCode(), notification);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            NotificationChannel channel = new NotificationChannel(CHANNEL,
                "تشغيل الأذان", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("تشغيل صوت الأذان عند دخول وقت الصلاة");
            channel.setSound(null, null);
            manager.createNotificationChannel(channel);
        }
    }

    @Override public void onSensorChanged(SensorEvent event) {
        if (event.values != null && event.values.length >= 3 && event.values[2] < -7.5f) stopSelf();
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    private void releasePlayer() {
        MediaPlayer old = player;
        player = null;
        if (old != null) {
            try { if (old.isPlaying()) old.stop(); } catch (Exception ignored) {}
            try { old.reset(); } catch (Exception ignored) {}
            try { old.release(); } catch (Exception ignored) {}
        }
    }

    @Override public void onDestroy() {
        if (sensorManager != null) sensorManager.unregisterListener(this);
        releasePlayer();
        stopForeground(true);
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
