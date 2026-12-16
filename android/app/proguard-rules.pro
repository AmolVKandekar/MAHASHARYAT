# MAHASHARYAT — ProGuard / R8 Rules for Google Play Release Builds
# Preserve @JavascriptInterface methods exposed to the game WebView (offline Android TTS bridge).
-keepattributes *Annotation*
-keepclassmembers class com.mahasharyat.app.MainActivity$AndroidTTSBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.mahasharyat.app.MainActivity$AndroidTTSBridge { *; }

# Keep Capacitor bridge classes & plugins intact under R8 minification
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}

# Preserve readable stack traces for Play Console crash diagnostics
-keepattributes SourceFile,LineNumberTable
