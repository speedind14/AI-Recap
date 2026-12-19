#!/usr/bin/env bash
set -e
PKG_DIR=android/app/src/main/java/com/recapstudio/app
mkdir -p "$PKG_DIR"
cp native/SaveFilePlugin.java "$PKG_DIR/SaveFilePlugin.java"
cp native/MainActivity.java   "$PKG_DIR/MainActivity.java"

M=android/app/src/main/AndroidManifest.xml
if ! grep -q POST_NOTIFICATIONS "$M"; then
  sed -i 's#</manifest>#    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />\n</manifest>#' "$M"
fi
if ! grep -q largeHeap "$M"; then
  sed -i 's#<application#<application android:largeHeap="true"#' "$M"
fi
echo "Android patched"
