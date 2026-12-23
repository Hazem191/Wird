#!/bin/bash
# Build a signed APK for وِرد without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner
# Requires: JDK 11+, Android SDK build-tools (aapt2, d8, zipalign, apksigner), android.jar (API 33).
#
#   export JAVA_HOME=/path/to/jdk
#   export BT=/path/to/sdk/build-tools/33.0.0
#   export PLAT=/path/to/sdk/platforms/android-33/android.jar
#   export KS_FILE=/path/to/release.jks KS_PASS=*** KEY_PASS=***
#   ./build.sh 2 1.1.0
set -e
export PATH="$JAVA_HOME/bin:$PATH"
PROJ="$(cd "$(dirname "$0")" && pwd)"
SRC="$PROJ/android"
OUT="$PROJ/build"
: "${BT:?set BT to your Android build-tools directory}"
: "${PLAT:?set PLAT to android.jar}"
: "${KS_FILE:?set KS_FILE to your keystore}"
: "${KS_PASS:?set KS_PASS}"
: "${KEY_PASS:=$KS_PASS}"
VERSION_CODE=${1:-1}
VERSION_NAME=${2:-1.0.0}

rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/gen" "$OUT/classes" "$OUT/dex"

echo "[1/6] aapt2 compile"
"$BT/aapt2" compile --dir "$SRC/res" -o "$OUT/compiled/res.zip"

echo "[2/6] aapt2 link"
"$BT/aapt2" link -o "$OUT/base.apk" \
  -I "$PLAT" \
  --manifest "$SRC/AndroidManifest.xml" \
  -R "$OUT/compiled/res.zip" \
  -A "$SRC/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 23 --target-sdk-version 33 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  --auto-add-overlay

echo "[3/6] javac"
find "$OUT/gen" "$SRC/java" -name '*.java' > "$OUT/sources.txt"
javac -nowarn -encoding UTF-8 -source 11 -target 11 -classpath "$PLAT" -d "$OUT/classes" @"$OUT/sources.txt" 2>&1 | grep -v "^Note:" || true

echo "[4/6] d8"
find "$OUT/classes" -name '*.class' > "$OUT/classes.txt"
"$BT/d8" --lib "$PLAT" --min-api 23 --output "$OUT/dex" @"$OUT/classes.txt"

echo "[5/6] package + align"
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q -j "$OUT/unsigned.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

echo "[6/6] sign"
"$BT/apksigner" sign --ks "$KS_FILE" --ks-pass "env:KS_PASS" \
  --key-pass "env:KEY_PASS" --v1-signing-enabled true --v2-signing-enabled true \
  --out "$PROJ/wird-$VERSION_NAME.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --print-certs "$PROJ/wird-$VERSION_NAME.apk" | head -3
ls -la "$PROJ/wird-$VERSION_NAME.apk"
