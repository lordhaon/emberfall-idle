#!/bin/sh
# Builds EmberfallIdle.apk: copies the game's files in as assets, then builds and signs with Gradle. Run from this folder.
# Needs Android Studio (its JDK and the Android SDK).
set -e
cd "$(dirname "$0")"
export JAVA_HOME="${JAVA_HOME_ANDROID:-/c/Program Files/Android/Android Studio/jbr}"
export ANDROID_HOME="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"

# the game's files
rm -rf www-assets && mkdir -p www-assets/www/js
cp ../index.html www-assets/www/
cp ../js/*.js www-assets/www/js/
cp -r ../js/mbfx www-assets/www/js/   # our own effects engine
# pixelfx (MIT): the engine and the effects the scene uses, with its license
mkdir -p www-assets/www/pixelfx
cp -r ../pixelfx/core ../pixelfx/fx ../pixelfx/LICENSE.txt ../pixelfx/NOTICE.md www-assets/www/pixelfx/

# the launcher icon (the burning d20 from pixel-art/app-icon)
python icon.py

# a signing key, made once and kept: every later APK must use the same one or it won't install as an update
if [ ! -f keystore.properties ]; then
  PW=$(python -I -c "import secrets; print(secrets.token_urlsafe(18))")
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore emberfall.keystore -storepass "$PW" -keypass "$PW" -alias emberfall \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Midnight Bitworks, O=Midnight Bitworks" >/dev/null 2>&1
  printf 'storeFile=emberfall.keystore\nstorePassword=%s\nkeyAlias=emberfall\nkeyPassword=%s\n' "$PW" "$PW" > keystore.properties
  echo "Made a new signing key: emberfall.keystore (+ keystore.properties). Back both up."
fi

./gradlew -q assembleRelease
cp build/outputs/apk/release/*-release.apk EmberfallIdle.apk
ls -la EmberfallIdle.apk
