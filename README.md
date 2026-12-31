# Wardi for iPhone and Android

The Wardi web app inside native apps (Capacitor), with an azan that sounds while Wardi is closed.
`www/` is the built web app. To rebuild it from `../wird`, run `npm run build`.

## Put it on your iPhone
**With a Mac:** install Node 24 and Xcode, run `npm ci && npx cap sync ios`, open `ios/App/App.xcodeproj`, choose your Apple account under Signing & Capabilities, connect the iPhone and press Run. With a free Apple account the app stops after 7 days and must be installed again.

**Without a Mac:** push this folder to a GitHub repository. The "iPhone app" workflow compiles it on a cloud Mac. To deliver it through TestFlight you need the paid Apple Developer Program, an app record for bundle ID `app.wardi.daily` in App Store Connect, and an App Store Connect API key (Admin role). Add these repository secrets, then run the workflow: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`.

If the bundle ID is taken, change `app.wardi.daily` in `capacitor.config.json` and `ios/App/App.xcodeproj/project.pbxproj`.

## How the azan works
- iOS plays a notification sound for at most 30 seconds, so the alert plays a 26 to 29 second opening. Tapping it plays the full azan.
- iOS holds 64 scheduled notifications per app, about a week of azans. Opening Wardi renews them, and an alert reminds you a day before they run out.
- The ring switch and Focus modes can mute notifications.

## Android
- Install: open https://baacha.github.io/wardi/Wardi.apk on the phone and allow your browser to install apps. Android 8 or later, with an up-to-date Android System WebView.
- The "Android app" workflow compiles it and runs `android/test.mjs` on virtual phones: the azan with Wardi closed, its Stop button, silent mode, the Quran with the screen off, and a restart.
- The azan is played whole by `AzanService`, on the alarm volume, at the exact minute. Two weeks of alerts are set ahead, and set again after a restart.
- `android.mjs` makes two small changes to the notifications plugin after `npm install`.
- The published app is signed with a key that is not in this repository. An update must be signed with the same key, or phones will refuse it.
