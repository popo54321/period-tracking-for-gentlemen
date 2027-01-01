package io.github.popo54321.cycleapp;

import android.content.ContentProviderClient;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;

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
        try (ContentProviderClient door = door()) {
            ParcelFileDescriptor file = door == null ? null : door.openFile(DATA, "r");
            return file == null ? null : LogCopy.fromFile(Files.readText(new ParcelFileDescriptor.AutoCloseInputStream(file)));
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

    /** "Unstable", because otherwise Android closes this app too when the other one is updated or removed in the middle of an answer. */
    private ContentProviderClient door() { return context.getContentResolver().acquireUnstableContentProviderClient(DATA); }

    private Bundle ask(String what) {
        if (!isHere()) return null;
        try (ContentProviderClient door = door()) {
            return door == null ? null : door.call(what, null, null);
        } catch (Exception e) {
            return null;
        }
    }
}
