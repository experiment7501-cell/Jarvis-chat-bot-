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
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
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
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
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
        "(?:\\b(?:hey\\s+jarvis|hi\\s+jarvis|hello\\s+jarvis|ok(?:ay)?\\s+jarvis|yo\\s+jarvis|oye\\s+jarvis|suno\\s+jarvis|hey\\s+javis|hey\\s+jarwis|jarvis|jarvish|jarves|jarvice|jarwis|javis)\\b|(?:^|\\s)(?:हे\\s+जार्विस|हाय\\s+जार्विस|सुनो\\s+जार्विस|ओए\\s+जार्विस|जार्विस|जार्विश|जर्विस|হে\\s+জার্ভিস|হাই\\s+জার্ভিস|জার্ভিস))[\\s,.:;!?-]*(.*)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern NOISE_FILLER_PATTERN = Pattern.compile(
        "^(?:uh+|um+|er+|err+|ah+|eh+|oh+|hm+|hmm+|mm+|shh+|tsk+|mhm+|music|\\[music\\]|\\(music\\)|♪+|(?:(?:la+|na+|da+|oh+|ah+|mm+|hm+|yeah+|ooh+)\\s+){1,6}(?:la+|na+|da+|oh+|ah+|mm+|hm+|yeah+|ooh+))$",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AFFIRMATIVE_PATTERN = Pattern.compile(
        "^(?:yes|yeah|yep|yup|sure|confirm|ok|okay|haan|haa|ha|han|ji|hanji|bilkul|kardo|kar\\s+do|hyan|koro|হ্যাঁ|हाँ|हां|जी)$",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern COMMAND_HINT_PATTERN = Pattern.compile(
        "\\b(?:jarvis|call|phone|video|vc|whatsapp|instagram|insta|sms|message|msg|youtube|spotify|open|close|play|pause|stop|mute|unmute|send|set|timer|alarm|flashlight|torch|volume|brightness|battery|screenshot|scroll|swipe|back|home|lock|dnd|music|song|gana|gaana|kholo|khol|karo|kardo|bhejo|bhej|bajao|lagao|band|chalu|dikhao|padho|sunao|roko)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MEDIA_PLAY_INTENT_PATTERN = Pattern.compile(
        "\\b(?:youtube|spotify|play|music|song|gana|gaana|bajao|sunao)\\b",
        Pattern.CASE_INSENSITIVE
    );

    public interface CommandListener {
        void onBackgroundCommand(
            String command,
            String rawTranscript,
            float confidence,
            boolean hasExplicitConfidence,
            boolean isLowConfidence
        );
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
    private String recognitionLanguageTag = "";
    private long directCommandWindowUntilMs = 0L;
    private int consecutiveErrors = 0;

    private Object commandAudioFocusRequest = null;
    private boolean hasCommandAudioFocus = false;
    private final AudioManager.OnAudioFocusChangeListener focusChangeListener = focusChange -> {};
    private final Runnable releaseAudioFocusRunnable = this::abandonCommandAudioFocus;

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

        if (intent != null && intent.hasExtra("languageTag")) {
            String rawLang = intent.getStringExtra("languageTag");
            recognitionLanguageTag = rawLang != null ? rawLang.trim() : "";
        }

        if (intent != null && ACTION_LISTEN_NOW.equals(intent.getAction())) {
            directCommandWindowUntilMs = System.currentTimeMillis() + 12_000L;
            nativeListenActive = true;
            requestCommandAudioFocus(12_000L);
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
            abandonCommandAudioFocus();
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
                String effectiveLang = (recognitionLanguageTag != null && !recognitionLanguageTag.isEmpty())
                    ? recognitionLanguageTag
                    : Locale.getDefault().toLanguageTag();
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, effectiveLang);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1750L);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1400L);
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
            // Keep recognizerListening = true until onResults() or onError() fires so a concurrent
            // scheduleNativeListen cannot cancel an in-flight recognition right before final results arrive.
        }

        @Override
        public void onError(int error) {
            recognizerListening = false;
            if (!isRunning || !nativeListenActive) return;

            if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                nativeListenActive = false;
                abandonCommandAudioFocus();
                return;
            }

            if (System.currentTimeMillis() > directCommandWindowUntilMs) {
                abandonCommandAudioFocus();
            }

            consecutiveErrors = Math.min(consecutiveErrors + 1, 6);
            long delayMs;
            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                delayMs = System.currentTimeMillis() <= directCommandWindowUntilMs ? 140L : 180L;
            } else if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                destroyNativeRecognizerOnly();
                delayMs = 1000L;
            } else {
                delayMs = Math.min(2400L, 500L * consecutiveErrors);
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
                long restartDelay = System.currentTimeMillis() <= directCommandWindowUntilMs ? 140L : 220L;
                scheduleNativeListen(restartDelay);
            }
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
        }

        @Override
        public void onEvent(int eventType, Bundle params) {
        }
    };

    private static double computeTokenJaccard(String a, String b) {
        if (a == null || b == null) return 0.0;
        Set<String> tokA = new HashSet<>(Arrays.asList(a.toLowerCase(Locale.ROOT).trim().split("\\s+")));
        Set<String> tokB = new HashSet<>(Arrays.asList(b.toLowerCase(Locale.ROOT).trim().split("\\s+")));
        tokA.remove("");
        tokB.remove("");
        if (tokA.isEmpty() || tokB.isEmpty()) return 0.0;
        int intersect = 0;
        for (String t : tokA) {
            if (tokB.contains(t)) intersect++;
        }
        int union = tokA.size() + tokB.size() - intersect;
        return union > 0 ? (double) intersect / (double) union : 0.0;
    }

    private void selectAndDispatchBestMatch(
            ArrayList<String> matches,
            @Nullable float[] confidences
    ) {
        int limit = Math.min(matches.size(), 5);
        String bestCandidate = null;
        float bestScore = -1f;
        float bestConfidence = 0.75f;
        boolean bestHasConfidence = false;

        String secondCandidate = null;
        float secondScore = -1f;
        float secondConfidence = 0.5f;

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
                score -= 0.40f;
            }

            if (score > bestScore) {
                secondScore = bestScore;
                secondCandidate = bestCandidate;
                secondConfidence = bestConfidence;

                bestScore = score;
                bestCandidate = candidate;
                bestConfidence = conf;
                bestHasConfidence = hasConf;
            } else if (score > secondScore) {
                secondScore = score;
                secondCandidate = candidate;
                secondConfidence = conf;
            }
        }

        if (bestCandidate == null) return;
        if (NOISE_FILLER_PATTERN.matcher(bestCandidate).matches()) return;

        boolean hasWake = WAKE_PATTERN.matcher(bestCandidate).find();
        boolean hasHint = COMMAND_HINT_PATTERN.matcher(bestCandidate).find();
        boolean isAffirmative = AFFIRMATIVE_PATTERN.matcher(bestCandidate).matches();
        int wordCount = bestCandidate.split("\\s+").length;

        // Drop short single-token ambient/music hallucinations when recognizer confidence is weak
        if (!hasWake && !hasHint && !isAffirmative && wordCount <= 1) {
            if ((bestHasConfidence && bestConfidence < 0.55f) || (!bestHasConfidence && bestCandidate.length() <= 4)) {
                return;
            }
        }

        boolean topDisagreement = false;
        if (secondCandidate != null) {
            double sim = computeTokenJaccard(bestCandidate, secondCandidate);
            if (bestHasConfidence && bestConfidence < 0.70f && secondConfidence > 0.35f && sim < 0.25) {
                topDisagreement = true;
            } else if (!bestHasConfidence && sim < 0.20 && !hasWake && !hasHint && !isAffirmative) {
                topDisagreement = true;
            }
        }

        boolean isLowConfidence = topDisagreement
            || (bestHasConfidence && bestConfidence < 0.64f)
            || (!hasWake && !hasHint && !isAffirmative && wordCount <= 2 && bestHasConfidence && bestConfidence < 0.76f);

        handleRecognizedTranscript(bestCandidate, bestConfidence, bestHasConfidence, isLowConfidence);
    }

    private void handleRecognizedTranscript(
            String rawTranscript,
            float confidence,
            boolean hasExplicitConfidence,
            boolean isLowConfidence
    ) {
        if (rawTranscript == null) return;
        String cleaned = rawTranscript.trim();
        if (cleaned.isEmpty()) return;

        long now = System.currentTimeMillis();
        Matcher matcher = WAKE_PATTERN.matcher(cleaned);
        String commandToDispatch = null;
        boolean matchedWake = matcher.find();

        if (continuousConversationMode) {
            if (matchedWake) {
                String trailing = matcher.group(1) != null ? matcher.group(1).trim() : "";
                commandToDispatch = trailing.length() >= 2 ? trailing : cleaned;
            } else {
                commandToDispatch = cleaned;
            }
        } else if (matchedWake) {
            String trailing = matcher.group(1) != null ? matcher.group(1).trim() : "";
            if (trailing.length() >= 2) {
                commandToDispatch = trailing;
                directCommandWindowUntilMs = now + 8_000L;
            } else {
                // User said "Hey Jarvis" alone — pause/duck loud media (e.g. YouTube) and open 10s command window
                directCommandWindowUntilMs = now + 10_000L;
                requestCommandAudioFocus(10_500L);
                updateNotification("Heard \"Hey Jarvis\" — speak command now");
                return;
            }
        } else if (now <= directCommandWindowUntilMs) {
            commandToDispatch = cleaned;
            directCommandWindowUntilMs = now + 6_000L;
        }

        if (commandToDispatch != null && !commandToDispatch.isEmpty()) {
            // Re-evaluate low confidence if the trailing command itself is tiny/noisy
            boolean commandHasHint = COMMAND_HINT_PATTERN.matcher(commandToDispatch).find();
            boolean commandIsAffirmative = AFFIRMATIVE_PATTERN.matcher(commandToDispatch).matches();
            boolean effectiveLowConfidence = isLowConfidence
                || (!commandHasHint && !commandIsAffirmative && commandToDispatch.length() <= 4);

            if (effectiveLowConfidence) {
                // Keep YouTube paused/ducked so user can confirm clearly when JARVIS asks
                directCommandWindowUntilMs = now + 10_000L;
                requestCommandAudioFocus(10_500L);
            } else if (MEDIA_PLAY_INTENT_PATTERN.matcher(commandToDispatch).find()) {
                // Release immediately when user asks to play media/YouTube
                abandonCommandAudioFocus();
            } else if (hasCommandAudioFocus) {
                // Keep transient focus briefly during spoken acknowledgement, then auto-resume media
                mainHandler.removeCallbacks(releaseAudioFocusRunnable);
                mainHandler.postDelayed(releaseAudioFocusRunnable, 1600L);
            }

            updateNotification("Heard: " + commandToDispatch);
            CommandListener listener = commandListener;
            if (listener != null) {
                listener.onBackgroundCommand(
                    commandToDispatch,
                    cleaned,
                    confidence,
                    hasExplicitConfidence,
                    effectiveLowConfidence
                );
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

    private void requestCommandAudioFocus(long maxDurationMs) {
        mainHandler.removeCallbacks(releaseAudioFocusRunnable);
        if (maxDurationMs > 0L) {
            mainHandler.postDelayed(releaseAudioFocusRunnable, maxDurationMs);
        }
        if (hasCommandAudioFocus) return;
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        try {
            int res;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
                AudioFocusRequest req = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .setOnAudioFocusChangeListener(focusChangeListener)
                    .build();
                commandAudioFocusRequest = req;
                res = am.requestAudioFocus(req);
            } else {
                @SuppressWarnings("deprecation")
                int legacyRes = am.requestAudioFocus(
                    focusChangeListener,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
                );
                res = legacyRes;
            }
            hasCommandAudioFocus = (res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        } catch (Exception ignored) {
        }
    }

    private void abandonCommandAudioFocus() {
        mainHandler.removeCallbacks(releaseAudioFocusRunnable);
        if (!hasCommandAudioFocus) return;
        hasCommandAudioFocus = false;
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && commandAudioFocusRequest instanceof AudioFocusRequest) {
                am.abandonAudioFocusRequest((AudioFocusRequest) commandAudioFocusRequest);
            } else {
                @SuppressWarnings("deprecation")
                int ignored = am.abandonAudioFocus(focusChangeListener);
            }
        } catch (Exception ignored) {
        } finally {
            commandAudioFocusRequest = null;
        }
    }

    private void stopHandsFreeService() {
        isRunning = false;
        keepAliveRequested = false;
        nativeListenActive = false;
        continuousConversationMode = false;
        abandonCommandAudioFocus();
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
        abandonCommandAudioFocus();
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
