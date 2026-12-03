# JARVIS AI Assistant

Personal AI assistant with a Warm Cotton & Sculpted 3D Clay interface, Gemini multimodal chat with built-in photo & video camera capture, hands-free Live Voice calls, Live Camera Vision, persistent Memory Bank, native Android system automation, and a Local PC Companion Bridge (`v4`).

- **Live Web App (PWA):** [https://jarvis-chat-bot-seven.vercel.app/](https://jarvis-chat-bot-seven.vercel.app/)
- **Android Package:** `com.jarvis.assistant`

---

## Core Capabilities

- **Multimodal Gemini Chat:** Streaming replies with multi-model rate-limit failover, Google Search grounding, Markdown + syntax-highlighted code blocks, and direct **Photo & Video camera capture** or gallery uploads right from the chat bar.
- **Hands-Free Voice & Wake Word:** Live bidirectional voice conversations, `"Hey Jarvis"` wake-word activation, offline neural TTS (`Piper WASM`), browser speech, and Gemini voice options.
- **Live Camera Vision:** Dedicated fullscreen real-time camera session accessible from the Home hub and bottom dock.
- **Native Android Automation & Screen Vision:** Deep Capacitor/Android integration (`JarvisAndroidAutomationPlugin` + Accessibility Service) for live screen reading, accurate tap/scroll/type execution, direct phone calling, native phonebook sync, and WhatsApp, YouTube, Instagram, and system controls — with zero MacroDroid or webhook dependencies.
- **Contacts & Calling Directory:** Sync directly from the Android phonebook (on APK), import `.vcf` / `.csv` contact files anywhere, add contacts manually, or connect Google Contacts.
- **Persistent Memory Bank:** Structured user profile, preferences, habits, facts, and corrections with custom theme-synced controls and automatic learning.
- **Local PC Companion Bridge (v4):** Cross-platform Python desktop bridge with MCP JSON-RPC support for reliable desktop automation (apps, shortcuts, clipboard, screenshots, volume/brightness, and system telemetry).

---

## Automatic Android APK Builds on GitHub

Every push to `main` (or `master`) automatically runs the **Build & Release JARVIS AI Assistant Android APK** GitHub Actions workflow, compiling a fresh native Android APK and updating the **Latest** GitHub Release with `JARVIS-AI-Assistant-latest.apk`.

### Install or Upgrade on Android

1. Open this repository's **Releases** page on your Android phone.
2. Download **`JARVIS-AI-Assistant-latest.apk`** and tap it to install (allow *Install unknown apps* if prompted).
3. Open **Settings -> Gemini API Key** inside the app to save your own Google AI Studio Gemini API key for direct multimodal uploads, Live Voice, and Live Vision.
4. Future APK releases install cleanly over your existing app without clearing saved chats or memories.
