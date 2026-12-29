package io.github.popo54321.cycleapp;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;

/**
 * My Cycle seen from WATCHOUT!, or the other way round. Trusted only when it is signed with this app's own key.
 * Asking it can mean that Android starts it first, so look() never runs while the page waits, except at the very first start.
 */
final class SisterApp {

    private static final Uri DATA = Uri.parse("content://" + App.OTHER_PACKAGE + ".log/log");
    private static final String SETTINGS = "settings";

    private final Context context;
    private final SharedPreferences seen;

    SisterApp(Context context) {
        this.context = context;
        seen = context.getSharedPreferences("sister", Context.MODE_PRIVATE);
    }

    boolean isHere() {
        return context.getPackageManager().checkSignatures(context.getPackageName(), App.OTHER_PACKAGE) == PackageManager.SIGNATURE_MATCH;
    }

    /** Its copy of the log, or null when it has none, doesn't answer or isn't here. */
    LogCopy log() {
        if (!isHere()) return null;
        try {
            return LogCopy.fromFile(Files.readText(context.getContentResolver().openInputStream(DATA)));
        } catch (Exception e) {
            return null;
        }
    }

    /** Asks what it lets this app read of its settings. Returns whether that changed. */
    boolean lookAtSettings() {
        Bundle answer = ask(SETTINGS);
        if (answer == null) return false;
        String now = answer.getString("text"), before = seen.getString(SETTINGS, null);
        if (now == null ? before == null : now.equals(before)) return false;
        seen.edit().putString(SETTINGS, now).commit();
        return true;
    }

    /** Its settings as last seen, or null when it isn't here or isn't set up. */
    String settings() { return isHere() ? seen.getString(SETTINGS, null) : null; }

    /** Tells it that this app's log changed, so it has the new copy even if this app is removed before it is opened. */
    void sayLogChanged() { ask("log-changed"); }

    private Bundle ask(String what) {
        if (!isHere()) return null;
        try {
            return context.getContentResolver().call(DATA, what, null, null);
        } catch (Exception e) {
            return null;
        }
    }
}
