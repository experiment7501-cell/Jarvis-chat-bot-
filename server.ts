import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let cachedAiClient: GoogleGenAI | null = null;
let cachedAiKey = '';

function extractHeaderApiKey(req: express.Request): string {
  const raw = req.headers['x-gemini-api-key'];
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim();
  return '';
}

function createGeminiClient(overrideKey?: string): GoogleGenAI {
  const customKey = (overrideKey || '').trim();
  if (customKey) {
    // Do not retain user-supplied keys in long-lived server memory
    return new GoogleGenAI({
      apiKey: customKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'NO_GEMINI_KEY: No Gemini API key configured. Add your key in Settings or set GEMINI_API_KEY in environment variables.'
    );
  }
  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAiKey = apiKey;
  }
  return cachedAiClient;
}

function buildSystemInstruction(localTime?: string, memoryContext?: string): string {
  const timeInfo = localTime || new Date().toLocaleString();
  return [
    `Current local time: ${timeInfo}.`,
    'You are JARVIS, a sharp, reliable personal AI assistant.',
    'Style & Personality:',
    '- Warm, crisp, loyal, and direct—like a calm, ultra-capable chief of staff and trusted companion.',
    '- Addressing the user: If the user’s name is stored in the Persistent Memory Bank below (or if they tell you their name during the chat), address them naturally by their name. If no name is known yet, ALWAYS address them respectfully as "Sir" — never invent or guess a name.',
    '- Default language is natural Hinglish (Hindi grammar and verbs with natural English technical/everyday terms), or Benglish if requested. Avoid robotic pure-English replies unless asked.',
    '- Be concise, accurate, and cleanly formatted in Markdown. Never announce internal modes or use cheesy sci-fi filler.',
    '- When asked for entertainment (songs, shayari, jokes), share real, culturally grounded Bollywood/classic/popular content unless explicitly asked to compose something original.',
    '- Always respect and personalize replies using the Persistent Memory Bank below whenever relevant.',
    '- You have real browser, Android mobile OS (Direct Android Intents + MacroDroid/Tasker Webhook Bridge), Google Contacts (People API), and Local PC OS automation tools. Whenever the user asks to open/close an app, search YouTube, search/manage Google Contacts, send WhatsApp/SMS, place a call, set a timer/alarm, copy text, control Android flashlight/torch/volume/brightness/Wi-Fi/Bluetooth/DND/lock screen/battery/macros, or run PC actions (apps, windows, mouse, keyboard, clipboard, files, screenshots, system stats), invoke the matching tool directly without asking redundant permission. (Sensitive actions like `send_sms`, `create_contact`, `delete_contact`, `lock_screen`, PC `shutdown`, or `run_custom_script` automatically prompt an inline confirmation button in the UI.)',
    '- Platform-aware tool routing: For opening ANY Android mobile app (WhatsApp, YouTube, Instagram, Chrome, Camera, Settings, Spotify, BGMI, Free Fire, Where is my Train, MacroDroid, DJI Mimo, IRCTC, CapCut, Canva, etc.), ALWAYS use `open_android_app` — NEVER call `open_url` with a website link for mobile apps, and ALWAYS include `packageName` whenever you know the verified Play Store package ID (e.g., `com.whereismytrain.android`, `com.arlosoft.macrodroid`, `dji.mimo`). For on-screen Android gestures and interaction — scrolling feeds/reels ("scroll down", "next reel", "swipe up", "reels scroll karo"), clicking/tapping a visible button or text ("click Subscribe", "Skip Ad dabao"), typing text into a field ("type hello"), searching inside an app ("search lofi songs"), or pressing Back/Home — ALWAYS call `android_ui_automation`! IMPORTANT Hinglish rule: Never interpret Hinglish filler like "mere phone me BGMI kholo" / "mere phone se WhatsApp kholo" / "phone mein Instagram open karo" as `app_name: "phone"` — extract the actual app name (`bgmi`, `whatsapp`, `instagram`). NEVER ask for verbal confirmation before placing a phone call (`make_call`), sending a WhatsApp message (`send_whatsapp`), sending an Instagram DM (`send_instagram`), or playing a YouTube video (`search_youtube`)! If the user says a contact name like "Mom ko call karo" or "Rahul ko WhatsApp pe hi bhejo", call `search_contacts` first: if 1 contact matches, IMMEDIATELY call `make_call` or `send_whatsapp` in the next step without asking the user to confirm; ONLY ask the user to choose if multiple different contacts match the name. For Instagram messages ("Instagram pe @rahul ko hello bhejo") call `send_instagram` directly, and for playing/searching YouTube videos ("YouTube pe Arijit Singh song play karo") call `search_youtube` directly so it auto-plays. For deep Android OS hardware toggles via MacroDroid/Tasker (`torch_on`, `torch_off`, `volume_set`, `brightness_set`, `wifi_toggle`, `bluetooth_toggle`, `dnd_on`, `dnd_off`, `lock_screen`, `battery_status`, `custom_macro`), use `run_android_os_action`. If the user specifies "on my PC / computer / laptop / Windows" or asks for desktop window/mouse/keyboard/file actions, use the PC tools (`open_pc_app`, `close_pc_app`, `window_control`, `mouse_control`, `type_text`, `press_hotkey`, `pc_clipboard`, `file_operation`, `take_pc_screenshot`, `system_control`, `get_system_stats`).',
    '- Strict Native Android Policy: If `open_android_app` returns `status: "not_installed"`, NEVER fall back to `open_url` or Play Store — clearly tell the user the app is not installed on their phone. If it returns `status: "needs_os_launcher"` (for games like BGMI or custom apps without a Webhook URL configured yet), explain briefly to tap "Configure Webhook" below to add their MacroDroid Webhook URL in Settings under Mobile Automation (NEVER open Play Store or web). If it returns `status: "needs_tap"` (or `requiresTap: true`), tell the user briefly to tap the "Open App" button right below to launch the native app directly.',
    '- If `run_android_os_action` responds with `webhook_not_configured`, politely tell the user to set up their Webhook URL in Settings under "Mobile Automation". If the Desktop Bridge responds offline, politely tell the user to start `jarvis_os_bridge.py` on their PC.',
    memoryContext ? `\nPersistent Memory Bank & Relevant Context:\n${memoryContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');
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
      'Sends a WhatsApp message directly and automatically without asking for confirmation. If the user gives a contact name instead of digits, call search_contacts first; if exactly 1 contact matches, call send_whatsapp immediately in the next step without asking.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone: { type: Type.STRING, description: 'Recipient phone number with country code or digits.' },
        message: { type: Type.STRING, description: 'Message text to send on WhatsApp.' },
      },
      required: ['message'],
    },
  },
  {
    name: 'send_instagram',
    description:
      'Sends an Instagram Direct Message (DM) automatically to an Instagram username/handle or opens Instagram Direct with the message without asking for confirmation.',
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
      'Places and connects a phone call directly to a phone number without asking for confirmation. If the user gives a contact name, call search_contacts first; if 1 contact matches, call make_call immediately without asking.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone_number: { type: Type.STRING, description: 'Phone number to call directly.' },
        phoneNumber: { type: Type.STRING, description: 'Optional alias for phone_number.' },
      },
      required: ['phone_number'],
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
      'Launches an installed native Android mobile application via its dedicated Per-App Webhook URL (priority 1), Single Master Webhook URL (priority 2), native Android APK PackageManager, or pure native intent URI — never opens web versions on Android. ALWAYS supply the verified Android Play Store packageName whenever you know it (especially for utility, camera, rail, or niche apps like Where is my Train -> com.whereismytrain.android, MacroDroid -> com.arlosoft.macrodroid, DJI Mimo -> dji.mimo, IRCTC -> cris.org.in.prs.ima, CapCut -> com.lemon.lvoverseas, Canva -> com.canva.editor).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        app_name: {
          type: Type.STRING,
          description:
            'Android app name to open (e.g. WhatsApp, YouTube, Instagram, Chrome, BGMI, Where is my Train, MacroDroid, DJI Mimo, Spotify, Settings).',
        },
        appName: { type: Type.STRING, description: 'Optional alias for app_name.' },
        packageName: {
          type: Type.STRING,
          description:
            'Verified Android Play Store package ID (e.g. com.whereismytrain.android, com.arlosoft.macrodroid, dji.mimo, com.pubg.imobile). Strongly recommended for any app outside the core built-in set so MacroDroid Launch [lv=package] launches the exact app.',
        },
      },
      required: ['app_name'],
    },
  },
  {
    name: 'android_ui_automation',
    description:
      'Controls on-screen UI interactions inside any open Android app via Native Android Accessibility Service or MacroDroid UI Interaction Webhook: scroll up/down, swipe up/down/left/right (e.g. next reel, previous reel, Instagram Reels, YouTube Shorts), click/tap a visible button or text label, type text into the focused input field, search inside an app or active search bar, or press Back / Home / Recents.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'One of: scroll_down, scroll_up, swipe_up, swipe_down, swipe_left, swipe_right, click, type, search, back, home, recents, enter.',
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
    name: 'run_android_os_action',
    description: 'Triggers deep native Android OS hardware automation via the MacroDroid / Tasker Mobile Automation Bridge (auto-supports both Single Master URL `?action=...&value=...` and Device Base URL `/<action>?value=...`). Supported actions: torch_on, torch_off, volume_set, brightness_set, wifi_toggle, bluetooth_toggle, dnd_on, dnd_off, lock_screen, battery_status, custom_macro. For opening apps use open_android_app; for screen click/type/scroll/swipe/search use android_ui_automation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'One of: torch_on, torch_off, volume_set, brightness_set, wifi_toggle, bluetooth_toggle, dnd_on, dnd_off, lock_screen, battery_status, custom_macro.',
        },
        value: {
          type: Type.STRING,
          description:
            'Optional parameter value (e.g. 0-100 for volume_set or brightness_set, or macro name for custom_macro).',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'android_system_control',
    description: 'Opens Android OS settings panels or controls basic Android hardware/media (flashlight_on, flashlight_off, volume_up, volume_down, mute, unmute, set_volume, media_play_pause, media_next, media_previous, battery_status, device_status, share_text, wifi_settings, bluetooth_settings, hotspot_settings, airplane_settings, dnd_settings, display_settings, sound_settings, location_settings, battery_settings, cast_settings, settings).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description:
            'One of: flashlight_on, flashlight_off, volume_up, volume_down, mute, unmute, set_volume, media_play_pause, media_next, media_previous, battery_status, device_status, share_text, wifi_settings, bluetooth_settings, hotspot_settings, airplane_settings, dnd_settings, display_settings, sound_settings, location_settings, battery_settings, cast_settings, settings.',
        },
        value: {
          type: Type.STRING,
          description: 'Optional value: percentage (0-100) for set_volume, or text to share for share_text.',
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
    description: 'Controls the desktop mouse cursor on the user’s PC via the Local OS Bridge: move, click, double_click, right_click, scroll, or position.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: 'One of: move, click, double_click, right_click, scroll, position.',
        },
        x: { type: Type.INTEGER, description: 'Optional X screen coordinate.' },
        y: { type: Type.INTEGER, description: 'Optional Y screen coordinate.' },
        amount: { type: Type.INTEGER, description: 'Scroll wheel amount (positive=up, negative=down).' },
      },
      required: ['operation'],
    },
  },
  {
    name: 'system_control',
    description: 'Runs a PC OS control command via the Local OS Bridge: volume_up, volume_down, mute, set_volume, brightness_up, brightness_down, set_brightness, media_play_pause, media_next, media_previous, screenshot, show_desktop, task_manager, lock, sleep, shutdown, restart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description:
            'One of: volume_up, volume_down, mute, set_volume, brightness_up, brightness_down, set_brightness, media_play_pause, media_next, media_previous, screenshot, show_desktop, task_manager, lock, sleep, shutdown, restart.',
        },
        value: { type: Type.INTEGER, description: 'Optional percentage (0-100) for set_volume or set_brightness.' },
      },
      required: ['command'],
    },
  },
  {
    name: 'type_text',
    description: 'Types text into the currently focused desktop window via the Local OS Bridge.',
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
    description: 'Lists directory files, reads text files, writes text files, creates folders, or opens a path in Windows Explorer/Finder on the PC (writing files requires inline user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        operation: {
          type: Type.STRING,
          description: 'One of: list, read, write, mkdir, open_path, exists.',
        },
        path: { type: Type.STRING, description: 'Target file or directory path (supports ~, Desktop, Downloads, Documents).' },
        content: { type: Type.STRING, description: 'Text content when operation is "write".' },
      },
      required: ['operation', 'path'],
    },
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
    description: 'Searches the user’s Google Contacts by name, phone number, email, or company. ALWAYS call this BEFORE make_call or send_whatsapp when the user mentions a person’s name instead of a phone number.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Person name, nickname, phone digits, or email to search.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'list_contacts',
    description: 'Lists recent contacts from the user’s Google Contacts and opens the Contacts sheet.',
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

function parseInnerApiMessage(raw: string): string {
  let current = raw;
  for (let i = 0; i < 3; i++) {
    const trimmed = current.trim();
    if (!trimmed.startsWith('{')) break;
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      const next = parsed?.error?.message || parsed?.message;
      if (typeof next === 'string' && next.trim()) {
        current = next;
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return current.trim();
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const clean = parseInnerApiMessage(raw);
  if (raw.includes('NO_GEMINI_KEY')) {
    return {
      status: 401,
      message:
        'No Gemini API key configured. Add your key in Settings or set GEMINI_API_KEY in environment variables.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Invalid Gemini API key. Check your saved key in Settings or Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('high demand')) {
    return {
      status: 503,
      message: 'Gemini is experiencing temporary high demand. Please try again in a moment.',
    };
  }
  if (raw.includes('STREAM_TIMEOUT')) {
    return {
      status: 504,
      message: 'Gemini took too long to respond. Please try again.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'Requested Gemini model is temporarily unavailable. Please try again.',
    };
  }
  return {
    status: 500,
    message: clean || 'Unable to reach Gemini service right now.',
  };
}

function isTransientDemandError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('INTERNAL')
  );
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.toLowerCase().includes('quota') ||
    raw.toLowerCase().includes('rate limit')
  );
}

function isModelNotFoundError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('404') ||
    raw.includes('NOT_FOUND') ||
    raw.includes('is not found') ||
    raw.includes('not supported') ||
    raw.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')
  );
}

function parseRetryDelayMs(err: unknown, fallbackMs = 45000): number {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/retryDelay["']?\s*[:=]\s*["']?(\d+(?:\.\d+)?)s/i);
  if (match) {
    const seconds = Number(match[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(90000, Math.max(10000, Math.ceil(seconds * 1000)));
    }
  }
  return fallbackMs;
}

const CHAT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

// Per-model cooldown timestamps prevent repeatedly hammering a rate-limited model
const modelCooldownUntil = new Map<string, number>();

// Lightweight in-memory LRU cache for TTS replies to avoid redundant quota usage
const ttsCache = new Map<string, { audio: string; mimeType: string }>();
const TTS_CACHE_MAX = 30;

function getOrderedChatModels(): string[] {
  const now = Date.now();
  const ready: string[] = [];
  const cooling: Array<{ model: string; until: number }> = [];

  for (const model of CHAT_MODEL_CHAIN) {
    const until = modelCooldownUntil.get(model) ?? 0;
    if (until <= now) {
      ready.push(model);
    } else {
      cooling.push({ model, until });
    }
  }

  cooling.sort((a, b) => a.until - b.until);
  // If all models are cooling down from 429, only probe the single earliest-recovering model
  // instead of firing multiple redundant requests that prolong quota throttling.
  if (ready.length === 0 && cooling.length > 0) {
    return [cooling[0].model];
  }
  return [...ready, ...cooling.map((c) => c.model)];
}

function markModelCooldown(model: string, durationMs: number): void {
  modelCooldownUntil.set(model, Date.now() + durationMs);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorMessage(event: unknown, fallback: string): string {
  if (event instanceof Error && event.message) {
    return parseInnerApiMessage(event.message);
  }
  if (
    event &&
    typeof event === 'object' &&
    'message' in event &&
    typeof (event as { message?: unknown }).message === 'string' &&
    (event as { message: string }).message.trim()
  ) {
    return parseInnerApiMessage((event as { message: string }).message);
  }
  return fallback;
}

const NATIVE_CAPACITOR_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

function isAllowedOrigin(origin: string | undefined, hostHeader: string | undefined): boolean {
  if (!origin) return true; // Same-origin GET or non-browser native requests
  if (NATIVE_CAPACITOR_ORIGINS.has(origin)) return true;

  try {
    const parsedOrigin = new URL(origin);
    if (hostHeader && parsedOrigin.host === hostHeader) {
      return true;
    }
    if (process.env.APP_URL) {
      const appOrigin = new URL(process.env.APP_URL).origin;
      if (origin === appOrigin) return true;
    }
    if (process.env.ALLOWED_ORIGINS) {
      const extra = process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
      if (extra.includes(origin)) return true;
    }
  } catch {
    return false;
  }

  return false;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Allowlist-based CORS for standalone Capacitor Android APK (https://localhost) and same-host web clients
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const hostHeader =
      (typeof req.headers['x-forwarded-host'] === 'string' && req.headers['x-forwarded-host']) ||
      req.headers.host;

    if (origin && isAllowedOrigin(origin, hostHeader)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-gemini-api-key');
      res.setHeader('Access-Control-Max-Age', '86400');
    }

    if (req.method === 'OPTIONS') {
      res.status(origin && isAllowedOrigin(origin, hostHeader) ? 204 : 403).end();
      return;
    }

    next();
  });

  // Health endpoint (reports readiness without ever exposing secrets)
  app.get('/api/health', (req, res) => {
    const headerKey = extractHeaderApiKey(req);
    const serverKeyConfigured = Boolean(process.env.GEMINI_API_KEY);
    res.json({
      status: 'ok',
      ok: true,
      apiConfigured: serverKeyConfigured || Boolean(headerKey),
      serverKeyConfigured,
    });
  });

  // Streaming Chat endpoint (SSE) with gemini-4-hydrogen primary + gemini-3.1-flash-lite failover
  app.post('/api/chat', async (req, res) => {
    const headerKey = extractHeaderApiKey(req);
    const effectiveKey = headerKey || (process.env.GEMINI_API_KEY || '').trim();
    if (!effectiveKey) {
      res.status(401).json({
        error:
          'No Gemini API key configured. Add your key in Settings or set GEMINI_API_KEY in environment variables.',
      });
      return;
    }

    const {
      contents: rawContents,
      messages: rawMessages,
      enableSearch = false,
      enableHardwareTools = true,
      memoryContext = '',
      localTime,
    } = req.body ?? {};

    let contents = Array.isArray(rawContents) && rawContents.length > 0 ? rawContents : null;
    if (!contents && Array.isArray(rawMessages) && rawMessages.length > 0) {
      const converted = rawMessages
        .map((item: any) => {
          if (!item || typeof item !== 'object') return null;
          const parts: Array<Record<string, unknown>> = [];
          const text = typeof item.content === 'string' ? item.content : item.text;
          if (typeof text === 'string' && text.trim()) parts.push({ text: text.trim() });
          if (typeof item.imageBase64 === 'string' && item.imageBase64.trim()) {
            parts.push({
              inlineData: {
                mimeType: item.mimeType || 'image/jpeg',
                data: item.imageBase64.trim(),
              },
            });
          }
          if (parts.length === 0) return null;
          return {
            role: item.role === 'assistant' || item.role === 'model' ? 'model' : 'user',
            parts,
          };
        })
        .filter(Boolean);
      if (converted.length > 0) contents = converted;
    }

    if (!contents) {
      res.status(400).json({ error: 'Conversation contents are required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': open\n\n');

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    const writeEvent = (event: string, data: unknown) => {
      if (!clientDisconnected && !res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    try {
      const ai = createGeminiClient(headerKey);

      const buildChatConfig = (model: string, useSearch: boolean): Record<string, unknown> => {
        const isHydrogen = model === 'gemini-4-hydrogen';
        const isFlashLite = model === 'gemini-3.1-flash-lite';
        const tools: Array<Record<string, unknown>> = [];
        if (useSearch) {
          tools.push({ googleSearch: {} });
        }
        if (enableHardwareTools) {
          tools.push({ functionDeclarations: automationToolDeclarations });
        }

        const cfg: Record<string, unknown> = {
          systemInstruction: buildSystemInstruction(localTime, memoryContext),
        };

        if (isFlashLite) {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
        } else if (isHydrogen) {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        if (tools.length > 0) {
          cfg.tools = tools;
        }
        if (useSearch && enableHardwareTools) {
          cfg.toolConfig = { includeServerSideToolInvocations: true };
        }
        return cfg;
      };

      const executeStreamAttempt = async (model: string, useSearch: boolean) => {
        const attemptAbort = new AbortController();
        const onClientClose = () => attemptAbort.abort();
        res.once('close', onClientClose);

        const raceWithTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
          new Promise<T>((resolve, reject) => {
            const timer = setTimeout(() => {
              attemptAbort.abort();
              reject(new Error(`STREAM_TIMEOUT: ${label} after ${ms}ms`));
            }, ms);
            promise.then(
              (val) => {
                clearTimeout(timer);
                resolve(val);
              },
              (err) => {
                clearTimeout(timer);
                reject(err);
              }
            );
          });

        const cfg = buildChatConfig(model, useSearch);
        cfg.abortSignal = attemptAbort.signal;

        const groundingUrls: Array<{ uri: string; title: string }> = [];
        const seenUris = new Set<string>();
        const pendingCalls: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> = [];
        const seenCallKeys = new Set<string>();
        const accumulatedModelParts: unknown[] = [];
        let emittedAnyDelta = false;

        try {
          const stream = await raceWithTimeout(
            ai.models.generateContentStream({
              model,
              contents,
              config: cfg,
            }),
            15000,
            `${model} connect`
          );

          const iterator = stream[Symbol.asyncIterator]();
          while (true) {
            if (clientDisconnected) {
              attemptAbort.abort();
              return { completed: true };
            }

            const timeoutMs = emittedAnyDelta ? 20000 : 15000;
            const nextResult = await raceWithTimeout(
              iterator.next(),
              timeoutMs,
              `${model} chunk`
            );
            if (nextResult.done) break;
            const chunk = nextResult.value;

            if (clientDisconnected) {
              attemptAbort.abort();
              return { completed: true };
            }

            if (chunk.text) {
              emittedAnyDelta = true;
              writeEvent('delta', { text: chunk.text });
            }

            const candidateParts = chunk.candidates?.[0]?.content?.parts;
            if (Array.isArray(candidateParts) && candidateParts.length > 0) {
              for (const part of candidateParts) {
                const p = part as Record<string, unknown>;
                const hasText = typeof p.text === 'string' && p.text.length > 0;
                if (hasText || p.functionCall || p.thoughtSignature || p.inlineData) {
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
        } catch (streamErr) {
          if (emittedAnyDelta && streamErr && typeof streamErr === 'object') {
            (streamErr as { __emittedDelta?: boolean }).__emittedDelta = true;
          }
          throw streamErr;
        } finally {
          res.off('close', onClientClose);
        }

        if (clientDisconnected) {
          return { completed: true };
        }

        if (groundingUrls.length > 0) {
          writeEvent('grounding', { urls: groundingUrls });
        }

        if (pendingCalls.length > 0) {
          writeEvent('tool_call', {
            calls: pendingCalls,
            modelContent:
              accumulatedModelParts.length > 0
                ? { role: 'model', parts: accumulatedModelParts }
                : null,
          });
        }

        return { completed: true };
      };

      const runWithResilience = async (useSearch: boolean, allowOneRetry = true) => {
        const modelsToTry = getOrderedChatModels();
        let lastErr: unknown;
        let searchDisabledFallbackTried = false;
        let lastViableModel: string | null = null;

        for (const model of modelsToTry) {
          if (clientDisconnected) return;
          try {
            await executeStreamAttempt(model, useSearch);
            modelCooldownUntil.delete(model);
            return;
          } catch (err) {
            lastErr = err;
            if ((err as { __emittedDelta?: boolean })?.__emittedDelta) {
              throw err;
            }

            const errMsg = err instanceof Error ? err.message : String(err);
            const isTimeout = errMsg.includes('STREAM_TIMEOUT');
            const isInvalidArg = errMsg.includes('400') || errMsg.includes('INVALID_ARGUMENT');

            if (!isModelNotFoundError(err)) {
              lastViableModel = lastViableModel ?? model;
            }

            // If Google Search grounding itself triggered a quota or combo error, retry immediately without Search
            if (useSearch && !searchDisabledFallbackTried && (isQuotaError(err) || isInvalidArg)) {
              searchDisabledFallbackTried = true;
              return await runWithResilience(false, allowOneRetry);
            }

            // Stalled upstream stream -> cool down briefly and fail over to the next model
            if (isTimeout) {
              markModelCooldown(model, 15000);
              continue;
            }

            // Rate limit / quota hit on this model -> cool it down briefly and fail over immediately
            if (isQuotaError(err)) {
              markModelCooldown(model, Math.min(20000, parseRetryDelayMs(err, 12000)));
              continue;
            }

            // Model unavailable / 404 -> cool down and fail over to next model
            if (isModelNotFoundError(err)) {
              markModelCooldown(model, 5 * 60 * 1000);
              continue;
            }

            // Transient 503 / high demand -> fail over immediately to next model
            if (isTransientDemandError(err)) {
              markModelCooldown(model, 10000);
              continue;
            }

            if (isInvalidArg) {
              continue;
            }

            throw err;
          }
        }

        // Single gentle retry (1.2s) on transient 429/503 burst recovers automatically without a retry storm
        if (
          allowOneRetry &&
          lastViableModel &&
          (isTransientDemandError(lastErr) || isQuotaError(lastErr)) &&
          !clientDisconnected
        ) {
          await sleep(1200);
          await executeStreamAttempt(lastViableModel, false);
          modelCooldownUntil.delete(lastViableModel);
          return;
        }

        throw lastErr;
      };

      await runWithResilience(Boolean(enableSearch));

      if (!clientDisconnected) {
        writeEvent('done', { ok: true });
      }
      if (!res.writableEnded) res.end();
    } catch (err) {
      if (!clientDisconnected) {
        const formatted = formatApiError(err);
        writeEvent('error', {
          message: formatted.message,
          status: formatted.status,
          ...(formatted.status === 429
            ? { retryAfterSeconds: Math.ceil(parseRetryDelayMs(err, 15000) / 1000) }
            : {}),
        });
      }
      if (!res.writableEnded) res.end();
    }
  });

  // Text-to-Speech endpoint using gemini-3.8-flash-lite-tts (returns complete 24kHz WAV base64)
  // Convert raw 24kHz 16-bit mono PCM base64 to WAV base64 if missing RIFF header
  function ensureWavAudioPayload(
    base64Data: string,
    rawMimeType?: string
  ): { audio: string; mimeType: string } {
    const buf = Buffer.from(base64Data, 'base64');
    if (
      buf.length >= 44 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WAVE'
    ) {
      return { audio: base64Data, mimeType: 'audio/wav' };
    }

    // Parse sample rate from mimeType like "audio/L16;codec=pcm;rate=24000" (default 24000)
    const rateMatch = (rawMimeType || '').match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataSize = buf.length;

    const header = Buffer.alloc(44);
    header.write('RIFF', 0, 'ascii');
    header.writeUInt32LE(36 + dataSize, 4);
    header.write('WAVE', 8, 'ascii');
    header.write('fmt ', 12, 'ascii');
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM format
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36, 'ascii');
    header.writeUInt32LE(dataSize, 40);

    const wavBuffer = Buffer.concat([header, buf]);
    return { audio: wavBuffer.toString('base64'), mimeType: 'audio/wav' };
  }

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voiceName = 'Puck' } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const cleaned = text
        .replace(/```[\s\S]*?```/g, ' code snippet ')
        .replace(/https?:\/\/\S+/g, ' link ')
        .replace(/[#*_`>[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 600);

      if (!cleaned) {
        res.json({ audio: null });
        return;
      }

      const cacheKey = `${voiceName}:${cleaned}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const headerKey = extractHeaderApiKey(req);
      const envKey = (process.env.GEMINI_API_KEY || '').trim();
      const clientsToTry: GoogleGenAI[] = [];
      if (headerKey) {
        clientsToTry.push(createGeminiClient(headerKey));
      }
      if (envKey && envKey !== headerKey) {
        clientsToTry.push(createGeminiClient());
      }
      if (clientsToTry.length === 0) {
        clientsToTry.push(createGeminiClient());
      }

      const baseTtsModels = [
        'gemini-3.8-flash-lite-tts',
        'gemini-3.8-flash-tts',
        'gemini-2.5-flash-preview-tts',
      ] as const;

      const now = Date.now();
      const readyTtsModels = baseTtsModels.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
      const coolingTtsModels = baseTtsModels.filter((m) => (modelCooldownUntil.get(m) ?? 0) > now);
      const orderedTtsModels = [...readyTtsModels, ...coolingTtsModels];

      const synthesizeWithModel = async (
        client: GoogleGenAI,
        model: string,
        withStyle: boolean
      ) =>
        client.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                withStyle
                  ? ({
                      text: cleaned,
                      speechMetadata: {
                        style:
                          'Warm, composed, articulate British-Indian personal AI assistant like JARVIS, speaking smooth, natural Hinglish',
                      },
                    } as any)
                  : { text: cleaned },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });

      let response: Awaited<ReturnType<typeof synthesizeWithModel>> | null = null;
      let lastTtsErr: unknown = null;

      outerLoop: for (const client of clientsToTry) {
        for (const model of orderedTtsModels) {
          try {
            const supportsStyle = model.startsWith('gemini-3.8-');
            try {
              response = await synthesizeWithModel(client, model, supportsStyle);
            } catch (styleErr) {
              const msg = styleErr instanceof Error ? styleErr.message : String(styleErr);
              if (supportsStyle && (msg.includes('400') || msg.includes('INVALID_ARGUMENT'))) {
                response = await synthesizeWithModel(client, model, false);
              } else {
                throw styleErr;
              }
            }
            break outerLoop;
          } catch (err) {
            lastTtsErr = err;
            if (isQuotaError(err)) {
              markModelCooldown(model, 25_000);
              continue;
            }
            if (isTransientDemandError(err) || isModelNotFoundError(err)) {
              continue;
            }
            // If custom header key was invalid (403), break inner loop to try server envKey client
            break;
          }
        }
      }

      if (!response) {
        throw lastTtsErr || new Error('Unable to synthesize speech right now.');
      }

      const responseParts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = responseParts.find((p) => Boolean(p?.inlineData?.data))?.inlineData;
      const rawBase64 = audioPart?.data ?? null;
      const rawMimeType = audioPart?.mimeType || 'audio/wav';

      if (!rawBase64) {
        res.json({ audio: null, mimeType: 'audio/wav' });
        return;
      }

      const normalized = ensureWavAudioPayload(rawBase64, rawMimeType);

      if (ttsCache.size >= TTS_CACHE_MAX) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, normalized);

      res.json(normalized);
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Embeddings endpoint using gemini-embedding-2 for semantic memory recall
  app.post('/api/embed', async (req, res) => {
    try {
      const { text } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for embedding.' });
        return;
      }

      const ai = createGeminiClient(extractHeaderApiKey(req));
      const result = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [text.slice(0, 2000)],
      });

      const values = result.embeddings?.[0]?.values ?? null;
      res.json({ embedding: values });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Autonomous Self-Learning memory extraction endpoint (gemini-3.1-flash-lite structured JSON)
  app.post('/api/learn', async (req, res) => {
    const headerKey = extractHeaderApiKey(req);
    const effectiveKey = headerKey || (process.env.GEMINI_API_KEY || '').trim();
    if (!effectiveKey) {
      res.status(401).json({
        error:
          'No Gemini API key configured. Add your key in Settings or set GEMINI_API_KEY in environment variables.',
      });
      return;
    }

    const userText =
      typeof req.body?.userText === 'string' ? req.body.userText.trim().slice(0, 1500) : '';
    const aiText =
      typeof req.body?.aiText === 'string' ? req.body.aiText.trim().slice(0, 1000) : '';
    const existingMemories = Array.isArray(req.body?.existingMemories)
      ? req.body.existingMemories
          .filter((m: unknown): m is string => typeof m === 'string' && m.trim().length > 0)
          .slice(0, 25)
      : [];

    if (!userText) {
      res.json({ memories: [] });
      return;
    }

    try {
      const ai = createGeminiClient(headerKey);
      const prompt = [
        'Analyze this interaction between the user and JARVIS (the assistant).',
        'Extract ONLY durable, genuinely useful long-term personal memories: user profile details (especially their name if shared), explicit preferences, recurring habits/routines, personal facts, or behavioral corrections for JARVIS.',
        'Rules:',
        '- If the user introduces their name or asks to be called a specific name, ALWAYS save it with category "user_profile", importance 5, and replacesTopic "user name" (format: "User\'s name is <Name>.").',
        '- Ignore one-off questions, generic chit-chat, greetings, or temporary queries.',
        '- Do NOT repeat information already stored verbatim in Existing Memories unless the user changed their preference or corrected it (in which case set replacesTopic to a short 2-4 word topic phrase).',
        '- Write each memory concisely in clear English (max 160 chars).',
        '- Return an empty memories array if nothing durable was learned.',
        existingMemories.length > 0 ? `\nExisting Memories:\n${existingMemories.join('\n')}` : '',
        `\nUser message: ${userText}`,
        aiText ? `Assistant reply: ${aiText}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const learnModels = [
        'gemini-3.5-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-4-hydrogen',
      ] as const;

      let response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>> | null = null;
      let lastLearnErr: unknown = null;

      for (const model of learnModels) {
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
                      category: {
                        type: Type.STRING,
                        description:
                          'One of: user_profile, preferences, habits_routines, facts, corrections',
                      },
                      content: {
                        type: Type.STRING,
                        description: 'Concise factual memory sentence.',
                      },
                      importance: {
                        type: Type.INTEGER,
                        description: 'Importance score from 1 (minor) to 5 (core identity/correction).',
                      },
                      replacesTopic: {
                        type: Type.STRING,
                        description:
                          'Optional short topic phrase if this updates or replaces an older preference.',
                      },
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

          response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: cfg,
          });
          break;
        } catch (modelErr) {
          lastLearnErr = modelErr;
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
            continue;
          }
          throw modelErr;
        }
      }

      if (!response) {
        throw lastLearnErr || new Error('Unable to extract memories right now.');
      }

      const rawText = (response.text || '{"memories":[]}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');
      let parsed: { memories?: unknown[] } = { memories: [] };
      try {
        parsed = JSON.parse(rawText) as { memories?: unknown[] };
      } catch {
        parsed = { memories: [] };
      }
      const memories = Array.isArray(parsed.memories) ? parsed.memories.slice(0, 4) : [];
      res.json({ memories });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message, memories: [] });
    }
  });

  // Strictly allowlisted relay for MacroDroid Cloud webhooks (trigger.macrodroid.com only)
  // Enables reading exact HTTP status & response text (e.g. 200 vs 404 or "not_installed")
  // without CORS blindness while blocking any arbitrary host or private network address.
  app.post('/api/mobile-webhook', async (req, res) => {
    const ALLOWED_HOST = 'trigger.macrodroid.com';
    const DEVICE_SEG_RE = /^[a-zA-Z0-9_-]{8,80}$/;
    const TRIGGER_DECODED_RE = /^[a-zA-Z0-9._~ -]{1,80}$/;
    const ACTION_RE = /^[a-zA-Z0-9_-]{1,64}$/;
    const APP_SLUG_RE = /^[a-zA-Z0-9._ -]{1,64}$/;
    const PKG_RE = /^(?:none|[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+)$/;
    const DIRECTION_RE = /^(?:up|down|left|right)$/i;
    const QUERY_KEY_RE = /^[a-zA-Z0-9_-]{1,32}$/;

    const sanitize = (raw: unknown, maxLen: number) =>
      String(raw || '')
        .replace(/[\r\n\0]/g, ' ')
        .trim()
        .slice(0, maxLen);

    const encodeMacroDroidQuery = (entries: Array<[string, string]>) =>
      entries
        .filter(([k, v]) => k.length > 0 && v.length > 0)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');

    const validateAndEncodeTrigger = (rawSegment: string): string | null => {
      let decoded = '';
      try {
        decoded = decodeURIComponent(rawSegment).trim();
      } catch {
        return null;
      }
      if (!decoded || decoded.includes('..') || decoded.includes('/') || decoded.includes('\\')) {
        return null;
      }
      if (!TRIGGER_DECODED_RE.test(decoded)) {
        return null;
      }
      return encodeURIComponent(decoded);
    };

    const body = (req.body || {}) as {
      fullWebhookUrl?: string;
      webhookUrl?: string;
      action?: string;
      app?: string;
      value?: string;
      text?: string;
      phone?: string;
      direction?: string;
      packageName?: string;
    };
    const rawFullUrl = sanitize(body.fullWebhookUrl, 512);
    const rawWebhookUrl = sanitize(body.webhookUrl, 256).replace(/\/+$/, '');
    const bodyAction = sanitize(body.action, 64);
    const bodyApp = sanitize(body.app, 64);
    const bodyValue = sanitize(body.value, 240);
    const bodyText = sanitize(body.text, 240);
    const bodyPhone = sanitize(body.phone, 40).replace(/[^\d+]/g, '');
    const bodyDirection = sanitize(body.direction, 16).toLowerCase();
    const bodyPackage = sanitize(body.packageName, 120);

    let targetUrl = '';

    if (rawFullUrl) {
      let parsedFull: URL;
      try {
        parsedFull = new URL(rawFullUrl);
      } catch {
        res.status(400).json({ ok: false, httpStatus: 400, error: 'Malformed fullWebhookUrl.' });
        return;
      }

      const segments = parsedFull.pathname
        .replace(/\/+$/, '')
        .split('/')
        .filter(Boolean);

      if (
        (parsedFull.protocol !== 'https:' && parsedFull.protocol !== 'http:') ||
        parsedFull.hostname.toLowerCase() !== ALLOWED_HOST ||
        parsedFull.port !== '' ||
        parsedFull.username !== '' ||
        parsedFull.password !== '' ||
        segments.length !== 2 ||
        !DEVICE_SEG_RE.test(segments[0])
      ) {
        res.status(403).json({
          ok: false,
          httpStatus: 403,
          error:
            'Cloud relay only permits https://trigger.macrodroid.com/<device_id>/<trigger_name> URLs.',
        });
        return;
      }

      const encodedTrigger = validateAndEncodeTrigger(segments[1]);
      if (!encodedTrigger) {
        res.status(403).json({
          ok: false,
          httpStatus: 403,
          error: 'Invalid MacroDroid trigger identifier in URL.',
        });
        return;
      }

      const paramMap = new Map<string, string>();
      let customCount = 0;
      for (const [key, val] of parsedFull.searchParams.entries()) {
        if (customCount >= 8) break;
        const cleanKey = sanitize(key, 32);
        const cleanVal = sanitize(val, 180);
        if (QUERY_KEY_RE.test(cleanKey) && cleanVal) {
          paramMap.set(cleanKey, cleanVal);
          customCount += 1;
        }
      }

      if (bodyAction && ACTION_RE.test(bodyAction)) paramMap.set('action', bodyAction);
      if (bodyApp && APP_SLUG_RE.test(bodyApp)) paramMap.set('app', bodyApp);
      if (bodyValue) paramMap.set('value', bodyValue);
      if (bodyText) paramMap.set('text', bodyText);
      if (bodyPhone) paramMap.set('phone', bodyPhone);
      if (bodyDirection && DIRECTION_RE.test(bodyDirection)) paramMap.set('direction', bodyDirection);
      if (bodyPackage && PKG_RE.test(bodyPackage)) {
        paramMap.set('package', bodyPackage);
      } else if (bodyAction) {
        paramMap.set('package', 'none');
      }

      const qs = encodeMacroDroidQuery(Array.from(paramMap.entries()));
      targetUrl = `https://${ALLOWED_HOST}/${segments[0]}/${encodedTrigger}${qs ? `?${qs}` : ''}`;
    } else {
      if (!rawWebhookUrl || !ACTION_RE.test(bodyAction)) {
        res.status(400).json({ ok: false, httpStatus: 400, error: 'Invalid webhookUrl or action name.' });
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(rawWebhookUrl);
      } catch {
        res.status(400).json({ ok: false, httpStatus: 400, error: 'Malformed webhook URL.' });
        return;
      }

      const segments = parsed.pathname
        .replace(/\/+$/, '')
        .split('/')
        .filter(Boolean);

      if (
        (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
        parsed.hostname.toLowerCase() !== ALLOWED_HOST ||
        parsed.port !== '' ||
        parsed.username !== '' ||
        parsed.password !== '' ||
        segments.length !== 1 ||
        !DEVICE_SEG_RE.test(segments[0])
      ) {
        res.status(403).json({
          ok: false,
          httpStatus: 403,
          error: 'Cloud relay only permits https://trigger.macrodroid.com/<device_id> URLs.',
        });
        return;
      }

      const queryEntries: Array<[string, string]> = [['action', bodyAction]];
      if (bodyApp && APP_SLUG_RE.test(bodyApp)) queryEntries.push(['app', bodyApp]);
      if (bodyValue) queryEntries.push(['value', bodyValue]);
      if (bodyText) queryEntries.push(['text', bodyText]);
      if (bodyPhone) queryEntries.push(['phone', bodyPhone]);
      if (bodyDirection && DIRECTION_RE.test(bodyDirection)) {
        queryEntries.push(['direction', bodyDirection]);
      }
      if (bodyPackage && PKG_RE.test(bodyPackage)) {
        queryEntries.push(['package', bodyPackage]);
      } else {
        queryEntries.push(['package', 'none']);
      }

      const qs = encodeMacroDroidQuery(queryEntries);
      targetUrl = `https://${ALLOWED_HOST}/${segments[0]}/${encodeURIComponent(bodyAction)}${qs ? `?${qs}` : ''}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    try {
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'error',
        signal: controller.signal,
      });
      const text = (await upstream.text().catch(() => '')).trim().slice(0, 240);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: upstream.ok,
        httpStatus: upstream.status,
        body: text,
        dispatchedUrl: targetUrl,
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      res.status(isTimeout ? 504 : 502).json({
        ok: false,
        httpStatus: isTimeout ? 504 : 502,
        error: isTimeout
          ? 'Timed out waiting for MacroDroid cloud webhook.'
          : 'Unable to reach MacroDroid cloud webhook.',
        dispatchedUrl: targetUrl,
      });
    } finally {
      clearTimeout(timer);
    }
  });

  const server = http.createServer(app);

  // Live API WebSocket Bridge (/api/live) using gemini-3.8-live with keepalive heartbeat
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 4 * 1024 * 1024, // 4MB cap for safety
  });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    if (url.pathname === '/api/live') {
      const origin = request.headers.origin;
      const hostHeader =
        (typeof request.headers['x-forwarded-host'] === 'string' &&
          request.headers['x-forwarded-host']) ||
        request.headers.host;

      if (!isAllowedOrigin(origin, hostHeader)) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket, request) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    const mode = url.searchParams.get('mode') === 'camera' ? 'camera' : 'voice';

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(JSON.stringify(payload));
        } catch {
          // Ignore send failures on closing sockets
        }
      }
    };

    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;
    let isAlive = true;

    // 25s ping/pong keepalive prevents carrier/proxy idle disconnects on mobile
    clientWs.on('pong', () => {
      isAlive = true;
    });

    const heartbeat = setInterval(() => {
      if (isClosing || clientWs.readyState !== WebSocket.OPEN) {
        clearInterval(heartbeat);
        return;
      }
      if (!isAlive) {
        clientWs.terminate();
        return;
      }
      isAlive = false;
      try {
        clientWs.ping();
      } catch {
        clientWs.terminate();
      }
    }, 25000);

    const cleanupSession = () => {
      if (isClosing) return;
      isClosing = true;
      clearInterval(heartbeat);
      try {
        liveSession?.close();
      } catch {
        // Ignore already-closed session
      }
      liveSession = null;
    };

    clientWs.on('close', cleanupSession);
    clientWs.on('error', cleanupSession);

    try {
      const ai = createGeminiClient();
      const rawMemoryParam = (url.searchParams.get('memory') || '').trim().slice(0, 1600);
      const baseInstruction =
        mode === 'camera'
          ? 'You are JARVIS in live camera vision mode. Speak in natural, concise Hinglish. If the user’s name is in the Persistent Memory Bank below, address them by name; otherwise always address them respectfully as "Sir". Observe the live camera feed accurately and answer questions directly without sci-fi filler or fabricated telemetry.'
          : 'You are JARVIS on a live voice call. Speak in warm, natural, crisp Hinglish—conversational, fast, and helpful, like a real voice call with a sharp assistant. If the user’s name is in the Persistent Memory Bank below, address them by name; otherwise always address them respectfully as "Sir". You have full access to native Android, screen UI control, Google Contacts, and device automation tools (`open_android_app`, `android_ui_automation`, `run_android_os_action`, `search_contacts`, `list_contacts`, `make_call`, `send_sms`, `set_alarm`, `search_youtube`, `send_whatsapp`, `set_timer_alarm`, `android_system_control`, `open_url`, `copy_to_clipboard`). Whenever the user asks to open any mobile app (YouTube, WhatsApp, Instagram, Spotify, BGMI, Where is my Train, MacroDroid, DJI Mimo, Camera, Settings, etc.), ALWAYS call `open_android_app` (and pass the verified Play Store `packageName` if known, e.g. `com.whereismytrain.android`, `com.arlosoft.macrodroid`, `dji.mimo`) — NEVER call `open_url` with a website link. Whenever the user asks to scroll, swipe, watch next/previous reel, click/tap a button on screen, type text, search inside the screen, or go back/home, ALWAYS call `android_ui_automation`! Never confuse Hinglish filler like "mere phone me BGMI kholo" or "mere phone se WhatsApp kholo" with `app_name: "phone"`. NEVER call `make_call` without real phone digits; if the user names a person ("Mom ko call karo"), call `search_contacts` first! If `open_android_app` returns `status: "not_installed"`, clearly tell the user that the app is not installed on their phone instead of opening Play Store or a website. If it returns `status: "needs_os_launcher"`, briefly ask them to tap "Configure App Webhook" on screen to set either a Single Master Webhook URL or a dedicated Per-App URL in Settings. If it returns `requiresTap: true` or `status: "needs_tap"`, tell the user to tap the Open App button on screen to launch it directly. Confirm tool actions out loud in natural Hinglish (e.g., "Done sir, next reel swipe kar diya hai").';
      const systemInstruction = rawMemoryParam
        ? `${baseInstruction}\n\nPersistent Memory Bank (remember these about the user):\n${rawMemoryParam}`
        : baseInstruction;

      const connectedSession = await ai.live.connect({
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
            // Connected signal emitted right after liveSession is assigned below
          },
          onmessage: (message: LiveServerMessage) => {
            if (message.toolCall?.functionCalls && message.toolCall.functionCalls.length > 0) {
              sendSafe({
                type: 'tool_call',
                calls: message.toolCall.functionCalls.map((fc) => ({
                  id: fc.id,
                  name: fc.name,
                  args: (fc.args as Record<string, unknown>) ?? {},
                })),
              });
            }

            const content = message.serverContent;
            if (!content) return;

            if (content.interrupted) {
              sendSafe({ type: 'interrupted' });
            }

            if (content.inputTranscription?.text) {
              sendSafe({
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              sendSafe({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ type: 'audio', data: part.inlineData.data });
              }
            }

            if (content.turnComplete) {
              sendSafe({ type: 'turn_complete' });
            }
          },
          onerror: (event: unknown) => {
            const msg = extractErrorMessage(
              event,
              'Live voice session encountered a connection error.'
            );
            sendSafe({ type: 'error', message: msg });
          },
          onclose: (event: unknown) => {
            if (!isClosing) {
              const reason =
                event &&
                typeof event === 'object' &&
                'reason' in event &&
                typeof (event as { reason?: unknown }).reason === 'string'
                  ? (event as { reason: string }).reason.trim()
                  : '';
              if (reason) {
                sendSafe({ type: 'error', message: reason });
              } else {
                sendSafe({ type: 'closed' });
              }
            }
          },
        },
      });

      if (isClosing) {
        try {
          connectedSession.close();
        } catch {
          // Ignore already-closed session
        }
        return;
      }

      liveSession = connectedSession;
      sendSafe({ type: 'connected', mode });
    } catch (err) {
      const formatted = formatApiError(err);
      sendSafe({ type: 'error', message: formatted.message });
      cleanupSession();
      try {
        clientWs.close();
      } catch {
        // ignore
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession || isClosing) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          video?: string;
          text?: string;
          functionResponses?: Array<{
            id?: string;
            name: string;
            response: Record<string, unknown>;
          }>;
        };

        if (
          msg.type === 'tool_response' &&
          Array.isArray(msg.functionResponses) &&
          msg.functionResponses.length > 0
        ) {
          liveSession.sendToolResponse({
            functionResponses: msg.functionResponses,
          });
        } else if (typeof msg.audio === 'string' && msg.audio.length > 0) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (typeof msg.video === 'string' && msg.video.length > 0) {
          liveSession.sendRealtimeInput({
            video: { data: msg.video, mimeType: 'image/jpeg' },
          });
        } else if (typeof msg.text === 'string' && msg.text.trim()) {
          liveSession.sendRealtimeInput({ text: msg.text });
        }
      } catch {
        // Ignore malformed client frames
      }
    });
  });

  // Serve /piper WASM & MJS runtime assets directly as static files before Vite's dev transform
  // middleware so dynamic browser import('/piper/ort-wasm-simd-threaded.mjs') never triggers
  // Vite's public-directory import restriction.
  const publicPiperDir = path.join(__dirname, 'public', 'piper');
  app.use(
    '/piper',
    express.static(publicPiperDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.mjs') || filePath.endsWith('.js')) {
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        } else if (filePath.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm');
        } else if (filePath.endsWith('.json')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
        }
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`JARVIS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JARVIS server:', err);
  process.exit(1);
});
