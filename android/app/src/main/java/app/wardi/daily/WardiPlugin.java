package app.wardi.daily;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What the web page cannot do inside an Android app: sharing, settings pages, and sound with the screen off. */
@CapacitorPlugin(name = "Wardi")
public class WardiPlugin extends Plugin {

    private static WardiPlugin self;

    @Override
    public void load() {
        self = this;
        BootReceiver.forget(getContext(), System.currentTimeMillis() - 86400000L);
    }

    // --- sharing and settings ---
    @PluginMethod
    public void share(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        getActivity().startActivity(Intent.createChooser(i, null));
        call.resolve();
    }

    @PluginMethod
    public void settings(PluginCall call) {
        Intent i = "al".equals(call.getString("page"))
            ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        getActivity().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void hush(PluginCall call) { // the azan of a closed Wardi, once the app takes over
        AzanService.now = null;
        getContext().stopService(new Intent(getContext(), AzanService.class));
        call.resolve();
    }

    @PluginMethod
    public void now(PluginCall call) { call.resolve(new JSObject().put("k", AzanService.now)); }

    // --- recitation with the screen off ---
    @PluginMethod
    public void playing(PluginCall call) {
        Intent i = new Intent(getContext(), PlayService.class);
        try {
            if (Boolean.TRUE.equals(call.getBoolean("on", false)))
                ContextCompat.startForegroundService(getContext(), i.putExtra("title", call.getString("title", "Wardi")).putExtra("stop", call.getString("stop", "Stop")));
            else getContext().stopService(i);
            call.resolve();
        } catch (RuntimeException e) { call.reject(e.getMessage()); }
    }

    static void stopSound() { if (self != null) self.notifyListeners("stop", new JSObject()); }

    @Override
    protected void handleOnDestroy() {
        getContext().stopService(new Intent(getContext(), PlayService.class));
        if (self == this) self = null;
    }
}
