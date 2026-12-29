#!/usr/bin/env bash
# Builds the Android app without Gradle: Android's own tools and a few plain Java files.
#   KEYSTORE=... KEYSTORE_PASS=... bash android/build.sh <name>
# makes in android/build/:
#   <name>.apk    the whole app, to install by hand
#   page.jar      only the app files, signed with the same key: the installed app updates itself with this
#   update.json   which version that is
# TEST_BUILD=1 makes an app that a computer can look inside. It is never released.
set -euo pipefail
NAME=${1:?what to call the .apk}
: "${ANDROID_HOME:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"
export KEYSTORE_PASS
cd "$(dirname "$0")"
TOOLS=$ANDROID_HOME/build-tools/34.0.0
ANDROID=$ANDROID_HOME/platforms/android-34/android.jar

rm -rf build && mkdir -p build/classes build/assets
read -r VERSION BUILD APP < <(node tools/stage.mjs build/assets/www)
SHELL_VERSION=$(tr -d '[:space:]' < shell-version)
grep -q "int SHELL = $SHELL_VERSION;" java/io/github/popo54321/cycleapp/Updater.java || { echo "shell-version and Updater.java disagree" >&2; exit 1; }

cp AndroidManifest.xml build/
TEST=()
if [ -n "${TEST_BUILD:-}" ]; then
  TEST=(--debug-mode)
  sed -i 's/<application/<application android:usesCleartextTraffic="true"/' build/AndroidManifest.xml
fi

"$TOOLS/aapt2" compile --dir res -o build/res.zip
"$TOOLS/aapt2" link -o build/plain.apk -I "$ANDROID" --manifest build/AndroidManifest.xml -A build/assets \
  --min-sdk-version 29 --target-sdk-version 34 --version-code "$BUILD" --version-name "$VERSION" "${TEST[@]}" build/res.zip
# Java 17: the d8 in these build tools stops on class files that Java 21 makes.
javac --release 8 -nowarn -Xlint:-options -classpath "$ANDROID" -d build/classes java/io/github/popo54321/cycleapp/*.java
"$TOOLS/d8" --lib "$ANDROID" --min-api 29 --release --output build build/classes/io/github/popo54321/cycleapp/*.class
(cd build && zip -q -j plain.apk classes.dex)
"$TOOLS/zipalign" -f -p 4 build/plain.apk build/aligned.apk
"$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias app --ks-pass env:KEYSTORE_PASS --v4-signing-enabled false \
  --out "build/$NAME.apk" build/aligned.apk
"$TOOLS/apksigner" verify "build/$NAME.apk"

(cd build/assets/www && jar --create --file ../../page.jar .)
jarsigner -keystore "$KEYSTORE" -storepass:env KEYSTORE_PASS build/page.jar app > /dev/null
jarsigner -verify build/page.jar | grep -q "jar verified"
printf '{"version":"%s","shell":%s}\n' "$VERSION" "$SHELL_VERSION" > build/update.json
echo "built $NAME.apk: $APP $VERSION (build $BUILD)"
