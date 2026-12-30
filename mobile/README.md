# Ould Yenge Info — Android app (Flutter)

Reads the same backend as the website (`https://ould-yenge.pages.dev`): home feed, categories, videos,
search, favourites (on device), share, and "Report news" (photos + GPS). The admin panel stays on the web.

The backend address is `lib/config.dart` (`--dart-define=SITE=...` overrides it).

## Build the APK
```
cd mobile
flutter pub get
flutter test
flutter build apk --release --split-per-abi
```
Outputs in `build/app/outputs/flutter-apk/`: `app-arm64-v8a-release.apk` (most phones) and
`app-armeabi-v7a-release.apk` (old 32-bit phones). Copy them to the website:

```
copy build\app\outputs\flutter-apk\app-arm64-v8a-release.apk   ..\public\downloads\ould-yenge-info.apk
copy build\app\outputs\flutter-apk\app-armeabi-v7a-release.apk ..\public\downloads\ould-yenge-info-32bit.apk
```
then rebuild and redeploy the site (`npm run build` + `wrangler pages deploy dist`).

## Signing key (IMPORTANT)
Releases are signed with `android/keystore/ould-yenge-release.jks`, configured by `android/key.properties`.
Both files are **not in git**. Keep a backup: if the key is lost, phones with the app installed will refuse
updates signed with a new key (users would have to uninstall first). Bump `version:` in `pubspec.yaml`
(e.g. `1.0.1+2`) for every release so Android accepts it as an update.

## Notes
- Reports sent from the app use the same upload flow as the site. They work while the site's Turnstile
  anti-spam check is not enforced; once `TURNSTILE_SECRET_KEY` is set the server answers 403 and the app
  offers to open the web form instead.
- iOS is not built (needs a Mac). iPhone users can use "Add to Home Screen" on the website.
