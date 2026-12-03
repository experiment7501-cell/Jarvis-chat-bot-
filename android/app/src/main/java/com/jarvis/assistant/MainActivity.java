package com.jarvis.assistant;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {
    private static final int PERMISSION_REQUEST_CODE = 9001;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(JarvisAndroidAutomationPlugin.class);
        super.onCreate(savedInstanceState);

        try {
            getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED
            );
        } catch (Exception ignored) {
        }

        requestRuntimePermissionsIfNeeded();
        configureWebViewForHandsFree();
    }

    private void requestRuntimePermissionsIfNeeded() {
        List<String> permissionsNeeded = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            permissionsNeeded.add(Manifest.permission.RECORD_AUDIO);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            permissionsNeeded.add(Manifest.permission.CAMERA);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CALL_PHONE)
                != PackageManager.PERMISSION_GRANTED) {
            permissionsNeeded.add(Manifest.permission.CALL_PHONE);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_CONTACTS)
                != PackageManager.PERMISSION_GRANTED) {
            permissionsNeeded.add(Manifest.permission.READ_CONTACTS);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                permissionsNeeded.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }
        if (!permissionsNeeded.isEmpty()) {
            ActivityCompat.requestPermissions(
                this,
                permissionsNeeded.toArray(new String[0]),
                PERMISSION_REQUEST_CODE
            );
        }
    }

    private void configureWebViewForHandsFree() {
        try {
            if (this.bridge == null || this.bridge.getWebView() == null) return;
            WebView webView = this.bridge.getWebView();
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            webView.setVerticalScrollBarEnabled(false);
            webView.setHorizontalScrollBarEnabled(false);
            webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            }

            WebSettings settings = webView.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setJavaScriptCanOpenWindowsAutomatically(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);
            settings.setUseWideViewPort(true);
            settings.setLoadWithOverviewMode(true);

            final WebChromeClient existingClient = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                ? webView.getWebChromeClient()
                : null;

            webView.setWebChromeClient(new WebChromeClient() {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> {
                        try {
                            request.grant(request.getResources());
                        } catch (Exception ignored) {
                        }
                    });
                }

                @Override
                public void onPermissionRequestCanceled(PermissionRequest request) {
                    if (existingClient != null) {
                        existingClient.onPermissionRequestCanceled(request);
                    } else {
                        super.onPermissionRequestCanceled(request);
                    }
                }

                @Override
                public boolean onShowFileChooser(
                        WebView webViewArg,
                        ValueCallback<Uri[]> filePathCallback,
                        FileChooserParams fileChooserParams
                ) {
                    if (existingClient != null) {
                        return existingClient.onShowFileChooser(webViewArg, filePathCallback, fileChooserParams);
                    }
                    return super.onShowFileChooser(webViewArg, filePathCallback, fileChooserParams);
                }

                @Override
                public void onGeolocationPermissionsShowPrompt(
                        String origin,
                        GeolocationPermissions.Callback callback
                ) {
                    if (existingClient != null) {
                        existingClient.onGeolocationPermissionsShowPrompt(origin, callback);
                    } else {
                        callback.invoke(origin, true, false);
                    }
                }
            });

            // Intercept native Android intent:// and custom app deep-link schemes directly in the OS
            // without ever falling back to Chrome web versions.
            this.bridge.setWebViewClient(new BridgeWebViewClient(this.bridge) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    Uri uri = request != null ? request.getUrl() : null;
                    if (uri != null && handleNativeSchemeUri(uri.toString())) {
                        return true;
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }

                @Override
                @SuppressWarnings("deprecation")
                public boolean shouldOverrideUrlLoading(WebView view, String url) {
                    if (url != null && handleNativeSchemeUri(url)) {
                        return true;
                    }
                    return super.shouldOverrideUrlLoading(view, url);
                }
            });
        } catch (Exception ignored) {
        }
    }

    private boolean handleNativeSchemeUri(String url) {
        if (url == null) return false;
        String lower = url.trim().toLowerCase();
        if (lower.startsWith("http://") || lower.startsWith("https://") || lower.startsWith("capacitor://") || lower.startsWith("about:")) {
            return false;
        }
        try {
            Intent intent;
            if (lower.startsWith("intent:")) {
                intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                intent.removeExtra("browser_fallback_url");
            } else if (
                lower.startsWith("whatsapp:") ||
                lower.startsWith("vnd.youtube:") ||
                lower.startsWith("spotify:") ||
                lower.startsWith("instagram:") ||
                lower.startsWith("tg:") ||
                lower.startsWith("google.navigation:") ||
                lower.startsWith("geo:") ||
                lower.startsWith("tel:") ||
                lower.startsWith("smsto:") ||
                lower.startsWith("mailto:") ||
                lower.startsWith("market:")
            ) {
                intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            } else {
                return false;
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (intent.resolveActivity(getPackageManager()) != null) {
                startActivity(intent);
            }
            return true;
        } catch (Exception ignored) {
            return true;
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        // When JARVIS Hands-Free foreground service is active, prevent Android WebView
        // from pausing JavaScript timers and Web Audio / SpeechRecognition loops in background.
        try {
            if (JarvisVoiceService.isServiceRunning() && this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().onResume();
                this.bridge.getWebView().resumeTimers();
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        try {
            if (JarvisVoiceService.isServiceRunning() && this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().onResume();
                this.bridge.getWebView().resumeTimers();
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().onResume();
                this.bridge.getWebView().resumeTimers();
            }
        } catch (Exception ignored) {
        }
    }
}
