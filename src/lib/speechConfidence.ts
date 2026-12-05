import { getLockedAssistantLanguage, type AssistantLanguage } from './assistantPersonality';

export interface SpeechAlternativeLike {
  transcript?: string;
  confidence?: number;
}

export interface SpeechResultLike {
  length: number;
  isFinal?: boolean;
  [index: number]: SpeechAlternativeLike | undefined;
}

export interface SpeechSelectionResult {
  transcript: string;
  confidence: number;
  hasExplicitConfidence: boolean;
  isLowConfidence: boolean;
  isLikelyNoisePhantom: boolean;
  hadAlternatives: boolean;
}

const PURE_FILLER_NOISE_RE = /^(?:uh+|um+|er+|err+|ah+|eh+|oh+|hm+|hmm+|mm+|shh+|tsk+|mhm+)$/i;

const MUSIC_LYRIC_NOISE_RE =
  /^(?:\[music\]|\(music\)|♪+|music|(?:(?:la+|na+|da+|oh+|ah+|mm+|hm+|yeah+|ooh+)\s+){1,8}(?:la+|na+|da+|oh+|ah+|mm+|hm+|yeah+|ooh+))$/i;

// Strong, unambiguous device/app/imperative keywords (English assistant/OS + Hinglish Roman/Devanagari + Benglish/Bengali)
const STRONG_DEVICE_INTENT_RE =
  /(?:\b(?:jarvis|jarvish|jarves|jarwis|whatsapp|instagram|insta|telegram|tele|youtube|yt|hotstar|jiohotstar|jiocinema|sonyliv|zee5|vlc|spotify|netflix|prime|mx\s*player|chrome|bgmi|flashlight|torch|brightness|battery|screenshot|bluetooth|wifi|dnd|timer|alarm|fullscreen|full\s*screen|subtitle|subtitles|captions|pip|scroll|swipe|unmute|rewind|replay|dubara|vc|video\s+call|reels|reel|kholo|khol|karo|kardo|bhejo|bhej|bajao|lagao|band|chalu|chalao|ghatao|badhao|dikhao|padho|sunao|dhundo|dabao|likho|roko|ruko|koro|kore\s+dao|agla|pichla|awaz|awaaz|tez|dheere|neeche|niche|upar|wapas|samay|mausam)\b|(?:^|[\s,.:;!?-])(?:खोलो|करो|कर\s*दो|भेजो|बजाओ|लगाओ|बंद|चालू|बोलो|बताओ|रोको|आवाज|वॉल्यूम|कॉल|वीडियो|व्हाट्सएप|यूट्यूब|इंस्टाग्राम|टेलीग्राम|टेलिग्राम|हॉटस्टार|जियोहॉटस्टार|वीएलसी|रील|रील्स|स्टेटस|अगला|पिछला|स्क्रॉल|स्किप|फॉरवर्ड|रिवाइंड|प्ले|पॉज|म्यूट|अनम्यूट|कम|ज्यादा|तेज|धीरे|बढ़ाओ|घटाओ|चलाओ|दिखाओ|सुनो|पढ़ो|मैसेज|सर्च|ढूंढो|टाइमर|अलार्म|टॉर्च|फ्लैशलाइट|ब्राइटनेस|बैटरी|स्क्रीनशॉट|कैमरा|बैक|होम|समय|मौसम|হ্যালো|কল|খোলো|করো|পাঠাও|থামাও|বাড়াও|কমাও|ভিডিও|হোয়াটসঅ্যাপ|ইনস্টাগ্রাম|টেলিগ্রাম|ইউটিউব|হটস্টার|রিল|স্ট্যাটাস|বন্ধ|চালু|পজ|প্লে|মিউট|ভলিউম|আওয়াজ|পরের|আগের|স্ক্রল|মেসেজ|সার্চ|সময়|আবহাওয়া|ফ্ল্যাশলাইট|টর্চ|ব্রাইটনেস|স্ক্রিনশট|ব্যাটারি)(?=$|[\s,.:;!?-]))/i;

// Broader action keywords for quiet-room/short-command detection (includes generic verbs like call/open/pause/back/like)
const COMMAND_COHERENCE_RE =
  /(?:\b(?:jarvis|jarvish|jarves|jarwis|call|phone|video|vc|whatsapp|instagram|insta|telegram|tele|sms|message|msg|reply|youtube|yt|hotstar|jiohotstar|jiocinema|sonyliv|zee5|vlc|spotify|netflix|prime|mx\s*player|status|reel|reels|story|stories|shorts|subtitle|subtitles|caption|captions|pip|speed|quality|aage|piche|peeche|alarm|timer|camera|photo|chrome|bgmi|settings|flashlight|torch|volume|awaz|awaaz|sound|tez|dheere|slow|fast|brightness|battery|screenshot|screen|open|close|play|pause|stop|resume|mute|unmute|next|previous|prev|agla|pichla|skip|forward|rewind|replay|dubara|repeat|like|unlike|share|save|search|find|dhundo|batao|send|set|turn|scroll|swipe|niche|neeche|upar|back|home|fullscreen|full\s*screen|exit|wapas|click|tap|dabao|type|likho|lock|unlock|dnd|wifi|bluetooth|music|song|gana|gaana|kholo|khol|karo|kardo|bhejo|bhej|bajao|lagao|band|chalu|chalao|ghatao|badhao|kam|zyada|jyada|dikhao|padho|sunao|suno|roko|ruko|time|samay|weather|mausam)\b|(?:^|[\s,.:;!?-])(?:खोलो|करो|कर\s*दो|भेजो|बजाओ|लगाओ|बंद|चालू|बोलो|बताओ|रोको|आवाज|वॉल्यूम|कॉल|वीडियो|व्हाट्सएप|यूट्यूब|इंस्टाग्राम|टेलीग्राम|टेलिग्राम|हॉटस्टार|जियोहॉटस्टार|वीएलसी|रील|रील्स|स्टेटस|अगला|पिछला|स्क्रॉल|स्किप|फॉरवर्ड|रिवाइंड|प्ले|पॉज|म्यूट|अनम्यूट|कम|ज्यादा|तेज|धीरे|बढ़ाओ|घटाओ|चलाओ|दिखाओ|सुनो|पढ़ो|मैसेज|सर्च|ढूंढो|टाइमर|अलार्म|टॉर्च|फ्लैशलाइट|ब्राइटनेस|बैटरी|स्क्रीनशॉट|कैमरा|बैक|होम|समय|मौसम|হ্যালো|কল|খোলো|করো|পাঠাও|থামাও|বাড়াও|কমাও|ভিডিও|হোয়াটসঅ্যাপ|ইনস্টাগ্রাম|টেলিগ্রাম|ইউটিউব|হটস্টার|রিল|স্ট্যাটাস|বন্ধ|চালু|পজ|প্লে|মিউট|ভলিউম|আওয়াজ|পরের|আগের|স্ক্রল|মেসেজ|সার্চ|সময়|আবহাওয়া|ফ্ল্যাশলাইট|টর্চ|ব্রাইটনেস|স্ক্রিনশট|ব্যাটারি)(?=$|[\s,.:;!?-]))/i;

// Leading English imperative patterns so clear multi-word English commands still execute during video playback
const ENGLISH_IMPERATIVE_LEAD_RE =
  /^(?:please\s+)?(?:open|close|play|pause|stop|mute|unmute|call|video\s+call|message|text|send|set|turn\s+(?:on|off|up|down)|increase|decrease|lower|raise|skip|forward|rewind|replay|scroll|swipe|go\s+back|navigate\s+back|lock|unlock|take\s+a?\s*screenshot|check\s+(?:my\s+)?battery)\b/i;

// Common YouTube/Reels/movie phrases that look superficially like short command words
const MEDIA_PHRASE_FALSE_POSITIVE_RE =
  /\b(?:welcome\s+back|come\s+back|call\s+me|subscribe\s+(?:to|now)|like\s+(?:and|&)\s+(?:share|subscribe|comment)|thank\s+you\s+for\s+watching)\b/i;

const DIRECT_SHORT_QUESTION_RE =
  /(?:^(?:what|who|when|where|why|how|which|tell\s+me|kya|kaise|kaun|kab|kaha|kitna|kitne|batao|bata|bolo|ki\s+korbo|kothay|kemon)\b|(?:^|\s)(?:क्या|कैसे|कौन|कब|कहां|कहाँ|कितना|कितने|बताओ|की|কি|কেমন|কখন|কোথায়|কত|বলো)(?=$|\s))/i;

const NEGATIVE_CANCEL_RE =
  /(?:^(?:no|nope|nah|cancel|stop|abort|don't|dont|never\s*mind|leave\s+it|nahi|nai|naa|mat\s+karo|mat\s+band\s+karo|rehne\s+do|chhod\s+do|ruko|thak|bondho\s+koro\s+na|lagbe\s+na|না|থাক|নাহ|नहीं|मत\s+करो|रहने\s+दो)[\s.!?,]*$|\b(?:no\s+don't|nahi\s+karna|mat\s+karo|rehne\s+do|cancel\s+karo|cancel\s+it|don't\s+close|do\s+not\s+close|don't\s+clear)\b)/i;

const AFFIRMATIVE_CONFIRM_RE =
  /^(?:please\s+)?(?:yes|yeah|yep|yup|sure|confirm|confirmed|go\s+ahead|proceed|do\s+it|ok|okay|alright|haan|haa|ha|han|ji|hanji|haan\s+ji|bilkul|theek\s+hai|thik\s+hai|kar\s+do|kardo|karo|band\s+kar\s+do|band\s+karo|clear\s+kar\s+do|clear\s+karo|close\s+kar\s+do|close\s+karo|bhej\s+do|bhejo|call\s+karo|chalao|hyan|ha\s+koro|koro|kore\s+dao|bondho\s+koro|bondho\s+kore\s+dao|thik\s+ache|হ্যাঁ|হ্যাঁ\s+করো|করে\s+দাও|বন্ধ\s+করো|हाँ|हां|जी|हाँ\s+जी|ठीक\s+है|कर\s+दो|बंद\s+कर\s+दो|क्लियर\s+कर\s+दो|भेज\s+दो)[\s.!?,]*$/i;

const AFFIRMATIVE_INLINE_RE =
  /(?:\b(?:yes|yeah|yep|confirm|go\s+ahead|proceed|haan|hanji|bilkul|kardo|kar\s+do|band\s+kar\s+do|clear\s+kar\s+do|close\s+kar\s+do|bhej\s+do|hyan|kore\s+dao|bondho\s+koro|bondho\s+kore\s+dao)\b|(?:^|[\s,.:;!?-])(?:হ্যাঁ|বন্ধ\s+করো|हाँ|हां|कर\s+दो|बंद\s+कर\s+दो)(?=$|[\s,.:;!?-]))/i;

// Wake phrase matcher supporting English, Hinglish Roman, Hindi Devanagari, and Bengali script (plus common far-field variants)
export const WAKE_PHRASE_MULTILINGUAL_RE =
  /(?:\b(?:hey\s+jarvis|hi\s+jarvis|hello\s+jarvis|ok(?:ay)?\s+jarvis|yo\s+jarvis|oye\s+jarvis|suno\s+jarvis|hey\s+javis|hey\s+jarwis|jarvis|jarvish|jarves|jarvice|jarwis|javis)\b|(?:^|[\s,.:;!?-])(?:हे\s+जार्विस|हाय\s+जार्विस|सुनो\s+जार्विस|ओए\s+जार्विस|जार्विस|जार्विश|जर्विस|হে\s+জার্ভিস|হাই\s+জার্ভিস|জার্ভিস)(?=$|[\s,.:;!?-]))[\s,.:;!?-]*(.*)/i;

const SENSITIVE_VOICE_ACTION_TOOLS = new Set([
  'make_call',
  'whatsapp_video_call',
  'send_whatsapp',
  'send_instagram',
  'send_telegram',
  'send_sms',
  'set_alarm',
  'set_timer_alarm',
  'open_android_app',
  'close_android_app',
  'clear_recent_apps',
  'open_url',
  'search_youtube',
  'open_pc_app',
  'close_pc_app',
  'mouse_control',
  'type_text',
  'press_hotkey',
  'file_operation',
  'system_control',
  'run_custom_script',
  'create_contact',
  'delete_contact',
  'android_system_control',
  'android_ui_automation',
]);

const READ_ONLY_ANDROID_SYSTEM_COMMANDS = new Set([
  'battery_status',
  'device_info',
  'flashlight_status',
  'volume_status',
  'brightness_status',
]);

export function getSpeechRecognitionLocale(lang?: AssistantLanguage | null): string {
  const effective = lang ?? getLockedAssistantLanguage();
  switch (effective) {
    case 'english':
      return 'en-IN';
    case 'benglish':
      return 'bn-IN';
    case 'hinglish':
    default:
      return 'hi-IN';
  }
}

function countMeaningfulChars(text: string): number {
  const matches = text.match(/[a-zA-Z0-9\u0900-\u097F\u0980-\u09FF]/g);
  return matches ? matches.length : 0;
}

function tokenJaccardSimilarity(a: string, b: string): number {
  const tokA = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const tokB = new Set(b.toLowerCase().split(/\s+/).filter(Boolean));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let intersect = 0;
  for (const t of tokA) {
    if (tokB.has(t)) intersect += 1;
  }
  const union = tokA.size + tokB.size - intersect;
  return union > 0 ? intersect / union : 0;
}

/**
 * Evaluates up to N=5 SpeechRecognition alternatives and picks the most coherent vocal command
 * while flagging low-confidence fragments and ambient-noise phantom bursts.
 */
export function selectBestSpeechTranscript(
  result: SpeechResultLike | SpeechAlternativeLike[] | null | undefined,
  options?: {
    wakeRegex?: RegExp;
    maxCandidates?: number;
  }
): SpeechSelectionResult {
  if (!result || typeof result.length !== 'number' || result.length <= 0) {
    return {
      transcript: '',
      confidence: 0,
      hasExplicitConfidence: false,
      isLowConfidence: false,
      isLikelyNoisePhantom: true,
      hadAlternatives: false,
    };
  }

  const limit = Math.min(options?.maxCandidates ?? 5, result.length);
  const candidates: Array<{ transcript: string; confidence: number; hasExplicit: boolean; score: number }> = [];

  for (let i = 0; i < limit; i++) {
    const alt = Array.isArray(result) ? result[i] : result[i];
    const transcript = (alt?.transcript || '').replace(/\s+/g, ' ').trim();
    if (!transcript) continue;

    const rawConf = typeof alt?.confidence === 'number' && Number.isFinite(alt.confidence) ? alt.confidence : 0;
    const hasExplicit = rawConf > 0;
    // Some Android WebView recognizers emit 0 when omitting confidence rather than meaning 0% accuracy.
    const baseScore = hasExplicit ? rawConf : Math.max(0.46, 0.78 - i * 0.08);
    let score = baseScore;

    if (options?.wakeRegex && options.wakeRegex.test(transcript)) {
      score += 0.22;
    }
    if (COMMAND_COHERENCE_RE.test(transcript)) {
      score += 0.08;
    }
    const meaningfulLen = countMeaningfulChars(transcript);
    if (meaningfulLen < 2) {
      score -= 0.45;
    } else if (PURE_FILLER_NOISE_RE.test(transcript) || MUSIC_LYRIC_NOISE_RE.test(transcript)) {
      score -= 0.4;
    }

    candidates.push({
      transcript,
      confidence: hasExplicit ? rawConf : baseScore,
      hasExplicit,
      score,
    });
  }

  if (candidates.length === 0) {
    return {
      transcript: '',
      confidence: 0,
      hasExplicitConfidence: false,
      isLowConfidence: false,
      isLikelyNoisePhantom: true,
      hadAlternatives: false,
    };
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  const meaningfulLen = countMeaningfulChars(best.transcript);
  const hasWake = Boolean(options?.wakeRegex?.test(best.transcript) || WAKE_PHRASE_MULTILINGUAL_RE.test(best.transcript));
  const hasCoherentCommand = COMMAND_COHERENCE_RE.test(best.transcript);
  const isAffirmative = AFFIRMATIVE_CONFIRM_RE.test(best.transcript);

  // Check if top-2 alternatives strongly disagree with weak scores (acoustic ambiguity)
  let topDisagreement = false;
  if (candidates.length >= 2) {
    const second = candidates[1];
    const sim = tokenJaccardSimilarity(best.transcript, second.transcript);
    if (sim < 0.25 && best.hasExplicit && best.confidence < 0.70 && second.confidence > 0.35) {
      topDisagreement = true;
    } else if (!best.hasExplicit && sim < 0.20 && !hasWake && !hasCoherentCommand && !isAffirmative) {
      topDisagreement = true;
    }
  }

  const isMusicPhantom = MUSIC_LYRIC_NOISE_RE.test(best.transcript);
  const isFillerPhantom = PURE_FILLER_NOISE_RE.test(best.transcript) && (!best.hasExplicit || best.confidence < 0.72);
  const isTinyUnrecognized = best.hasExplicit && best.confidence < 0.32 && meaningfulLen < 5 && !hasWake && !hasCoherentCommand && !isAffirmative;

  const isLikelyNoisePhantom =
    meaningfulLen < 2 ||
    isMusicPhantom ||
    isFillerPhantom ||
    isTinyUnrecognized;

  const isLowConfidence =
    isLikelyNoisePhantom ||
    topDisagreement ||
    (best.hasExplicit && best.confidence < 0.62) ||
    (meaningfulLen <= 3 && !isAffirmative && !hasCoherentCommand);

  return {
    transcript: best.transcript,
    confidence: Number(best.confidence.toFixed(2)),
    hasExplicitConfidence: best.hasExplicit,
    isLowConfidence,
    isLikelyNoisePhantom,
    hadAlternatives: candidates.length > 1,
  };
}

export function isLikelyBackgroundMusicHallucination(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  return PURE_FILLER_NOISE_RE.test(cleaned) || MUSIC_LYRIC_NOISE_RE.test(cleaned);
}

export function isCoherentVoiceCommand(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  return COMMAND_COHERENCE_RE.test(cleaned) || WAKE_PHRASE_MULTILINGUAL_RE.test(cleaned);
}

/**
 * Wake-word-free universal background utterance gate:
 * - In quiet / normal rooms (`!mediaActive && !isHighNoise`), accepts commands, questions, and soft far-field speech.
 * - While YouTube, Instagram Reels, WhatsApp Status, JioHotstar, VLC, or other media is playing,
 *   filters out video dialogue, movie narration, and song lyrics while executing genuine user instructions.
 */
export function shouldAcceptBackgroundUtterance(
  text: string,
  options?: {
    mediaActive?: boolean;
    isHighNoise?: boolean;
    confidence?: number;
    hasExplicitConfidence?: boolean;
    isLowConfidence?: boolean;
    withinRecentInteraction?: boolean;
    rawTranscript?: string;
  }
): boolean {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || isLikelyBackgroundMusicHallucination(cleaned)) {
    return false;
  }

  const noisyOrMedia = Boolean(options?.mediaActive || options?.isHighNoise);
  const raw = (options?.rawTranscript || cleaned).trim();
  const hasExplicitJarvisName = WAKE_PHRASE_MULTILINGUAL_RE.test(raw);
  const words = cleaned.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasActionIntent = COMMAND_COHERENCE_RE.test(cleaned);
  const hasAffirmOrCancel =
    isAffirmativeConfirmationUtterance(cleaned) || NEGATIVE_CANCEL_RE.test(cleaned);

  if (!noisyOrMedia) {
    // In quiet rooms, remain ultra-responsive; drop only 1-char scraps or weak 1-word incoherent noise.
    if (countMeaningfulChars(cleaned) < 2) return false;
    if (
      wordCount <= 1 &&
      !hasExplicitJarvisName &&
      !hasActionIntent &&
      !hasAffirmOrCancel &&
      options?.hasExplicitConfidence &&
      (options.confidence ?? 1) < 0.52
    ) {
      return false;
    }
    return true;
  }

  // Always accept when user explicitly said JARVIS's name
  if (hasExplicitJarvisName) {
    return true;
  }

  // Accept short confirmations or cancellations right after JARVIS asked/spoke
  if (options?.withinRecentInteraction && hasAffirmOrCancel) {
    return true;
  }

  // Drop common YouTube/Reels/movie phrases ("welcome back", "like and share subscribe", "call me")
  if (MEDIA_PHRASE_FALSE_POSITIVE_RE.test(cleaned)) {
    return false;
  }

  // When speaker media is playing, drop monologues/dialogues (>14 words) lacking an explicit JARVIS prefix
  if (wordCount > 14) {
    return false;
  }

  const hasStrongDeviceCue = STRONG_DEVICE_INTENT_RE.test(cleaned);
  const startsWithCommandVerb = ENGLISH_IMPERATIVE_LEAD_RE.test(cleaned);

  // Require clear command intent (strong cue anywhere, concise <= 5w command, or leading English imperative <= 8w)
  // or a concise high-confidence direct question
  const acceptedMediaCommand =
    hasStrongDeviceCue ||
    (hasActionIntent && wordCount <= 5) ||
    (startsWithCommandVerb && wordCount <= 8);

  if (!acceptedMediaCommand) {
    const isShortDirectQuestion =
      DIRECT_SHORT_QUESTION_RE.test(cleaned) &&
      wordCount >= 2 &&
      wordCount <= 8 &&
      (!options?.hasExplicitConfidence || (options.confidence ?? 0) >= 0.76);
    if (!isShortDirectQuestion) {
      return false;
    }
  }

  // Prevent single stray lyric words ("stop", "play", "open", "back") at weak confidence from firing
  if (wordCount === 1) {
    const confOk = Boolean(options?.hasExplicitConfidence && (options.confidence ?? 0) >= 0.68);
    if (!confOk) {
      return false;
    }
  }

  return true;
}

export function isSensitiveVoiceToolCall(
  toolName: string,
  args?: Record<string, unknown>
): boolean {
  if (!SENSITIVE_VOICE_ACTION_TOOLS.has(toolName)) {
    return false;
  }
  if (toolName === 'android_system_control') {
    const cmd = String(args?.command || '').trim().toLowerCase();
    if (READ_ONLY_ANDROID_SYSTEM_COMMANDS.has(cmd)) return false;
  }
  if (toolName === 'android_ui_automation') {
    const action = String(args?.action || '').trim().toLowerCase();
    if (action === 'inspect_screen') return false;
  }
  if (toolName === 'file_operation') {
    const op = String(args?.operation || args?.action || '').trim().toLowerCase();
    if (op === 'list' || op === 'read' || op === 'exists' || op === 'search') return false;
  }
  return true;
}

export function isNegativeCancelUtterance(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  return NEGATIVE_CANCEL_RE.test(cleaned);
}

export function isAffirmativeConfirmationUtterance(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  if (NEGATIVE_CANCEL_RE.test(cleaned)) return false;
  return AFFIRMATIVE_CONFIRM_RE.test(cleaned) || (cleaned.length <= 56 && AFFIRMATIVE_INLINE_RE.test(cleaned));
}

export interface MandatoryAppCloseCheck {
  required: boolean;
  actionKey: string;
  displayTarget: string;
  isClearAll: boolean;
}

/**
 * Identifies any tool call that closes an app or clears recent/background apps so
 * BOTH Live/Background Voice (strictly spoken confirmation, zero UI buttons) and
 * Chat (inline Confirm button) enforce explicit confirmation every single time.
 */
export function isMandatoryAppCloseToolCall(
  toolName: string,
  args?: Record<string, unknown>
): MandatoryAppCloseCheck {
  if (toolName === 'clear_recent_apps') {
    return {
      required: true,
      actionKey: 'clear_recent_apps',
      displayTarget: 'all other recent apps',
      isClearAll: true,
    };
  }
  if (toolName === 'close_android_app' || toolName === 'close_pc_app') {
    const rawTarget = String(
      args?.app_name || args?.appName || args?.app || args?.packageName || args?.package_name || 'that app'
    ).trim();
    const normKey = rawTarget.toLowerCase().replace(/\s+/g, ' ');
    return {
      required: true,
      actionKey: `${toolName}:${normKey}`,
      displayTarget: rawTarget || 'that app',
      isClearAll: false,
    };
  }
  if (toolName === 'android_ui_automation') {
    const act = String(args?.action || args?.command || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (act === 'clear_recent_apps' || act === 'clear_all_apps') {
      return {
        required: true,
        actionKey: 'clear_recent_apps',
        displayTarget: 'all other recent apps',
        isClearAll: true,
      };
    }
    if (act === 'close_app' || act === 'close_recent_app') {
      const rawTarget = String(args?.target || args?.app || args?.text || 'that app').trim();
      return {
        required: true,
        actionKey: `close_android_app:${rawTarget.toLowerCase().replace(/\s+/g, ' ')}`,
        displayTarget: rawTarget || 'that app',
        isClearAll: false,
      };
    }
  }
  return { required: false, actionKey: '', displayTarget: '', isClearAll: false };
}

export function formatAcousticVerifyTag(
  userText: string,
  meta?: {
    confidence?: number;
    hasExplicitConfidence?: boolean;
    snrDb?: number;
    isHighNoise?: boolean;
  }
): string {
  const details: string[] = [];
  if (meta?.isHighNoise) {
    details.push(
      typeof meta.snrDb === 'number'
        ? `heavy background noise (SNR ${meta.snrDb} dB)`
        : 'heavy background noise'
    );
  }
  if (meta?.hasExplicitConfidence && typeof meta.confidence === 'number') {
    details.push(`recognizer confidence ${Math.round(meta.confidence * 100)}%`);
  } else {
    details.push('unclear/ambiguous audio fragment');
  }
  return `[ACOUSTIC_VERIFY_REQUIRED: ${details.join(', ')}. If this requests a phone call, WhatsApp/Instagram/SMS message, alarm, app launch, or device/PC action, ask 1 brief confirmation sentence in your active locked language first instead of executing blindly.]\n${userText}`;
}
