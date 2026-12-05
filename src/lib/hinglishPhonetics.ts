/**
 * Hinglish & English-to-Devanagari Phonetic Processor + Hindi VITS IPA Sanitizer
 *
 * Why this is critical for `hi_IN-pratham-medium` (Offline Piper TTS):
 * 1. `hi_IN-pratham-medium.onnx` was trained exclusively on Devanagari Hindi (`espeak -l hi`).
 * 2. If any Latin characters (`[a-zA-Z]`) remain in the input string, `espeak -l hi` switches
 *    mid-sentence to British English `(en)` mode, inserting voice-switch glitches and pronouncing
 *    Hindi words with English rules ("main" -> "मेन", "hai" -> "हाई", "kar" -> "कार").
 * 3. By converting all Romanized Hinglish, English vocabulary, acronyms, and numbers into
 *    phonetic Devanagari script before passing to `piper_phonemize -l hi`, the VITS model stays
 *    100% in native Hindi phonetics and speaks the entire reply fluently without stutters.
 */

const ACRONYM_DEVANAGARI_MAP: Record<string, string> = {
  ai: 'ए आई',
  os: 'ओ एस',
  pc: 'पी सी',
  cpu: 'सी पी यू',
  gpu: 'जी पी यू',
  ram: 'रैम',
  rom: 'रोम',
  usb: 'यू एस बी',
  pdf: 'पी डी एफ़',
  url: 'यू आर एल',
  api: 'ए पी आई',
  ui: 'यू आई',
  ux: 'यू एक्स',
  apk: 'ए पी के',
  pwa: 'पी डब्ल्यू ए',
  tts: 'टी टी एस',
  stt: 'एस टी टी',
  mcp: 'एम सी पी',
  gps: 'जी पी एस',
  sms: 'एस एम एस',
  wifi: 'वाईफ़ाई',
  ip: 'आई पी',
  id: 'आई डी',
  tv: 'टी वी',
  ac: 'ए सी',
  ok: 'ओके',
  am: 'ए एम',
  pm: 'पी एम',
  gb: 'जी बी',
  mb: 'एम बी',
  kb: 'के बी',
  tb: 'टी बी',
  hz: 'हर्ट्ज़',
  ms: 'मिलीसेकंड',
  vs: 'वर्सेस',
};

const HINGLISH_DEVANAGARI_LEXICON: Record<string, string> = {
  // Core greetings & persona
  namaste: 'नमस्ते',
  namaskar: 'नमस्कार',
  pranam: 'प्रणाम',
  salaam: 'सलाम',
  aadab: 'आदाब',
  sir: 'सर',
  ji: 'जी',
  sahab: 'साहब',
  boss: 'बॉस',
  jarvis: 'जार्विस',
  hello: 'हेलो',
  hii: 'हाय',
  hey: 'हे',
  welcome: 'वेलकम',
  shukriya: 'शुक्रिया',
  dhanyawad: 'धन्यवाद',
  dhanyavad: 'धन्यवाद',
  thanks: 'थैंक्स',
  thank: 'थैंक',
  you: 'यू',
  please: 'प्लीज़',
  sorry: 'सॉरी',
  excuse: 'एक्सक्यूज़',
  me: 'मी',

  // Pronouns & possessives
  main: 'मैं',
  mai: 'मैं',
  mein: 'में',
  hum: 'हम',
  ham: 'हम',
  humara: 'हमारा',
  hamara: 'हमारा',
  humari: 'हमारी',
  hamari: 'हमारी',
  humare: 'हमारे',
  hamare: 'हमारे',
  humein: 'हमें',
  hamein: 'हमें',
  humko: 'हमको',
  aap: 'आप',
  aapka: 'आपका',
  aapki: 'आपकी',
  aapke: 'आपके',
  aapko: 'आपको',
  aapse: 'आपसे',
  tum: 'तुम',
  tumhara: 'तुम्हारा',
  tumhari: 'तुम्हारी',
  tumhare: 'तुम्हारे',
  tumko: 'तुमको',
  tumhe: 'तुम्हें',
  tu: 'तू',
  tera: 'तेरा',
  teri: 'तेरी',
  tere: 'तेरे',
  tujhe: 'तुझे',
  mera: 'मेरा',
  meri: 'मेरी',
  mere: 'मेरे',
  mujhe: 'मुझे',
  mujhko: 'मुझको',
  mujhse: 'मुझसे',
  apna: 'अपना',
  apni: 'अपनी',
  apne: 'अपने',
  yah: 'यह',
  yeh: 'यह',
  ye: 'ये',
  wah: 'वह',
  woh: 'वो',
  wo: 'वो',
  is: 'इस',
  iska: 'इसका',
  iski: 'इसकी',
  iske: 'इसके',
  isko: 'इसको',
  isse: 'इससे',
  isme: 'इसमें',
  ismein: 'इसमें',
  in: 'इन',
  inka: 'इनका',
  inki: 'इनकी',
  inke: 'इनके',
  inko: 'इनको',
  us: 'उस',
  uska: 'उसका',
  uski: 'उसकी',
  uske: 'उसके',
  usko: 'उसको',
  usse: 'उससे',
  usme: 'उसमें',
  usmein: 'उसमें',
  un: 'उन',
  unka: 'उनका',
  unki: 'उनकी',
  unke: 'उनके',
  unko: 'उनको',
  khud: 'खुद',
  sab: 'सब',
  sabhi: 'सभी',
  sabka: 'सबका',
  sabki: 'सबकी',
  sabke: 'सबके',
  sabse: 'सबसे',
  har: 'हर',
  kisi: 'किसी',
  kisiko: 'किसी को',

  // Auxiliaries & copulas
  hoon: 'हूँ',
  hu: 'हूँ',
  hun: 'हूँ',
  hai: 'है',
  hain: 'हैं',
  he: 'है',
  ho: 'हो',
  tha: 'था',
  thi: 'थी',
  the: 'थे',
  hoga: 'होगा',
  hogi: 'होगी',
  honge: 'होंगे',
  hua: 'हुआ',
  hui: 'हुई',
  hue: 'हुए',
  hota: 'होता',
  hoti: 'होती',
  hote: 'होते',
  hona: 'होना',
  hone: 'होने',
  hoke: 'होके',
  hokar: 'होकर',

  // Postpositions & particles
  ka: 'का',
  ki: 'की',
  ke: 'के',
  ko: 'को',
  se: 'से',
  ne: 'ने',
  par: 'पर',
  pe: 'पे',
  tak: 'तक',
  liye: 'लिए',
  liya: 'लिया',
  liyein: 'लिए',
  saath: 'साथ',
  sath: 'साथ',
  bina: 'बिना',
  baad: 'बाद',
  pehle: 'पहले',
  pahle: 'पहले',
  andar: 'अंदर',
  bahar: 'बाहर',
  upar: 'ऊपर',
  neeche: 'नीचे',
  niche: 'नीचे',
  aage: 'आगे',
  peeche: 'पीछे',
  piche: 'पीछे',
  paas: 'पास',
  pas: 'पास',
  door: 'दूर',
  dur: 'दूर',
  taraf: 'तरफ़',
  tarah: 'तरह',
  bare: 'बारे',
  baare: 'बारे',
  wala: 'वाला',
  wali: 'वाली',
  wale: 'वाले',
  bhi: 'भी',
  hi: 'ही',
  hee: 'ही',
  toh: 'तो',
  to: 'तो',
  na: 'ना',
  nahi: 'नहीं',
  nahin: 'नहीं',
  nehi: 'नहीं',
  mat: 'मत',
  bhar: 'भर',
  sirf: 'सिर्फ़',
  bas: 'बस',
  bilkul: 'बिल्कुल',
  zaroor: 'ज़रूर',
  zarur: 'ज़रूर',
  shayad: 'शायद',
  lagbhag: 'लगभग',
  ekdam: 'एकदम',
  saaf: 'साफ़',
  maaf: 'माफ़',
  kaafi: 'काफ़ी',
  kafi: 'काफ़ी',
  maine: 'मैंने',

  // Question words & conjunctions
  kya: 'क्या',
  kyun: 'क्यों',
  kyu: 'क्यों',
  kyon: 'क्यों',
  kaise: 'कैसे',
  kaisa: 'कैसा',
  kaisi: 'कैसी',
  kahan: 'कहाँ',
  kaha: 'कहाँ',
  kab: 'कब',
  kaun: 'कौन',
  kon: 'कौन',
  konsa: 'कौनसा',
  kaunsa: 'कौनसा',
  kiska: 'किसका',
  kiski: 'किसकी',
  kiske: 'किसके',
  kisko: 'किसको',
  kitna: 'कितना',
  kitni: 'कितनी',
  kitne: 'कितने',
  aur: 'और',
  or: 'और',
  ya: 'या',
  lekin: 'लेकिन',
  magar: 'मगर',
  parantu: 'परंतु',
  kyunki: 'क्योंकि',
  kyuki: 'क्योंकि',
  isliye: 'इसलिए',
  agar: 'अगर',
  yadi: 'यदि',
  jab: 'जब',
  tab: 'तब',
  jahan: 'जहाँ',
  wahan: 'वहाँ',
  yahan: 'यहाँ',
  ab: 'अब',
  abhi: 'अभी',
  phir: 'फिर',
  fir: 'फिर',
  kiya: 'किया',
  jaise: 'जैसे',
  waise: 'वैसे',
  aise: 'ऐसे',
  aisa: 'ऐसा',
  aisi: 'ऐसी',

  // High-frequency verbs & modals
  kar: 'कर',
  karo: 'करो',
  karein: 'करें',
  kare: 'करें',
  karna: 'करना',
  karne: 'करने',
  karta: 'करता',
  karti: 'करती',
  karte: 'करते',
  karunga: 'करूँगा',
  karungi: 'करूँगी',
  karenge: 'करेंगे',
  karoon: 'करूँ',
  karun: 'करूँ',
  karke: 'करके',
  karwa: 'करवा',
  karwana: 'करवाना',
  kiyi: 'की',
  kiye: 'किए',
  sakta: 'सकता',
  sakti: 'सकती',
  sakte: 'सकते',
  sakon: 'सकूँ',
  saku: 'सकूँ',
  sakunga: 'सकूँगा',
  chuka: 'चुका',
  chuki: 'चुकी',
  chuke: 'चुके',
  raha: 'रहा',
  rahi: 'रही',
  rahe: 'रहे',
  rakh: 'रख',
  rakho: 'रखो',
  rakha: 'रखा',
  rakhi: 'रखी',
  rakhe: 'रखे',
  rakhna: 'रखना',
  rakhein: 'रखें',
  de: 'दे',
  do: 'दो',
  dena: 'देना',
  dene: 'देने',
  deta: 'देता',
  deti: 'देती',
  dete: 'देते',
  diya: 'दिया',
  di: 'दी',
  diye: 'दिए',
  dijiye: 'दीजिए',
  dunga: 'दूँगा',
  le: 'ले',
  lo: 'लो',
  lena: 'लेना',
  lene: 'लेने',
  leta: 'लेता',
  leti: 'लेती',
  lete: 'लेते',
  li: 'ली',
  lijiye: 'लीजिए',
  ja: 'जा',
  jao: 'जाओ',
  jana: 'जाना',
  jane: 'जाने',
  jata: 'जाता',
  jati: 'जाती',
  jate: 'जाते',
  gaya: 'गया',
  gayi: 'गई',
  gaye: 'गए',
  jaiye: 'जाइए',
  jaunga: 'जाऊँगा',
  aa: 'आ',
  aao: 'आओ',
  aana: 'आना',
  aane: 'आने',
  aata: 'आता',
  aati: 'आती',
  aate: 'आते',
  aaya: 'आया',
  aayi: 'आई',
  aaye: 'आए',
  aaiye: 'आइए',
  bata: 'बता',
  batao: 'बताओ',
  batana: 'बताना',
  bataiye: 'बताइए',
  bataya: 'बताया',
  bataunga: 'बताऊँगा',
  bol: 'बोल',
  bolo: 'बोलो',
  bolna: 'बोलना',
  boliye: 'बोलिए',
  bola: 'बोला',
  sun: 'सुन',
  suno: 'सुनो',
  sunna: 'सुनना',
  suniye: 'सुनिए',
  suna: 'सुना',
  sunao: 'सुनाओ',
  dekh: 'देख',
  dekho: 'देखो',
  dekhna: 'देखना',
  dekhiye: 'देखिए',
  dekha: 'देखा',
  dekhta: 'देखता',
  dikha: 'दिखा',
  dikhao: 'दिखाओ',
  dikhana: 'दिखाना',
  samajh: 'समझ',
  samjho: 'समझो',
  samajhna: 'समझना',
  samjha: 'समझा',
  samjhao: 'समझाओ',
  pata: 'पता',
  maloom: 'मालूम',
  malum: 'मालूम',
  chahiye: 'चाहिए',
  chahta: 'चाहता',
  chahti: 'चाहती',
  chahte: 'चाहते',
  chal: 'चल',
  chalo: 'चलो',
  chaliye: 'चलिए',
  chalta: 'चलता',
  chalti: 'चलती',
  chalte: 'चलते',
  chala: 'चला',
  chali: 'चली',
  chalao: 'चलाओ',
  mil: 'मिल',
  mila: 'मिला',
  mili: 'मिली',
  mile: 'मिले',
  milega: 'मिलेगा',
  milegi: 'मिलेगी',
  lag: 'लग',
  laga: 'लगा',
  lagi: 'लगी',
  lage: 'लगे',
  lagao: 'लगाओ',
  lagta: 'लगता',
  lagti: 'लगती',
  lagte: 'लगते',
  bhej: 'भेज',
  bhejo: 'भेजो',
  bhejna: 'भेजना',
  bheja: 'भेजा',
  khol: 'खोल',
  kholo: 'खोलो',
  kholna: 'खोलना',
  khola: 'खोला',
  band: 'बंद',
  shuru: 'शुरू',
  khatam: 'खत्म',
  badal: 'बदल',
  badlo: 'बदलो',
  badha: 'बढ़ा',
  badhao: 'बढ़ाओ',
  ghata: 'घटा',
  ghatao: 'घटाओ',
  pooch: 'पूछ',
  puch: 'पूछ',
  poocho: 'पूछो',
  pucho: 'पूछो',
  likh: 'लिख',
  likho: 'लिखो',
  likha: 'लिखा',
  padh: 'पढ़',
  padho: 'पढ़ो',
  padha: 'पढ़ा',
  bana: 'बना',
  banao: 'बनाओ',
  banana: 'बनाना',
  banaya: 'बनाया',
  seekh: 'सीख',
  sikho: 'सीखो',
  pa: 'पा',
  paa: 'पा',
  pao: 'पाओ',
  paya: 'पाया',
  kha: 'खा',
  la: 'ला',
  kijiye: 'कीजिए',
  doon: 'दूँ',
  loon: 'लूँ',
  jayega: 'जाएगा',
  aayega: 'आएगा',
  karega: 'करेगा',
  rahega: 'रहेगा',
  bhejega: 'भेजेगा',
  padega: 'पड़ेगा',
  rehta: 'रहता',
  baith: 'बैठ',
  baithna: 'बैठना',
  chalu: 'चालू',
  dabao: 'दबाओ',
  daba: 'दबा',
  likhke: 'लिखके',
  bolke: 'बोलके',
  dekhke: 'देखके',
  sunke: 'सुनके',

  // Common nouns, adjectives & adverbs
  seva: 'सेवा',
  haazir: 'हाज़िर',
  hazir: 'हाज़िर',
  madad: 'मदद',
  sahayata: 'सहायता',
  kaam: 'काम',
  kam: 'काम',
  baat: 'बात',
  bat: 'बात',
  baatein: 'बातें',
  kuch: 'कुछ',
  kuchh: 'कुछ',
  koi: 'कोई',
  bahut: 'बहुत',
  bohot: 'बहुत',
  zyada: 'ज़्यादा',
  jyada: 'ज़्यादा',
  thoda: 'थोड़ा',
  thodi: 'थोड़ी',
  thode: 'थोड़े',
  bada: 'बड़ा',
  badi: 'बड़ी',
  bade: 'बड़े',
  chota: 'छोटा',
  choti: 'छोटी',
  chote: 'छोटे',
  accha: 'अच्छा',
  achha: 'अच्छा',
  acha: 'अच्छा',
  acchi: 'अच्छी',
  achhi: 'अच्छी',
  acche: 'अच्छे',
  achhe: 'अच्छे',
  badhiya: 'बढ़िया',
  badiya: 'बढ़िया',
  theek: 'ठीक',
  thik: 'ठीक',
  sahi: 'सही',
  galat: 'गलत',
  naya: 'नया',
  nayi: 'नई',
  naye: 'नए',
  purana: 'पुराना',
  purani: 'पुरानी',
  purane: 'पुराने',
  poora: 'पूरा',
  pura: 'पूरा',
  poori: 'पूरी',
  puri: 'पूरी',
  poore: 'पूरे',
  pure: 'पूरे',
  aaj: 'आज',
  kal: 'कल',
  parso: 'परसों',
  subah: 'सुबह',
  dopahar: 'दोपहर',
  shaam: 'शाम',
  sham: 'शाम',
  raat: 'रात',
  din: 'दिन',
  waqt: 'वक़्त',
  samay: 'समय',
  jagah: 'जगह',
  ghar: 'घर',
  dost: 'दोस्त',
  naam: 'नाम',
  yaad: 'याद',
  khush: 'खुश',
  tayaar: 'तैयार',
  taiyar: 'तैयार',
  jaruri: 'ज़रूरी',
  zaroori: 'ज़रूरी',
  aasan: 'आसान',
  mushkil: 'मुश्किल',
  jaldi: 'जल्दी',
  dheere: 'धीरे',
  ek: 'एक',
  teen: 'तीन',
  char: 'चार',
  paanch: 'पाँच',
  panch: 'पाँच',
  cheh: 'छह',
  saat: 'सात',
  aath: 'आठ',
  nau: 'नौ',
  das: 'दस',
  sau: 'सौ',
  hazaar: 'हज़ार',
  lakh: 'लाख',
  crore: 'करोड़',
  mausam: 'मौसम',
  haal: 'हाल',
  khabar: 'खबर',
  sawal: 'सवाल',
  jawab: 'जवाब',
  tarika: 'तरीका',
  cheez: 'चीज़',
  chij: 'चीज़',
  cheezein: 'चीज़ें',
  log: 'लोग',
  duniya: 'दुनिया',
  bharat: 'भारत',
  india: 'इंडिया',
  hindi: 'हिंदी',
  hinglish: 'हिंग्लिश',
  english: 'इंग्लिश',
  awaaz: 'आवाज़',
  awaz: 'आवाज़',
  gaana: 'गाना',
  gana: 'गाना',

  // Common English Assistant, OS, & Tech words -> Clean Indian Devanagari phonetics
  a: 'अ',
  an: 'एन',
  and: 'एंड',
  as: 'एज़',
  at: 'एट',
  be: 'बी',
  by: 'बाय',
  of: 'ऑफ़',
  on: 'ऑन',
  off: 'ऑफ़',
  up: 'अप',
  down: 'डाउन',
  out: 'आउट',
  over: 'ओवर',
  under: 'अंडर',
  again: 'अगेन',
  also: 'ऑल्सो',
  always: 'ऑलवेज़',
  never: 'नेवर',
  only: 'ओनली',
  just: 'जस्ट',
  very: 'वेरी',
  too: 'टू',
  two: 'टू',
  three: 'थ्री',
  four: 'फ़ोर',
  five: 'फ़ाइव',
  six: 'सिक्स',
  seven: 'सेवन',
  eight: 'एट',
  nine: 'नाइन',
  ten: 'टेन',
  zero: 'ज़ीरो',
  hundred: 'हंड्रेड',
  thousand: 'थाउज़ेंड',
  percent: 'परसेंट',
  degree: 'डिग्री',
  degrees: 'डिग्रीज़',
  system: 'सिस्टम',
  systems: 'सिस्टम्स',
  online: 'ऑनलाइन',
  offline: 'ऑफ़लाइन',
  ready: 'रेडी',
  active: 'एक्टिव',
  connected: 'कनेक्टेड',
  connect: 'कनेक्ट',
  connection: 'कनेक्शन',
  status: 'स्टेटस',
  mode: 'मोड',
  live: 'लाइव',
  voice: 'वॉइस',
  audio: 'ऑडियो',
  video: 'वीडियो',
  videos: 'वीडियोज़',
  photo: 'फ़ोटो',
  photos: 'फ़ोटोज़',
  image: 'इमेज',
  images: 'इमेजेस',
  camera: 'कैमरा',
  screen: 'स्क्रीन',
  screenshot: 'स्क्रीनशॉट',
  microphone: 'माइक्रोफ़ोन',
  mic: 'माइक',
  speaker: 'स्पीकर',
  volume: 'वॉल्यूम',
  brightness: 'ब्राइटनेस',
  battery: 'बैटरी',
  charger: 'चार्जर',
  charging: 'चार्जिंग',
  flashlight: 'फ़्लैशलाइट',
  torch: 'टॉर्च',
  wifi: 'वाईफ़ाई',
  bluetooth: 'ब्लूटूथ',
  hotspot: 'हॉटस्पॉट',
  internet: 'इंटरनेट',
  network: 'नेटवर्क',
  server: 'सर्वर',
  browser: 'ब्राउज़र',
  chrome: 'क्रोम',
  device: 'डिवाइस',
  mobile: 'मोबाइल',
  android: 'एंड्रॉइड',
  windows: 'विंडोज़',
  window: 'विंडो',
  phone: 'फ़ोन',
  laptop: 'लैपटॉप',
  computer: 'कंप्यूटर',
  desktop: 'डेस्कटॉप',
  bridge: 'ब्रिज',
  local: 'लोकल',
  settings: 'सेटिंग्स',
  setting: 'सेटिंग',
  memory: 'मेमोरी',
  memories: 'मेमोरीज़',
  bank: 'बैंक',
  timer: 'टाइमर',
  alarm: 'अलार्म',
  reminder: 'रिमाइंडर',
  clock: 'क्लॉक',
  weather: 'वेदर',
  temperature: 'टेम्परेचर',
  location: 'लोकेशन',
  map: 'मैप',
  maps: 'मैप्स',
  navigate: 'नेविगेट',
  navigation: 'नेविगेशन',
  direction: 'डायरेक्शन',
  directions: 'डायरेक्शंस',
  message: 'मैसेज',
  messages: 'मैसेजेस',
  chat: 'चैट',
  whatsapp: 'वॉट्स ऐप',
  youtube: 'यूट्यूब',
  spotify: 'स्पॉटिफ़ाई',
  instagram: 'इंस्टाग्राम',
  telegram: 'टेलीग्राम',
  gmail: 'जीमेल',
  google: 'गूगल',
  search: 'सर्च',
  searching: 'सर्चिंग',
  open: 'ओपन',
  opening: 'ओपनिंग',
  opened: 'ओपन्ड',
  close: 'क्लोज़',
  closing: 'क्लोज़िंग',
  closed: 'क्लोज़्ड',
  start: 'स्टार्ट',
  starting: 'स्टार्टिंग',
  started: 'स्टार्टेड',
  stop: 'स्टॉप',
  stopping: 'स्टॉपिंग',
  stopped: 'स्टॉप्ड',
  play: 'प्ले',
  playing: 'प्लेइंग',
  pause: 'पॉज़',
  paused: 'पॉज़्ड',
  call: 'कॉल',
  calling: 'कॉलिंग',
  send: 'सेंड',
  sending: 'सेंडिंग',
  sent: 'सेंट',
  check: 'चेक',
  checking: 'चेकिंग',
  checked: 'चेक्ड',
  update: 'अपडेट',
  updating: 'अपडेटिंग',
  updated: 'अपडेटेड',
  download: 'डाउनलोड',
  downloading: 'डाउनलोडिंग',
  downloaded: 'डाउनलोडेड',
  upload: 'अपलोड',
  uploading: 'अपलोडिंग',
  uploaded: 'अपलोडेड',
  file: 'फ़ाइल',
  files: 'फ़ाइल्स',
  folder: 'फ़ोल्डर',
  folders: 'फ़ोल्डर्स',
  clipboard: 'क्लिपबोर्ड',
  copy: 'कॉपी',
  copied: 'कॉपीड',
  paste: 'पेस्ट',
  code: 'कोड',
  coding: 'कोडिंग',
  snippet: 'स्निपेट',
  script: 'स्क्रिप्ट',
  command: 'कमांड',
  commands: 'कमांड्स',
  action: 'एक्शन',
  actions: 'एक्शंस',
  automation: 'ऑटोमेशन',
  tool: 'टूल',
  tools: 'टूल्स',
  app: 'ऐप',
  apps: 'ऐप्स',
  application: 'एप्लिकेशन',
  website: 'वेबसाइट',
  page: 'पेज',
  link: 'लिंक',
  error: 'एरर',
  errors: 'एरर्स',
  bug: 'बग',
  bugs: 'बग्स',
  fix: 'फ़िक्स',
  fixed: 'फ़िक्स्ड',
  model: 'मॉडल',
  engine: 'इंजन',
  piper: 'पाइपर',
  gemini: 'जेमिनी',
  neural: 'न्यूरल',
  assistant: 'असिस्टेंट',
  personal: 'पर्सनल',
  help: 'हेल्प',
  helping: 'हेल्पिंग',
  okay: 'ओके',
  yes: 'यस',
  no: 'नो',
  not: 'नॉट',
  sure: 'श्योर',
  done: 'डन',
  complete: 'कंप्लीट',
  completed: 'कंप्लीटेड',
  success: 'सक्सेस',
  normal: 'नॉर्मल',
  working: 'वर्किंग',
  work: 'वर्क',
  works: 'वर्क्स',
  task: 'टास्क',
  tasks: 'टास्क्स',
  daily: 'डेली',
  routine: 'रूटीन',
  research: 'रिसर्च',
  problem: 'प्रॉब्लम',
  problems: 'प्रॉब्लम्स',
  solution: 'सॉल्यूशन',
  information: 'इनफ़ॉर्मेशन',
  info: 'इन्फ़ो',
  data: 'डेटा',
  detail: 'डिटेल',
  details: 'डिटेल्स',
  feature: 'फ़ीचर',
  features: 'फ़ीचर्स',
  function: 'फ़ंक्शन',
  functions: 'फ़ंक्शंस',
  available: 'अवेलेबल',
  important: 'इम्पॉर्टेंट',
  simple: 'सिंपल',
  easy: 'ईज़ी',
  fast: 'फ़ास्ट',
  quick: 'क्विक',
  quickly: 'क्विकली',
  smooth: 'स्मूद',
  smoothly: 'स्मूदली',
  smart: 'स्मार्ट',
  power: 'पावर',
  control: 'कंट्रोल',
  process: 'प्रोसेस',
  running: 'रनिंग',
  run: 'रन',
  create: 'क्रिएट',
  build: 'बिल्ड',
  design: 'डिज़ाइन',
  explain: 'एक्सप्लेन',
  tell: 'टेल',
  ask: 'आस्क',
  write: 'राइट',
  read: 'रीड',
  use: 'यूज़',
  using: 'यूज़िंग',
  used: 'यूज़्ड',
  need: 'नीड',
  want: 'वॉन्ट',
  like: 'लाइक',
  know: 'नो',
  think: 'थिंक',
  make: 'मेक',
  get: 'गेट',
  set: 'सेट',
  let: 'लेट',
  try: 'ट्राई',
  good: 'गुड',
  great: 'ग्रेट',
  nice: 'नाइस',
  cool: 'कूल',
  fine: 'फ़ाइन',
  best: 'बेस्ट',
  better: 'बेटर',
  morning: 'मॉर्निंग',
  afternoon: 'आफ़्टरनून',
  evening: 'ईवनिंग',
  night: 'नाइट',
  time: 'टाइम',
  date: 'डेट',
  today: 'टुडे',
  tomorrow: 'टुमॉरो',
  yesterday: 'यस्टरडे',
  second: 'सेकंड',
  seconds: 'सेकंड्स',
  minute: 'मिनट',
  minutes: 'मिनट्स',
  hour: 'आवर',
  hours: 'आवर्स',
  day: 'डे',
  days: 'डेज़',
  week: 'वीक',
  month: 'मंथ',
  year: 'ईयर',
  music: 'म्यूज़िक',
  song: 'सॉन्ग',
  songs: 'सॉन्ग्स',
  joke: 'जोक',
  jokes: 'जोक्स',
  shayari: 'शायरी',
  story: 'स्टोरी',
  news: 'न्यूज़',
  answer: 'आंसर',
  answers: 'आंसर्स',
  question: 'क्वेश्चन',
  questions: 'क्वेश्चंस',
  reply: 'रिप्लाई',
  response: 'रिस्पॉन्स',
  list: 'लिस्ट',
  option: 'ऑप्शन',
  options: 'ऑप्शंस',
  button: 'बटन',
  click: 'क्लिक',
  tap: 'टैप',
  test: 'टेस्ट',
  testing: 'टेस्टिंग',
  clear: 'क्लियर',
  here: 'हियर',
  there: 'देयर',
  this: 'दिस',
  that: 'दैट',
  these: 'दीज़',
  those: 'दोज़',
  what: 'व्हाट',
  how: 'हाउ',
  when: 'व्हेन',
  where: 'व्हेयर',
  why: 'व्हाई',
  who: 'हू',
  which: 'व्हिच',
  can: 'कैन',
  will: 'विल',
  should: 'शुड',
  would: 'वुड',
  could: 'कुड',
  may: 'मे',
  might: 'माइट',
  must: 'मस्ट',
  have: 'हैव',
  has: 'हैज़',
  had: 'हैड',
  are: 'आर',
  was: 'वॉज़',
  were: 'वर',
  been: 'बीन',
  for: 'फ़ॉर',
  from: 'फ़्रॉम',
  with: 'विद',
  without: 'विदाउट',
  about: 'अबाउट',
  into: 'इनटू',
  your: 'योर',
  my: 'माय',
  our: 'आवर',
  their: 'देयर',
  his: 'हिज़',
  her: 'हर',
  its: 'इट्स',
  it: 'इट',
  all: 'ऑल',
  any: 'एनी',
  anything: 'एनीथिंग',
  everything: 'एवरीथिंग',
  something: 'समथिंग',
  nothing: 'नथिंग',
  some: 'सम',
  more: 'मोर',
  most: 'मोस्ट',
  other: 'अदर',
  new: 'न्यू',
  first: 'फ़र्स्ट',
  last: 'लास्ट',
  next: 'नेक्स्ट',
  right: 'राइट',
  left: 'लेफ़्ट',
  now: 'नाउ',
  then: 'देन',
  way: 'वे',
  example: 'एग्जाम्पल',
  number: 'नंबर',
  note: 'नोट',
  notepad: 'नोटपैड',
  calculator: 'कैलकुलेटर',
  terminal: 'टर्मिनल',
  python: 'पायथन',

  // Expanded modern English, tech, conversational, & UI vocabulary for fluent hi_IN-pratham-medium speech
  fluently: 'फ़्लुएंटली',
  fluent: 'फ़्लुएंट',
  pronunciation: 'प्रोननसिएशन',
  pronounce: 'प्रोनाउंस',
  perfect: 'परफ़ेक्ट',
  perfectly: 'परफ़ेक्टली',
  language: 'लैंग्वेज',
  languages: 'लैंग्वेजेस',
  devanagari: 'देवनागरी',
  devnagari: 'देवनागरी',
  benglish: 'बेंग्लिश',
  banglish: 'बेंग्लिश',
  bengali: 'बंगाली',
  bangla: 'बांग्ला',
  actually: 'एक्चुअली',
  basically: 'बेसिकली',
  certainly: 'सर्टेनली',
  definitely: 'डेफ़िनेटली',
  currently: 'करंटली',
  immediately: 'इमीडिएटली',
  instantly: 'इंस्टैंटली',
  automatically: 'ऑटोमैटिकली',
  naturally: 'नेचुरली',
  directly: 'डायरेक्टली',
  properly: 'प्रॉपरली',
  successfully: 'सक्सेसफ़ुली',
  clearly: 'क्लियरली',
  easily: 'ईज़िली',
  completely: 'कंप्लीटली',
  exactly: 'एग्ज़ैक्टली',
  probably: 'प्रोबेबली',
  possibly: 'पॉसिबली',
  usually: 'यूज़ुअली',
  normally: 'नॉर्मली',
  especially: 'एस्पेशली',
  specifically: 'स्पेसिफ़िकली',
  already: 'ऑलरेडी',
  almost: 'ऑलमोस्ट',
  around: 'अराउंड',
  away: 'अवे',
  back: 'बैक',
  before: 'बिफ़ोर',
  behind: 'बिहाइंड',
  below: 'बिलो',
  between: 'बिटवीन',
  both: 'बोथ',
  balance: 'बैलेंस',
  balanced: 'बैलेंस्ड',
  change: 'चेंज',
  changed: 'चेंज्ड',
  changing: 'चेंजिंग',
  choose: 'चूज़',
  chosen: 'चोज़न',
  clean: 'क्लीन',
  cleaned: 'क्लीन्ड',
  come: 'कम',
  coming: 'कमिंग',
  config: 'कॉन्फ़िग',
  configure: 'कॉन्फ़िगर',
  confirm: 'कन्फ़र्म',
  confirmed: 'कन्फ़र्म्ड',
  contact: 'कॉन्टैक्ट',
  contacts: 'कॉन्टैक्ट्स',
  continue: 'कंटिन्यू',
  convert: 'कन्वर्ट',
  converted: 'कन्वर्टेड',
  converting: 'कन्वर्टिंग',
  correct: 'करेक्ट',
  correctly: 'करेक्टली',
  created: 'क्रिएटेड',
  creating: 'क्रिएटिंग',
  current: 'करंट',
  custom: 'कस्टम',
  dark: 'डार्क',
  default: 'डिफ़ॉल्ट',
  delete: 'डिलीट',
  deleted: 'डिलीटेड',
  different: 'डिफ़रेंट',
  direct: 'डायरेक्ट',
  disable: 'डिसेबल',
  disabled: 'डिसेबल्ड',
  display: 'डिस्प्ले',
  document: 'डॉक्यूमेंट',
  drive: 'ड्राइव',
  driver: 'ड्राइवर',
  during: 'ड्यूरिंग',
  echo: 'इको',
  edit: 'एडिट',
  email: 'ईमेल',
  enable: 'इनेबल',
  enabled: 'इनेबल्ड',
  end: 'एंड',
  enough: 'इनफ़',
  enter: 'एंटर',
  every: 'एवरी',
  everyone: 'एवरीवन',
  execute: 'एक्जीक्यूट',
  executed: 'एक्जीक्यूटेड',
  failed: 'फ़ेल्ड',
  false: 'फ़ॉल्स',
  filter: 'फ़िल्टर',
  find: 'फ़ाइंड',
  finding: 'फ़ाइंडिंग',
  finish: 'फ़िनिश',
  finished: 'फ़िनिश्ड',
  focus: 'फ़ोकस',
  follow: 'फ़ॉलो',
  found: 'फ़ाउंड',
  frame: 'फ़्रेम',
  frames: 'फ़्रेम्स',
  free: 'फ़्री',
  fresh: 'फ़्रेश',
  front: 'फ़्रंट',
  full: 'फ़ुल',
  fully: 'फ़ुली',
  future: 'फ़्यूचर',
  gate: 'गेट',
  generate: 'जेनरेट',
  generated: 'जेनरेटेड',
  generating: 'जेनरेटिंग',
  give: 'गिव',
  given: 'गिवन',
  glitch: 'ग्लिच',
  glitches: 'ग्लिचेस',
  guide: 'गाइड',
  guides: 'गाइड्स',
  handle: 'हैंडल',
  happen: 'हैपन',
  happy: 'हैप्पी',
  hard: 'हार्ड',
  hardware: 'हार्डवेयर',
  head: 'हेड',
  hear: 'हियर',
  heard: 'हर्ड',
  hearing: 'हियरिंग',
  high: 'हाई',
  history: 'हिस्ट्री',
  hold: 'होल्ड',
  home: 'होम',
  hope: 'होप',
  host: 'होस्ट',
  icon: 'आइकन',
  idea: 'आइडिया',
  idle: 'आइडल',
  ignore: 'इग्नोर',
  improve: 'इम्प्रूव',
  improved: 'इम्प्रूव्ड',
  improving: 'इम्प्रूविंग',
  include: 'इंक्लूड',
  increase: 'इंक्रीज़',
  index: 'इंडेक्स',
  input: 'इनपुट',
  inside: 'इनसाइड',
  install: 'इंस्टॉल',
  installed: 'इंस्टॉल्ड',
  instant: 'इंस्टैंट',
  instead: 'इंस्टेड',
  integrate: 'इंटीग्रेट',
  integrated: 'इंटीग्रेटेड',
  issue: 'इश्यू',
  issues: 'इश्यूज़',
  item: 'आइटम',
  items: 'आइटम्स',
  keep: 'कीप',
  key: 'की',
  keyboard: 'कीबोर्ड',
  kill: 'किल',
  kind: 'काइंड',
  known: 'नोन',
  large: 'लार्ज',
  latency: 'लेटेंसी',
  launch: 'लॉन्च',
  launched: 'लॉन्च्ड',
  layer: 'लेयर',
  learn: 'लर्न',
  learned: 'लर्न्ड',
  leave: 'लीव',
  level: 'लेवल',
  library: 'लाइब्रेरी',
  light: 'लाइट',
  limit: 'लिमिट',
  line: 'लाइन',
  listen: 'लिसन',
  listening: 'लिसनिंग',
  load: 'लोड',
  loaded: 'लोडेड',
  loading: 'लोडिंग',
  localhost: 'लोकलहोस्ट',
  lock: 'लॉक',
  locked: 'लॉक्ड',
  login: 'लॉगिन',
  long: 'लॉन्ग',
  look: 'लुक',
  looking: 'लुकिंग',
  loop: 'लूप',
  low: 'लो',
  lower: 'लोअर',
  machine: 'मशीन',
  manage: 'मैनेज',
  manager: 'मैनेजर',
  manual: 'मैनुअल',
  match: 'मैच',
  matched: 'मैच्ड',
  maybe: 'मेबी',
  mean: 'मीन',
  means: 'मीन्स',
  media: 'मीडिया',
  menu: 'मेनू',
  method: 'मेथड',
  middle: 'मिडिल',
  millisecond: 'मिलीसेकंड',
  milliseconds: 'मिलीसेकंड्स',
  minimal: 'मिनिमल',
  missing: 'मिसिंग',
  modal: 'मॉडल',
  module: 'मॉड्यूल',
  moment: 'मोमेंट',
  monitor: 'मॉनिटर',
  mouse: 'माउस',
  move: 'मूव',
  moving: 'मूविंग',
  much: 'मच',
  multi: 'मल्टी',
  mute: 'म्यूट',
  muted: 'म्यूटेड',
  name: 'नेम',
  named: 'नेम्ड',
  nanosecond: 'नैनोसेकंड',
  nanoseconds: 'नैनोसेकंड्स',
  native: 'नेटिव',
  natural: 'नेचुरल',
  near: 'नियर',
  nearby: 'नियरबाई',
  noise: 'नॉइज़',
  noisy: 'नॉइज़ी',
  none: 'नन',
  notes: 'नोट्स',
  notice: 'नोटिस',
  notification: 'नोटिफ़िकेशन',
  notifications: 'नोटिफ़िकेशंस',
  object: 'ऑब्जेक्ट',
  office: 'ऑफ़िस',
  often: 'ऑफ़न',
  once: 'वन्स',
  onto: 'ऑनटू',
  operation: 'ऑपरेशन',
  order: 'ऑर्डर',
  original: 'ओरिजिनल',
  otherwise: 'अदरवाइज़',
  output: 'आउटपुट',
  outside: 'आउटसाइड',
  override: 'ओवरराइड',
  package: 'पैकेज',
  packages: 'पैकेजेस',
  panel: 'पैनल',
  part: 'पार्ट',
  pass: 'पास',
  passed: 'पास्ड',
  passing: 'पासिंग',
  password: 'पासवर्ड',
  path: 'पाथ',
  pattern: 'पैटर्न',
  pausing: 'पॉज़िंग',
  people: 'पीपल',
  percentage: 'परसेंटेज',
  perform: 'परफ़ॉर्म',
  performance: 'परफ़ॉर्मेंस',
  permission: 'परमिशन',
  permissions: 'परमिशंस',
  person: 'पर्सन',
  phase: 'फ़ेज़',
  phrase: 'फ़्रेज़',
  pick: 'पिक',
  picture: 'पिक्चर',
  pipeline: 'पाइपलाइन',
  place: 'प्लेस',
  plan: 'प्लान',
  player: 'प्लेयर',
  plugin: 'प्लगइन',
  point: 'पॉइंट',
  port: 'पोर्ट',
  possible: 'पॉसिबल',
  post: 'पोस्ट',
  powershell: 'पावरशेल',
  prefer: 'प्रेफ़र',
  prepare: 'प्रिपेयर',
  prepared: 'प्रिपेयर्ड',
  press: 'प्रेस',
  pressed: 'प्रेस्ड',
  pretty: 'प्रिटी',
  prevent: 'प्रिवेंट',
  preview: 'प्रिव्यू',
  previous: 'प्रीवियस',
  primary: 'प्राइमरी',
  print: 'प्रिंट',
  priority: 'प्रायोरिटी',
  private: 'प्राइवेट',
  processing: 'प्रोसेसिंग',
  processor: 'प्रोसेसर',
  production: 'प्रोडक्शन',
  profile: 'प्रोफ़ाइल',
  program: 'प्रोग्राम',
  progress: 'प्रोग्रेस',
  project: 'प्रोजेक्ट',
  prompt: 'प्रॉम्प्ट',
  proper: 'प्रॉपर',
  protect: 'प्रोटेक्ट',
  protected: 'प्रोटेक्टेड',
  protection: 'प्रोटेक्शन',
  provide: 'प्रोवाइड',
  public: 'पब्लिक',
  pull: 'पुल',
  push: 'पुश',
  put: 'पुट',
  quality: 'क्वालिटी',
  query: 'क्वेरी',
  queue: 'क्यू',
  quiet: 'क्वाइट',
  quite: 'क्वाइट',
  radio: 'रेडियो',
  raise: 'रेज़',
  random: 'रैंडम',
  range: 'रेंज',
  rate: 'रेट',
  rather: 'रादर',
  raw: 'रॉ',
  reach: 'रीच',
  reading: 'रीडिंग',
  real: 'रियल',
  really: 'रियली',
  realtime: 'रियलटाइम',
  reason: 'रीज़न',
  reboot: 'रीबूट',
  receive: 'रिसीव',
  received: 'रिसीव्ड',
  recent: 'रीसेंट',
  recognize: 'रिकग्नाइज़',
  recommend: 'रेकमेंड',
  reconnect: 'रीकनेक्ट',
  reconnecting: 'रीकनेक्टिंग',
  record: 'रिकॉर्ड',
  recording: 'रिकॉर्डिंग',
  recover: 'रिकवर',
  recovery: 'रिकवरी',
  reduce: 'रिड्यूस',
  reel: 'रील',
  reels: 'रील्स',
  refresh: 'रिफ़्रेश',
  region: 'रीजन',
  register: 'रजिस्टर',
  reject: 'रिजेक्ट',
  related: 'रिलेटेड',
  release: 'रिलीज़',
  reload: 'रीलोड',
  remain: 'रिमेन',
  remaining: 'रिमेनिंग',
  remember: 'रिमेम्बर',
  remind: 'रिमाइंड',
  remote: 'रिमोट',
  remove: 'रिमूव',
  removed: 'रिमूव्ड',
  rename: 'रीनेम',
  render: 'रेंडर',
  repeat: 'रिपीट',
  replace: 'रिप्लेस',
  replies: 'रिप्लाइज़',
  report: 'रिपोर्ट',
  request: 'रिक्वेस्ट',
  requested: 'रिक्वेस्टेड',
  require: 'रिक्वायर',
  required: 'रिक्वायर्ड',
  reset: 'रीसेट',
  resolve: 'रिज़ॉल्व',
  resolved: 'रिज़ॉल्व्ड',
  resource: 'रिसोर्स',
  respond: 'रिस्पॉन्ड',
  restart: 'रीस्टार्ट',
  restore: 'रीस्टोर',
  result: 'रिज़ल्ट',
  results: 'रिज़ल्ट्स',
  resume: 'रिज़्यूम',
  retry: 'रीट्राई',
  return: 'रिटर्न',
  review: 'रिव्यू',
  ring: 'रिंग',
  room: 'रूम',
  root: 'रूट',
  route: 'रूट',
  routing: 'राउटिंग',
  rule: 'रूल',
  rules: 'रूल्स',
  safe: 'सेफ़',
  safely: 'सेफ़ली',
  safety: 'सेफ़्टी',
  same: 'सेम',
  sample: 'सैंपल',
  samples: 'सैंपल्स',
  sampling: 'सैंपलिंग',
  save: 'सेव',
  saved: 'सेव्ड',
  saving: 'सेविंग',
  say: 'से',
  saying: 'सेइंग',
  scale: 'स्केल',
  scan: 'स्कैन',
  schedule: 'शेड्यूल',
  scroll: 'स्क्रॉल',
  scrolling: 'स्क्रॉलिंग',
  secret: 'सीक्रेट',
  section: 'सेक्शन',
  secure: 'सिक्योर',
  security: 'सिक्योरिटी',
  see: 'सी',
  seeing: 'सीइंग',
  seem: 'सीम',
  select: 'सिलेक्ट',
  selected: 'सिलेक्टेड',
  selection: 'सिलेक्शन',
  self: 'सेल्फ़',
  sensitivity: 'सेंसिटिविटी',
  sensor: 'सेंसर',
  sentence: 'सेंटेंस',
  sentences: 'सेंटेंसेस',
  separate: 'सेपरेट',
  sequence: 'सीक्वेंस',
  service: 'सर्विस',
  services: 'सर्विसेज़',
  session: 'सेशन',
  sessions: 'सेशंस',
  setup: 'सेटअप',
  several: 'सेवरल',
  share: 'शेयर',
  shared: 'शेयर्ड',
  sheet: 'शीट',
  shift: 'शिफ़्ट',
  short: 'शॉर्ट',
  show: 'शो',
  showing: 'शोइंग',
  shown: 'शोन',
  shutdown: 'शटडाउन',
  side: 'साइड',
  sign: 'साइन',
  signal: 'सिग्नल',
  silence: 'साइलेंस',
  silent: 'साइलेंट',
  silently: 'साइलेंटली',
  simply: 'सिंपली',
  since: 'सिंस',
  single: 'सिंगल',
  site: 'साइट',
  size: 'साइज़',
  skip: 'स्किप',
  sleep: 'स्लीप',
  slide: 'स्लाइड',
  slow: 'स्लो',
  small: 'स्मॉल',
  snapshot: 'स्नैपशॉट',
  soft: 'सॉफ़्ट',
  software: 'सॉफ़्टवेयर',
  solve: 'सॉल्व',
  someone: 'समवन',
  sometimes: 'समटाइम्स',
  soon: 'सून',
  sort: 'सॉर्ट',
  sound: 'साउंड',
  sounds: 'साउंड्स',
  source: 'सोर्स',
  space: 'स्पेस',
  speak: 'स्पीक',
  speaking: 'स्पीकिंग',
  special: 'स्पेशल',
  specific: 'स्पेसिफ़िक',
  speech: 'स्पीच',
  speed: 'स्पीड',
  spell: 'स्पेल',
  split: 'स्प्लिट',
  spoken: 'स्पोकन',
  stability: 'स्टेबिलिटी',
  stable: 'स्टेबल',
  stage: 'स्टेज',
  standard: 'स्टैंडर्ड',
  startup: 'स्टार्टअप',
  state: 'स्टेट',
  static: 'स्टैटिक',
  stay: 'स्टे',
  step: 'स्टेप',
  steps: 'स्टेप्स',
  still: 'स्टिल',
  storage: 'स्टोरेज',
  store: 'स्टोर',
  stored: 'स्टोर्ड',
  stories: 'स्टोरीज़',
  stream: 'स्ट्रीम',
  streaming: 'स्ट्रीमिंग',
  strict: 'स्ट्रिक्ट',
  string: 'स्ट्रिंग',
  strong: 'स्ट्रॉन्ग',
  structure: 'स्ट्रक्चर',
  style: 'स्टाइल',
  subject: 'सब्जेक्ट',
  submit: 'सबमिट',
  subsequent: 'सबसीक्वेंट',
  subtle: 'सटल',
  successful: 'सक्सेसफ़ुल',
  sudden: 'सडन',
  suggest: 'सजेस्ट',
  summary: 'समरी',
  support: 'सपोर्ट',
  supported: 'सपोर्टेड',
  surface: 'सर्फ़ेस',
  switch: 'स्विच',
  switched: 'स्विच्ड',
  switching: 'स्विचिंग',
  symbol: 'सिंबल',
  sync: 'सिंक',
  synced: 'सिंक्ड',
  synthesize: 'सिंथेसाइज़',
  synthesizing: 'सिंथेसाइज़िंग',
  table: 'टेबल',
  tablet: 'टैबलेट',
  tabs: 'टैब्स',
  tag: 'टैग',
  tail: 'टेल',
  take: 'टेक',
  taken: 'टेकन',
  taking: 'टेकिंग',
  talk: 'टॉक',
  talking: 'टॉकिंग',
  tapped: 'टैप्ड',
  target: 'टारगेट',
  team: 'टीम',
  tech: 'टेक',
  technical: 'टेक्निकल',
  telling: 'टेलिंग',
  template: 'टेम्पलेट',
  temporary: 'टेम्परेरी',
  term: 'टर्म',
  tested: 'टेस्टेड',
  text: 'टेक्स्ट',
  than: 'दैन',
  them: 'देम',
  they: 'दे',
  thing: 'थिंग',
  things: 'थिंग्स',
  thinking: 'थिंकिंग',
  third: 'थर्ड',
  though: 'दो',
  thought: 'थॉट',
  thread: 'थ्रेड',
  threshold: 'थ्रेशोल्ड',
  through: 'थ्रू',
  throughout: 'थ्रूआउट',
  throw: 'थ्रो',
  thumb: 'थंब',
  timeout: 'टाइमआउट',
  timestamp: 'टाइमस्टैंप',
  tiny: 'टाइनी',
  title: 'टाइटल',
  together: 'टुगेदर',
  toggle: 'टॉगल',
  token: 'टोकन',
  tokens: 'टोकन्स',
  told: 'टोल्ड',
  tone: 'टोन',
  took: 'टुक',
  top: 'टॉप',
  total: 'टोटल',
  touch: 'टच',
  toward: 'टुवर्ड',
  track: 'ट्रैक',
  traffic: 'ट्रैफ़िक',
  train: 'ट्रेन',
  transcript: 'ट्रांसक्रिप्ट',
  transfer: 'ट्रांसफ़र',
  transition: 'ट्रांज़िशन',
  translate: 'ट्रांसलेट',
  translation: 'ट्रांसलेशन',
  transmit: 'ट्रांसमिट',
  transparent: 'ट्रांसपेरेंट',
  trigger: 'ट्रिगर',
  triggered: 'ट्रिगर्ड',
  trim: 'ट्रिम',
  true: 'ट्रू',
  trust: 'ट्रस्ट',
  trying: 'ट्राइंग',
  tune: 'ट्यून',
  tuned: 'ट्यून्ड',
  turn: 'टर्न',
  turned: 'टर्न्ड',
  turning: 'टर्निंग',
  tutorial: 'ट्यूटोरियल',
  type: 'टाइप',
  typed: 'टाइप्ड',
  typing: 'टाइपिंग',
  ultra: 'अल्ट्रा',
  unable: 'अनेबल',
  understand: 'अंडरस्टैंड',
  undo: 'अनडू',
  unfortunately: 'अनफ़ॉर्चुनेटली',
  uniform: 'यूनिफ़ॉर्म',
  unique: 'यूनिक',
  unit: 'यूनिट',
  units: 'यूनिट्स',
  universal: 'यूनिवर्सल',
  unknown: 'अननोन',
  unless: 'अनलेस',
  unlock: 'अनलॉक',
  unlocked: 'अनलॉक्ड',
  until: 'अंटिल',
  upgrade: 'अपग्रेड',
  upgraded: 'अपग्रेडेड',
  upon: 'अपॉन',
  upper: 'अपर',
  urgent: 'अर्जेंट',
  usage: 'यूसेज',
  useful: 'यूज़फ़ुल',
  user: 'यूज़र',
  users: 'यूज़र्स',
  usual: 'यूज़ुअल',
  utility: 'यूटिलिटी',
  valid: 'वैलिड',
  validate: 'वैलिडेट',
  value: 'वैल्यू',
  values: 'वैल्यूज़',
  variable: 'वेरिएबल',
  verify: 'वेरीफ़ाई',
  verified: 'वेरीफ़ाइड',
  version: 'वर्ज़न',
  versus: 'वर्सेस',
  via: 'वाया',
  view: 'व्यू',
  visible: 'विज़िबल',
  vision: 'विज़न',
  visit: 'विज़िट',
  visual: 'विज़ुअल',
  vocal: 'वोकल',
  voices: 'वॉइसेज़',
  wait: 'वेट',
  waiting: 'वेटिंग',
  wake: 'वेक',
  walk: 'वॉक',
  wall: 'वॉल',
  wanted: 'वॉन्टेड',
  warm: 'वॉर्म',
  warmup: 'वॉर्मअप',
  warn: 'वॉर्न',
  warning: 'वॉर्निंग',
  watch: 'वॉच',
  water: 'वॉटर',
  wave: 'वेव',
  weak: 'वीक',
  web: 'वेब',
  webview: 'वेबव्यू',
  weekend: 'वीकेंड',
  well: 'वेल',
  went: 'वेंट',
  west: 'वेस्ट',
  whatever: 'व्हाटएवर',
  wheel: 'व्हील',
  whenever: 'व्हेनएवर',
  whereas: 'व्हेयरऐज़',
  whether: 'वेदर',
  while: 'व्हाइल',
  whisper: 'व्हिस्पर',
  white: 'व्हाइट',
  whole: 'होल',
  whose: 'हूज़',
  wide: 'वाइड',
  widget: 'विजेट',
  width: 'विड्थ',
  willing: 'विलिंग',
  wireless: 'वायरलेस',
  wish: 'विश',
  within: 'विदिन',
  word: 'वर्ड',
  words: 'वर्ड्स',
  worked: 'वर्क्ड',
  worker: 'वर्कर',
  worklet: 'वर्कलेट',
  world: 'वर्ल्ड',
  worry: 'वरी',
  worse: 'वर्स',
  worst: 'वर्स्ट',
  worth: 'वर्थ',
  wrap: 'रैप',
  writing: 'राइटिंग',
  written: 'रिटन',
  wrong: 'रॉन्ग',
  wrote: 'रोट',
  years: 'ईयर्स',
  yellow: 'येलो',
  yet: 'येट',
  yield: 'यील्ड',
  young: 'यंग',
  yours: 'योर्स',
  yourself: 'योरसेल्फ़',
  zone: 'ज़ोन',
  zoom: 'ज़ूम',
  pratham: 'प्रथम',
  medium: 'मीडियम',
  vercel: 'वर्सल',
  github: 'गिटहब',
  capacitor: 'कैपेसिटर',
  onnx: 'ऑनिक्स',
  wasm: 'वैज़्म',
  bhai: 'भाई',
  haan: 'हाँ',
  hang: 'हैंग',
  cost: 'कॉस्ट',
  temp: 'टेम्प',
  she: 'शी',
  we: 'वी',
  feel: 'फ़ील',
  feeling: 'फ़ीलिंग',
  after: 'आफ़्टर',
  effect: 'इफ़ेक्ट',
  effective: 'इफ़ेक्टिव',
  fact: 'फ़ैक्ट',
  fail: 'फ़ेल',
  fair: 'फ़ेयर',
  flow: 'फ़्लो',
  helpful: 'हेल्पफ़ुल',
  powerful: 'पावरफ़ुल',
  beautiful: 'ब्यूटीफ़ुल',
  said: 'सेड',
  made: 'मेड',
  paid: 'पेड',
  laid: 'लेड',
  dono: 'दोनों',
  donon: 'दोनों',
  teeno: 'तीनों',
  teenon: 'तीनों',
  charon: 'चारों',
  logon: 'लोगों',
  doston: 'दोस्तों',
  dinon: 'दिनों',
  saalon: 'सालों',
  mahinon: 'महीनों',
  baaton: 'बातों',
  kaamon: 'कामों',
  cheezon: 'चीज़ों',
  sharma: 'शर्मा',
  verma: 'वर्मा',
  gupta: 'गुप्ता',
  mishra: 'मिश्रा',
  shukla: 'शुक्ला',
  patel: 'पटेल',
  kumar: 'कुमार',
  singh: 'सिंह',
  khan: 'खान',
  priya: 'प्रिया',
  neha: 'नेहा',
  pooja: 'पूजा',
  rohit: 'रोहित',
  rahul: 'राहुल',
  ankit: 'अंकित',
  vikram: 'विक्रम',
  arjun: 'अर्जुन',
  aditya: 'आदित्य',
  baki: 'बाकी',
  baaki: 'बाकी',
  replaced: 'रिप्लेस्ड',
  broken: 'ब्रोकन',
  configuration: 'कॉन्फ़िगरेशन',
};

// Contractions map (resolved before punctuation stripping so apostrophes sound 100% natural)
const CONTRACTIONS_DEVANAGARI_MAP: Record<string, string> = {
  "don't": 'डोंट',
  "can't": 'कांट',
  "won't": 'वोंट',
  "isn't": 'इज़ंट',
  "aren't": 'आरंट',
  "wasn't": 'वॉज़ंट',
  "weren't": 'वरंट',
  "didn't": 'डिडंट',
  "doesn't": 'डज़ंट',
  "haven't": 'हैवंट',
  "hasn't": 'हैज़ंट',
  "hadn't": 'हैडंट',
  "wouldn't": 'वुडंट',
  "couldn't": 'कुडंट',
  "shouldn't": 'शुडंट',
  "mustn't": 'मसंट',
  "i'm": 'आई एम',
  "you're": 'यू आर',
  "we're": 'वी आर',
  "they're": 'दे आर',
  "he's": 'हीज़',
  "she's": 'शीज़',
  "it's": 'इट्स',
  "that's": 'दैट्स',
  "there's": 'देयर्स',
  "here's": 'हियर्स',
  "what's": 'व्हाट्स',
  "who's": 'हूज़',
  "where's": 'व्हेयर्स',
  "when's": 'व्हेन्स',
  "how's": 'हाउज़',
  "let's": 'लेट्स',
  "i've": 'आईव',
  "you've": 'यूव',
  "we've": 'वीव',
  "they've": 'देव',
  "i'll": 'आइल',
  "you'll": 'यूल',
  "we'll": 'वील',
  "they'll": 'देल',
  "he'll": 'हील',
  "she'll": 'शील',
  "it'll": 'इटल',
  "i'd": 'आइड',
  "you'd": 'यूड',
  "we'd": 'वीड',
  "they'd": 'देड',
  "ain't": 'एंट',
};

// Conversational Benglish (Romanized Bengali) to phonetic Devanagari lexicon
// Enables hi_IN-pratham-medium to speak Benglish smoothly & fluently offline!
const BENGLISH_DEVANAGARI_LEXICON: Record<string, string> = {
  ami: 'आमि',
  amar: 'आमार',
  amake: 'आमाके',
  amader: 'आमादेर',
  amra: 'आमरा',
  tumi: 'तुमि',
  tomar: 'तोमार',
  tomake: 'तोमाके',
  tomader: 'तोमादेर',
  tomra: 'तोमरा',
  apni: 'आपनि',
  apnar: 'आपनार',
  apnake: 'आपनाके',
  apnader: 'आपनादेर',
  apnara: 'आपनारा',
  tui: 'तुइ',
  tor: 'तोर',
  toke: 'तोके',
  shey: 'शे',
  tar: 'तार',
  take: 'ताके',
  ora: 'ओरा',
  tader: 'तादेर',
  tara: 'तारा',
  eta: 'एटा',
  ota: 'ओटा',
  sheta: 'शेटा',
  seta: 'शेटा',
  egulo: 'एगुलो',
  ogulo: 'ओगुलो',
  shegulo: 'शेगुलो',
  ekhon: 'एखोन',
  ekhoni: 'एखोनि',
  ekhono: 'एखोनो',
  tokhon: 'तोखोन',
  tokhoni: 'तोखोनि',
  kokhon: 'कोखोन',
  kokhono: 'कोखोनो',
  kakhono: 'कोखोनो',
  kobe: 'कोबे',
  keno: 'केनो',
  kothay: 'कोथाय',
  kothai: 'कोथाय',
  kothao: 'कोथाओ',
  kotha: 'कोथा',
  kemon: 'केमोन',
  kichu: 'किछु',
  kichui: 'किछुइ',
  shob: 'शोब',
  sob: 'शोब',
  shobai: 'शोबाइ',
  sobai: 'शोबाइ',
  shobkichu: 'शोबकिछु',
  sobkichu: 'शोबकिछु',
  shobshomoy: 'शोबशोमोय',
  sobshomoy: 'शोबशोमोय',
  keu: 'केउ',
  kew: 'केउ',
  ache: 'आछे',
  achen: 'आछेन',
  achi: 'आछि',
  acho: 'आछो',
  chilo: 'छिलो',
  chilam: 'छिलाम',
  chile: 'छिले',
  hobe: 'होबे',
  hobena: 'होबे ना',
  hoyeche: 'होयेछे',
  hoyece: 'होयेछे',
  hoiche: 'होयेछे',
  hoye: 'होये',
  hoy: 'होय',
  hoyegeche: 'होये गेछे',
  korchi: 'कोरछि',
  korcho: 'कोरछो',
  korche: 'कोरछे',
  korchen: 'कोरछेन',
  korechi: 'कोरेछि',
  korecho: 'कोरेछो',
  koreche: 'कोरेछे',
  korechen: 'कोरेछेन',
  korbo: 'कोरबो',
  korbe: 'कोरबे',
  korben: 'कोरबेन',
  koro: 'कोरो',
  korun: 'कोरुन',
  kore: 'कोरे',
  kora: 'कोरा',
  korte: 'कोरते',
  korlam: 'कोरलाम',
  korle: 'कोरले',
  parbo: 'पारबो',
  parbe: 'पारबे',
  parben: 'पारबेन',
  parchi: 'पारछि',
  parchina: 'पारछि ना',
  pare: 'पारे',
  paro: 'पारो',
  paren: 'पारेन',
  parlam: 'पारलाम',
  bolchi: 'बोलछि',
  bolcho: 'बोलछो',
  bolche: 'बोलछे',
  bolechi: 'बोलेछि',
  boleche: 'बोलेछे',
  bolbo: 'बोलबो',
  bolbe: 'बोलबे',
  bolben: 'बोलबेन',
  bolun: 'बोलुन',
  bolte: 'बोलते',
  bollam: 'बोल्लाम',
  tarpor: 'तारपोर',
  tarpore: 'तारपोरे',
  erpor: 'एरपोर',
  erpore: 'एरपोरे',
  bhalo: 'भालो',
  valo: 'भालो',
  kharap: 'खाराप',
  darun: 'दारुन',
  osadharon: 'ओसाधारोन',
  khub: 'खुब',
  onek: 'ओनेक',
  ektu: 'एकटु',
  ekta: 'एकटा',
  ekti: 'एकटि',
  duto: 'दुटो',
  tinte: 'तिनटे',
  charte: 'चारटे',
  panchta: 'पाँचटा',
  shudu: 'शुधु',
  shudhu: 'शुधु',
  sudhu: 'शुधु',
  kintu: 'किन्तु',
  tobe: 'तोबे',
  tai: 'ताइ',
  tahole: 'ताहोले',
  aar: 'आर',
  noi: 'नोय',
  noy: 'नोय',
  hoyto: 'होयतो',
  nishchoy: 'निश्चोय',
  oboshshoi: 'ओबोश्शोइ',
  obosshoi: 'ओबोश्शोइ',
  thak: 'थाक',
  thako: 'थाको',
  thakbe: 'थाकबे',
  thakbo: 'थाकबो',
  thake: 'थाके',
  thakun: 'थाकुन',
  theke: 'थेके',
  jaabo: 'जाबो',
  jabo: 'जाबो',
  jabe: 'जाबे',
  jacchi: 'जाच्छि',
  jacche: 'जाच्छे',
  gechi: 'गेछि',
  geche: 'गेछे',
  jete: 'जेते',
  ashchi: 'आसछि',
  aschi: 'आसछि',
  eshechi: 'एशेछि',
  esheche: 'एशेछे',
  ashbo: 'आसबो',
  ashbe: 'आसबे',
  asho: 'आशो',
  asun: 'आसुन',
  ashte: 'आसते',
  dekhi: 'देखि',
  dekhchi: 'देखछि',
  dekhechi: 'देखेछि',
  dekhbo: 'देखबो',
  dekhun: 'देखुन',
  dekhte: 'देखते',
  shunchi: 'शुनछि',
  shunechi: 'शुनेछि',
  shono: 'शोनो',
  shunun: 'शुनून',
  shunte: 'शुनते',
  janina: 'जानि ना',
  jani: 'जानि',
  jano: 'जानो',
  janen: 'जानेन',
  jante: 'जानते',
  bujhechi: 'बुझेछि',
  bujhchi: 'बुझछि',
  bujhlam: 'बुझलाम',
  bujhte: 'बुझते',
  bujhecho: 'बुझेछो',
  lagbe: 'लागबे',
  lagche: 'लागछे',
  lage: 'लागे',
  dorkar: 'दोरकार',
  proyojon: 'प्रोयोजोन',
  shomoy: 'शोमोय',
  somoy: 'शोमोय',
  shokal: 'शोकाल',
  sokal: 'शोकाल',
  dupur: 'दुपुर',
  bikel: 'बिकेल',
  shondha: 'शोन्धा',
  porshu: 'पोरशु',
  ekhane: 'एखाने',
  okhane: 'ओखाने',
  shekhane: 'शेखाने',
  diche: 'दिच्छे',
  dicchi: 'दिच्छि',
  diyechi: 'दियेछि',
  diyeche: 'दियेछे',
  diye: 'दिये',
  diyo: 'दियो',
  dao: 'दाओ',
  debo: 'देबो',
  debe: 'देबे',
  dite: 'दिते',
  nichi: 'निच्छि',
  nicchi: 'निच्छि',
  niyechi: 'नियेछि',
  niyeche: 'नियेछे',
  niye: 'निये',
  nao: 'नाओ',
  nebo: 'नेबो',
  nebe: 'नेबे',
  nite: 'निते',
  cholo: 'चोलो',
  cholche: 'चोलछे',
  cholbe: 'चोलबे',
  chalte: 'चोलते',
  bondho: 'बोन्धो',
  khulo: 'खुलो',
  khulun: 'खुलुन',
  khule: 'खुले',
  khulechi: 'खुलेछि',
  khulchi: 'खुलछि',
  khulte: 'खुलते',
  pathiyechi: 'पाठियेछि',
  pathachi: 'पाठाच्छि',
  pathacchi: 'पाठाच्छि',
  pathao: 'पाठाओ',
  pathate: 'पाठाते',
  dada: 'दादा',
  didi: 'दिदि',
  bondhu: 'बोन्धु',
  bari: 'बाड़ी',
  kaaj: 'काज',
  khabar: 'खाबार',
  jol: 'जोल',
  dhonnobad: 'धोन्नोबाद',
  nomoshkar: 'नोमोश्कार',
  biday: 'बिदाय',
  jodi: 'जोदि',
  jokhon: 'जोखोन',
  maane: 'माने',
  byapar: 'ब्यापार',
  bapar: 'ब्यापार',
  kono: 'कोनो',
  ebong: 'एबोंग',
  othoba: 'ओथोबा',
  shei: 'शेइ',
  ei: 'एइ',
  oi: 'ओइ',
  ekdom: 'एकदोम',
  akdom: 'एकदोम',
  prothom: 'प्रोथोम',
  shesh: 'शेष',
  notun: 'नोतुन',
  purono: 'पुरोनो',
  boro: 'बोड़ो',
  choto: 'छोटो',
  shundor: 'शुन्दोर',
  sundor: 'शुन्दोर',
  asole: 'आशोले',
  ashole: 'आशोले',
  taratari: 'ताड़ाताड़ि',
  aaste: 'आस्ते',
  dukkho: 'दुःखो',
  chinta: 'चिन्ता',
  shomoshya: 'शोमोश्या',
  somoshya: 'शोमोश्या',
  shomadhan: 'शोमाधान',
  uttor: 'उत्तोर',
  proshno: 'प्रोश्नो',
  shotti: 'शोत्ति',
  sotti: 'शोत्ति',
  bhabchi: 'भाबछि',
  bhebechi: 'भेबेछि',
  mone: 'मोने',
  jonno: 'जोन्नो',
  jonne: 'जोन्ने',
  shathe: 'शाथे',
  sathe: 'शाथे',
  moddhe: 'मोद्धे',
  upore: 'उपोरे',
  niche: 'निचे',
  samne: 'सामने',
  pichone: 'पिछोने',
  pashe: 'पाशे',
  bhitore: 'भितोरे',
  baire: 'बाइरे',
  dhore: 'धोरे',
  kache: 'काछे',
  dure: 'दूरे',
  likhte: 'लिखते',
  porte: 'पोड़ते',
  banate: 'बानाते',
  rakhte: 'राखते',
  chesta: 'चेष्टा',
  sohoj: 'शोहोज',
  kothin: 'कोठिन',
  beshi: 'बेशि',
  kom: 'कोम',
  aaro: 'आरो',
  aro: 'आरो',
  aage: 'आगे',
  pore: 'पोरे',
  abar: 'आबार',
  aabar: 'आबार',
  ekbar: 'एकबार',
  dubar: 'दुबार',
  koto: 'कोतो',
  gulo: 'गुलो',
  guli: 'गुलि',
  tei: 'तेइ',
  er: 'एर',
  ta: 'टा',
  ti: 'टि',
  te: 'ते',
  dekhe: 'देखे',
  janabo: 'जानाबो',
  janacchi: 'जानाच्छि',
  janiyechi: 'जानियेछि',
  janiyechhi: 'जानियेछि',
  pathabo: 'पाठाबो',
  pathiyechhi: 'पाठियेछि',
  korchhi: 'कोरछि',
  parchhi: 'पारछि',
  bolchhi: 'बोलछि',
  dekhchhi: 'देखछि',
  shunchhi: 'शुनछि',
  khachhi: 'खाच्छि',
  khacchi: 'खाच्छि',
  khabo: 'खाबो',
  kheto: 'खेतो',
  kheyechi: 'खेयेछि',
  hocche: 'होच्छे',
  hoche: 'होच्छे',
  hoyechhe: 'होयेछे',
  gechhe: 'गेछे',
  aschhe: 'आसछे',
  thakchhe: 'थाकछे',
  chhilo: 'छिलो',
  chhilam: 'छिलाम',
  chhile: 'छिले',
  bujhechhi: 'बुझेछि',
  korechhi: 'कोरेछि',
  diyechhi: 'दियेछि',
  niyechhi: 'नियेछि',
  peyechi: 'पेयेछि',
  peyechhi: 'पेयेछि',
  pabo: 'पाबो',
  pabe: 'पाबे',
  paben: 'पाबेन',
  bhulte: 'भुलते',
  kothaye: 'कोथाय',
  eita: 'एइटा',
  sheita: 'शेइटा',
  oita: 'ओइटा',
  jaccho: 'जाच्छो',
  jacchho: 'जाच्छो',
  aschho: 'आसछो',
  ascho: 'आसछो',
  shunchho: 'शुनछो',
  dekhchho: 'देखछो',
  bolchho: 'बोलछो',
  khachho: 'खाच्छो',
  bollo: 'बोल्लो',
  dekhlo: 'देखलो',
  korlo: 'कोरलो',
  pelo: 'पेलो',
  gelo: 'गेलो',
  elo: 'एलो',
  thaklo: 'थाकलो',
  taka: 'टाका',
  poisha: 'पोयशा',
  ajke: 'आजके',
  aajke: 'आजके',
};

// Exact Hindi spoken words for 0..100 so numbers (23, 32, 47, 85, 99, etc.) are read fluently
const HINDI_NUMBER_0_TO_100: readonly string[] = [
  'ज़ीरो', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
  'सौ',
];

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const DIGIT_SINGLE_WORD = ['ज़ीरो', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'];

function convertIntegerToHindiWords(numStr: string): string {
  const clean = numStr.replace(/,/g, '');
  if (!/^\d+$/.test(clean)) return numStr;

  // Leading-zero codes (OTP, phone numbers, IDs like "042") read digit-by-digit
  if (clean.length > 1 && clean.startsWith('0')) {
    return clean
      .split('')
      .map((d) => DIGIT_SINGLE_WORD[d.charCodeAt(0) - 48] || d)
      .join(' ');
  }

  const n = Number(clean);
  if (!Number.isFinite(n)) return numStr;
  if (n >= 0 && n <= 100) {
    return HINDI_NUMBER_0_TO_100[n];
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    const hWord = `${HINDI_NUMBER_0_TO_100[hundreds]} सौ`;
    return rem === 0 ? hWord : `${hWord} ${HINDI_NUMBER_0_TO_100[rem]}`;
  }
  if (n < 10000) {
    // Speak 4-digit years like 2024..2035 naturally: "दो हज़ार छब्बीस"
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    const tWord = `${HINDI_NUMBER_0_TO_100[thousands]} हज़ार`;
    if (rem === 0) return tWord;
    return `${tWord} ${convertIntegerToHindiWords(String(rem))}`;
  }
  // Long phone/ID numbers (>4 digits): Devanagari digits spaced cleanly
  if (clean.length >= 6) {
    return clean
      .split('')
      .map((d) => DIGIT_SINGLE_WORD[d.charCodeAt(0) - 48] || d)
      .join(' ');
  }
  return clean
    .split('')
    .map((d) => {
      const code = d.charCodeAt(0) - 48;
      return code >= 0 && code <= 9 ? DEVANAGARI_DIGITS[code] : d;
    })
    .join('');
}

function convertDecimalToHindiWords(wholeStr: string, fracStr: string): string {
  const whole = convertIntegerToHindiWords(wholeStr);
  const frac = fracStr
    .split('')
    .map((d) => DIGIT_SINGLE_WORD[d.charCodeAt(0) - 48] || d)
    .join(' ');
  return `${whole} पॉइंट ${frac}`;
}

// Direct Bengali Unicode (\u0980-\u09FF) -> Devanagari (\u0900-\u097F) phonetic transliterator
const BENGALI_CHAR_TO_DEVANAGARI: Record<string, string> = {
  // Signs
  '\u0981': 'ँ', // ঁ
  '\u0982': 'ंग', // ং (Bengali anusvara sounds like 'ng', e.g. বাংলা -> बांग्ला, ইংলিশ -> इंग्लिश)
  '\u0983': 'ः', // ঃ
  // Independent vowels
  '\u0985': 'ओ', // অ (Bengali inherent 'o' sounds far more natural as ओ/अ in Hindi TTS)
  '\u0986': 'आ', // আ
  '\u0987': 'इ', // ই
  '\u0988': 'ई', // ঈ
  '\u0989': 'उ', // উ
  '\u098A': 'ऊ', // ঊ
  '\u098B': 'ऋ', // ঋ
  '\u098F': 'ए', // এ
  '\u0990': 'ऐ', // ঐ
  '\u0993': 'ओ', // ও
  '\u0994': 'औ', // ঔ
  // Consonants
  '\u0995': 'क', '\u0996': 'ख', '\u0997': 'ग', '\u0998': 'घ', '\u0999': 'ङ',
  '\u099A': 'च', '\u099B': 'छ', '\u099C': 'ज', '\u099D': 'झ', '\u099E': 'ञ',
  '\u099F': 'ट', '\u09A0': 'ठ', '\u09A1': 'ड', '\u09A2': 'ढ', '\u09A3': 'ण',
  '\u09A4': 'त', '\u09A5': 'थ', '\u09A6': 'द', '\u09A7': 'ध', '\u09A8': 'न',
  '\u09AA': 'प', '\u09AB': 'फ', '\u09AC': 'ब', '\u09AD': 'भ', '\u09AE': 'म',
  '\u09AF': 'ज', '\u09B0': 'र', '\u09B2': 'ल',
  '\u09B6': 'श', '\u09B7': 'श', '\u09B8': 'श', '\u09B9': 'ह',
  '\u09DC': 'ड़', '\u09DD': 'ढ़', '\u09DF': 'य',
  '\u09CE': 'त्', // ৎ khanda ta
  // Matras
  '\u09BE': 'ा', '\u09BF': 'ि', '\u09C0': 'ी', '\u09C1': 'ु', '\u09C2': 'ू',
  '\u09C3': 'ृ', '\u09C7': 'े', '\u09C8': 'ै', '\u09CB': 'ो', '\u09CC': 'ौ',
  '\u09CD': '्', // Hasanta / Virama
  '\u09D7': 'ौ',
  // Bengali digits
  '\u09E6': '०', '\u09E7': '१', '\u09E8': '२', '\u09E9': '३', '\u09EA': '४',
  '\u09EB': '५', '\u09EC': '६', '\u09ED': '७', '\u09EE': '८', '\u09EF': '९',
};

const BENGALI_UNICODE_WORD_MAP: Record<string, string> = {
  'হ্যালো': 'हेलो',
  'স্যার': 'सर',
  'আমি': 'आमि',
  'এখন': 'एखोन',
  'বলতে': 'बोलते',
  'করতে': 'कोरते',
  'পারছি': 'पारछि',
  'ভালো': 'भालो',
  'কেমন': 'केमोन',
  'আছি': 'आछि',
  'আছেন': 'आछेन',
  'একসাথে': 'एकशाथे',
  'দুটোই': 'दुटोइ',
  'বাংলা': 'बांग्ला',
  'ইংলিশ': 'इंग्लिश',
  'এবং': 'एबोंग',
  'কিন্তু': 'किन्तु',
  'তাহলে': 'ताहोले',
  'সবাই': 'शोबाइ',
  'ধন্যবাদ': 'धोन्नोबाद',
  'নমস্কার': 'नोमोश्कार',
};

function transliterateBengaliUnicodeToDevanagari(text: string): string {
  if (!/[\u0980-\u09FF]/.test(text)) return text;
  const wordReplaced = text.replace(/[\u0980-\u09FF]+/g, (word) => {
    if (BENGALI_UNICODE_WORD_MAP[word]) {
      return BENGALI_UNICODE_WORD_MAP[word];
    }
    let out = '';
    for (let i = 0; i < word.length; i += 1) {
      const ch = word[i];
      // Bengali ya-phala (্ + য, e.g. হ্যালো, স্যার) pronounces as य, whereas word-initial য is ज
      if (ch === '\u09AF' && i > 0 && word[i - 1] === '\u09CD') {
        out += 'य';
      } else if (ch === '\u09B8' && i + 1 < word.length && word[i + 1] === '\u09CD') {
        // Bengali দন্ত্য স conjuncts (স্যার, স্টার্ট, সিস্টেম, স্ক্রিন) pronounce as dental 'स'
        out += 'स';
      } else {
        out += BENGALI_CHAR_TO_DEVANAGARI[ch] ?? '';
      }
    }
    return out;
  });
  return wordReplaced;
}

const UPPERCASE_LETTER_DEVANAGARI: Record<string, string> = {
  A: 'ए', B: 'बी', C: 'सी', D: 'डी', E: 'ई', F: 'एफ़', G: 'जी',
  H: 'एच', I: 'आई', J: 'जे', K: 'के', L: 'एल', M: 'एम', N: 'एन',
  O: 'ओ', P: 'पी', Q: 'क्यू', R: 'आर', S: 'एस', T: 'टी', U: 'यू',
  V: 'वी', W: 'डब्ल्यू', X: 'एक्स', Y: 'वाई', Z: 'ज़ेड',
};

// O(1) word-level memoization cache so repeated words convert in nanoseconds!
const WORD_PHONETIC_CACHE = new Map<string, string>();
const WORD_PHONETIC_CACHE_MAX = 2048;

function cacheWordResult(key: string, value: string): string {
  if (WORD_PHONETIC_CACHE.size >= WORD_PHONETIC_CACHE_MAX) {
    const oldest = WORD_PHONETIC_CACHE.keys().next().value;
    if (oldest !== undefined) WORD_PHONETIC_CACHE.delete(oldest);
  }
  WORD_PHONETIC_CACHE.set(key, value);
  return value;
}

/**
 * Upgraded universal Roman (Hinglish + Benglish + English) to Devanagari phonetic transliterator.
 * Handles:
 * - Lexicon hits (Hinglish + English + Benglish + Acronyms + Contractions)
 * - Uppercase acronyms ("HTML", "JSON", "HTTP", "OTP", "RAM")
 * - English G2P patterns: Magic-E vowel lengthening ("save"->"सेव", "code"->"कोड", "pipe"->"पाइप"),
 *   soft c/g ("ce/ci/cy"->"स", "ge/gi/gy/dge"->"ज"), "-tch"->"च", "-kn"->"न", "-wr"->"र",
 *   word-final "-y"->"ी" ("happy"->"हैपी"), "-ing"->"िंग", "-tion"->"शन", "-sion"->"ज़न", "-ture"->"चर".
 * - Zero Latin `[A-Za-z]` characters left in output.
 */
function transliterateRomanWordToDevanagari(word: string): string {
  const lower = word.toLowerCase();

  if (CONTRACTIONS_DEVANAGARI_MAP[lower]) {
    return CONTRACTIONS_DEVANAGARI_MAP[lower];
  }
  if (HINGLISH_DEVANAGARI_LEXICON[lower]) {
    return HINGLISH_DEVANAGARI_LEXICON[lower];
  }
  if (BENGLISH_DEVANAGARI_LEXICON[lower]) {
    return BENGLISH_DEVANAGARI_LEXICON[lower];
  }
  if (ACRONYM_DEVANAGARI_MAP[lower]) {
    return ACRONYM_DEVANAGARI_MAP[lower];
  }

  const cached = WORD_PHONETIC_CACHE.get(word);
  if (cached !== undefined) {
    return cached;
  }

  // Uppercase acronyms (2–5 chars like "HTML", "JSON", "OTP", "CPU", "SSD")
  if (/^[A-Z]{2,5}$/.test(word)) {
    const spelled = word
      .split('')
      .map((ch) => UPPERCASE_LETTER_DEVANAGARI[ch] || '')
      .join(' ');
    return cacheWordResult(word, spelled);
  }

  // Strip stray internal apostrophes (e.g. "o'clock")
  const alphaOnly = lower.replace(/'/g, '');
  if (!alphaOnly) return '';

  // Heuristic: distinguish native Hindi/Benglish Romanized words from English words
  const isLikelyIndicWord =
    /(?:aa|ee|oo|kh|gh|chh|jh|bh|dh|wala|wali|wale|unga|ungi|enge|oon|iye|ao|karo|koro|chhi|chhe|chho|chi|cho|che|bo|be|ben|lam|len|te|na|ta|ti|ya|yi|ka|ki|ke|ko|se|ne|mein|hoon|hai|hain|gulo|guli)$/i.test(
      alphaOnly
    ) &&
    !/(?:tion|sion|ture|ment|able|ible|ness|less|ing|ight|ould|ough|cious|tious|ful|ship|ward|wise|ance|ence|ced|ked|ped|ted|ded|ate|ize|ise|ly)$/i.test(
      alphaOnly
    );

  let normalized = alphaOnly;

  if (!isLikelyIndicWord) {
    // English G2P pre-normalization (runs in microseconds)
    normalized = normalized
      // Initial silent clusters
      .replace(/^kn/, 'n')
      .replace(/^wr/, 'r')
      .replace(/^ps/, 's')
      .replace(/^wh/, 'w')
      // Common English endings & clusters
      .replace(/ation$/, 'eshan')
      .replace(/cious$/, 'shas')
      .replace(/tious$/, 'shas')
      .replace(/tion$/, 'shan')
      .replace(/sion$/, 'zan')
      .replace(/ture$/, 'char')
      .replace(/dge/g, 'j')
      .replace(/tch/g, 'ch')
      .replace(/igh/g, 'ai')
      .replace(/ough/g, 'o')
      .replace(/ould/g, 'ud')
      .replace(/alk/g, 'ok')
      .replace(/all$/g, 'ol')
      .replace(/ing$/, 'i~g') // marker for nasal िंग
      .replace(/anced$/, 'enst')
      .replace(/enced$/, 'enst')
      .replace(/aced$/, 'est')
      .replace(/iced$/, 'aist')
      .replace(/oced$/, 'ost')
      .replace(/uced$/, 'yust')
      .replace(/ance$/, 'ens')
      .replace(/ence$/, 'ens')
      .replace(/([td])ed$/, '$1ed')
      .replace(/ced$/, 'st')
      .replace(/([pkfs]|sh|ch|x)ed$/, '$1t')
      .replace(/([lmnrvyzbjg])ed$/, '$1d')
      .replace(/ment$/, 'ment')
      .replace(/able$/, 'ebal')
      .replace(/ible$/, 'ibal')
      .replace(/ness$/, 'nes')
      .replace(/less$/, 'les')
      .replace(/ful$/, 'ful')
      .replace(/ious$/, 'ias')
      .replace(/eous$/, 'ias')
      .replace(/ous$/, 'as')
      .replace(/ph/g, 'f')
      .replace(/ck/g, 'k')
      .replace(/qu/g, 'kw')
      .replace(/x/g, 'ks')
      // Soft c before e, i, y -> s
      .replace(/c(?=[eiy])/g, 's')
      // Soft g before e, i, y at start/end clusters (avoid breaking common hard-g like "get/give")
      .replace(/ge$/g, 'j')
      .replace(/gy$/g, 'ji')
      // Word-final consonant + y -> long 'ee' ("happy"->"hapi", "smoothly"->"smoothli", "battery"->"bateri")
      .replace(/([bcdfghjklmnpqrstvwz])y$/, '$1ee')
      // Medial y between consonants in English ("sync"->"sink", "myth"->"mith", "crypt"->"kript")
      .replace(/([bcdfghjklmnpqrstvwxz])y(?=[bcdfghjklmnpqrstvwxz])/g, '$1i')
      // Magic-E vowel lengthening BEFORE dropping trailing silent 'e':
      // e.g. "save"->"sev", "code"->"kod", "pipe"->"paip", "mute"->"myut", "rate"->"ret"
      .replace(/a([bcdfghjklmnpqrstvwz])e$/, 'e$1')
      .replace(/i([bcdfghjklmnpqrstvwz])e$/, 'ai$1')
      .replace(/o([bcdfghjklmnpqrstvwz])e$/, 'o$1')
      .replace(/u([bcdfghjklmnpqrstvwz])e$/, 'yu$1')
      // Trailing unstressed -er / -or ("faster", "speaker", "monitor", "filter") -> -ar
      .replace(/([bcdfghjklmnpqrstvwz])[eo]r$/, '$1ar')
      // Drop remaining silent trailing 'e' on words > 3 chars
      .replace(/^(.{2,}[bcdfghjklmnpqrstvwz])e$/, '$1');
  } else {
    normalized = normalized
      .replace(/ck/g, 'k')
      .replace(/qu/g, 'kw')
      .replace(/x/g, 'ks');
  }

  // Collapse doubled consonants ("ll" -> "l", "ss" -> "s", "tt" -> "t", "pp" -> "p")
  normalized = normalized.replace(/([bcdfghjklmnpqrstvwxz])\1+/g, '$1');

  const consonants: Array<[string, string]> = [
    ['ksh', 'क्ष'],
    ['chh', 'छ'],
    ['sh', 'श'],
    ['zh', 'ज़'],
    ['kh', 'ख'],
    ['gh', 'घ'],
    ['ch', 'च'],
    ['jh', 'झ'],
    ['th', 'थ'],
    ['dh', 'ध'],
    ['ph', isLikelyIndicWord ? 'फ' : 'फ़'],
    ['bh', 'भ'],
    ['ny', 'न्य'],
    ['ng', 'ंग'],
    ['~g', 'ंग'],
    ['k', 'क'],
    ['c', 'क'],
    ['g', 'ग'],
    ['j', 'ज'],
    ['t', 'ट'],
    ['d', 'ड'],
    ['n', 'न'],
    ['p', 'प'],
    ['f', 'फ़'],
    ['b', 'ब'],
    ['m', 'म'],
    ['y', 'य'],
    ['r', 'र'],
    ['l', 'ल'],
    ['v', 'व'],
    ['w', 'व'],
    ['s', 'स'],
    ['z', 'ज़'],
    ['h', 'ह'],
  ];

  const standaloneVowels: Array<[string, string]> = [
    ['aa', 'आ'],
    ['ee', 'ई'],
    ['ea', 'ई'],
    ['ii', 'ई'],
    ['oo', 'ऊ'],
    ['uu', 'ऊ'],
    ['ai', isLikelyIndicWord ? 'ऐ' : 'आइ'],
    ['ay', 'ए'],
    ['au', 'औ'],
    ['aw', 'ऑ'],
    ['oi', 'ऑय'],
    ['oy', 'ऑय'],
    ['ou', 'आउ'],
    ['ow', 'आउ'],
    ['a', 'अ'],
    ['i', 'इ'],
    ['u', 'उ'],
    ['e', 'ए'],
    ['o', 'ओ'],
  ];

  const matras: Array<[string, string]> = [
    ['aa', 'ा'],
    ['ee', 'ी'],
    ['ea', 'ी'],
    ['ii', 'ी'],
    ['oo', 'ू'],
    ['uu', 'ू'],
    ['ai', isLikelyIndicWord ? 'ै' : 'ाइ'],
    ['ay', 'े'],
    ['au', 'ौ'],
    ['aw', 'ॉ'],
    ['oi', 'ॉय'],
    ['oy', 'ॉय'],
    ['ou', 'ाउ'],
    ['ow', 'ो'],
    ['a', ''],
    ['i', 'ि'],
    ['u', 'ु'],
    ['e', 'े'],
    ['o', 'ो'],
  ];

  let i = 0;
  let out = '';
  let prevWasConsonant = false;

  while (i < normalized.length) {
    const rest = normalized.slice(i);

    let matchedConsonant = false;
    for (const [lat, rawDev] of consonants) {
      if (rest.startsWith(lat)) {
        if (prevWasConsonant && lat !== '~g' && lat !== 'ng') {
          out += '्';
        }
        const dev =
          isLikelyIndicWord && lat === 't'
            ? 'त'
            : isLikelyIndicWord && lat === 'd'
              ? 'द'
              : rawDev;
        out += dev;
        i += lat.length;
        prevWasConsonant = lat !== '~g' && lat !== 'ng';
        matchedConsonant = true;
        break;
      }
    }
    if (matchedConsonant) continue;

    let matchedVowel = false;
    const vowelTable = prevWasConsonant ? matras : standaloneVowels;
    for (const [lat, dev] of vowelTable) {
      if (rest.startsWith(lat)) {
        // In Romanized Hinglish/Benglish, word-final written 'a' after a consonant is ALWAYS aa-kar ('ा')
        if (isLikelyIndicWord && prevWasConsonant && lat === 'a' && i === normalized.length - 1) {
          out += 'ा';
        } else {
          out += dev;
        }
        i += lat.length;
        prevWasConsonant = false;
        matchedVowel = true;
        break;
      }
    }
    if (matchedVowel) continue;

    i += 1;
  }

  return cacheWordResult(word, out);
}

// Fast lookup sets for context-aware homograph disambiguation (English vs Hinglish vs Benglish)
const ENGLISH_CONTEXT_PRE_IS = new Set([
  'this', 'that', 'it', 'what', 'who', 'where', 'when', 'how', 'there', 'here',
  'she', 'he', 'jarvis', 'status', 'bridge', 'voice', 'mode', 'camera', 'battery',
  'wifi', 'bluetooth', 'timer', 'alarm', 'weather', 'system', 'server', 'screen',
  'file', 'app', 'device', 'phone', 'laptop', 'pc', 'flashlight', 'torch', 'model',
  'audio', 'video', 'everything', 'nothing', 'something', 'internet', 'network',
  'temp', 'temperature', 'time', 'cost', 'speed', 'price', 'date', 'name', 'value',
  'level', 'result', 'output', 'input', 'reply', 'answer', 'message', 'update',
  'filter', 'gate', 'sound', 'mic', 'speaker', 'volume', 'brightness', 'latency',
]);
const HINDI_CONTEXT_PRE_THE = new Set([
  'rahe', 'gaye', 'aaye', 'liye', 'diye', 'kiye', 'huye', 'hue', 'baje', 'log',
  'woh', 'wo', 'hum', 'aap', 'tum', 'sab', 'kitne', 'kahan', 'kyun', 'kaise',
  'kaun', 'nahi', 'bhi', 'hi', 'pehle', 'kal', 'wahan', 'yahan', 'karne', 'bolne',
  'baith', 'khade', 'sote', 'rehte', 'chale', 'mile', 'dekhe', 'sune', 'lage',
]);
const ENGLISH_CONTEXT_POST_IS = new Set([
  'a', 'an', 'the', 'not', 'now', 'ready', 'done', 'set', 'active', 'online',
  'offline', 'connected', 'working', 'running', 'paused', 'enabled', 'disabled',
  'open', 'closed', 'muted', 'locked', 'available', 'complete', 'completed',
  'good', 'great', 'fine', 'true', 'false', 'very', 'too', 'still', 'already',
  'currently', 'starting', 'loading', 'listening', 'speaking', 'updating',
]);
const ENGLISH_CONTEXT_POST_MAIN = new Set([
  'screen', 'menu', 'window', 'file', 'thread', 'page', 'button', 'panel',
  'server', 'branch', 'loop', 'view', 'tab', 'app', 'setting', 'settings',
  'point', 'reason', 'issue', 'problem', 'goal', 'idea', 'part', 'thing',
]);
const ENGLISH_CONTEXT_PRE_TO = new Set([
  'want', 'need', 'going', 'how', 'ready', 'unable', 'able', 'try', 'trying',
  'failed', 'connected', 'connect', 'connecting', 'set', 'switch', 'switching',
  'change', 'changing', 'back', 'go', 'come', 'coming', 'talk', 'talking',
  'speak', 'speaking', 'reply', 'replying', 'respond', 'responding', 'listen',
  'listening', 'add', 'added', 'move', 'moving', 'moved', 'used', 'have', 'has',
  'had', 'like', 'love', 'help', 'welcome', 'close', 'open', 'start', 'easy',
  'hard', 'time', 'way', 'here', 'due', 'up', 'refer', 'referring', 'point',
  'pointing', 'send', 'sent', 'turn', 'turning', 'compare', 'compared', 'next',
]);
const ENGLISH_CONTEXT_POST_TO = new Set([
  'the', 'a', 'an', 'my', 'your', 'our', 'this', 'that', 'me', 'you', 'us', 'it',
  'open', 'close', 'start', 'stop', 'play', 'pause', 'send', 'check', 'fix',
  'use', 'run', 'make', 'get', 'set', 'create', 'delete', 'save', 'update',
  'connect', 'switch', 'enable', 'disable', 'speak', 'talk', 'read', 'write',
  'show', 'find', 'search', 'call', 'be', 'do', 'have', 'see', 'hear', 'know',
  'help', 'work', 'continue', 'restart', 'install', 'download', 'upload',
  'verify', 'test', 'confirm', 'explain', 'protect', 'improve', 'reduce', 'resolve',
  'remove', 'replace', 'reset', 'resume', 'share', 'sync', 'translate', 'understand',
  'validate', 'configure', 'change', 'build', 'clean', 'load', 'record', 'listen',
  'spotify', 'youtube', 'whatsapp', 'instagram', 'telegram', 'gmail', 'google',
  'chrome', 'jarvis', 'gemini', 'piper', 'wifi', 'bluetooth', 'music', 'audio',
  'video', 'file', 'files', 'home', 'office', 'sleep', 'settings',
]);
const ENGLISH_CONTEXT_PRE_ME = new Set([
  'tell', 'let', 'give', 'show', 'help', 'ask', 'for', 'with', 'to', 'excuse',
  'call', 'text', 'message', 'remind', 'notify', 'send', 'hear', 'see', 'join',
  'follow', 'trust', 'stop', 'watch', 'between', 'from', 'about', 'by',
]);
const ENGLISH_CONTEXT_POST_HI = new Set([
  'sir', 'jarvis', 'there', 'everyone', 'friend', 'boss', 'bro', 'all', 'team',
]);
const ENGLISH_CONTEXT_PRE_DO = new Set([
  'i', 'you', 'we', 'they', 'to', 'can', 'will', 'would', 'could', 'should',
  'how', 'what', 'why', 'when', 'where', 'please', 'just', 'let',
]);
const ENGLISH_CONTEXT_POST_DO = new Set([
  'you', 'not', 'it', 'this', 'that', 'so', 'now', 'here', 'we', 'they', 'i',
]);
const ENGLISH_CONTEXT_PRE_ARE = new Set([
  'you', 'we', 'they', 'there', 'here', 'what', 'how', 'where', 'who', 'which',
  'systems', 'files', 'apps', 'messages', 'settings', 'contacts', 'all', 'both',
  'these', 'those', 'things', 'steps',
]);
const ENGLISH_CONTEXT_POST_ARE = new Set([
  'you', 'we', 'they', 'not', 'now', 'ready', 'done', 'set', 'active', 'online',
  'connected', 'working', 'running', 'enabled', 'disabled', 'open', 'closed',
  'good', 'great', 'fine', 'here', 'there', 'available', 'the', 'a', 'all',
]);
const HINDI_CONJUNCTION_PRE_KI = new Set([
  'hai', 'hain', 'tha', 'thi', 'the', 'chahte', 'chahta', 'chahti', 'bola',
  'boli', 'kaha', 'bataya', 'bata', 'pata', 'samjha', 'dekha', 'suna', 'lagta',
  'lagti', 'taaki', 'kyunki', 'isse', 'jaise', 'matlab', 'ho', 'hoga', 'sakta',
  'sakti', 'sakte', 'ummeed', 'chahiye', 'kiya', 'socha', 'maana', 'yaad',
]);
const ENGLISH_CONTEXT_POST_HE = new Set([
  'is', 'was', 'has', 'had', 'will', 'would', 'can', 'could', 'should', 'did',
  'does', 'said', 'told', 'asked', 'went', 'came', 'got', 'made', 'knows',
  'wants', 'needs', 'likes', 'looks', 'feels', 'seems', 'works', 'runs',
  'just', 'also', 'never', 'always', 'only', 'still', 'already', 'may', 'might', 'must',
]);
const ENGLISH_CONTEXT_PRE_HE = new Set([
  'what', 'where', 'when', 'why', 'how', 'if', 'that', 'then', 'because',
  'think', 'know', 'said', 'told', 'see', 'saw', 'and', 'but', 'so',
]);
const HINDI_OR_CONTEXT_WORDS = new Set([
  'kya', 'kuch', 'kuchh', 'ek', 'koi', 'kaun', 'kahan', 'kab', 'kaise', 'kitna',
  'bata', 'batao', 'bol', 'bolo', 'thoda', 'zyada', 'nahi', 'nahin', 'bhi',
  'phir', 'haan', 'abhi', 'yahan', 'wahan', 'uska', 'iska', 'mera', 'tera', 'aapka',
]);
const ENGLISH_CONTEXT_PRE_US = new Set([
  'with', 'for', 'to', 'let', 'tell', 'join', 'help', 'give', 'show', 'ask',
  'between', 'from', 'about', 'near', 'around', 'contact',
]);

function resolveContextualHomograph(
  lower: string,
  prevLower: string,
  nextLower: string
): string | null {
  switch (lower) {
    case 'ki':
      if (HINDI_CONJUNCTION_PRE_KI.has(prevLower)) {
        return 'कि';
      }
      return 'की';

    case 'he':
      if (ENGLISH_CONTEXT_POST_HE.has(nextLower) || ENGLISH_CONTEXT_PRE_HE.has(prevLower)) {
        return 'ही';
      }
      return 'है';

    case 'or':
      if (HINDI_OR_CONTEXT_WORDS.has(prevLower) || HINDI_OR_CONTEXT_WORDS.has(nextLower)) {
        return 'और';
      }
      return 'ऑर';

    case 'is':
      if (ENGLISH_CONTEXT_PRE_IS.has(prevLower) || ENGLISH_CONTEXT_POST_IS.has(nextLower)) {
        return 'इज़';
      }
      return 'इस';

    case 'main':
      if (prevLower === 'the' || ENGLISH_CONTEXT_POST_MAIN.has(nextLower)) {
        return 'मेन';
      }
      return 'मैं';

    case 'to':
      if (ENGLISH_CONTEXT_PRE_TO.has(prevLower) || ENGLISH_CONTEXT_POST_TO.has(nextLower)) {
        return 'टू';
      }
      return 'तो';

    case 'me':
      if (ENGLISH_CONTEXT_PRE_ME.has(prevLower)) {
        return 'मी';
      }
      return 'में';

    case 'hi':
      if (!prevLower || ENGLISH_CONTEXT_POST_HI.has(nextLower)) {
        return 'हाय';
      }
      return 'ही';

    case 'do':
      if (ENGLISH_CONTEXT_PRE_DO.has(prevLower) || ENGLISH_CONTEXT_POST_DO.has(nextLower)) {
        return 'डू';
      }
      return 'दो';

    case 'are':
      if (ENGLISH_CONTEXT_PRE_ARE.has(prevLower) || ENGLISH_CONTEXT_POST_ARE.has(nextLower)) {
        return 'आर';
      }
      return 'अरे';

    case 'the':
      if (HINDI_CONTEXT_PRE_THE.has(prevLower) || !nextLower) {
        return 'थे';
      }
      return 'द';

    case 'us':
      if (ENGLISH_CONTEXT_PRE_US.has(prevLower)) {
        return 'अस';
      }
      return 'उस';

    case 'i':
      return 'आई';

    case 'a':
      return 'अ';

    case 'e':
      return 'ए';

    case 'o':
      return 'ओ';

    default:
      return null;
  }
}

/**
 * Splits camelCase / PascalCase / hyphenated compounds ("Wi-Fi", "auto-start", "LiveCamera")
 * into speakable tokens so every part converts smoothly to Devanagari.
 */
function expandCompoundToken(token: string): string[] {
  const lower = token.toLowerCase();
  if (
    CONTRACTIONS_DEVANAGARI_MAP[lower] ||
    HINGLISH_DEVANAGARI_LEXICON[lower] ||
    BENGLISH_DEVANAGARI_LEXICON[lower] ||
    ACRONYM_DEVANAGARI_MAP[lower]
  ) {
    return [token];
  }
  // Split camelCase ("autoStart" -> ["auto", "Start"], "PCBridge" -> ["PC", "Bridge"])
  const splitCamel = token
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  return splitCamel.split(/\s+/).filter(Boolean);
}

/**
 * Ultra-fast (< 0.5ms) Hinglish / Benglish / English / Bengali-script -> Devanagari phonetic
 * preprocessor specifically tuned for offline `hi_IN-pratham-medium` Piper TTS:
 * - Visible chat text is NEVER modified; this runs strictly inside the TTS pipeline.
 * - Normalizes currency, time, decimals, percentages, technical units, versions, ordinals,
 *   numbers (0–9999), abbreviations, contractions, and Bengali Unicode script.
 * - Resolves English/Hinglish/Benglish homographs using immediate neighbor context.
 * - Guarantees 0% Latin `[A-Za-z]` or Bengali `[\u0980-\u09FF]` leakage so `espeak -l hi`
 *   never drops into robotic British English mid-sentence.
 */
export function prepareHinglishTextForPiper(cleanedText: string): string {
  if (!cleanedText) return '';

  // 1. Transliterate any Bengali Unicode script to Devanagari first
  let text = transliterateBengaliUnicodeToDevanagari(cleanedText);

  // 2. Normalize punctuation, symbols, currency, times, versions, units, decimals, ordinals, & numbers
  text = text
    .replace(/[।॥]/g, '. ')
    .replace(/\bWi-?Fi\b/gi, 'वाईफ़ाई')
    .replace(/\bE-?mail\b/gi, 'ईमेल')
    .replace(/([A-Za-z])-([A-Za-z])/g, '$1 $2')
    .replace(/&/g, ' एंड ')
    .replace(/\+/g, ' प्लस ')
    .replace(/@/g, ' एट ')
    // Common titles/abbreviations so periods don't trigger mid-phrase stops
    .replace(/\bDr\.\s*/gi, 'डॉक्टर ')
    .replace(/\bMr\.\s*/gi, 'मिस्टर ')
    .replace(/\bMrs\.\s*/gi, 'मिसेज़ ')
    .replace(/\bMs\.\s*/gi, 'मिस ')
    .replace(/\bvs\.\s*/gi, 'वर्सेस ')
    .replace(/\be\.g\.\s*/gi, 'जैसे ')
    .replace(/\bi\.e\.\s*/gi, 'यानी ')
    .replace(/\betc\.?/gi, 'वगैरह')
    // Version tags ("v4.2" -> "वर्ज़न चार पॉइंट दो")
    .replace(/\bv(\d+)\.(\d+)\b/gi, (_, a: string, b: string) => `वर्ज़न ${convertDecimalToHindiWords(a, b)}`)
    // Currency ("₹500", "Rs. 500", "$20")
    .replace(/(?:₹|Rs\.?\s*)(\d+(?:,\d+)*)(?:\.(\d+))?/gi, (_, w: string, f?: string) =>
      f ? `${convertDecimalToHindiWords(w, f)} रुपये ` : `${convertIntegerToHindiWords(w)} रुपये `
    )
    .replace(/\$(\d+(?:,\d+)*)(?:\.(\d+))?/g, (_, w: string, f?: string) =>
      f ? `${convertDecimalToHindiWords(w, f)} डॉलर ` : `${convertIntegerToHindiWords(w)} डॉलर `
    )
    // Clock times ("10:30 AM" / "7:05")
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h: string, m: string) => {
      const hourWord = convertIntegerToHindiWords(h);
      const minNum = Number(m);
      if (minNum === 0) return `${hourWord} बजे`;
      return `${hourWord} बजकर ${convertIntegerToHindiWords(String(minNum))}`;
    })
    // Temperature ("32°C", "98.6°F")
    .replace(/(\d+)(?:\.(\d+))?\s*°\s*([CF])\b/gi, (_, w: string, f: string | undefined, unit: string) => {
      const num = f ? convertDecimalToHindiWords(w, f) : convertIntegerToHindiWords(w);
      return `${num} डिग्री ${unit.toUpperCase() === 'C' ? 'सेल्सियस' : 'फ़ारेनहाइट'} `;
    })
    // Percentages ("40%", "98.6%")
    .replace(/(\d+)(?:\.(\d+))?\s*%/g, (_, w: string, f?: string) =>
      f ? `${convertDecimalToHindiWords(w, f)} परसेंट ` : `${convertIntegerToHindiWords(w)} परसेंट `
    )
    // Numeric units ("16kHz", "500ms", "2.2x", "60MB", "128GB", "10fps")
    .replace(
      /\b(\d+(?:\.\d+)?)\s*(kHz|MHz|GHz|Hz|ms|ns|fps|KB|MB|GB|TB|km|cm|mm|kg|mg|x)\b/gi,
      (_, num: string, unit: string) => {
        const [w, f] = num.split('.');
        const spokenNum = f ? convertDecimalToHindiWords(w, f) : convertIntegerToHindiWords(w);
        const u = unit.toLowerCase();
        const unitMap: Record<string, string> = {
          khz: 'किलोहर्ट्ज़',
          mhz: 'मेगाहर्ट्ज़',
          ghz: 'गीगाहर्ट्ज़',
          hz: 'हर्ट्ज़',
          ms: 'मिलीसेकंड',
          ns: 'नैनोसेकंड',
          fps: 'एफ़ पी एस',
          kb: 'के बी',
          mb: 'एम बी',
          gb: 'जी बी',
          tb: 'टी बी',
          km: 'किलोमीटर',
          cm: 'सेंटीमीटर',
          mm: 'मिलीमीटर',
          kg: 'किलो',
          mg: 'मिलीग्राम',
          x: 'गुना',
        };
        return `${spokenNum} ${unitMap[u] || ''}`;
      }
    )
    // Ordinals ("1st", "2nd", "3rd", "4th")
    .replace(/\b1st\b/gi, 'फ़र्स्ट')
    .replace(/\b2nd\b/gi, 'सेकंड')
    .replace(/\b3rd\b/gi, 'थर्ड')
    .replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (_, n: string) => `${convertIntegerToHindiWords(n)}वां`)
    // Slashes between words ("Hinglish/Benglish" -> "Hinglish या Benglish", "24/7" -> "चौबीस सात")
    .replace(/\b(\d+)\/(\d+)\b/g, (_, a: string, b: string) => `${convertIntegerToHindiWords(a)} ${convertIntegerToHindiWords(b)}`)
    .replace(/([A-Za-z])\/([A-Za-z])/g, '$1 $2')
    // Multi-dot IP addresses / multi-part versions ("192.168.1.5" -> "... डॉट ...")
    .replace(/\b\d+(?:\.\d+){2,}\b/g, (dotted) =>
      dotted
        .split('.')
        .map((part) => convertIntegerToHindiWords(part))
        .join(' डॉट ')
    )
    // Remaining decimals ("4.2", "0.58")
    .replace(/\b(\d+)\.(\d+)\b/g, (_, w: string, f: string) => convertDecimalToHindiWords(w, f))
    // Remaining integers (including comma-grouped like "1,500")
    .replace(/\b\d+(?:,\d+)*\b/g, (numMatch) => convertIntegerToHindiWords(numMatch))
    // Clean punctuation spacing
    .replace(/([.!?])(?=[^\s.!?])/g, '$1 ')
    .replace(/,(?=[^\s])/g, ', ');

  // 3. Tokenize Roman words with neighbor context for O(N) single-pass contextual conversion
  const tokenRegex = /[A-Za-z]+(?:'[A-Za-z]+)?/g;
  const matches: Array<{ text: string; lower: string; start: number; end: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(text)) !== null) {
    matches.push({
      text: match[0],
      lower: match[0].toLowerCase(),
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  if (matches.length === 0) {
    return text.replace(/\s+/g, ' ').trim();
  }

  let result = '';
  let cursor = 0;

  for (let idx = 0; idx < matches.length; idx += 1) {
    const cur = matches[idx];
    result += text.slice(cursor, cur.start);
    cursor = cur.end;

    const prevLower = idx > 0 ? matches[idx - 1].lower : '';
    const nextLower = idx + 1 < matches.length ? matches[idx + 1].lower : '';

    // Check contractions first ("don't", "it's", "I'm", "let's")
    if (CONTRACTIONS_DEVANAGARI_MAP[cur.lower]) {
      result += CONTRACTIONS_DEVANAGARI_MAP[cur.lower];
      continue;
    }

    const hasPossessive = /'s$/i.test(cur.text);
    const cleanToken = hasPossessive ? cur.text.slice(0, -2) : cur.text;
    const cleanLower = cleanToken.toLowerCase();

    // Context-aware homograph resolution ("is", "main", "to", "me", "hi", "do", "are", "us", "i", "a", "e")
    const contextual = resolveContextualHomograph(cleanLower, prevLower, nextLower);
    if (contextual !== null) {
      result += contextual + (hasPossessive ? 'स' : '');
      continue;
    }

    // Direct lexicon hit (Hinglish, English, Benglish, Acronym)
    const directHit =
      HINGLISH_DEVANAGARI_LEXICON[cleanLower] ||
      BENGLISH_DEVANAGARI_LEXICON[cleanLower] ||
      ACRONYM_DEVANAGARI_MAP[cleanLower];

    if (directHit) {
      result += directHit + (hasPossessive ? 'स' : '');
      continue;
    }

    // Compound camelCase expansion + universal G2P transliteration
    const subParts = expandCompoundToken(cleanToken);
    const converted = subParts.map((part) => transliterateRomanWordToDevanagari(part)).join(' ');
    result += converted + (hasPossessive ? 'स' : '');
  }

  result += text.slice(cursor);

  // Final safeguard: strip any stray isolated apostrophes/Latin letters if anything escaped
  return result
    .replace(/[A-Za-z]/g, '')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sanitizes an array of IPA phoneme characters produced by `piper_phonemize -l hi`
 * and encodes a single contiguous VITS phoneme ID sequence:
 * `[1 (^), 0 (_), id0, 0, id1, 0, ..., 2 ($)]`
 */
export function sanitizePhonemesForHindiVits(
  phonemes: string[],
  phonemeIdMap: Record<string, number[]>
): number[] {
  const mappedChars: string[] = [];

  for (let i = 0; i < phonemes.length; i += 1) {
    const ch = phonemes[i];

    switch (ch) {
      case 'ɹ':
      case 'ɻ':
      case 'ʀ':
        mappedChars.push('ɾ');
        break;
      case 'w':
      case 'v':
        mappedChars.push('ʋ');
        break;
      case 'ɒ':
        mappedChars.push('ɔ');
        break;
      case 'æ':
        mappedChars.push('ɛ');
        break;
      case 'ɜ':
      case 'ɞ':
      case 'ɐ':
        mappedChars.push('ə');
        break;
      case 'ɚ':
        mappedChars.push('ə', 'ɾ');
        break;
      case 'ɑ':
        mappedChars.push('a');
        break;
      case 'ᵻ':
      case 'ɨ':
        mappedChars.push('ɪ');
        break;
      case 'ð':
        mappedChars.push('d');
        break;
      case 'θ':
        mappedChars.push('t', 'ʰ');
        break;
      default:
        mappedChars.push(ch);
        break;
    }
  }

  // Single BOS (1) at start and single EOS (2) at end — never inject BOS/EOS mid-tensor
  const ids: number[] = [1, 0];
  for (let i = 0; i < mappedChars.length; i += 1) {
    const ch = mappedChars[i];
    const mapped = phonemeIdMap[ch];
    if (mapped && mapped.length > 0) {
      for (const id of mapped) {
        ids.push(id, 0);
      }
    }
  }
  ids.push(2);
  return ids;
}
