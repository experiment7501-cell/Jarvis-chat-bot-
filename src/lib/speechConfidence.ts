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

// High-signal action verbs / command nouns across English, Hinglish/Hindi, and Benglish/Bengali
const COMMAND_COHERENCE_RE =
  /(?:\b(?:jarvis|jarvish|jarves|call|phone|video|vc|whatsapp|instagram|insta|sms|message|msg|alarm|timer|youtube|spotify|camera|chrome|bgmi|settings|flashlight|torch|volume|brightness|battery|screenshot|open|close|play|pause|stop|resume|mute|unmute|next|previous|search|send|set|turn|scroll|swipe|back|home|click|tap|lock|dnd|music|song|gana|gaana|kholo|khol|karo|kardo|bhejo|bhej|bajao|lagao|band|chalu|dikhao|padho|sunao|roko|ruko)\b|(?:^|[\s,.:;!?-])(?:खोलो|करो|भेजो|बजाओ|लगाओ|बंद|चालू|হ্যালো|কল|খোলো|করো|পাঠাও)(?=$|[\s,.:;!?-]))/i;

const AFFIRMATIVE_CONFIRM_RE =
  /^(?:please\s+)?(?:yes|yeah|yep|yup|sure|confirm|confirmed|go\s+ahead|proceed|do\s+it|ok|okay|alright|haan|haa|ha|han|ji|hanji|haan\s+ji|bilkul|theek\s+hai|thik\s+hai|kar\s+do|kardo|karo|bhej\s+do|bhejo|call\s+karo|chalao|hyan|ha\s+koro|koro|kore\s+dao|thik\s+ache|হ্যাঁ|হ্যাঁ\s+করো|করে\s+দাও|हाँ|हां|जी|हाँ\s+जी|ठीक\s+है|कर\s+दो|भेज\s+दो)[\s.!?,]*$/i;

const AFFIRMATIVE_INLINE_RE =
  /(?:\b(?:yes|yeah|yep|confirm|go\s+ahead|proceed|haan|hanji|bilkul|kardo|kar\s+do|bhej\s+do|hyan|kore\s+dao)\b|(?:^|[\s,.:;!?-])(?:হ্যাঁ|हाँ|हां|कर\s+दो)(?=$|[\s,.:;!?-]))/i;

// Wake phrase matcher supporting English, Hinglish Roman, Hindi Devanagari, and Bengali script (plus common far-field variants)
export const WAKE_PHRASE_MULTILINGUAL_RE =
  /(?:\b(?:hey\s+jarvis|hi\s+jarvis|hello\s+jarvis|ok(?:ay)?\s+jarvis|yo\s+jarvis|oye\s+jarvis|suno\s+jarvis|hey\s+javis|hey\s+jarwis|jarvis|jarvish|jarves|jarvice|jarwis|javis)\b|(?:^|[\s,.:;!?-])(?:हे\s+जार्विस|हाय\s+जार्विस|सुनो\s+जार्विस|ओए\s+जार्विस|जार्विस|जार्विश|जर्विस|হে\s+জার্ভিস|হাই\s+জার্ভিস|জার্ভিস)(?=$|[\s,.:;!?-]))[\s,.:;!?-]*(.*)/i;

const SENSITIVE_VOICE_ACTION_TOOLS = new Set([
  'make_call',
  'whatsapp_video_call',
  'send_whatsapp',
  'send_instagram',
  'send_sms',
  'set_alarm',
  'set_timer_alarm',
  'open_android_app',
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

export function isAffirmativeConfirmationUtterance(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  return AFFIRMATIVE_CONFIRM_RE.test(cleaned) || (cleaned.length <= 48 && AFFIRMATIVE_INLINE_RE.test(cleaned));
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
