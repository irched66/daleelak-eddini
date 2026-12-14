package dz.anrsh.daleelak;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;

final class PrayerAlarmScheduler {
  static final String PREFS = "daleel_prayer_alarms";
  static final String KEY = "daily_schedule";
  private PrayerAlarmScheduler() {}

  static void cancel(Context context) {
    AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    for (int i = 0; i < 600; i++) {
      PendingIntent pi = PendingIntent.getBroadcast(context, i, new Intent(context, PrayerAlarmReceiver.class),
        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
      if (pi != null) { manager.cancel(pi); pi.cancel(); }
    }
  }

  static void schedule(Context context) throws Exception {
    String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null);
    if (raw == null) return;
    JSONObject config = new JSONObject(raw);
    JSONArray prayers = config.getJSONArray("prayers");
    TimeZone zone = TimeZone.getTimeZone(config.optString("timezone", "Africa/Algiers"));
    boolean adhanEnabled = config.optBoolean("adhanEnabled", true);
    boolean iqamaEnabled = config.optBoolean("iqamaEnabled", true);
    AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    Calendar day = Calendar.getInstance(zone);
    day.set(Calendar.HOUR_OF_DAY, 0); day.set(Calendar.MINUTE, 0);
    day.set(Calendar.SECOND, 0); day.set(Calendar.MILLISECOND, 0);
    SimpleDateFormat dateFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    dateFormat.setTimeZone(zone);
    for (int offset = 0; offset < 8; offset++) {
      Calendar date = (Calendar) day.clone();
      date.add(Calendar.DAY_OF_YEAR, offset);
      String dateKey = dateFormat.format(date.getTime());
      for (int i = 0; i < prayers.length(); i++) {
        JSONObject prayer = prayers.getJSONObject(i);
        String key = prayer.getString("key");
        String name = prayer.optString("name", key);
        int hour = prayer.getInt("hour"), minute = prayer.getInt("minute");
        Calendar at = (Calendar) date.clone();
        at.set(Calendar.HOUR_OF_DAY, hour); at.set(Calendar.MINUTE, minute);
        long prayerAt = at.getTimeInMillis();
        if (adhanEnabled && prayer.optBoolean("adhan", true) && prayerAt > System.currentTimeMillis() + 1000) {
          add(context, manager, dateKey + "-" + key + "-adhan", prayerAt, name, "adhan");
        }
        if (iqamaEnabled && prayer.optBoolean("iqama", true)) {
          int delay = Math.max(1, Math.min(60, prayer.optInt("delay", 15)));
          long iqamaAt = prayerAt + delay * 60_000L;
          if (iqamaAt > System.currentTimeMillis() + 1000) add(context, manager, dateKey + "-" + key + "-iqama", iqamaAt, name, "iqama");
        }
      }
    }
  }

  private static void add(Context context, AlarmManager manager, String id, long at, String prayer, String type) {
    int requestCode = Math.abs(id.hashCode() % 590) + 1;
    Intent intent = new Intent(context, PrayerAlarmReceiver.class);
    intent.putExtra("id", id); intent.putExtra("prayer", prayer); intent.putExtra("type", type);
    PendingIntent pending = PendingIntent.getBroadcast(context, requestCode, intent,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (Build.VERSION.SDK_INT >= 23) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
    else manager.setExact(AlarmManager.RTC_WAKEUP, at, pending);
  }
}
