package com.mahasharyat.app;

import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

public class MainActivity extends BridgeActivity implements TextToSpeech.OnInitListener {

    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean ttsSupportsIndic = false;
    private boolean bridgeAttached = false;
    private OnBackPressedCallback backCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        androidx.core.splashscreen.SplashScreen.installSplashScreen(this);
        registerPlugin(CommentaryPlugin.class);
        super.onCreate(savedInstanceState);
        configureGameWebView();
        EdgeToEdge.enable(this);

        // Ensure fullscreen rendering around display cutouts on Android 9-14 (API 35+ uses ALWAYS via EdgeToEdge)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && Build.VERSION.SDK_INT < 35) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        // Keep screen awake & immersive edge-to-edge fullscreen
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();

        // Initialize 100% offline on-device Android Marathi / Hindi / Indian English TTS!
        tts = new TextToSpeech(this, this);

        // Clean hardware Back button handling (close modal -> pause race -> Lobby -> exit)
        backCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){ return window.onAndroidBackPressed ? window.onAndroidBackPressed() : false; })()",
                        result -> {
                            if ("false".equals(result) || "null".equals(result)) {
                                setEnabled(false);
                                getOnBackPressedDispatcher().onBackPressed();
                                if (!isFinishing() && !isDestroyed()) {
                                    setEnabled(true);
                                }
                            }
                        }
                    );
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    if (!isFinishing() && !isDestroyed()) {
                        setEnabled(true);
                    }
                }
            }
        };
        getOnBackPressedDispatcher().addCallback(this, backCallback);
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null) {
            Locale marathi = new Locale("mr", "IN");
            Locale hindi = new Locale("hi", "IN");
            Locale englishIn = new Locale("en", "IN");

            int resMr = tts.isLanguageAvailable(marathi);
            if (resMr >= TextToSpeech.LANG_AVAILABLE) {
                tts.setLanguage(marathi);
                ttsSupportsIndic = true;
            } else {
                int resHi = tts.isLanguageAvailable(hindi);
                if (resHi >= TextToSpeech.LANG_AVAILABLE) {
                    tts.setLanguage(hindi);
                    ttsSupportsIndic = true;
                } else {
                    tts.setLanguage(englishIn);
                    ttsSupportsIndic = false;
                }
            }
            ttsReady = true;
        }
    }

    @Override
    public void onStart() {
        super.onStart();
        configureGameWebView();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    @Override
    public void onPause() {
        if (tts != null) {
            try { tts.stop(); } catch (Exception ignored) {}
        }
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript(
                "window.onAndroidPause && window.onAndroidPause();", null
            );
        }
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (backCallback != null) {
            backCallback.setEnabled(true);
        }
        hideSystemBars();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript(
                "window.onAndroidResume && window.onAndroidResume();", null
            );
        }
    }

    @Override
    public void onDestroy() {
        ttsReady = false;
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {}
            tts = null;
        }
        super.onDestroy();
    }

    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    private void configureGameWebView() {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setBackgroundColor(android.graphics.Color.BLACK);

        WebSettings settings = webView.getSettings();
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        if (!bridgeAttached) {
            webView.addJavascriptInterface(new AndroidTTSBridge(), "AndroidTTS");
            bridgeAttached = true;
        }
    }

    private class AndroidTTSBridge {
        @JavascriptInterface
        public void speak(String marathiText, String romanFallback, float rate, float pitch, boolean interrupt, float volume) {
            if (!ttsReady || tts == null) return;
            runOnUiThread(() -> {
                if (!ttsReady || tts == null) return;
                String phrase = ttsSupportsIndic ? marathiText : romanFallback;
                if (phrase == null || phrase.trim().isEmpty()) return;
                tts.setSpeechRate(Math.max(0.75f, Math.min(1.45f, rate)));
                tts.setPitch(Math.max(0.75f, Math.min(1.40f, pitch)));
                int mode = interrupt ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                android.os.Bundle params = new android.os.Bundle();
                params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, Math.max(0f, Math.min(1f, volume)));
                tts.speak(phrase, mode, params, "sharyat_" + System.currentTimeMillis());
            });
        }

        @JavascriptInterface
        public void stop() {
            if (tts == null) return;
            runOnUiThread(() -> {
                if (tts != null) tts.stop();
            });
        }
    }
}
