package com.jarvis.assistant;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.provider.AlarmClock;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@CapacitorPlugin(name = "JarvisAndroidAutomation")
public class JarvisAndroidAutomationPlugin extends Plugin {
    private boolean torchOn = false;

    private static final Map<String, String> KNOWN_PACKAGES = new HashMap<>();
    static {
        KNOWN_PACKAGES.put("whatsapp", "com.whatsapp");
        KNOWN_PACKAGES.put("youtube", "com.google.android.youtube");
        KNOWN_PACKAGES.put("instagram", "com.instagram.android");
        KNOWN_PACKAGES.put("spotify", "com.spotify.music");
        KNOWN_PACKAGES.put("maps", "com.google.android.apps.maps");
        KNOWN_PACKAGES.put("google maps", "com.google.android.apps.maps");
        KNOWN_PACKAGES.put("chrome", "com.android.chrome");
        KNOWN_PACKAGES.put("gmail", "com.google.android.gm");
        KNOWN_PACKAGES.put("telegram", "org.telegram.messenger");
        KNOWN_PACKAGES.put("calendar", "com.google.android.calendar");
        KNOWN_PACKAGES.put("clock", "com.google.android.deskclock");
        KNOWN_PACKAGES.put("calculator", "com.google.android.calculator");
        KNOWN_PACKAGES.put("camera", "com.android.camera");
        KNOWN_PACKAGES.put("messages", "com.google.android.apps.messaging");
        KNOWN_PACKAGES.put("phone", "com.google.android.dialer");
        KNOWN_PACKAGES.put("settings", "com.android.settings");
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String appName = call.getString("appName", "").trim();
        String pkg = call.getString("packageName", "").trim();
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();

        String normalized = appName.toLowerCase(Locale.ROOT);
        if (pkg.isEmpty() && KNOWN_PACKAGES.containsKey(normalized)) {
            pkg = KNOWN_PACKAGES.get(normalized);
        }

        if ("settings".equals(normalized)) {
            Intent settingsIntent = new Intent(Settings.ACTION_SETTINGS);
            settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(settingsIntent);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("message", "Opened Android Settings.");
            call.resolve(ret);
            return;
        }

        Intent launchIntent = null;
        if (!pkg.isEmpty()) {
            launchIntent = pm.getLaunchIntentForPackage(pkg);
        }

        if (launchIntent == null && !normalized.isEmpty()) {
            List<ApplicationInfo> apps = pm.getInstalledApplications(PackageManager.GET_META_DATA);
            for (ApplicationInfo app : apps) {
                CharSequence labelSeq = pm.getApplicationLabel(app);
                String label = labelSeq != null ? labelSeq.toString().toLowerCase(Locale.ROOT) : "";
                if (label.equals(normalized) || label.contains(normalized)) {
                    Intent candidate = pm.getLaunchIntentForPackage(app.packageName);
                    if (candidate != null) {
                        launchIntent = candidate;
                        break;
                    }
                }
            }
        }

        JSObject ret = new JSObject();
        if (launchIntent != null) {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(launchIntent);
            ret.put("ok", true);
            ret.put("message", "Launched " + (appName.isEmpty() ? pkg : appName) + " on Android.");
        } else {
            ret.put("ok", false);
            ret.put("message", "Could not find installed app \"" + appName + "\" on this phone.");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void setAlarmOrTimer(PluginCall call) {
        String mode = call.getString("mode", "timer");
        String label = call.getString("label", "JARVIS");
        Context ctx = getContext();
        JSObject ret = new JSObject();

        try {
            if ("alarm".equalsIgnoreCase(mode)) {
                int hour = call.getInt("hour", 7);
                int minute = call.getInt("minute", 0);
                Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM)
                        .putExtra(AlarmClock.EXTRA_HOUR, Math.max(0, Math.min(23, hour)))
                        .putExtra(AlarmClock.EXTRA_MINUTES, Math.max(0, Math.min(59, minute)))
                        .putExtra(AlarmClock.EXTRA_MESSAGE, label)
                        .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                ret.put("ok", true);
                ret.put("message", String.format(Locale.ROOT, "Set Android alarm \"%s\" for %02d:%02d.", label, hour, minute));
            } else {
                int seconds = Math.max(5, call.getInt("seconds", 60));
                Intent intent = new Intent(AlarmClock.ACTION_SET_TIMER)
                        .putExtra(AlarmClock.EXTRA_LENGTH, seconds)
                        .putExtra(AlarmClock.EXTRA_MESSAGE, label)
                        .putExtra(AlarmClock.EXTRA_SKIP_UI, false);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                ret.put("ok", true);
                ret.put("message", "Started Android timer \"" + label + "\" for " + seconds + " seconds.");
            }
        } catch (Exception e) {
            ret.put("ok", false);
            ret.put("message", "Unable to open Android Clock: " + e.getMessage());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void makeCall(PluginCall call) {
        String phone = call.getString("phoneNumber", "").replaceAll("[^\\d+]", "");
        JSObject ret = new JSObject();
        if (phone.isEmpty()) {
            ret.put("ok", false);
            ret.put("message", "Phone number is required.");
            call.resolve(ret);
            return;
        }
        Intent intent = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + phone));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        ret.put("ok", true);
        ret.put("message", "Opened Android dialer for " + phone + ".");
        call.resolve(ret);
    }

    @PluginMethod
    public void sendSms(PluginCall call) {
        String phone = call.getString("phoneNumber", "").replaceAll("[^\\d+]", "");
        String msg = call.getString("message", "");
        JSObject ret = new JSObject();
        if (phone.isEmpty()) {
            ret.put("ok", false);
            ret.put("message", "Phone number is required.");
            call.resolve(ret);
            return;
        }
        Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + phone));
        if (!msg.isEmpty()) {
            intent.putExtra("sms_body", msg);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        ret.put("ok", true);
        ret.put("message", "Opened SMS composer for " + phone + ".");
        call.resolve(ret);
    }

    @PluginMethod
    public void openExternalUri(PluginCall call) {
        String uriStr = call.getString("uri", "").trim();
        JSObject ret = new JSObject();
        if (uriStr.isEmpty()) {
            ret.put("ok", false);
            ret.put("message", "URI is required.");
            call.resolve(ret);
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uriStr));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            ret.put("ok", true);
            ret.put("message", "Opened link on Android.");
        } catch (Exception e) {
            ret.put("ok", false);
            ret.put("message", "Unable to open URI: " + e.getMessage());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void systemControl(PluginCall call) {
        String command = call.getString("command", "").trim().toLowerCase(Locale.ROOT);
        Context ctx = getContext();
        JSObject ret = new JSObject();

        try {
            AudioManager audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            switch (command) {
                case "volume_up":
                    if (audio != null) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI);
                    }
                    ret.put("ok", true);
                    ret.put("message", "Increased Android media volume.");
                    break;
                case "volume_down":
                    if (audio != null) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI);
                    }
                    ret.put("ok", true);
                    ret.put("message", "Decreased Android media volume.");
                    break;
                case "mute":
                    if (audio != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_TOGGLE_MUTE, AudioManager.FLAG_SHOW_UI);
                    }
                    ret.put("ok", true);
                    ret.put("message", "Toggled Android media mute.");
                    break;
                case "flashlight_on":
                case "flashlight_off":
                case "flashlight_toggle":
                    CameraManager cm = (CameraManager) ctx.getSystemService(Context.CAMERA_SERVICE);
                    if (cm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        String backCamId = null;
                        for (String id : cm.getCameraIdList()) {
                            CameraCharacteristics chars = cm.getCameraCharacteristics(id);
                            Boolean hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                            Integer lens = chars.get(CameraCharacteristics.LENS_FACING);
                            if (Boolean.TRUE.equals(hasFlash) && lens != null && lens == CameraCharacteristics.LENS_FACING_BACK) {
                                backCamId = id;
                                break;
                            }
                        }
                        if (backCamId != null) {
                            boolean nextState = "flashlight_on".equals(command) || ("flashlight_toggle".equals(command) && !torchOn);
                            cm.setTorchMode(backCamId, nextState);
                            torchOn = nextState;
                            ret.put("ok", true);
                            ret.put("message", nextState ? "Android flashlight turned ON." : "Android flashlight turned OFF.");
                        } else {
                            ret.put("ok", false);
                            ret.put("message", "No rear flashlight found on this device.");
                        }
                    } else {
                        ret.put("ok", false);
                        ret.put("message", "Flashlight control unavailable on this device.");
                    }
                    break;
                case "wifi_settings":
                case "bluetooth_settings":
                case "display_settings":
                case "sound_settings":
                case "location_settings":
                case "battery_settings": {
                    String action = Settings.ACTION_SETTINGS;
                    if ("wifi_settings".equals(command)) action = Settings.ACTION_WIFI_SETTINGS;
                    else if ("bluetooth_settings".equals(command)) action = Settings.ACTION_BLUETOOTH_SETTINGS;
                    else if ("display_settings".equals(command)) action = Settings.ACTION_DISPLAY_SETTINGS;
                    else if ("sound_settings".equals(command)) action = Settings.ACTION_SOUND_SETTINGS;
                    else if ("location_settings".equals(command)) action = Settings.ACTION_LOCATION_SOURCE_SETTINGS;
                    else if ("battery_settings".equals(command)) action = Intent.ACTION_POWER_USAGE_SUMMARY;
                    Intent intent = new Intent(action);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                    ret.put("ok", true);
                    ret.put("message", "Opened " + command.replace("_", " ") + " on Android.");
                    break;
                }
                default:
                    ret.put("ok", false);
                    ret.put("message", "Unsupported Android command: " + command);
                    break;
            }
        } catch (Exception e) {
            ret.put("ok", false);
            ret.put("message", "Android command failed: " + e.getMessage());
        }
        call.resolve(ret);
    }
}
