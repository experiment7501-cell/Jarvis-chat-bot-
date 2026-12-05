/**
 * Indic ASR Script (Devanagari Hindi & Bengali Unicode) -> Natural Romanized Hinglish / Benglish
 *
 * SpeechRecognition engines (`hi-IN`, `bn-IN`) emit Devanagari (`हिंदी`) for Hindi speech and
 * Bengali Unicode (`বাংলা`) for Bengali speech. For JARVIS Chat dictation & live voice transcripts,
 * this converter transforms:
 *   - Devanagari spans (\u0900-\u097F) -> clean, natural Hinglish (Roman script)
 *   - Bengali spans (\u0980-\u09FF)    -> clean, natural Benglish (Roman script)
 *   - English / Latin / Numbers          -> preserved accurately (plus English-in-Indic restoration)
 */

const HAS_INDIC_RE = /[\u0900-\u097F\u0980-\u09FF]/;
const DEVANAGARI_WORD_RE = /[\u0900-\u097F]+/g;
const BENGALI_WORD_RE = /[\u0980-\u09FF]+/g;

/**
 * Unicode NFC leaves Hindi/Bengali nukta characters (क़ ख़ ग़ ज़ ड़ ढ़ फ़ य़, ড় ঢ় য়)
 * decomposed due to Unicode's Composition Exclusion Table. Explicitly recompose them
 * so both lexicons and G2P rules treat them identically in NFC and NFD inputs.
 */
function normalizeIndicPrecomposed(text: string): string {
  return text
    .normalize('NFC')
    .replace(/\u0915\u093C/g, '\u0958')
    .replace(/\u0916\u093C/g, '\u0959')
    .replace(/\u0917\u093C/g, '\u095A')
    .replace(/\u091C\u093C/g, '\u095B')
    .replace(/\u0921\u093C/g, '\u095C')
    .replace(/\u0922\u093C/g, '\u095D')
    .replace(/\u092B\u093C/g, '\u095E')
    .replace(/\u092F\u093C/g, '\u095F')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/\u09AF\u09BC/g, '\u09DF');
}

// English words & app names frequently written in Devanagari by Google `hi-IN` ASR
const DEVANAGARI_TO_ROMAN_LEXICON: Record<string, string> = {
  // Apps, brands & JARVIS entities
  'व्हाट्सएप': 'WhatsApp',
  'व्हाट्सऐप': 'WhatsApp',
  'वॉट्सएप': 'WhatsApp',
  'वॉट्सऐप': 'WhatsApp',
  'वाट्सएप': 'WhatsApp',
  'यूट्यूब': 'YouTube',
  'इंस्टाग्राम': 'Instagram',
  'इंस्टा': 'Insta',
  'गूगल': 'Google',
  'क्रोम': 'Chrome',
  'स्पॉटिफाई': 'Spotify',
  'स्पॉटीफाई': 'Spotify',
  'टेलीग्राम': 'Telegram',
  'जीमेल': 'Gmail',
  'नेटफ्लिक्स': 'Netflix',
  'हॉटस्टार': 'Hotstar',
  'जियोहॉटस्टार': 'JioHotstar',
  'जियोसिनेमा': 'JioCinema',
  'जियो': 'Jio',
  'जार्विस': 'Jarvis',
  'जार्विश': 'Jarvis',
  'जर्विस': 'Jarvis',
  'जेमिनी': 'Gemini',
  'एंड्रॉयड': 'Android',
  'एंड्रॉइड': 'Android',
  'विंडोज': 'Windows',
  'विंडोज़': 'Windows',
  'पाइपर': 'Piper',
  'बीजीएमआई': 'BGMI',

  // Common English device, UI & conversational words in Devanagari ASR
  'मैसेज': 'message',
  'मैसेजेस': 'messages',
  'कॉल': 'call',
  'वीडियो': 'video',
  'ऑडियो': 'audio',
  'वॉइस': 'voice',
  'वॉयस': 'voice',
  'नोट': 'note',
  'नोट्स': 'notes',
  'चैट': 'chat',
  'मोड': 'mode',
  'माइक': 'mic',
  'माइक्रोफोन': 'microphone',
  'स्पीकर': 'speaker',
  'कैमरा': 'camera',
  'फोटो': 'photo',
  'फ़ोटो': 'photo',
  'इमेज': 'image',
  'स्क्रीन': 'screen',
  'स्क्रीनशॉट': 'screenshot',
  'फ्लैशलाइट': 'flashlight',
  'फ़्लैशलाइट': 'flashlight',
  'टॉर्च': 'torch',
  'ब्राइटनेस': 'brightness',
  'वॉल्यूम': 'volume',
  'बैटरी': 'battery',
  'चार्जिंग': 'charging',
  'चार्जर': 'charger',
  'वाईफाई': 'Wi-Fi',
  'वाईफ़ाई': 'Wi-Fi',
  'ब्लूटूथ': 'Bluetooth',
  'हॉटस्पॉट': 'hotspot',
  'इंटरनेट': 'internet',
  'नेटवर्क': 'network',
  'टाइमर': 'timer',
  'अलार्म': 'alarm',
  'रिमाइंडर': 'reminder',
  'क्लॉक': 'clock',
  'कैलकुलेटर': 'calculator',
  'सेटिंग': 'setting',
  'सेटिंग्स': 'settings',
  'फोन': 'phone',
  'फ़ोन': 'phone',
  'मोबाइल': 'mobile',
  'लैपटॉप': 'laptop',
  'कंप्यूटर': 'computer',
  'डेस्कटॉप': 'desktop',
  'पीसी': 'PC',
  'टैबलेट': 'tablet',
  'ऐप': 'app',
  'एप': 'app',
  'ऐप्स': 'apps',
  'एप्स': 'apps',
  'बटन': 'button',
  'ऑप्शन': 'option',
  'सर्च': 'search',
  'ओपन': 'open',
  'क्लोज': 'close',
  'क्लोज़': 'close',
  'स्टार्ट': 'start',
  'स्टॉप': 'stop',
  'प्ले': 'play',
  'पॉज': 'pause',
  'पॉज़': 'pause',
  'स्किप': 'skip',
  'फॉरवर्ड': 'forward',
  'रिवाइंड': 'rewind',
  'नेक्स्ट': 'next',
  'प्रीवियस': 'previous',
  'बैक': 'back',
  'होम': 'home',
  'स्क्रॉल': 'scroll',
  'स्वाइप': 'swipe',
  'क्लिक': 'click',
  'टैप': 'tap',
  'टाइप': 'type',
  'कॉपी': 'copy',
  'पेस्ट': 'paste',
  'सेंड': 'send',
  'रिप्लाई': 'reply',
  'स्टेटस': 'status',
  'रील': 'reel',
  'रील्स': 'reels',
  'स्टोरी': 'story',
  'शॉर्ट्स': 'shorts',
  'प्रोफाइल': 'profile',
  'प्रोफ़ाइल': 'profile',
  'ऑन': 'on',
  'ऑफ': 'off',
  'ऑफ़': 'off',
  'अप': 'up',
  'डाउन': 'down',
  'फुल': 'full',
  'फ़ुल': 'full',
  'म्यूट': 'mute',
  'अनम्यूट': 'unmute',
  'लॉक': 'lock',
  'अनलॉक': 'unlock',
  'सेट': 'set',
  'चेंज': 'change',
  'स्विच': 'switch',
  'चेक': 'check',
  'अपडेट': 'update',
  'डाउनलोड': 'download',
  'अपलोड': 'upload',
  'डिलीट': 'delete',
  'सेव': 'save',
  'शेयर': 'share',
  'फाइल': 'file',
  'फ़ाइल': 'file',
  'फोल्डर': 'folder',
  'फ़ोल्डर': 'folder',
  'नंबर': 'number',
  'टेक्स्ट': 'text',
  'कोड': 'code',
  'एरर': 'error',
  'बग': 'bug',
  'फिक्स': 'fix',
  'टेस्ट': 'test',
  'परसेंट': 'percent',
  'डिग्री': 'degree',
  'मिनट': 'minute',
  'मिनट्स': 'minutes',
  'सेकंड': 'second',
  'सेकंड्स': 'seconds',
  'आवर': 'hour',
  'टाइम': 'time',
  'डेट': 'date',
  'वेदर': 'weather',
  'लोकेशन': 'location',
  'मैप': 'map',
  'म्यूजिक': 'music',
  'म्यूज़िक': 'music',
  'सॉन्ग': 'song',
  'न्यूज': 'news',
  'न्यूज़': 'news',
  'लाइव': 'live',
  'हेल्प': 'help',
  'सर': 'Sir',
  'बॉस': 'boss',
  'ओके': 'okay',
  'प्लीज': 'please',
  'प्लीज़': 'please',
  'सॉरी': 'sorry',
  'थैंक्स': 'thanks',
  'थैंक': 'thank',
  'यू': 'you',
  'हेलो': 'hello',
  'हैलो': 'hello',
  'हाय': 'hi',
  'हे': 'hey',
  'हिंदी': 'Hindi',
  'हिन्दी': 'Hindi',
  'इंग्लिश': 'English',
  'अंग्रेजी': 'English',
  'अंग्रेज़ी': 'English',
  'हिंग्लिश': 'Hinglish',
  'बंगाली': 'Bengali',
  'बांग्ला': 'Bangla',
  'बेंग्लिश': 'Benglish',
  'लैंग्वेज': 'language',
  'मेमोरी': 'memory',
  'सिस्टम': 'system',
  'साउंड': 'sound',
  'स्पीड': 'speed',
  'क्वालिटी': 'quality',
  'रीस्टार्ट': 'restart',
  'शटडाउन': 'shutdown',
  'प्रॉब्लम': 'problem',
  'सॉल्यूशन': 'solution',
  'स्मूथ': 'smooth',
  'फास्ट': 'fast',
  'फ़ास्ट': 'fast',
  'स्लो': 'slow',
  'नॉर्मल': 'normal',
  'परफेक्ट': 'perfect',
  'रेडी': 'ready',
  'कनेक्ट': 'connect',
  'डिसकनेक्ट': 'disconnect',
  'कंट्रोल': 'control',
  'लिंक': 'link',
  'पासवर्ड': 'password',
  'ईमेल': 'email',
  'सपोर्ट': 'support',
  'प्राइवेट': 'private',
  'पब्लिक': 'public',
  'ऑनलाइन': 'online',
  'ऑफलाइन': 'offline',
  'ऑफ़लाइन': 'offline',
  'ब्राउजर': 'browser',
  'ब्राउज़र': 'browser',
  'इंस्टॉल': 'install',
  'अनइंस्टॉल': 'uninstall',
  'बैकग्राउंड': 'background',
  'असिस्टेंट': 'assistant',
  'चार्ज': 'charge',
  'डन': 'done',
  'डेटा': 'data',
  'नेट': 'net',
  'ज़ूम': 'zoom',
  'जूम': 'zoom',
  'साफ': 'saaf',
  'साफ़': 'saaf',
  'सिंह': 'Singh',

  // Core Hindi high-frequency conversational vocabulary -> exact natural Hinglish
  'मैं': 'main',
  'में': 'mein',
  'मे': 'me',
  'नहीं': 'nahi',
  'नहिं': 'nahi',
  'हाँ': 'haan',
  'हां': 'haan',
  'हूँ': 'hoon',
  'हूं': 'hoon',
  'है': 'hai',
  'हैं': 'hain',
  'हो': 'ho',
  'था': 'tha',
  'थी': 'thi',
  'थे': 'the',
  'होगा': 'hoga',
  'होगी': 'hogi',
  'होंगे': 'honge',
  'हुआ': 'hua',
  'हुई': 'hui',
  'हुए': 'hue',
  'होता': 'hota',
  'होती': 'hoti',
  'होते': 'hote',
  'क्या': 'kya',
  'क्यों': 'kyun',
  'कैसे': 'kaise',
  'कैसा': 'kaisa',
  'कैसी': 'kaisi',
  'कहाँ': 'kahan',
  'कहां': 'kahan',
  'कब': 'kab',
  'कौन': 'kaun',
  'कितना': 'kitna',
  'कितनी': 'kitni',
  'कितने': 'kitne',
  'किसको': 'kisko',
  'किसका': 'kiska',
  'किसकी': 'kiski',
  'किसके': 'kiske',
  'किसी': 'kisi',
  'यहाँ': 'yahan',
  'यहां': 'yahan',
  'वहाँ': 'wahan',
  'वहां': 'wahan',
  'जहाँ': 'jahan',
  'जहां': 'jahan',
  'और': 'aur',
  'या': 'ya',
  'लेकिन': 'lekin',
  'मगर': 'magar',
  'क्योंकि': 'kyunki',
  'इसलिए': 'isliye',
  'अगर': 'agar',
  'जब': 'jab',
  'तब': 'tab',
  'अब': 'ab',
  'अभी': 'abhi',
  'फिर': 'phir',
  'भी': 'bhi',
  'ही': 'hi',
  'तो': 'toh',
  'पर': 'par',
  'पे': 'pe',
  'से': 'se',
  'को': 'ko',
  'का': 'ka',
  'की': 'ki',
  'के': 'ke',
  'ने': 'ne',
  'तक': 'tak',
  'लिए': 'liye',
  'साथ': 'saath',
  'बिना': 'bina',
  'बाद': 'baad',
  'पहले': 'pehle',
  'अंदर': 'andar',
  'बाहर': 'bahar',
  'ऊपर': 'upar',
  'नीचे': 'neeche',
  'आगे': 'aage',
  'पीछे': 'peeche',
  'पास': 'paas',
  'दूर': 'door',
  'मुझे': 'mujhe',
  'मुझको': 'mujhko',
  'मुझसे': 'mujhse',
  'मेरा': 'mera',
  'मेरी': 'meri',
  'मेरे': 'mere',
  'मैंने': 'maine',
  'हम': 'hum',
  'हमारा': 'humara',
  'हमारी': 'humari',
  'हमारे': 'humare',
  'हमें': 'humein',
  'हमको': 'humko',
  'आप': 'aap',
  'आपका': 'aapka',
  'आपकी': 'aapki',
  'आपके': 'aapke',
  'आपको': 'aapko',
  'आपसे': 'aapse',
  'तुम': 'tum',
  'तुम्हारा': 'tumhara',
  'तुम्हारी': 'tumhari',
  'तुम्हारे': 'tumhare',
  'तुम्हें': 'tumhe',
  'तुमको': 'tumko',
  'तू': 'tu',
  'तेरा': 'tera',
  'तेरी': 'teri',
  'तेरे': 'tere',
  'तुझे': 'tujhe',
  'वह': 'woh',
  'वो': 'woh',
  'यह': 'yeh',
  'ये': 'ye',
  'उस': 'us',
  'उसका': 'uska',
  'उसकी': 'uski',
  'उसके': 'uske',
  'उसको': 'usko',
  'उससे': 'usse',
  'उसमें': 'usmein',
  'इस': 'is',
  'इसका': 'iska',
  'इसकी': 'iski',
  'इसके': 'iske',
  'इसको': 'isko',
  'इससे': 'isse',
  'इसमें': 'ismein',
  'उनका': 'unka',
  'उनकी': 'unki',
  'उनके': 'unke',
  'उनको': 'unko',
  'कोई': 'koi',
  'कुछ': 'kuch',
  'सब': 'sab',
  'सभी': 'sabhi',
  'सबसे': 'sabse',
  'खुद': 'khud',
  'अपना': 'apna',
  'अपनी': 'apni',
  'अपने': 'apne',
  'कर': 'kar',
  'करो': 'karo',
  'करें': 'karein',
  'करना': 'karna',
  'करने': 'karne',
  'करके': 'karke',
  'करता': 'karta',
  'करती': 'karti',
  'करते': 'karte',
  'करूंगा': 'karunga',
  'करूँगा': 'karunga',
  'करूंगी': 'karungi',
  'करूँगी': 'karungi',
  'करेंगे': 'karenge',
  'करूं': 'karun',
  'करूँ': 'karun',
  'किया': 'kiya',
  'किए': 'kiye',
  'कीजिए': 'kijiye',
  'दीजिए': 'dijiye',
  'लीजिए': 'lijiye',
  'रहा': 'raha',
  'रही': 'rahi',
  'रहे': 'rahe',
  'जा': 'ja',
  'जाओ': 'jao',
  'जाना': 'jana',
  'जाने': 'jane',
  'जाता': 'jata',
  'जाती': 'jati',
  'जाते': 'jate',
  'जाऊंगा': 'jaunga',
  'जाऊँगा': 'jaunga',
  'जाएगा': 'jayega',
  'गया': 'gaya',
  'गई': 'gayi',
  'गए': 'gaye',
  'आ': 'aa',
  'आओ': 'aao',
  'आना': 'aana',
  'आने': 'aane',
  'आता': 'aata',
  'आया': 'aaya',
  'आई': 'aayi',
  'आए': 'aaye',
  'आइए': 'aaiye',
  'दो': 'do',
  'दे': 'de',
  'देना': 'dena',
  'देने': 'dene',
  'दिया': 'diya',
  'दी': 'di',
  'दिए': 'diye',
  'लो': 'lo',
  'ले': 'le',
  'लेना': 'lena',
  'लिया': 'liya',
  'ली': 'li',
  'बोलो': 'bolo',
  'बोल': 'bol',
  'बोलना': 'bolna',
  'बोला': 'bola',
  'बोलिए': 'boliye',
  'बताओ': 'batao',
  'बता': 'bata',
  'बताना': 'batana',
  'बताया': 'bataya',
  'बताइए': 'bataiye',
  'सुनो': 'suno',
  'सुन': 'sun',
  'सुनना': 'sunna',
  'सुनाओ': 'sunao',
  'सुनिए': 'suniye',
  'देखो': 'dekho',
  'देख': 'dekh',
  'देखना': 'dekhna',
  'देखा': 'dekha',
  'देखिए': 'dekhiye',
  'दिखाओ': 'dikhao',
  'दिखा': 'dikha',
  'समझ': 'samajh',
  'समझो': 'samjho',
  'समझाओ': 'samjhao',
  'समझना': 'samajhna',
  'सकता': 'sakta',
  'सकती': 'sakti',
  'सकते': 'sakte',
  'चाहिए': 'chahiye',
  'चाहता': 'chahta',
  'चाहती': 'chahti',
  'चाहते': 'chahte',
  'चलो': 'chalo',
  'चल': 'chal',
  'चलाओ': 'chalao',
  'चला': 'chala',
  'भेजो': 'bhejo',
  'भेज': 'bhej',
  'भेजना': 'bhejna',
  'भेजा': 'bheja',
  'खोलो': 'kholo',
  'खोल': 'khol',
  'खोलना': 'kholna',
  'खोला': 'khola',
  'बंद': 'band',
  'चालू': 'chalu',
  'बढ़ाओ': 'badhao',
  'घटाओ': 'ghatao',
  'कम': 'kam',
  'ज्यादा': 'zyada',
  'ज़्यादा': 'zyada',
  'तेज': 'tez',
  'तेज़': 'tez',
  'धीरे': 'dheere',
  'लिखो': 'likho',
  'लिख': 'likh',
  'लिखना': 'likhna',
  'लिखा': 'likha',
  'लिखकर': 'likhkar',
  'लिखके': 'likhke',
  'पढ़ो': 'padho',
  'पढ़': 'padh',
  'पढ़ना': 'padhna',
  'बनाओ': 'banao',
  'बना': 'bana',
  'बनाना': 'banana',
  'लगाओ': 'lagao',
  'लगा': 'laga',
  'बजाओ': 'bajao',
  'बजा': 'baja',
  'ढूंढो': 'dhundo',
  'ढूँढो': 'dhundo',
  'दबाओ': 'dabao',
  'रोको': 'roko',
  'रुको': 'ruko',
  'छोड़ो': 'chhodo',
  'रखो': 'rakho',
  'रख': 'rakh',
  'रखना': 'rakhna',
  'पता': 'pata',
  'मालूम': 'maloom',
  'सही': 'sahi',
  'गलत': 'galat',
  'ग़लत': 'galat',
  'ठीक': 'theek',
  'अच्छा': 'accha',
  'अच्छी': 'acchi',
  'अच्छे': 'acche',
  'बढ़िया': 'badhiya',
  'बहुत': 'bahut',
  'थोड़ा': 'thoda',
  'थोड़ी': 'thodi',
  'थोड़े': 'thode',
  'पूरा': 'poora',
  'पूरी': 'poori',
  'पूरे': 'poore',
  'बड़ा': 'bada',
  'बड़ी': 'badi',
  'बड़े': 'bade',
  'छोटा': 'chota',
  'छोटी': 'choti',
  'छोटे': 'chote',
  'नया': 'naya',
  'नई': 'nayi',
  'नए': 'naye',
  'पुराना': 'purana',
  'आज': 'aaj',
  'कल': 'kal',
  'परसों': 'parso',
  'सुबह': 'subah',
  'दोपहर': 'dopahar',
  'शाम': 'shaam',
  'रात': 'raat',
  'दिन': 'din',
  'समय': 'samay',
  'वक़्त': 'waqt',
  'वक्त': 'waqt',
  'मौसम': 'mausam',
  'गाना': 'gaana',
  'आवाज': 'awaaz',
  'आवाज़': 'awaaz',
  'घर': 'ghar',
  'दोस्त': 'dost',
  'नाम': 'naam',
  'याद': 'yaad',
  'काम': 'kaam',
  'बात': 'baat',
  'मदद': 'madad',
  'जल्दी': 'jaldi',
  'आसान': 'aasan',
  'मुश्किल': 'mushkil',
  'जरूरी': 'zaroori',
  'ज़रूरी': 'zaroori',
  'जरूर': 'zaroor',
  'ज़रूर': 'zaroor',
  'बिल्कुल': 'bilkul',
  'मतलब': 'matlab',
  'शायद': 'shayad',
  'सिर्फ': 'sirf',
  'सिर्फ़': 'sirf',
  'बस': 'bas',
  'मत': 'mat',
  'ना': 'na',
  'जी': 'ji',
  'भाई': 'bhai',
  'एक': 'ek',
  'तीन': 'teen',
  'चार': 'char',
  'पांच': 'paanch',
  'पाँच': 'paanch',
  'छह': 'cheh',
  'सात': 'saat',
  'आठ': 'aath',
  'नौ': 'nau',
  'दस': 'das',
  'सौ': 'sau',
  'हजार': 'hazaar',
  'हज़ार': 'hazaar',
  'लाख': 'lakh',
  'करोड़': 'crore',
};

// English words & app names frequently written in Bengali script by Google `bn-IN` ASR
// + high-frequency Bengali conversational words -> natural Benglish
const BENGALI_TO_ROMAN_LEXICON: Record<string, string> = {
  // Apps, brands & JARVIS entities
  'হোয়াটসঅ্যাপ': 'WhatsApp',
  'হোয়াটস্যাপ': 'WhatsApp',
  'ইউটিউব': 'YouTube',
  'ইনস্টাগ্রাম': 'Instagram',
  'ইনস্টা': 'Insta',
  'গুগল': 'Google',
  'ক্রোম': 'Chrome',
  'স্পটিফাই': 'Spotify',
  'টেলিগ্রাম': 'Telegram',
  'জিমেইল': 'Gmail',
  'নেটফ্লিক্স': 'Netflix',
  'হটস্টার': 'Hotstar',
  'জিওহটস্টার': 'JioHotstar',
  'জার্ভিস': 'Jarvis',
  'জারভিস': 'Jarvis',
  'জেমিনি': 'Gemini',
  'অ্যান্ড্রয়েড': 'Android',
  'এন্ড্রয়েড': 'Android',
  'উইন্ডোজ': 'Windows',

  // English loanwords in Bengali ASR
  'মেসেজ': 'message',
  'কল': 'call',
  'ভিডিও': 'video',
  'অডিও': 'audio',
  'ভয়েস': 'voice',
  'নোট': 'note',
  'চ্যাট': 'chat',
  'মোড': 'mode',
  'মাইক': 'mic',
  'স্পিকার': 'speaker',
  'ক্যামেরা': 'camera',
  'ফটো': 'photo',
  'স্ক্রিন': 'screen',
  'স্ক্রিনশট': 'screenshot',
  'ফ্ল্যাশলাইট': 'flashlight',
  'টর্চ': 'torch',
  'ব্রাইটনেস': 'brightness',
  'ভলিউম': 'volume',
  'ব্যাটারি': 'battery',
  'চার্জিং': 'charging',
  'ওয়াইফাই': 'Wi-Fi',
  'ব্লুটুথ': 'Bluetooth',
  'হটস্পট': 'hotspot',
  'ইন্টারনেট': 'internet',
  'নেটওয়ার্ক': 'network',
  'টাইমার': 'timer',
  'অ্যালার্ম': 'alarm',
  'রিমাইন্ডার': 'reminder',
  'ক্যালকুলেটর': 'calculator',
  'সেটিং': 'setting',
  'সেটিংস': 'settings',
  'ফোন': 'phone',
  'মোবাইল': 'mobile',
  'ল্যাপটপ': 'laptop',
  'কম্পিউটার': 'computer',
  'পিসি': 'PC',
  'অ্যাপ': 'app',
  'অ্যাপস': 'apps',
  'বাটন': 'button',
  'সার্চ': 'search',
  'ওপেন': 'open',
  'ক্লোজ': 'close',
  'স্টার্ট': 'start',
  'স্টপ': 'stop',
  'প্লে': 'play',
  'পজ': 'pause',
  'স্কিপ': 'skip',
  'নেক্সট': 'next',
  'ব্যাক': 'back',
  'হোম': 'home',
  'স্ক্রল': 'scroll',
  'ক্লিক': 'click',
  'ট্যাপ': 'tap',
  'টাইপ': 'type',
  'কপি': 'copy',
  'পেস্ট': 'paste',
  'সেন্ড': 'send',
  'রিপ্লাই': 'reply',
  'স্ট্যাটাস': 'status',
  'রিল': 'reel',
  'রিলস': 'reels',
  'স্টোরি': 'story',
  'প্রোফাইল': 'profile',
  'অন': 'on',
  'অফ': 'off',
  'আপ': 'up',
  'ডাউন': 'down',
  'মিউট': 'mute',
  'আনমিউট': 'unmute',
  'লক': 'lock',
  'আনলক': 'unlock',
  'সেট': 'set',
  'চেঞ্জ': 'change',
  'সুইচ': 'switch',
  'চেক': 'check',
  'আপডেট': 'update',
  'ডাউনলোড': 'download',
  'আপলোড': 'upload',
  'ডিলিট': 'delete',
  'সেভ': 'save',
  'শেয়ার': 'share',
  'ফাইল': 'file',
  'ফোল্ডার': 'folder',
  'নাম্বার': 'number',
  'নম্বর': 'number',
  'টেক্সট': 'text',
  'কোড': 'code',
  'এরর': 'error',
  'বাগ': 'bug',
  'ফিক্স': 'fix',
  'টেস্ট': 'test',
  'পার্সেন্ট': 'percent',
  'পারসেন্ট': 'percent',
  'মিনিট': 'minute',
  'সেকেন্ড': 'second',
  'টাইম': 'time',
  'ওয়েদার': 'weather',
  'লোকেশন': 'location',
  'ম্যাপ': 'map',
  'মিউজিক': 'music',
  'সং': 'song',
  'নিউজ': 'news',
  'লাইভ': 'live',
  'হেল্প': 'help',
  'স্যার': 'Sir',
  'বস': 'boss',
  'ওকে': 'okay',
  'প্লিজ': 'please',
  'সরি': 'sorry',
  'থ্যাংকস': 'thanks',
  'হ্যালো': 'hello',
  'হাই': 'hi',
  'হে': 'hey',
  'বাংলা': 'Bangla',
  'বাংলায়': 'Banglay',
  'বাংলাতে': 'Banglate',
  'বেঙ্গলি': 'Bengali',
  'বাঙালি': 'Bengali',
  'বেংলিশ': 'Benglish',
  'বেঙ্গলিশ': 'Benglish',
  'হিন্দি': 'Hindi',
  'হিংলিশ': 'Hinglish',
  'ইংলিশ': 'English',
  'ইংরেজি': 'English',
  'ইংরেজিতে': 'English e',
  'ল্যাঙ্গুয়েজ': 'language',
  'মেমোরি': 'memory',
  'সিস্টেম': 'system',
  'সাউন্ড': 'sound',
  'স্পিড': 'speed',
  'কোয়ালিটি': 'quality',
  'রিস্টার্ট': 'restart',
  'শাটডাউন': 'shutdown',
  'প্রবলেম': 'problem',
  'সলিউশন': 'solution',
  'স্মুথ': 'smooth',
  'ফাস্ট': 'fast',
  'স্লো': 'slow',
  'নরমাল': 'normal',
  'পারফেক্ট': 'perfect',
  'রেডি': 'ready',
  'কানেক্ট': 'connect',
  'কন্ট্রোল': 'control',
  'অনলাইন': 'online',
  'অফলাইন': 'offline',
  'ব্রাউজার': 'browser',
  'ইনস্টল': 'install',
  'আনইনস্টল': 'uninstall',
  'ব্যাকগ্রাউন্ড': 'background',
  'অ্যাসিস্ট্যান্ট': 'assistant',
  'চার্জ': 'charge',
  'ডান': 'done',
  'ডেটা': 'data',
  'নেট': 'net',

  // Core Bengali conversational words -> exact natural Benglish
  'আমি': 'ami',
  'আমার': 'amar',
  'আমাকে': 'amake',
  'আমাদের': 'amader',
  'আমরা': 'amra',
  'তুমি': 'tumi',
  'তোমার': 'tomar',
  'তোমাকে': 'tomake',
  'তোমাদের': 'tomader',
  'তোমরা': 'tomra',
  'আপনি': 'apni',
  'আপনার': 'apnar',
  'আপনাকে': 'apnake',
  'আপনাদের': 'apnader',
  'আপনারা': 'apnara',
  'তুই': 'tui',
  'তোর': 'tor',
  'তোকে': 'toke',
  'সে': 'she',
  'তার': 'tar',
  'তাকে': 'take',
  'ওরা': 'ora',
  'তারা': 'tara',
  'তাদের': 'tader',
  'এটা': 'eta',
  'ওটা': 'ota',
  'সেটা': 'sheta',
  'এগুলো': 'egulo',
  'ওগুলো': 'ogulo',
  'সেগুলো': 'shegulo',
  'এখন': 'ekhon',
  'এখনি': 'ekhoni',
  'এক্ষুনি': 'ekhuni',
  'এখনো': 'ekhono',
  'এখনও': 'ekhono',
  'তখন': 'tokhon',
  'কখন': 'kokhon',
  'কখনো': 'kokhono',
  'কখনও': 'kokhono',
  'কবে': 'kobe',
  'কেন': 'keno',
  'কোথায়': 'kothay',
  'কোথাও': 'kothao',
  'কথা': 'kotha',
  'কেমন': 'kemon',
  'কি': 'ki',
  'কী': 'ki',
  'কে': 'ke',
  'কার': 'kar',
  'কাকে': 'kake',
  'কত': 'koto',
  'কোন': 'kon',
  'কোনো': 'kono',
  'কিছু': 'kichu',
  'কিছুই': 'kichui',
  'সব': 'shob',
  'সবাই': 'sobai',
  'সবকিছু': 'sobkichu',
  'সবসময়': 'sobshomoy',
  'কেউ': 'keu',
  'আছে': 'ache',
  'আছেন': 'achen',
  'আছি': 'achi',
  'আছো': 'acho',
  'ছিল': 'chilo',
  'ছিলাম': 'chilam',
  'ছিলে': 'chile',
  'হবে': 'hobe',
  'হবেনা': 'hobe na',
  'হয়েছে': 'hoyeche',
  'হয়ে': 'hoye',
  'হয়': 'hoy',
  'হচ্ছে': 'hocche',
  'করছি': 'korchi',
  'করছো': 'korcho',
  'করছে': 'korche',
  'করছেন': 'korchen',
  'করেছি': 'korechi',
  'করেছো': 'korecho',
  'করেছে': 'koreche',
  'করেছেন': 'korechen',
  'করব': 'korbo',
  'করবো': 'korbo',
  'করবে': 'korbe',
  'করবেন': 'korben',
  'করো': 'koro',
  'কর': 'koro',
  'করুন': 'korun',
  'করে': 'kore',
  'করা': 'kora',
  'করতে': 'korte',
  'করলাম': 'korlam',
  'করলে': 'korle',
  'করলো': 'korlo',
  'পারব': 'parbo',
  'পারবো': 'parbo',
  'পারবে': 'parbe',
  'পারবেন': 'parben',
  'পারছি': 'parchi',
  'পারে': 'pare',
  'পারো': 'paro',
  'পারেন': 'paren',
  'পারলাম': 'parlam',
  'বলছি': 'bolchi',
  'বলছো': 'bolcho',
  'বলছে': 'bolche',
  'বলেছি': 'bolechi',
  'বলেছে': 'boleche',
  'বলব': 'bolbo',
  'বলবো': 'bolbo',
  'বলবে': 'bolbe',
  'বলবেন': 'bolben',
  'বলো': 'bolo',
  'বল': 'bolo',
  'বলুন': 'bolun',
  'বলতে': 'bolte',
  'বললাম': 'bollam',
  'বললো': 'bollo',
  'তারপর': 'tarpor',
  'তারপরে': 'tarpore',
  'এরপর': 'erpor',
  'ভালো': 'bhalo',
  'ভাল': 'bhalo',
  'খারাপ': 'kharap',
  'দারুণ': 'darun',
  'অসাধারণ': 'osadharon',
  'খুব': 'khub',
  'অনেক': 'onek',
  'একটু': 'ektu',
  'একটা': 'ekta',
  'একটি': 'ekti',
  'দুটো': 'duto',
  'তিনটে': 'tinte',
  'শুধু': 'shudhu',
  'কিন্তু': 'kintu',
  'তবে': 'tobe',
  'তাই': 'tai',
  'তাহলে': 'tahole',
  'আর': 'aar',
  'না': 'na',
  'নয়': 'noy',
  'নাই': 'nai',
  'হয়তো': 'hoyto',
  'নিশ্চয়': 'nishchoy',
  'অবশ্যই': 'obosshoi',
  'থাক': 'thak',
  'থাকো': 'thako',
  'থাকবে': 'thakbe',
  'থাকবো': 'thakbo',
  'থাকে': 'thake',
  'থাকুন': 'thakun',
  'থেকে': 'theke',
  'যাব': 'jabo',
  'যাবো': 'jabo',
  'যাবে': 'jabe',
  'যাচ্ছি': 'jacchi',
  'যাচ্ছে': 'jacche',
  'যাচ্ছো': 'jaccho',
  'গেছি': 'gechi',
  'গেছে': 'geche',
  'গেল': 'gelo',
  'গেলো': 'gelo',
  'যেতে': 'jete',
  'যাও': 'jao',
  'আসছি': 'ashchi',
  'এসেছি': 'eshechi',
  'এসেছে': 'esheche',
  'আসব': 'ashbo',
  'আসবো': 'ashbo',
  'আসবে': 'ashbe',
  'আসো': 'asho',
  'আসুন': 'asun',
  'আসতে': 'ashte',
  'দেখি': 'dekhi',
  'দেখছি': 'dekhchi',
  'দেখেছি': 'dekhechi',
  'দেখব': 'dekhbo',
  'দেখবো': 'dekhbo',
  'দেখো': 'dekho',
  'দেখুন': 'dekhun',
  'দেখতে': 'dekhte',
  'দেখাও': 'dekhao',
  'শুনছি': 'shunchi',
  'শুনেছি': 'shunechi',
  'শোনো': 'shono',
  'শোন': 'shono',
  'শুনুন': 'shunun',
  'শুনতে': 'shunte',
  'জানি': 'jani',
  'জানো': 'jano',
  'জানেন': 'janen',
  'জানতে': 'jante',
  'জানাও': 'janao',
  'জানিয়েছি': 'janiyechi',
  'বুঝেছি': 'bujhechi',
  'বুঝছি': 'bujhchi',
  'বুঝলাম': 'bujhlam',
  'বুঝতে': 'bujhte',
  'লাগবে': 'lagbe',
  'লাগছে': 'lagche',
  'লাগে': 'lage',
  'দরকার': 'dorkar',
  'প্রয়োজন': 'proyojon',
  'সময়': 'shomoy',
  'সকাল': 'shokal',
  'দুপুর': 'dupur',
  'বিকেল': 'bikel',
  'সন্ধ্যা': 'shondha',
  'রাত': 'raat',
  'দিন': 'din',
  'আজ': 'aaj',
  'আজকে': 'aajke',
  'কাল': 'kaal',
  'কালকে': 'kalke',
  'পরশু': 'porshu',
  'এখানে': 'ekhane',
  'ওখানে': 'okhane',
  'সেখানে': 'shekhane',
  'দিচ্ছে': 'dicche',
  'দিচ্ছি': 'dicchi',
  'দিয়েছি': 'diyechi',
  'দিয়েছে': 'diyeche',
  'দিয়ে': 'diye',
  'দাও': 'dao',
  'দেব': 'debo',
  'দেবো': 'debo',
  'দেবে': 'debe',
  'দিতে': 'dite',
  'নিচ্ছি': 'nicchi',
  'নিয়েছি': 'niyechi',
  'নিয়েছে': 'niyeche',
  'নিয়ে': 'niye',
  'নাও': 'nao',
  'নেব': 'nebo',
  'নেবো': 'nebo',
  'নেবে': 'nebe',
  'নিতে': 'nite',
  'চলো': 'cholo',
  'চল': 'cholo',
  'চলছে': 'cholche',
  'চলবে': 'cholbe',
  'বন্ধ': 'bondho',
  'খোলো': 'kholo',
  'খুলো': 'kholo',
  'খোল': 'kholo',
  'খুলুন': 'khulun',
  'খুলে': 'khule',
  'খুলেছি': 'khulechi',
  'খুলছি': 'khulchi',
  'খুলতে': 'khulte',
  'পাঠিয়েছি': 'pathiyechi',
  'পাঠাচ্ছি': 'pathacchi',
  'পাঠাও': 'pathao',
  'পাঠাতে': 'pathate',
  'দাদা': 'dada',
  'দিদি': 'didi',
  'বন্ধু': 'bondhu',
  'বাড়ি': 'bari',
  'কাজ': 'kaaj',
  'গান': 'gaan',
  'চালাও': 'chalao',
  'কমিয়ে': 'komiye',
  'বাড়িয়ে': 'bariye',
  'খাবার': 'khabar',
  'জল': 'jol',
  'ধন্যবাদ': 'dhonnobad',
  'নমস্কার': 'nomoshkar',
  'হ্যাঁ': 'haan',
  'যদি': 'jodi',
  'যখন': 'jokhon',
  'মানে': 'maane',
  'ব্যাপার': 'byapar',
  'এবং': 'ebong',
  'অথবা': 'othoba',
  'সেই': 'shei',
  'এই': 'ei',
  'ওই': 'oi',
  'একদম': 'ekdom',
  'প্রথম': 'prothom',
  'শেষ': 'shesh',
  'নতুন': 'notun',
  'পুরনো': 'purono',
  'পুরোনো': 'purono',
  'বড়': 'boro',
  'ছোট': 'choto',
  'সুন্দর': 'sundor',
  'আসলে': 'asole',
  'তাড়াতাড়ি': 'taratari',
  'আস্তে': 'aaste',
  'চিন্তা': 'chinta',
  'সমস্যা': 'somoshya',
  'সমাধান': 'shomadhan',
  'উত্তর': 'uttor',
  'প্রশ্ন': 'proshno',
  'সত্যি': 'sotti',
  'ভাবছি': 'bhabchi',
  'ভেবেছি': 'bhebechi',
  'মনে': 'mone',
  'জন্য': 'jonno',
  'সাথে': 'sathe',
  'মধ্যে': 'moddhe',
  'উপরে': 'upore',
  'নিচে': 'niche',
  'সামনে': 'samne',
  'পিছনে': 'pichone',
  'পাশে': 'pashe',
  'ভিতরে': 'bhitore',
  'বাইরে': 'baire',
  'ধরে': 'dhore',
  'কাছে': 'kache',
  'দূরে': 'dure',
  'লিখতে': 'likhte',
  'পড়তে': 'porte',
  'বানাতে': 'banate',
  'রাখতে': 'rakhte',
  'চেষ্টা': 'chesta',
  'সহজ': 'sohoj',
  'কঠিন': 'kothin',
  'বেশি': 'beshi',
  'কম': 'kom',
  'আরও': 'aro',
  'আরো': 'aro',
  'আগে': 'aage',
  'পরে': 'pore',
  'আবার': 'abar',
  'একবার': 'ekbar',
  'গুলো': 'gulo',
  'গুলি': 'guli',
  'টা': 'ta',
  'টি': 'ti',
  'তে': 'te',
  'এর': 'er',
  'বাড়াও': 'barao',
  'কমাও': 'komao',
  'থামাও': 'thamao',
  'চালু': 'chalu',
  'আওয়াজ': 'aowaj',
  'আবহাওয়া': 'abohaowa',
  'এক': 'ek',
  'দুই': 'dui',
  'তিন': 'tin',
  'চার': 'char',
  'পাঁচ': 'paanch',
  'ছয়': 'choy',
  'সাত': 'saat',
  'আট': 'aat',
  'দশ': 'dosh',
  'আজকের': 'aajker',
  'কালকের': 'kalker',
  'সবচেয়ে': 'sobcheye',
  'সবচেয়ে': 'sobcheye',
  'পড়েছে': 'poreche',
  'পড়েছি': 'porechi',
  'পড়েছিল': 'porechilo',
  'পড়ে': 'pore',
  'হয়েছিল': 'hoyechilo',
  'করেছিল': 'korechilo',
  'দিয়েছিল': 'diyechilo',
  'নিয়েছিল': 'niyechilo',
  'বলেছিল': 'bolechilo',
  'বাড়ী': 'bari',
  'জুম': 'zoom',
  'স্বাগতম': 'shagotom',
};

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  क: 'k', '\u0959': 'kh', ख: 'kh', '\u095A': 'g', ग: 'g', घ: 'gh', ङ: 'ng',
  च: 'ch', छ: 'chh', '\u095B': 'z', ज: 'j', झ: 'jh', ञ: 'ny',
  ट: 't', ठ: 'th', '\u095C': 'd', ड: 'd', '\u095D': 'dh', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', '\u095E': 'f', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  '\u095F': 'y', य: 'y', र: 'r', ल: 'l', व: 'w',
  श: 'sh', ष: 'sh', स: 's', ह: 'h',
  '\u0958': 'q', ळ: 'l',
};

const DEVANAGARI_INDEPENDENT_VOWELS: Record<string, string> = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri',
  ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e',
};

const DEVANAGARI_MATRAS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const BENGALI_CONSONANTS: Record<string, string> = {
  ক: 'k', খ: 'kh', গ: 'g', ঘ: 'gh', ঙ: 'ng',
  চ: 'ch', ছ: 'chh', জ: 'j', ঝ: 'jh', ঞ: 'ny',
  ট: 't', ঠ: 'th', ড: 'd', ঢ: 'dh', ণ: 'n',
  ত: 't', থ: 'th', দ: 'd', ধ: 'dh', ন: 'n',
  প: 'p', ফ: 'f', ব: 'b', ভ: 'bh', ম: 'm',
  য: 'j', র: 'r', ল: 'l',
  শ: 'sh', ষ: 'sh', স: 's', হ: 'h',
  '\u09DC': 'r', '\u09DD': 'rh', '\u09DF': 'y', ৎ: 't',
};

const BENGALI_INDEPENDENT_VOWELS: Record<string, string> = {
  অ: 'o', আ: 'a', ই: 'i', ঈ: 'i', উ: 'u', ঊ: 'u', ঋ: 'ri',
  এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou',
};

const BENGALI_MATRAS: Record<string, string> = {
  'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri',
  'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou',
};

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

interface Akshara {
  onset: string;
  isIndependentVowel: boolean;
  isCluster: boolean;
  explicitVowel: string | null;
  nasal: '' | 'n' | 'm' | 'ng';
  hasVisarga: boolean;
  rawEndsWithTrStyle: boolean;
}

const WORD_ROMAN_CACHE = new Map<string, string>();
const WORD_ROMAN_CACHE_MAX = 2048;

function cacheWord(key: string, val: string): string {
  if (WORD_ROMAN_CACHE.size >= WORD_ROMAN_CACHE_MAX) {
    const firstKey = WORD_ROMAN_CACHE.keys().next().value;
    if (firstKey !== undefined) WORD_ROMAN_CACHE.delete(firstKey);
  }
  WORD_ROMAN_CACHE.set(key, val);
  return val;
}

const NORM_DEVANAGARI_LEXICON = new Map<string, string>(
  Object.entries(DEVANAGARI_TO_ROMAN_LEXICON).map(([k, v]) => [normalizeIndicPrecomposed(k), v])
);

const NORM_BENGALI_LEXICON = new Map<string, string>(
  Object.entries(BENGALI_TO_ROMAN_LEXICON).map(([k, v]) => [normalizeIndicPrecomposed(k), v])
);

function transliterateDevanagariWord(rawWord: string): string {
  const word = normalizeIndicPrecomposed(rawWord);
  const lexHit = NORM_DEVANAGARI_LEXICON.get(word);
  if (lexHit !== undefined) {
    return lexHit;
  }
  const cacheKey = `hi:${word}`;
  const cached = WORD_ROMAN_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;

  // Handle pure Devanagari numerals
  if (/^[०-९]+$/.test(word)) {
    const digits = word
      .split('')
      .map((ch) => DEVANAGARI_DIGITS[ch] ?? '')
      .join('');
    return cacheWord(cacheKey, digits);
  }

  const syllables: Akshara[] = [];
  let i = 0;

  while (i < word.length) {
    const ch = word[i];
    if (DEVANAGARI_DIGITS[ch]) {
      syllables.push({
        onset: DEVANAGARI_DIGITS[ch],
        isIndependentVowel: true,
        isCluster: false,
        explicitVowel: '',
        nasal: '',
        hasVisarga: false,
        rawEndsWithTrStyle: false,
      });
      i += 1;
      continue;
    }

    if (DEVANAGARI_INDEPENDENT_VOWELS[ch]) {
      let vowel = DEVANAGARI_INDEPENDENT_VOWELS[ch];
      i += 1;
      let nasal: '' | 'n' | 'm' | 'ng' = '';
      while (i < word.length && (word[i] === 'ं' || word[i] === 'ँ' || word[i] === 'ः')) {
        if (word[i] === 'ं' || word[i] === 'ँ') nasal = 'n';
        i += 1;
      }
      // Initial आ before single consonant + matra or end ("आप" -> "aap", "आज" -> "aaj", "आओ" -> "aao")
      // vs medial/multi-syllable ("आदित्य" -> "aaditya", "आवाज" -> "aawaaz")
      syllables.push({
        onset: '',
        isIndependentVowel: true,
        isCluster: false,
        explicitVowel: vowel,
        nasal,
        hasVisarga: false,
        rawEndsWithTrStyle: false,
      });
      continue;
    }

    if (DEVANAGARI_CONSONANTS[ch]) {
      let onset = '';
      let isCluster = false;
      let rawEndsWithTrStyle = false;

      while (i < word.length && DEVANAGARI_CONSONANTS[word[i]]) {
        const curr = word[i];
        const next = word[i + 1];
        // Special conjuncts
        if (curr === 'क' && next === '्' && word[i + 2] === 'ष') {
          onset += 'ksh';
          isCluster = true;
          i += 3;
        } else if (curr === 'ज' && next === '्' && word[i + 2] === 'ञ') {
          onset += 'gy';
          isCluster = true;
          i += 3;
        } else if (curr === 'श' && next === '्' && word[i + 2] === 'र') {
          onset += 'shr';
          isCluster = true;
          rawEndsWithTrStyle = true;
          i += 3;
        } else if (curr === 'त' && next === '्' && word[i + 2] === 'र') {
          onset += 'tr';
          isCluster = true;
          rawEndsWithTrStyle = true;
          i += 3;
        } else {
          // Word-initial or post-consonant व is naturally 'v'/'w'; use 'v' before 'i/e', 'w' elsewhere
          onset += DEVANAGARI_CONSONANTS[curr];
          i += 1;
        }

        if (word[i] === '्') {
          isCluster = true;
          i += 1;
          if (!DEVANAGARI_CONSONANTS[word[i]]) {
            // Trailing virama (explicit halant)
            syllables.push({
              onset,
              isIndependentVowel: false,
              isCluster,
              explicitVowel: '',
              nasal: '',
              hasVisarga: false,
              rawEndsWithTrStyle: false,
            });
            onset = '';
            break;
          }
          // Continue accumulating cluster
        } else {
          break;
        }
      }

      if (!onset) continue;

      let explicitVowel: string | null = null;
      if (i < word.length && DEVANAGARI_MATRAS[word[i]]) {
        explicitVowel = DEVANAGARI_MATRAS[word[i]];
        i += 1;
      }

      let nasal: '' | 'n' | 'm' | 'ng' = '';
      let hasVisarga = false;
      while (i < word.length && (word[i] === 'ं' || word[i] === 'ँ' || word[i] === 'ः')) {
        if (word[i] === 'ं' || word[i] === 'ँ') {
          const nextChar = word[i + 1];
          nasal =
            nextChar && 'पफफ़बभम'.includes(nextChar)
              ? 'm'
              : 'n';
        } else if (word[i] === 'ः') {
          hasVisarga = true;
        }
        i += 1;
      }

      syllables.push({
        onset,
        isIndependentVowel: false,
        isCluster,
        explicitVowel,
        nasal,
        hasVisarga,
        rawEndsWithTrStyle,
      });
      continue;
    }

    // Skip stray combining marks
    i += 1;
  }

  // Apply right-to-left Hindi schwa deletion
  const vowels: string[] = syllables.map((s) => (s.explicitVowel !== null ? s.explicitVowel : 'a'));
  const n = syllables.length;

  for (let idx = n - 1; idx >= 0; idx -= 1) {
    const s = syllables[idx];
    if (s.explicitVowel !== null || s.isIndependentVowel) continue;

    if (idx === n - 1) {
      // Final syllable: keep 'a' only for single-consonant words or -tr/-shr clusters
      if (n === 1 || s.rawEndsWithTrStyle) {
        vowels[idx] = 'a';
      } else if (s.nasal) {
        vowels[idx] = 'a';
      } else {
        vowels[idx] = '';
      }
      continue;
    }

    // Medial syllable (`0 < idx < n - 1`): drop schwa if followed by a syllable WITH a vowel
    // and preceded by a non-cluster syllable that kept its vowel (Ohala's Law)
    if (idx > 0) {
      const nextHasVowel = vowels[idx + 1] !== '';
      const prevNotCluster = !syllables[idx - 1].isCluster;
      if (nextHasVowel && prevNotCluster && !s.isCluster && !s.nasal) {
        vowels[idx] = '';
      }
    }
  }

  let out = '';
  for (let idx = 0; idx < n; idx += 1) {
    const s = syllables[idx];
    let onset = s.onset;
    // Cleaner Hinglish 'v' before i/e/ri (e.g. विकास -> vikas, विवेक -> vivek) vs 'w' elsewhere
    if (onset === 'w' && (vowels[idx].startsWith('i') || vowels[idx].startsWith('e'))) {
      onset = 'v';
    }
    out += onset + vowels[idx] + s.nasal + (s.hasVisarga ? 'h' : '');
  }

  return cacheWord(cacheKey, out);
}

const BENGALI_SUFFIXES: ReadonlyArray<{ suffix: string; roman: string }> = [
  { suffix: 'গুলো', roman: ' gulo' },
  { suffix: 'গুলি', roman: ' guli' },
  { suffix: 'টা', roman: ' ta' },
  { suffix: 'টি', roman: ' ti' },
  { suffix: 'তে', roman: ' te' },
  { suffix: 'কে', roman: ' ke' },
  { suffix: 'ের', roman: ' er' },
  { suffix: 'র', roman: ' r' },
  { suffix: 'ে', roman: ' e' },
  { suffix: '\u09DF', roman: ' y' },
];

function transliterateBengaliWord(rawWord: string): string {
  const word = normalizeIndicPrecomposed(rawWord);
  const lexHit = NORM_BENGALI_LEXICON.get(word);
  if (lexHit !== undefined) {
    return lexHit;
  }

  // Handle inflected English loanwords or known Bengali stems (e.g., "হোয়াটসঅ্যাপে" -> "WhatsApp e")
  for (const { suffix, roman } of BENGALI_SUFFIXES) {
    if (word.length > suffix.length + 1 && word.endsWith(suffix)) {
      const stem = word.slice(0, -suffix.length);
      const stemHit = NORM_BENGALI_LEXICON.get(stem);
      if (stemHit !== undefined) {
        return `${stemHit}${roman}`;
      }
    }
  }

  const cacheKey = `bn:${word}`;
  const cached = WORD_ROMAN_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;

  if (/^[০-৯]+$/.test(word)) {
    const digits = word
      .split('')
      .map((ch) => BENGALI_DIGITS[ch] ?? '')
      .join('');
    return cacheWord(cacheKey, digits);
  }

  const syllables: Akshara[] = [];
  let i = 0;

  while (i < word.length) {
    const ch = word[i];
    if (BENGALI_DIGITS[ch]) {
      syllables.push({
        onset: BENGALI_DIGITS[ch],
        isIndependentVowel: true,
        isCluster: false,
        explicitVowel: '',
        nasal: '',
        hasVisarga: false,
        rawEndsWithTrStyle: false,
      });
      i += 1;
      continue;
    }

    // Special Bengali "অ্যা" -> "a" ("অ্যাপ", "অ্যান্ড্রয়েড")
    if (ch === 'অ' && word.slice(i, i + 4) === 'অ্যা') {
      i += 4;
      let nasal: '' | 'n' | 'm' | 'ng' = '';
      if (word[i] === 'ং' || word[i] === 'ঁ') {
        nasal = word[i] === 'ং' ? 'ng' : 'n';
        i += 1;
      }
      syllables.push({
        onset: '',
        isIndependentVowel: true,
        isCluster: false,
        explicitVowel: 'a',
        nasal,
        hasVisarga: false,
        rawEndsWithTrStyle: false,
      });
      continue;
    }

    if (BENGALI_INDEPENDENT_VOWELS[ch]) {
      const vowel = BENGALI_INDEPENDENT_VOWELS[ch];
      i += 1;
      let nasal: '' | 'n' | 'm' | 'ng' = '';
      while (i < word.length && (word[i] === 'ং' || word[i] === 'ঁ' || word[i] === 'ঃ')) {
        if (word[i] === 'ং') nasal = 'ng';
        else if (word[i] === 'ঁ') nasal = 'n';
        i += 1;
      }
      syllables.push({
        onset: '',
        isIndependentVowel: true,
        isCluster: false,
        explicitVowel: vowel,
        nasal,
        hasVisarga: false,
        rawEndsWithTrStyle: false,
      });
      continue;
    }

    if (BENGALI_CONSONANTS[ch]) {
      let onset = '';
      let isCluster = false;
      let rawEndsWithTrStyle = false;
      let yaPhalaWithAa = false;

      while (i < word.length && BENGALI_CONSONANTS[word[i]]) {
        const curr = word[i];
        const next = word[i + 1];

        if (curr === 'ক' && next === '্' && word[i + 2] === 'ষ') {
          onset += onset === '' && i === 0 ? 'kh' : 'kkh';
          isCluster = true;
          i += 3;
        } else if (curr === 'জ' && next === '্' && word[i + 2] === 'ঞ') {
          onset += 'gy';
          isCluster = true;
          i += 3;
        } else if (curr === 'ৎ') {
          syllables.push({
            onset: 't',
            isIndependentVowel: false,
            isCluster: false,
            explicitVowel: '',
            nasal: '',
            hasVisarga: false,
            rawEndsWithTrStyle: false,
          });
          i += 1;
          onset = '';
          break;
        } else {
          if (curr === 'ত' && next === '্' && word[i + 2] === 'র') {
            rawEndsWithTrStyle = true;
          }
          onset += BENGALI_CONSONANTS[curr];
          i += 1;
        }

        if (word[i] === '্') {
          // Ya-phala: C + ্ + য (+ optional া)
          if (word[i + 1] === 'য') {
            i += 2;
            if (word[i] === 'া') {
              yaPhalaWithAa = true;
              i += 1;
            } else {
              // e.g. ধন্যবাদ (dhonnobad), জন্য (jonno): doubles medial consonant
              if (syllables.length > 0 && onset.length === 1) {
                onset = onset + onset;
              }
            }
            isCluster = true;
            break;
          }
          // Ba-phala: word-initial স্ব -> sh ("স্বাগত"->"shagoto"), medial C+্ব -> doubled ("বিশ্ব"->"bissho")
          if (word[i + 1] === 'ব') {
            if (syllables.length === 0) {
              if (curr === 'স') onset = 'sh';
            } else if (onset.length === 1) {
              onset = onset + onset;
            }
            isCluster = true;
            i += 2;
            break;
          }
          isCluster = true;
          i += 1;
          if (!BENGALI_CONSONANTS[word[i]]) {
            syllables.push({
              onset,
              isIndependentVowel: false,
              isCluster,
              explicitVowel: '',
              nasal: '',
              hasVisarga: false,
              rawEndsWithTrStyle: false,
            });
            onset = '';
            break;
          }
        } else {
          break;
        }
      }

      if (!onset) continue;

      let explicitVowel: string | null = null;
      if (yaPhalaWithAa) {
        explicitVowel = 'a';
      } else if (i < word.length && BENGALI_MATRAS[word[i]]) {
        explicitVowel = BENGALI_MATRAS[word[i]];
        i += 1;
      }

      let nasal: '' | 'n' | 'm' | 'ng' = '';
      let hasVisarga = false;
      while (i < word.length && (word[i] === 'ং' || word[i] === 'ঁ' || word[i] === 'ঃ')) {
        if (word[i] === 'ং') nasal = 'ng';
        else if (word[i] === 'ঁ') nasal = '';
        else if (word[i] === 'ঃ') hasVisarga = true;
        i += 1;
      }

      syllables.push({
        onset,
        isIndependentVowel: false,
        isCluster,
        explicitVowel,
        nasal,
        hasVisarga,
        rawEndsWithTrStyle,
      });
      continue;
    }

    i += 1;
  }

  // Bengali inherent vowel is 'o' with right-to-left schwa deletion
  const vowels: string[] = syllables.map((s) => (s.explicitVowel !== null ? s.explicitVowel : 'o'));
  const n = syllables.length;

  for (let idx = n - 1; idx >= 0; idx -= 1) {
    const s = syllables[idx];
    if (s.explicitVowel !== null || s.isIndependentVowel) continue;

    if (idx === n - 1) {
      if (n === 1 || s.isCluster || s.rawEndsWithTrStyle || s.nasal) {
        vowels[idx] = 'o';
      } else {
        vowels[idx] = '';
      }
      continue;
    }

    if (idx > 0) {
      const nextHasVowel = vowels[idx + 1] !== '';
      const prevNotCluster = !syllables[idx - 1].isCluster;
      if (nextHasVowel && prevNotCluster && !s.isCluster && !s.nasal) {
        vowels[idx] = '';
      }
    }
  }

  let out = '';
  for (let idx = 0; idx < n; idx += 1) {
    const s = syllables[idx];
    out += s.onset + vowels[idx] + s.nasal + (s.hasVisarga ? 'h' : '');
  }

  return cacheWord(cacheKey, out);
}

/**
 * Converts any Devanagari (`\u0900-\u097F`) or Bengali (`\u0980-\u09FF`) words inside
 * a SpeechRecognition transcript into natural Romanized Hinglish or Benglish while leaving
 * English/Latin words, numbers, and punctuation intact.
 */
export function transliterateIndicTranscriptToRoman(text: string): string {
  if (!text) return '';
  if (!HAS_INDIC_RE.test(text)) {
    return text.replace(/\s+/g, ' ').trim();
  }

  let out = normalizeIndicPrecomposed(text);
  out = out.replace(DEVANAGARI_WORD_RE, (w) => transliterateDevanagariWord(w));
  out = out.replace(BENGALI_WORD_RE, (w) => transliterateBengaliWord(w));

  // Replace Indic danda punctuation cleanly
  out = out
    .replace(/[।॥]/g, '.')
    .replace(/\s+([,?!.])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  // Capitalize first letter smoothly if lowercase Latin starts the utterance
  if (/^[a-z]/.test(out)) {
    out = out[0].toUpperCase() + out.slice(1);
  }

  return out;
}
