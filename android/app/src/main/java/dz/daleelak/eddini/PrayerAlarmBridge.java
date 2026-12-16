package dz.daleelak.eddini;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class PrayerAlarmBridge {
    static final int NOTIFICATION_REQUEST = 701;
    private final Activity activity;

    PrayerAlarmBridge(Activity activity) { this.activity = activity; }

    @JavascriptInterface public String status() {
        boolean exact = Build.VERSION.SDK_INT < 31 || activity.getSystemService(AlarmManager.class).canScheduleExactAlarms();
        boolean notifications = Build.VERSION.SDK_INT < 33 ||
            activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        JSONObject out = new JSONObject();
        try { out.put("exactAlarmAllowed", exact); out.put("notificationsAllowed", notifications); }
        catch (JSONException ignored) {}
        return out.toString();
    }

    @JavascriptInterface public String requestNotificationPermission() {
        boolean needsRequest = Build.VERSION.SDK_INT >= 33 &&
            activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED;
        if (needsRequest) {
            activity.runOnUiThread(() -> activity.requestPermissions(
                new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_REQUEST));
            return "{\"requested\":true}";
        }
        return status();
    }

    @JavascriptInterface public void openExactAlarmSettings() {
        if (Build.VERSION.SDK_INT >= 31) {
            activity.runOnUiThread(() -> {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:" + activity.getPackageName()));
                activity.startActivity(intent);
            });
        }
    }

    @JavascriptInterface public String scheduleEvents(String json) {
        try {
            JSONArray events = new JSONArray(json);
            PrayerAlarmScheduler.schedule(activity, events);
            return "{\"success\":true}";
        } catch (Exception e) {
            return "{\"success\":false,\"error\":\"schedule_failed\"}";
        }
    }

    @JavascriptInterface public void cancelAll() { PrayerAlarmScheduler.cancelAll(activity); }
}
