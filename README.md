# Install Now For Android app From the Website and your Paste Your Gemini api key and start 

# (https://jarvis-chat-bot-seven.vercel.app/)



# Jarvis Premium Chat Bot 

Personal AI assistant with a Warm Cotton & Sculpted 3D Clay interface, Gemini streaming chat with multi-model failover, Live Voice calls, Live Camera vision, PWA support, and a standalone native Android app (`com.jarvis.assistant`).

## Automatic Android APK Builds on GitHub

Every push to `main` (or `master`) automatically triggers the **Build & Release Jarvis Premium Chat Bot Android APK** GitHub Actions workflow, which compiles a fresh native Android APK and updates the **Latest** GitHub Release with `Jarvis-premium--chat-bot-latest.apk`.

### How to Publish & Download on Your Phone

1. **Push from AI Studio**: Click the **Push to GitHub** button in the AI Studio toolbar to push this repository to your GitHub account.
2. **Wait ~2–3 minutes**: GitHub Actions automatically builds `Jarvis-OS-latest.apk` and publishes it under your repository's **Releases** tab (and updates it on every future push).
3. **Install on Android**: Open your repository's **Releases** page on your phone, download **`Jarvis-Premium-Chat-Bot-latest.apk`**, and tap it to install (enable *Install unknown apps* if prompted). Future updates install right over the existing app without losing your saved history.

### Optional Backend URL Override

By default, the Android APK connects to your hosted JARVIS cloud backend. You can also:
- Set a GitHub repository variable named `JARVIS_BACKEND_URL` (**Settings -> Secrets and variables -> Actions -> Variables**) to bake a custom server URL into future APK builds, or
- Change the server URL anytime inside the app under **Settings -> Backend Server** and tap **Test Connection**.
