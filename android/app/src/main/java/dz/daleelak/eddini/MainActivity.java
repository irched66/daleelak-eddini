package dz.daleelak.eddini;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.GeolocationPermissions;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.view.ViewGroup;

public class MainActivity extends Activity {
    private static final int LOCATION_REQUEST = 702;
    private WebView webView;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private final PrayerAlarmBridge bridge = new PrayerAlarmBridge(this);

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(-1, -1));
        setContentView(webView);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= 26) settings.setSafeBrowsingEnabled(true);
        webView.addJavascriptInterface(bridge, "DaleelakAndroid");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (!isTrustedOrigin(origin)) {
                    callback.invoke(origin, false, false);
                    return;
                }
                if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
                    checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                    return;
                }
                pendingGeoOrigin = origin;
                pendingGeoCallback = callback;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, LOCATION_REQUEST);
            }

            @Override public void onGeolocationPermissionsHidePrompt() {
                if (pendingGeoCallback != null) {
                    pendingGeoCallback.invoke(pendingGeoOrigin, false, false);
                    pendingGeoCallback = null;
                    pendingGeoOrigin = null;
                }
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                Uri target = Uri.parse(url);
                if (isTrustedOrigin(url)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, target)); } catch (Exception ignored) {}
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                Uri current = Uri.parse(url);
                Uri home = Uri.parse(BuildConfig.SITE_URL);
                if (!"https".equalsIgnoreCase(current.getScheme()) ||
                    current.getHost() == null || home.getHost() == null ||
                    !current.getHost().equalsIgnoreCase(home.getHost())) return;
                String shim = "(function(){"
                    + "if(window.__daleelakNativeReady)return;window.__daleelakNativeReady=true;"
                    + "window.Capacitor=window.Capacitor||{};"
                    + "window.Capacitor.Plugins=window.Capacitor.Plugins||{};"
                    + "window.Capacitor.Plugins.PrayerAlarm={"
                    + "status:async()=>JSON.parse(DaleelakAndroid.status()),"
                    + "requestNotificationPermission:async()=>JSON.parse(DaleelakAndroid.requestNotificationPermission()),"
                    + "openExactAlarmSettings:async()=>DaleelakAndroid.openExactAlarmSettings(),"
                    + "scheduleEvents:async(o)=>JSON.parse(DaleelakAndroid.scheduleEvents(JSON.stringify(o.events||[]))),"
                    + "cancelAll:async()=>DaleelakAndroid.cancelAll(),"
                    + "mosqueModeStatus:async()=>JSON.parse(DaleelakAndroid.mosqueModeStatus()),"
                    + "openMosqueModeSettings:async()=>DaleelakAndroid.openMosqueModeSettings(),"
                    + "startMosqueMode:async(minutes)=>JSON.parse(DaleelakAndroid.startMosqueMode(minutes)),"
                    + "stopMosqueMode:async()=>JSON.parse(DaleelakAndroid.stopMosqueMode())"
                    + "};"
                    + "document.dispatchEvent(new Event('daleelak-native-ready'));"
                    + "})();";
                view.evaluateJavascript(shim, null);
            }
        });
        webView.loadUrl(BuildConfig.SITE_URL);
    }

    private boolean isTrustedOrigin(String value) {
        try {
            Uri requested = Uri.parse(value);
            Uri trusted = Uri.parse(BuildConfig.SITE_URL);
            int requestedPort = requested.getPort() == -1 ? 443 : requested.getPort();
            int trustedPort = trusted.getPort() == -1 ? 443 : trusted.getPort();
            return "https".equalsIgnoreCase(requested.getScheme()) &&
                "https".equalsIgnoreCase(trusted.getScheme()) &&
                requested.getHost() != null && trusted.getHost() != null &&
                requested.getHost().equalsIgnoreCase(trusted.getHost()) &&
                requestedPort == trustedPort && requested.getUserInfo() == null;
        } catch (Exception ignored) {
            return false;
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == PrayerAlarmBridge.NOTIFICATION_REQUEST) {
            Toast.makeText(this, results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED
                ? "تم السماح بإشعارات الصلاة" : "لم يتم السماح بالإشعارات", Toast.LENGTH_SHORT).show();
        } else if (requestCode == LOCATION_REQUEST) {
            boolean granted = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
                checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            if (pendingGeoCallback != null) pendingGeoCallback.invoke(pendingGeoOrigin, granted, false);
            pendingGeoCallback = null;
            pendingGeoOrigin = null;
            if (!granted) Toast.makeText(this, "لم يتم السماح بالموقع؛ يمكنك اختيار المدينة يدوياً", Toast.LENGTH_LONG).show();
        }
    }

    @Override protected void onResume() {
        super.onResume();
        MosqueModeController.restore(this);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) { webView.removeJavascriptInterface("DaleelakAndroid"); webView.destroy(); }
        super.onDestroy();
    }
}
