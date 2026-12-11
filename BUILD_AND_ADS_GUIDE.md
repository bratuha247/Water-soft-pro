# Water Sort Pro — Capacitor Android & Google AdMob Guide

## 1. Architecture & AdMob IDs (Configured)
- **Capacitor Android AdMob SDK**: `@capacitor/core@^9.1.1`, `@capacitor/android@^9.1.1`, and `@capacitor-community/admob@^9.0.0` (bundling Google Mobile Ads Next-Gen SDK & UMP).
- **Production AdMob IDs**:
  - `ADMOB_APP_ID`: `ca-app-pub-9868489587964333~9104199827`
  - `ADMOB_BANNER_ID`: `ca-app-pub-9868489587964333/7692266999`
  - `ADMOB_INTERSTITIAL_ID`: `ca-app-pub-9868489587964333/8057877313`
  - `ADMOB_REWARDED_ID`: `ca-app-pub-9868489587964333/6243453952`
- **Android Native Configuration**:
  - `android/app/src/main/AndroidManifest.xml`: Includes `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />`, `INTERNET`, and `ACCESS_NETWORK_STATE`.
  - `android/app/src/main/res/values/strings.xml`: Defines `admob_app_id` = `ca-app-pub-9868489587964333~9104199827`.
  - `capacitor.config.json`: Sets `plugins.AdMob.appIdAndroid` and `initializeForTesting: false`.

## 2. Ad Placement Rules
- **Banner (`BOTTOM_CENTER`, `ADAPTIVE_BANNER`)**: Shown only on the bottom Main Menu area and hidden whenever gameplay or modals open.
- **Interstitial**: Preloaded cleanly and shown only between completed levels, capped at **max 1 every 3 completed levels** and **max 1 every 120 seconds**.
- **Rewarded Video**: Shown only when the player opts in (Shop Reward Center, Daily Bonus, or Theme Preview), validates completion events, respects consent & Non-Personalized Ads (`npa`), and deduplicates receipts via `src/ads/RewardManager.ts`.

## 3. Building the Android APK
1. Build web assets & sync Capacitor Android:
   ```bash
   npm run build
   npx cap sync android
   ```
2. Build APK in Android Studio (`npx cap open android`) or via Gradle:
   ```bash
   cd android && ./gradlew assembleDebug
   # For signed Play Store release AAB/APK:
   cd android && ./gradlew bundleRelease
   ```
The debug APK is output to `android/app/build/outputs/apk/debug/app-debug.apk`.
