package io.github.popo54321.cycleapp;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Installs a newer Android app over this one, for the rare version that page files alone can't bring.
 * Android itself refuses one that isn't signed with the same key. From Android 12 on it usually goes in without a
 * question, while the app is out of sight. Before that, or when Android wants a yes, the person taps Install.
 */
public final class Installer extends BroadcastReceiver {

    private static final String READY = "ready", NEEDS_A_TAP = "needs-a-tap", WAITS_FOR_PERMISSION = "waits-for-permission";
    private static final String QUIETLY = "quietly";

    /** The app's screen, while it is in front. */
    static volatile MainActivity front = null;

    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences("install", Context.MODE_PRIVATE); }

    private static File file(Context context) { return new File(context.getFilesDir(), "install.apk"); }

    private static boolean mayInstall(Context context) { return context.getPackageManager().canRequestPackageInstalls(); }

    /** Which version is downloaded and waiting, or null. Once it's installed, it isn't waiting any more. */
    private static String ready(Context context) {
        String version = prefs(context).getString(READY, null);
        return version != null && file(context).isFile() && PageCheck.newer(version, PageStore.builtIn(context)) ? version : null;
    }

    static boolean holds(Context context, String version) { return version.equals(ready(context)); }

    /** Keeps a downloaded app, once it turns out to be this app in the version that was promised. */
    static void keep(Context context, String version, byte[] apk) throws IOException, PageCheck.Refused {
        forget(context);
        File incoming = new File(context.getFilesDir(), "incoming.apk");
        try {
            FileOutputStream out = new FileOutputStream(incoming);
            try { out.write(apk); } finally { out.close(); }
            PackageInfo about = context.getPackageManager().getPackageArchiveInfo(incoming.getPath(), 0);
            if (about == null || !context.getPackageName().equals(about.packageName) || !version.equals(about.versionName)) throw new PageCheck.Refused("not this app");
            if (!incoming.renameTo(file(context))) throw new IOException("rename");
            prefs(context).edit().putString(READY, version).commit();
        } finally {
            incoming.delete();
        }
    }

    static void forget(Context context) {
        file(context).delete();
        prefs(context).edit().remove(READY).commit();
    }

    /** Whether the waiting version can go in by itself the next time the app is out of sight. */
    static boolean installsQuietly(Context context) {
        String version = ready(context);
        return version != null && Build.VERSION.SDK_INT >= 31 && mayInstall(context) && !version.equals(prefs(context).getString(NEEDS_A_TAP, null));
    }

    static void installQuietly(Context context) {
        if (installsQuietly(context)) install(context, true);
    }

    /** The person tapped Install. The first time, Android's own settings ask whether this app may install. */
    static void installNow(MainActivity activity) {
        if (mayInstall(activity)) {
            install(activity, false);
            return;
        }
        prefs(activity).edit().putBoolean(WAITS_FOR_PERMISSION, true).commit();
        try {
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.getPackageName())));
        } catch (RuntimeException e) {
            prefs(activity).edit().remove(WAITS_FOR_PERMISSION).commit();
            tell(activity, "install-failed");
        }
    }

    /** Back from Android's settings, or started again, because some phones close an app when it gets this permission. */
    static void cameToFront(MainActivity activity) {
        front = activity;
        if (ready(activity) == null) forget(activity);
        if (!prefs(activity).getBoolean(WAITS_FOR_PERMISSION, false)) return;
        prefs(activity).edit().remove(WAITS_FOR_PERMISSION).commit();
        if (mayInstall(activity)) install(activity, false);
    }

    private static void install(Context anyContext, final boolean quietly) {
        final Context context = anyContext.getApplicationContext();
        new Thread(new Runnable() {
            public void run() {
                try {
                    handToAndroid(context, quietly);
                } catch (IOException | RuntimeException e) {
                    failed(context);
                }
            }
        }).start();
    }

    private static synchronized void handToAndroid(Context context, boolean quietly) throws IOException {
        PackageInstaller installer = context.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo old : installer.getMySessions()) abandon(installer, old.getSessionId());
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(context.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(params);
        PackageInstaller.Session session = installer.openSession(id);
        try {
            File apk = file(context);
            InputStream in = new FileInputStream(apk);
            try {
                OutputStream out = session.openWrite("app", 0, apk.length());
                try {
                    byte[] part = new byte[65536];
                    for (int size; (size = in.read(part)) > 0; ) out.write(part, 0, size);
                    session.fsync(out);
                } finally { out.close(); }
            } finally { in.close(); }
            Intent answer = new Intent(context, Installer.class).putExtra(QUIETLY, quietly);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            session.commit(PendingIntent.getBroadcast(context, id, answer, flags).getIntentSender());
        } catch (IOException | RuntimeException e) {
            session.abandon();
            throw e;
        } finally {
            session.close();
        }
    }

    private static void abandon(PackageInstaller installer, int session) {
        try { installer.abandonSession(session); } catch (RuntimeException e) { /* It was already over. */ }
    }

    /** Android's answer. After a success the app has already been closed, and the next opening is the new one. */
    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context context, Intent answer) {
        int status = answer.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_SUCCESS || status == PackageInstaller.STATUS_FAILURE_ABORTED) return;
        if (status != PackageInstaller.STATUS_PENDING_USER_ACTION) {
            failed(context);
            return;
        }
        MainActivity activity = front;
        Intent question = answer.getParcelableExtra(Intent.EXTRA_INTENT);
        if (activity != null && question != null && !answer.getBooleanExtra(QUIETLY, false)) {
            activity.startActivity(question);
            return;
        }
        // Android wants a yes, and nobody is looking. The app offers it when it is next opened.
        prefs(context).edit().putString(NEEDS_A_TAP, ready(context)).commit();
        abandon(context.getPackageManager().getPackageInstaller(), answer.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, 0));
    }

    private static void failed(Context context) {
        prefs(context).edit().putString(NEEDS_A_TAP, ready(context)).commit();
        forget(context);
        MainActivity activity = front;
        if (activity != null) tell(activity, "install-failed");
    }

    private static void tell(MainActivity activity, String state) {
        try { activity.tell(new JSONObject().put("type", "update").put("state", state).put("isAskedFor", true)); } catch (JSONException e) { /* These names are always valid. */ }
    }
}
