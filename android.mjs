// Runs after npm install. While Wardi is open on the screen it plays the azan itself, so the Android alert
// must stay quiet then, or two azans would sound together. While it is closed, AzanService plays the azan.
// The notifications plugin has no setting for either.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const d = 'node_modules/@capacitor/local-notifications/android/src/main/kotlin/com/capacitorjs/plugins/localnotifications/';
const edit = (f, a, b) => { const s = readFileSync(d + f, 'utf8'); if (s.includes(b)) return; if (s.split(a).length !== 2) throw Error(f + ' changed: update android.mjs'); writeFileSync(d + f, s.replace(a, b)); };
if (existsSync(d)) {
  edit('LocalNotificationsPlugin.kt', '        fun fireReceived(', '        fun isOpen(): Boolean = getLocalNotificationsInstance()?.bridge?.app?.isActive == true\n\n        fun fireReceived(');
  edit('TimedNotificationPublisher.kt', '        notificationManager.notify(id, notification)', `        if (!LocalNotificationsPlugin.isOpen()) show(context, notificationManager, id, notification, notificationJson)`);
  edit('TimedNotificationPublisher.kt', '    private fun rescheduleNotificationIfNeeded(', `    // Wardi: only the newest prayer alerts stay in the list, and an azan is played whole by AzanService.
    private fun show(context: Context, manager: NotificationManager, id: Int, notification: Notification, json: com.getcapacitor.JSObject?) {
        val old = System.currentTimeMillis() - 2 * 3600000L
        for (n in manager.activeNotifications) if (n.id < 1999999999 && n.postTime < old) manager.cancel(n.tag, n.id)
        val extra = json?.getJSObject("extra")
        val sound = extra?.getString("sound")
        if (sound != null) try {
            val i = Intent().setClassName(context, "app.wardi.daily.AzanService").putExtra("id", id).putExtra("alert", notification).putExtra("sound", sound).putExtra("stop", extra.getString("stop"))
            context.startForegroundService(i)
            return
        } catch (e: RuntimeException) {
            Logger.error(Logger.tags("LN"), "Azan player could not start", e)
        }
        manager.notify(id, notification)
    }

    private fun rescheduleNotificationIfNeeded(`);
}
