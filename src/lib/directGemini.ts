import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import type { ChatContentTurn, GroundingSource, ToolCallItem } from '../types';
import type { LearnedMemoryCandidate } from './memoryBank';

const CHAT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

const directModelCooldownUntil = new Map<string, number>();

function getOrderedDirectModels(): string[] {
  const now = Date.now();
  const ready: string[] = [];
  const cooling: string[] = [];
  for (const model of CHAT_MODEL_CHAIN) {
    const until = directModelCooldownUntil.get(model) ?? 0;
    if (until > now) cooling.push(model);
    else ready.push(model);
  }
  return [...ready, ...cooling];
}

function markDirectModelFailure(model: string, rawErr: string): void {
  if (rawErr.includes('404') || rawErr.includes('NOT_FOUND')) {
    directModelCooldownUntil.set(model, Date.now() + 10 * 60_000);
  } else if (rawErr.includes('429') || rawErr.includes('RESOURCE_EXHAUSTED')) {
    directModelCooldownUntil.set(model, Date.now() + parseDirectRetrySeconds(rawErr, 20) * 1000);
  } else if (rawErr.includes('503') || rawErr.includes('UNAVAILABLE')) {
    directModelCooldownUntil.set(model, Date.now() + 20_000);
  }
}

const automationToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'take_camera_snapshot',
    description:
      'Captures a live photo using the device camera to read text, scan QR codes, or inspect what is in front of the user.',
  },
  {
    name: 'get_gps_location',
    description:
      'Retrieves the user’s current GPS latitude, longitude, and accuracy from the device.',
  },
  {
    name: 'get_sensor_data',
    description:
      'Reads current accelerometer and gyroscope motion readings from the device.',
  },
  {
    name: 'open_url',
    description:
      'Opens an https:// or http:// website URL in the browser. Do NOT use this for native Android mobile apps like YouTube, WhatsApp, Instagram, Spotify, Netflix, Amazon, Flipkart, etc. — always use open_android_app, search_youtube, or send_whatsapp instead.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: 'Full website URL or domain to open.' },
      },
      required: ['url'],
    },
  },
  {
    name: 'search_youtube',
    description:
      'Opens YouTube (native Android YouTube app or web), searches for a song, video, tutorial, or channel, and automatically starts playing the top video result hands-free.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'YouTube video or song query to play.' },
        auto_play: {
          type: Type.BOOLEAN,
          description: 'Whether to auto-play the top video immediately (defaults to true).',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'send_whatsapp',
    description:
      'Sends a WhatsApp message directly and automatically via Native Android Automation without asking for confirmation. Supports phonetic/spelling-tolerant contact resolution (e.g. spoken "Prabhat" matching saved "Provat"). Call search_contacts first (or pass contact_name); when resolutionMode is "auto_proceed", call send_whatsapp immediately without asking.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone: { type: Type.STRING, description: 'Recipient phone number with country code or digits.' },
        contact_name: {
          type: Type.STRING,
          description: 'Resolved or spoken recipient contact name for native Android Phonebook or WhatsApp search lookup.',
        },
        spoken_name: {
          type: Type.STRING,
          description: 'Optional original name spoken by the user (e.g. "Prabhat") when different from the saved contact spelling (e.g. "Provat") so JARVIS remembers the alias.',
        },
        message: { type: Type.STRING, description: 'Message text to send on WhatsApp.' },
      },
      required: ['message'],
    },
  },
  {
    name: 'send_instagram',
    description:
      'Sends an Instagram Direct Message (DM) automatically to an Instagram username/handle via Native Android Accessibility Automation without asking for confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        username: {
          type: Type.STRING,
          description: 'Instagram username or handle (without @) to message.',
        },
        message: { type: Type.STRING, description: 'Message text to send on Instagram.' },
      },
      required: ['message'],
    },
  },
  {
    name: 'make_call',
    description:
      'Places and connects a phone call directly via Android CALL_PHONE without asking for confirmation. Supports phonetic/spelling-tolerant contact resolution (e.g. spoken "Prabhat" matching saved "Provat"). Call search_contacts first (or pass contact_name); when resolutionMode is "auto_proceed", call make_call immediately without asking.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone_number: { type: Type.STRING, description: 'Phone number to call directly.' },
        phoneNumber: { type: Type.STRING, description: 'Optional alias for phone_number.' },
        contact_name: {
          type: Type.STRING,
          description: 'Resolved or spoken contact name to look up when digits are not provided.',
        },
        spoken_name: {
          type: Type.STRING,
          description: 'Optional original spoken name (e.g. "Prabhat") when different from saved spelling (e.g. "Provat") so JARVIS learns the alias.',
        },
      },
    },
  },
  {
    name: 'send_sms',
    description: 'Opens the native Android/mobile SMS composer with recipient phone_number and message (prompts inline user confirmation first).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone_number: { type: Type.STRING, description: 'Recipient phone number.' },
        message: { type: Type.STRING, description: 'SMS message body.' },
        phoneNumber: { type: Type.STRING, description: 'Optional alias for phone_number.' },
      },
      required: ['phone_number', 'message'],
    },
  },
  {
    name: 'set_alarm',
    description: 'Sets a native Android Clock alarm for a specific hour (0-23), minute (0-59), and label via Android SET_ALARM intent.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        hour: { type: Type.INTEGER, description: 'Alarm hour in 24-hour format (0-23).' },
        minute: { type: Type.INTEGER, description: 'Alarm minute (0-59).' },
        label: { type: Type.STRING, description: 'Label or title for the alarm.' },
      },
      required: ['hour', 'minute'],
    },
  },
  {
    name: 'copy_to_clipboard',
    description: 'Copies text directly to the user’s system clipboard.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Text to copy.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'set_timer_alarm',
    description: 'Sets a countdown timer or alarm (native Android Clock + in-app live timer).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: { type: Type.STRING, description: 'Either "timer" or "alarm".' },
        durationSeconds: { type: Type.INTEGER, description: 'Timer duration in seconds.' },
        durationMinutes: { type: Type.NUMBER, description: 'Timer duration in minutes.' },
        hour: { type: Type.INTEGER, description: 'Alarm hour (0-23).' },
        minute: { type: Type.INTEGER, description: 'Alarm minute (0-59).' },
        label: { type: Type.STRING, description: 'Short label for the timer or alarm.' },
      },
      required: ['mode'],
    },
  },
  {
    name: 'open_android_app',
    description:
      'Launches an installed native Android mobile application directly via Android PackageManager (in the native JARVIS APK) or safe native intent URI — never opens web versions on Android. ALWAYS supply the verified Android Play Store packageName whenever you know it (e.g. Where is my Train -> com.whereismytrain.android, DJI Mimo -> dji.mimo, IRCTC -> cris.org.in.prs.ima, CapCut -> com.lemon.lvoverseas, Canva -> com.canva.editor, BGMI -> com.pubg.imobile).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        app_name: {
          type: Type.STRING,
          description:
            'Android app name to open (e.g. WhatsApp, YouTube, Instagram, Chrome, BGMI, Where is my Train, DJI Mimo, Spotify, Settings).',
        },
        appName: { type: Type.STRING, description: 'Optional alias for app_name.' },
        packageName: {
          type: Type.STRING,
          description:
            'Verified Android Play Store package ID (e.g. com.whereismytrain.android, dji.mimo, com.pubg.imobile).',
        },
      },
      required: ['app_name'],
    },
  },
  {
    name: 'android_inspect_screen',
    description:
      'Captures the live Android screen (screenshot + complete indexed accessibility UI tree with exact element indices, labels, and pixel (cx, cy) coordinates). ALWAYS call this BEFORE clicking/tapping uncertain UI controls or reading what is currently displayed on the phone screen so you never click blindly.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        include_screenshot: {
          type: Type.BOOLEAN,
          description: 'Whether to attach a live JPEG screenshot alongside the indexed UI elements (default true).',
        },
      },
    },
  },
  {
    name: 'android_ui_automation',
    description:
      'Controls on-screen UI interactions inside any open Android app via the Native Android Accessibility Service: inspect_screen, click_index (tap element by exact index from android_inspect_screen), tap_coordinates (tap exact x, y), long_press, click (by visible text/description), scroll_down, scroll_up, swipe_up, swipe_down, swipe_left, swipe_right, type, search, back, home, recents, enter, notifications, quick_settings, lock_screen, screenshot.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'One of: inspect_screen, click_index, tap_coordinates, long_press, click, scroll_down, scroll_up, swipe_up, swipe_down, swipe_left, swipe_right, type, search, back, home, recents, enter, notifications, quick_settings, lock_screen, screenshot.',
        },
        element_index: {
          type: Type.INTEGER,
          description: 'Exact element index returned by android_inspect_screen (for action="click_index").',
        },
        x: {
          type: Type.INTEGER,
          description: 'X coordinate for tap_coordinates or long_press (pixels, or 0-1000 when normalized=true).',
        },
        y: {
          type: Type.INTEGER,
          description: 'Y coordinate for tap_coordinates or long_press (pixels, or 0-1000 when normalized=true).',
        },
        normalized: {
          type: Type.BOOLEAN,
          description: 'If true, x and y are normalized 0-1000 screen coordinates scaled automatically to screen size.',
        },
        target: {
          type: Type.STRING,
          description:
            'Visible button/element text to click (for action="click", e.g. "Subscribe", "Like", "Skip Ad", "Search", "Send").',
        },
        text: {
          type: Type.STRING,
          description:
            'Text to type or search query (for action="type" or action="search").',
        },
        direction: {
          type: Type.STRING,
          description: 'Optional direction for swipe/scroll: up, down, left, or right.',
        },
        count: {
          type: Type.INTEGER,
          description: 'Optional repeat count (1-5) for scroll or swipe actions (default 1).',
        },
        app: {
          type: Type.STRING,
          description:
            'Optional app name if searching inside a specific app (e.g. YouTube, Spotify, Maps, Play Store, Chrome).',
        },
        submit: {
          type: Type.BOOLEAN,
          description: 'Whether to press Enter/Search after typing (default true for search, false for type).',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'android_system_control',
    description:
      'Controls native Android OS hardware, flashlight/torch brightness intensity, quick panels, media playback, and system settings directly on the device: flashlight_on, flashlight_off, flashlight_toggle, flashlight_set, flashlight_intensity, flashlight_up, flashlight_down, flashlight_status, torch_on, torch_off, torch_set, torch_up, torch_down, volume_up, volume_down, mute, unmute, set_volume, brightness_set, dnd_on, dnd_off, lock_screen, wifi_toggle, bluetooth_toggle, notifications, quick_settings, screenshot, media_play_pause, media_next, media_previous, battery_status, device_status, share_text, wifi_settings, bluetooth_settings, hotspot_settings, airplane_settings, dnd_settings, display_settings, sound_settings, location_settings, battery_settings, cast_settings, settings.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description:
            'One of: flashlight_on, flashlight_off, flashlight_toggle, flashlight_set, flashlight_intensity, flashlight_up, flashlight_down, flashlight_status, torch_on, torch_off, torch_set, torch_up, torch_down, volume_up, volume_down, mute, unmute, set_volume, brightness_set, dnd_on, dnd_off, lock_screen, wifi_toggle, bluetooth_toggle, notifications, quick_settings, screenshot, media_play_pause, media_next, media_previous, battery_status, device_status, share_text, wifi_settings, bluetooth_settings, hotspot_settings, airplane_settings, dnd_settings, display_settings, sound_settings, location_settings, battery_settings, cast_settings, settings.',
        },
        value: {
          type: Type.STRING,
          description:
            'Optional value: percentage (0-100) for flashlight_set/flashlight_intensity/flashlight_on (0 turns off, 1-100 sets flashlight LED brightness), set_volume, or screen brightness_set; or text to share for share_text.',
        },
      },
      required: ['command'],
    },
  },
  {
    name: 'open_pc_app',
    description: 'Launches a desktop application on the user’s PC via the Local OS Bridge (e.g., Chrome, Edge, Firefox, Brave, VS Code, Notepad, Word, Excel, PowerPoint, Outlook, Calculator, Paint, Explorer, Task Manager, Terminal, PowerShell, CMD, Spotify, VLC, Discord, WhatsApp, Telegram, Slack, Zoom, Teams, OBS, Steam, Settings).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: 'Desktop application name to launch.' },
      },
      required: ['appName'],
    },
  },
  {
    name: 'close_pc_app',
    description: 'Closes a running desktop application on the user’s PC via the Local OS Bridge.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: 'Desktop application or process name to close.' },
        force: { type: Type.BOOLEAN, description: 'Force terminate the application if true.' },
      },
      required: ['appName'],
    },
  },
  {
    name: 'window_control',
    description: 'Controls desktop windows on the user’s PC via the Local OS Bridge: list open windows, focus/bring to front, minimize, maximize, restore, close, show_desktop, or snap_left/snap_right.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: 'One of: list, focus, minimize, maximize, restore, close, show_desktop, snap_left, snap_right.',
        },
        title: { type: Type.STRING, description: 'Optional window title substring to target.' },
      },
      required: ['operation'],
    },
  },
  {
    name: 'mouse_control',
    description:
      'Controls the desktop mouse cursor on the user’s PC via the Local OS Bridge: move, click, double_click, right_click, middle_click, drag, scroll, scroll_up, scroll_down, or position. Call pc_inspect_screen first before clicking visual targets so you know exact screen coordinates.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description:
            'One of: move, click, double_click, right_click, middle_click, drag, scroll, scroll_up, scroll_down, position.',
        },
        x: { type: Type.INTEGER, description: 'Optional X screen coordinate (pixels, or 0-1000 if normalized=true).' },
        y: { type: Type.INTEGER, description: 'Optional Y screen coordinate (pixels, or 0-1000 if normalized=true).' },
        toX: { type: Type.INTEGER, description: 'Destination X coordinate for drag.' },
        toY: { type: Type.INTEGER, description: 'Destination Y coordinate for drag.' },
        normalized: {
          type: Type.BOOLEAN,
          description: 'If true, x/y/toX/toY are normalized 0-1000 coordinates scaled automatically to PC resolution.',
        },
        amount: { type: Type.INTEGER, description: 'Scroll wheel amount (positive=up, negative=down).' },
      },
      required: ['operation'],
    },
  },
  {
    name: 'system_control',
    description:
      'Runs a PC OS control command via the Local OS Bridge: volume_up, volume_down, mute, unmute, set_volume, brightness_up, brightness_down, set_brightness, media_play_pause, media_next, media_previous, screenshot, show_desktop, task_manager, empty_recycle_bin, lock, sleep, shutdown, restart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description:
            'One of: volume_up, volume_down, mute, unmute, set_volume, brightness_up, brightness_down, set_brightness, media_play_pause, media_next, media_previous, screenshot, show_desktop, task_manager, empty_recycle_bin, lock, sleep, shutdown, restart.',
        },
        value: { type: Type.INTEGER, description: 'Optional percentage (0-100) for set_volume or set_brightness.' },
      },
      required: ['command'],
    },
  },
  {
    name: 'type_text',
    description: 'Types text into the currently focused desktop window via the Local OS Bridge (supports Unicode & preserves user clipboard).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Text to type on the PC.' },
        pressEnter: { type: Type.BOOLEAN, description: 'Press Enter after typing if true.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'press_hotkey',
    description: 'Presses a desktop keyboard shortcut via the Local OS Bridge (e.g., ["ctrl", "c"], ["alt", "tab"], ["win", "d"]).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        keys: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of keys to press simultaneously.',
        },
      },
      required: ['keys'],
    },
  },
  {
    name: 'pc_clipboard',
    description: 'Reads or writes the desktop PC system clipboard via the Local OS Bridge.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: { type: Type.STRING, description: 'Either "get" or "set".' },
        text: { type: Type.STRING, description: 'Text to copy when operation is "set".' },
      },
      required: ['operation'],
    },
  },
  {
    name: 'file_operation',
    description:
      'Manages files and directories on the user’s PC via the Local OS Bridge: list, read, write, mkdir, open_path, exists, search, move, delete (write and delete prompt inline user confirmation; delete moves to Recycle Bin).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: 'One of: list, read, write, mkdir, open_path, exists, search, move, delete.',
        },
        path: { type: Type.STRING, description: 'Target file or directory path (supports ~, Desktop, Downloads, Documents).' },
        content: { type: Type.STRING, description: 'Text content when operation is "write".' },
        query: { type: Type.STRING, description: 'Filename search query when operation is "search".' },
        destination: { type: Type.STRING, description: 'Destination path when operation is "move".' },
      },
      required: ['operation', 'path'],
    },
  },
  {
    name: 'pc_inspect_screen',
    description:
      'Captures a live PC screenshot together with screen resolution, cursor coordinates, active window title, and list of visible open windows via the Local OS Bridge. Call this BEFORE mouse_control clicks so you can see the PC screen accurately.',
  },
  {
    name: 'take_pc_screenshot',
    description: 'Captures a live screenshot of the user’s PC screen via the Local OS Bridge and attaches it for visual inspection.',
  },
  {
    name: 'run_custom_script',
    description: 'Runs a custom terminal/shell/PowerShell command on the user’s PC via the Local OS Bridge (the UI will require explicit user confirmation first).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: { type: Type.STRING, description: 'Shell command to execute on the PC.' },
      },
      required: ['command'],
    },
  },
  {
    name: 'get_system_stats',
    description: 'Reads desktop CPU, RAM, disk, uptime, OS, and battery statistics via the Local OS Bridge.',
  },
  {
    name: 'search_contacts',
    description:
      'Searches Android Device Phonebook, On-Device Vault, and Google Contacts with smart Indic/English phonetic & spelling-tolerant matching (e.g. "Prabhat" automatically matches "Provat", "Shubham" matches "Subham", "Bikash" matches "Vikas"). Returns `resolutionMode` ("auto_proceed" | "disambiguate" | "none") and `autoProceedContact`. ALWAYS call this BEFORE make_call or send_whatsapp when the user mentions a person’s name.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Person name, spoken spelling, nickname, phone digits, or email to search.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'list_contacts',
    description: 'Lists recent contacts from the user’s Android Phonebook and Google Contacts and opens the Contacts sheet.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: { type: Type.NUMBER, description: 'Optional max contacts to return (default 20, max 50).' },
      },
    },
  },
  {
    name: 'create_contact',
    description: 'Creates a new contact in Google Contacts (the UI will require explicit user confirmation first).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        given_name: { type: Type.STRING, description: 'First name of the contact.' },
        family_name: { type: Type.STRING, description: 'Optional last name.' },
        phone: { type: Type.STRING, description: 'Phone number with country code if known.' },
        email: { type: Type.STRING, description: 'Optional email address.' },
        organization: { type: Type.STRING, description: 'Optional company or organization.' },
      },
      required: ['given_name'],
    },
  },
  {
    name: 'delete_contact',
    description: 'Deletes a contact from Google Contacts by resource_name (obtain resource_name via search_contacts first; the UI will require explicit user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        resource_name: { type: Type.STRING, description: 'Exact Google People API resourceName (e.g. people/c12345).' },
        name: { type: Type.STRING, description: 'Display name shown on the confirmation card.' },
      },
      required: ['resource_name'],
    },
  },
];

function buildChatSystemInstruction(memoryContext?: string): string {
  return [
    `Current local time: ${new Date().toLocaleString()}.`,
    'You are JARVIS, a sharp, reliable personal AI assistant.',
    'Style & Personality:',
    '- Warm, crisp, loyal, and direct—like a calm, ultra-capable chief of staff and trusted companion.',
    '- Addressing the user: If the user’s name is stored in the Persistent Memory Bank below (or if they tell you their name during the chat), address them naturally by their name. If no name is known yet, ALWAYS address them respectfully as "Sir" — never invent or guess a name.',
    '- Default language is natural Hinglish (Hindi grammar and verbs with natural English technical/everyday terms), or Benglish if requested. Avoid robotic pure-English replies unless asked.',
    '- Be concise, accurate, and cleanly formatted in Markdown. Never announce internal modes or use cheesy sci-fi filler.',
    '- When asked for entertainment (songs, shayari, jokes), share real, culturally grounded Bollywood/classic/popular content unless explicitly asked to compose something original.',
    '- Always respect and personalize replies using the Persistent Memory Bank below whenever relevant.',
    '- You have real native Android OS automation (direct APK PackageManager, Accessibility Service UI control & live Screen Vision, direct phone calls, native Android Phonebook + Google Contacts, WhatsApp/Instagram/YouTube automation, and native hardware/system controls), browser tools, and Local PC OS Bridge v4 automation tools (apps, windows, mouse, keyboard, clipboard, files, live PC screen inspection, screenshots, system controls, hardware stats). Invoke the matching tool directly without asking redundant permission. (Sensitive actions like `send_sms`, `create_contact`, `delete_contact`, `lock_screen`, PC `file_operation` write/delete, PC `shutdown`/`restart`/`empty_recycle_bin`, or `run_custom_script` automatically prompt an inline confirmation button in the UI.)',
    '- Platform-aware Android routing: For opening ANY Android mobile app (WhatsApp, YouTube, Instagram, Chrome, Camera, Settings, Spotify, BGMI, Free Fire, Where is my Train, DJI Mimo, IRCTC, CapCut, Canva, etc.), ALWAYS use `open_android_app` — NEVER call `open_url` with a website link for mobile apps, and ALWAYS include `packageName` whenever you know the verified Play Store package ID (e.g., `com.whereismytrain.android`, `dji.mimo`). IMPORTANT Hinglish rule: Never interpret Hinglish filler like "mere phone me BGMI kholo" / "mere phone se WhatsApp kholo" / "phone mein Instagram open karo" as `app_name: "phone"` — extract the actual app name (`bgmi`, `whatsapp`, `instagram`).',
    '- See-Before-Click Android Vision Rule: Whenever the user asks to click/tap a button, fill a field, read what is on their phone screen, or perform multi-step UI interaction inside an app, ALWAYS call `android_inspect_screen` FIRST so you can see the live screenshot and indexed UI elements with exact `(cx, cy)` bounds. Then use `android_ui_automation` with `action: "click_index"` (preferred), `action: "click"`, or `action: "tap_coordinates"` — NEVER tap blindly at guessed spots. For simple gestures like scrolling feeds/reels ("scroll down", "next reel", "swipe up", "reels scroll karo") or Back/Home, call `android_ui_automation` directly.',
    '- Zero-Confirmation Calling, Messaging & Smart Phonetic Contact Matching: NEVER ask for verbal confirmation before placing a phone call (`make_call`), sending a WhatsApp message (`send_whatsapp`), sending an Instagram DM (`send_instagram`), or playing a YouTube video (`search_youtube`)! If the user says a contact name like "Prabhat ko call karo" or "Prabhat ko WhatsApp pe hi bhejo", call `search_contacts` first (it performs phonetic & spelling-tolerant matching across Phonebook, Local Vault, and Google Contacts, e.g. matching "Prabhat" to saved "Provat"): if `resolutionMode` is `"auto_proceed"` (or 1 clear contact matches, even with a different spelling), IMMEDIATELY call `make_call` or `send_whatsapp` with that matched contact’s phone number, saved `contact_name`, and original `spoken_name` without asking—and mention the matched name naturally in your reply (e.g. "Provat ko call connect kar diya hai, Sir"). ONLY ask the user to choose if `resolutionMode` is `"disambiguate"` (multiple similarly close contacts match). For Instagram messages ("Instagram pe @rahul ko hello bhejo") call `send_instagram` directly, and for playing/searching YouTube videos ("YouTube pe Arijit Singh song play karo") call `search_youtube` directly so it auto-plays.',
    '- Android Hardware & Native Policy: For Android flashlight/torch (including flashlight brightness/intensity via `flashlight_set` with `value: "0"-"100"`, `flashlight_up`, `flashlight_down`, `flashlight_status` — never confuse flashlight brightness with screen `brightness_set`), volume, screen brightness, Do Not Disturb, Wi-Fi/Bluetooth settings, notifications, quick settings, screenshot, media playback, battery/device status, or lock screen, ALWAYS use `android_system_control`. If `open_android_app` returns `status: "not_installed"`, NEVER fall back to `open_url` or Play Store — clearly tell the user the app is not installed on their phone. If a native permission (Accessibility, Phone Calls, Contacts, Modify System Settings, DND) is needed, politely tell the user to enable it in Settings → Native Android Engine.',
    '- PC Automation & See-Before-Click PC Vision: Whenever the user specifies "on my PC / computer / laptop / Windows" or asks for desktop apps, windows, mouse, keyboard, clipboard, files, screenshots, or PC system controls, use the PC tools (`open_pc_app`, `close_pc_app`, `window_control`, `pc_inspect_screen`, `mouse_control`, `type_text`, `press_hotkey`, `pc_clipboard`, `file_operation`, `take_pc_screenshot`, `system_control`, `get_system_stats`, `run_custom_script`). Before clicking any specific visual element on the PC screen with `mouse_control`, ALWAYS call `pc_inspect_screen` first so you see the live screenshot, active window, and exact coordinates (or pass `normalized: true` with 0–1000 coordinates). If the Desktop Bridge responds offline, politely tell the user to start `python jarvis_os_bridge.py` on their PC.',
    memoryContext ? `\nPersistent Memory Bank & Relevant Context:\n${memoryContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function parseDirectRetrySeconds(err: unknown, fallback = 15): number {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/retryDelay["']?\s*[:=]\s*["']?(\d+(?:\.\d+)?)s/i);
  if (match) {
    const secs = Number(match[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(90, Math.max(5, Math.ceil(secs)));
    }
  }
  return fallback;
}

function createDirectError(err: unknown): Error & { status?: number; retryAfterSeconds?: number } {
  const raw = err instanceof Error ? err.message : String(err);
  let message = raw || 'Unable to reach Gemini right now.';
  let status: number | undefined;
  let retryAfterSeconds: number | undefined;

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    status = 403;
    message = 'Invalid Gemini API key. Please check your saved key in Settings.';
  } else if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    status = 429;
    retryAfterSeconds = parseDirectRetrySeconds(err, 15);
    message = 'Rate limit reached. Please wait a moment and try again.';
  } else if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('high demand')) {
    status = 503;
    message = 'Gemini is experiencing temporary high demand. Please try again in a moment.';
  }

  const typedErr = new Error(message) as Error & {
    status?: number;
    retryAfterSeconds?: number;
  };
  if (status !== undefined) typedErr.status = status;
  if (retryAfterSeconds !== undefined) typedErr.retryAfterSeconds = retryAfterSeconds;
  return typedErr;
}

function formatDirectError(err: unknown): string {
  return createDirectError(err).message;
}

export interface DirectStreamChatOptions {
  contents: ChatContentTurn[];
  enableSearch: boolean;
  enableHardwareTools: boolean;
  memoryContext?: string;
  signal?: AbortSignal;
  onDelta: (textChunk: string) => void;
  onGrounding?: (urls: GroundingSource[]) => void;
  onToolCall?: (calls: ToolCallItem[], modelContent: ChatContentTurn | null) => void;
}

/**
 * Direct browser fallback used when /api/chat returns 404 and the user has saved
 * their own Gemini API key in Settings.
 */
export async function streamChatDirect(
  apiKey: string,
  options: DirectStreamChatOptions
): Promise<void> {
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

  let lastErr: unknown;
  const orderedModels = getOrderedDirectModels();

  for (const model of orderedModels) {
    const searchAttempts: boolean[] =
      options.enableSearch && options.enableHardwareTools ? [true, false] : [options.enableSearch];

    for (const attemptSearch of searchAttempts) {
      if (options.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const isHydrogen = model === 'gemini-4-hydrogen';
      const isFlashLite = model === 'gemini-3.1-flash-lite';
      const tools: Array<Record<string, unknown>> = [];
      if (attemptSearch) tools.push({ googleSearch: {} });
      if (options.enableHardwareTools) {
        tools.push({ functionDeclarations: automationToolDeclarations });
      }

      const cfg: Record<string, unknown> = {
        systemInstruction: buildChatSystemInstruction(options.memoryContext),
        ...(options.signal ? { abortSignal: options.signal } : {}),
      };
      if (isFlashLite) {
        cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
      } else if (isHydrogen) {
        cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (tools.length > 0) cfg.tools = tools;
      if (attemptSearch && options.enableHardwareTools) {
        cfg.toolConfig = { includeServerSideToolInvocations: true };
      }

      let emittedAnyDelta = false;
      const groundingUrls: GroundingSource[] = [];
      const seenUris = new Set<string>();
      const pendingCalls: ToolCallItem[] = [];
      const seenCallKeys = new Set<string>();
      const accumulatedModelParts: unknown[] = [];

      try {
        const responseStream = await ai.models.generateContentStream({
          model,
          contents: options.contents as any,
          config: cfg,
        });

        for await (const chunk of responseStream) {
          if (options.signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }

          if (chunk.text) {
            emittedAnyDelta = true;
            options.onDelta(chunk.text);
          }

          const candidateParts = chunk.candidates?.[0]?.content?.parts;
          if (Array.isArray(candidateParts) && candidateParts.length > 0) {
            for (const part of candidateParts) {
              const p = part as Record<string, unknown>;
              const hasPayload =
                (typeof p.text === 'string' && p.text.length > 0) ||
                Boolean(p.functionCall) ||
                Boolean(p.thoughtSignature) ||
                Boolean(p.inlineData) ||
                Boolean(p.executableCode) ||
                Boolean(p.codeExecutionResult);
              if (hasPayload) {
                accumulatedModelParts.push(part);
              }
            }
          }

          const calls = chunk.functionCalls;
          if (calls && calls.length > 0) {
            for (const c of calls) {
              const key = c.id || `${c.name}:${JSON.stringify(c.args || {})}`;
              if (!seenCallKeys.has(key)) {
                seenCallKeys.add(key);
                pendingCalls.push({
                  id: c.id,
                  name: c.name,
                  args: (c.args as Record<string, unknown>) || {},
                });
              }
            }
          }

          const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const c of chunks) {
              const web = (c as { web?: { uri?: string; title?: string } }).web;
              if (web?.uri && !seenUris.has(web.uri)) {
                seenUris.add(web.uri);
                groundingUrls.push({ uri: web.uri, title: web.title || web.uri });
              }
            }
          }
        }

        if (groundingUrls.length > 0) {
          options.onGrounding?.(groundingUrls);
        }
        if (pendingCalls.length > 0) {
          options.onToolCall?.(
            pendingCalls,
            accumulatedModelParts.length > 0
              ? ({ role: 'model', parts: accumulatedModelParts } as ChatContentTurn)
              : null
          );
        }
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError' || options.signal?.aborted) {
          throw err;
        }
        if (emittedAnyDelta) {
          throw createDirectError(err);
        }
        lastErr = err;
        const raw = err instanceof Error ? err.message : String(err);
        const isInvalidArg = raw.includes('400') || raw.includes('INVALID_ARGUMENT');
        if (isInvalidArg && attemptSearch && options.enableHardwareTools) {
          // Retry same model without combined Google Search + custom functionDeclarations
          continue;
        }
        if (
          isInvalidArg ||
          raw.includes('429') ||
          raw.includes('RESOURCE_EXHAUSTED') ||
          raw.includes('503') ||
          raw.includes('UNAVAILABLE') ||
          raw.includes('404') ||
          raw.includes('NOT_FOUND')
        ) {
          markDirectModelFailure(model, raw);
          break;
        }
        throw createDirectError(err);
      }
    }
  }

  throw createDirectError(lastErr);
}

/**
 * Uploads videos larger than Vercel's serverless body limit directly to the
 * Gemini Files API using the user's saved Gemini API key, then polls until ACTIVE.
 */
export async function uploadVideoToGeminiFiles(
  apiKey: string,
  file: File,
  onStatus?: (label: string) => void,
  signal?: AbortSignal
): Promise<{ fileUri: string; mimeType: string }> {
  const mimeType = ((file.type || 'video/mp4').split(';')[0] || 'video/mp4').trim();
  const safeName = file.name || 'jarvis-video.mp4';

  onStatus?.('Uploading video to Gemini...');

  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      signal,
      headers: {
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(file.size),
        'X-Goog-Upload-Header-Content-Type': mimeType,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file: { display_name: safeName },
      }),
    }
  );

  if (!startRes.ok) {
    const errText = await startRes.text().catch(() => '');
    throw createDirectError(new Error(`${startRes.status}: ${errText || 'Video upload init failed.'}`));
  }

  const uploadUrl = startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('Gemini Files API did not return an upload URL.');
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    signal,
    headers: {
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
      'Content-Type': mimeType,
    },
    body: file,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw createDirectError(new Error(`${uploadRes.status}: ${errText || 'Video upload failed.'}`));
  }

  const uploadJson = (await uploadRes.json()) as {
    file?: { name?: string; uri?: string; state?: string; mimeType?: string };
  };
  let fileInfo = uploadJson.file;
  if (!fileInfo?.uri || !fileInfo?.name) {
    throw new Error('Gemini Files API returned an incomplete file response.');
  }

  // Wait for Gemini to finish indexing the video (state === 'ACTIVE')
  const deadline = Date.now() + 50_000;
  while (fileInfo.state === 'PROCESSING') {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (Date.now() > deadline) {
      throw new Error('Video processing took too long on Gemini. Please try a shorter clip.');
    }
    onStatus?.('Processing video on Gemini...');
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const pollRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileInfo.name}?key=${encodeURIComponent(apiKey)}`,
      { signal }
    );
    if (!pollRes.ok) {
      break;
    }
    const polled = (await pollRes.json()) as {
      name?: string;
      uri?: string;
      state?: string;
      mimeType?: string;
    };
    fileInfo = {
      name: polled.name || fileInfo.name,
      uri: polled.uri || fileInfo.uri,
      state: polled.state || fileInfo.state,
      mimeType: polled.mimeType || fileInfo.mimeType,
    };
  }

  if (fileInfo.state === 'FAILED') {
    throw new Error('Gemini could not process this video format. Try MP4 or WebM.');
  }

  return {
    fileUri: fileInfo.uri!,
    mimeType: fileInfo.mimeType || mimeType,
  };
}

export interface DirectLiveCallbacks {
  onConnected: () => void;
  onAudio: (base64Pcm24k: string) => void;
  onInterrupted: () => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onTurnComplete?: () => void;
  onToolCall?: (calls: ToolCallItem[]) => void;
  onError: (message: string) => void;
  onClose: (reason?: string) => void;
}

export interface DirectLiveController {
  sendAudio: (base64Pcm16k: string) => void;
  sendVideo: (base64Jpeg: string) => void;
  sendToolResponse: (
    functionResponses: Array<{
      id?: string;
      name: string;
      response: Record<string, unknown>;
    }>
  ) => void;
  close: () => void;
}

export async function extractLearnedMemoriesDirect(
  apiKey: string,
  params: {
    userText: string;
    aiText?: string;
    existingMemories?: string[];
  }
): Promise<LearnedMemoryCandidate[]> {
  if (!params.userText.trim()) return [];
  try {
    const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
    const prompt = [
      'Analyze this interaction between the user and JARVIS (the assistant).',
      'Extract ONLY durable long-term personal memories: user_profile (especially their name if shared), preferences, habits_routines, facts, or corrections.',
      'If the user shares their name or asks to be called a specific name, ALWAYS save it with category "user_profile", importance 5, and replacesTopic "user name".',
      'Do not repeat existing memories verbatim unless updating a changed preference (set replacesTopic).',
      params.existingMemories?.length
        ? `\nExisting Memories:\n${params.existingMemories.slice(0, 20).join('\n')}`
        : '',
      `\nUser message: ${params.userText.slice(0, 1500)}`,
      params.aiText ? `Assistant reply: ${params.aiText.slice(0, 1000)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    for (const model of getOrderedDirectModels()) {
      try {
        const cfg: Record<string, unknown> = {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              memories: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    content: { type: Type.STRING },
                    importance: { type: Type.INTEGER },
                    replacesTopic: { type: Type.STRING },
                  },
                  required: ['category', 'content', 'importance'],
                },
              },
            },
            required: ['memories'],
          },
        };
        if (model === 'gemini-3.1-flash-lite') {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
        } else if (model === 'gemini-4-hydrogen') {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: cfg,
        });

        const cleanedJson = (response.text || '{"memories":[]}')
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        let parsed: { memories?: LearnedMemoryCandidate[] } = { memories: [] };
        try {
          parsed = JSON.parse(cleanedJson) as { memories?: LearnedMemoryCandidate[] };
        } catch {
          return [];
        }
        return Array.isArray(parsed.memories) ? parsed.memories.slice(0, 4) : [];
      } catch (modelErr) {
        const msg = modelErr instanceof Error ? modelErr.message : String(modelErr);
        if (
          msg.includes('400') ||
          msg.includes('INVALID_ARGUMENT') ||
          msg.includes('404') ||
          msg.includes('NOT_FOUND') ||
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('503') ||
          msg.includes('UNAVAILABLE')
        ) {
          markDirectModelFailure(model, msg);
          continue;
        }
        return [];
      }
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Direct client-side Gemini Live API session (gemini-3.8-live) used whenever the
 * user has saved a custom Gemini API key in Settings — enables Live Voice Call
 * and Live Camera natively on Vercel without a persistent WebSocket backend.
 */
export async function connectDirectLiveSession(params: {
  apiKey: string;
  mode: 'voice' | 'camera';
  memoryContext?: string;
  callbacks: DirectLiveCallbacks;
}): Promise<DirectLiveController> {
  const { apiKey, mode, memoryContext, callbacks } = params;
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

  const baseInstruction =
    mode === 'camera'
      ? 'You are JARVIS in live camera vision mode. Speak in natural, concise Hinglish. If the user’s name is in the Persistent Memory Bank below, address them by name; otherwise always address them respectfully as "Sir". Observe the live camera feed accurately and answer questions directly without sci-fi filler or fabricated telemetry.'
      : 'You are JARVIS on a live voice call with live Screen Vision. Speak in warm, natural, crisp Hinglish—conversational, fast, and helpful, like a real voice call with a sharp assistant. If the user’s name is in the Persistent Memory Bank below, address them by name; otherwise always address them respectfully as "Sir". You have full access to native Android OS automation (`open_android_app`, `android_inspect_screen`, `android_ui_automation`, `android_system_control`, `search_contacts`, `list_contacts`, `make_call`, `send_whatsapp`, `send_instagram`, `search_youtube`, `send_sms`, `set_alarm`, `set_timer_alarm`, `open_url`, `copy_to_clipboard`) and Local PC OS Bridge tools (`open_pc_app`, `close_pc_app`, `window_control`, `pc_inspect_screen`, `mouse_control`, `type_text`, `press_hotkey`, `pc_clipboard`, `file_operation`, `take_pc_screenshot`, `system_control`, `get_system_stats`). For flashlight brightness/intensity requests ("flashlight 30% karo", "torch dim karo", "flashlight full tez karo"), call `android_system_control` with `command: "flashlight_set"` and `value: "0"-"100"` (or `flashlight_up` / `flashlight_down`), never screen `brightness_set`. Whenever the user asks to open any mobile app, ALWAYS call `open_android_app` (with verified Play Store `packageName` if known) — NEVER call `open_url` with a website link. See-Before-Click Rule: When Screen Vision frames are streaming or whenever you need to click/tap a UI button or read the screen on Android, call `android_inspect_screen` first to inspect exact indexed UI elements and `(cx, cy)` bounds, then call `android_ui_automation` (`click_index`, `click`, or `tap_coordinates`) — NEVER tap blindly. On PC, call `pc_inspect_screen` before clicking specific screen elements with `mouse_control`. Never confuse Hinglish filler like "mere phone me BGMI kholo" with `app_name: "phone"`. NEVER ask for confirmation before placing a phone call (`make_call`), sending a WhatsApp message (`send_whatsapp`), sending an Instagram DM (`send_instagram`), or playing a YouTube video (`search_youtube`)! If the user names a person ("Prabhat ko call karo" or "Prabhat ko WhatsApp karo"), call `search_contacts` first (supports phonetic & spelling-tolerant matching across Android Phonebook + Google Contacts so "Prabhat" matches saved "Provat"): if `resolutionMode` is `"auto_proceed"` or 1 clear match is returned, IMMEDIATELY call `make_call` or `send_whatsapp` with the matched phone, saved `contact_name`, and original `spoken_name` right away without asking; only ask if `resolutionMode` is `"disambiguate"` (multiple similarly close contacts match). If `open_android_app` returns `status: "not_installed"`, clearly tell the user that the app is not installed on their phone. Confirm tool actions out loud in natural Hinglish (e.g., "Done sir, Provat ko call connect kar diya hai").';

  const systemInstruction = memoryContext?.trim()
    ? `${baseInstruction}\n\nPersistent Memory Bank (remember these about the user):\n${memoryContext.trim().slice(0, 1600)}`
    : baseInstruction;

  let closed = false;
  let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;

  try {
    session = await ai.live.connect({
      model: 'gemini-3.8-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction,
        tools:
          mode === 'voice'
            ? [{ functionDeclarations: automationToolDeclarations }]
            : undefined,
      },
      callbacks: {
        onopen: () => {
          // Signal ready once session reference is assigned below
        },
        onmessage: (message: LiveServerMessage) => {
          if (closed) return;
          if (message.toolCall?.functionCalls && message.toolCall.functionCalls.length > 0) {
            callbacks.onToolCall?.(
              message.toolCall.functionCalls.map((fc) => ({
                id: fc.id,
                name: fc.name,
                args: (fc.args as Record<string, unknown>) ?? {},
              }))
            );
          }

          const content = message.serverContent;
          if (!content) return;

          if (content.interrupted) {
            callbacks.onInterrupted();
          }
          if (content.inputTranscription?.text) {
            callbacks.onInputTranscript?.(content.inputTranscription.text);
          }
          if (content.outputTranscription?.text) {
            callbacks.onOutputTranscript?.(content.outputTranscription.text);
          }
          for (const part of content.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              callbacks.onAudio(part.inlineData.data);
            }
          }
          if (content.turnComplete) {
            callbacks.onTurnComplete?.();
          }
        },
        onerror: (event: unknown) => {
          if (closed) return;
          const msg =
            event instanceof Error
              ? formatDirectError(event)
              : event &&
                  typeof event === 'object' &&
                  'message' in event &&
                  typeof (event as { message?: unknown }).message === 'string'
                ? formatDirectError((event as { message: string }).message)
                : 'Live Gemini connection encountered an error.';
          callbacks.onError(msg);
        },
        onclose: (event: unknown) => {
          if (closed) return;
          const reason =
            event &&
            typeof event === 'object' &&
            'reason' in event &&
            typeof (event as { reason?: unknown }).reason === 'string'
              ? (event as { reason: string }).reason.trim()
              : '';
          callbacks.onClose(reason || undefined);
        },
      },
    });
  } catch (err) {
    throw new Error(formatDirectError(err));
  }

  if (closed) {
    try {
      session.close();
    } catch {
      // ignore
    }
    return {
      sendAudio: () => {},
      sendVideo: () => {},
      sendToolResponse: () => {},
      close: () => {},
    };
  }

  callbacks.onConnected();

  return {
    sendAudio: (base64Pcm16k: string) => {
      if (closed || !session || !base64Pcm16k) return;
      try {
        session.sendRealtimeInput({
          audio: { data: base64Pcm16k, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch {
        // ignore transient send errors during disconnect
      }
    },
    sendVideo: (base64Jpeg: string) => {
      if (closed || !session || !base64Jpeg) return;
      try {
        session.sendRealtimeInput({
          video: { data: base64Jpeg, mimeType: 'image/jpeg' },
        });
      } catch {
        // ignore transient send errors during disconnect
      }
    },
    sendToolResponse: (functionResponses) => {
      if (closed || !session || !functionResponses.length) return;
      try {
        session.sendToolResponse({ functionResponses });
      } catch {
        // ignore transient send errors during disconnect
      }
    },
    close: () => {
      if (closed) return;
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
      session = null;
    },
  };
}
