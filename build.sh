#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME}"
: "${JAVA_HOME:?Set JAVA_HOME to JDK 21}"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/build-tools/${BUILD_TOOLS:-35.0.0}:$PATH"
jarfile="$ANDROID_HOME/platforms/android-36/android.jar"
work=$(mktemp -d "${TMPDIR:-/tmp}/guanwu-build.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex" out
node --test tests/*.test.mjs
aapt2 compile --dir res -o "$work/compiled.zip"
aapt2 link -o "$work/first.apk" -I "$jarfile" -A assets --manifest AndroidManifest.xml --java "$work/gen" "$work/compiled.zip"
javac --release 8 -encoding UTF-8 -classpath "$jarfile" -d "$work/classes" src/*.java "$work/gen/studio/guanwu/design/R.java"
jar cf "$work/classes.jar" -C "$work/classes" .
d8 --release --min-api 26 --lib "$jarfile" --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q -0 "$work/first.apk" classes.dex)
zipalign -P 16 -f 4 "$work/first.apk" "$work/aligned.apk"
if [[ -z "${GW_STORE:-}" ]]; then
    cp "$work/aligned.apk" out/Guanwu-unsigned.apk
    echo 'Unsigned build. Set GW_STORE and GW_PASSWORD_FILE to sign.'
    exit 0
fi
: "${GW_PASSWORD_FILE:?Provide the local keystore password file path}"
apk=out/Guanwu-2.0.0.apk
apksigner sign --ks "$GW_STORE" --ks-key-alias "${GW_ALIAS:-guanwu}" --ks-pass "file:$GW_PASSWORD_FILE" --out "$apk" "$work/aligned.apk"
apksigner verify --verbose "$apk"
zipalign -c -P 16 4 "$apk"
shasum -a 256 "$apk"
