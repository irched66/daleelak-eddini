package dz.daleelak.eddini;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.view.ViewGroup;

public class MainActivity extends Activity {
    private static final int LOCATION_REQUEST = 702;
    private WebView webView;
    private final PrayerAlarmBridge bridge = new PrayerAlarmBridge(this);
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(-1, -1));
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        webView.addJavascriptInterface(bridge, "DaleelakAndroid");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin,
                    GeolocationPermissions.Callback callback) {
                Uri requested = Uri.parse(origin);
                Uri home = Uri.parse(BuildConfig.SITE_URL);
                boolean trustedOrigin = "https".equalsIgnoreCase(requested.getScheme())
                    && requested.getHost() != null && requested.getHost().equalsIgnoreCase(home.getHost());
                if (!trustedOrigin) {
                    callback.invoke(origin, false, false);
                    return;
                }
                if (hasLocationPermission()) {
                    callback.invoke(origin, true, false);
                    return;
                }
                pendingGeoOrigin = origin;
                pendingGeoCallback = callback;
                if (Build.VERSION.SDK_INT >= 23) {
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION}, LOCATION_REQUEST);
                } else {
                    callback.invoke(origin, false, false);
                    pendingGeoCallback = null;
                    pendingGeoOrigin = null;
                }
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                Uri target = Uri.parse(url);
                Uri home = Uri.parse(BuildConfig.SITE_URL);
                boolean sameHost = "https".equalsIgnoreCase(target.getScheme())
                    && target.getHost() != null && target.getHost().equalsIgnoreCase(home.getHost());
                if (sameHost) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, target)); } catch (Exception ignored) {}
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                Uri current = Uri.parse(url);
                Uri home = Uri.parse(BuildConfig.SITE_URL);
                if (current.getHost() == null || !current.getHost().equalsIgnoreCase(home.getHost())) return;
                String shim = "(function(){"
                    + "if(window.__daleelakNativeReady)return;window.__daleelakNativeReady=true;"
                    + "window.Capacitor=window.Capacitor||{};"
                    + "window.Capacitor.Plugins=window.Capacitor.Plugins||{};"
                    + "window.Capacitor.Plugins.PrayerAlarm={"
                    + "status:async()=>JSON.parse(DaleelakAndroid.status()),"
                    + "requestNotificationPermission:()=>new Promise(resolve=>{let settled=false;const finish=event=>{if(settled)return;settled=true;window.removeEventListener('daleelak-notification-permission',finish);resolve({granted:!!event.detail?.granted,requested:true});};window.addEventListener('daleelak-notification-permission',finish,{once:true});const result=JSON.parse(DaleelakAndroid.requestNotificationPermission());if(!result.requested){window.removeEventListener('daleelak-notification-permission',finish);settled=true;resolve({granted:!!result.notificationsAllowed,requested:false});}setTimeout(()=>{if(!settled){settled=true;window.removeEventListener('daleelak-notification-permission',finish);resolve({granted:!!JSON.parse(DaleelakAndroid.status()).notificationsAllowed,requested:true});}},30000);}),"
                    + "openExactAlarmSettings:async()=>DaleelakAndroid.openExactAlarmSettings(),"
                    + "scheduleEvents:async(o)=>DaleelakAndroid.scheduleEvents(JSON.stringify(o.events||[])),"
                    + "cancelAll:async()=>DaleelakAndroid.cancelAll()"
                    + "};"
                    + "document.dispatchEvent(new Event('daleelak-native-ready'));"
                    + "})();";
                view.evaluateJavascript(shim, null);
            }
        });
        webView.loadUrl(BuildConfig.SITE_URL);
    }

    private boolean hasLocationPermission() {
        if (Build.VERSION.SDK_INT < 23) return true;
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == PrayerAlarmBridge.NOTIFICATION_REQUEST) {
            boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
            Toast.makeText(this, granted ? "تم السماح بإشعارات الصلاة" : "لم يتم السماح بالإشعارات", Toast.LENGTH_SHORT).show();
            if (webView != null) {
                String script = "window.dispatchEvent(new CustomEvent('daleelak-notification-permission',{detail:{granted:" + granted + "}}));";
                webView.post(() -> webView.evaluateJavascript(script, null));
            }
        } else if (requestCode == LOCATION_REQUEST) {
            boolean granted = hasLocationPermission();
            if (pendingGeoCallback != null && pendingGeoOrigin != null) {
                pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
            }
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
            Toast.makeText(this, granted ? "تم السماح بتحديد الموقع" : "لم يتم السماح بتحديد الموقع",
                Toast.LENGTH_SHORT).show();
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        pendingGeoCallback = null;
        pendingGeoOrigin = null;
        if (webView != null) { webView.removeJavascriptInterface("DaleelakAndroid"); webView.destroy(); }
        super.onDestroy();
    }
}
