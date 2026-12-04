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
import android.media.AudioPlaybackConfiguration;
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
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Native Android Foreground Service keeping JARVIS All-Time Continuous Listening
 * active across all apps (YouTube, Instagram Reels, WhatsApp Status, JioHotstar,
 * VLC Player, etc.) without requiring a wake word, filtering out video dialogue
 * and gently ducking playback only while JARVIS speaks its reply.
 */
public class JarvisVoiceService extends Service {
    public static final String CHANNEL_ID = "jarvis_hands_free_channel";
    public static final int NOTIFICATION_ID = 1042;
    public static final String ACTION_START = "com.jarvis.assistant.ACTION_START_HANDS_FREE";
    public static final String ACTION_STOP = "com.jarvis.assistant.ACTION_STOP_HANDS_FREE";
    public static final String ACTION_LISTEN_NOW = "com.jarvis.assistant.ACTION_LISTEN_NOW";
    public static final String ACTION_REPLY_DUCKING = "com.jarvis.assistant.ACTION_REPLY_DUCKING";

    // Optional wake/name prefix or suffix — stripped cleanly if spoken, never required for background operation.
    private static final Pattern OPTIONAL_JARVIS_NAME_PATTERN = Pattern.compile(
        "(?:\\b(?:hey\\s+jarvis|hi\\s+jarvis|hello\\s+jarvis|ok(?:ay)?\\s+jarvis|yo\\s+jarvis|oye\\s+jarvis|suno\\s+jarvis|hey\\s+javis|hey\\s+jarwis|jarvis|jarvish|jarves|jarvice|jarwis|javis)\\b|(?:^|[\\s,.:;!?-])(?:हे\\s+जार्विस|हाय\\s+जार्विस|सुनो\\s+जार्विस|ओए\\s+जार्विस|जार्विस|जार्विश|जर्विस|হে\\s+জার্ভিস|হাই\\s+জার্ভিস|জার্ভিস)(?=$|[\\s,.:;!?-]))",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern NOISE_FILLER_PATTERN = Pattern.compile(
        "^(?:uh+|um+|er+|err+|ah+|eh+|oh+|hm+|hmm+|mm+|shh+|tsk+|mhm+|music|\\[music\\]|\\(music\\)|\\[applause\\]|\\[laughter\\]|♪+|(?:(?:la+|na+|da+|oh+|ah+|mm+|hm+|yeah+|ooh+|ha+)\\s+){1,8}(?:la+|na+|da+|oh+|ah+|mm+|hm+|yeah+|ooh+|ha+))$",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AFFIRMATIVE_OR_CANCEL_PATTERN = Pattern.compile(
        "^(?:yes|yeah|yep|yup|no|nope|nah|cancel|stop|sure|confirm|ok|okay|haan|haa|ha|han|nahi|nai|naa|mat\\s+karo|ruko|ji|hanji|bilkul|kardo|kar\\s+do|hyan|na|koro|thak|হ্যাঁ|না|हाँ|हां|नहीं|जी)$",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern STRONG_DEVICE_INTENT_PATTERN = Pattern.compile(
        "(?:\\b(?:jarvis|jarvish|jarves|jarwis|whatsapp|instagram|insta|youtube|yt|hotstar|jiohotstar|jiocinema|sonyliv|zee5|vlc|spotify|netflix|prime|mx\\s*player|chrome|bgmi|flashlight|torch|brightness|battery|screenshot|bluetooth|wifi|dnd|timer|alarm|fullscreen|full\\s*screen|subtitle|subtitles|captions|pip|scroll|swipe|unmute|rewind|replay|dubara|vc|video\\s+call|reels|reel|kholo|khol|karo|kardo|kar\\s+do|bhejo|bhej|bajao|lagao|band|chalu|chalao|ghatao|badhao|dikhao|padho|sunao|dhundo|dabao|likho|roko|ruko|koro|kore\\s+dao|koro\\s+na|agla|pichla|awaz|awaaz|tez|dheere|neeche|niche|upar|wapas|samay|mausam)\\b|(?:^|[\\s,.:;!?-])(?:खोलो|करो|कर\\s*दो|भेजो|बजाओ|लगाओ|बंद|चालू|बोलो|बताओ|रोको|आवाज|वॉल्यूम|कॉल|वीडियो|व्हाट्सएप|यूट्यूब|इंस्टाग्राम|हॉटस्टार|जियोहॉटस्टार|वीएलसी|रील|रील्स|स्टेटस|अगला|पिछला|स्क्रॉल|स्किप|फॉरवर्ड|रिवाइंड|प्ले|पॉज|म्यूट|अनम्यूट|कम|ज्यादा|तेज|धीरे|बढ़ाओ|घटाओ|चलाओ|दिखाओ|सुनो|पढ़ो|मैसेज|सर्च|ढूंढो|टाइमर|अलार्म|टॉर्च|फ्लैशलाइट|ब्राइटनेस|बैटरी|स्क्रीनशॉट|कैमरा|बैक|होम|समय|मौसम|হ্যালো|কল|খোলো|করো|পাঠাও|থামাও|বাড়াও|কমাও|ভিডিও|হোয়াটসঅ্যাপ|ইনস্টাগ্রাম|ইউটিউব|হটস্টার|রিল|স্ট্যাটাস|বন্ধ|চালু|পজ|প্লে|মিউট|ভলিউম|আওয়াজ|পরের|আগের|স্ক্রল|মেসেজ|সার্চ|সময়|আবহাওয়া|ফ্ল্যাশলাইট|টর্চ|ব্রাইটনেস|স্ক্রিনশট|ব্যাটারি)(?=$|[\\s,.:;!?-]))",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ENGLISH_IMPERATIVE_LEAD_PATTERN = Pattern.compile(
        "^(?:please\\s+)?(?:open|close|play|pause|stop|mute|unmute|call|video\\s+call|message|text|send|set|turn\\s+(?:on|off|up|down)|increase|decrease|lower|raise|skip|forward|rewind|replay|scroll|swipe|go\\s+back|navigate\\s+back|lock|unlock|take\\s+a?\\s*screenshot|check\\s+(?:my\\s+)?battery)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MEDIA_PHRASE_FALSE_POSITIVE_PATTERN = Pattern.compile(
        "\\b(?:welcome\\s+back|come\\s+back|call\\s+me|subscribe\\s+(?:to|now)|like\\s+(?:and|&)\\s+(?:share|subscribe|comment)|thank\\s+you\\s+for\\s+watching)\\b",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ACTION_INTENT_PATTERN = Pattern.compile(
        "(?:\\b(?:jarvis|jarvish|jarves|jarwis|call|phone|video|vc|whatsapp|instagram|insta|sms|message|msg|reply|youtube|yt|hotstar|jiohotstar|jiocinema|sonyliv|zee5|vlc|spotify|netflix|prime|mx\\s*player|status|reel|reels|story|stories|shorts|subtitle|subtitles|caption|captions|pip|speed|quality|aage|piche|peeche|open|close|play|pause|stop|resume|mute|unmute|volume|awaz|awaaz|sound|tez|dheere|slow|fast|next|previous|prev|agla|pichla|skip|forward|rewind|replay|dubara|repeat|like|unlike|share|save|send|set|turn|timer|alarm|flashlight|torch|brightness|battery|screenshot|screen|camera|photo|settings|wifi|bluetooth|dnd|lock|unlock|scroll|swipe|niche|neeche|upar|back|home|fullscreen|full\\s*screen|exit|wapas|tap|click|dabao|type|likho|search|find|dhundo|batao|padho|sunao|suno|kholo|khol|karo|kardo|kar\\s+do|bhejo|bhej|bajao|lagao|band|chalu|chalao|ghatao|badhao|kam|zyada|jyada|dikhao|roko|ruko|koro|kore\\s+dao|koro\\s+na|time|samay|date|tarikh|weather|mausam|barish)\\b|(?:^|[\\s,.:;!?-])(?:खोलो|करो|कर\\s*दो|भेजो|बजाओ|लगाओ|बंद|चालू|बोलो|बताओ|रोको|आवाज|वॉल्यूम|कॉल|वीडियो|व्हाट्सएप|यूट्यूब|इंस्टाग्राम|हॉटस्टार|जियोहॉटस्टार|वीएलसी|रील|रील्स|स्टेटस|अगला|पिछला|स्क्रॉल|स्किप|फॉरवर्ड|रिवाइंड|प्ले|पॉज|म्यूट|अनम्यूट|कम|ज्यादा|तेज|धीरे|बढ़ाओ|घटाओ|चलाओ|दिखाओ|सुनो|पढ़ो|मैसेज|सर्च|ढूंढो|टाइमर|अलार्म|टॉर्च|फ्लैशलाइट|ब्राइटनेस|बैटरी|स्क्रीनशॉट|कैमरा|बैक|होम|समय|मौसम|হ্যালো|কল|খোলো|করো|পাঠাও|থামাও|বাড়াও|কমাও|ভিডিও|হোয়াটসঅ্যাপ|ইনস্টাগ্রাম|ইউটিউব|হটস্টার|রিল|স্ট্যাটাস|বন্ধ|চালু|পজ|প্লে|মিউট|ভলিউম|আওয়াজ|পরের|আগের|স্ক্রল|মেসেজ|সার্চ|সময়|আবহাওয়া|ফ্ল্যাশলাইট|টর্চ|ব্রাইটনেস|স্ক্রিনশট|ব্যাটারি)(?=$|[\\s,.:;!?-]))",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern DIRECT_SHORT_QUESTION_PATTERN = Pattern.compile(
        "(?:^(?:what|who|when|where|why|how|which|tell\\s+me|kya|kaise|kaun|kab|kaha|kitna|kitne|batao|bata|bolo|ki\\s+korbo|kothay|kemon)\\b|(?:^|\\s)(?:क्या|कैसे|कौन|कब|कहां|कहाँ|कितना|कितने|बताओ|की|কি|কেমন|কখন|কোথায়|কত|বলো)(?=$|\\s))",
        Pattern.CASE_INSENSITIVE
    );

    private static final Set<String> MEDIA_HEAVY_PACKAGES = new HashSet<>(Arrays.asList(
        "com.google.android.youtube",
        "com.google.android.apps.youtube.music",
        "com.instagram.android",
        "com.whatsapp",
        "com.whatsapp.w4b",
        "in.startv.hotstar",
        "org.videolan.vlc",
        "com.mxtech.videoplayer.ad",
        "com.mxtech.videoplayer.pro",
        "com.netflix.mediaclient",
        "com.amazon.avod.thirdpartyclient",
        "com.jio.media.ondemand",
        "com.sonyliv",
        "com.graymatrix.did",
        "com.spotify.music",
        "com.facebook.katana",
        "com.snapchat.android",
        "org.telegram.messenger",
        "tv.twitch.android.app",
        "com.android.chrome",
        "com.brave.browser"
    ));

    private static final Set<String> DEDICATED_VIDEO_PLAYER_PACKAGES = new HashSet<>(Arrays.asList(
        "com.google.android.youtube",
        "com.google.android.apps.youtube.music",
        "in.startv.hotstar",
        "org.videolan.vlc",
        "com.mxtech.videoplayer.ad",
        "com.mxtech.videoplayer.pro",
        "com.netflix.mediaclient",
        "com.amazon.avod.thirdpartyclient",
        "com.jio.media.ondemand",
        "com.sonyliv",
        "com.graymatrix.did",
        "com.spotify.music",
        "com.instagram.android",
        "tv.twitch.android.app"
    ));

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

    private static volatile boolean isRunning = false;
    private static volatile boolean keepAliveRequested = false;
    private static volatile boolean pendingNativeListen = true;
    private static volatile String pendingLanguageTag = "";
    private static volatile String pendingStatusText = "All-Time Listening active — no wake word needed";
    private static volatile CommandListener commandListener;
    private static volatile boolean assistantSpeaking = false;
    private static volatile long assistantReplyEndedAtMs = 0L;
    private static volatile boolean mediaWasActiveBeforeReply = false;
    private static volatile long lastExternalMediaActiveAtMs = 0L;
    private static volatile long suppressSelfEchoUntilMs = 0L;
    private static volatile long recentInteractionWindowUntilMs = 0L;

    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer speechRecognizer;
    private boolean nativeListenActive = false;
    private boolean recognizerListening = false;
    private String recognitionLanguageTag = "";
    private int consecutiveErrors = 0;
    private int consecutiveEmptyCycles = 0;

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

    /**
     * Coordinates reply-only transient ducking (AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
     * across YouTube, Instagram Reels, WhatsApp Status, JioHotstar, VLC, and all
     * media players while actively pausing SpeechRecognizer during JARVIS's own speech
     * and preserving quiet-room vs. media-active classification accurately.
     */
    public static void setReplySpeakingState(@Nullable Context ctx, boolean speaking) {
        long now = System.currentTimeMillis();
        if (speaking) {
            if (!assistantSpeaking) {
                mediaWasActiveBeforeReply = lastExternalMediaActiveAtMs > 0L
                    && (now - lastExternalMediaActiveAtMs) <= 4_500L;
            }
            assistantSpeaking = true;
            suppressSelfEchoUntilMs = now + 22_000L;
            recentInteractionWindowUntilMs = now + 24_000L;
        } else {
            assistantSpeaking = false;
            assistantReplyEndedAtMs = now;
            suppressSelfEchoUntilMs = now + 750L;
            recentInteractionWindowUntilMs = now + 20_000L;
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
            recognitionLanguageTag = rawLang != null ? rawLang.trim() : "";
        }

        if (intent != null && ACTION_LISTEN_NOW.equals(intent.getAction())) {
            if (!isRunning && !ensureForegroundStarted("All-Time Listening active — speak anytime")) {
                stopSelf();
                return START_NOT_STICKY;
            }
            assistantSpeaking = false;
            suppressSelfEchoUntilMs = 0L;
            abandonReplyDuckAudioFocus();
            recentInteractionWindowUntilMs = System.currentTimeMillis() + 18_000L;
            nativeListenActive = true;
            consecutiveErrors = 0;
            consecutiveEmptyCycles = 0;
            updateNotification("All-Time Listening active — speak anytime");
            scheduleNativeListen(120L);
            return START_STICKY;
        }

        String statusText = "All-Time Listening active — no wake word needed";
        if (intent != null && intent.hasExtra("status")) {
            String customStatus = intent.getStringExtra("status");
            if (customStatus != null && !customStatus.trim().isEmpty()) {
                statusText = customStatus.trim();
            }
        }

        boolean requestedNativeListen = intent == null || intent.getBooleanExtra("nativeListen", true);
        rememberRequestedConfig(requestedNativeListen, recognitionLanguageTag, statusText);

        if (!ensureForegroundStarted(statusText)) {
            stopSelf();
            return START_NOT_STICKY;
        }

        acquireWakeLock();

        if (requestedNativeListen) {
            nativeListenActive = true;
            consecutiveErrors = 0;
            consecutiveEmptyCycles = 0;
            if (!assistantSpeaking) {
                scheduleNativeListen(200L);
            }
        } else {
            nativeListenActive = false;
            stopNativeRecognizer();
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
            // Immediately pause active SpeechRecognizer so JARVIS never records its own TTS reply
            stopNativeRecognizer();
            requestReplyDuckAudioFocus();
        } else {
            mainHandler.removeCallbacks(abandonDuckFocusRunnable);
            mainHandler.postDelayed(abandonDuckFocusRunnable, 280L);
            consecutiveEmptyCycles = 0;
            consecutiveErrors = 0;
            if (isRunning && nativeListenActive) {
                // Resume continuous listening cleanly after room-echo acoustic tail settles
                scheduleNativeListen(680L);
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

    private void scheduleNativeListen(long delayMs) {
        mainHandler.removeCallbacks(startListenRunnable);
        if (!isRunning || !nativeListenActive || assistantSpeaking) return;
        mainHandler.postDelayed(startListenRunnable, Math.max(100L, delayMs));
    }

    /**
     * Smart adaptive pacing prevents tight 150ms SpeechRecognizer restarts that trigger
     * Android recognition beeps, OEM media micro-ducking on YouTube/Instagram/JioHotstar/VLC,
     * and recognizer throttling, while staying snappy during active conversations.
     */
    static long computeAdaptiveRestartDelayMs(
        int emptyCycles,
        boolean mediaActive,
        boolean withinRecentInteraction
    ) {
        if (withinRecentInteraction) {
            if (emptyCycles <= 1) return 260L;
            if (emptyCycles == 2) return 480L;
            return 850L;
        }
        if (mediaActive) {
            if (emptyCycles <= 1) return 650L;
            if (emptyCycles == 2) return 1200L;
            if (emptyCycles == 3) return 1850L;
            return 2400L;
        }
        if (emptyCycles <= 1) return 450L;
        if (emptyCycles == 2) return 950L;
        if (emptyCycles == 3) return 1500L;
        return 2000L;
    }

    private final Runnable startListenRunnable = new Runnable() {
        @Override
        public void run() {
            if (!isRunning || !nativeListenActive || recognizerListening || assistantSpeaking) return;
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
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1550L);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1200L);
                recognizerIntent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 300L);

                recognizerListening = true;
                speechRecognizer.startListening(recognizerIntent);
            } catch (Exception e) {
                recognizerListening = false;
                destroyNativeRecognizerOnly();
                scheduleNativeListen(1400L);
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
            if (!isRunning || !nativeListenActive || assistantSpeaking) return;

            if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                nativeListenActive = false;
                return;
            }

            long now = System.currentTimeMillis();
            boolean withinRecentInteraction = now <= recentInteractionWindowUntilMs;
            boolean mediaActive = isUniversalMediaPlaybackActive();

            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                consecutiveErrors = 0;
                consecutiveEmptyCycles = Math.min(consecutiveEmptyCycles + 1, 6);
                long delayMs = computeAdaptiveRestartDelayMs(
                    consecutiveEmptyCycles,
                    mediaActive,
                    withinRecentInteraction
                );
                scheduleNativeListen(delayMs);
                return;
            }

            consecutiveErrors = Math.min(consecutiveErrors + 1, 6);
            long delayMs;
            if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                destroyNativeRecognizerOnly();
                delayMs = Math.min(3500L, 1100L + (consecutiveErrors * 400L));
            } else {
                if (consecutiveErrors >= 2) {
                    destroyNativeRecognizerOnly();
                }
                delayMs = Math.min(4000L, 650L * consecutiveErrors);
            }
            scheduleNativeListen(delayMs);
        }

        @Override
        public void onResults(Bundle results) {
            recognizerListening = false;
            boolean dispatched = false;
            ArrayList<String> matches = results != null
                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                : null;
            float[] confidences = results != null
                ? results.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
                : null;
            if (matches != null && !matches.isEmpty()) {
                dispatched = selectAndDispatchBestMatch(matches, confidences);
            }
            if (isRunning && nativeListenActive && !assistantSpeaking) {
                if (dispatched) {
                    consecutiveErrors = 0;
                    consecutiveEmptyCycles = 0;
                    scheduleNativeListen(260L);
                } else {
                    consecutiveEmptyCycles = Math.min(consecutiveEmptyCycles + 1, 6);
                    long now = System.currentTimeMillis();
                    long delayMs = computeAdaptiveRestartDelayMs(
                        consecutiveEmptyCycles,
                        isUniversalMediaPlaybackActive(),
                        now <= recentInteractionWindowUntilMs
                    );
                    scheduleNativeListen(delayMs);
                }
            }
        }

        @Override
        public void onPartialResults(Bundle partialResults) {
        }

        @Override
        public void onEvent(int eventType, Bundle params) {
        }
    };

    /**
     * Detects whether YouTube, Instagram Reels/Stories, WhatsApp Status, JioHotstar, VLC,
     * Netflix, Spotify, or any other media player is currently producing audio or in an active
     * clip transition so speaker dialogue can be filtered without hurting quiet-room sensitivity.
     * Explicitly ignores JARVIS's own TTS reply playback window so quiet-room follow-ups are
     * never misclassified as media dialogue.
     */
    private boolean isUniversalMediaPlaybackActive() {
        long now = System.currentTimeMillis();
        boolean withinAssistantAudioTail = assistantSpeaking
            || (assistantReplyEndedAtMs > 0L && (now - assistantReplyEndedAtMs) <= 1_800L);

        // During JARVIS's own TTS reply and brief post-reply acoustic tail, WebView audio
        // causes AudioManager.isMusicActive() to return true even in a quiet room. Preserve
        // the true external-media state captured right before JARVIS started speaking.
        if (withinAssistantAudioTail) {
            return mediaWasActiveBeforeReply;
        }

        boolean audioPlaying = false;

        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                boolean inspectedPlaybackConfigs = false;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    List<AudioPlaybackConfiguration> configs = am.getActivePlaybackConfigurations();
                    if (configs != null && !configs.isEmpty()) {
                        inspectedPlaybackConfigs = true;
                        for (AudioPlaybackConfiguration cfg : configs) {
                            if (cfg == null) continue;
                            AudioAttributes attrs = cfg.getAudioAttributes();
                            if (attrs == null) continue;
                            int usage = attrs.getUsage();
                            if (usage == AudioAttributes.USAGE_ASSISTANT
                                    || usage == AudioAttributes.USAGE_VOICE_COMMUNICATION
                                    || usage == AudioAttributes.USAGE_NOTIFICATION) {
                                continue;
                            }
                            if (usage == AudioAttributes.USAGE_MEDIA
                                    || usage == AudioAttributes.USAGE_GAME
                                    || usage == AudioAttributes.USAGE_UNKNOWN) {
                                audioPlaying = true;
                                break;
                            }
                        }
                    }
                }
                if (!audioPlaying && !inspectedPlaybackConfigs && am.isMusicActive()) {
                    audioPlaying = true;
                }
            }
        } catch (Exception ignored) {
        }

        if (audioPlaying) {
            lastExternalMediaActiveAtMs = now;
            return true;
        }

        // Preserve media-active flag briefly across reel/WhatsApp Status/playlist transitions
        if (lastExternalMediaActiveAtMs > 0L && (now - lastExternalMediaActiveAtMs) <= 3_200L) {
            return true;
        }

        JarvisAccessibilityService acc = JarvisAccessibilityService.getInstance();
        String fgPkg = acc != null ? acc.getForegroundPackageName() : "";
        if (fgPkg != null && !fgPkg.isEmpty()) {
            String lowerPkg = fgPkg.toLowerCase(Locale.ROOT);
            if (DEDICATED_VIDEO_PLAYER_PACKAGES.contains(lowerPkg)
                    && lastExternalMediaActiveAtMs > 0L
                    && (now - lastExternalMediaActiveAtMs) <= 6_000L) {
                return true;
            }
            if (MEDIA_HEAVY_PACKAGES.contains(lowerPkg)
                    && lastExternalMediaActiveAtMs > 0L
                    && (now - lastExternalMediaActiveAtMs) <= 3_500L) {
                return true;
            }
        }

        return false;
    }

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

    private boolean selectAndDispatchBestMatch(
            ArrayList<String> matches,
            @Nullable float[] confidences
    ) {
        long now = System.currentTimeMillis();
        // Self-echo suppression: never re-dispatch JARVIS's own spoken reply
        if (assistantSpeaking || now <= suppressSelfEchoUntilMs) {
            return false;
        }

        boolean mediaActive = isUniversalMediaPlaybackActive();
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

            if (OPTIONAL_JARVIS_NAME_PATTERN.matcher(candidate).find()) {
                score += 0.22f;
            }
            if (ACTION_INTENT_PATTERN.matcher(candidate).find()) {
                score += 0.14f;
            }
            if (NOISE_FILLER_PATTERN.matcher(candidate).matches()) {
                score -= 0.45f;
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

        if (bestCandidate == null) return false;
        if (NOISE_FILLER_PATTERN.matcher(bestCandidate).matches()) return false;

        boolean hasNameAddress = OPTIONAL_JARVIS_NAME_PATTERN.matcher(bestCandidate).find();
        boolean hasActionIntent = ACTION_INTENT_PATTERN.matcher(bestCandidate).find();
        boolean hasQuestionIntent = DIRECT_SHORT_QUESTION_PATTERN.matcher(bestCandidate).find();
        boolean isAffirmativeOrCancel = AFFIRMATIVE_OR_CANCEL_PATTERN.matcher(bestCandidate).matches();
        int wordCount = bestCandidate.split("\\s+").length;
        boolean withinRecentInteraction = now <= recentInteractionWindowUntilMs;

        // Ambient 1-token noise guard (quiet & media modes)
        if (!hasNameAddress && !hasActionIntent && !isAffirmativeOrCancel && wordCount <= 1) {
            if ((bestHasConfidence && bestConfidence < 0.55f) || (!bestHasConfidence && bestCandidate.length() <= 4)) {
                return false;
            }
        }

        // Strict Media-Dialogue / Lyric Filter when YouTube, Instagram Reels, WhatsApp Status,
        // JioHotstar, VLC, or other media is playing on the speaker without wake word.
        if (mediaActive && !hasNameAddress) {
            boolean allowFollowUpReply = withinRecentInteraction && isAffirmativeOrCancel;
            if (!allowFollowUpReply && MEDIA_PHRASE_FALSE_POSITIVE_PATTERN.matcher(bestCandidate).find()) {
                return false;
            }

            boolean hasStrongCue = STRONG_DEVICE_INTENT_PATTERN.matcher(bestCandidate).find();
            boolean startsCommand = ENGLISH_IMPERATIVE_LEAD_PATTERN.matcher(bestCandidate).find();
            boolean acceptedMediaCommand = hasStrongCue
                || (hasActionIntent && wordCount <= 5)
                || (startsCommand && wordCount <= 8);

            if (!acceptedMediaCommand && !allowFollowUpReply) {
                // Allow only concise, high-confidence direct questions while filtering long video dialogue
                boolean clearShortQuestion = hasQuestionIntent
                    && wordCount >= 2
                    && wordCount <= 8
                    && (!bestHasConfidence || bestConfidence >= 0.76f);
                if (!clearShortQuestion) {
                    return false;
                }
            }

            // Long multi-clause chatter from a movie/podcast (> 14 words) without "Jarvis" is speaker dialogue
            if (wordCount > 14) {
                return false;
            }

            // Prevent single-word lyrics ("stop", "play", "open", "back") at weak confidence from triggering
            if (wordCount == 1 && !allowFollowUpReply) {
                if (!bestHasConfidence || bestConfidence < 0.68f) {
                    return false;
                }
            }
        }

        boolean topDisagreement = false;
        if (secondCandidate != null) {
            double sim = computeTokenJaccard(bestCandidate, secondCandidate);
            if (bestHasConfidence && bestConfidence < 0.70f && secondConfidence > 0.35f && sim < 0.25) {
                topDisagreement = true;
            } else if (!bestHasConfidence && sim < 0.20 && !hasNameAddress && !hasActionIntent && !isAffirmativeOrCancel) {
                topDisagreement = true;
            }
        }

        boolean isLowConfidence = topDisagreement
            || (bestHasConfidence && bestConfidence < (mediaActive ? 0.66f : 0.60f))
            || (mediaActive && !hasActionIntent && !hasNameAddress && !isAffirmativeOrCancel && wordCount <= 2);

        return handleRecognizedTranscript(bestCandidate, bestConfidence, bestHasConfidence, isLowConfidence, mediaActive);
    }

    private boolean handleRecognizedTranscript(
            String rawTranscript,
            float confidence,
            boolean hasExplicitConfidence,
            boolean isLowConfidence,
            boolean mediaActive
    ) {
        if (rawTranscript == null) return false;
        String cleaned = rawTranscript.trim();
        if (cleaned.isEmpty()) return false;

        long now = System.currentTimeMillis();
        // Always operate in all-time continuous mode (no wake word required).
        // Still strip optional "Hey Jarvis" / "Jarvis" prefix or suffix cleanly if spoken anywhere.
        boolean hadJarvisName = OPTIONAL_JARVIS_NAME_PATTERN.matcher(cleaned).find();
        String commandToDispatch = OPTIONAL_JARVIS_NAME_PATTERN
            .matcher(cleaned)
            .replaceAll(" ")
            .replaceAll("\\s+", " ")
            .replaceAll("^[\\s,.:;!?-]+|[\\s,.:;!?-]+$", "")
            .trim();

        if (hadJarvisName && commandToDispatch.length() < 2) {
            // User called "Jarvis" alone; keep window open silently without interrupting media
            recentInteractionWindowUntilMs = now + 15_000L;
            return true;
        }

        if (commandToDispatch.isEmpty()) return false;

        boolean commandHasIntent = ACTION_INTENT_PATTERN.matcher(commandToDispatch).find();
        boolean commandIsAffirmative = AFFIRMATIVE_OR_CANCEL_PATTERN.matcher(commandToDispatch).matches();
        boolean effectiveLowConfidence = isLowConfidence
            || (!commandHasIntent && !commandIsAffirmative && commandToDispatch.length() <= 4);

        if (mediaActive && !commandHasIntent && !commandIsAffirmative && !hadJarvisName) {
            // Double-check stripped trailing fragment isn't stray non-command noise
            if (commandToDispatch.split("\\s+").length <= 2) {
                return false;
            }
        }

        recentInteractionWindowUntilMs = now + 20_000L;
        updateNotification("Heard: " + commandToDispatch);
        CommandListener listener = commandListener;
        if (listener != null) {
            listener.onBackgroundCommand(
                commandToDispatch,
                cleaned,
                confidence,
                hasExplicitConfidence,
                effectiveLowConfidence,
                mediaActive
            );
            return true;
        }
        return false;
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
        abandonReplyDuckAudioFocus();
        stopNativeRecognizer();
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
        abandonReplyDuckAudioFocus();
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
                "JARVIS All-Time Voice Assistant",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps JARVIS All-Time Voice Listening active across all apps");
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
            .setContentTitle("J.A.R.V.I.S. All-Time Listening")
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
