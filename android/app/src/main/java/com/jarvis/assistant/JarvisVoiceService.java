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
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.media.audiofx.AcousticEchoCanceler;
import android.media.audiofx.AutomaticGainControl;
import android.media.audiofx.NoiseSuppressor;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.Process;
import android.util.Base64;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import java.util.List;

/**
 * Native Android Foreground Service (with FOREGROUND_SERVICE_TYPE_MICROPHONE) that
 * maintains a persistent, open 16kHz PCM16 AudioRecord stream for JARVIS Live Voice Call.
 *
 * All adaptive noise-floor tracking, far-field AGC, soft limiting, and pre-roll VAD
 * run directly on the native urgent-audio background thread so the WebView UI thread
 * experiences zero JS DSP load and zero bridge flooding during silence or UI scrolling.
 */
public class JarvisVoiceService extends Service {
    public static final String CHANNEL_ID = "jarvis_hands_free_channel";
    public static final int NOTIFICATION_ID = 1042;
    public static final String ACTION_START = "com.jarvis.assistant.ACTION_START_HANDS_FREE";
    public static final String ACTION_STOP = "com.jarvis.assistant.ACTION_STOP_HANDS_FREE";
    public static final String ACTION_LISTEN_NOW = "com.jarvis.assistant.ACTION_LISTEN_NOW";
    public static final String ACTION_REPLY_DUCKING = "com.jarvis.assistant.ACTION_REPLY_DUCKING";

    private static final int SAMPLE_RATE_HZ = 16000;
    // 160ms chunk at 16kHz mono (2560 samples = 5120 bytes): optimal latency vs. bridge throughput
    private static final int CHUNK_SAMPLES = 2560;
    private static final float BARGE_IN_RMS_THRESHOLD = 0.085f;
    // Keep streaming for 1.44s (9 chunks * 160ms) after speech ends so trailing syllables & turn-end VAD are crisp
    private static final int SPEECH_HANGOVER_CHUNKS = 9;

    public interface CommandListener {
        void onBackgroundCommand(
            String command,
            String rawTranscript,
            float confidence,
            boolean hasExplicitConfidence,
            boolean isLowConfidence,
            boolean mediaActive
        );
    }

    public interface AudioStreamListener {
        void onPcmAudioChunk(
            String base64Pcm16k,
            float rmsLevel,
            boolean mediaActive,
            boolean assistantSpeaking,
            boolean activeSpeech
        );
    }

    private static volatile boolean isRunning = false;
    private static volatile boolean keepAliveRequested = false;
    private static volatile boolean pendingNativeListen = true;
    private static volatile String pendingLanguageTag = "";
    private static volatile String pendingStatusText = "Live Voice Call active — continuous listening";
    private static volatile CommandListener commandListener;
    private static volatile AudioStreamListener audioStreamListener;
    private static volatile boolean assistantSpeaking = false;
    private static volatile long lastExternalMediaActiveAtMs = 0L;
    private static volatile long suppressSelfEchoUntilMs = 0L;

    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private volatile boolean nativeListenActive = false;
    private volatile boolean captureThreadRunning = false;
    private Thread audioCaptureThread = null;
    private final Object captureLock = new Object();

    private Object replyAudioFocusRequest = null;
    private boolean hasReplyDuckFocus = false;
    private final AudioManager.OnAudioFocusChangeListener duckFocusListener = focusChange -> {};
    private final Runnable abandonDuckFocusRunnable = this::abandonReplyDuckAudioFocus;

    public static boolean isServiceRunning() {
        return isRunning;
    }

    public static void setKeepAliveRequested(boolean requested) {
        keepAliveRequested = requested;
    }

    public static boolean isKeepAliveRequested() {
        return keepAliveRequested;
    }

    public static void rememberRequestedConfig(
        boolean nativeListen,
        @Nullable String languageTag,
        @Nullable String statusText
    ) {
        pendingNativeListen = nativeListen;
        if (languageTag != null && !languageTag.trim().isEmpty()) {
            pendingLanguageTag = languageTag.trim();
        }
        if (statusText != null && !statusText.trim().isEmpty()) {
            pendingStatusText = statusText.trim();
        }
    }

    public static Intent buildPendingStartIntent(Context ctx) {
        Intent intent = new Intent(ctx, JarvisVoiceService.class);
        intent.setAction(ACTION_START);
        intent.putExtra("status", pendingStatusText);
        intent.putExtra("nativeListen", pendingNativeListen);
        if (pendingLanguageTag != null && !pendingLanguageTag.isEmpty()) {
            intent.putExtra("languageTag", pendingLanguageTag);
        }
        return intent;
    }

    public static void setCommandListener(@Nullable CommandListener listener) {
        commandListener = listener;
    }

    public static void setAudioStreamListener(@Nullable AudioStreamListener listener) {
        audioStreamListener = listener;
    }

    public static void setReplySpeakingState(@Nullable Context ctx, boolean speaking) {
        long now = System.currentTimeMillis();
        if (speaking) {
            assistantSpeaking = true;
            suppressSelfEchoUntilMs = now + 25_000L;
        } else {
            assistantSpeaking = false;
            suppressSelfEchoUntilMs = now + 420L;
        }

        if (ctx == null || !isRunning) return;
        try {
            Intent duckIntent = new Intent(ctx, JarvisVoiceService.class);
            duckIntent.setAction(ACTION_REPLY_DUCKING);
            duckIntent.putExtra("speaking", speaking);
            ctx.startService(duckIntent);
        } catch (Exception ignored) {
        }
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

        if (intent != null && ACTION_REPLY_DUCKING.equals(intent.getAction())) {
            boolean speaking = intent.getBooleanExtra("speaking", false);
            handleReplyDuckingAction(speaking);
            return isRunning ? START_STICKY : START_NOT_STICKY;
        }

        keepAliveRequested = true;

        if (intent != null && intent.hasExtra("languageTag")) {
            String rawLang = intent.getStringExtra("languageTag");
            if (rawLang != null && !rawLang.trim().isEmpty()) {
                pendingLanguageTag = rawLang.trim();
            }
        }

        if (intent != null && ACTION_LISTEN_NOW.equals(intent.getAction())) {
            if (!isRunning && !ensureForegroundStarted("Live Voice Call active — speak anytime")) {
                stopSelf();
                return START_NOT_STICKY;
            }
            assistantSpeaking = false;
            suppressSelfEchoUntilMs = 0L;
            abandonReplyDuckAudioFocus();
            nativeListenActive = true;
            updateNotification("Live Voice Call active — speak anytime");
            ensurePersistentAudioStreamStarted();
            return START_STICKY;
        }

        String statusText = "Live Voice Call active — continuous listening";
        if (intent != null && intent.hasExtra("status")) {
            String customStatus = intent.getStringExtra("status");
            if (customStatus != null && !customStatus.trim().isEmpty()) {
                statusText = customStatus.trim();
            }
        }

        boolean requestedNativeListen = intent == null || intent.getBooleanExtra("nativeListen", true);
        rememberRequestedConfig(requestedNativeListen, pendingLanguageTag, statusText);

        if (!ensureForegroundStarted(statusText)) {
            stopSelf();
            return START_NOT_STICKY;
        }

        acquireWakeLock();
        updateNotification(statusText);

        if (requestedNativeListen) {
            nativeListenActive = true;
            ensurePersistentAudioStreamStarted();
        } else {
            nativeListenActive = false;
            stopPersistentAudioStream();
        }

        return START_STICKY;
    }

    private boolean ensureForegroundStarted(String statusText) {
        boolean hasMicPerm = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && !hasMicPerm) {
            isRunning = false;
            return false;
        }
        Notification notification = buildNotification(statusText);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && hasMicPerm) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            isRunning = true;
            return true;
        } catch (Exception e) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                try {
                    startForeground(NOTIFICATION_ID, notification);
                    isRunning = true;
                    return true;
                } catch (Exception ignored) {
                }
            }
            isRunning = false;
            return false;
        }
    }

    private void handleReplyDuckingAction(boolean speaking) {
        if (speaking) {
            mainHandler.removeCallbacks(abandonDuckFocusRunnable);
            requestReplyDuckAudioFocus();
        } else {
            mainHandler.removeCallbacks(abandonDuckFocusRunnable);
            mainHandler.postDelayed(abandonDuckFocusRunnable, 240L);
            if (isRunning && nativeListenActive) {
                ensurePersistentAudioStreamStarted();
            }
        }
    }

    private void ensurePersistentAudioStreamStarted() {
        synchronized (captureLock) {
            if (!isRunning || !nativeListenActive) return;
            if (captureThreadRunning && audioCaptureThread != null && audioCaptureThread.isAlive()) {
                return;
            }
            captureThreadRunning = true;
            Thread worker = new Thread(this::runPersistentAudioCaptureLoop, "jarvis-fgs-audiorecord");
            worker.setDaemon(true);
            audioCaptureThread = worker;
            worker.start();
        }
    }

    private void stopPersistentAudioStream() {
        synchronized (captureLock) {
            captureThreadRunning = false;
            if (audioCaptureThread != null) {
                try {
                    audioCaptureThread.interrupt();
                } catch (Exception ignored) {
                }
                audioCaptureThread = null;
            }
        }
    }

    @Nullable
    private AudioRecord createInitializedAudioRecord(int minBufBytes) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            return null;
        }
        int bufferSizeBytes = Math.max(minBufBytes * 2, CHUNK_SAMPLES * 2 * 4);
        int[] audioSources = new int[]{
            MediaRecorder.AudioSource.VOICE_COMMUNICATION,
            MediaRecorder.AudioSource.VOICE_RECOGNITION,
            MediaRecorder.AudioSource.MIC
        };

        for (int source : audioSources) {
            AudioRecord candidate = null;
            try {
                candidate = new AudioRecord(
                    source,
                    SAMPLE_RATE_HZ,
                    AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,
                    bufferSizeBytes
                );
                if (candidate.getState() == AudioRecord.STATE_INITIALIZED) {
                    return candidate;
                }
                candidate.release();
            } catch (Exception ignored) {
                if (candidate != null) {
                    try {
                        candidate.release();
                    } catch (Exception ignoredRelease) {
                    }
                }
            }
        }
        return null;
    }

    private void runPersistentAudioCaptureLoop() {
        try {
            Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);
        } catch (Exception ignored) {
        }

        int minBufBytes = AudioRecord.getMinBufferSize(
            SAMPLE_RATE_HZ,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        );
        if (minBufBytes <= 0) {
            minBufBytes = CHUNK_SAMPLES * 2;
        }

        short[] pcmShorts = new short[CHUNK_SAMPLES];
        byte[] pcmBytes = new byte[CHUNK_SAMPLES * 2];
        int consecutiveBargeInFrames = 0;
        long lastMediaCheckMs = 0L;
        boolean cachedMediaActive = false;

        // Native thread adaptive noise floor, AGC, and pre-roll state
        float noiseFloorRms = 0.0025f;
        float currentAgcGain = 1.0f;
        int speechHangoverChunks = 0;
        String preRollChunkBase64 = null;
        float preRollRms = 0f;
        int silentHeartbeatCounter = 0;

        while (captureThreadRunning && isRunning && nativeListenActive) {
            AudioRecord record = null;
            AcousticEchoCanceler aec = null;
            NoiseSuppressor ns = null;
            AutomaticGainControl agc = null;

            try {
                record = createInitializedAudioRecord(minBufBytes);
                if (record == null) {
                    Thread.sleep(500L);
                    continue;
                }

                int sessionId = record.getAudioSessionId();
                try {
                    if (AcousticEchoCanceler.isAvailable()) {
                        aec = AcousticEchoCanceler.create(sessionId);
                        if (aec != null) aec.setEnabled(true);
                    }
                } catch (Exception ignored) {
                }
                try {
                    if (NoiseSuppressor.isAvailable()) {
                        ns = NoiseSuppressor.create(sessionId);
                        if (ns != null) ns.setEnabled(true);
                    }
                } catch (Exception ignored) {
                }
                try {
                    if (AutomaticGainControl.isAvailable()) {
                        agc = AutomaticGainControl.create(sessionId);
                        if (agc != null) agc.setEnabled(true);
                    }
                } catch (Exception ignored) {
                }

                record.startRecording();
                if (record.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
                    releaseAudioEffectsAndRecord(record, aec, ns, agc);
                    Thread.sleep(400L);
                    continue;
                }

                while (captureThreadRunning && isRunning && nativeListenActive) {
                    int totalSamplesRead = 0;
                    boolean readFailed = false;

                    while (totalSamplesRead < CHUNK_SAMPLES && captureThreadRunning && isRunning && nativeListenActive) {
                        int read = record.read(pcmShorts, totalSamplesRead, CHUNK_SAMPLES - totalSamplesRead);
                        if (read > 0) {
                            totalSamplesRead += read;
                        } else if (read == 0) {
                            Thread.sleep(5L);
                        } else {
                            readFailed = true;
                            break;
                        }
                    }

                    if (readFailed || totalSamplesRead <= 0) {
                        break;
                    }

                    long now = System.currentTimeMillis();
                    if (now - lastMediaCheckMs >= 750L) {
                        lastMediaCheckMs = now;
                        cachedMediaActive = isUniversalMediaPlaybackActive();
                    }

                    double sumSq = 0.0;
                    for (int i = 0; i < totalSamplesRead; i++) {
                        float norm = pcmShorts[i] / 32768.0f;
                        sumSq += norm * norm;
                    }
                    float rawRms = (float) Math.sqrt(sumSq / totalSamplesRead);

                    // Update stationary noise floor estimate on native thread
                    if (rawRms < noiseFloorRms) {
                        noiseFloorRms = Math.max(0.0003f, noiseFloorRms * 0.85f + rawRms * 0.15f);
                    } else if (rawRms < noiseFloorRms * 1.65f) {
                        noiseFloorRms = Math.min(0.18f, noiseFloorRms * 0.985f + rawRms * 0.015f);
                    }

                    float triggerRatio = cachedMediaActive ? 2.15f : 1.50f;
                    float minSpeechRms = cachedMediaActive ? 0.0024f : 0.00055f;
                    boolean voiceDetectedNow = (rawRms >= noiseFloorRms * triggerRatio) && (rawRms >= minSpeechRms);

                    boolean inSelfEchoWindow = assistantSpeaking || now < suppressSelfEchoUntilMs;
                    if (inSelfEchoWindow) {
                        if (rawRms >= BARGE_IN_RMS_THRESHOLD) {
                            consecutiveBargeInFrames++;
                        } else {
                            consecutiveBargeInFrames = 0;
                        }
                        if (consecutiveBargeInFrames < 2) {
                            voiceDetectedNow = false;
                            speechHangoverChunks = 0;
                            preRollChunkBase64 = null;
                            continue;
                        }
                    } else {
                        consecutiveBargeInFrames = 0;
                    }

                    // Apply native far-field AGC & soft limiter directly on short[] buffer
                    if (voiceDetectedNow) {
                        float maxGain = cachedMediaActive ? 2.4f : 8.5f;
                        float desiredGain = Math.max(1.0f, Math.min(maxGain, 0.165f / Math.max(0.0005f, rawRms)));
                        currentAgcGain += (desiredGain - currentAgcGain) * 0.25f;
                    } else {
                        currentAgcGain += (1.0f - currentAgcGain) * 0.12f;
                    }

                    float effectiveGain = voiceDetectedNow || speechHangoverChunks > 0
                        ? currentAgcGain
                        : (cachedMediaActive ? 0.08f : 0.22f);

                    double postSumSq = 0.0;
                    int byteIdx = 0;
                    for (int i = 0; i < totalSamplesRead; i++) {
                        float scaled = (pcmShorts[i] / 32768.0f) * effectiveGain;
                        float abs = Math.abs(scaled);
                        if (abs > 0.78f) {
                            float excess = abs - 0.78f;
                            float limited = 0.78f + (0.14f * excess) / (0.14f + excess);
                            scaled = scaled < 0f ? -limited : limited;
                        }
                        postSumSq += scaled * scaled;
                        short outShort = (short) Math.max(-32768, Math.min(32767, Math.round(scaled * 32767.0f)));
                        pcmBytes[byteIdx++] = (byte) (outShort & 0xFF);
                        pcmBytes[byteIdx++] = (byte) ((outShort >> 8) & 0xFF);
                    }
                    float postRms = (float) Math.sqrt(postSumSq / totalSamplesRead);
                    String b64 = Base64.encodeToString(pcmBytes, 0, byteIdx, Base64.NO_WRAP);

                    AudioStreamListener listener = audioStreamListener;
                    if (listener == null) continue;

                    if (voiceDetectedNow) {
                        // Flush 160ms pre-roll chunk on speech onset so initial consonants are never clipped
                        if (speechHangoverChunks == 0 && preRollChunkBase64 != null) {
                            listener.onPcmAudioChunk(preRollChunkBase64, preRollRms, cachedMediaActive, assistantSpeaking, true);
                            preRollChunkBase64 = null;
                        }
                        speechHangoverChunks = SPEECH_HANGOVER_CHUNKS;
                        silentHeartbeatCounter = 0;
                        listener.onPcmAudioChunk(b64, postRms, cachedMediaActive, assistantSpeaking, true);
                    } else if (speechHangoverChunks > 0) {
                        speechHangoverChunks--;
                        silentHeartbeatCounter = 0;
                        // Stream trailing silence hangover so Gemini Live VAD cleanly detects end-of-turn
                        listener.onPcmAudioChunk(b64, postRms, cachedMediaActive, assistantSpeaking, speechHangoverChunks > 3);
                    } else {
                        // During quiet room silence, keep rolling 160ms pre-roll in Java memory
                        // and send only a single low-rate keepalive chunk every ~3.2s (20 chunks)
                        // so the WebView UI thread is 100% free for 60/120fps scrolling and taps!
                        preRollChunkBase64 = b64;
                        preRollRms = postRms;
                        silentHeartbeatCounter++;
                        if (silentHeartbeatCounter >= 20) {
                            silentHeartbeatCounter = 0;
                            listener.onPcmAudioChunk(b64, 0f, cachedMediaActive, assistantSpeaking, false);
                        }
                    }
                }
            } catch (InterruptedException ie) {
                releaseAudioEffectsAndRecord(record, aec, ns, agc);
                break;
            } catch (Exception ignored) {
                try {
                    Thread.sleep(300L);
                } catch (InterruptedException ie) {
                    releaseAudioEffectsAndRecord(record, aec, ns, agc);
                    break;
                }
            } finally {
                releaseAudioEffectsAndRecord(record, aec, ns, agc);
            }
        }
    }

    private void releaseAudioEffectsAndRecord(
        @Nullable AudioRecord record,
        @Nullable AcousticEchoCanceler aec,
        @Nullable NoiseSuppressor ns,
        @Nullable AutomaticGainControl agc
    ) {
        if (aec != null) {
            try {
                aec.release();
            } catch (Exception ignored) {
            }
        }
        if (ns != null) {
            try {
                ns.release();
            } catch (Exception ignored) {
            }
        }
        if (agc != null) {
            try {
                agc.release();
            } catch (Exception ignored) {
            }
        }
        if (record != null) {
            try {
                if (record.getRecordingState() == AudioRecord.RECORDSTATE_RECORDING) {
                    record.stop();
                }
            } catch (Exception ignored) {
            }
            try {
                record.release();
            } catch (Exception ignored) {
            }
        }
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

    private boolean isUniversalMediaPlaybackActive() {
        long now = System.currentTimeMillis();
        if (assistantSpeaking) {
            return (now - lastExternalMediaActiveAtMs) <= 30_000L;
        }
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return false;

            boolean hardwareMusicActive = am.isMusicActive();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                List<AudioPlaybackConfiguration> configs = am.getActivePlaybackConfigurations();
                if (configs != null && !configs.isEmpty()) {
                    for (AudioPlaybackConfiguration cfg : configs) {
                        AudioAttributes attrs = cfg.getAudioAttributes();
                        if (attrs != null) {
                            int usage = attrs.getUsage();
                            int content = attrs.getContentType();
                            if (usage == AudioAttributes.USAGE_MEDIA
                                || usage == AudioAttributes.USAGE_GAME
                                || usage == AudioAttributes.USAGE_UNKNOWN
                                || content == AudioAttributes.CONTENT_TYPE_MOVIE
                                || content == AudioAttributes.CONTENT_TYPE_MUSIC) {
                                lastExternalMediaActiveAtMs = now;
                                return true;
                            }
                        }
                    }
                }
            }
            if (hardwareMusicActive) {
                lastExternalMediaActiveAtMs = now;
                return true;
            }
        } catch (Exception ignored) {
        }
        return false;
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

    private void requestReplyDuckAudioFocus() {
        if (hasReplyDuckFocus) return;
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        try {
            int res;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
                AudioFocusRequest req = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .setOnAudioFocusChangeListener(duckFocusListener)
                    .build();
                replyAudioFocusRequest = req;
                res = am.requestAudioFocus(req);
            } else {
                @SuppressWarnings("deprecation")
                int legacyRes = am.requestAudioFocus(
                    duckFocusListener,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
                );
                res = legacyRes;
            }
            hasReplyDuckFocus = (res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        } catch (Exception ignored) {
        }
    }

    private void abandonReplyDuckAudioFocus() {
        mainHandler.removeCallbacks(abandonDuckFocusRunnable);
        if (!hasReplyDuckFocus) return;
        hasReplyDuckFocus = false;
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && replyAudioFocusRequest instanceof AudioFocusRequest) {
                am.abandonAudioFocusRequest((AudioFocusRequest) replyAudioFocusRequest);
            } else {
                @SuppressWarnings("deprecation")
                int ignored = am.abandonAudioFocus(duckFocusListener);
            }
        } catch (Exception ignored) {
        } finally {
            replyAudioFocusRequest = null;
            if (!isRunning && !keepAliveRequested) {
                stopSelf();
            }
        }
    }

    private void stopHandsFreeService() {
        isRunning = false;
        keepAliveRequested = false;
        nativeListenActive = false;
        assistantSpeaking = false;
        stopPersistentAudioStream();
        abandonReplyDuckAudioFocus();
        releaseWakeLock();
        try {
            stopForeground(true);
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (!keepAliveRequested) {
            stopHandsFreeService();
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        nativeListenActive = false;
        assistantSpeaking = false;
        stopPersistentAudioStream();
        abandonReplyDuckAudioFocus();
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
                "JARVIS Live Voice Call Service",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Maintains a persistent, open microphone stream for JARVIS Live Voice Call");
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
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingOpen = PendingIntent.getActivity(this, 0, openAppIntent, flags);

        Intent listenNowIntent = new Intent(this, JarvisVoiceService.class);
        listenNowIntent.setAction(ACTION_LISTEN_NOW);
        PendingIntent pendingListenNow = PendingIntent.getService(this, 1, listenNowIntent, flags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("JARVIS — Live Voice Call Active")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(pendingOpen)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(android.R.drawable.ic_btn_speak_now, "Speak Now", pendingListenNow)
            .build();
    }
}
