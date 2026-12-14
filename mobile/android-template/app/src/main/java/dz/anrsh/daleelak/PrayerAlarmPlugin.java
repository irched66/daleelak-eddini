package dz.anrsh.daleelak;

import android.Manifest;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "PrayerAlarm")
public class PrayerAlarmPlugin extends Plugin {
  @PluginMethod
  public void status(PluginCall call) {
    AlarmManager manager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
    JSObject result = new JSObject();
    result.put("exactAlarmAllowed", Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms());
    result.put("notificationsAllowed", Build.VERSION.SDK_INT < 33 ||
      getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED);
    call.resolve(result);
  }

  @PluginMethod
  public void requestNotificationPermission(PluginCall call) {
    if (Build.VERSION.SDK_INT < 33 ||
        getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
      JSObject result = new JSObject(); result.put("granted", true); call.resolve(result); return;
    }
    ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7401);
    JSObject result = new JSObject(); result.put("requested", true); call.resolve(result);
  }

  @PluginMethod
  public void openExactAlarmSettings(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 31) {
      Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
        Uri.parse("package:" + getContext().getPackageName()));
      getActivity().startActivity(intent);
    }
    call.resolve();
  }

  @PluginMethod
  public void scheduleDaily(PluginCall call) {
    JSONArray prayers = call.getArray("prayers");
    String timezone = call.getString("timezone", "Africa/Algiers");
    if (prayers == null) { call.reject("قائمة مواقيت الصلاة غير موجودة"); return; }
    AlarmManager manager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
    if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms()) {
      call.reject("يلزم السماح بالتنبيهات الدقيقة من إعدادات Android");
      return;
    }
    try {
      JSONObject payload = new JSONObject();
      payload.put("prayers", prayers);
      payload.put("timezone", timezone);
      payload.put("adhanEnabled", call.getBoolean("adhanEnabled", true));
      payload.put("iqamaEnabled", call.getBoolean("iqamaEnabled", true));
      getContext().getSharedPreferences(PrayerAlarmScheduler.PREFS, Context.MODE_PRIVATE)
        .edit().putString(PrayerAlarmScheduler.KEY, payload.toString()).apply();
      PrayerAlarmScheduler.schedule(getContext());
      JSObject result = new JSObject(); result.put("scheduled", true); result.put("daysAhead", 8);
      call.resolve(result);
    } catch (Exception error) {
      call.reject("تعذر حفظ جدول الصلاة", error);
    }
  }

  @PluginMethod
  public void cancelAll(PluginCall call) {
    getContext().getSharedPreferences(PrayerAlarmScheduler.PREFS, Context.MODE_PRIVATE)
      .edit().remove(PrayerAlarmScheduler.KEY).apply();
    PrayerAlarmScheduler.cancel(getContext());
    call.resolve();
  }
}
