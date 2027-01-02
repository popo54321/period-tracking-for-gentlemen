package io.github.popo54321.cycleapp;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Binder;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.os.Process;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/** The door between the two apps on one phone. It opens only for the sister app, signed with the same key. */
public final class LogProvider extends ContentProvider {

    private void onlyForSisterApp() {
        boolean sameKey = getContext().getPackageManager().checkSignatures(Process.myUid(), Binder.getCallingUid()) == PackageManager.SIGNATURE_MATCH;
        if (!sameKey || !App.OTHER_PACKAGE.equals(getCallingPackage())) throw new SecurityException("not for this app");
    }

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri address, String mode) throws FileNotFoundException {
        onlyForSisterApp();
        if (!"r".equals(mode)) throw new FileNotFoundException();
        try {
            File log = new SavedData(getContext()).file(SavedData.LOG);
            return ParcelFileDescriptor.open(log, ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (FileNotFoundException e) {
            throw e;
        } catch (IOException e) {
            throw new FileNotFoundException();
        }
    }

    /** The sister app reads her answers, never what opens this app's lock. */
    private static String withoutLock(String own) {
        try {
            JSONObject answers = new JSONObject(own);
            answers.remove("pin");
            answers.remove("bio");
            return answers.toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    @Override
    public Bundle call(String what, String unused, Bundle extras) {
        onlyForSisterApp();
        SavedData saved = new SavedData(getContext());
        Bundle answer = new Bundle();
        try {
            if ("settings".equals(what)) {
                String own = saved.read(App.OWN_KEY);
                // Without the right to see the answers, the sister app only learns that this one is set up.
                if (own != null) answer.putString("text", App.SHARES_ANSWERS ? withoutLock(own) : "{}");
            } else if ("log-changed".equals(what)) {
                long caller = Binder.clearCallingIdentity();
                try {
                    // Two logs that must be joined wait until this app is opened, because the page does that.
                    saved.takeIn(new SisterApp(getContext()).log());
                } finally {
                    Binder.restoreCallingIdentity(caller);
                }
            }
        } catch (IOException e) {
            // The next start of either app tries again.
        }
        return answer;
    }

    @Override public String getType(Uri address) { return "application/octet-stream"; }
    @Override public Cursor query(Uri address, String[] columns, String where, String[] values, String order) { return null; }
    @Override public Uri insert(Uri address, ContentValues values) { return null; }
    @Override public int delete(Uri address, String where, String[] values) { return 0; }
    @Override public int update(Uri address, ContentValues values, String where, String[] with) { return 0; }
}
