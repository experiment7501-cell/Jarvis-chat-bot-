import os
import json
import threading
import asyncio
import pygame
import psutil
import speech_recognition as sr
import webbrowser
import pyperclip
import pyautogui
import cv2
import numpy as np
import time
import chromadb
from textblob import TextBlob
import screen_brightness_control as sbc
from PIL import Image, ImageGrab
from plyer import filechooser
from kivymd.app import MDApp
from kivy.lang import Builder
from kivy.clock import Clock
from kivy.core.window import Window
from kivy.graphics.texture import Texture
from kivymd.uix.list import ThreeLineListItem
from google import genai
from google.genai import types
import edge_tts

Window.size = (450, 750)

# --- ADVANCED GEMINI FUNCTION CALLING TOOLS ---
def open_website(url: str):
    webbrowser.open(url)
    return f"Successfully opened {url}"

def get_device_status():
    cpu = psutil.cpu_percent()
    ram = psutil.virtual_memory().percent
    batt = psutil.sensors_battery()
    batt_percent = batt.percent if batt else 100
    return f"CPU Usage: {cpu}%, RAM Usage: {ram}%, Battery Level: {batt_percent}%"

def set_brightness(level: int):
    sbc.set_brightness(level)
    return f"Brightness set to {level}%"

def read_clipboard():
    text = pyperclip.paste()
    return f"Clipboard contents: {text}" if text else "Clipboard is empty."

def type_text_on_screen(text: str):
    pyautogui.write(text, interval=0.05)
    return f"Typed: {text}"

KV = '''
MDNavigationLayout:
    MDScreenManager:
        MDScreen:
            md_bg_color: 0.02, 0.02, 0.03, 1
            MDBoxLayout:
                orientation: 'vertical'
                MDTopAppBar:
                    title: "J.A.R.V.I.S. OMEGA"
                    md_bg_color: 0.05, 0.05, 0.08, 1
                    specific_text_color: 0, 1, 0.8, 1
                    left_action_items: [["menu", lambda x: nav_drawer.set_state("open")]]
                MDBoxLayout:
                    orientation: 'vertical'
                    padding: "10dp"
                    spacing: "10dp"
                    MDBoxLayout:
                        size_hint_y: None
                        height: "50dp"
                        spacing: "10dp"
                        md_bg_color: 0.05, 0.05, 0.08, 1
                        radius: [10, 10, 10, 10]
                        padding: "10dp"
                        MDIcon:
                            id: live_indicator
                            icon: "record-circle-outline"
                            theme_text_color: "Custom"
                            text_color: 0.3, 0.3, 0.3, 1
                        MDLabel:
                            id: cpu_label
                            text: "CPU: --%"
                            theme_text_color: "Custom"
                            text_color: 0, 1, 0.8, 1
                        MDLabel:
                            id: sentiment_label
                            text: "MOOD: NEUTRAL"
                            theme_text_color: "Custom"
                            text_color: 0, 1, 0.8, 1
                    MDBoxLayout:
                        id: camera_container
                        size_hint_y: None
                        height: "0dp"
                        opacity: 0
                        radius: [10, 10, 10, 10]
                        md_bg_color: 0, 0, 0, 1
                        orientation: 'vertical'
                        Image:
                            id: live_camera_feed
                            allow_stretch: True
                            keep_ratio: True
                    ScrollView:
                        MDList:
                            id: chat_list
                            spacing: "5dp"
                    MDBoxLayout:
                        size_hint_y: None
                        height: "60dp"
                        spacing: "8dp"
                        padding: ["5dp", "5dp", "5dp", "5dp"]
                        md_bg_color: 0.05, 0.05, 0.08, 1
                        radius: [15, 15, 15, 15]
                        MDIconButton:
                            icon: "paperclip"
                            on_release: app.choose_file()
                        MDTextField:
                            id: text_input
                            hint_text: "Awaiting command..."
                            mode: "fill"
                            radius: [10, 10, 10, 10]
                            on_text_validate: app.send_message()
                        MDIconButton:
                            id: live_vision_btn
                            icon: "camera-iris"
                            icon_size: "28sp"
                            theme_text_color: "Custom"
                            text_color: 0, 1, 0.8, 1
                            md_bg_color: 0, 0.3, 0.3, 1
                            on_release: app.toggle_live_vision()
                        MDIconButton:
                            icon: "microphone-outline"
                            on_release: app.start_listening()
                        MDIconButton:
                            icon: "send-outline"
                            on_release: app.send_message()
    MDNavigationDrawer:
        id: nav_drawer
        md_bg_color: 0.05, 0.05, 0.08, 1
        MDBoxLayout:
            orientation: 'vertical'
            padding: "10dp"
            spacing: "15dp"
            MDLabel:
                text: "OMEGA PROTOCOLS"
                font_style: "H6"
                theme_text_color: "Custom"
                text_color: 0, 1, 0.8, 1
                halign: "center"
            ScrollView:
                MDBoxLayout:
                    orientation: 'vertical'
                    spacing: "15dp"
                    # Add toggles here...
'''

class JarvisApp(MDApp):
    def build(self):
        self.theme_cls.theme_style = "Dark"
        self.theme_cls.primary_palette = "Cyan"
        self.chroma_client = chromadb.Client()
        self.memory_collection = self.chroma_client.create_collection(name="jarvis_memory")
        self.protocols = {'search': True, 'os_auto': True, 'memory': True, 'tts': True, 'vision_source': 'camera'}
        self.live_mode_active = False
        self.capture = None
        self.camera_event = None
        self.current_vision_frame = None
        self.is_speaking = False
        self.stop_listening_fn = None
        self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        self.api_key = os.environ.get("GEMINI_API_KEY", "YOUR_API_KEY_HERE")
        self.client = genai.Client(api_key=self.api_key)
        self.system_instruction = "You are JARVIS OMEGA, an ultra-advanced sentient assistant. Address the user respectfully as Sir unless they tell you their name. Use Sentiment Analysis, Vector Memory, Live Vision, and OS Automation."
        self.init_gemini()
        self.tts_voice = "en-GB-RyanNeural"
        pygame.mixer.init()
        self.recognizer = sr.Recognizer()
        self.mic = sr.Microphone()
        with self.mic as source: self.recognizer.adjust_for_ambient_noise(source)
        Clock.schedule_interval(self.update_stats, 2.0)
        return Builder.load_string(KV)

    def init_gemini(self):
        tools = []
        if self.protocols['search']: tools.append(types.Tool(google_search=types.GoogleSearch()))
        if self.protocols['os_auto']: tools.extend([open_website, get_device_status, set_brightness, read_clipboard, type_text_on_screen])
        self.chat = self.client.chats.create(model="gemini-3.1-flash-preview", config=types.GenerateContentConfig(system_instruction=self.system_instruction, tools=tools if tools else None))

    def update_stats(self, dt):
        self.root.ids.cpu_label.text = f"CPU: {psutil.cpu_percent()}%"

    def analyze_sentiment(self, text):
        analysis = TextBlob(text)
        sentiment = "NEUTRAL"
        if analysis.sentiment.polarity > 0.1: sentiment = "HAPPY"
        elif analysis.sentiment.polarity < -0.1: sentiment = "CONCERNED"
        self.root.ids.sentiment_label.text = f"MOOD: {sentiment}"
        return sentiment

    def add_memory(self, text):
        if self.protocols['memory']: self.memory_collection.add(documents=[text], ids=[str(time.time())])

    def get_memory(self, query):
        if not self.protocols['memory']: return ""
        results = self.memory_collection.query(query_texts=[query], n_results=2)
        return "\n".join(results['documents'][0])

    def process_ai_response(self, text, frame=None):
        try:
            sentiment = self.analyze_sentiment(text)
            self.add_memory(text)
            context = self.get_memory(text)
            full_prompt = f"Context: {context}\n\nUser Sentiment: {sentiment}\n\nUser: {text}"
            contents = [frame, full_prompt] if frame else [full_prompt]
            response = self.chat.send_message(contents)
            ai_text = response.text
            if ai_text:
                self.add_chat_bubble("JARVIS", ai_text)
                if self.protocols['tts']: self.speak(ai_text)
        except Exception as e: self.add_chat_bubble("SYSTEM", f"Error: {str(e)}")

    def toggle_live_vision(self):
        if not self.live_mode_active:
            self.live_mode_active = True
            self.root.ids.live_vision_btn.md_bg_color = (1, 0, 0.3, 1)
            self.root.ids.camera_container.height = "220dp"
            self.root.ids.camera_container.opacity = 1
            if self.protocols['vision_source'] == "camera": self.capture = cv2.VideoCapture(0)
            self.camera_event = Clock.schedule_interval(self.update_vision_feed, 1.0 / 15.0)
            self.stop_listening_fn = self.recognizer.listen_in_background(self.mic, self.audio_callback)
            self.add_chat_bubble("SYSTEM", "[LIVE MODE ACTIVATED]")
        else:
            self.live_mode_active = False
            self.root.ids.live_vision_btn.md_bg_color = (0, 0.3, 0.3, 1)
            self.root.ids.camera_container.height = "0dp"
            self.root.ids.camera_container.opacity = 0
            if self.camera_event: self.camera_event.cancel()
            if self.capture: self.capture.release()
            if self.stop_listening_fn: self.stop_listening_fn(wait_for_stop=False)
            self.add_chat_bubble("SYSTEM", "[LIVE MODE DEACTIVATED]")

    def update_vision_feed(self, dt):
        if not self.live_mode_active: return
        frame = None
        if self.protocols['vision_source'] == "camera" and self.capture and self.capture.isOpened():
            ret, cam_frame = self.capture.read()
            if ret: frame = cam_frame
        elif self.protocols['vision_source'] == "screen":
            screen = ImageGrab.grab().resize((800, 450))
            frame = cv2.cvtColor(np.array(screen), cv2.COLOR_RGB2BGR)
        if frame is not None:
            buf = cv2.flip(frame, 0).tobytes()
            tex = Texture.create(size=(frame.shape[1], frame.shape[0]), colorfmt='bgr')
            tex.blit_buffer(buf, colorfmt='bgr', bufferfmt='ubyte')
            self.root.ids.live_camera_feed.texture = tex
            self.current_vision_frame = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))

    def audio_callback(self, recognizer, audio):
        if self.is_speaking or not self.live_mode_active: return
        try:
            text = recognizer.recognize_google(audio)
            if text: Clock.schedule_once(lambda dt: self._process_live_voice_input(text))
        except: pass

    def _process_live_voice_input(self, text):
        self.add_chat_bubble("Sir (Voice)", text)
        threading.Thread(target=self.process_ai_response, args=(text, self.current_vision_frame)).start()

    def add_chat_bubble(self, sender, text):
        Clock.schedule_once(lambda dt: self.root.ids.chat_list.add_widget(ThreeLineListItem(text=f"[b]{sender}[/b]", secondary_text=text[:200])))

    def start_listening(self):
        threading.Thread(target=self.listen_thread).start()

    def listen_thread(self):
        with sr.Microphone() as source:
            try:
                audio = self.recognizer.listen(source, timeout=5)
                text = self.recognizer.recognize_google(audio)
                Clock.schedule_once(lambda dt: self.process_ai_response(text))
            except: pass

    def choose_file(self):
        filechooser.open_file(on_selection=lambda sel: self.add_chat_bubble("SYSTEM", f"File: {sel[0]}"))

    def speak(self, text):
        threading.Thread(target=self.async_speak, args=(text,)).start()

    def async_speak(self, text):
        asyncio.run(self._speak_task(text))

    async def _speak_task(self, text):
        self.is_speaking = True
        communicate = edge_tts.Communicate(text, self.tts_voice)
        await communicate.save("jarvis_speech.mp3")
        pygame.mixer.music.load("jarvis_speech.mp3")
        pygame.mixer.music.play()
        while pygame.mixer.music.get_busy(): await asyncio.sleep(0.1)
        self.is_speaking = False

if __name__ == "__main__":
    JarvisApp().run()
