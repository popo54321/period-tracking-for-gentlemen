package io.github.popo54321.cycleapp;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Which app files run: the ones inside the Android app, or a newer version downloaded since (see Updater).
 * A new version that twice fails to report that it started is dropped, and the app goes back to its own files.
 */
final class PageStore {

    private static final String IN_USE = "in-use", ON_TRIAL = "on-trial", TRIES = "tries", BAD = "bad";
    private static final int MOST_TRIES = 2;

    private static volatile File running = null;

    private PageStore() { }

    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences("pages", Context.MODE_PRIVATE); }

    static File folder(Context context) {
        File folder = new File(context.getFilesDir(), "page");
        folder.mkdirs();
        return folder;
    }

    private static String builtIn(Context context) {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "";
        }
    }

    static InputStream open(Context context, String name) throws IOException {
        File folder = running;
        return folder == null ? context.getAssets().open("www/" + name) : new FileInputStream(new File(folder, name));
    }

    /** Picks which files run from now on. */
    static void atStart(Context context) {
        SharedPreferences prefs = prefs(context);
        String version = prefs.getString(IN_USE, null);
        running = null;
        if (version == null) return;
        File folder = new File(folder(context), version);
        // A newer Android app was installed since, or the files are gone.
        if (!PageCheck.newer(version, builtIn(context)) || !new File(folder, "index.html").isFile()) {
            drop(context);
            return;
        }
        if (version.equals(prefs.getString(ON_TRIAL, null))) {
            int tries = prefs.getInt(TRIES, 0) + 1;
            if (tries > MOST_TRIES) {
                prefs.edit().putString(BAD, version).commit();
                drop(context);
                return;
            }
            prefs.edit().putInt(TRIES, tries).commit();
        }
        running = folder;
        removeOthers(context, version);
    }

    static void started(Context context) {
        if (hasNewer(context)) return;
        prefs(context).edit().remove(ON_TRIAL).remove(TRIES).apply();
    }

    static void useFromNextStart(Context context, String version) {
        prefs(context).edit().putString(IN_USE, version).putString(ON_TRIAL, version).putInt(TRIES, 0).commit();
    }

    static boolean isBad(Context context, String version) { return version.equals(prefs(context).getString(BAD, null)); }

    private static String runningVersion(Context context) {
        File folder = running;
        return folder == null ? builtIn(context) : folder.getName();
    }

    /** The newest version on this phone, running or waiting for the next start. */
    static String newest(Context context) {
        String version = prefs(context).getString(IN_USE, null);
        return version != null && PageCheck.newer(version, runningVersion(context)) ? version : runningVersion(context);
    }

    static boolean hasNewer(Context context) { return !newest(context).equals(runningVersion(context)); }

    private static void drop(Context context) {
        prefs(context).edit().remove(IN_USE).remove(ON_TRIAL).remove(TRIES).commit();
        removeOthers(context, null);
    }

    private static void removeOthers(Context context, String keep) {
        File[] versions = folder(context).listFiles();
        if (versions == null) return;
        for (File version : versions) if (!version.getName().equals(keep)) Files.deleteTree(version);
    }
}
