import { readFileSync, writeFileSync } from 'fs';

let content = readFileSync('src/components/LiveVoiceMode.tsx', 'utf8');

// 1. Add motion import
content = content.replace(/import { GoogleGenAI/g, "import { motion } from 'motion/react';\nimport { GoogleGenAI");

// 2. Fix handleUserInteraction
const newHandleStr = `  // Expose an interactive handler to manual click UI items
  const handleUserInteraction = (action: string, payload: any) => {
    addLog(\`USER INTERACTION DETECTED: \$\{action\}\`);
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then((session: any) => {
        try {
          session.sendRealtimeInput({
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
      });
    }
  };`;

content = content.replace(/  \/\/ Expose an interactive handler to manual click UI items[\s\S]*?    \}\n  \};/, newHandleStr);

writeFileSync('src/components/LiveVoiceMode.tsx', content);
console.log("Fixes applied.");
