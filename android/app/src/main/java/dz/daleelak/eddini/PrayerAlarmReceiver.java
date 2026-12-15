package dz.daleelak.eddini;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONObject;

public class PrayerAlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String raw = intent.getStringExtra("event");
        if (raw == null) return;
        try {
            JSONObject event = new JSONObject(raw);
            if ("adhan".equals(event.optString("type"))) {
                Intent service = new Intent(context, AdhanPlaybackService.class);
                service.putExtra("event", raw);
                if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(service);
                else context.startService(service);
            } else {
                AdhanPlaybackService.postIqamaNotification(context, event.optString("prayer", "الصلاة"));
            }
        } catch (Exception ignored) {}
    }
}
