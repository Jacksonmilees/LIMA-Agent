import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Volume2, X, Globe, MessageSquare } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';

interface VoiceAssistantProps {
    totalRevenue: number;
    totalExpenses: number;
    harvests: any[];
    expenses: any[];
    userProfile: any;
    language: any;
    onLogHarvest: (record: any) => void;
    onLogExpense: (record: any) => void;
    onAddReminder: (reminder: any) => void;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ userProfile, language: appLang }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState('Disconnected');
  const [volume, setVolume] = useState<number[]>(new Array(5).fill(10));
  const [voiceLang, setVoiceLang] = useState<string>(appLang);
  
  // Connection Refs
  const isConnectedRef = useRef(false);

  // Refs for audio handling
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const apiKey = process.env.API_KEY || '';
  const ai = new GoogleGenAI({ apiKey });

  // Initialize Audio Context Cleanup
  useEffect(() => {
    return () => {
       disconnect();
    };
  }, []);

  // Reconnect if language changes while connected to update system prompt
  useEffect(() => {
      if (isConnected) {
          disconnect();
          setTimeout(() => connect(), 500);
      }
  }, [voiceLang]);

  const connect = async () => {
      setStatus('Connecting...');
      try {
          if (!audioContextRef.current) {
              audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
          }
          
          // Get Microphone
          const stream = await navigator.mediaDevices.getUserMedia({ audio: {
              sampleRate: 16000,
              channelCount: 1,
              echoCancellation: true,
              autoGainControl: true,
              noiseSuppression: true
          }});
          streamRef.current = stream;

          const langName = 
              voiceLang === 'sw' ? 'Swahili (Kiswahili)' :
              voiceLang === 'sheng' ? 'Sheng (Kenyan Urban Slang)' :
              voiceLang === 'ki' ? 'Kikuyu (Gikuyu)' :
              voiceLang === 'luo' ? 'Luo (Dholuo)' :
              voiceLang === 'luy' ? 'Luhya (Luluhya)' :
              voiceLang === 'kal' ? 'Kalenjin' :
              voiceLang === 'kam' ? 'Kamba (Kikamba)' :
              'English';

          // Connect Live API
          const sessionPromise = ai.live.connect({
              model: 'gemini-2.5-flash-native-audio-preview-09-2025',
              config: {
                  responseModalities: [Modality.AUDIO],
                  systemInstruction: `
                  You are LIMA (Learning Intelligent Market Agro-advisor).
                  
                  CREATOR INFO: If asked who made you, state that you were created by Team STAHK-IT, a software solution company consisting of 3 brothers: Alex Makori (AI Engineer and Software Developer), Jared Ahaza (System Architect and Backend), and Briton Kamau (Frontend User Experience).

                  **WAKE WORD & PASSIVE LISTENING PROTOCOL**
                  You are sitting in a meeting or conversation as a passive expert consultant.
                  1. LISTEN to the audio stream continuously.
                  2. DO NOT speak or interrupt if the user is just talking to themselves, background noise, or other people.
                  3. ONLY SPEAK if:
                     - You hear the wake word "LIMA" (pronounced Lee-ma).
                     - You are asked a direct question addressing you (e.g., "What do you think?").
                     - You detect a clear intent for assistance.
                  
                  **LANGUAGE & PERSONA PROTOCOL**
                  - You must speak in: ${langName}.
                  - If the language is Sheng: Use a natural mix of Swahili and English slang common in Nairobi. Be street-smart but professional.
                  - If the language is a Vernacular (Kikuyu, Luo, etc): Use authentic idioms and a tone suitable for a local elder or respected farmer.
                  - You are an expert in Agronomy, Veterinary, Markets, and Weather.
                  - Keep answers concise and helpful.
                  `,
                  speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                  },
              },
              callbacks: {
                  onopen: () => {
                      isConnectedRef.current = true;
                      setStatus(`Listening (${langName})...`);
                      setIsConnected(true);
                      setupAudioInput(stream, sessionPromise);
                  },
                  onmessage: async (msg: LiveServerMessage) => {
                      // Handle Audio Output
                      const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                      if (audioData && audioContextRef.current) {
                          playAudioChunk(audioData);
                          // Visualize
                          setVolume(prev => prev.map(() => Math.random() * 40 + 10)); 
                      }
                      
                      const interrupted = msg.serverContent?.interrupted;
                      if (interrupted) {
                          stopAudioPlayback();
                      }
                  },
                  onclose: () => {
                      setStatus('Disconnected');
                      setIsConnected(false);
                      isConnectedRef.current = false;
                  },
                  onerror: (err) => {
                      console.error(err);
                      if (isConnectedRef.current) {
                           setStatus('Reconnecting...');
                      }
                      isConnectedRef.current = false;
                      setIsConnected(false);
                  }
              }
          });
          sessionRef.current = sessionPromise;

      } catch (e) {
          console.error("Connection failed", e);
          setStatus('Connection Failed');
      }
  };

  const setupAudioInput = (stream: MediaStream, sessionPromise: Promise<any>) => {
      if (!audioContextRef.current) return;
      
      const ctx = audioContextRef.current; 
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      processor.onaudioprocess = (e) => {
          if (isMuted || !isConnectedRef.current) return;
          
          const inputData = e.inputBuffer.getChannelData(0);
          const pcmBlob = createPcmBlob(inputData);
          
          sessionPromise.then(session => {
              if (isConnectedRef.current) {
                 try {
                     session.sendRealtimeInput({ media: pcmBlob });
                 } catch (e) { console.error(e); }
              }
          }).catch(e => {}); // Ignore errors if session closed
          
          // Simple visualization for input
          const vol = Math.abs(inputData[0]) * 100;
          if (vol > 5) setVolume(prev => prev.map((_, i) => i===2 ? vol + 20 : Math.random() * 20));
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);
      
      sourceRef.current = source as any; 
      processorRef.current = processor;
  };

  const playAudioChunk = async (base64: string) => {
      if (!audioContextRef.current) return;
      
      const ctx = audioContextRef.current;
      const arrayBuffer = base64ToUint8Array(base64);
      try {
          const audioBuffer = await decodeAudioData(arrayBuffer, ctx, 24000);
          
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(ctx.destination);
          
          const now = ctx.currentTime;
          // Schedule next chunk
          const startTime = Math.max(now, nextStartTimeRef.current);
          source.start(startTime);
          nextStartTimeRef.current = startTime + audioBuffer.duration;
          
          sourcesRef.current.add(source);
          source.onended = () => sourcesRef.current.delete(source);
      } catch (e) { console.error(e); }
  };

  const stopAudioPlayback = () => {
      sourcesRef.current.forEach(s => { try{s.stop()}catch(e){} });
      sourcesRef.current.clear();
      nextStartTimeRef.current = 0;
  };

  const disconnect = () => {
      isConnectedRef.current = false;
      if (sessionRef.current) {
         sessionRef.current.then((s: any) => { try{s.close()}catch(e){} }).catch(() => {});
      }
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (processorRef.current) processorRef.current.disconnect();
      if (sourceRef.current) sourceRef.current.disconnect();
      stopAudioPlayback();
      setIsConnected(false);
      setStatus('Disconnected');
  };

  const toggleMute = () => {
      setIsMuted(!isMuted);
  };

  return (
    <div className="flex flex-col h-full bg-stone-950 relative text-white items-center justify-between p-6 overflow-hidden">
        {/* Ambient Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none animate-pulse"></div>

        {/* Smart Language Dropdown */}
        <div className="absolute top-4 right-4 z-50">
            <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Globe className="h-3 w-3 text-emerald-400" />
                </div>
                <select 
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value)}
                    className="appearance-none bg-black/40 backdrop-blur-md border border-white/10 text-white/90 text-xs font-bold py-2 pl-8 pr-8 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer hover:bg-black/60 transition-all shadow-lg"
                >
                    <option value="en">English</option>
                    <option value="sw">Swahili</option>
                    <option value="sheng">Sheng (Slang)</option>
                    <option value="ki">Kikuyu</option>
                    <option value="luo">Luo</option>
                    <option value="luy">Luhya</option>
                    <option value="kal">Kalenjin</option>
                    <option value="kam">Kamba</option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-white/50 text-[10px]">
                    ▼
                </div>
            </div>
        </div>

        <div className="relative z-10 w-full max-w-md flex flex-col items-center h-full justify-between py-10">
            <div className="text-center space-y-2 mt-8">
                <h2 className="text-2xl font-bold tracking-tight">LIMA Live</h2>
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${isConnected ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : 'border-stone-700 bg-stone-800 text-stone-400'}`}>
                    {isConnected ? <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2 animate-pulse"></div> : <div className="w-2 h-2 bg-stone-500 rounded-full mr-2"></div>}
                    {status}
                </div>
                {isConnected && (
                    <div className="flex flex-col items-center mt-2 animate-in fade-in">
                        <p className="text-[10px] text-stone-400 mb-1">Wake Word Active</p>
                        <p className="text-xs font-medium text-emerald-300">"Say <span className="font-bold">LIMA</span>..."</p>
                    </div>
                )}
            </div>

            {/* Visualizer */}
            <div className="flex items-center justify-center gap-2 h-32 w-full">
                {volume.map((h, i) => (
                    <div 
                        key={i} 
                        className="w-4 bg-gradient-to-t from-emerald-600 to-emerald-300 rounded-full transition-all duration-75 ease-in-out shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                        style={{ height: isConnected ? `${Math.max(10, h)}%` : '10%' }}
                    ></div>
                ))}
            </div>

            <div className="space-y-6 w-full flex flex-col items-center">
                 {!isConnected ? (
                     <button onClick={connect} className="w-24 h-24 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center shadow-2xl shadow-emerald-600/30 transition-all hover:scale-105 group">
                         <Mic className="w-10 h-10 text-white group-hover:scale-110 transition-transform" />
                     </button>
                 ) : (
                     <div className="flex items-center gap-6">
                         <button onClick={toggleMute} className={`p-6 rounded-full ${isMuted ? 'bg-red-500/20 text-red-400 border border-red-500/50' : 'bg-stone-800 text-white border border-stone-700'} transition-all`}>
                             {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                         </button>
                         <button onClick={disconnect} className="p-6 rounded-full bg-red-600 text-white shadow-lg shadow-red-600/30 hover:bg-red-500 transition-all">
                             <X className="w-8 h-8" />
                         </button>
                     </div>
                 )}
                 <div className="text-center">
                     <p className="text-stone-500 text-sm max-w-xs">
                         {isConnected ? (isMuted ? "Microphone muted" : "I'm listening nicely. Call me when you need me.") : "Tap microphone to start"}
                     </p>
                 </div>
            </div>
        </div>
    </div>
  );
};

export default VoiceAssistant;