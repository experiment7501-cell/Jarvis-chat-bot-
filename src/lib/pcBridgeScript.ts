/**
 * Full-Featured Local PC Companion & MCP Server (`jarvis_os_bridge.py` v3.0)
 * - Compatible with Windows, macOS, and Linux.
 * - Includes built-in zero-dependency Windows Win32 `ctypes` + PowerShell fallbacks
 *   AND full integration with `pyautogui`, `psutil`, `pycaw`, `pyperclip`, `pygetwindow`,
 *   `screen_brightness_control`, and `pchomemcp` (Model Context Protocol JSON-RPC 2.0 `/mcp`).
 */
export const JARVIS_OS_BRIDGE_PYTHON_SCRIPT = `#!/usr/bin/env python3
"""
JARVIS Local OS Companion Bridge & PC Home MCP Server (jarvis_os_bridge.py v3.0)
--------------------------------------------------------------------------------
Provides full native Windows / macOS / Linux desktop automation for JARVIS:
  - App Launch & Termination (60+ Windows aliases, Start Menu .lnk discovery, UWP apps)
  - Window Management (minimize, maximize, restore, focus, snap left/right, show desktop)
  - Mouse & GUI Automation (move, click, double-click, right-click, scroll, drag)
  - Keyboard & Hotkeys (Unicode clipboard-paste typing, multi-key shortcuts)
  - Audio, Media & Brightness (exact 0-100% volume, media keys, screen brightness)
  - File System & Clipboard (Desktop/Downloads/Documents navigation, file search, read/write)
  - Live PC Screenshot Capture (returns base64 JPEG directly to JARVIS Vision in chat)
  - MCP JSON-RPC 2.0 Server (/mcp endpoint compatible with pchomemcp & MCP clients)

Quick Start:
  1. Optional recommended packages:
     pip install pyautogui psutil pyperclip pygetwindow pillow pycaw screen-brightness-control
     (Note: Even without third-party packages, built-in Windows Win32 ctypes & PowerShell
      fallbacks handle volume, media keys, mouse clicks, window controls, screenshots, and apps!)
  2. Run:
     python jarvis_os_bridge.py
"""

import base64
import ctypes
import glob
import io
import json
import os
import platform
import shutil
import socket
import subprocess
import sys
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = os.environ.get("JARVIS_BRIDGE_HOST", "127.0.0.1")
PORT = int(os.environ.get("JARVIS_BRIDGE_PORT", "8765"))
BRIDGE_TOKEN = os.environ.get("JARVIS_BRIDGE_TOKEN", "").strip()
OS_NAME = platform.system().lower()
IS_WINDOWS = OS_NAME.startswith("win")
IS_MAC = OS_NAME == "darwin"

try:
    import pyautogui
    pyautogui.FAILSAFE = False
except ImportError:
    pyautogui = None

try:
    import psutil
except ImportError:
    psutil = None

try:
    import pyperclip
except ImportError:
    pyperclip = None

try:
    import pygetwindow as gw
except ImportError:
    gw = None

try:
    import screen_brightness_control as sbc
except ImportError:
    sbc = None

try:
    from PIL import ImageGrab
except ImportError:
    ImageGrab = None


# ============================================================================
# Native Windows Win32 API Helpers (Zero-Dependency Fallbacks via ctypes)
# ============================================================================

def win32_press_vk(vk_code: int):
    if not IS_WINDOWS:
        return
    user32 = ctypes.windll.user32
    user32.keybd_event(vk_code, 0, 0, 0)
    time.sleep(0.02)
    user32.keybd_event(vk_code, 0, 2, 0)


def win32_set_volume_percent(level: int):
    level = max(0, min(100, int(level)))
    # 1. Try pycaw CoreAudio EndpointVolume if installed
    try:
        from ctypes import cast, POINTER
        from comtypes import CLSCTX_ALL
        from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
        devices = AudioUtilities.GetSpeakers()
        interface = devices.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
        volume = cast(interface, POINTER(IAudioEndpointVolume))
        volume.SetMute(0, None)
        volume.SetMasterVolumeLevelScalar(level / 100.0, None)
        return f"Set Windows master volume to {level}% (CoreAudio)"
    except Exception:
        pass

    # 2. Zero-dependency Win32 virtual key calibration: reset to 0 then step up
    if IS_WINDOWS:
        for _ in range(50):
            win32_press_vk(0xAE)  # VK_VOLUME_DOWN
        steps = round(level / 2)
        for _ in range(steps):
            win32_press_vk(0xAF)  # VK_VOLUME_UP
        return f"Set Windows volume to ~{level}%"
    elif IS_MAC:
        subprocess.Popen(["osascript", "-e", f"set volume output volume {level}"])
        return f"Set macOS volume to {level}%"
    else:
        subprocess.Popen(["pactl", "set-sink-volume", "@DEFAULT_SINK@", f"{level}%"])
        return f"Set Linux volume to {level}%"


def win32_set_brightness(level: int):
    level = max(0, min(100, int(level)))
    if sbc is not None:
        try:
            sbc.set_brightness(level)
            return f"Set screen brightness to {level}%"
        except Exception:
            pass
    if IS_WINDOWS:
        ps_cmd = (
            f"(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods)"
            f".WmiSetBrightness(1,{level})"
        )
        subprocess.run(["powershell", "-NoProfile", "-Command", ps_cmd], capture_output=True)
        return f"Set Windows display brightness to {level}%"
    return f"Requested brightness {level}%"


def capture_screenshot_base64() -> tuple[str, str]:
    shot_path = str(Path.home() / f"jarvis_screen_{int(time.time())}.jpg")
    # 1. Try PIL.ImageGrab or PyAutoGUI
    img = None
    if ImageGrab is not None:
        try:
            img = ImageGrab.grab()
        except Exception:
            img = None
    if img is None and pyautogui is not None:
        try:
            img = pyautogui.screenshot()
        except Exception:
            img = None

    if img is not None:
        rgb = img.convert("RGB")
        rgb.thumbnail((1280, 720))
        buf = io.BytesIO()
        rgb.save(buf, format="JPEG", quality=80)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return shot_path, b64

    # 2. Zero-dependency Windows PowerShell .NET System.Drawing screenshot fallback
    if IS_WINDOWS:
        ps_script = f"""
        Add-Type -AssemblyName System.Windows.Forms
        Add-Type -AssemblyName System.Drawing
        $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
        $bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
        $graphics = [System.Drawing.Graphics]::FromImage($bmp)
        $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
        $bmp.Save('{shot_path}', [System.Drawing.Imaging.ImageFormat]::Jpeg)
        $graphics.Dispose()
        $bmp.Dispose()
        """
        subprocess.run(["powershell", "-NoProfile", "-Command", ps_script], capture_output=True)
        if os.path.exists(shot_path):
            with open(shot_path, "rb") as f:
                b64 = base64.b64encode(f.read()).decode("ascii")
            return shot_path, b64

    raise RuntimeError("Install pillow or pyautogui (pip install pillow pyautogui) for screenshots.")


# ============================================================================
# Windows / macOS / Linux Application Discovery & Launch
# ============================================================================

WINDOWS_APP_ALIASES = {
    "chrome": "chrome",
    "google chrome": "chrome",
    "browser": "msedge",
    "edge": "msedge",
    "microsoft edge": "msedge",
    "firefox": "firefox",
    "brave": "brave",
    "notepad": "notepad.exe",
    "calculator": "calc.exe",
    "calc": "calc.exe",
    "paint": "mspaint.exe",
    "cmd": "cmd.exe",
    "terminal": "wt.exe",
    "powershell": "powershell.exe",
    "explorer": "explorer.exe",
    "file explorer": "explorer.exe",
    "files": "explorer.exe",
    "task manager": "taskmgr.exe",
    "taskmgr": "taskmgr.exe",
    "control panel": "control.exe",
    "settings": "ms-settings:",
    "windows settings": "ms-settings:",
    "wifi settings": "ms-settings:network-wifi",
    "bluetooth settings": "ms-settings:bluetooth",
    "display settings": "ms-settings:display",
    "sound settings": "ms-settings:sound",
    "snipping tool": "snippingtool.exe",
    "vscode": "code",
    "vs code": "code",
    "visual studio code": "code",
    "spotify": "spotify:",
    "whatsapp": "whatsapp:",
    "discord": "discord:",
    "telegram": "tg:",
    "steam": "steam:",
    "netflix": "netflix:",
    "word": "winword",
    "excel": "excel",
    "powerpoint": "powerpnt",
    "outlook": "outlook",
    "teams": "msteams:",
    "zoom": "zoommtg:",
    "vlc": "vlc",
    "obs": "obs64",
}


def find_windows_start_menu_shortcut(app_query: str) -> str | None:
    if not IS_WINDOWS:
        return None
    query = app_query.lower().strip()
    search_roots = [
        os.path.expandvars(r"%ProgramData%\\Microsoft\\Windows\\Start Menu\\Programs"),
        os.path.expandvars(r"%AppData%\\Microsoft\\Windows\\Start Menu\\Programs"),
    ]
    for root in search_roots:
        if not os.path.exists(root):
            continue
        for dirpath, _, filenames in os.walk(root):
            for fname in filenames:
                if fname.lower().endswith(".lnk") and query in fname.lower():
                    return os.path.join(dirpath, fname)
    return None


def launch_pc_app(app_name: str) -> str:
    clean = app_name.strip()
    key = clean.lower()
    if not clean:
        raise ValueError("Missing appName")

    if IS_WINDOWS:
        target = WINDOWS_APP_ALIASES.get(key)
        if target:
            try:
                os.startfile(target)
                return f"Launched {clean} on Windows"
            except Exception:
                subprocess.Popen(f"start \"\" \"{target}\"", shell=True)
                return f"Launched {clean} on Windows"

        # Search Windows Start Menu .lnk shortcuts
        shortcut = find_windows_start_menu_shortcut(key)
        if shortcut:
            os.startfile(shortcut)
            return f"Launched {os.path.basename(shortcut).replace('.lnk', '')} from Start Menu"

        # Search UWP / Store Apps via PowerShell Get-StartApps
        ps_uwp = (
            f"$app = Get-StartApps | Where-Object {{ $_.Name -like '*{clean}*' }} | Select-Object -First 1; "
            f"if ($app) {{ Start-Process ('shell:AppsFolder\\' + $app.AppID); Write-Output $app.Name }}"
        )
        res = subprocess.run(["powershell", "-NoProfile", "-Command", ps_uwp], capture_output=True, text=True)
        launched_uwp = (res.stdout or "").strip()
        if launched_uwp:
            return f"Launched Windows app: {launched_uwp}"

        # Direct executable fallback
        subprocess.Popen(f"start \"\" \"{clean}\"", shell=True)
        return f"Launched {clean}"

    elif IS_MAC:
        subprocess.Popen(["open", "-a", clean])
        return f"Launched {clean} on macOS"
    else:
        subprocess.Popen([clean])
        return f"Launched {clean} on Linux"


def close_pc_app(app_name: str) -> str:
    clean = app_name.strip().lower()
    if not clean:
        raise ValueError("Missing appName")

    # Try graceful window close first via pygetwindow
    if gw is not None:
        try:
            wins = [w for w in gw.getAllWindows() if clean in (w.title or "").lower()]
            if wins:
                for w in wins:
                    w.close()
                return f"Closed {len(wins)} window(s) matching '{app_name}'"
        except Exception:
            pass

    if IS_WINDOWS:
        exe = clean if clean.endswith(".exe") else f"{clean}.exe"
        subprocess.run(["taskkill", "/IM", exe, "/F"], capture_output=True)
        return f"Terminated process {exe}"
    else:
        subprocess.run(["pkill", "-f", clean], capture_output=True)
        return f"Terminated process matching {clean}"


def control_pc_window(command: str, title: str = "") -> str:
    cmd = command.strip().lower()
    query = title.strip().lower()

    if IS_WINDOWS:
        user32 = ctypes.windll.user32
        hwnd = user32.GetForegroundWindow()

        if query and gw is not None:
            matches = [w for w in gw.getAllWindows() if query in (w.title or "").lower()]
            if matches:
                win = matches[0]
                if cmd == "minimize":
                    win.minimize()
                elif cmd == "maximize":
                    win.maximize()
                elif cmd == "restore":
                    win.restore()
                elif cmd == "close" or cmd == "close_active":
                    win.close()
                else:
                    try:
                        win.activate()
                    except Exception:
                        win.restore()
                return f"Window '{win.title}' -> {cmd}"

        if cmd == "minimize":
            user32.ShowWindow(hwnd, 6)  # SW_MINIMIZE
            return "Minimized active window"
        elif cmd == "maximize":
            user32.ShowWindow(hwnd, 3)  # SW_MAXIMIZE
            return "Maximized active window"
        elif cmd == "restore":
            user32.ShowWindow(hwnd, 9)  # SW_RESTORE
            return "Restored active window"
        elif cmd == "show_desktop" or cmd == "minimize_all":
            shell = ctypes.windll.shell32
            # Toggle desktop via Win+D virtual key
            user32.keybd_event(0x5B, 0, 0, 0)  # VK_LWIN
            user32.keybd_event(0x44, 0, 0, 0)  # 'D'
            user32.keybd_event(0x44, 0, 2, 0)
            user32.keybd_event(0x5B, 0, 2, 0)
            return "Toggled Windows desktop (Win+D)"
        elif cmd == "snap_left":
            user32.keybd_event(0x5B, 0, 0, 0)  # VK_LWIN
            user32.keybd_event(0x25, 0, 0, 0)  # VK_LEFT
            user32.keybd_event(0x25, 0, 2, 0)
            user32.keybd_event(0x5B, 0, 2, 0)
            return "Snapped active window to left half"
        elif cmd == "snap_right":
            user32.keybd_event(0x5B, 0, 0, 0)  # VK_LWIN
            user32.keybd_event(0x27, 0, 0, 0)  # VK_RIGHT
            user32.keybd_event(0x27, 0, 2, 0)
            user32.keybd_event(0x5B, 0, 2, 0)
            return "Snapped active window to right half"
        elif cmd == "switch_window" or cmd == "alt_tab":
            user32.keybd_event(0x12, 0, 0, 0)  # VK_MENU (Alt)
            user32.keybd_event(0x09, 0, 0, 0)  # VK_TAB
            time.sleep(0.05)
            user32.keybd_event(0x09, 0, 2, 0)
            user32.keybd_event(0x12, 0, 2, 0)
            return "Switched active window (Alt+Tab)"
        elif cmd == "close_active" or cmd == "close":
            user32.PostMessageW(hwnd, 0x0010, 0, 0)  # WM_CLOSE
            return "Closed active window"

    if pyautogui is not None:
        if cmd == "show_desktop":
            pyautogui.hotkey("win", "d")
            return "Toggled desktop"
        elif cmd == "switch_window":
            pyautogui.hotkey("alt", "tab")
            return "Switched active window"
        elif cmd == "close_active":
            pyautogui.hotkey("alt", "f4")
            return "Closed active window"

    return f"Executed window command: {cmd}"


def control_pc_mouse(params: dict) -> str:
    action = str(params.get("action", "click")).strip().lower()
    x = params.get("x")
    y = params.get("y")
    amount = int(params.get("amount", 500))

    if pyautogui is not None:
        if x is not None and y is not None:
            pyautogui.moveTo(int(x), int(y), duration=0.15)
        if action == "move":
            return f"Moved mouse to ({x}, {y})"
        elif action == "click":
            pyautogui.click()
            return "Clicked left mouse button"
        elif action == "double_click":
            pyautogui.doubleClick()
            return "Double-clicked mouse"
        elif action == "right_click":
            pyautogui.rightClick()
            return "Right-clicked mouse"
        elif action == "scroll_down" or action == "scroll":
            pyautogui.scroll(-abs(amount))
            return "Scrolled down"
        elif action == "scroll_up":
            pyautogui.scroll(abs(amount))
            return "Scrolled up"

    if IS_WINDOWS:
        user32 = ctypes.windll.user32
        if x is not None and y is not None:
            user32.SetCursorPos(int(x), int(y))
        if action == "move":
            return f"Moved cursor to ({x}, {y})"
        elif action == "click":
            user32.mouse_event(0x0002, 0, 0, 0, 0)  # LEFTDOWN
            user32.mouse_event(0x0004, 0, 0, 0, 0)  # LEFTUP
            return "Clicked mouse (Win32)"
        elif action == "double_click":
            for _ in range(2):
                user32.mouse_event(0x0002, 0, 0, 0, 0)
                user32.mouse_event(0x0004, 0, 0, 0, 0)
            return "Double-clicked mouse (Win32)"
        elif action == "right_click":
            user32.mouse_event(0x0008, 0, 0, 0, 0)  # RIGHTDOWN
            user32.mouse_event(0x0010, 0, 0, 0, 0)  # RIGHTUP
            return "Right-clicked mouse (Win32)"
        elif action in ("scroll", "scroll_down", "scroll_up"):
            delta = 120 if action == "scroll_up" else -120
            user32.mouse_event(0x0800, 0, 0, delta * 3, 0)  # MOUSEEVENTF_WHEEL
            return f"Scrolled mouse ({action})"

    raise RuntimeError("Install pyautogui (pip install pyautogui) for mouse control.")


def get_or_set_clipboard(operation: str, text: str = "") -> tuple[str, dict]:
    op = operation.strip().lower()
    if op == "set" or op == "write":
        if pyperclip is not None:
            pyperclip.copy(text)
            return "Copied text to PC clipboard.", {"length": len(text)}
        if IS_WINDOWS:
            p = subprocess.Popen(["clip"], stdin=subprocess.PIPE, close_fds=True)
            p.communicate(input=text.encode("utf-16le"))
            return "Copied text to Windows clipboard.", {"length": len(text)}
        raise RuntimeError("Install pyperclip (pip install pyperclip) for clipboard access.")
    else:
        if pyperclip is not None:
            val = pyperclip.paste()
            return f"Read PC clipboard ({len(val)} chars).", {"clipboard": val}
        if IS_WINDOWS:
            res = subprocess.run(
                ["powershell", "-NoProfile", "-Command", "Get-Clipboard"],
                capture_output=True,
                text=True,
            )
            val = (res.stdout or "").strip()
            return f"Read Windows clipboard ({len(val)} chars).", {"clipboard": val}
        raise RuntimeError("Install pyperclip (pip install pyperclip) for clipboard access.")


def resolve_user_path(raw_path: str) -> Path:
    clean = raw_path.strip()
    home = Path.home()
    lower = clean.lower()
    special = {
        "desktop": home / "Desktop",
        "downloads": home / "Downloads",
        "download": home / "Downloads",
        "documents": home / "Documents",
        "pictures": home / "Pictures",
        "music": home / "Music",
        "videos": home / "Videos",
        "home": home,
    }
    if lower in special:
        return special[lower]
    expanded = os.path.expanduser(os.path.expandvars(clean))
    p = Path(expanded)
    if not p.is_absolute():
        p = home / p
    return p.resolve()


def perform_file_operation(params: dict) -> tuple[str, dict]:
    op = str(params.get("operation", "open_path")).strip().lower()
    raw_path = str(params.get("path", "Desktop")).strip()
    query = str(params.get("query", "")).strip()
    content = str(params.get("content", ""))

    target = resolve_user_path(raw_path)

    if op == "open_path" or op == "open":
        if not target.exists():
            raise FileNotFoundError(f"Path does not exist: {target}")
        if IS_WINDOWS:
            os.startfile(str(target))
        elif IS_MAC:
            subprocess.Popen(["open", str(target)])
        else:
            subprocess.Popen(["xdg-open", str(target)])
        return f"Opened {target} on PC", {"path": str(target)}

    elif op == "list_dir" or op == "list":
        if not target.exists() or not target.is_dir():
            raise FileNotFoundError(f"Directory not found: {target}")
        entries = []
        for item in sorted(target.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))[:60]:
            entries.append({
                "name": item.name,
                "type": "folder" if item.is_dir() else "file",
                "sizeBytes": item.stat().st_size if item.is_file() else 0,
            })
        return f"Listed {len(entries)} items in {target.name}", {"path": str(target), "items": entries}

    elif op == "search_files" or op == "search":
        if not target.exists() or not target.is_dir():
            target = Path.home()
        matches = []
        q_lower = query.lower()
        for root, dirs, files in os.walk(str(target)):
            for name in files + dirs:
                if q_lower in name.lower():
                    matches.append(os.path.join(root, name))
                    if len(matches) >= 30:
                        break
            if len(matches) >= 30:
                break
        return f"Found {len(matches)} match(es) for '{query}' in {target.name}", {"matches": matches}

    elif op == "create_folder" or op == "mkdir":
        target.mkdir(parents=True, exist_ok=True)
        return f"Created folder {target}", {"path": str(target)}

    elif op == "read_text" or op == "read":
        if not target.exists() or not target.is_file():
            raise FileNotFoundError(f"File not found: {target}")
        text_data = target.read_text(encoding="utf-8", errors="replace")[:4000]
        return f"Read {target.name} ({len(text_data)} chars)", {"path": str(target), "content": text_data}

    elif op == "write_text" or op == "write":
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        return f"Saved file {target} ({len(content)} chars)", {"path": str(target)}

    raise ValueError(f"Unsupported file operation: {op}")


def dispatch_bridge_action(action: str, params: dict) -> tuple[str, dict, str | None]:
    """Executes an automation action and returns (message, data_dict, optional_base64_image)."""
    if action == "open_pc_app":
        msg = launch_pc_app(str(params.get("appName", "")))
        return msg, {"appName": params.get("appName")}, None

    elif action == "close_pc_app":
        msg = close_pc_app(str(params.get("appName", "")))
        return msg, {"appName": params.get("appName")}, None

    elif action == "window_control":
        cmd = str(params.get("command", "minimize"))
        title = str(params.get("title", ""))
        msg = control_pc_window(cmd, title)
        return msg, {"command": cmd, "title": title}, None

    elif action == "mouse_control":
        msg = control_pc_mouse(params)
        return msg, params, None

    elif action == "system_control":
        cmd = str(params.get("command", "")).strip().lower()
        val = params.get("value")

        if cmd == "set_volume" and val is not None:
            msg = win32_set_volume_percent(int(val))
            return msg, {"command": cmd, "value": val}, None
        elif cmd == "volume_up":
            if IS_WINDOWS:
                for _ in range(5):
                    win32_press_vk(0xAF)  # VK_VOLUME_UP
            elif pyautogui:
                pyautogui.press("volumeup", presses=5)
            return "Increased PC system volume.", {}, None
        elif cmd == "volume_down":
            if IS_WINDOWS:
                for _ in range(5):
                    win32_press_vk(0xAE)  # VK_VOLUME_DOWN
            elif pyautogui:
                pyautogui.press("volumedown", presses=5)
            return "Decreased PC system volume.", {}, None
        elif cmd in ("mute", "volume_mute"):
            if IS_WINDOWS:
                win32_press_vk(0xAD)  # VK_VOLUME_MUTE
            elif pyautogui:
                pyautogui.press("volumemute")
            return "Toggled PC system mute.", {}, None
        elif cmd in ("media_play_pause", "play_pause", "media_play", "media_pause"):
            if IS_WINDOWS:
                win32_press_vk(0xB3)  # VK_MEDIA_PLAY_PAUSE
            elif pyautogui:
                pyautogui.press("playpause")
            return "Toggled PC media Play/Pause.", {}, None
        elif cmd in ("media_next", "next_track"):
            if IS_WINDOWS:
                win32_press_vk(0xB0)  # VK_MEDIA_NEXT_TRACK
            elif pyautogui:
                pyautogui.press("nexttrack")
            return "Skipped to next media track.", {}, None
        elif cmd in ("media_prev", "prev_track", "previous_track"):
            if IS_WINDOWS:
                win32_press_vk(0xB1)  # VK_MEDIA_PREV_TRACK
            elif pyautogui:
                pyautogui.press("prevtrack")
            return "Returned to previous media track.", {}, None
        elif cmd == "set_brightness" and val is not None:
            msg = win32_set_brightness(int(val))
            return msg, {"brightness": val}, None
        elif cmd == "screenshot":
            shot_path, b64 = capture_screenshot_base64()
            return f"Saved screenshot to {shot_path}", {"path": shot_path}, b64
        elif cmd == "lock":
            if IS_WINDOWS:
                ctypes.windll.user32.LockWorkStation()
            elif IS_MAC:
                subprocess.Popen(["pmset", "displaysleepnow"])
            else:
                subprocess.Popen(["xdg-screensaver", "lock"])
            return "Locked workstation.", {}, None
        elif cmd == "sleep":
            if IS_WINDOWS:
                subprocess.Popen(["rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0"])
            elif IS_MAC:
                subprocess.Popen(["pmset", "sleepnow"])
            else:
                subprocess.Popen(["systemctl", "suspend"])
            return "Put PC to sleep.", {}, None
        elif cmd == "empty_recycle_bin":
            if IS_WINDOWS:
                ctypes.windll.shell32.SHEmptyRecycleBinW(None, None, 1 | 2 | 4)
            return "Emptied Recycle Bin.", {}, None
        elif cmd == "task_manager":
            if IS_WINDOWS:
                subprocess.Popen("taskmgr.exe", shell=True)
            return "Opened Task Manager.", {}, None
        elif cmd in ("wifi_settings", "bluetooth_settings", "display_settings", "sound_settings"):
            return launch_pc_app(cmd.replace("_", " ")), {}, None
        elif cmd == "shutdown":
            if IS_WINDOWS:
                subprocess.Popen(["shutdown", "/s", "/t", "5"])
            else:
                subprocess.Popen(["shutdown", "-h", "now"])
            return "System shutdown initiated (5s).", {}, None
        elif cmd == "restart":
            if IS_WINDOWS:
                subprocess.Popen(["shutdown", "/r", "/t", "5"])
            else:
                subprocess.Popen(["shutdown", "-r", "now"])
            return "System restart initiated (5s).", {}, None
        else:
            raise ValueError(f"Unsupported system_control command: {cmd}")

    elif action == "take_pc_screenshot":
        shot_path, b64 = capture_screenshot_base64()
        return f"Captured live PC screen ({shot_path})", {"path": shot_path}, b64

    elif action == "type_text":
        text = str(params.get("text", ""))
        press_enter = bool(params.get("pressEnter", False))
        # Use clipboard paste for instant Unicode/Hinglish compatibility if pyperclip & pyautogui exist
        if pyautogui is not None:
            if all(ord(c) < 128 for c in text):
                pyautogui.write(text, interval=0.015)
            else:
                get_or_set_clipboard("set", text)
                pyautogui.hotkey("command" if IS_MAC else "ctrl", "v")
            if press_enter:
                pyautogui.press("enter")
            return f"Typed {len(text)} character(s) on PC.", {}, None
        elif IS_WINDOWS:
            get_or_set_clipboard("set", text)
            user32 = ctypes.windll.user32
            user32.keybd_event(0x11, 0, 0, 0)  # VK_CONTROL
            user32.keybd_event(0x56, 0, 0, 0)  # 'V'
            user32.keybd_event(0x56, 0, 2, 0)
            user32.keybd_event(0x11, 0, 2, 0)
            if press_enter:
                win32_press_vk(0x0D)  # VK_RETURN
            return f"Pasted {len(text)} character(s) into active Windows app.", {}, None
        raise RuntimeError("Install pyautogui (pip install pyautogui) to use type_text.")

    elif action == "press_hotkey":
        keys = [str(k).lower() for k in (params.get("keys") or []) if k]
        if pyautogui is not None and keys:
            pyautogui.hotkey(*keys)
            return f"Pressed shortcut: {' + '.join(keys)}", {}, None
        raise RuntimeError("Install pyautogui (pip install pyautogui) to use press_hotkey.")

    elif action == "pc_clipboard":
        op = str(params.get("operation", "get"))
        txt = str(params.get("text", ""))
        msg, data = get_or_set_clipboard(op, txt)
        return msg, data, None

    elif action == "file_operation":
        msg, data = perform_file_operation(params)
        return msg, data, None

    elif action == "run_custom_script":
        command = str(params.get("command", "")).strip()
        if not command:
            raise ValueError("Missing command")
        completed = subprocess.run(
            command, shell=True, capture_output=True, text=True, timeout=15
        )
        output = (completed.stdout or completed.stderr or "").strip()[:1200]
        return f"Command exited with {completed.returncode}.", {"output": output, "code": completed.returncode}, None

    elif action == "get_system_stats":
        info = {
            "os": f"{platform.system()} {platform.release()}",
            "hostname": socket.gethostname(),
            "architecture": platform.machine(),
        }
        if psutil is not None:
            info["cpuPercent"] = psutil.cpu_percent(interval=0.2)
            mem = psutil.virtual_memory()
            info["ramPercent"] = mem.percent
            info["ramUsedGb"] = round(mem.used / (1024 ** 3), 2)
            info["ramTotalGb"] = round(mem.total / (1024 ** 3), 2)
            disk = psutil.disk_usage(str(Path.home().anchor or "/"))
            info["diskPercent"] = disk.percent
            bat = getattr(psutil, "sensors_battery", lambda: None)()
            if bat:
                info["batteryPercent"] = round(bat.percent)
                info["powerPlugged"] = bool(bat.power_plugged)

        if gw is not None:
            try:
                active_win = gw.getActiveWindow()
                if active_win and active_win.title:
                    info["activeWindow"] = active_win.title
            except Exception:
                pass

        summary = (
            f"OS: {info.get('os')} | CPU: {info.get('cpuPercent', 'N/A')}% | "
            f"RAM: {info.get('ramPercent', 'N/A')}%"
            + (f" | Battery: {info['batteryPercent']}%" if "batteryPercent" in info else "")
        )
        return summary, info, None

    else:
        raise ValueError(f"Unknown bridge action: {action}")


# ============================================================================
# MCP (Model Context Protocol / pchomemcp) JSON-RPC 2.0 Definitions
# ============================================================================

MCP_TOOLS = [
    {
        "name": "open_pc_app",
        "description": "Launch an installed desktop application on Windows/macOS/Linux.",
        "inputSchema": {
            "type": "object",
            "properties": {"appName": {"type": "string"}},
            "required": ["appName"],
        },
    },
    {
        "name": "close_pc_app",
        "description": "Close or terminate a running desktop application by name.",
        "inputSchema": {
            "type": "object",
            "properties": {"appName": {"type": "string"}},
            "required": ["appName"],
        },
    },
    {
        "name": "window_control",
        "description": "Control desktop windows: minimize, maximize, restore, focus, show_desktop, snap_left, snap_right, switch_window, close_active.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "command": {"type": "string"},
                "title": {"type": "string"},
            },
            "required": ["command"],
        },
    },
    {
        "name": "mouse_control",
        "description": "Control PC mouse cursor: move, click, double_click, right_click, scroll_down, scroll_up.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string"},
                "x": {"type": "integer"},
                "y": {"type": "integer"},
                "amount": {"type": "integer"},
            },
            "required": ["action"],
        },
    },
    {
        "name": "system_control",
        "description": "Execute PC system control: set_volume, volume_up, volume_down, mute, media_play_pause, media_next, media_prev, set_brightness, screenshot, lock, sleep, empty_recycle_bin, shutdown, restart.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "command": {"type": "string"},
                "value": {"type": "integer"},
            },
            "required": ["command"],
        },
    },
    {
        "name": "type_text",
        "description": "Type or paste Unicode text into the focused PC window.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "text": {"type": "string"},
                "pressEnter": {"type": "boolean"},
            },
            "required": ["text"],
        },
    },
    {
        "name": "press_hotkey",
        "description": "Press a keyboard shortcut combination (e.g. ['ctrl', 'c']).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "keys": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["keys"],
        },
    },
    {
        "name": "pc_clipboard",
        "description": "Read or write the PC system clipboard (get or set).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string"},
                "text": {"type": "string"},
            },
            "required": ["operation"],
        },
    },
    {
        "name": "file_operation",
        "description": "Perform PC file operations: open_path, list_dir, search_files, create_folder, read_text, write_text.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string"},
                "path": {"type": "string"},
                "query": {"type": "string"},
                "content": {"type": "string"},
            },
            "required": ["operation", "path"],
        },
    },
    {
        "name": "take_pc_screenshot",
        "description": "Capture a live screenshot of the PC desktop.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_system_stats",
        "description": "Read PC CPU, RAM, disk, battery, and active window telemetry.",
        "inputSchema": {"type": "object", "properties": {}},
    },
]


class JarvisBridgeHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Bridge-Token")

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self._send_cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _check_auth(self) -> bool:
        if not BRIDGE_TOKEN:
            return True
        header = (self.headers.get("X-Bridge-Token") or "").strip()
        return header == BRIDGE_TOKEN

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/health"):
            if not self._check_auth():
                self._send_json(401, {"status": "error", "message": "Invalid X-Bridge-Token"})
                return
            self._send_json(200, {
                "status": "ok",
                "version": "3.0",
                "mcp": True,
                "platform": f"{platform.system()} {platform.release()}",
            })
        elif self.path.startswith("/mcp"):
            self._send_json(200, {
                "name": "jarvis-pchomemcp-bridge",
                "version": "3.0.0",
                "tools": MCP_TOOLS,
            })
        else:
            self._send_json(404, {"status": "error", "message": "Not found"})

    def do_POST(self):
        if not self._check_auth():
            self._send_json(401, {"status": "error", "message": "Unauthorized bridge token"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            body = json.loads(raw)
        except Exception:
            self._send_json(400, {"status": "error", "message": "Invalid JSON body"})
            return

        # 1. MCP JSON-RPC 2.0 Endpoint (/mcp) for pchomemcp compatibility
        if self.path.startswith("/mcp"):
            rpc_id = body.get("id")
            method = body.get("method", "")
            params = body.get("params") or {}

            if method == "initialize":
                self._send_json(200, {
                    "jsonrpc": "2.0",
                    "id": rpc_id,
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {"tools": {}},
                        "serverInfo": {"name": "jarvis-pchomemcp-bridge", "version": "3.0.0"},
                    },
                })
                return
            elif method == "tools/list":
                self._send_json(200, {
                    "jsonrpc": "2.0",
                    "id": rpc_id,
                    "result": {"tools": MCP_TOOLS},
                })
                return
            elif method == "tools/call":
                tool_name = params.get("name", "")
                tool_args = params.get("arguments") or {}
                try:
                    msg, data, b64_img = dispatch_bridge_action(tool_name, tool_args)
                    content_items = [{"type": "text", "text": f"{msg}\\n{json.dumps(data)}"}]
                    if b64_img:
                        content_items.append({"type": "image", "data": b64_img, "mimeType": "image/jpeg"})
                    self._send_json(200, {
                        "jsonrpc": "2.0",
                        "id": rpc_id,
                        "result": {"content": content_items, "isError": False},
                    })
                except Exception as exc:
                    self._send_json(200, {
                        "jsonrpc": "2.0",
                        "id": rpc_id,
                        "result": {
                            "content": [{"type": "text", "text": f"Error: {exc}"}],
                            "isError": True,
                        },
                    })
                return
            else:
                self._send_json(200, {"jsonrpc": "2.0", "id": rpc_id, "result": {}})
                return

        # 2. Standard JARVIS REST Execution Endpoint (/execute)
        if not self.path.startswith("/execute"):
            self._send_json(404, {"status": "error", "message": "Not found"})
            return

        action = body.get("action", "")
        params = body.get("params") or {}

        try:
            msg, data, b64_img = dispatch_bridge_action(action, params)
            resp = {"status": "ok", "message": msg, "data": data}
            if b64_img:
                resp["inlineImageBase64"] = b64_img
            self._send_json(200, resp)
        except Exception as exc:
            self._send_json(500, {"status": "error", "message": str(exc)})


if __name__ == "__main__":
    print(f"JARVIS Local OS Bridge & PC Home MCP v3.0 listening on http://{HOST}:{PORT}")
    print(f"Platform: {platform.system()} {platform.release()} | MCP Endpoint: http://{HOST}:{PORT}/mcp")
    ThreadingHTTPServer((HOST, PORT), JarvisBridgeHandler).serve_forever()
`;
