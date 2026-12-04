package com.jarvis.assistant;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import java.util.ArrayList;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Native Android Foreground Service that keeps JARVIS Hands-Free Wake-Word
 * and continuous voice conversation alive when the user switches to other apps
 * (YouTube, Instagram, BGMI, etc.) or locks the screen.
 */
public class JarvisVoiceService extends Service {
    public static final String CHANNEL_ID = "jarvis_hands_free_channel";
    public static final int NOTIFICATION_ID = 1042;
    public static final String ACTION_START = "com.jarvis.assistant.ACTION_START_HANDS_FREE";
    public static final String ACTION_STOP = "com.jarvis.assistant.ACTION_STOP_HANDS_FREE";
    public static final String ACTION_LISTEN_NOW = "com.jarvis.assistant.ACTION_LISTEN_NOW";

    private static final Pattern WAKE_PATTERN = Pattern.compile(
        "(?:\\b(?:hey\\s+jarvis|hi\\s+jarvis|hello\\s+jarvis|ok(?:ay)?\\s+jarvis|yo\\s+jarvis|oye\\s+jarvis|suno\\s+jarvis|jarvis)\\b|(?:^|\\s)(?:हे\\s+जार्विस|सुनो\\s+जार्विस|जार्विस|হে\\s+জার্ভিস|জার্ভিস))[\\s,.:;!?-]*(.*)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern NOISE_FILLER_PATTERN = Pattern.compile(
        "^(?:uh+|um+|er+|err+|ah+|eh+|oh+|hm+|hmm+|mm+|shh+|tsk+|mhm+)$",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern COMMAND_HINT_PATTERN = Pattern.compile(
        "\\b(?:jarvis|call|phone|video|vc|whatsapp|instagram|youtube|open|close|play|send|set|timer|alarm|flashlight|torch|volume|battery|screenshot|kholo|karo|kardo|bhejo|bajao|lagao)\\b",
        Pattern.CASE_INSENSITIVE
    );

    public interface CommandListener {
        void onBackgroundCommand(String command, String rawTranscript);
    }

    private static volatile boolean isRunning = false;
    private static volatile boolean keepAliveRequested = false;
    private static volatile CommandListener commandListener;

    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer speechRecognizer;
    private boolean nativeListenActive = false;
    private boolean continuousConversationMode = false;
    private boolean recognizerListening = false;
    private long directCommandWindowUntilMs = 0L;
    private int consecutiveErrors = 0;

    public static boolean isServiceRunning() {
        return isRunning || keepAliveRequested;
    }

    public static void setKeepAliveRequested(boolean requested) {
        keepAliveRequested = requested;
    }

    public static boolean isKeepAliveRequested() {
        return keepAliveRequested;
    }

    public static void setCommandListener(@Nullable CommandListener listener) {
        commandListener = listener;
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
            keepAliveRequested = false;
            stopHandsFreeService();
            return START_NOT_STICKY;
        }

        keepAliveRequested = true;

        if (intent != null && ACTION_LISTEN_NOW.equals(intent.getAction())) {
            directCommandWindowUntilMs = System.currentTimeMillis() + 12_000L;
            nativeListenActive = true;
            updateNotification("Listening now — speak your command");
            scheduleNativeListen(150L);
            return START_STICKY;
        }

        String statusText = "Listening for \"Hey Jarvis\" in background";
        if (intent != null && intent.hasExtra("status")) {
            String customStatus = intent.getStringExtra("status");
            if (customStatus != null && !customStatus.trim().isEmpty()) {
                statusText = customStatus.trim();
            }
        }

        boolean requestedNativeListen = intent != null && intent.getBooleanExtra("nativeListen", false);
        continuousConversationMode = intent != null && intent.getBooleanExtra("continuousConversation", false);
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
            try {
                startForeground(NOTIFICATION_ID, notification);
                isRunning = true;
            } catch (Exception ignored) {
            }
        }

        acquireWakeLock();

        if (requestedNativeListen) {
            nativeListenActive = true;
            consecutiveErrors = 0;
            scheduleNativeListen(250L);
        } else {
            nativeListenActive = false;
            stopNativeRecognizer();
        }

        return START_STICKY;
    }

    private void updateNotification(String statusText) {
        try {
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, buildNotification(statusText));
            }
        } catch (Exception ignored) {
        }
    }

    private void scheduleNativeListen(long delayMs) {
        mainHandler.removeCallbacks(startListenRunnable);
        if (!isRunning || !nativeListenActive) return;
        mainHandler.postDelayed(startListenRunnable, delayMs);
    }

    private final Runnable startListenRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || !nativeListenActive || recognizerListening) return;
            if (ContextCompat.checkSelfPermission(JarvisVoiceService.this, Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                return;
            }
            if (!SpeechRecognizer.isRecognitionAvailable(JarvisVoiceService.this)) {
                return;
            }

            try {
                if (speechRecognizer == null) {
                    speechRecognizer = SpeechRecognizer.createSpeechRecognizer(JarvisVoiceService.this);
                    speechRecognizer.setRecognitionListener(recognitionListener);
                }

                Intent recognizerIntent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault().toLanguageTag());
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 350L);

                recognizerListening = true;
                speechRecognizer.startListening(recognizerIntent);
            } catch (Exception e) {
                recognizerListening = false;
                scheduleNativeListen(1500L);
            }
        }
    };

    private final RecognitionListener recognitionListener = new RecognitionListener() {
        @Override
        public void onReadyForSpeech(Bundle params) {
            consecutiveErrors = 0;
        }

        @Override
        public void onBeginningOfSpeech() {
        }

        @Override
        public void onRmsChanged(float rmsdB) {
        }

        @Override
        public void onBufferReceived(byte[] buffer) {
        }

        @Override
        public void onEndOfSpeech() {
            recognizerListening = false;
        }

        @Override
        public void onError(int error) {
            recognizerListening = false;
            if (!isRunning || !nativeListenActive) return;

            if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                nativeListenActive = false;
                return;
            }

            consecutiveErrors = Math.min(consecutiveErrors + 1, 6);
            long delayMs;
            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                delayMs = 450L;
            } else if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                destroyNativeRecognizerOnly();
                delayMs = 1200L;
            } else {
                delayMs = Math.min(2800L, 600L * consecutiveErrors);
            }
            scheduleNativeListen(delayMs);
        }

        @Override
        public void onResults(Bundle results) {
            recognizerListening = false;
            ArrayList<String> matches = results != null
                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                : null;
            float[] confidences = results != null
                ? results.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
                : null;
            if (matches != null && !matches.isEmpty()) {
                selectAndDispatchBestMatch(matches, confidences);
            }
            if (isRunning && nativeListenActive) {
                scheduleNativeListen(450L);
            }
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
        }

        @Override
        public void onEvent(int eventType, Bundle params) {
        }
    };

    private void selectAndDispatchBestMatch(
            ArrayList<String> matches,
            @Nullable float[] confidences
    ) {
        int limit = Math.min(matches.size(), 5);
        String bestCandidate = null;
        float bestScore = -1f;
        float bestConfidence = 0.75f;
        boolean bestHasConfidence = false;

        for (int i = 0; i < limit; i++) {
            String raw = matches.get(i);
            if (raw == null) continue;
            String candidate = raw.trim().replaceAll("\\s+", " ");
            if (candidate.length() < 2) continue;

            boolean hasConf = confidences != null && i < confidences.length && confidences[i] >= 0f;
            float conf = hasConf ? confidences[i] : Math.max(0.46f, 0.78f - i * 0.08f);
            float score = conf;

            if (WAKE_PATTERN.matcher(candidate).find()) {
                score += 0.20f;
            }
            if (COMMAND_HINT_PATTERN.matcher(candidate).find()) {
                score += 0.08f;
            }
            if (NOISE_FILLER_PATTERN.matcher(candidate).matches()) {
                score -= 0.35f;
            }

            if (score > bestScore) {
                bestScore = score;
                bestCandidate = candidate;
                bestConfidence = conf;
                bestHasConfidence = hasConf;
            }
        }

        if (bestCandidate == null) return;
        if (NOISE_FILLER_PATTERN.matcher(bestCandidate).matches()) return;

        boolean hasWake = WAKE_PATTERN.matcher(bestCandidate).find();
        int wordCount = bestCandidate.split("\\s+").length;
        // Drop short single-token ambient noise hallucinations when recognizer confidence is very low
        if (bestHasConfidence && bestConfidence < 0.42f && !hasWake && wordCount <= 1) {
            return;
        }

        handleRecognizedTranscript(bestCandidate);
    }

    private void handleRecognizedTranscript(String rawTranscript) {
        if (rawTranscript == null) return;
        String cleaned = rawTranscript.trim();
        if (cleaned.isEmpty()) return;

        long now = System.currentTimeMillis();
        Matcher matcher = WAKE_PATTERN.matcher(cleaned);
        String commandToDispatch = null;

        if (continuousConversationMode) {
            if (matcher.find()) {
                String trailing = matcher.group(1) != null ? matcher.group(1).trim() : "";
                commandToDispatch = trailing.length() >= 2 ? trailing : cleaned;
            } else {
                commandToDispatch = cleaned;
            }
        } else if (matcher.find()) {
            String trailing = matcher.group(1) != null ? matcher.group(1).trim() : "";
            if (trailing.length() >= 2) {
                commandToDispatch = trailing;
                directCommandWindowUntilMs = now + 10_000L;
            } else {
                // User said "Hey Jarvis" alone — open 10s follow-up command window
                directCommandWindowUntilMs = now + 10_000L;
                updateNotification("Heard \"Hey Jarvis\" — speak command now");
                return;
            }
        } else if (now <= directCommandWindowUntilMs) {
            commandToDispatch = cleaned;
            directCommandWindowUntilMs = now + 8_000L;
        }

        if (commandToDispatch != null && !commandToDispatch.isEmpty()) {
            updateNotification("Heard: " + commandToDispatch);
            CommandListener listener = commandListener;
            if (listener != null) {
                listener.onBackgroundCommand(commandToDispatch, cleaned);
            }
        }
    }

    private void destroyNativeRecognizerOnly() {
        try {
            if (speechRecognizer != null) {
                speechRecognizer.cancel();
                speechRecognizer.destroy();
                speechRecognizer = null;
            }
        } catch (Exception ignored) {
            speechRecognizer = null;
        }
        recognizerListening = false;
    }

    private void stopNativeRecognizer() {
        mainHandler.removeCallbacks(startListenRunnable);
        destroyNativeRecognizerOnly();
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
                wakeLock.acquire(12 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {
        }

        try {
            if (wifiLock == null) {
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wm != null) {
                    int lockMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                        ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                        : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
                    wifiLock = wm.createWifiLock(lockMode, "JarvisOS::HandsFreeWifiLock");
                    wifiLock.setReferenceCounted(false);
                }
            }
            if (wifiLock != null && !wifiLock.isHeld()) {
                wifiLock.acquire();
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
        try {
            if (wifiLock != null && wifiLock.isHeld()) {
                wifiLock.release();
            }
        } catch (Exception ignored) {
        }
    }

    private void stopHandsFreeService() {
        isRunning = false;
        keepAliveRequested = false;
        nativeListenActive = false;
        continuousConversationMode = false;
        stopNativeRecognizer();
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
        keepAliveRequested = false;
        nativeListenActive = false;
        continuousConversationMode = false;
        stopNativeRecognizer();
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

        Intent listenIntent = new Intent(this, JarvisVoiceService.class);
        listenIntent.setAction(ACTION_LISTEN_NOW);
        PendingIntent pendingListenIntent = PendingIntent.getService(this, 2, listenIntent, pendingFlags);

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
            .addAction(android.R.drawable.ic_btn_speak_now, "Speak Now", pendingListenIntent)
            .addAction(android.R.drawable.ic_media_pause, "Stop", pendingStopIntent)
            .build();
    }
}
