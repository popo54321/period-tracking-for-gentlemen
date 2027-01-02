package io.github.popo54321.cycleapp;

/** What makes this Android app WATCHOUT!. Every other Java file is the same in My Cycle. */
final class App {
    static final String DOWNLOADS = "https://github.com/popo54321/period-tracking-for-gentlemen/releases/latest/download/";
    static final String APK = "watchout.apk";
    static final String DOWNLOAD_PAGE = "https://github.com/popo54321/period-tracking-for-gentlemen/releases/latest";

    /** Where the page keeps its own settings, and where the sister app keeps its own. */
    static final String OWN_KEY = "watchout.v1";
    static final String OTHER_KEY = "mycycle.v1";
    static final String OTHER_PACKAGE = "io.github.popo54321.mycycle";

    /** The PIN is kept beside the settings here, so My Cycle only learns whether WATCHOUT! is set up. */
    static final boolean SHARES_ANSWERS = false;

    private App() { }
}
