package dz.anrsh.daleelak;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

final class PrayerAlarmScheduler {
  static final String PREFS = "daleel_prayer_alarms";
  static final String KEY = "scheduled_events";
  private PrayerAlarmScheduler() {}

  static void cancel(Context context) {
    String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
    if (raw == null) return;
    try {
      JSONArray events = new JSONObject(raw).optJSONArray("events");
      if (events == null) return;
      AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
      for (int i = 0; i < events.length(); i++) {
        String id = events.getJSONObject(i).optString("id", "");
        if (id.isEmpty()) continue;
        PendingIntent pi = PendingIntent.getBroadcast(context, requestCode(id),
          new Intent(context, PrayerAlarmReceiver.class), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pi != null) { manager.cancel(pi); pi.cancel(); }
      }
    } catch (Exception ignored) { }
  }

  static void schedule(Context context) throws Exception {
    String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
    if (raw == null) return;
    JSONArray events = new JSONObject(raw).getJSONArray("events");
    AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    for (int i = 0; i < events.length(); i++) {
      JSONObject event = events.getJSONObject(i);
      String id = event.getString("id");
      long at = event.getLong("at");
      if (at <= System.currentTimeMillis() + 1000) continue;
      add(context, manager, id, at, event.optString("prayer", "الصلاة"), event.optString("type", "adhan"), event.optString("audioUrl", ""), (float) event.optDouble("volume", 1.0), event.optBoolean("muted", false), event.optBoolean("stopOnFlip", false), event.optBoolean("vibrate", true));
    }
  }

  private static int requestCode(String id) { return id.hashCode() & 0x7fffffff; }

  private static void add(Context context, AlarmManager manager, String id, long at, String prayer, String type, String audioUrl, float volume, boolean muted, boolean stopOnFlip, boolean vibrate) {
    Intent intent = new Intent(context, PrayerAlarmReceiver.class);
    intent.putExtra("id", id); intent.putExtra("prayer", prayer); intent.putExtra("type", type);
    intent.putExtra("audioUrl", audioUrl); intent.putExtra("volume", Math.max(0f, Math.min(1f, volume))); intent.putExtra("muted", muted); intent.putExtra("stopOnFlip", stopOnFlip); intent.putExtra("vibrate", vibrate);
    PendingIntent pending = PendingIntent.getBroadcast(context, requestCode(id), intent,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (Build.VERSION.SDK_INT >= 23) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
    else manager.setExact(AlarmManager.RTC_WAKEUP, at, pending);
  }
}
