package com.jarvis.assistant;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.AlarmClock;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.KeyEvent;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@CapacitorPlugin(name = "AndroidAutomation")
public class JarvisAndroidAutomationPlugin extends Plugin {

    private static final Map<String, String> KNOWN_PACKAGES = new HashMap<>();
    private boolean torchEnabled = false;

    static {
        // Messaging & Social
        KNOWN_PACKAGES.put("whatsapp", "com.whatsapp");
        KNOWN_PACKAGES.put("whatsapp business", "com.whatsapp.w4b");
        KNOWN_PACKAGES.put("telegram", "org.telegram.messenger");
        KNOWN_PACKAGES.put("instagram", "com.instagram.android");
        KNOWN_PACKAGES.put("facebook", "com.facebook.katana");
        KNOWN_PACKAGES.put("messenger", "com.facebook.orca");
        KNOWN_PACKAGES.put("snapchat", "com.snapchat.android");
        KNOWN_PACKAGES.put("twitter", "com.twitter.android");
        KNOWN_PACKAGES.put("x", "com.twitter.android");
        KNOWN_PACKAGES.put("linkedin", "com.linkedin.android");
        KNOWN_PACKAGES.put("discord", "com.discord");
        KNOWN_PACKAGES.put("reddit", "com.reddit.frontpage");
        KNOWN_PACKAGES.put("threads", "com.instagram.barcelona");

        // Video, Music & Entertainment
        KNOWN_PACKAGES.put("youtube", "com.google.android.youtube");
        KNOWN_PACKAGES.put("youtube music", "com.google.android.apps.youtube.music");
        KNOWN_PACKAGES.put("yt music", "com.google.android.apps.youtube.music");
        KNOWN_PACKAGES.put("spotify", "com.spotify.music");
        KNOWN_PACKAGES.put("netflix", "com.netflix.mediaclient");
        KNOWN_PACKAGES.put("prime video", "com.amazon.avod.thirdpartyclient");
        KNOWN_PACKAGES.put("hotstar", "in.startv.hotstar");
        KNOWN_PACKAGES.put("jiocinema", "com.jio.media.ondemand");
        KNOWN_PACKAGES.put("vlc", "org.videolan.vlc");
        KNOWN_PACKAGES.put("mx player", "com.mxtech.videoplayer.ad");

        // Google & Productivity
        KNOWN_PACKAGES.put("chrome", "com.android.chrome");
        KNOWN_PACKAGES.put("browser", "com.android.chrome");
        KNOWN_PACKAGES.put("gmail", "com.google.android.gm");
        KNOWN_PACKAGES.put("mail", "com.google.android.gm");
        KNOWN_PACKAGES.put("google", "com.google.android.googlequicksearchbox");
        KNOWN_PACKAGES.put("drive", "com.google.android.apps.docs");
        KNOWN_PACKAGES.put("google drive", "com.google.android.apps.docs");
        KNOWN_PACKAGES.put("docs", "com.google.android.apps.docs.editors.docs");
        KNOWN_PACKAGES.put("sheets", "com.google.android.apps.docs.editors.sheets");
        KNOWN_PACKAGES.put("keep", "com.google.android.keep");
        KNOWN_PACKAGES.put("notes", "com.google.android.keep");
        KNOWN_PACKAGES.put("meet", "com.google.android.apps.tachyon");
        KNOWN_PACKAGES.put("google meet", "com.google.android.apps.tachyon");
        KNOWN_PACKAGES.put("zoom", "us.zoom.videomeetings");
        KNOWN_PACKAGES.put("teams", "com.microsoft.teams");
        KNOWN_PACKAGES.put("play store", "com.android.vending");
        KNOWN_PACKAGES.put("photos", "com.google.android.apps.photos");
        KNOWN_PACKAGES.put("google photos", "com.google.android.apps.photos");
        KNOWN_PACKAGES.put("gallery", "com.google.android.apps.photos");
        KNOWN_PACKAGES.put("files", "com.google.android.apps.nbu.files");
        KNOWN_PACKAGES.put("file manager", "com.google.android.apps.nbu.files");

        // Core Android System Apps
        KNOWN_PACKAGES.put("calendar", "com.google.android.calendar");
        KNOWN_PACKAGES.put("clock", "com.google.android.deskclock");
        KNOWN_PACKAGES.put("alarm", "com.google.android.deskclock");
        KNOWN_PACKAGES.put("alarms", "com.google.android.deskclock");
        KNOWN_PACKAGES.put("clock/alarms", "com.google.android.deskclock");
        KNOWN_PACKAGES.put("calculator", "com.google.android.calculator");
        KNOWN_PACKAGES.put("camera", "com.android.camera");
        KNOWN_PACKAGES.put("settings", "com.android.settings");
        KNOWN_PACKAGES.put("messages", "com.google.android.apps.messaging");
        KNOWN_PACKAGES.put("sms", "com.google.android.apps.messaging");
        KNOWN_PACKAGES.put("phone", "com.google.android.dialer");
        KNOWN_PACKAGES.put("dialer", "com.google.android.dialer");
        KNOWN_PACKAGES.put("contacts", "com.google.android.contacts");

        // Payments, Shopping, Food, Ride & Gaming Apps (India & Global)
        KNOWN_PACKAGES.put("gpay", "com.google.android.apps.nbu.paisa.user");
        KNOWN_PACKAGES.put("google pay", "com.google.android.apps.nbu.paisa.user");
        KNOWN_PACKAGES.put("phonepe", "com.phonepe.app");
        KNOWN_PACKAGES.put("paytm", "net.one97.paytm");
        KNOWN_PACKAGES.put("cred", "com.dreamplug.androidapp");
        KNOWN_PACKAGES.put("amazon", "in.amazon.mShop.android.shopping");
        KNOWN_PACKAGES.put("flipkart", "com.flipkart.android");
        KNOWN_PACKAGES.put("myntra", "com.myntra.android");
        KNOWN_PACKAGES.put("meesho", "com.meesho.supply");
        KNOWN_PACKAGES.put("swiggy", "in.swiggy.android");
        KNOWN_PACKAGES.put("zomato", "com.application.zomato");
        KNOWN_PACKAGES.put("blinkit", "com.grofers.customerapp");
        KNOWN_PACKAGES.put("zepto", "com.zeptoconsumerapp");
        KNOWN_PACKAGES.put("uber", "com.ubercab");
        KNOWN_PACKAGES.put("ola", "com.olacabs.customer");
        KNOWN_PACKAGES.put("rapido", "com.rapido.passenger");
        KNOWN_PACKAGES.put("truecaller", "com.truecaller");
        KNOWN_PACKAGES.put("jiohotstar", "in.startv.hotstar");
        KNOWN_PACKAGES.put("chatgpt", "com.openai.chatgpt");
        KNOWN_PACKAGES.put("bgmi", "com.pubg.imobile");
        KNOWN_PACKAGES.put("pubg", "com.pubg.imobile");
        KNOWN_PACKAGES.put("battlegrounds mobile india", "com.pubg.imobile");
        KNOWN_PACKAGES.put("brave", "com.brave.browser");
        KNOWN_PACKAGES.put("edge", "com.microsoft.emmx");
    }

    @PluginMethod
    public void setHandsFreeBackgroundService(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", true);
        String status = call.getString("status", "Listening for \"Hey Jarvis\" in background");
        Context ctx = getContext();
        try {
            Intent serviceIntent = new Intent(ctx, JarvisVoiceService.class);
            if (Boolean.TRUE.equals(enabled)) {
                serviceIntent.setAction(JarvisVoiceService.ACTION_START);
                serviceIntent.putExtra("status", status);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    ctx.startForegroundService(serviceIntent);
                } else {
                    ctx.startService(serviceIntent);
                }
                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("running", true);
                ret.put("message", "JARVIS Hands-Free background service active.");
                call.resolve(ret);
            } else {
                serviceIntent.setAction(JarvisVoiceService.ACTION_STOP);
                ctx.startService(serviceIntent);
                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("running", false);
                ret.put("message", "JARVIS Hands-Free background service stopped.");
                call.resolve(ret);
            }
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("running", JarvisVoiceService.isServiceRunning());
            ret.put("message", "Failed to toggle background service: " + e.getMessage());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String appName = call.getString("appName", "").trim().toLowerCase(Locale.ROOT);
        String explicitPkg = call.getString("packageName", "").trim();
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();

        try {
            // 1. Handle core system intents first if requested by name
            if ("settings".equals(appName) || "com.android.settings".equals(explicitPkg)) {
                Intent settingsIntent = new Intent(Settings.ACTION_SETTINGS);
                settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(settingsIntent);
                resolveSuccess(call, "Opened Android Settings");
                return;
            }
            if ("camera".equals(appName)) {
                Intent cameraIntent = new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA);
                cameraIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (cameraIntent.resolveActivity(pm) != null) {
                    ctx.startActivity(cameraIntent);
                    resolveSuccess(call, "Opened Android Camera");
                    return;
                }
            }

            // 2. Try explicit package or known package map
            String pkg = !explicitPkg.isEmpty() ? explicitPkg : KNOWN_PACKAGES.get(appName);
            if (pkg != null && !pkg.isEmpty()) {
                Intent launchIntent = pm.getLaunchIntentForPackage(pkg);
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(launchIntent);
                    resolveSuccess(call, "Launched " + (appName.isEmpty() ? pkg : appName));
                    return;
                }
            }

            // 3. Strict ranked search across launchable activities (prevents reverse-substring "phone" hijacks)
            boolean explicitlyRequestedPhone = "phone".equals(appName) || "dialer".equals(appName);
            String compactQuery = appName.replace(" ", "");
            Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
            mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> launchables = pm.queryIntentActivities(mainIntent, 0);

            String bestMatchPkg = null;
            String bestMatchLabel = null;
            int bestRank = Integer.MAX_VALUE;

            for (ResolveInfo info : launchables) {
                String rawLabel = info.loadLabel(pm).toString().trim();
                String label = rawLabel.toLowerCase(Locale.ROOT);
                String compactLabel = label.replace(" ", "");
                String packageName = info.activityInfo.packageName.toLowerCase(Locale.ROOT);

                boolean isPhoneApp = "phone".equals(label)
                        || "dialer".equals(label)
                        || packageName.contains("dialer")
                        || packageName.contains(".incallui");

                int rank = Integer.MAX_VALUE;
                if (!explicitPkg.isEmpty() && packageName.equals(explicitPkg.toLowerCase(Locale.ROOT))) {
                    rank = 0;
                } else if (!appName.isEmpty() && !label.isEmpty()) {
                    if (label.equals(appName) || compactLabel.equals(compactQuery)) {
                        rank = 1;
                    } else if (!isPhoneApp || explicitlyRequestedPhone) {
                        if (label.length() >= 2 && label.startsWith(appName)) {
                            rank = 2;
                        } else if (appName.length() >= 3 && (label.contains(appName) || packageName.contains(compactQuery))) {
                            rank = 3;
                        }
                    }
                }

                if (rank < bestRank) {
                    bestRank = rank;
                    bestMatchPkg = info.activityInfo.packageName;
                    bestMatchLabel = rawLabel;
                    if (rank == 0) break;
                }
            }

            if (bestMatchPkg != null) {
                Intent launchIntent = pm.getLaunchIntentForPackage(bestMatchPkg);
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(launchIntent);
                    resolveSuccess(call, "Launched " + (bestMatchLabel != null ? bestMatchLabel : bestMatchPkg));
                    return;
                }
            }

            // 4. Guarded fallback scan installed applications (minimum 3 chars, never hijack Phone app)
            if (appName.length() >= 3) {
                List<ApplicationInfo> apps = pm.getInstalledApplications(PackageManager.GET_META_DATA);
                for (ApplicationInfo app : apps) {
                    String rawLabel = pm.getApplicationLabel(app).toString().trim();
                    String label = rawLabel.toLowerCase(Locale.ROOT);
                    String pkgLower = app.packageName.toLowerCase(Locale.ROOT);
                    boolean isPhoneApp = "phone".equals(label) || "dialer".equals(label) || pkgLower.contains("dialer");
                    if (isPhoneApp && !explicitlyRequestedPhone) continue;

                    if (label.equals(appName) || label.contains(appName) || pkgLower.contains(compactQuery)) {
                        Intent launchIntent = pm.getLaunchIntentForPackage(app.packageName);
                        if (launchIntent != null) {
                            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            ctx.startActivity(launchIntent);
                            resolveSuccess(call, "Launched " + rawLabel);
                            return;
                        }
                    }
                }
            }

            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("message", "App not installed on device: " + (appName.isEmpty() ? explicitPkg : appName));
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("message", "Failed to launch app: " + e.getMessage());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void searchYouTube(PluginCall call) {
        String query = call.getString("query", "").trim();
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();
        try {
            if (query.isEmpty()) {
                Intent launchIntent = pm.getLaunchIntentForPackage("com.google.android.youtube");
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(launchIntent);
                    resolveSuccess(call, "Opened YouTube app");
                    return;
                }
            }

            // 1. Try native YouTube search action
            Intent searchIntent = new Intent(Intent.ACTION_SEARCH);
            searchIntent.setPackage("com.google.android.youtube");
            searchIntent.putExtra("query", query);
            searchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (searchIntent.resolveActivity(pm) != null) {
                ctx.startActivity(searchIntent);
                resolveSuccess(call, "Searching YouTube app for \"" + query + "\"");
                return;
            }

            // 2. Try YouTube deep link with explicit package
            Uri uri = Uri.parse("https://www.youtube.com/results?search_query=" + Uri.encode(query));
            Intent viewIntent = new Intent(Intent.ACTION_VIEW, uri);
            viewIntent.setPackage("com.google.android.youtube");
            viewIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (viewIntent.resolveActivity(pm) != null) {
                ctx.startActivity(viewIntent);
                resolveSuccess(call, "Opened YouTube app search for \"" + query + "\"");
                return;
            }

            // 3. Fallback to any handler for vnd.youtube or https
            Intent fallbackIntent = new Intent(Intent.ACTION_VIEW, uri);
            fallbackIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(fallbackIntent);
            resolveSuccess(call, "Opened YouTube for \"" + query + "\"");
        } catch (Exception e) {
            resolveFailure(call, "YouTube search failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void sendWhatsApp(PluginCall call) {
        String phone = call.getString("phone", "").replaceAll("[^0-9]", "");
        String text = call.getString("text", "");
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();

        try {
            String url = "whatsapp://send?"
                + (!phone.isEmpty() ? "phone=" + phone + "&" : "")
                + "text=" + Uri.encode(text);
            Uri uri = Uri.parse(url);

            // Prefer standard WhatsApp, then WhatsApp Business
            String[] packages = new String[]{"com.whatsapp", "com.whatsapp.w4b"};
            for (String pkg : packages) {
                Intent waIntent = new Intent(Intent.ACTION_VIEW, uri);
                waIntent.setPackage(pkg);
                waIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (waIntent.resolveActivity(pm) != null) {
                    ctx.startActivity(waIntent);
                    resolveSuccess(call, "Opened native WhatsApp chat" + (!phone.isEmpty() ? " for " + phone : ""));
                    return;
                }
            }

            // Generic whatsapp:// intent without package restriction
            Intent genericWa = new Intent(Intent.ACTION_VIEW, uri);
            genericWa.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(genericWa);
            resolveSuccess(call, "Opened WhatsApp");
        } catch (Exception e) {
            resolveFailure(call, "WhatsApp is not installed or failed to open: " + e.getMessage());
        }
    }

    @PluginMethod
    public void makeCall(PluginCall call) {
        String phone = call.getString("phoneNumber", "").trim();
        Boolean directCall = call.getBoolean("direct", false);
        try {
            String action = Boolean.TRUE.equals(directCall) ? Intent.ACTION_CALL : Intent.ACTION_DIAL;
            Intent intent = new Intent(action);
            if (!phone.isEmpty()) {
                intent.setData(Uri.fromParts("tel", phone, null));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            resolveSuccess(call, "Opened phone dialer for " + phone);
        } catch (Exception e) {
            // Fallback to ACTION_DIAL if CALL_PHONE permission was not granted
            try {
                Intent dialIntent = new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", phone, null));
                dialIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(dialIntent);
                resolveSuccess(call, "Opened phone dialer for " + phone);
            } catch (Exception ex) {
                resolveFailure(call, "Dialer failed: " + ex.getMessage());
            }
        }
    }

    @PluginMethod
    public void sendSms(PluginCall call) {
        String phone = call.getString("phoneNumber", "").trim();
        String message = call.getString("message", "");
        try {
            Intent intent = new Intent(Intent.ACTION_SENDTO);
            intent.setData(Uri.parse("smsto:" + Uri.encode(phone)));
            intent.putExtra("sms_body", message);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            resolveSuccess(call, "Opened native SMS composer for " + phone);
        } catch (Exception e) {
            resolveFailure(call, "SMS intent failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void setAlarmOrTimer(PluginCall call) {
        String type = call.getString("type", "alarm");
        String title = call.getString("title", "JARVIS");
        try {
            Intent intent;
            if ("timer".equalsIgnoreCase(type)) {
                int seconds = call.getInt("seconds", 60);
                intent = new Intent(AlarmClock.ACTION_SET_TIMER);
                intent.putExtra(AlarmClock.EXTRA_LENGTH, seconds);
                intent.putExtra(AlarmClock.EXTRA_MESSAGE, title);
                intent.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
            } else {
                int hour = call.getInt("hour", 7);
                int minute = call.getInt("minute", 0);
                intent = new Intent(AlarmClock.ACTION_SET_ALARM);
                intent.putExtra(AlarmClock.EXTRA_HOUR, hour);
                intent.putExtra(AlarmClock.EXTRA_MINUTES, minute);
                intent.putExtra(AlarmClock.EXTRA_MESSAGE, title);
                intent.putExtra(AlarmClock.EXTRA_SKIP_UI, false);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            resolveSuccess(call, "Configured native Android " + type + " (" + title + ")");
        } catch (Exception e) {
            resolveFailure(call, "Alarm/Timer failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void setVolumePercent(PluginCall call) {
        int level = call.getInt("level", 50);
        String streamName = call.getString("stream", "music").toLowerCase(Locale.ROOT);
        level = Math.max(0, Math.min(100, level));

        try {
            AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (audio == null) {
                resolveFailure(call, "AudioManager unavailable");
                return;
            }
            int streamType = AudioManager.STREAM_MUSIC;
            if ("ring".equals(streamName) || "ringtone".equals(streamName)) {
                streamType = AudioManager.STREAM_RING;
            } else if ("alarm".equals(streamName)) {
                streamType = AudioManager.STREAM_ALARM;
            } else if ("notification".equals(streamName)) {
                streamType = AudioManager.STREAM_NOTIFICATION;
            } else if ("call".equals(streamName) || "voice".equals(streamName)) {
                streamType = AudioManager.STREAM_VOICE_CALL;
            }

            int max = audio.getStreamMaxVolume(streamType);
            int target = Math.round((level / 100.0f) * max);
            audio.setStreamVolume(streamType, target, AudioManager.FLAG_SHOW_UI);
            resolveSuccess(call, "Set Android " + streamName + " volume to " + level + "%");
        } catch (Exception e) {
            resolveFailure(call, "Failed to set volume: " + e.getMessage());
        }
    }

    @PluginMethod
    public void mediaControl(PluginCall call) {
        String command = call.getString("command", "play_pause").toLowerCase(Locale.ROOT);
        try {
            AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (audio == null) {
                resolveFailure(call, "AudioManager unavailable");
                return;
            }

            int keyCode = KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
            if ("play".equals(command)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_PLAY;
            } else if ("pause".equals(command)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_PAUSE;
            } else if ("next".equals(command) || "next_track".equals(command)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_NEXT;
            } else if ("previous".equals(command) || "prev".equals(command) || "prev_track".equals(command)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_PREVIOUS;
            } else if ("stop".equals(command)) {
                keyCode = KeyEvent.KEYCODE_MEDIA_STOP;
            }

            long eventTime = android.os.SystemClock.uptimeMillis();
            KeyEvent downEvent = new KeyEvent(eventTime, eventTime, KeyEvent.ACTION_DOWN, keyCode, 0);
            KeyEvent upEvent = new KeyEvent(eventTime, eventTime, KeyEvent.ACTION_UP, keyCode, 0);
            audio.dispatchMediaKeyEvent(downEvent);
            audio.dispatchMediaKeyEvent(upEvent);

            resolveSuccess(call, "Executed Android media command: " + command);
        } catch (Exception e) {
            resolveFailure(call, "Media control failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getDeviceStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        try {
            // Battery info
            IntentFilter ifilter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
            Intent batteryStatus = ctx.registerReceiver(null, ifilter);
            int level = -1;
            int scale = -1;
            boolean isCharging = false;
            if (batteryStatus != null) {
                level = batteryStatus.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                scale = batteryStatus.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                int status = batteryStatus.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING
                        || status == BatteryManager.BATTERY_STATUS_FULL;
            }
            int batteryPct = (level >= 0 && scale > 0) ? Math.round((level * 100f) / scale) : -1;

            // Volume info
            AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            int musicVolPct = -1;
            if (audio != null) {
                int current = audio.getStreamVolume(AudioManager.STREAM_MUSIC);
                int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                if (max > 0) {
                    musicVolPct = Math.round((current * 100f) / max);
                }
            }

            ret.put("success", true);
            ret.put("batteryPercent", batteryPct);
            ret.put("isCharging", isCharging);
            ret.put("volumePercent", musicVolPct);
            ret.put("torchEnabled", torchEnabled);
            ret.put("handsFreeServiceRunning", JarvisVoiceService.isServiceRunning());
            ret.put("deviceModel", Build.MANUFACTURER + " " + Build.MODEL);
            ret.put("androidVersion", Build.VERSION.RELEASE);
            ret.put("message", "Battery: " + batteryPct + "%" + (isCharging ? " (Charging)" : "")
                    + " | Volume: " + musicVolPct + "% | Device: " + Build.MANUFACTURER + " " + Build.MODEL);
            call.resolve(ret);
        } catch (Exception e) {
            resolveFailure(call, "Device status read failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        String title = call.getString("title", "Share from JARVIS");
        String text = call.getString("text", "");
        try {
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.putExtra(Intent.EXTRA_TEXT, text);
            sendIntent.setType("text/plain");
            Intent shareIntent = Intent.createChooser(sendIntent, title);
            shareIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(shareIntent);
            resolveSuccess(call, "Opened Android system share sheet");
        } catch (Exception e) {
            resolveFailure(call, "Share failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void systemControl(PluginCall call) {
        String action = call.getString("action", "").trim().toLowerCase(Locale.ROOT);
        Integer value = call.getInt("value");
        Context ctx = getContext();

        try {
            switch (action) {
                case "flashlight_on":
                    setTorch(true);
                    resolveSuccess(call, "Flashlight turned ON");
                    return;
                case "flashlight_off":
                    setTorch(false);
                    resolveSuccess(call, "Flashlight turned OFF");
                    return;
                case "flashlight_toggle":
                    setTorch(!torchEnabled);
                    resolveSuccess(call, "Flashlight toggled " + (torchEnabled ? "ON" : "OFF"));
                    return;
                case "volume_up": {
                    AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    if (audio != null) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI);
                    }
                    resolveSuccess(call, "Volume increased");
                    return;
                }
                case "volume_down": {
                    AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    if (audio != null) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI);
                    }
                    resolveSuccess(call, "Volume decreased");
                    return;
                }
                case "volume_set": {
                    int pct = value != null ? Math.max(0, Math.min(100, value)) : 50;
                    AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    if (audio != null) {
                        int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                        int target = Math.round((pct / 100.0f) * max);
                        audio.setStreamVolume(AudioManager.STREAM_MUSIC, target, AudioManager.FLAG_SHOW_UI);
                    }
                    resolveSuccess(call, "Volume set to " + pct + "%");
                    return;
                }
                case "volume_mute":
                case "mute": {
                    AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    if (audio != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, AudioManager.FLAG_SHOW_UI);
                    }
                    resolveSuccess(call, "Audio muted");
                    return;
                }
                case "volume_unmute":
                case "unmute": {
                    AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    if (audio != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, AudioManager.FLAG_SHOW_UI);
                    }
                    resolveSuccess(call, "Audio unmuted");
                    return;
                }
                case "media_play_pause":
                case "media_play":
                case "media_pause":
                case "media_next":
                case "media_prev": {
                    AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                    if (audio != null) {
                        int keyCode = KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
                        if ("media_play".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_PLAY;
                        else if ("media_pause".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_PAUSE;
                        else if ("media_next".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_NEXT;
                        else if ("media_prev".equals(action)) keyCode = KeyEvent.KEYCODE_MEDIA_PREVIOUS;
                        long now = android.os.SystemClock.uptimeMillis();
                        audio.dispatchMediaKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_DOWN, keyCode, 0));
                        audio.dispatchMediaKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_UP, keyCode, 0));
                    }
                    resolveSuccess(call, "Executed media command: " + action);
                    return;
                }
                case "vibrate": {
                    Vibrator v = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
                    if (v != null) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            v.vibrate(VibrationEffect.createOneShot(450, VibrationEffect.DEFAULT_AMPLITUDE));
                        } else {
                            v.vibrate(450);
                        }
                    }
                    resolveSuccess(call, "Device vibrated");
                    return;
                }
                case "wifi_settings":
                case "wifi": {
                    Intent panelIntent;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        panelIntent = new Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY);
                    } else {
                        panelIntent = new Intent(Settings.ACTION_WIFI_SETTINGS);
                    }
                    panelIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(panelIntent);
                    resolveSuccess(call, "Opened Wi-Fi & Internet panel");
                    return;
                }
                case "volume_panel": {
                    Intent panelIntent;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        panelIntent = new Intent(Settings.Panel.ACTION_VOLUME);
                    } else {
                        panelIntent = new Intent(Settings.ACTION_SOUND_SETTINGS);
                    }
                    panelIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(panelIntent);
                    resolveSuccess(call, "Opened Android Volume panel");
                    return;
                }
                case "bluetooth_settings":
                case "bluetooth": {
                    Intent btIntent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
                    btIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(btIntent);
                    resolveSuccess(call, "Opened Bluetooth Settings");
                    return;
                }
                case "hotspot_settings":
                case "hotspot": {
                    Intent hsIntent = new Intent(Settings.ACTION_WIRELESS_SETTINGS);
                    hsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(hsIntent);
                    resolveSuccess(call, "Opened Hotspot & Wireless Settings");
                    return;
                }
                case "location_settings":
                case "gps_settings":
                case "location": {
                    Intent locIntent = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
                    locIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(locIntent);
                    resolveSuccess(call, "Opened Location Settings");
                    return;
                }
                case "display_settings":
                case "brightness_settings":
                case "brightness": {
                    Intent dispIntent = new Intent(Settings.ACTION_DISPLAY_SETTINGS);
                    dispIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(dispIntent);
                    resolveSuccess(call, "Opened Display & Brightness Settings");
                    return;
                }
                case "sound_settings":
                case "sound": {
                    Intent sndIntent = new Intent(Settings.ACTION_SOUND_SETTINGS);
                    sndIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(sndIntent);
                    resolveSuccess(call, "Opened Sound Settings");
                    return;
                }
                case "battery_settings":
                case "battery": {
                    Intent batIntent = new Intent(Intent.ACTION_POWER_USAGE_SUMMARY);
                    batIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (batIntent.resolveActivity(ctx.getPackageManager()) != null) {
                        ctx.startActivity(batIntent);
                    } else {
                        Intent fallbackBat = new Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS);
                        fallbackBat.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(fallbackBat);
                    }
                    resolveSuccess(call, "Opened Battery Settings");
                    return;
                }
                case "dnd_settings":
                case "do_not_disturb": {
                    Intent dndIntent = new Intent(Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS);
                    dndIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (dndIntent.resolveActivity(ctx.getPackageManager()) != null) {
                        ctx.startActivity(dndIntent);
                    } else {
                        Intent notifIntent = new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS);
                        notifIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        ctx.startActivity(notifIntent);
                    }
                    resolveSuccess(call, "Opened Do Not Disturb Settings");
                    return;
                }
                case "airplane_settings":
                case "airplane_mode": {
                    Intent airIntent = new Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS);
                    airIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(airIntent);
                    resolveSuccess(call, "Opened Airplane Mode Settings");
                    return;
                }
                case "nfc_settings":
                case "nfc": {
                    Intent nfcIntent = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
                        ? new Intent(Settings.Panel.ACTION_NFC)
                        : new Intent(Settings.ACTION_NFC_SETTINGS);
                    nfcIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(nfcIntent);
                    resolveSuccess(call, "Opened NFC Settings");
                    return;
                }
                case "cast_settings":
                case "screen_cast": {
                    Intent castIntent = new Intent(Settings.ACTION_CAST_SETTINGS);
                    castIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(castIntent);
                    resolveSuccess(call, "Opened Screen Cast Settings");
                    return;
                }
                case "camera":
                case "take_photo": {
                    Intent camIntent = new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA);
                    camIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(camIntent);
                    resolveSuccess(call, "Launched Android Camera");
                    return;
                }
                case "record_video": {
                    Intent vidIntent = new Intent(MediaStore.INTENT_ACTION_VIDEO_CAMERA);
                    vidIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(vidIntent);
                    resolveSuccess(call, "Launched Android Video Camera");
                    return;
                }
                case "battery_optimization_ignore": {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                        String pkg = ctx.getPackageName();
                        if (pm != null && !pm.isIgnoringBatteryOptimizations(pkg)) {
                            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                            intent.setData(Uri.parse("package:" + pkg));
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            ctx.startActivity(intent);
                            resolveSuccess(call, "Requested unrestricted background battery access for JARVIS");
                            return;
                        }
                    }
                    resolveSuccess(call, "Unrestricted background battery access already active");
                    return;
                }
                case "settings":
                default: {
                    Intent setIntent = new Intent(Settings.ACTION_SETTINGS);
                    setIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(setIntent);
                    resolveSuccess(call, "Opened Android Settings");
                }
            }
        } catch (Exception e) {
            resolveFailure(call, "System control failed: " + e.getMessage());
        }
    }

    private void setTorch(boolean enabled) throws Exception {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            CameraManager camManager = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
            if (camManager != null) {
                for (String cameraId : camManager.getCameraIdList()) {
                    CameraCharacteristics chars = camManager.getCameraCharacteristics(cameraId);
                    Boolean hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                    if (hasFlash != null && hasFlash) {
                        camManager.setTorchMode(cameraId, enabled);
                        torchEnabled = enabled;
                        return;
                    }
                }
            }
        }
    }

    private void resolveSuccess(PluginCall call, String message) {
        JSObject ret = new JSObject();
        ret.put("success", true);
        ret.put("message", message);
        call.resolve(ret);
    }

    private void resolveFailure(PluginCall call, String message) {
        JSObject ret = new JSObject();
        ret.put("success", false);
        ret.put("message", message);
        call.resolve(ret);
    }
}
