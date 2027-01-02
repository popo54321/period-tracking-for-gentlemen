package io.github.popo54321.cycleapp;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONException;
import org.json.JSONObject;

/** One full-screen page: the same files as the web app, kept inside the Android app. */
public final class MainActivity extends Activity {

    /** The web app's own address, which the link between two phones asks for. The files still come from this app. */
    static final String HOST = "popo54321.github.io";
    private static final String START = "https://" + HOST + "/index.html";
    private static final int PICK_FILE = 1;
    private static final int MAY_REMIND = 2;

    private WebView web;
    private ValueCallback<Uri[]> waitingForFile;
    /** The person is in another app on behalf of this one, so this one must not be closed. */
    volatile boolean isElsewhere = false;

    @Override
    @SuppressWarnings("deprecation")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (isTestBuild()) {
            WebView.setWebContentsDebuggingEnabled(true);
            String from = getIntent().getStringExtra("downloads");
            if (from != null) Updater.downloads = from;
        }
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        web.setWebViewClient(new PageClient(this));
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                return pickFile(callback);
            }
        });
        web.addJavascriptInterface(new Bridge(this), "AndroidApp");
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        openPage();
    }

    boolean isTestBuild() {
        return (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
    }

    WebView web() { return web; }

    /** Opens the page from the newest app files. */
    void openPage() {
        PageStore.atStart(this);
        web.loadUrl(START);
    }

    /** Tells the page something, from any thread. */
    void tell(final JSONObject news) {
        runOnUiThread(new Runnable() {
            public void run() {
                if (!isDestroyed()) web.evaluateJavascript("dispatchEvent(new CustomEvent('androidapp',{detail:" + news + "}))", null);
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        isElsewhere = false;
        Installer.cameToFront(this);
        Reminders.clear(this);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (Installer.front == this) Installer.front = null;
    }

    /** Every way of opening another app's screen comes through here. */
    @Override
    public void startActivityForResult(Intent intent, int request, Bundle options) {
        isElsewhere = true;
        super.startActivityForResult(intent, request, options);
    }

    /** The page knows whether a sheet or another tab is open. When it has nothing to go back to, the app steps aside. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("(window.goBackInApp&&window.goBackInApp())===true", new ValueCallback<String>() {
            public void onReceiveValue(String wentBack) {
                if (!"true".equals(wentBack)) moveTaskToBack(true);
            }
        });
    }

    private boolean pickFile(ValueCallback<Uri[]> callback) {
        if (waitingForFile != null) waitingForFile.onReceiveValue(null);
        waitingForFile = callback;
        try {
            startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK_FILE);
            return true;
        } catch (Exception e) {
            waitingForFile = null;
            return false;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILE || waitingForFile == null) return;
        boolean picked = result == RESULT_OK && data != null && data.getData() != null;
        waitingForFile.onReceiveValue(picked ? new Uri[]{data.getData()} : null);
        waitingForFile = null;
    }

    void askToRemind() {
        if (!Reminders.canAsk(this)) {
            tellMayRemind();
            return;
        }
        isElsewhere = true;
        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, MAY_REMIND);
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == MAY_REMIND) tellMayRemind();
    }

    private void tellMayRemind() {
        try { tell(new JSONObject().put("type", "reminders").put("ok", Reminders.mayShow(this))); } catch (JSONException e) { /* These names are always valid. */ }
    }

    /** Android can stop the page's process to free memory. Everything saved is on file, so start the page again. */
    boolean pageStopped(RenderProcessGoneDetail detail) {
        if (!isFinishing()) recreate();
        return true;
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
    }
}
