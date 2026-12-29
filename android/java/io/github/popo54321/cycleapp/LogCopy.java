package io.github.popo54321.cycleapp;

import java.util.UUID;

/**
 * One app's copy of the log it shares with its sister app on the same phone.
 *
 * Android keeps each app's files apart, so both apps hold a copy. Copies with the same family come from the same
 * log, and the higher count is the newer one. Two logs that grew apart, because each app was used before the other
 * was installed, have different families. The page joins those once, and the result records which copy it took in.
 *
 * Plain Java, so the rules are tested on a computer too.
 */
final class LogCopy {

    private static final String FORMAT = "log1";

    final String family;
    final long count;
    final String joinedFamily;
    final long joinedCount;
    /** The log as the page wrote it, or null once it was erased. */
    final String text;

    private LogCopy(String family, long count, String joinedFamily, long joinedCount, String text) {
        this.family = family;
        this.count = count;
        this.joinedFamily = joinedFamily;
        this.joinedCount = joinedCount;
        this.text = text;
    }

    static LogCopy first(String text) {
        return new LogCopy(UUID.randomUUID().toString(), 1, "-", 0, text);
    }

    LogCopy changedTo(String newText) {
        return new LogCopy(family, count + 1, joinedFamily, joinedCount, newText);
    }

    LogCopy joinedWith(LogCopy other, String together) {
        return new LogCopy(family, Math.max(count, other.count) + 1, other.family, other.count, together);
    }

    /** Whether this copy already holds everything in mine, so mine can be replaced by it. */
    boolean replaces(LogCopy mine) {
        if (mine == null) return true;
        if (family.equals(mine.family)) return count > mine.count;
        if (joinedFamily.equals(mine.family) && joinedCount >= mine.count) return true;
        return mine.text == null && text != null;
    }

    static boolean mustBeJoined(LogCopy mine, LogCopy theirs) {
        return mine != null && theirs != null && mine.text != null && theirs.text != null
                && !mine.family.equals(theirs.family) && !theirs.replaces(mine) && !mine.replaces(theirs);
    }

    String toFile() {
        String head = FORMAT + " " + family + " " + count + " " + joinedFamily + " " + joinedCount + " " + (text == null ? "erased" : "kept");
        return text == null ? head + "\n" : head + "\n" + text;
    }

    /** The copy in a file's text, or null when it isn't one. */
    static LogCopy fromFile(String file) {
        if (file == null) return null;
        int end = file.indexOf('\n');
        String[] head = end < 0 ? new String[0] : file.substring(0, end).split(" ");
        if (head.length != 6 || !head[0].equals(FORMAT)) return null;
        try {
            return new LogCopy(head[1], Long.parseLong(head[2]), head[3], Long.parseLong(head[4]), head[5].equals("kept") ? file.substring(end + 1) : null);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
