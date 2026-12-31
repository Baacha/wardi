package app.wardi.daily;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/** Keeps the Quran playing while the screen is off, with a Stop button in the notifications. */
public class PlayService extends Service {

    private PowerManager.WakeLock lock;

    @Override
    public int onStartCommand(Intent in, int flags, int id) {
        if (in != null && "stop".equals(in.getAction())) { WardiPlugin.stopSound(); stopSelf(); return START_NOT_STICKY; }
        String title = in == null ? "Wardi" : in.getStringExtra("title"), stop = in == null ? "Stop" : in.getStringExtra("stop");
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("playing", "Quran", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 1, getPackageManager().getLaunchIntentForPackage(getPackageName()), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent end = PendingIntent.getService(this, 2, new Intent(this, PlayService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(this, "playing").setSmallIcon(R.drawable.ic_stat_wardi).setColor(0xFF0A4F97).setContentTitle(title)
            .setContentIntent(open).setOngoing(true).setSilent(true).addAction(0, stop, end).build();
        ServiceCompat.startForeground(this, 2000000001, n, Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0);
        if (lock == null) lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "wardi:quran");
        lock.setReferenceCounted(false);
        lock.acquire(6 * 3600000L);
        return START_NOT_STICKY;
    }

    @Override public void onTaskRemoved(Intent i) { stopSelf(); }
    @Override public void onDestroy() { if (lock != null && lock.isHeld()) lock.release(); super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
