#!/usr/bin/env bash
# Tests the plain Java parts of the Android app on a computer, with real signed bundles. No Android tools needed.
set -euo pipefail
cd "$(dirname "$0")/.."
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
J=java/io/github/popo54321/cycleapp
javac --release 8 -nowarn -Xlint:-options -d "$W/classes" $J/Files.java $J/PageCheck.java $J/LogCopy.java tests/JavaTest.java
for who in right wrong; do keytool -genkeypair -keystore "$W/$who.ks" -storepass secret1 -alias app -dname "CN=$who" -keyalg RSA -keysize 2048 2> /dev/null; done
keytool -exportcert -keystore "$W/right.ks" -storepass secret1 -alias app -file "$W/right.der" 2> /dev/null
bundle() { # name version shell app
  mkdir -p "$W/$1/js"; echo "<html>$2</html>" > "$W/$1/index.html"; echo "// $2" > "$W/$1/js/main.js"
  printf '{"app":"%s","version":"%s","shell":%s}\n' "$4" "$2" "$3" > "$W/$1/page.json"
  jar --create --file "$W/$1.jar" -C "$W/$1" .
}
sign() { jarsigner -keystore "$W/$2.ks" -storepass secret1 "$W/$1.jar" app > /dev/null 2>&1; }
put() { python3 -I -c 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],"a"); z.writestr(sys.argv[2],"x"); z.close()' "$W/$1.jar" "$2"; }
bundle good 1.10.0 2 app.right; sign good right
bundle wrongkey 1.10.0 2 app.right; sign wrongkey wrong
bundle unsigned 1.10.0 2 app.right
bundle changed 1.10.0 2 app.right; sign changed right; echo evil > "$W/changed/index.html"; jar --update --file "$W/changed.jar" -C "$W/changed" index.html
bundle added 1.10.0 2 app.right; sign added right; put added evil.js
bundle outside 1.10.0 2 app.right; put outside ../evil.js; sign outside right
bundle sister 1.10.0 2 app.wrong; sign sister right
bundle newshell 1.10.0 3 app.right; sign newshell right
java -cp "$W/classes" io.github.popo54321.cycleapp.JavaTest "$W"
