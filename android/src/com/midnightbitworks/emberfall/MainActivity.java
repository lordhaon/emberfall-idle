package com.midnightbitworks.emberfall;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.io.InputStream;
import java.util.concurrent.atomic.AtomicBoolean;

// Emberfall Idle in a fullscreen WebView. The game's files ship inside the APK (assets/www) and are served at a fixed
// https origin, so localStorage saves stay put between launches. Ads are optional rewarded ads only: the game asks
// for one through window.EmberfallApp.showAd(kind) and hears back on window.emberfallAdDone(kind, rewarded).
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String TAG = "Emberfall";
    WebView web;
    volatile RewardedAd rewarded;
    volatile boolean adLoading;
    final AtomicBoolean adsStarted = new AtomicBoolean();
    ConsentInformation consent;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) w.getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(18, 12, 22));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!HOST.equals(r.getUrl().getHost())) return null;
                String path = r.getUrl().getPath();
                if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
                try {
                    InputStream in = getAssets().open("www" + path);
                    return new WebResourceResponse(mime(path), "utf-8", in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
                }
            }
        });
        web.addJavascriptInterface(new Bridge(), "EmberfallApp");
        setContentView(web);
        hideBars();
        if (b != null) web.restoreState(b); else web.loadUrl("https://" + HOST + "/index.html");
        startAds();
    }

    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    // ---- ads: ask for consent where the law needs it, then keep one rewarded ad loaded ----
    void startAds() {
        consent = UserMessagingPlatform.getConsentInformation(this);
        consent.requestConsentInfoUpdate(this, new ConsentRequestParameters.Builder().build(),
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(this, err -> {
                if (err != null) Log.w(TAG, "consent form: " + err.getMessage());
                if (consent.canRequestAds()) initAds();
            }),
            err -> { Log.w(TAG, "consent: " + err.getMessage()); initAds(); });
        if (consent.canRequestAds()) initAds();
    }
    void initAds() {
        if (!adsStarted.compareAndSet(false, true)) return;
        new Thread(() -> MobileAds.initialize(this, st -> runOnUiThread(this::loadAd))).start();
    }
    void loadAd() {
        if (rewarded != null || adLoading) return;
        adLoading = true;
        RewardedAd.load(this, BuildConfig.AD_UNIT, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) { rewarded = ad; adLoading = false; }
            @Override public void onAdFailedToLoad(LoadAdError e) { adLoading = false; Log.w(TAG, "ad failed to load: " + e.getMessage()); web.postDelayed(MainActivity.this::loadAd, 60000); }
        });
    }
    // the game hears back once the ad closes: rewarded only if it was watched to the end
    void showAd(String kind) {
        RewardedAd ad = rewarded;
        String k = kind.replaceAll("[^a-z]", "");
        if (ad == null) { loadAd(); js("window.emberfallAdDone && window.emberfallAdDone('" + k + "', false)"); return; }
        rewarded = null;
        final boolean[] earned = { false };
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() { hideBars(); js("window.emberfallAdDone && window.emberfallAdDone('" + k + "', " + earned[0] + ")"); loadAd(); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) { js("window.emberfallAdDone && window.emberfallAdDone('" + k + "', false)"); loadAd(); }
        });
        ad.show(this, reward -> earned[0] = true);
    }

    class Bridge {
        @JavascriptInterface public boolean adReady() { return rewarded != null; }
        @JavascriptInterface public void showAd(String kind) { runOnUiThread(() -> MainActivity.this.showAd(kind)); }
    }

    void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    // save whenever the app goes to the background; the game counts the time away when it comes back
    @Override protected void onPause() { super.onPause(); js("window.emberfallSave && window.emberfallSave()"); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
}
