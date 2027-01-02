package io.github.popo54321.cycleapp;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Small file helpers. Plain Java, so they are tested on a computer too. */
final class Files {

    private Files() { }

    /** Hears each new whole percent of a download. */
    interface Progress { void at(int percent); }

    static byte[] readAll(InputStream in, long most) throws IOException { return readAll(in, most, 0, null); }

    /** Counts up to `size`. Without a size there is no percent to tell. */
    static byte[] readAll(InputStream in, long most, long size, Progress progress) throws IOException {
        try {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] part = new byte[8192];
            int told = -1;
            int read;
            while ((read = in.read(part)) > 0) {
                all.write(part, 0, read);
                if (all.size() > most) throw new IOException("too big");
                int percent = size > 0 ? (int) Math.min(100, all.size() * 100L / size) : told;
                if (percent != told && progress != null) progress.at(percent);
                told = percent;
            }
            return all.toByteArray();
        } finally {
            in.close();
        }
    }

    static String readText(InputStream in) throws IOException {
        return new String(readAll(in, 64L * 1024 * 1024), "UTF-8");
    }

    /** The file's text, or null when there is no such file. */
    static String read(File file) throws IOException {
        return file.isFile() ? readText(new FileInputStream(file)) : null;
    }

    /** Writes a new file beside the old one and then swaps them, so a phone that dies halfway keeps the old one. */
    static void write(File file, String text) throws IOException {
        File next = new File(file.getPath() + ".next");
        FileOutputStream out = new FileOutputStream(next);
        try {
            out.write(text.getBytes("UTF-8"));
            out.getFD().sync();
        } finally {
            out.close();
        }
        if (!next.renameTo(file)) throw new IOException("rename");
    }

    static void deleteTree(File file) {
        File[] inside = file.listFiles();
        if (inside != null) for (File each : inside) deleteTree(each);
        file.delete();
    }
}
