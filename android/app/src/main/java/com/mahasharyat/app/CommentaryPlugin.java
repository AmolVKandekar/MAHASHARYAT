package com.mahasharyat.app;

import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.audiofx.Equalizer;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// One offline speech channel. All player operations run on the UI looper,
// while MediaPlayer prepares and streams the packaged WAV asynchronously.
@CapacitorPlugin(name = "Commentary")
public class CommentaryPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    private PluginCall pending;
    private Equalizer tone;
    private boolean paused;
    private float volume;
    private final Runnable timeout = () -> release("Voice preparation timed out");

    private void release(String error) {
        main.removeCallbacks(timeout);
        if (tone != null) {
            try { tone.release(); } catch (RuntimeException ignored) {}
            tone = null;
        }
        if (player != null) {
            player.release();
            player = null;
        }
        if (pending != null) {
            if (error == null) pending.resolve(new JSObject().put("cancelled", true));
            else pending.reject(error);
            pending = null;
        }
    }

    private float level(PluginCall call) {
        return Math.max(0f, Math.min(1f, call.getFloat("volume", 1f)));
    }

    // Some devices don't expose session EQ. Keep clean PCM on those devices.
    private void applyTone(MediaPlayer p, String preset) {
        if ("raw".equals(preset)) return;
        try {
            tone = new Equalizer(0, p.getAudioSessionId());
            short[] range = tone.getBandLevelRange();
            for (short i = 0; i < tone.getNumberOfBands(); ++i) {
                int hz = tone.getCenterFreq(i) / 1000;
                int gain = "dj_drop".equals(preset) ? (hz < 350 ? 160 : -40)
                    : "pa_horn".equals(preset) ? (hz < 220 || hz > 6000 ? -350 : 60)
                    : (hz >= 250 && hz <= 3500 ? 65 : 0);
                tone.setBandLevel(i, (short) Math.max(range[0], Math.min(range[1], gain)));
            }
            tone.setEnabled(true);
        } catch (RuntimeException ignored) {
            // EQ availability must never block playback.
        }
    }

    @PluginMethod
    public void play(PluginCall call) {
        String path = CommentaryAsset.path(call.getString("id", ""));
        if (path == null) {
            call.reject("Invalid commentary ID");
            return;
        }
        main.post(() -> {
            release(null);
            pending = call;
            if (paused) { release(null); return; }
            volume = level(call);
            try (AssetFileDescriptor fd = getContext().getAssets().openFd(path)) {
                MediaPlayer p = new MediaPlayer();
                player = p;
                p.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                p.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
                p.setOnErrorListener((mp, what, extra) -> {
                    if (player == mp) release("Android could not read the voice file");
                    return true;
                });
                p.setOnCompletionListener(mp -> { if (player == mp) release(null); });
                p.setOnPreparedListener(mp -> {
                    if (player != mp || pending != call) return;
                    main.removeCallbacks(timeout);
                    try {
                        applyTone(mp, call.getString("style", "raw"));
                        mp.setVolume(volume, volume);
                        int duration = mp.getDuration();
                        if (duration <= 0) { release("Empty recording"); return; }
                        mp.start();
                        pending = null;
                        call.resolve(new JSObject().put("durationMs", duration));
                    } catch (RuntimeException e) { release("Android could not start commentary"); }
                });
                main.postDelayed(timeout, 2200);
                p.prepareAsync();
            } catch (Exception e) { release("Voice asset unavailable"); }
        });
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        main.post(() -> {
            volume = level(call);
            if (player != null && pending == null) player.setVolume(volume, volume);
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> { release(null); call.resolve(); });
    }

    @Override protected void handleOnPause() { paused = true; release(null); }
    @Override protected void handleOnResume() { paused = false; }
    @Override protected void handleOnDestroy() { paused = true; release(null); }
}
