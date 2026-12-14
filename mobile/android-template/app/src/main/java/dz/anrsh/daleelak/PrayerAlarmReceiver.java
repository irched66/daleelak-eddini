package dz.anrsh.daleelak;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

public class PrayerAlarmReceiver extends BroadcastReceiver {
  static final String CHANNEL = "daleel_prayer_times";

  @Override public void onReceive(Context context, Intent intent) {
    String id = intent.getStringExtra("id");
    String prayer = intent.getStringExtra("prayer");
    String type = intent.getStringExtra("type");
    if (id == null || prayer == null || type == null) return;
    createChannel(context);
    String title = "دليلك الديني";
    String body = "adhan".equals(type)
      ? "حان الآن وقت صلاة " + prayer + "\nإِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا — النساء: 103"
      : "حان الآن وقت إقامة صلاة " + prayer;
    NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(context.getApplicationInfo().icon)
      .setContentTitle(title).setContentText(body).setStyle(new NotificationCompat.BigTextStyle().bigText(body))
      .setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true).setOnlyAlertOnce(true);
    try { NotificationManagerCompat.from(context).notify(id.hashCode(), notification.build()); }
    catch (SecurityException ignored) { }
    try { PrayerAlarmScheduler.schedule(context); } catch (Exception ignored) { }
  }

  private void createChannel(Context context) {
    if (Build.VERSION.SDK_INT >= 26) {
      NotificationChannel channel = new NotificationChannel(CHANNEL, "مواقيت الصلاة والإقامة", NotificationManager.IMPORTANCE_HIGH);
      channel.setDescription("تنبيهات مواقيت الصلاة والإقامة من دليلك الديني");
      context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }
  }
}
