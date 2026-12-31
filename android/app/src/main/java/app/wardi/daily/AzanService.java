package app.wardi.daily;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/**
 * Plays the whole azan while Wardi is closed. A notification's own sound will not do: Android mutes it when several
 * alerts are waiting, and stops it when the list of alerts is pulled down. This plays on the alarm volume, stays quiet
 * when the phone is on silent or in a call, and stops from its button, a swipe or a tap.
 */
public class AzanService extends Service {

    static final String STOP = "stop";
    static volatile String now; // the prayer whose azan is sounding
    private MediaPlayer player;
    private AudioFocusRequest focus;
    private Notification alert; // as it stays in the list once the azan is over
    private int id;

    @Override
    public int onStartCommand(Intent in, int flags, int startId) {
        if (in == null || STOP.equals(in.getAction())) { end(false); return START_NOT_STICKY; }
        release();
        if (alert != null) ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        id = in.getIntExtra("id", 2000000002);
        alert = Build.VERSION.SDK_INT >= 33 ? in.getParcelableExtra("alert", Notification.class) : in.getParcelableExtra("alert");
        PendingIntent stop = PendingIntent.getService(this, 3, new Intent(this, AzanService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(this, alert).setOngoing(true).setAutoCancel(false).setDeleteIntent(stop)
            .addAction(0, in.getStringExtra("stop"), stop).setCategory(NotificationCompat.CATEGORY_ALARM).build();
        ServiceCompat.startForeground(this, id, n, Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0);
        AudioManager am = getSystemService(AudioManager.class);
        if (am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL || am.getMode() != AudioManager.MODE_NORMAL) { end(true); return START_NOT_STICKY; }
        AudioAttributes how = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(how)
            .setOnAudioFocusChangeListener(c -> { if (c == AudioManager.AUDIOFOCUS_LOSS || c == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) end(true); }).build();
        am.requestAudioFocus(focus);
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(how);
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            player.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/raw/" + in.getStringExtra("sound")));
            player.setOnCompletionListener(p -> end(true));
            player.setOnErrorListener((p, a, b) -> { end(true); return true; });
            player.prepare();
            player.start();
            now = in.getStringExtra("k");
        } catch (Exception e) { end(true); }
        return START_NOT_STICKY;
    }

    private void release() {
        now = null;
        if (player != null) { player.release(); player = null; }
        if (focus != null) { getSystemService(AudioManager.class).abandonAudioFocusRequest(focus); focus = null; }
    }

    private void end(boolean keep) {
        release();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        if (keep && alert != null) { // same line in the list, without the button and without a second pop-up
            NotificationManager m = getSystemService(NotificationManager.class);
            m.notify(id + 1, new NotificationCompat.Builder(this, alert).setSilent(true).setTimeoutAfter(3 * 3600000L).build());
        }
        alert = null;
        stopSelf();
    }

    @Override public void onDestroy() { release(); super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
