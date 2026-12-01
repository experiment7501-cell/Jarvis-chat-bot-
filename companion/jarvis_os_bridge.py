#!/usr/bin/env python3
"""
JARVIS OS Local PC Companion Bridge (localhost:8765)
Zero-dependency standard-library HTTP server with optional pyautogui / psutil support.

Quick Start:
  1. Optional extras for typing, hotkeys, screenshots & stats:
       pip install pyautogui psutil
  2. Optional token security:
       set JARVIS_BRIDGE_TOKEN=your-secret   (Windows)
       export JARVIS_BRIDGE_TOKEN=your-secret (macOS/Linux)
  3. Run:
       python jarvis_os_bridge.py
"""
import json
import os
import platform
import shutil
import subprocess
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = "127.0.0.1"
PORT = int(os.environ.get("JARVIS_BRIDGE_PORT", "8765"))
BRIDGE_TOKEN = os.environ.get("JARVIS_BRIDGE_TOKEN", "").strip()
SYSTEM = platform.system().lower()


def open_pc_app(app_name: str):
    if not app_name:
        return False, "Application name is required."
    clean = app_name.strip()
    try:
        if SYSTEM == "windows":
            aliases = {
                "chrome": "chrome",
                "notepad": "notepad",
                "calculator": "calc",
                "calc": "calc",
                "explorer": "explorer",
                "vscode": "code",
                "vs code": "code",
                "cmd": "cmd",
                "terminal": "wt",
                "spotify": "spotify",
            }
            target = aliases.get(clean.lower(), clean)
            os.startfile(target)  # type: ignore[attr-defined]
        elif SYSTEM == "darwin":
            subprocess.Popen(["open", "-a", clean])
        else:
            binary = shutil.which(clean.lower()) or clean
            subprocess.Popen([binary])
        return True, f"Launched {clean} on {platform.system()}."
    except Exception as exc:
        return False, f"Could not launch {clean}: {exc}"


def system_control(command: str):
    cmd = (command or "").strip().lower()
    try:
        if cmd == "screenshot":
            try:
                import pyautogui
                out = os.path.join(os.path.expanduser("~"), "Desktop", "jarvis_screenshot.png")
                pyautogui.screenshot(out)
                return True, f"Saved screenshot to {out}"
            except Exception as exc:
                return False, f"Install pyautogui for screenshots: {exc}"

        if SYSTEM == "windows":
            if cmd == "lock":
                subprocess.run(["rundll32.exe", "user32.dll,LockWorkStation"], check=False)
                return True, "Workstation locked."
            if cmd == "shutdown":
                subprocess.run(["shutdown", "/s", "/t", "5"], check=False)
                return True, "Windows shutdown scheduled in 5 seconds."
            if cmd == "restart":
                subprocess.run(["shutdown", "/r", "/t", "5"], check=False)
                return True, "Windows restart scheduled in 5 seconds."
            if cmd in ("volume_up", "volume_down", "mute"):
                try:
                    import pyautogui
                    key_map = {"volume_up": "volumeup", "volume_down": "volumedown", "mute": "volumemute"}
                    pyautogui.press(key_map[cmd])
                    return True, f"Executed {cmd}."
                except Exception as exc:
                    return False, f"Install pyautogui for volume keys: {exc}"
        elif SYSTEM == "darwin":
            if cmd == "volume_up":
                subprocess.run(["osascript", "-e", "set volume output volume ((output volume of (get volume settings)) + 10)"], check=False)
                return True, "Increased volume."
            if cmd == "volume_down":
                subprocess.run(["osascript", "-e", "set volume output volume ((output volume of (get volume settings)) - 10)"], check=False)
                return True, "Decreased volume."
            if cmd == "mute":
                subprocess.run(["osascript", "-e", "set volume with output muted"], check=False)
                return True, "Muted audio."
            if cmd == "lock":
                subprocess.run(["pmset", "displaysleepnow"], check=False)
                return True, "Display locked."
        else:
            if cmd == "volume_up":
                subprocess.run(["pactl", "set-sink-volume", "@DEFAULT_SINK@", "+10%"], check=False)
                return True, "Increased volume."
            if cmd == "volume_down":
                subprocess.run(["pactl", "set-sink-volume", "@DEFAULT_SINK@", "-10%"], check=False)
                return True, "Decreased volume."
            if cmd == "mute":
                subprocess.run(["pactl", "set-sink-mute", "@DEFAULT_SINK@", "toggle"], check=False)
                return True, "Toggled mute."
            if cmd == "lock":
                subprocess.run(["loginctl", "lock-session"], check=False)
                return True, "Session locked."

        return False, f"Unsupported system_control command '{cmd}' on {platform.system()}."
    except Exception as exc:
        return False, f"system_control failed: {exc}"


def get_system_stats():
    stats = {"os": platform.platform(), "python": platform.python_version()}
    try:
        import psutil
        stats["cpuPercent"] = psutil.cpu_percent(interval=0.3)
        mem = psutil.virtual_memory()
        stats["memoryPercent"] = mem.percent
        stats["memoryUsedGb"] = round(mem.used / (1024 ** 3), 2)
        stats["memoryTotalGb"] = round(mem.total / (1024 ** 3), 2)
        batt = psutil.sensors_battery()
        if batt:
            stats["batteryPercent"] = round(batt.percent)
            stats["pluggedIn"] = batt.power_plugged
    except ImportError:
        stats["note"] = "Install psutil for CPU, RAM, and battery percentages."
    return True, "Collected system stats.", stats


class BridgeHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        origin = self.headers.get("Origin") or "*"
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Bridge-Token")

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self._send_cors()
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _check_auth(self) -> bool:
        if not BRIDGE_TOKEN:
            return True
        return (self.headers.get("X-Bridge-Token") or "").strip() == BRIDGE_TOKEN

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            if not self._check_auth():
                self._send_json(401, {"error": "Invalid X-Bridge-Token"})
                return
            self._send_json(200, {"status": "ok", "platform": platform.system()})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/execute":
            self._send_json(404, {"error": "Not found"})
            return
        if not self._check_auth():
            self._send_json(401, {"error": "Invalid X-Bridge-Token"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        try:
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except Exception:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        action = str(body.get("action") or "").strip()
        params = body.get("params") or {}

        if action == "open_pc_app":
            ok, msg = open_pc_app(str(params.get("appName") or params.get("app") or ""))
            self._send_json(200 if ok else 400, {"ok": ok, "message": msg})
        elif action == "system_control":
            ok, msg = system_control(str(params.get("command") or ""))
            self._send_json(200 if ok else 400, {"ok": ok, "message": msg})
        elif action == "type_text":
            try:
                import pyautogui
                text = str(params.get("text") or "")
                pyautogui.write(text, interval=0.02)
                self._send_json(200, {"ok": True, "message": f"Typed {len(text)} characters."})
            except Exception as exc:
                self._send_json(400, {"ok": False, "error": f"Install pyautogui to type text: {exc}"})
        elif action == "press_hotkey":
            try:
                import pyautogui
                keys = params.get("keys") or []
                if isinstance(keys, str):
                    keys = [k.strip() for k in keys.split("+") if k.strip()]
                pyautogui.hotkey(*keys)
                self._send_json(200, {"ok": True, "message": f"Pressed hotkey {'+'.join(keys)}."})
            except Exception as exc:
                self._send_json(400, {"ok": False, "error": f"Install pyautogui for hotkeys: {exc}"})
        elif action == "get_system_stats":
            ok, msg, stats = get_system_stats()
            self._send_json(200, {"ok": ok, "message": msg, "stats": stats})
        elif action == "run_custom_script":
            cmd_str = str(params.get("command") or "").strip()
            if not cmd_str:
                self._send_json(400, {"ok": False, "error": "Command is required."})
                return
            try:
                proc = subprocess.run(cmd_str, shell=True, capture_output=True, text=True, timeout=20)
                out = (proc.stdout or proc.stderr or "Done.").strip()[:1000]
                self._send_json(200, {"ok": proc.returncode == 0, "message": out, "exitCode": proc.returncode})
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
        else:
            self._send_json(400, {"ok": False, "error": f"Unsupported action: {action}"})


if __name__ == "__main__":
    print(f"JARVIS OS Bridge listening on http://{HOST}:{PORT} ({platform.system()})")
    HTTPServer((HOST, PORT), BridgeHandler).serve_forever()
