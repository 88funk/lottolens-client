# Lotto Lens

Lotto Lens is an Expo React Native app for checking printed South African Lotto and PowerBall tickets. It reads the ticket photo on the device, lets you correct the boards and confirm the game, and sends only the selected game and board numbers to the lottery service.

## Run on Android

1. Install Node.js 22.13 or newer, JDK 17, and Android Studio with the Android 36 SDK, platform tools, and an emulator. Start an Android virtual device or connect an Android phone with USB debugging enabled.
2. In this app directory, run:

   ```sh
   npm ci
   cp .env.example .env
   npm run android
   ```

   The example environment points to the deployed HTTPS service at `https://lottoservice.onrender.com`. It works on an emulator or a physical phone with internet access.

   The first run builds a native development app. OCR is available in that app. Run `npm start` for subsequent JavaScript sessions. If you change `LOTTO_LOCAL_HTTP` after native folders have been generated, run `npx expo prebuild` and rebuild.

3. On the app home screen, tap **Check Ticket**. On a phone, allow the camera and tap **Capture ticket**, or tap **Import ticket photo**. For an emulator smoke test, copy the [sample ticket](test/sample-ticket.png) into the emulator's Downloads, then select it in the photo picker. You should see **Lotto** and two boards with the selections printed in the sample. Confirm the numbers and tap **Check results**.

### Android SDK troubleshooting on macOS

If Expo reports `Failed to resolve the Android SDK path` or `spawn adb ENOENT`, open Android Studio's **SDK Manager** and check the **Android SDK Location**. Install **Android 16 (API 36)** under **SDK Platforms**, plus **Android SDK Platform-Tools**, **Android SDK Build-Tools 36**, and **Android Emulator** under **SDK Tools**. Use **Device Manager** to create and start an emulator if you're using one.

In the terminal you use to launch Expo, set the path to the SDK Manager location. The following uses Android Studio's default macOS location.

```sh
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
adb devices
npm run android
```

An emulator or USB-connected device should show up as `device` in the `adb devices` output. To reuse these exports for future zsh sessions, add them to `~/.zshrc`.

If Gradle still reports `SDK location not found` when launched from your IDE, set `sdk.dir` in `android/local.properties` to the absolute SDK path shown in Android Studio. This file is machine-specific. Recreate it if a clean Expo prebuild removes it.

For a USB-connected phone, accept **Allow USB debugging** if the phone appears as `unauthorized`, then run `npm run android -- --device` to select the phone.

## Run on iOS

Install Xcode and CocoaPods, copy `.env.example` to `.env`, then run `npm run ios`. The simulator can import a ticket photo. Native camera testing uses an iPhone.

## Local backend development

To test a local Spring Boot server on port 8080, set `LOTTO_LOCAL_HTTP=1` in `.env` and set `EXPO_PUBLIC_LOTTO_API_URL` to `http://10.0.2.2:8080` on the Android emulator or `http://localhost:8080` on the iOS simulator. For a phone on the same network, use the Mac's LAN address. An Android phone connected by USB can also use `http://127.0.0.1:8080` after running `adb reverse tcp:8080 tcp:8080`.

## Backend contract

The app sends `POST /api/lotto-results/check-ticket/?game=lotto` with `Content-Type: text/plain`. The sample ticket sends `7,8,28,35,38,51|6,17,26,33,43,45`. PowerBall boards keep the PowerBall as the sixth value. Daily Lotto uses `game=daily-lotto` with five distinct selections from 1–36 per board. The results show the winning numbers, the matched selections, and each board's payout when the service provides it.

The endpoint compares boards against the latest available draw for the chosen game. It has no draw-date or ticket-ID parameter, so review the ticket date before using results for an older ticket. Printed layouts can vary. Confirm each recognized row before submitting, or enter the rows manually.

## Checks

Run `npm test` for the parser and request contract, and `npm run typecheck` for TypeScript.
