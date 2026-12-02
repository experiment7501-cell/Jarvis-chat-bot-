package com.jarvis.assistant;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Native Android Foreground Service that keeps JARVIS Hands-Free Wake-Word
 * and continuous voice conversation alive when the app is minimized or the
 * screen is off, preventing Android OS from suspending microphone capture
 * or WebView JavaScript execution.
 */
public class JarvisVoiceService extends Service {
    public static final String CHANNEL_ID = "jarvis_hands_free_channel";
    public static final int NOTIFICATION_ID = 1042;
    public static final String ACTION_START = "com.jarvis.assistant.ACTION_START_HANDS_FREE";
    public static final String ACTION_STOP = "com.jarvis.assistant.ACTION_STOP_HANDS_FREE";

    private static volatile boolean isRunning = false;
    private PowerManager.WakeLock wakeLock;

    public static boolean isServiceRunning() {
        return isRunning;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        acquireWakeLock();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopHandsFreeService();
            return START_NOT_STICKY;
        }

        String statusText = "Listening for \"Hey Jarvis\" in background";
        if (intent != null && intent.hasExtra("status")) {
            String customStatus = intent.getStringExtra("status");
            if (customStatus != null && !customStatus.trim().isEmpty()) {
                statusText = customStatus.trim();
            }
        }

        Notification notification = buildNotification(statusText);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            isRunning = true;
        } catch (Exception e) {
            // Fallback if microphone foreground permission isn't granted yet on Android 14+
            try {
                startForeground(NOTIFICATION_ID, notification);
                isRunning = true;
            } catch (Exception ignored) {
            }
        }

        acquireWakeLock();
        return START_STICKY;
    }

    private void acquireWakeLock() {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(
                        PowerManager.PARTIAL_WAKE_LOCK,
                        "JarvisOS::HandsFreeVoiceWakeLock"
                    );
                    wakeLock.setReferenceCounted(false);
                }
            }
            if (wakeLock != null && !wakeLock.isHeld()) {
                // Hold wake lock for up to 12 hours at a time while hands-free is active
                wakeLock.acquire(12 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseWakeLock() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {
        }
    }

    private void stopHandsFreeService() {
        isRunning = false;
        releaseWakeLock();
        try {
            stopForeground(true);
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        releaseWakeLock();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "JARVIS Hands-Free Voice Assistant",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps JARVIS Hands-Free voice assistant active in the background");
            channel.setShowBadge(false);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification(String contentText) {
        Intent openAppIntent = new Intent(this, MainActivity.class);
        openAppIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingOpenIntent = PendingIntent.getActivity(this, 0, openAppIntent, pendingFlags);

        Intent stopIntent = new Intent(this, JarvisVoiceService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent pendingStopIntent = PendingIntent.getService(this, 1, stopIntent, pendingFlags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("J.A.R.V.I.S. Hands-Free Active")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setContentIntent(pendingOpenIntent)
            .addAction(android.R.drawable.ic_media_pause, "Stop Hands-Free", pendingStopIntent)
            .build();
    }
}
