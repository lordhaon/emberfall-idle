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
import android.content.SharedPreferences;
import android.os.CancellationSignal;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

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

    // ---- the Midnight Bitworks account: Google sign-in, then the site's API with the app token ----
    // The token stays here (app-private storage); the game page only gets back each call's status and body.
    final ExecutorService net = Executors.newSingleThreadExecutor();
    SharedPreferences prefs() { return getSharedPreferences("mb_account", MODE_PRIVATE); }
    void accountEvent(boolean ok, String error) {
        js("window.mbAccountEvent && window.mbAccountEvent({ok:" + ok + ",error:" + JSONObject.quote(error == null ? "" : error) + "})");
    }

    void signIn() {
        GetSignInWithGoogleOption opt = new GetSignInWithGoogleOption.Builder(BuildConfig.MB_CLIENT_ID).build();
        GetCredentialRequest req = new GetCredentialRequest.Builder().addCredentialOption(opt).build();
        CredentialManager.create(this).getCredentialAsync(this, req, new CancellationSignal(), net,
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override public void onResult(GetCredentialResponse r) {
                    Credential c = r.getCredential();
                    if (!(c instanceof CustomCredential) || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) { accountEvent(false, "Google sign-in gave an unexpected answer."); return; }
                    try {
                        String idToken = GoogleIdTokenCredential.createFrom(c.getData()).getIdToken();
                        JSONObject body = new JSONObject().put("credential", idToken).put("client", "app");
                        String[] res = http("POST", "/api/auth/google", body.toString(), null);
                        if (!res[0].equals("200")) { accountEvent(false, "The account server said no (" + res[0] + ")."); return; }
                        JSONObject j = new JSONObject(res[1]), acc = j.getJSONObject("account");
                        prefs().edit().putString("token", j.getString("token")).putString("id", acc.optString("id"))
                            .putString("name", acc.optString("name")).putString("email", acc.optString("email")).apply();
                        accountEvent(true, null);
                    } catch (Exception e) { Log.w(TAG, "sign-in", e); accountEvent(false, "Sign-in failed: " + e.getMessage()); }
                }
                @Override public void onError(GetCredentialException e) {
                    Log.w(TAG, "sign-in: " + e.getType() + " " + e.getMessage());
                    accountEvent(false, e instanceof GetCredentialCancellationException ? "Sign-in cancelled." : "Google sign-in failed: " + e.getMessage());
                }
            });
    }

    // one call to midnightbitworks.com; returns {status, body}; status "0" when the network failed
    String[] http(String method, String path, String body, String token) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(BuildConfig.MB_API + path).openConnection();
            c.setRequestMethod(method);
            c.setConnectTimeout(15000); c.setReadTimeout(30000);
            c.setRequestProperty("Accept", "application/json");
            if (token != null) c.setRequestProperty("Authorization", "Bearer " + token);
            else c.setRequestProperty("X-MB", "1");
            if (body != null && !body.isEmpty()) {
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
            }
            int st = c.getResponseCode();
            InputStream in = st >= 400 ? c.getErrorStream() : c.getInputStream();
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            if (in != null) { byte[] buf = new byte[16384]; int n; while ((n = in.read(buf)) > 0) b.write(buf, 0, n); in.close(); }
            return new String[] { String.valueOf(st), b.toString("UTF-8") };
        } catch (Exception e) {
            Log.w(TAG, "account http " + path + ": " + e.getMessage());
            return new String[] { "0", "" };
        } finally { if (c != null) c.disconnect(); }
    }

    class Bridge {
        @JavascriptInterface public boolean adReady() { return rewarded != null; }
        @JavascriptInterface public void showAd(String kind) { runOnUiThread(() -> MainActivity.this.showAd(kind)); }

        @JavascriptInterface public String account() {
            SharedPreferences p = prefs();
            if (p.getString("token", null) == null) return "{\"signedIn\":false}";
            try { return new JSONObject().put("signedIn", true).put("id", p.getString("id", "")).put("name", p.getString("name", "")).put("email", p.getString("email", "")).toString(); }
            catch (Exception e) { return "{\"signedIn\":false}"; }
        }
        @JavascriptInterface public void signIn() { runOnUiThread(MainActivity.this::signIn); }
        // for bug reports: the app's version and the phone
        @JavascriptInterface public String appVersion() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public String device() { return android.os.Build.MANUFACTURER + " " + android.os.Build.MODEL + ", Android " + android.os.Build.VERSION.RELEASE; }
        @JavascriptInterface public void signOut() {
            final String tok = prefs().getString("token", null);
            prefs().edit().clear().apply();
            if (tok != null) net.execute(() -> http("POST", "/api/auth/logout", "", tok));
            accountEvent(false, null);
        }
        // the game's calls to the account API: only /api/ paths on midnightbitworks.com, always with this app's token
        @JavascriptInterface public void accountApi(final int id, final String method, final String path, final String body) {
            net.execute(() -> {
                String[] res;
                String tok = prefs().getString("token", null);
                boolean okMethod = method.equals("GET") || method.equals("PUT") || method.equals("DELETE");
                if (tok == null) res = new String[] { "401", "{\"error\":\"Not signed in\"}" };
                else if (!okMethod || !path.matches("/api/[a-z0-9/-]+")) res = new String[] { "400", "{\"error\":\"Bad call\"}" };
                else {
                    res = http(method, path, body, tok);
                    if (res[0].equals("401")) prefs().edit().clear().apply();   // the token expired or the account was deleted
                }
                js("window.mbApiDone && window.mbApiDone(" + id + ", " + res[0] + ", " + JSONObject.quote(res[1]) + ")");
            });
        }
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
