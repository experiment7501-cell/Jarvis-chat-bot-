import { readFileSync, writeFileSync } from 'fs';

const FILE = 'src/components/LiveVoiceMode.tsx';
let content = readFileSync(FILE, 'utf8');

// 1. Update the Web Automation Declaration
const newWebDecl = `const executeWebAutomationDecl: FunctionDeclaration = {
  name: "execute_web_automation",
  description: "Advanced Web & UI Automation. Call this when Rupam Sir asks to display information visually, browse the web, play youtube video, search the web, show interactive results, or scroll WITHIN the JARVIS interface.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, description: "The action: 'play_youtube', 'stop_youtube', 'pause_youtube', 'resume_youtube', 'volume_up', 'volume_down', 'skip_forward', 'skip_backward', 'scroll_down', 'scroll_up', 'set_quality', 'display_search_results', 'display_website'." },
      query: { type: Type.STRING, description: "The related URL, video link, or search query term." },
      data: { type: Type.STRING, description: "If action is 'display_search_results', provide a JSON string array of top 3-5 results with {title, url, snippet}." }
    },
    required: ["action"]
  }
};`;

content = content.replace(/const executeWebAutomationDecl: FunctionDeclaration = \{[\s\S]*?required: \["action"\]\n  \}\n\};/, newWebDecl);

// 2. Add extra state variables for widgets
// Replace:  const [youtubeVideoUrl, setYoutubeVideoUrl] = useState<string | null>(null);
const newStates = `const [activeWidget, setActiveWidget] = useState<{ type: 'youtube' | 'search' | 'browser' | null, data?: any }>({ type: null });
  const [isPlaying, setIsPlaying] = useState(true);
  const [playerVolume, setPlayerVolume] = useState(1);
  
  // Expose an interactive handler to manual click UI items
  const handleUserInteraction = (action: string, payload: any) => {
    addLog(\`USER INTERACTION DETECTED: \$\{action\}\`);
    if (activeSession) {
      try {
        activeSession.sendRealtimeInput({
          clientContent: {
            turns: [
              {
                role: "user",
                parts: [{ text: \`[SYSTEM EVENT: I clicked on: \$\{JSON.stringify(payload)\}. Please execute action for this.]\` }]
              }
            ],
            turnComplete: true
          }
        });
      } catch (err) {}
    }
  };`;

content = content.replace(/const \[youtubeVideoUrl, setYoutubeVideoUrl\] = useState<string \| null>\(null\);\n  const \[isPlaying, setIsPlaying\] = useState\(true\);\n  const \[playerVolume, setPlayerVolume\] = useState\(1\);/, newStates);


// 3. Update the executeWebAutomation logic inside toolCall handler
// Replace `case 'play_youtube':` logic
const webToolLogicOld = `                    } else if (call.name === 'execute_web_automation') {
                      const action = call.args?.action as string;
                      const query = call.args?.query as string;
                      let resultTxt = "Automation executed.";
                      
                      try {
                        switch(action) {
                          case 'play_youtube':
                            const finalUrl = query;
                            if (!finalUrl || !finalUrl.includes('youtube.com') && !finalUrl.includes('youtu.be')) {
                               resultTxt = \`Failed: '\$\{query\}' is not a valid YouTube URL. Please use the googleSearch tool to find the specific video URL first, then call play_youtube with the URL.\`;
                               addLog(\`YOUTUBE PLAYER FAILED: Missing URL\`);
                               break;
                            }
                            setYoutubeVideoUrl(finalUrl);
                            setIsPlaying(true);
                            addLog(\`MOUNTING YOUTUBE FRAME: \$\{finalUrl\}\`);
                            resultTxt = "YouTube core injected to UI. Video is now playing for the user. Do not explain this out loud unless asked. Just say it's done.";
                            break;
                          case 'stop_youtube':
                            setYoutubeVideoUrl(null);
                            addLog(\`YOUTUBE FRAME DESTROYED\`);
                            break;
                          case 'pause_youtube':
                            addLog("PAUSING MEDIA...");
                            setIsPlaying(false);
                            break;
                          case 'resume_youtube':
                            addLog("RESUMING MEDIA...");
                            setIsPlaying(true);
                            break;
                          case 'volume_up':
                            setPlayerVolume(p => Math.min(1, p + 0.2));
                            addLog("VOLUME_UP ENGAGED");
                            break;
                          case 'volume_down':
                            setPlayerVolume(p => Math.max(0, p - 0.2));
                            addLog("VOLUME_DOWN ENGAGED");
                            break;
                          case 'skip_forward':
                            if (playerRef.current) playerRef.current.seekTo(10);
                            addLog("MEDIA SEEK: +10s");
                            break;
                          case 'skip_backward':
                            if (playerRef.current) playerRef.current.seekTo(-10);
                            addLog("MEDIA SEEK: -10s");
                            break;
                        }
                      } catch (e: any) {
                        resultTxt = "Error executing automation: " + e.message;
                      }

                      return {
                        id: call.id,
                        name: call.name,
                        response: { result: resultTxt }
                      };
                    }`;

const webToolLogicNew = `                    } else if (call.name === 'execute_web_automation') {
                      const action = call.args?.action as string;
                      const query = call.args?.query as string;
                      const dataStr = call.args?.data as string;
                      let resultTxt = "Automation executed.";
                      
                      try {
                        switch(action) {
                          case 'play_youtube':
                            const finalUrl = query;
                            if (!finalUrl || !finalUrl.includes('youtube.com') && !finalUrl.includes('youtu.be')) {
                               resultTxt = \`Failed: '\$\{query\}' is not a valid YouTube URL. Please use the googleSearch tool to find the specific video URL first, then call play_youtube with the URL.\`;
                               addLog(\`YOUTUBE PLAYER FAILED: Missing URL\`);
                               break;
                            }
                            setActiveWidget({ type: 'youtube', data: { url: finalUrl } });
                            setIsPlaying(true);
                            addLog(\`MOUNTING YOUTUBE FRAME: \$\{finalUrl\}\`);
                            resultTxt = "YouTube core injected to UI. Video is now playing for the user. Do not explain this out loud unless asked. Just say it's done.";
                            break;
                          case 'stop_youtube':
                            setActiveWidget({ type: null });
                            addLog(\`HUD WIDGET CLEARED\`);
                            break;
                          case 'pause_youtube':
                            addLog("PAUSING MEDIA...");
                            setIsPlaying(false);
                            break;
                          case 'resume_youtube':
                            addLog("RESUMING MEDIA...");
                            setIsPlaying(true);
                            break;
                          case 'volume_up':
                            setPlayerVolume(p => Math.min(1, p + 0.2));
                            break;
                          case 'volume_down':
                            setPlayerVolume(p => Math.max(0, p - 0.2));
                            break;
                          case 'skip_forward':
                            if (playerRef.current) playerRef.current.seekTo(10);
                            break;
                          case 'skip_backward':
                            if (playerRef.current) playerRef.current.seekTo(-10);
                            break;
                          case 'display_search_results':
                            let parsedData = [];
                            try { parsedData = JSON.parse(dataStr); } catch(e){}
                            setActiveWidget({ type: 'search', data: { query, results: parsedData } });
                            addLog(\`DISPLAYING SEARCH DATAGRID: \$\{query\}\`);
                            resultTxt = "Search results rendered on screen successfully. User can now click items.";
                            break;
                          case 'display_website':
                            setActiveWidget({ type: 'browser', data: { url: query } });
                            addLog(\`MOUNTING ENCRYPTED WEB VIEW: \$\{query\}\`);
                            resultTxt = "Website loaded in interactive iframe successfully. User can browse it.";
                            break;
                        }
                      } catch (e: any) {
                        resultTxt = "Error executing automation: " + e.message;
                      }

                      return {
                        id: call.id,
                        name: call.name,
                        response: { result: resultTxt }
                      };
                    }`;                    

content = content.replace(/                    \} else if \(call\.name === 'execute_web_automation'\) \{[\s\S]*?response: \{ result: resultTxt \}\n                      \};\n                    \}/, webToolLogicNew);

// Update PROMPT Rules
const rulesMatchRegExp = /8\. THE YOUTUBE EXCEPTION[\s\S]*?within 'execute_web_automation'\./;
const newRules = `8. THE AUTOMATION OVERRIDE (CRITICAL): If the user asks to "open youtube", "play youtube", "search for X", "open a website", or mentions playing a video inside the UI: NEVER use 'execute_device_command'. 
Instead, you MUST use the 'execute_web_automation' tool:
 - For videos: Use action 'play_youtube' (ensure you find the youtube URL first via silent googleSearch).
 - For general web searches: use action 'display_search_results' and provide the top links in the 'data' parameter as a JSON array of objects with {title, url, snippet}.
 - For viewing a website directly: use action 'display_website' and pass the URL to 'query'.
You have full permission to control the widgets. Do this silently and quickly without saying "I am doing it".`;

content = content.replace(rulesMatchRegExp, newRules);

// Update the UI center rendering
const oldUIRegExp = /           \{youtubeVideoUrl && \([\s\S]*?<\/div>\n             <\/div>\n           \)\}/;

const newUI = `           {activeWidget.type === 'youtube' && (
             <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="absolute inset-x-0 sm:inset-x-auto sm:w-[800px] h-auto aspect-video sm:aspect-auto sm:h-[450px] z-50 pointer-events-auto rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.4)] border border-cyan-500/50 bg-black/80 backdrop-blur-xl flex flex-col">
                <div className="h-8 bg-cyan-950/80 border-b border-cyan-800 flex items-center justify-between px-4">
                   <div className="text-[10px] text-cyan-400 font-mono tracking-widest flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> LIVE STREAM
                   </div>
                   <button onClick={() => setActiveWidget({ type: null })} className="text-cyan-500 hover:text-red-400 transition-colors"><X size={14}/></button>
                </div>
                <div className="flex-1 w-full bg-black relative">
                   <YouTubeIframePlayer ref={playerRef} url={activeWidget.data?.url} playing={isPlaying} volume={playerVolume} />
                </div>
             </motion.div>
           )}

           {activeWidget.type === 'search' && (
             <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} className="absolute inset-0 sm:inset-auto sm:w-[600px] sm:h-[500px] z-50 pointer-events-auto rounded-xl shadow-[0_0_50px_rgba(99,102,241,0.3)] border border-indigo-500/50 bg-[#030e1c]/95 backdrop-blur-xl flex flex-col overflow-hidden">
                <div className="p-4 border-b border-indigo-500/30 flex items-center justify-between bg-indigo-950/20">
                   <div className="flex items-center gap-3 text-indigo-300 uppercase tracking-widest text-xs font-bold">
                     <Globe size={16} /> DataGrid Search
                   </div>
                   <button onClick={() => setActiveWidget({ type: null })} className="text-indigo-500 hover:text-red-400 transition-colors"><X size={18}/></button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                   <h3 className="text-sm text-cyan-400 mb-2">Results for: "{activeWidget.data?.query}"</h3>
                   {activeWidget.data?.results?.map((res: any, idx: number) => (
                      <div key={idx} 
                           className="bg-black/40 border border-indigo-500/20 p-3 rounded-lg hover:border-cyan-400/50 transition-colors cursor-pointer group"
                           onClick={() => handleUserInteraction('search_result_click', res)}>
                         <h4 className="text-indigo-300 font-bold group-hover:text-cyan-300 transition-colors flex items-center justify-between">
                            {res.title}
                            <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                         </h4>
                         <div className="text-[10px] text-cyan-600 truncate mt-1">{res.url}</div>
                         <p className="text-xs text-indigo-200/60 mt-2 line-clamp-2">{res.snippet}</p>
                      </div>
                   ))}
                   {(!activeWidget.data?.results || activeWidget.data.results.length === 0) && (
                      <div className="text-center text-indigo-500/50 py-10">No results formatted. Raw query generated.</div>
                   )}
                </div>
             </motion.div>
           )}

           {activeWidget.type === 'browser' && (
             <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} className="absolute inset-0 z-50 pointer-events-auto bg-[#030e1c] flex flex-col">
                <div className="h-12 bg-[#020813] border-b border-cyan-800 flex items-center px-4 gap-4">
                   <div className="flex items-center gap-2">
                     <div className="w-3 h-3 rounded-full bg-red-500/50" />
                     <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                     <div className="w-3 h-3 rounded-full bg-green-500/50" />
                   </div>
                   <div className="flex-1 bg-black border border-cyan-900 rounded px-3 py-1 flex items-center justify-between pointer-events-none">
                     <div className="text-cyan-500/50 text-xs truncate max-w-[80%]">{activeWidget.data?.url}</div>
                     <Lock size={12} className="text-emerald-500" />
                   </div>
                   <button onClick={() => setActiveWidget({ type: null })} className="p-2 bg-red-950/50 text-red-400 rounded hover:bg-red-900 transition-colors border border-red-500/30">Close Override</button>
                </div>
                <div className="flex-1 w-full bg-white/5 relative">
                   <iframe src={activeWidget.data?.url} className="w-full h-full border-none" sandbox="allow-same-origin allow-scripts allow-popups allow-forms" />
                </div>
             </motion.div>
           )}`;

// Wait, I need to add Lock and ExternalLink to imports if not there.
const lockLinkImportRegExp = /import {[\s\S]*?} from 'lucide-react';/;
content = content.replace(lockLinkImportRegExp, "import { Mic, MicOff, Settings, ShieldAlert, Cpu, Fingerprint, Activity, Wifi, Globe, Zap, Search, ExternalLink, Image as ImageIcon, Play, Pause, FastForward, Rewind, ArrowDown, ArrowUp, X, Lock } from 'lucide-react';");


content = content.replace(oldUIRegExp, newUI);

writeFileSync('update-widgets-step2.mjs', 'export const dummy = 1;');
writeFileSync(FILE, content);
console.log("Updated!");
