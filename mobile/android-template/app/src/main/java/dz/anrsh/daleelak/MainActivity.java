package dz.anrsh.daleelak;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(PrayerAlarmPlugin.class);
    super.onCreate(savedInstanceState);
  }
}
