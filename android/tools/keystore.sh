#!/usr/bin/env bash
# Turns the repository secret into a key file the build can use: bash android/tools/keystore.sh <file>
# ANDROID_SIGNING_KEY is one line: the private key (PKCS#8) and its certificate, both DER in base64, with a dot between.
# KEYSTORE_PASS only protects the temporary file.
set -euo pipefail
: "${ANDROID_SIGNING_KEY:?}" "${KEYSTORE_PASS:?}"
export KEYSTORE_PASS
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
line=$(printf '%s' "$ANDROID_SIGNING_KEY" | tr -d '[:space:]')
wrong() { echo "::error::ANDROID_SIGNING_KEY isn't a whole signing key. Copy it again from the start to the end."; exit 1; }
[ "${line#*.}" != "$line" ] || wrong
printf '%s' "${line%%.*}" | base64 -d 2>/dev/null | openssl pkey -inform DER -out "$work/key.pem" 2>/dev/null || wrong
printf '%s' "${line#*.}" | base64 -d 2>/dev/null | openssl x509 -inform DER -out "$work/certificate.pem" 2>/dev/null || wrong
openssl pkcs12 -export -name app -inkey "$work/key.pem" -in "$work/certificate.pem" -out "$1" -passout env:KEYSTORE_PASS 2>/dev/null || wrong
