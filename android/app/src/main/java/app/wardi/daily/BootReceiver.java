package app.wardi.daily;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.UserManager;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationRestoreReceiver;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;

/** After a restart: sets the coming azans again, and drops those whose time passed while the phone was off, so none sounds late. */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(a) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) return;
        if (!c.getSystemService(UserManager.class).isUserUnlocked()) return;
        forget(c, System.currentTimeMillis());
        new LocalNotificationRestoreReceiver().onReceive(c, i);
    }

    static void forget(Context c, long before) {
        NotificationStorage s = new NotificationStorage(c);
        for (String id : s.getSavedNotificationIds()) {
            LocalNotification n = s.getSavedNotification(id);
            if (n == null || n.getSchedule() == null || n.getSchedule().getAt() == null || n.getSchedule().getAt().getTime() < before) s.deleteNotification(id);
        }
    }
}
