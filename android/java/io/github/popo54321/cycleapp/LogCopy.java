package io.github.popo54321.cycleapp;

import java.util.Map;
import java.util.TreeMap;

/**
 * One app's copy of the log it shares with its sister app on the same phone.
 *
 * Android keeps each app's files apart, so both apps hold a copy. Each copy lists how many changes it holds from
 * each installed app. A copy that holds every change of another one can replace it. When each holds a change that the
 * other lacks, neither may win, and the page joins the two.
 *
 * Plain Java, so the rules are tested on a computer too.
 */
final class LogCopy {

    private static final String FORMAT = "log1";

    /** How many changes this copy holds, by the app that made them. */
    private final Map<String, Long> changes;
    /** The log as the page wrote it, or null once it was erased. */
    final String text;

    private LogCopy(Map<String, Long> changes, String text) {
        this.changes = changes;
        this.text = text;
    }

    static LogCopy first(String app, String text) {
        return new LogCopy(new TreeMap<String, Long>(), null).changedBy(app, text);
    }

    LogCopy changedBy(String app, String newText) {
        Map<String, Long> now = new TreeMap<String, Long>(changes);
        now.put(app, changesFrom(app) + 1);
        return new LogCopy(now, newText);
    }

    LogCopy joinedWith(LogCopy other, String app, String together) {
        Map<String, Long> both = new TreeMap<String, Long>(changes);
        for (String each : other.changes.keySet()) both.put(each, Math.max(changesFrom(each), other.changesFrom(each)));
        return new LogCopy(both, null).changedBy(app, together);
    }

    private long changesFrom(String app) {
        Long count = changes.get(app);
        return count == null ? 0 : count;
    }

    private boolean holdsAllOf(LogCopy other) {
        for (String app : other.changes.keySet()) if (changesFrom(app) < other.changesFrom(app)) return false;
        return true;
    }

    /** Whether mine can be replaced by this copy without losing anything. */
    boolean replaces(LogCopy mine) {
        if (mine == null) return true;
        if (holdsAllOf(mine)) return !mine.holdsAllOf(this);
        return mine.text == null && text != null && !mine.holdsAllOf(this);
    }

    static boolean mustBeJoined(LogCopy mine, LogCopy theirs) {
        return mine != null && theirs != null && mine.text != null && theirs.text != null
                && !mine.holdsAllOf(theirs) && !theirs.holdsAllOf(mine);
    }

    String toFile() {
        StringBuilder file = new StringBuilder(FORMAT).append(text == null ? " erased" : " kept");
        for (Map.Entry<String, Long> each : changes.entrySet()) file.append(' ').append(each.getKey()).append('=').append(each.getValue());
        return file.append('\n').append(text == null ? "" : text).toString();
    }

    /** The copy in a file's text, or null when it isn't one. */
    static LogCopy fromFile(String file) {
        int end = file == null ? -1 : file.indexOf('\n');
        if (end < 0) return null;
        String[] head = file.substring(0, end).split(" ");
        if (head.length < 3 || !head[0].equals(FORMAT)) return null;
        Map<String, Long> changes = new TreeMap<String, Long>();
        try {
            for (int i = 2; i < head.length; i++) {
                String[] each = head[i].split("=");
                if (each.length != 2) return null;
                changes.put(each[0], Long.parseLong(each[1]));
            }
        } catch (NumberFormatException e) {
            return null;
        }
        return new LogCopy(changes, head[1].equals("kept") ? file.substring(end + 1) : null);
    }
}
