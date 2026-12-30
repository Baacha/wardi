# Wardi for iPhone

The Wardi web app inside a native iPhone app (Capacitor), with scheduled azan notifications.
`www/` is the built web app. To rebuild it from `../wird`, run `npm run build`.

## Put it on your iPhone
**With a Mac:** install Node 24 and Xcode, run `npm ci && npx cap sync ios`, open `ios/App/App.xcodeproj`, choose your Apple account under Signing & Capabilities, connect the iPhone and press Run. With a free Apple account the app stops after 7 days and must be installed again.

**Without a Mac:** push this folder to a GitHub repository. The "iPhone app" workflow compiles it on a cloud Mac. To deliver it through TestFlight you need the paid Apple Developer Program, an app record for bundle ID `app.wardi.daily` in App Store Connect, and an App Store Connect API key (Admin role). Add these repository secrets, then run the workflow: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`.

If the bundle ID is taken, change `app.wardi.daily` in `capacitor.config.json` and `ios/App/App.xcodeproj/project.pbxproj`.

## How the azan works
- iOS plays a notification sound for at most 30 seconds, so the alert plays a 26 to 29 second opening. Tapping it plays the full azan.
- iOS holds 64 scheduled notifications per app, about a week of azans. Opening Wardi renews them, and an alert reminds you a day before they run out.
- The ring switch and Focus modes can mute notifications.
