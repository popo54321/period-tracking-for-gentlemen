package io.github.popo54321.cycleapp;

import android.content.Context;
import android.content.SharedPreferences;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * What the page saves, one file for each name, in the app's own folder that no other app can open.
 * A browser writes its storage a few seconds late, and an app can be closed before that. These are written at once.
 */
final class SavedData {

    static final String LOG = "cyclelog.v1";
    private static final Pattern NAME = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._-]{0,99}");
    private static final Object LOCK = new Object();

    private final File folder;
    private final SharedPreferences about;

    SavedData(Context context) {
        folder = new File(context.getFilesDir(), "saved");
        folder.mkdirs();
        about = context.getSharedPreferences("saved", Context.MODE_PRIVATE);
    }

    /** Tells this installation's changes to the log apart from the sister app's. */
    private String thisApp() {
        String id = about.getString("id", null);
        if (id == null) {
            id = UUID.randomUUID().toString();
            about.edit().putString("id", id).commit();
        }
        return id;
    }

    File file(String name) throws IOException {
        if (name == null || !NAME.matcher(name).matches() || name.endsWith(".next")) throw new IOException("name");
        return new File(folder, name);
    }

    /** The saved text, or null when nothing is saved under that name. */
    String read(String name) throws IOException {
        synchronized (LOCK) {
            if (!name.equals(LOG)) return Files.read(file(name));
            LogCopy copy = logCopy();
            return copy == null ? null : copy.text;
        }
    }

    void write(String name, String text) throws IOException {
        synchronized (LOCK) {
            if (!name.equals(LOG)) {
                Files.write(file(name), text);
                return;
            }
            LogCopy copy = logCopy();
            writeLog(copy == null ? LogCopy.first(thisApp(), text) : copy.changedBy(thisApp(), text));
        }
    }

    void remove(String name) throws IOException {
        synchronized (LOCK) {
            if (!name.equals(LOG)) {
                file(name).delete();
                return;
            }
            LogCopy copy = logCopy();
            if (copy != null && copy.text != null) writeLog(copy.changedBy(thisApp(), null));
        }
    }

    List<String> names() throws IOException {
        List<String> names = new ArrayList<String>();
        String[] files = folder.list();
        if (files == null) return names;
        for (String name : files) if (NAME.matcher(name).matches() && !name.endsWith(".next") && read(name) != null) names.add(name);
        return names;
    }

    private LogCopy logCopy() throws IOException {
        String saved = Files.read(file(LOG));
        LogCopy copy = LogCopy.fromFile(saved);
        // Never seen in practice. A file that can't be read is put aside, so a new log can't write over it.
        if (saved != null && copy == null) file(LOG).renameTo(file(LOG + ".broken"));
        return copy;
    }

    private void writeLog(LogCopy copy) throws IOException {
        Files.write(file(LOG), copy.toFile());
    }

    /** Whether the sister app's copy holds something that this one doesn't. */
    boolean lacks(LogCopy theirs) throws IOException {
        synchronized (LOCK) {
            LogCopy mine = logCopy();
            return theirs != null && (theirs.replaces(mine) || LogCopy.mustBeJoined(mine, theirs));
        }
    }

    /** Takes over the sister app's copy when nothing is lost by it. Returns its text when the two must be joined, or else null. */
    String takeIn(LogCopy theirs) throws IOException {
        if (theirs == null) return null;
        synchronized (LOCK) {
            LogCopy mine = logCopy();
            if (theirs.replaces(mine)) writeLog(theirs);
            else if (LogCopy.mustBeJoined(mine, theirs)) return theirs.text;
            return null;
        }
    }

    /** Saves what the page made of both logs, and keeps each one as it was before. */
    void join(LogCopy theirs, String together) throws IOException {
        synchronized (LOCK) {
            LogCopy mine = logCopy();
            if (!LogCopy.mustBeJoined(mine, theirs)) return;
            Files.write(file(LOG + ".before.mine"), mine.text);
            Files.write(file(LOG + ".before.theirs"), theirs.text);
            writeLog(mine.joinedWith(theirs, thisApp(), together));
        }
    }
}
