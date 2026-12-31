// Runs after npm install. While Wardi is open on the screen it plays the azan itself, so the Android alert
// must stay quiet then, or two azans would sound together. The notifications plugin has no setting for this.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const d = 'node_modules/@capacitor/local-notifications/android/src/main/kotlin/com/capacitorjs/plugins/localnotifications/';
const edit = (f, a, b) => { const s = readFileSync(d + f, 'utf8'); if (s.includes(b)) return; if (s.split(a).length !== 2) throw Error(f + ' changed: update android.mjs'); writeFileSync(d + f, s.replace(a, b)); };
if (existsSync(d)) {
  edit('LocalNotificationsPlugin.kt', '        fun fireReceived(', '        fun isOpen(): Boolean = getLocalNotificationsInstance()?.bridge?.app?.isActive == true\n\n        fun fireReceived(');
  edit('TimedNotificationPublisher.kt', '        notificationManager.notify(id, notification)', '        if (!LocalNotificationsPlugin.isOpen()) notificationManager.notify(id, notification)');
}
