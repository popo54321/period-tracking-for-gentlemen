package io.github.popo54321.cycleapp;

import android.app.KeyguardManager;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.hardware.biometrics.BiometricManager.Authenticators;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

/** What the page can ask of the phone, as window.AndroidApp. js/app/android.js is the only place that uses it. */
public final class Bridge {

    private static final ExecutorService BACKGROUND = Executors.newSingleThreadExecutor();

    private final MainActivity activity;
    private final SavedData saved;
    private final SisterApp sister;
    private final Updater updater;
    /** What the last look at the sister app brought, until the page takes it in. */
    private volatile LogCopy theirLog = null;
    private volatile Future<?> look = null;

    Bridge(MainActivity activity) {
        this.activity = activity;
        saved = new SavedData(activity);
        sister = new SisterApp(activity);
        updater = new Updater(activity);
    }

    // ---- saved data ----

    @JavascriptInterface
    public String read(String name) {
        try { return saved.read(name); } catch (IOException e) { return null; }
    }

    @JavascriptInterface
    public boolean write(String name, String text) {
        try { saved.write(name, text); } catch (IOException e) { return false; }
        if (name.equals(SavedData.LOG)) sayLogChanged();
        return true;
    }

    @JavascriptInterface
    public boolean remove(String name) {
        try { saved.remove(name); } catch (IOException e) { return false; }
        if (name.equals(SavedData.LOG)) sayLogChanged();
        return true;
    }

    @JavascriptInterface
    public String names() {
        try { return new JSONArray(saved.names()).toString(); } catch (IOException e) { return "[]"; }
    }

    // ---- one log with the sister app ----

    private void sayLogChanged() {
        BACKGROUND.execute(new Runnable() { public void run() { sister.sayLogChanged(); } });
    }

    @JavascriptInterface
    public String otherKey() { return App.OTHER_KEY; }

    @JavascriptInterface
    public String otherSettings() { return sister.settings(); }

    /** Looks for changes made in the sister app, without keeping the page waiting. The page hears {type: "log"} if there are any. */
    @JavascriptInterface
    public void lookAtOtherApp() {
        if (!sister.isHere()) return;
        look = BACKGROUND.submit(new Runnable() {
            public void run() {
                boolean isNews = sister.lookAtSettings();
                LogCopy log = sister.log();
                try {
                    if (saved.lacks(log)) {
                        theirLog = log;
                        isNews = true;
                    }
                    if (isNews) activity.tell(new JSONObject().put("type", "log"));
                } catch (IOException | JSONException e) {
                    // The next look tries again.
                }
            }
        });
    }

    /** For the very first start, when the sister app may already hold a log that setup should know about. */
    @JavascriptInterface
    public void waitForOtherApp(int mostMs) {
        Future<?> current = look;
        if (current == null) return;
        try { current.get(mostMs, TimeUnit.MILLISECONDS); } catch (Exception e) { /* The page hears about it later. */ }
    }

    /** Takes in what the last look brought. Returns the sister app's log when the page must join the two, or else null. */
    @JavascriptInterface
    public String takeInOtherLog() {
        LogCopy theirs = theirLog;
        if (theirs == null) return null;
        try {
            String text = saved.takeIn(theirs);
            if (text == null) theirLog = null;
            return text;
        } catch (IOException e) {
            return null;
        }
    }

    @JavascriptInterface
    public void saveJoinedLog(String together) {
        LogCopy theirs = theirLog;
        theirLog = null;
        try { saved.join(theirs, together); } catch (IOException e) { return; }
        sayLogChanged();
    }

    // ---- files, printing and the screen ----

    /** Saves a file to the phone's Downloads folder, which needs no permission from Android 10 on. It can then be sent on. */
    @JavascriptInterface
    public boolean saveFile(String name, String type, String text, boolean andShare) {
        ContentResolver files = activity.getContentResolver();
        ContentValues about = new ContentValues();
        about.put(MediaStore.Downloads.DISPLAY_NAME, name);
        about.put(MediaStore.Downloads.MIME_TYPE, type);
        about.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri file = null;
        try {
            file = files.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, about);
            OutputStream out = files.openOutputStream(file);
            try { out.write(text.getBytes("UTF-8")); } finally { out.close(); }
            about.clear();
            about.put(MediaStore.Downloads.IS_PENDING, 0);
            files.update(file, about, null, null);
            if (andShare) share(file, name, type);
            return true;
        } catch (Exception e) {
            if (file != null) files.delete(file, null, null);
            return false;
        }
    }

    private void share(Uri file, String name, String type) {
        Intent send = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, file).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        // Names the file, and lets the list of apps look at it.
        send.setClipData(ClipData.newRawUri(name, file));
        activity.startActivity(Intent.createChooser(send, name).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }

    /** Opens Android's share menu with a message. */
    @JavascriptInterface
    public void shareText(String text) {
        activity.startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null));
    }

    @JavascriptInterface
    public void print(final String title) {
        activity.runOnUiThread(new Runnable() {
            public void run() {
                PrintManager printer = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                if (printer != null) printer.print(title, activity.web().createPrintDocumentAdapter(title), new PrintAttributes.Builder().build());
            }
        });
    }

    /** Colours the bars at the top and bottom of the screen like the page. */
    @JavascriptInterface
    public void colourBars(final String top, final String bottom, final boolean isLight) {
        activity.runOnUiThread(new Runnable() { public void run() { paintBars(top, bottom, isLight); } });
    }

    @SuppressWarnings("deprecation")
    private void paintBars(String top, String bottom, boolean isLight) {
        Window window = activity.getWindow();
        try {
            window.setStatusBarColor(Color.parseColor(top));
            window.setNavigationBarColor(Color.parseColor(bottom));
            window.getDecorView().setBackgroundColor(Color.parseColor(top));
        } catch (IllegalArgumentException e) {
            return;
        }
        if (Build.VERSION.SDK_INT >= 30) {
            int dark = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController bars = window.getInsetsController();
            if (bars != null) bars.setSystemBarsAppearance(isLight ? dark : 0, dark);
        } else {
            window.getDecorView().setSystemUiVisibility(isLight ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
        }
    }

    // ---- the phone's own screen lock ----

    @JavascriptInterface
    public boolean hasScreenLock() {
        KeyguardManager lock = (KeyguardManager) activity.getSystemService(Context.KEYGUARD_SERVICE);
        return lock != null && lock.isDeviceSecure();
    }

    /** Asks for a finger, a face or the phone's own lock. The page hears {type: "owner", ok}. */
    @JavascriptInterface
    public void confirmOwner(final String title) {
        activity.runOnUiThread(new Runnable() { public void run() { askForOwner(title); } });
    }

    @SuppressWarnings("deprecation")
    private void askForOwner(String title) {
        activity.isElsewhere = true;
        BiometricPrompt.Builder ask = new BiometricPrompt.Builder(activity).setTitle(title);
        if (Build.VERSION.SDK_INT >= 30) ask.setAllowedAuthenticators(Authenticators.BIOMETRIC_WEAK | Authenticators.DEVICE_CREDENTIAL);
        else ask.setDeviceCredentialAllowed(true);
        try {
            ask.build().authenticate(new CancellationSignal(), activity.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) { tellOwner(true); }
                @Override public void onAuthenticationError(int code, CharSequence message) { tellOwner(false); }
            });
        } catch (RuntimeException e) {
            tellOwner(false);
        }
    }

    private void tellOwner(boolean ok) {
        activity.isElsewhere = false;
        try { activity.tell(new JSONObject().put("type", "owner").put("ok", ok)); } catch (JSONException e) { /* These names are always valid. */ }
    }

    // ---- reminders ----

    @JavascriptInterface
    public boolean mayRemind() { return Reminders.mayShow(activity); }

    /** Asks whether this app may show notifications. The page hears {type: "reminders", ok}. */
    @JavascriptInterface
    public void askToRemind() {
        activity.runOnUiThread(new Runnable() { public void run() { activity.askToRemind(); } });
    }

    @JavascriptInterface
    public void openReminderSettings() {
        activity.runOnUiThread(new Runnable() { public void run() { activity.startActivity(Reminders.phoneSettings(activity)); } });
    }

    /** The whole list of reminders still to come, in place of the last one. */
    @JavascriptInterface
    public void setReminders(String list) { Reminders.keep(activity, list); }

    // ---- updates ----

    /** The page started properly, so these app files can stay. */
    @JavascriptInterface
    public void started() { PageStore.started(activity); }

    /** Looks for a newer version. The page hears {type: "update", state}. */
    @JavascriptInterface
    public void checkForUpdate(boolean isAskedFor) { updater.check(isAskedFor); }

    @JavascriptInterface
    public boolean hasUpdateReady() { return PageStore.hasNewer(activity); }

    @JavascriptInterface
    public void restart() {
        activity.runOnUiThread(new Runnable() { public void run() { activity.openPage(); } });
    }

    /** Whether a downloaded new app can go in without a tap, the next time this one is out of sight. */
    @JavascriptInterface
    public boolean installsQuietly() { return Installer.installsQuietly(activity); }

    /** The page is out of sight and has nothing open. Not while the person is choosing a file or sending something. */
    @JavascriptInterface
    public void installQuietly() { if (!activity.isElsewhere) Installer.installQuietly(activity); }

    @JavascriptInterface
    public void installUpdate() {
        activity.runOnUiThread(new Runnable() { public void run() { Installer.installNow(activity); } });
    }

    @JavascriptInterface
    public void openDownloadPage() {
        activity.runOnUiThread(new Runnable() { public void run() { PageClient.openOutside(activity, Uri.parse(App.DOWNLOAD_PAGE)); } });
    }
}
