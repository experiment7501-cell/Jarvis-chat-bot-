package com.jarvis.assistant;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(JarvisAndroidAutomationPlugin.class);
        super.onCreate(savedInstanceState);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            // Match Warm Cotton background so there is zero white/black flash on launch
            webView.setBackgroundColor(Color.parseColor("#F6F2EA"));

            WebSettings settings = webView.getSettings();
            // Required so Live Voice & TTS audio stream immediately without blocked autoplay
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setGeolocationEnabled(true);
        }
    }
}
