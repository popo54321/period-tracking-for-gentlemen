package io.github.popo54321.cycleapp;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.security.cert.Certificate;
import java.util.Arrays;
import java.util.Enumeration;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Checks a downloaded bundle of app files and unpacks it. Every file must be signed with the installed app's own key,
 * so nobody without that key can change what runs. Plain Java, so it is tested on a computer too.
 */
final class PageCheck {

    private static final long MOST = 20L * 1024 * 1024;
    private static final String ABOUT = "page.json";

    /** Why a bundle was refused. */
    static final class Refused extends Exception { Refused(String why) { super(why); } }

    private PageCheck() { }

    /**
     * Unpacks the bundle into a folder that must not exist yet, and returns its version.
     * It must be for this app, newer than the current version, and need nothing this shell can't do.
     */
    static String unpack(File bundle, byte[] certificate, String app, int shell, String current, File folder) throws Refused, IOException {
        if (folder.exists()) throw new Refused("exists");
        File part = new File(folder.getPath() + ".part");
        Files.deleteTree(part);
        JarFile jar = new JarFile(bundle, true);
        try {
            String about = null;
            boolean hasPage = false;
            long total = 0;
            Enumeration<JarEntry> entries = jar.entries();
            while (entries.hasMoreElements()) {
                JarEntry entry = entries.nextElement();
                String name = entry.getName();
                if (entry.isDirectory() || name.startsWith("META-INF/")) continue;
                if (!safe(name)) throw new Refused("path");
                // Reading an entry to its end is what checks it against its signature.
                byte[] content = Files.readAll(jar.getInputStream(entry), MOST);
                total += content.length;
                if (total > MOST) throw new Refused("size");
                if (!signedBy(entry.getCertificates(), certificate)) throw new Refused("signature");
                if (name.equals("index.html")) hasPage = true;
                if (name.equals(ABOUT)) about = Files.readText(new ByteArrayInputStream(content));
                File file = new File(part, name);
                File parent = file.getParentFile();
                if (!parent.isDirectory() && !parent.mkdirs()) throw new IOException("mkdir");
                FileOutputStream out = new FileOutputStream(file);
                try { out.write(content); } finally { out.close(); }
            }
            if (!hasPage || about == null) throw new Refused("incomplete");
            if (!app.equals(find(about, "\"app\"\\s*:\\s*\"([^\"]+)\""))) throw new Refused("app");
            if (Integer.parseInt(find(about, "\"shell\"\\s*:\\s*([0-9]{1,6})")) > shell) throw new Refused("shell");
            String version = find(about, "\"version\"\\s*:\\s*\"([0-9]+(?:\\.[0-9]+){1,3})\"");
            if (!newer(version, current)) throw new Refused("notnewer");
            if (!part.renameTo(folder)) throw new IOException("rename");
            return version;
        } catch (SecurityException e) {
            throw new Refused("signature");
        } finally {
            jar.close();
            Files.deleteTree(part);
        }
    }

    private static String find(String text, String pattern) throws Refused {
        Matcher match = Pattern.compile(pattern).matcher(text);
        if (!match.find()) throw new Refused("incomplete");
        return match.group(1);
    }

    /** Only plain names inside the folder, so nothing can be read or written outside it. */
    static boolean safe(String name) {
        if (name.isEmpty() || name.startsWith("/") || name.contains("\\") || name.contains(":")) return false;
        for (String part : name.split("/", -1)) if (part.isEmpty() || part.equals(".") || part.equals("..")) return false;
        return true;
    }

    private static boolean signedBy(Certificate[] signers, byte[] certificate) {
        if (signers == null) return false;
        for (Certificate signer : signers) {
            try {
                if (Arrays.equals(signer.getEncoded(), certificate)) return true;
            } catch (java.security.cert.CertificateEncodingException e) {
                return false;
            }
        }
        return false;
    }

    /** "1.10" is newer than "1.9". */
    static boolean newer(String version, String than) {
        String[] a = version.split("\\."), b = than.split("\\.");
        for (int i = 0; i < Math.max(a.length, b.length); i++) {
            int x = i < a.length ? number(a[i]) : 0, y = i < b.length ? number(b[i]) : 0;
            if (x != y) return x > y;
        }
        return false;
    }

    private static int number(String text) {
        try { return Integer.parseInt(text); } catch (NumberFormatException e) { return 0; }
    }
}
