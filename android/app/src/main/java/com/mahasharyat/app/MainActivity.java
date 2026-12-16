package com.mahasharyat.app;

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

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        androidx.core.splashscreen.SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Keep screen awake & immersive edge-to-edge fullscreen
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();

        // Initialize 100% offline on-device Android Marathi / Hindi / Indian English TTS!
        tts = new TextToSpeech(this, this);

        // Clean hardware Back button handling (close modal -> pause race -> Lobby -> exit)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){ return window.onAndroidBackPressed ? window.onAndroidBackPressed() : false; })()",
                        result -> {
                            if ("false".equals(result) || "null".equals(result)) {
                                setEnabled(false);
                                getOnBackPressedDispatcher().onBackPressed();
                            }
                        }
                    );
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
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
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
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
                if (tts == null) return;
                tts.setSpeechRate(Math.max(0.75f, Math.min(1.45f, rate)));
                tts.setPitch(Math.max(0.75f, Math.min(1.40f, pitch)));
                String phrase = ttsSupportsIndic ? marathiText : romanFallback;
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
