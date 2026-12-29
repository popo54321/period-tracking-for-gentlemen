package io.github.popo54321.cycleapp;

import java.io.File;

/** The parts of the Android app that are plain Java: java ...JavaTest <folder with bundles from run.sh> */
public final class JavaTest {

    private static int failures = 0;

    private static void check(String what, Object expected, Object got) {
        boolean ok = String.valueOf(expected).equals(String.valueOf(got));
        if (!ok) failures++;
        System.out.println((ok ? "ok    " : "FAIL  ") + what + (ok ? "" : ": expected " + expected + ", got " + got));
    }

    private static String unpack(File folder, String bundle, String current) throws Exception {
        File out = new File(folder, "out");
        Files.deleteTree(out);
        byte[] certificate = java.nio.file.Files.readAllBytes(new File(folder, "right.der").toPath());
        try {
            String version = PageCheck.unpack(new File(folder, bundle + ".jar"), certificate, "app.right", 2, current, out);
            return new File(out, "js/main.js").isFile() ? version : "nothing unpacked";
        } catch (PageCheck.Refused e) {
            return (out.exists() || new File(folder, "out.part").exists() ? "left files, " : "") + e.getMessage();
        }
    }

    private static void bundles(File folder) throws Exception {
        check("a genuine bundle", "1.10.0", unpack(folder, "good", "1.9.0"));
        check("signed with another key", "signature", unpack(folder, "wrongkey", "1.9.0"));
        check("not signed", "signature", unpack(folder, "unsigned", "1.9.0"));
        check("changed after signing", "signature", unpack(folder, "changed", "1.9.0"));
        check("a file added after signing", "signature", unpack(folder, "added", "1.9.0"));
        check("a file aimed outside the folder", "path", unpack(folder, "outside", "1.9.0"));
        check("the sister app's bundle", "app", unpack(folder, "sister", "1.9.0"));
        check("needs a newer Android app", "shell", unpack(folder, "newshell", "1.9.0"));
        check("the version already here", "notnewer", unpack(folder, "good", "1.10.0"));
        check("1.10 is newer than 1.9", true, PageCheck.newer("1.10.0", "1.9.9"));
        check("1.9 is not newer than 1.10", false, PageCheck.newer("1.9.9", "1.10.0"));
        for (String name : new String[]{"../x", "a/../b", "/a", "a//b", "a\\b", "c:x", "", "a/"}) check("unsafe name " + name, false, PageCheck.safe(name));
        check("safe name", true, PageCheck.safe("js/app/app.js"));
    }

    private static void logs() {
        LogCopy hers = LogCopy.first("{\"a\":1}\nsecond line");
        LogCopy read = LogCopy.fromFile(hers.toFile());
        check("a log survives being written and read", hers.text, read.text);
        check("the same copy doesn't replace itself", false, read.replaces(hers));
        LogCopy newer = read.changedTo("b");
        check("a newer copy replaces an older one", true, newer.replaces(hers));
        check("an older copy doesn't replace a newer one", false, hers.replaces(newer));
        check("copies of one log are never joined", false, LogCopy.mustBeJoined(hers, newer));
        check("any copy replaces nothing at all", true, hers.replaces(null));

        LogCopy erased = LogCopy.fromFile(newer.changedTo(null).toFile());
        check("erasing reads back as erased", null, erased.text);
        check("erasing reaches the other app", true, erased.replaces(newer));

        LogCopy his = LogCopy.first("his");
        check("two separate logs must be joined", true, LogCopy.mustBeJoined(newer, his));
        check("an erased log gives way to one with entries", true, his.replaces(erased));
        check("an erased log is not joined", false, LogCopy.mustBeJoined(erased, his));
        LogCopy joined = LogCopy.fromFile(newer.joinedWith(his, "both").toFile());
        check("the joined log replaces hers", true, joined.replaces(newer));
        check("the joined log replaces his", true, joined.replaces(his));
        check("his doesn't replace the joined log", false, his.replaces(joined));
        check("once joined, there's nothing left to join", false, LogCopy.mustBeJoined(joined, his));
        check("later changes still replace his", true, joined.changedTo("more").replaces(his));
        LogCopy hisLater = his.changedTo("his, later");
        check("if he logged more in between, they are joined again", true, LogCopy.mustBeJoined(joined, hisLater));

        for (String junk : new String[]{"", "{}", "log1 x", "log1 a b c d kept\nx", "log9 a 1 - 0 kept\nx"}) check("not a log: " + junk.replace("\n", "|"), null, LogCopy.fromFile(junk));
        check("no file", null, LogCopy.fromFile(null));
    }

    private static void files(File folder) throws Exception {
        File file = new File(folder, "note");
        Files.write(file, "one");
        Files.write(file, "two ก");
        check("a file is replaced whole", "two ก", Files.read(file));
        check("no half-written file is left", false, new File(folder, "note.next").exists());
        check("a missing file reads as nothing", null, Files.read(new File(folder, "none")));
    }

    public static void main(String[] args) throws Exception {
        File folder = new File(args[0]);
        bundles(folder);
        logs();
        files(folder);
        System.out.println(failures == 0 ? "all passed" : failures + " failed");
        System.exit(failures == 0 ? 0 : 1);
    }
}
