package io.github.popo54321.cycleapp;

import android.content.Context;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;

import java.io.InputStream;

/** My Cycle seen from WATCHOUT!, or the other way round. Trusted only when it is signed with this app's own key. */
final class SisterApp {

    private static final Uri DATA = Uri.parse("content://" + App.OTHER_PACKAGE + ".log/log");

    private final Context context;

    SisterApp(Context context) { this.context = context; }

    boolean isHere() {
        return context.getPackageManager().checkSignatures(context.getPackageName(), App.OTHER_PACKAGE) == PackageManager.SIGNATURE_MATCH;
    }

    /** Its copy of the log, or null when it has none or isn't here. */
    LogCopy log() {
        if (!isHere()) return null;
        try {
            InputStream in = context.getContentResolver().openInputStream(DATA);
            return in == null ? null : LogCopy.fromFile(Files.readText(in));
        } catch (Exception e) {
            return null;
        }
    }

    /** What it lets this app read of its settings, or null when it isn't set up. */
    String settings() {
        Bundle answer = ask("settings");
        return answer == null ? null : answer.getString("text");
    }

    /** Tells it that this app's log changed, so it can take the new copy even if it isn't opened for a while. */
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
