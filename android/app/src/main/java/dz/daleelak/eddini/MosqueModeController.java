package dz.daleelak.eddini;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import org.json.JSONObject;

/** Explicit, user-controlled mosque quiet mode with restoration of the prior DND filter. */
final class MosqueModeController {
    private static final String PREFS = "daleelak_mosque_mode";
    private static final String ACTIVE = "active";
    private static final String PREVIOUS = "previous_filter";
    private static final String END_AT = "end_at";
    private static final String ACTION_RESTORE = "dz.daleelak.eddini.RESTORE_MOSQUE_MODE";

    private MosqueModeController() {}

    static JSONObject status(Context context) {
        JSONObject out = new JSONObject();
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        boolean access = Build.VERSION.SDK_INT >= 23 && manager != null && manager.isNotificationPolicyAccessGranted();
        try {
            out.put("supported", Build.VERSION.SDK_INT >= 23 && manager != null);
            out.put("policyAccess", access);
            out.put("active", context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(ACTIVE, false));
            out.put("endAt", context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(END_AT, 0L));
            out.put("currentFilter", manager == null ? -1 : manager.getCurrentInterruptionFilter());
        } catch (Exception ignored) {}
        return out;
    }

    static boolean start(Context context, int minutes) {
        if (Build.VERSION.SDK_INT < 23) return false;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null || !manager.isNotificationPolicyAccessGranted()) return false;
        int safeMinutes = Math.max(5, Math.min(240, minutes));
        android.content.SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean wasActive = prefs.getBoolean(ACTIVE, false);
        int previous = wasActive ? prefs.getInt(PREVIOUS, manager.getCurrentInterruptionFilter())
                                 : manager.getCurrentInterruptionFilter();
        long endAt = System.currentTimeMillis() + safeMinutes * 60_000L;
        boolean saved = prefs.edit().putBoolean(ACTIVE, true).putInt(PREVIOUS, previous)
            .putLong(END_AT, endAt).commit();
        if (!saved) return false;
        try {
            manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_NONE);
            scheduleRestore(context, endAt);
            return true;
        } catch (RuntimeException failure) {
            // Never leave the phone in DND if the automatic restore alarm could not be scheduled.
            try { manager.setInterruptionFilter(previous); } catch (RuntimeException ignored) {}
            prefs.edit().putBoolean(ACTIVE, false).remove(END_AT).remove(PREVIOUS).commit();
            return false;
        }
    }

    static boolean stop(Context context) {
        android.content.SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent pending = restoreIntent(context, PendingIntent.FLAG_NO_CREATE);
        if (pending != null) {
            if (alarms != null) alarms.cancel(pending);
            pending.cancel();
        }
        boolean active = prefs.getBoolean(ACTIVE, false);
        int previous = prefs.getInt(PREVIOUS, NotificationManager.INTERRUPTION_FILTER_ALL);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        boolean restored = true;
        if (active && manager != null && manager.isNotificationPolicyAccessGranted()) {
            try { manager.setInterruptionFilter(previous); }
            catch (SecurityException failure) { restored = false; }
        } else if (active && (manager == null || !manager.isNotificationPolicyAccessGranted())) {
            restored = false;
        }
        prefs.edit().putBoolean(ACTIVE, false).remove(END_AT).remove(PREVIOUS).commit();
        return restored;
    }

    static void restore(Context context) {
        android.content.SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(ACTIVE, false)) return;
        long endAt = prefs.getLong(END_AT, 0L);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null || !manager.isNotificationPolicyAccessGranted()) {
            prefs.edit().putBoolean(ACTIVE, false).remove(END_AT).remove(PREVIOUS).commit();
            return;
        }
        if (endAt <= System.currentTimeMillis()) {
            stop(context);
            return;
        }
        try {
            manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_NONE);
            scheduleRestore(context, endAt);
        } catch (SecurityException ignored) {}
    }

    private static void scheduleRestore(Context context, long endAt) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms == null) throw new IllegalStateException("Alarm service unavailable");
        PendingIntent pending = restoreIntent(context, PendingIntent.FLAG_UPDATE_CURRENT);
        if (Build.VERSION.SDK_INT >= 23) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endAt, pending);
        else alarms.set(AlarmManager.RTC_WAKEUP, endAt, pending);
    }

    private static PendingIntent restoreIntent(Context context, int mode) {
        Intent intent = new Intent(context, MosqueModeRestoreReceiver.class).setAction(ACTION_RESTORE);
        int flags = mode;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(context, 704, intent, flags);
    }
}
