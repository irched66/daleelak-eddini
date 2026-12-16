package dz.daleelak.eddini;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        PrayerAlarmScheduler.restore(context);
        MosqueModeController.restore(context);
    }
}
