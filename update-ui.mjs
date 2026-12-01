import fs from 'fs';

let content = fs.readFileSync('src/components/LiveVoiceMode.tsx', 'utf8');

const startIdx = content.indexOf('  return (\n    <motion.div \n      initial={{ opacity: 0, y: 50 }}\n      animate={{ opacity: 1, y: 0 }}');

if (startIdx === -1) {
  console.error("Could not find start index");
  process.exit(1);
}

// Find the last closing brace of the component.
const endContent = `      \`}</style>
    </motion.div>
  );
};
`;
const endIdx = content.lastIndexOf('</style>\n    </motion.div>\n  );\n};');
if (endIdx === -1) {
  const alternativeEndEndIdx = content.lastIndexOf('</motion.div>\n  );\n};');
  if (alternativeEndEndIdx === -1) {
      console.error("Could not find end index");
      process.exit(1);
  }
}

const newUIStr = `  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="fixed inset-0 z-[9999] bg-[#020617] text-cyan-400 font-mono overflow-hidden select-none"
    >
      {/* ---------------- BACKGROUND LAYERS ---------------- */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.05)_0%,rgba(0,0,0,1)_80%)]" />
        {/* Dynamic Hex Grid */}
        <div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSIxMDAiPjxwYXRoIGQ9Ik0zMCwwIEw2MCwyNSBMNjAsNzUgTDMwLDEwMCBMMCw3NSBMMCwyNSBaIiBmaWxsPSJub25lIiBzdHJva2U9IiMwNmI2ZDQiIHN0cm9rZS13aWR0aD0iMSIvPjwvc3ZnPg==')] bg-[size:40px_60px] animate-[pulse_4s_linear_infinite]" />
        
        {/* Sweeping Scanner */}
        <motion.div 
          animate={{ backgroundPosition: ['0% 0%', '0% 100%'] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 opacity-20"
          style={{ background: 'linear-gradient(to bottom, transparent 0%, rgba(34,211,238,0.2) 50%, transparent 100%)', backgroundSize: '100% 200%' }}
        />

        {/* Ambient Glowing Orbs */}
        <motion.div
           animate={{ scale: aiSpeaking ? [1, 1.2, 1] : 1, opacity: aiSpeaking ? 0.4 : 0.1 }}
           transition={{ duration: 3, repeat: Infinity }}
           className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] max-w-[1000px] max-h-[1000px] rounded-full blur-[120px] bg-cyan-600/20 mix-blend-screen"
        />
        <motion.div
           animate={{ scale: [1, 1.3, 1], rotate: [0, 90, 0] }}
           transition={{ duration: 10, repeat: Infinity }}
           className="absolute -top-[20%] -right-[10%] w-[50vw] h-[50vw] max-w-[800px] max-h-[800px] rounded-full blur-[100px] bg-indigo-600/20 mix-blend-screen"
        />
      </div>

      {/* ---------------- TOP HUD HEADER ---------------- */}
      <div className="absolute top-0 left-0 right-0 p-4 sm:p-6 z-40 flex items-start justify-between pointer-events-none">
         <div className="flex flex-col gap-2 pointer-events-auto">
            <div className="flex items-center gap-4">
              {/* Status Indicator */}
              <div className="relative w-12 h-12 flex items-center justify-center">
                 <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }} className="absolute inset-0 border-2 border-dashed border-cyan-500/50 rounded-full" />
                 <div className={\`w-4 h-4 rounded-full \${isConnected ? 'bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,1)]' : 'bg-yellow-500 animate-pulse'} \`} />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-[0.3em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)] uppercase">
                  JARVIS
                </h1>
                <div className="flex items-center gap-3 text-[10px] sm:text-xs">
                   <span className="bg-cyan-950/80 text-cyan-300 px-2 py-0.5 rounded border border-cyan-700/50 uppercase tracking-widest font-bold">NEXUS CORE</span>
                   <span className="text-cyan-600 tracking-widest">v9.4.0</span>
                </div>
              </div>
            </div>
            
            <div className="mt-2 flex gap-2">
               <div className="bg-black/40 backdrop-blur-md border border-cyan-500/30 px-3 py-1 rounded text-[9px] uppercase tracking-widest flex items-center gap-2 shadow-[0_0_10px_rgba(34,211,238,0.1)]">
                 <span className="text-cyan-500">Q-Entanglement</span>
                 <span className={isConnected ? "text-emerald-400" : "text-yellow-400"}>{isConnected ? "STABLE" : "SYNCING"}</span>
               </div>
               <div className="bg-black/40 backdrop-blur-md border border-indigo-500/30 px-3 py-1 rounded text-[9px] uppercase tracking-widest flex items-center gap-2 shadow-[0_0_10px_rgba(99,102,241,0.1)]">
                 <span className="text-indigo-400">Core Temp</span>
                 <span className={cpuUsage > 85 ? "text-red-400" : "text-cyan-300"}>{cpuUsage * 0.8 + 25}°C</span>
               </div>
            </div>
         </div>
         
         <button onClick={onClose} className="pointer-events-auto w-12 h-12 rounded-full bg-red-950/40 border border-red-500/40 flex items-center justify-center text-red-500 hover:bg-red-900/60 hover:text-red-300 transition-all hover:scale-110 shadow-[0_0_20px_rgba(239,68,68,0.2)]">
            <X size={24} />
         </button>
      </div>

      {/* ---------------- ERROR OVERLAY ---------------- */}
      {error && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-xl flex items-center justify-center z-[99999] p-4 pointer-events-auto">
           <div className="bg-red-950/20 border border-red-500/50 p-8 max-w-lg w-full text-center relative overflow-hidden" style={{ clipPath: "polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px)" }}>
             <div className="absolute top-0 left-0 w-2 h-12 bg-red-500" />
             <ShieldAlert size={64} className="mx-auto text-red-500 mb-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
             <h2 className="text-2xl font-bold tracking-[0.2em] text-red-400 uppercase mb-4">Neural Link Failure</h2>
             <p className="text-red-300/80 mb-6 text-sm">{error.message}</p>
             {error.suggestion && (
               <div className="bg-red-900/30 p-4 border border-red-500/30 text-xs text-red-200 mb-8 border-l-4 border-l-red-500 text-left">
                 <strong className="block mb-1 text-red-400 uppercase tracking-widest">Diagnostic:</strong>
                 {error.suggestion}
               </div>
             )}
             <div className="flex gap-4 justify-center">
                <button onClick={() => { setError(null); setRetryCount(c => c + 1); }} className="px-6 py-2 bg-red-900/40 border border-red-500/50 text-red-400 uppercase tracking-widest text-xs hover:bg-red-800/60 transition-colors">Re-Initialize</button>
                <button onClick={onClose} className="px-6 py-2 bg-red-500 text-white uppercase tracking-widest text-xs hover:bg-red-400 shadow-[0_0_15px_rgba(239,68,68,0.5)] transition-colors">Abort</button>
             </div>
           </div>
        </div>
      )}

      {/* ---------------- MAIN CONTENT AREA ---------------- */}
      <div className="absolute inset-0 flex items-center justify-between px-4 sm:px-12 pointer-events-none">
        
        {/* --- LEFT HUD --- */}
        <div className="hidden lg:flex w-64 xl:w-72 flex-col gap-6 z-20">
           {/* Spectrograph Widget */}
           <div className="bg-[#030e1c]/80 backdrop-blur-md border border-cyan-500/30 p-4 relative shadow-[0_0_20px_rgba(34,211,238,0.1)]" style={{ clipPath: "polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 0 100%)" }}>
             <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-300 font-bold mb-4 flex items-center gap-2"><Activity size={12}/> Audio Spectrograph</div>
             <div className="flex items-end h-20 gap-1 opacity-80">
               {[...Array(24)].map((_, i) => (
                 <motion.div key={i} className="flex-1 bg-cyan-400/80"
                   animate={{ height: isConnected ? \`\${10 + volume * (Math.random() * 0.8 + 0.2)}%\` : '5%' }}
                   transition={{ duration: 0.1, ease: 'linear' }}
                   style={{ boxShadow: volume > 10 ? '0 0 10px rgba(34,211,238,0.5)' : 'none' }}
                 />
               ))}
             </div>
             <div className="flex justify-between mt-2 text-[8px] text-cyan-500/60">
                <span>0Hz</span><span>16kHz</span>
             </div>
           </div>

           {/* System Load Widget */}
           <div className="bg-[#030e1c]/80 backdrop-blur-md border border-indigo-500/30 p-4 relative shadow-[0_0_20px_rgba(99,102,241,0.1)]" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 15px 100%, 0 calc(100% - 15px))" }}>
             <div className="text-[10px] uppercase tracking-[0.2em] text-indigo-300 font-bold mb-4 flex items-center gap-2"><Cpu size={12}/> Process Load</div>
             <div className="space-y-4">
                {/* RAM */}
                <div>
                   <div className="flex justify-between text-[9px] text-indigo-200 mb-1"><span>RAM.alloc</span> <span>{Math.round(memoryUsage)}%</span></div>
                   <div className="h-1 bg-black overflow-hidden relative">
                     <motion.div className="absolute top-0 left-0 h-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" animate={{ width: \`\${memoryUsage}%\` }} transition={{ duration: 1 }} />
                   </div>
                </div>
                {/* GPU */}
                <div>
                   <div className="flex justify-between text-[9px] text-indigo-200 mb-1"><span>GPU.render</span> <span>{Math.round(gpuUsage)}%</span></div>
                   <div className="h-1 bg-black overflow-hidden relative">
                     <motion.div className="absolute top-0 left-0 h-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)]" animate={{ width: \`\${gpuUsage}%\` }} transition={{ duration: 1 }} />
                   </div>
                </div>
             </div>
           </div>

           {/* Diagnostics Widget */}
           <div className="bg-[#030e1c]/80 backdrop-blur-md border border-emerald-500/30 p-4 relative shadow-[0_0_20px_rgba(16,185,129,0.1)] text-[10px] uppercase tracking-widest text-emerald-200/80">
              <div className="flex justify-between items-center mb-3">
                 <span className="flex items-center gap-2"><Wifi size={12}/> Net Ping</span>
                 <span className="text-emerald-400 font-bold">{latency}ms</span>
              </div>
              <div className="flex justify-between items-center">
                 <span className="flex items-center gap-2"><Zap size={12}/> Power Unit</span>
                 <span className="text-emerald-400 font-bold">{Math.round(batteryLevel)}% {isCharging && '⚡'}</span>
              </div>
           </div>
        </div>

        {/* --- CENTER CORE FOCUS --- */}
        <div className="flex-1 flex flex-col justify-center items-center relative z-10">
           {youtubeVideoUrl && (
             <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-[10%] w-[90%] max-w-sm sm:max-w-xl z-50 pointer-events-auto">
               <div className="bg-black/90 p-1 border border-cyan-500/50 rounded-xl relative group shadow-[0_0_40px_rgba(34,211,238,0.2)]">
                  <div className="absolute -top-6 right-0 left-0 h-6 flex items-end px-2 opacity-0 group-hover:opacity-100 transition-opacity justify-between">
                     <div className="text-[10px] text-cyan-400 tracking-[0.2em]">MEDIA_OVERRIDE_ACTIVE</div>
                     <button onClick={() => {setYoutubeVideoUrl(null); setIsPlaying(false);}} className="text-red-400 hover:text-red-300"><X size={16}/></button>
                  </div>
                  <div className={\`w-full bg-black rounded-lg overflow-hidden border border-cyan-900 \${youtubeVideoUrl.includes('/shorts/') ? 'aspect-[9/16]' : 'aspect-video'}\`}>
                     <YouTubeIframePlayer ref={playerRef} url={youtubeVideoUrl} playing={isPlaying} volume={playerVolume} controls />
                  </div>
               </div>
             </div>
           )}

           <div className="relative flex items-center justify-center w-64 h-64 sm:w-[450px] sm:h-[450px]">
              {/* Massive HUD SVG Rings */}
              <motion.svg animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }} className="absolute w-[120%] h-[120%] opacity-30 text-cyan-500" viewBox="0 0 100 100">
                 <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="0.2" strokeDasharray="1 3" />
                 <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 2 1 2" />
                 <path d="M 50 5 L 50 10 M 95 50 L 90 50 M 50 95 L 50 90 M 5 50 L 10 50" stroke="currentColor" strokeWidth="0.5" />
              </motion.svg>
              <motion.svg animate={{ rotate: -360 }} transition={{ duration: 30, repeat: Infinity, ease: 'linear' }} className="absolute w-[95%] h-[95%] opacity-40 text-indigo-400" viewBox="0 0 100 100">
                 <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="10 5" />
                 <circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" strokeWidth="0.1" />
              </motion.svg>

              {/* Central Core Reacting to Volume */}
              <motion.div 
                className="absolute inset-0 m-auto w-[60%] h-[60%] rounded-full bg-black/60 border-2 border-cyan-400/50 backdrop-blur-md flex items-center justify-center overflow-hidden z-20"
                animate={{ 
                  scale: aiSpeaking ? [1, 1.05 + volume/80, 1] : 1 + volume/100,
                  boxShadow: aiSpeaking 
                    ? \`0 0 \${30 + volume}px rgba(34,211,238,0.6)\` 
                    : \`0 0 \${20 + volume/2}px rgba(34,211,238,0.3)\`
                }}
                transition={{ duration: aiSpeaking ? 0.3 : 0.1 }}
              >
                 {aiSpeaking ? (
                    <div className="flex gap-2.5 items-center justify-center">
                       {[...Array(7)].map((_, i) => (
                           <motion.div key={i} className="w-2 sm:w-3 bg-gradient-to-t from-cyan-400 to-indigo-400 shadow-[0_0_15px_rgba(34,211,238,0.8)] rounded-full"
                             animate={{ height: ['20%', '80%', '20%'] }}
                             transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                           />
                       ))}
                    </div>
                 ) : (
                    <Mic size={48} className="text-cyan-400 opacity-80" />
                 )}
                 <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 to-transparent pointer-events-none" />
              </motion.div>
           </div>

           {/* Status Info Below Core */}
           <div className="mt-8 text-center flex flex-col items-center">
              <h2 className="text-xl sm:text-2xl font-bold tracking-[0.5em] text-cyan-400 uppercase drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">
                 {isConnecting ? 'ESTABLISHING LINK' : aiSpeaking ? 'TRANSMITTING' : isScanningVoice ? 'ANALYZING BIO-DATA' : 'AWAITING INPUT'}
              </h2>
              <div className="mt-2 text-[10px] uppercase tracking-widest text-cyan-500/80 bg-cyan-950/40 px-6 py-1 rounded-full border border-cyan-500/20">
                 {isConnecting ? 'Quantum handshake in progress...' : aiSpeaking ? 'Voice synthesizers active.' : isScanningVoice ? 'Cross-referencing signature...' : 'Real-time monitoring active.'}
              </div>
           </div>
        </div>

        {/* --- RIGHT HUD --- */}
        <div className="hidden lg:flex w-64 xl:w-72 flex-col gap-6 items-end z-20">
           {/* Biometric Profile Widget */}
           <div className="w-full bg-[#030e1c]/80 backdrop-blur-md border border-purple-500/30 p-4 relative shadow-[0_0_20px_rgba(168,85,247,0.1)] text-right" style={{ clipPath: "polygon(15px 0, 100% 0, 100% 100%, 0 100%, 0 15px)" }}>
             <div className="text-[10px] uppercase tracking-[0.2em] text-purple-300 font-bold mb-4 flex flex-row-reverse items-center gap-2"><Fingerprint size={12}/> Biometric Profile</div>
             
             <div className="flex flex-col gap-3">
                <div className="bg-purple-950/40 border-r-2 border-purple-500 p-2 text-left">
                   <div className="text-[8px] text-purple-400 mb-1">IDENTIFIED_ENTITY</div>
                   <div className={\`text-[11px] font-bold tracking-widest truncate \${identifiedSpeaker.includes('UNKNOWN') ? 'text-red-400' : 'text-white'}\`}>{identifiedSpeaker}</div>
                </div>
                <div className="bg-emerald-950/40 border-r-2 border-emerald-500 p-2 text-left flex justify-between items-center">
                   <div className="text-[8px] text-emerald-400">AUTH_STATUS</div>
                   <div className="text-[10px] font-bold text-emerald-300 flex items-center gap-2">
                     {isVoiceAuthenticated ? 'VERIFIED' : 'PENDING'}
                     <div className={\`w-2 h-2 rounded-full \${isVoiceAuthenticated ? 'bg-emerald-400' : 'bg-yellow-400 animate-pulse'}\`} />
                   </div>
                </div>
                <div className="bg-cyan-950/40 border-r-2 border-cyan-500 p-2 text-left">
                   <div className="flex justify-between items-center mb-1">
                      <div className="text-[8px] text-cyan-400">MATCH_CONFIDENCE</div>
                      <div className="text-[10px] font-bold text-cyan-300">{voiceConfidence}%</div>
                   </div>
                   <div className="h-1 bg-black w-full overflow-hidden">
                      <motion.div className="h-full bg-cyan-400" initial={{ width: 0 }} animate={{ width: \`\${voiceConfidence}%\` }} transition={{ duration: 1 }} />
                   </div>
                </div>
             </div>
           </div>

           {/* Active Process / Data Stream */}
           <div className="w-full bg-[#030e1c]/80 backdrop-blur-md border border-cyan-500/30 p-4 relative shadow-[0_0_20px_rgba(34,211,238,0.1)] text-right" style={{ clipPath: "polygon(15px 0, 100% 0, 100% 100%, 0 100%, 0 15px)" }}>
             <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-300 font-bold mb-4 flex flex-row-reverse items-center gap-2"><Globe size={12}/> Global Network</div>
             <div className="space-y-1 opacity-70">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center justify-end gap-2 text-[8px] font-bold text-cyan-400/80">
                     <span className="tracking-widest opacity-60 font-mono">{(Math.random() * 255 | 0)}.{(Math.random() * 255 | 0)}.X.X</span>
                     <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: Math.random() * 2 + 1, repeat: Infinity }}>[SECURE]</motion.div>
                  </div>
                ))}
             </div>
           </div>
        </div>
      </div>

      {/* ---------------- BOTTOM DATA STREAM LOGS ---------------- */}
      <div className="absolute bottom-6 left-6 right-6 lg:left-80 lg:right-80 h-32 lg:h-40 pointer-events-auto">
         <div className="w-full h-full bg-[#030a14]/90 backdrop-blur-xl border-t border-cyan-500/40 relative shadow-[0_-5px_20px_rgba(0,0,0,0.5)] flex flex-col" style={{ clipPath: "polygon(20px 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 0 100%, 0 20px)" }}>
            <div className="absolute top-0 left-0 w-full flex justify-between items-center px-6 -mt-[1px]">
               <div className="w-16 h-[2px] bg-cyan-400" />
               <div className="text-[8px] bg-cyan-900/80 text-cyan-100 px-3 py-0.5 uppercase tracking-widest font-bold">TERMINAL.LOGS</div>
               <div className="w-16 h-[2px] bg-cyan-400" />
            </div>

            <div className="flex-1 p-4 pb-2 text-[10px] text-cyan-500 font-mono overflow-y-auto flex flex-col-reverse custom-scrollbar">
               <div className="flex flex-col justify-end space-y-1 w-full">
                  {[...logs].map((log, i) => (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={i} className="flex gap-3">
                       <span className="opacity-40 select-none">[{log.time}]</span>
                       <span className={\`break-words flex-1 \${log.msg.includes('ERROR') ? 'text-red-400 font-bold' : log.msg.includes('SUCCESS') || log.msg.includes('CONFIRM') ? 'text-emerald-400 font-bold' : 'text-cyan-300'}\`}>{log.msg}</span>
                    </motion.div>
                  ))}
               </div>
            </div>
         </div>
      </div>

      {/* ---------------- FLOATING MIC CONTROL ---------------- */}
      <div className="absolute bottom-10 right-8 lg:right-[320px] xl:right-[360px] z-50 pointer-events-auto">
         <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsMuted(!isMuted)}
            className={\`w-14 h-14 rounded-full flex items-center justify-center border-2 backdrop-blur-xl transition-colors \${isMuted ? 'bg-red-950/60 border-red-500/50 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'bg-cyan-950/60 border-cyan-500/50 text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]'}\`}
         >
            {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
         </motion.button>
      </div>

      {/* ---------------- STYLES ---------------- */}
      <style>{\`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(0,255,255,0.05); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(34,211,238,0.5); border-radius: 2px; }
      \`}</style>
    </motion.div>
  );
};
`;

let replaced = false;
let alternativeUsed = false;
let actualEndIdx = -1;

if (content.indexOf('</style>\n    </motion.div>\n  );\n};') !== -1) {
    actualEndIdx = content.indexOf('</style>\n    </motion.div>\n  );\n};') + '</style>\n    </motion.div>\n  );\n};'.length;
} else if (content.indexOf('</motion.div>\n  );\n};') !== -1) {
    actualEndIdx = content.indexOf('</motion.div>\n  );\n};') + '</motion.div>\n  );\n};'.length;
}

if (startIdx !== -1 && actualEndIdx !== -1) {
    content = content.substring(0, startIdx) + newUIStr;
    fs.writeFileSync('src/components/LiveVoiceMode.tsx', content);
    console.log("Successfully updated UI!");
} else {
    console.error("Start or end index not found :(", startIdx, actualEndIdx);
}
