package io.github.popo54321.cycleapp;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Fetches a newer version from the app's GitHub releases. This is the only part of the app that goes online, and it
 * only downloads: nothing about the person or their log is sent. The new files run from the next start.
 */
final class Updater {

    /** What this Android app can do for the page. Raise it with android/shell-version when the page needs more. */
    static final int SHELL = 4;
    static volatile String downloads = App.DOWNLOADS;

    private static final long BETWEEN_CHECKS_MS = 6 * 3600_000L;
    private static final long BIGGEST_BUNDLE = 20L * 1024 * 1024;
    private static final long BIGGEST_APP = 60L * 1024 * 1024;
    private static final AtomicBoolean BUSY = new AtomicBoolean();
    /** Someone pressed the button, so they get an answer, even from a check that was already running. */
    private static final AtomicBoolean ASKED_FOR = new AtomicBoolean();

    private final MainActivity activity;

    Updater(MainActivity activity) { this.activity = activity; }

    void check(final boolean isAskedFor) {
        final SharedPreferences prefs = activity.getSharedPreferences("updates", Context.MODE_PRIVATE);
        long since = System.currentTimeMillis() - prefs.getLong("checked", 0);
        if (!isAskedFor && since >= 0 && since < BETWEEN_CHECKS_MS) return;
        if (isAskedFor) ASKED_FOR.set(true);
        if (!BUSY.compareAndSet(false, true)) return;
        new Thread(new Runnable() {
            public void run() {
                String state;
                try {
                    state = fetch();
                    prefs.edit().putLong("checked", System.currentTimeMillis()).apply();
                } catch (PageCheck.Refused e) {
                    state = "failed";
                } catch (Exception e) {
                    state = "offline";
                } finally {
                    BUSY.set(false);
                }
                try {
                    activity.tell(new JSONObject().put("type", "update").put("state", state).put("isAskedFor", ASKED_FOR.getAndSet(false)));
                } catch (JSONException e) { /* These names are always valid. */ }
            }
        }).start();
    }

    private String fetch() throws Exception {
        JSONObject newest = new JSONObject(new String(Files.readAll(open("update.json").getInputStream(), 10_000), "UTF-8"));
        String version = newest.getString("version");
        if (!PageCheck.newer(version, PageStore.newest(activity))) {
            Installer.forget(activity);
            return PageStore.hasNewer(activity) ? "ready" : "latest";
        }
        if (newest.getInt("shell") > SHELL) {
            if (!Installer.holds(activity, version)) Installer.keep(activity, version, download(App.APK, BIGGEST_APP));
            return "needs-install";
        }
        if (PageStore.isBad(activity, version)) return "latest";

        File bundle = new File(activity.getCacheDir(), "page.jar");
        try {
            FileOutputStream out = new FileOutputStream(bundle);
            try { out.write(download("page.jar", BIGGEST_BUNDLE)); } finally { out.close(); }
            File incoming = new File(PageStore.folder(activity), "incoming");
            Files.deleteTree(incoming);
            String unpacked = PageCheck.unpack(bundle, ownCertificate(), activity.getPackageName(), SHELL, PageStore.newest(activity), incoming);
            File home = new File(PageStore.folder(activity), unpacked);
            Files.deleteTree(home);
            if (!incoming.renameTo(home)) throw new IOException("rename");
            PageStore.useFromNextStart(activity, unpacked);
            return "ready";
        } finally {
            bundle.delete();
        }
    }

    /** Someone who pressed the button sees how far it is. A download nobody asked for stays silent. */
    private byte[] download(String name, long most) throws IOException {
        HttpURLConnection connection = open(name);
        return Files.readAll(connection.getInputStream(), most, connection.getContentLengthLong(), new Files.Progress() {
            public void at(int percent) {
                if (!ASKED_FOR.get()) return;
                try {
                    activity.tell(new JSONObject().put("type", "update").put("state", "downloading").put("percent", percent).put("isAskedFor", true));
                } catch (JSONException e) { /* These names are always valid. */ }
            }
        });
    }

    private HttpURLConnection open(String name) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(downloads + name).openConnection();
        connection.setConnectTimeout(15_000);
        connection.setReadTimeout(30_000);
        connection.setUseCaches(false);
        connection.setRequestProperty("User-Agent", "Android");
        // Packed answers come without a size, and then there is no percentage.
        connection.setRequestProperty("Accept-Encoding", "identity");
        if (connection.getResponseCode() != 200) throw new IOException("answered " + connection.getResponseCode());
        return connection;
    }

    private byte[] ownCertificate() throws PackageManager.NameNotFoundException {
        PackageInfo own = activity.getPackageManager().getPackageInfo(activity.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
        return own.signingInfo.getApkContentsSigners()[0].toByteArray();
    }
}
