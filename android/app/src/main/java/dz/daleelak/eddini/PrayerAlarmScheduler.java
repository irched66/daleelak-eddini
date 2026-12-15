package dz.daleelak.eddini;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.Set;

final class PrayerAlarmScheduler {
    private static final String PREFS = "daleelak_prayer_alarms";
    private static final String IDS = "ids";
    private PrayerAlarmScheduler() {}

    static void schedule(Context context, JSONArray events) throws Exception {
        AlarmManager manager = context.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms())
            throw new IllegalStateException("Exact alarms permission is not granted");

        // Replace the old schedule. Each event also gets a unique Intent data URI,
        // so PendingIntent identity does not depend on a potentially-colliding hashCode.
        cancelPendingAlarms(context, manager);
        Set<String> ids = new HashSet<>();
        JSONArray accepted = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < events.length(); i++) {
            JSONObject event = events.getJSONObject(i);
            String id = event.optString("id", "");
            long at = event.optLong("at", 0L);
            if (id.isEmpty() || at <= now || !ids.add(id)) continue;
            accepted.put(event);
        }
        // Persist the recovery plan before registering the first alarm.
        boolean saved = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putStringSet(IDS, new HashSet<>(ids)).putString("events", accepted.toString()).commit();
        if (!saved) throw new IllegalStateException("Could not persist prayer alarm schedule");
        try {
            for (int i = 0; i < accepted.length(); i++) {
                JSONObject event = accepted.getJSONObject(i);
                String id = event.getString("id");
                long at = event.getLong("at");
                PendingIntent pending = pendingIntent(context, id,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE, event.toString());
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
            }
        } catch (Exception failure) {
            cancelPendingAlarms(context, manager, ids);
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().commit();
            throw failure;
        }
    }

    static void cancelAll(Context context) {
        AlarmManager manager = context.getSystemService(AlarmManager.class);
        cancelPendingAlarms(context, manager);
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply();
    }

    private static PendingIntent pendingIntent(Context context, String id, int flags) {
        return pendingIntent(context, id, flags, null);
    }

    private static PendingIntent pendingIntent(Context context, String id, int flags, String eventJson) {
        Intent intent = new Intent(context, PrayerAlarmReceiver.class);
        intent.setAction("dz.daleelak.eddini.PRAYER_ALARM");
        intent.setData(Uri.parse("daleelak://prayer-alarm/" + Uri.encode(id)));
        if (eventJson != null) intent.putExtra("event", eventJson);
        return PendingIntent.getBroadcast(context, id.hashCode(), intent, flags);
    }

    private static void cancelPendingAlarms(Context context, AlarmManager manager) {
        Set<String> ids = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getStringSet(IDS, new HashSet<>());
        if (ids != null) cancelPendingAlarms(context, manager, new HashSet<>(ids));
    }

    private static void cancelPendingAlarms(Context context, AlarmManager manager, Set<String> ids) {
        for (String id : ids) {
            PendingIntent pending = pendingIntent(context, id,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (pending != null) { manager.cancel(pending); pending.cancel(); }
        }
    }

    static void restore(Context context) {
        try {
            String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("events", "[]");
            JSONArray saved = new JSONArray(raw);
            JSONArray future = new JSONArray();
            long now = System.currentTimeMillis();
            for (int i = 0; i < saved.length(); i++) {
                JSONObject event = saved.getJSONObject(i);
                if (event.optLong("at", 0L) > now) future.put(event);
            }
            // Keep the persisted recovery plan if exact-alarm permission was revoked.
            // schedule() checks permission before replacing the saved registry.
            if (future.length() > 0) schedule(context, future);
            else cancelAll(context);
        } catch (Exception ignored) {}
    }
}
