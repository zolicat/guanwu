#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/build-tools/${BUILD_TOOLS:-35.0.0}:$ANDROID_HOME/platform-tools:$PATH"
test -n "$ANDROID_SERIAL"
[[ "$ANDROID_SERIAL" == emulator-* ]]
jarfile="$ANDROID_HOME/platforms/android-36/android.jar"
work=$(mktemp -d "${TMPDIR:-/tmp}/gw-test.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex" out
aapt2 link -o "$work/first.apk" -I "$jarfile" --manifest tests/device.xml
javac --release 8 -encoding UTF-8 -classpath "$jarfile" -d "$work/classes" tests/DeviceCheck.java
jar cf "$work/classes.jar" -C "$work/classes" .
d8 --release --min-api 26 --lib "$jarfile" --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q -0 "$work/first.apk" classes.dex)
zipalign -P 16 -f 4 "$work/first.apk" "$work/aligned.apk"
apksigner sign --ks "$GW_STORE" --ks-key-alias "${GW_ALIAS:-guanwu}" --ks-pass "file:$GW_PASSWORD_FILE" --out out/Check.apk "$work/aligned.apk"
adb install --no-incremental -r out/Check.apk
adb shell am instrument -w -e mode "${1:-network}" studio.guanwu.check/.DeviceCheck | tee "$work/test.txt"
grep -q "^PASS ${1:-network}" "$work/test.txt"
