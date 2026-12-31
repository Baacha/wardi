package app.wardi.daily;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** What the web page cannot do inside an Android app: an Arabic voice, sharing, settings pages, and sound with the screen off. */
@CapacitorPlugin(name = "Wardi")
public class WardiPlugin extends Plugin {

    private static WardiPlugin self;
    private TextToSpeech tts;
    private int state = 0; // 0 starting, 1 ready, -1 no Arabic voice
    private PluginCall first;
    private int n = 0;
    private final Map<String, PluginCall> said = new ConcurrentHashMap<>();

    @Override
    public void load() {
        self = this;
        BootReceiver.forget(getContext(), System.currentTimeMillis() - 86400000L);
    }

    // --- voice ---
    @PluginMethod
    public void speak(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            if (state == 1) { say(call); return; }
            if (tts != null && state == 0) { if (first != null) first.resolve(); first = call; return; }
            if (tts != null) tts.shutdown(); // asked again, in case a voice was added since
            state = 0;
            first = call;
            tts = new TextToSpeech(getContext(), s -> getBridge().executeOnMainThread(() -> ready(s)));
        });
    }

    private void ready(int s) {
        Locale ar = new Locale("ar");
        state = s == TextToSpeech.SUCCESS && tts.isLanguageAvailable(ar) >= 0 && tts.setLanguage(ar) >= 0 ? 1 : -1;
        if (state == 1) tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {}
            @Override public void onDone(String id) { end(id); }
            @Override public void onError(String id) { end(id); }
            @Override public void onStop(String id, boolean interrupted) { end(id); }
        });
        PluginCall c = first;
        first = null;
        if (c != null) { if (state == 1) say(c); else c.reject("No Arabic voice", "NOVOICE"); }
    }

    private void say(PluginCall call) {
        String id = "w" + ++n;
        said.put(id, call);
        tts.setSpeechRate(call.getFloat("rate", 0.7f));
        if (tts.speak(call.getString("text", ""), TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) end(id);
    }

    private void end(String id) { PluginCall c = said.remove(id); if (c != null) c.resolve(); }

    @PluginMethod
    public void hush(PluginCall call) {
        getBridge().executeOnMainThread(() -> { if (first != null) { first.resolve(); first = null; } if (tts != null) tts.stop(); call.resolve(); });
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
        if (tts != null) tts.shutdown();
        getContext().stopService(new Intent(getContext(), PlayService.class));
        if (self == this) self = null;
    }
}
