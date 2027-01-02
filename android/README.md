# The Android app

A small Android app that shows this web app full screen, from files inside the app. There's no Gradle and no libraries: a few plain Java files, built with Android's own tools by `build.sh`.

| Part | What it does |
|---|---|
| `java/…/App.java` | The only Java file that differs between My Cycle and WATCHOUT! |
| `MainActivity`, `PageClient` | The page, the back button, choosing a file. On the internet the page can only reach the Cloudflare part that links two phones |
| `Bridge` | What the page can ask of the phone. `js/ui/android.js` and `js/app/android.js` use it |
| `SavedData`, `LogCopy` | Saves at once to the app's own files, not to browser storage |
| `SisterApp`, `LogProvider` | One log for both apps on the same phone |
| `Reminders` | Shows notifications at the times the page hands over, also after a restart. Only My Cycle uses it |
| `Updater`, `PageCheck`, `PageStore`, `Installer` | Updates |

**These never change:** the package name in `AndroidManifest.xml`, the names data is saved under, and the signing key. A phone treats an app with another name or key as a different app, without the saved log.

## Releasing

Raise the version in `js/edition/edition.js` and `sw.js` and merge to `main`. The workflow **Android app** builds, signs and publishes the release. The build number comes from the version, so it always rises.

Installed apps look for a new version when opened, at most every 6 hours, and download only `page.jar`: the web app's files, signed with the same key. The app checks every file's signature, uses the new files from the next start, and goes back to its built-in ones if a new version twice fails to start.

A change to the Java files, the manifest or `res/` only reaches phones when the whole app is replaced. For that, raise `shell-version` and `SHELL` in `Updater.java` together. Installed apps then download the new APK themselves and install it over their own (`Installer`). Android allows that only when both are signed with the same key. The first time, the person taps **Install** and allows this app to install updates. After that, from Android 12 on, it normally goes in while the app is out of sight with nothing open. Android 10 and 11 ask for a tap each time, and so does any phone that wants one. If it fails, the app offers the download page.

Apps from before this was added (My Cycle 1.12.0 and WATCHOUT! 1.11.0) can't do it, and need one last download by hand.

## The signing key

The repository secret `ANDROID_SIGNING_KEY` holds it, and **both apps use the same one**, because they only share a log when their signatures match. It is one line: the private key (PKCS#8, DER, base64), a dot, and its certificate (DER, base64). Keep a copy in a password manager. GitHub doesn't show a secret again, and without the key no update can install over the app.

Without the secret the workflow makes no release and says so.

## One log for both apps

Android keeps apps' files apart, so each app has a copy of the log. Each copy counts the changes it holds from each app. After every change the app tells the other, which takes a copy that holds everything in its own. If each has a change the other lacks, the page joins them by the same rules as in the browser, and the app keeps both as they were before in `cyclelog.v1.before.mine` and `cyclelog.v1.before.theirs`. WATCHOUT! can read My Cycle's settings, for her answers about contraception and irregular cycles, without the PIN and what belongs to it. My Cycle only learns whether WATCHOUT! is set up.

## Privacy

Android's cloud backup is off. Moving straight from an old phone to a new one still brings the log. Two permissions show a question: to install its own updates, only when such an update is there, and in My Cycle to show notifications, only when a reminder is turned on. It uses the internet to look for updates on GitHub, and to link two phones if that is turned on. Inside the app the page has the web app's address, `popo54321.github.io`, because the Cloudflare part only answers that address. Its files still come from the app.

## Tests

- `bash android/tests/java.sh`: the update check and the log rules, on a computer.
- `android/tests/phone.mjs`: both apps on an emulated phone, in the workflow on every pull request. It takes pictures, kept with the run for 14 days.
