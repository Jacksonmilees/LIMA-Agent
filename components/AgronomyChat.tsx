import React, { useState, useRef, useEffect } from 'react';
import { Phone, User, Mic, MicOff, PhoneOff, Volume2, Wifi, WifiOff, Globe, Send, MessageSquare } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';
import { Language, AgentProfile } from '../types';
import { UserPhone } from './UserPhone';

interface AgronomyChatProps {
    language: Language;
    showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
    initialAgentId: string | null;
    onAgentHandled: () => void;
}

const agents: AgentProfile[] = [
    { id: 'General', name: 'LIMA Advisor', role: 'General Assistant', avatar: '🌱', color: 'bg-emerald-100 text-emerald-600', description: 'General farming questions.' },
    { id: 'Vet', name: 'Dr. Wanyama', role: 'Veterinary Expert', avatar: '🐄', color: 'bg-orange-100 text-orange-600', description: 'Livestock health & prices.' },
    { id: 'Agronomist', name: 'Mama Shamba', role: 'Crop Specialist', avatar: '🌽', color: 'bg-green-100 text-green-600', description: 'Diseases, soil & pests.' },
    { id: 'Coach', name: 'Broker Juma', role: 'Negotiation Coach', avatar: '💰', color: 'bg-purple-100 text-purple-600', description: 'Practice selling prices.' },
];

const AgronomyChat: React.FC<AgronomyChatProps> = ({ language, showToast, initialAgentId, onAgentHandled }) => {
  const [selectedAgent, setSelectedAgent] = useState<AgentProfile | null>(null);
  const [isInCall, setIsInCall] = useState(false);
  const [callStatus, setCallStatus] = useState<'ringing' | 'connected' | 'ended'>('ringing');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState<number[]>(new Array(5).fill(10));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Local language state for the call
  const [agentLang, setAgentLang] = useState<string>(language);

  // Chat State
  const [messages, setMessages] = useState<{sender: 'user' | 'agent', text: string}[]>([]);
  const [inputText, setInputText] = useState('');
  const [showChat, setShowChat] = useState(false);

  // Connection State Ref (Synchronous tracking to prevent audio loop errors)
  const isConnectedRef = useRef(false);

  // Audio Refs
  const outputContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sessionRef = useRef<Promise<any> | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const apiKey = process.env.API_KEY || '';
  const ai = new GoogleGenAI({ apiKey });

  // Cleanup on unmount
  useEffect(() => {
    return () => {
       disconnect();
    };
  }, []);

  // Update default lang when app lang changes, but only if not in call
  useEffect(() => {
      if (!isInCall) {
          setAgentLang(language);
      }
  }, [language, isInCall]);

  // Handle deep-linking to agent
  useEffect(() => {
      if (initialAgentId && !isInCall) {
          const agent = agents.find(a => a.id === initialAgentId);
          if (agent) {
              startCall(agent);
              onAgentHandled(); // Clear the trigger
          }
      }
  }, [initialAgentId]);

  // Handle language switch during call
  useEffect(() => {
      if (isInCall && selectedAgent && callStatus === 'connected') {
          console.log("Switching language to", agentLang);
          disconnect();
          setCallStatus('ringing');
          setTimeout(() => connectLiveSession(selectedAgent), 500);
      }
  }, [agentLang]);

  useEffect(() => {
      let interval: any;
      if (isInCall && callStatus === 'connected') {
          interval = setInterval(() => setCallDuration(p => p + 1), 1000);
      }
      return () => clearInterval(interval);
  }, [isInCall, callStatus]);

  const handleSendMessage = async () => {
      if (!inputText.trim()) return;
      
      const text = inputText;
      setMessages(prev => [...prev, { sender: 'user', text }]);
      setInputText('');

      // TRIGGER "CALL ME" LOGIC
      if (text.toLowerCase().includes('call me') || text.toLowerCase().includes('nipigie')) {
          setMessages(prev => [...prev, { sender: 'agent', text: 'Sawa! Calling you right away to discuss...' }]);
          setTimeout(() => {
              // Simulate Inbound Call (Use a default agent)
              startCall(agents[0]);
              setShowChat(false);
          }, 1500);
          return;
      }

      // Simple mock text response if not calling
      setTimeout(() => {
           setMessages(prev => [...prev, { sender: 'agent', text: "I can explain better over a call. Type 'Call me' or tap the phone button!" }]);
      }, 1000);
  };

  const startCall = async (agent: AgentProfile) => {
      disconnect(); // Ensure clean state
      setSelectedAgent(agent);
      setIsInCall(true);
      setCallStatus('ringing');
      setCallDuration(0);
      setErrorMsg(null);

      // Connect immediately
      setTimeout(async () => {
          await connectLiveSession(agent);
      }, 500);
  };

  const getLangInstruction = (lang: string) => {
    switch(lang) {
        case 'sw': return "Swahili (Kiswahili). Use a natural Kenyan accent and local terminology.";
        case 'sheng': return "Sheng (Kenyan Urban Slang). Mix English and Swahili naturally like a Nairobi youth.";
        case 'ki': return "Kikuyu (Gikuyu). Use authentic idioms and respectful tone.";
        case 'luo': return "Luo (Dholuo). Use authentic idioms and respectful tone.";
        case 'luy': return "Luhya (Luluhya). Use authentic idioms and respectful tone.";
        case 'kal': return "Kalenjin. Use authentic idioms and respectful tone.";
        case 'kam': return "Kamba (Kikamba). Use authentic idioms and respectful tone.";
        default: return "English. Use a clear Kenyan accent.";
    }
  };

  const connectLiveSession = async (agent: AgentProfile) => {
    try {
        // Init Output Context
        outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        
        // Get Microphone
        const stream = await navigator.mediaDevices.getUserMedia({ audio: {
            sampleRate: 16000,
            channelCount: 1,
            echoCancellation: true,
            autoGainControl: true,
            noiseSuppression: true
        }});
        streamRef.current = stream;

        // Build System Instruction based on Agent Persona
        let voiceName = 'Kore'; 
        let identityInstruction = '';

        if (agent.id === 'General') {
             identityInstruction = `YOUR IDENTITY: You are "LIMA", a friendly General Farm Advisor. 
             If asked "Who are you?", you must answer: "I am LIMA, your Farm Advisor. I help with planning, weather, and general farm management."`;
             voiceName = 'Kore';
        } else if (agent.id === 'Vet') {
            identityInstruction = `YOUR IDENTITY: You are "Dr. Wanyama", an Expert Veterinarian.
            If asked "Who are you?", you must answer: "I am Dr. Wanyama, your Veterinary Expert. I specialize in livestock health, diseases, and animal husbandry." 
            TONE: Professional, calm, authoritative, slightly deeper voice.`;
            voiceName = 'Fenrir'; 
        } else if (agent.id === 'Agronomist') {
            identityInstruction = `YOUR IDENTITY: You are "Mama Shamba", an Expert Agronomist.
            If asked "Who are you?", you must answer: "I am Mama Shamba, your Crop Specialist. I know everything about soil, pests, and plant diseases." 
            TONE: Motherly, encouraging, wise, like an experienced elder.`;
            voiceName = 'Aoede'; 
        } else if (agent.id === 'Coach') {
            identityInstruction = `YOUR IDENTITY: You are "Broker Juma", a tough market broker.
            If asked "Who are you?", you must answer: "I am Broker Juma. I buy crops. I am here to test your negotiation skills." 
            TONE: Energetic, fast-talking, slightly aggressive, street-smart.`;
            voiceName = 'Puck'; 
        }

        const systemInstruction = `
        ${identityInstruction}
        
        CREATOR INFO: If asked who made you, state that you were created by Team STAHK-IT, a software solution company consisting of 3 brothers: Alex Makori (AI Engineer and Software Developer), Jared Ahaza (System Architect and Backend), and Briton Kamau (Frontend User Experience).

        LANGUAGE INSTRUCTION: You MUST speak in ${getLangInstruction(agentLang)}.
        Even if the user speaks a different language, try to respond in ${getLangInstruction(agentLang)} or politely switch to their language if you understand it, but your primary language mode is currently ${agentLang}.
        
        CONVERSATION RULES:
        1. Keep responses short and conversational (like a phone call).
        2. Do not use markdown.
        3. Listen actively but do not interrupt if the user is pausing briefly.
        `;

        // Connect Live API
        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                systemInstruction: systemInstruction,
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } },
                },
            },
            callbacks: {
                onopen: () => {
                    isConnectedRef.current = true;
                    setCallStatus('connected');
                    setupAudioInput(stream, sessionPromise);
                },
                onmessage: async (msg: LiveServerMessage) => {
                    const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                    if (audioData && outputContextRef.current) {
                        playAudioChunk(audioData);
                        setVolume(prev => prev.map(() => Math.random() * 60 + 20)); 
                    }
                    if (msg.serverContent?.interrupted) {
                        stopAudioPlayback();
                    }
                },
                onclose: () => {
                    console.log("Session closed");
                    isConnectedRef.current = false;
                },
                onerror: (err) => {
                    console.error("Session error", err);
                    if (isConnectedRef.current) {
                        setErrorMsg("Reconnecting...");
                    }
                    isConnectedRef.current = false;
                }
            }
        });
        sessionRef.current = sessionPromise;

    } catch (e) {
        console.error("Connection failed", e);
        setErrorMsg("Connection Failed");
        showToast("Call failed to connect. Check network.", "error");
        setCallStatus('ended');
    }
  };

  const setupAudioInput = (stream: MediaStream, sessionPromise: Promise<any>) => {
      // Create separate context for input to ensure 16k rate
      inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
      const inputCtx = inputContextRef.current;
      
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      processor.onaudioprocess = (e) => {
          if (isMuted || !isConnectedRef.current) return; // Critical check to prevent sending to closed session
          
          const inputData = e.inputBuffer.getChannelData(0);
          const pcmBlob = createPcmBlob(inputData);
          
          sessionPromise.then(session => {
              if (isConnectedRef.current) {
                  try {
                      session.sendRealtimeInput({ media: pcmBlob });
                  } catch(e) {
                      console.error("Send error", e);
                  }
              }
          }).catch(e => {
              // Ignore promise rejections if session is closed
          });
          
          // Visualize Input
          const vol = Math.abs(inputData[0]) * 100;
          if (vol > 2) setVolume(prev => prev.map(() => Math.random() * 30));
          else setVolume(new Array(5).fill(10)); 
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);
      
      sourceRef.current = source as any; 
      processorRef.current = processor;
  };

  const playAudioChunk = async (base64: string) => {
      if (!outputContextRef.current) return;
      
      const ctx = outputContextRef.current;
      const arrayBuffer = base64ToUint8Array(base64);
      try {
          const audioBuffer = await decodeAudioData(arrayBuffer, ctx, 24000);
          
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(ctx.destination);
          
          const now = ctx.currentTime;
          const startTime = Math.max(now, nextStartTimeRef.current);
          source.start(startTime);
          nextStartTimeRef.current = startTime + audioBuffer.duration;
          
          sourcesRef.current.add(source);
          source.onended = () => {
              sourcesRef.current.delete(source);
              if (sourcesRef.current.size === 0) setVolume(new Array(5).fill(10));
          };
      } catch (e) {
          console.error("Audio decode error", e);
      }
  };

  const stopAudioPlayback = () => {
      sourcesRef.current.forEach(s => {
          try { s.stop(); } catch(e) {}
      });
      sourcesRef.current.clear();
      nextStartTimeRef.current = 0;
      setVolume(new Array(5).fill(10));
  };

  const disconnect = () => {
      isConnectedRef.current = false;
      
      if (sessionRef.current) {
         sessionRef.current.then((s: any) => {
             try { s.close(); } catch(e) {}
         }).catch(e => console.log("Session close error", e));
         sessionRef.current = null;
      }
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
      }
      
      if (processorRef.current) {
          processorRef.current.disconnect();
          processorRef.current = null;
      }
      if (sourceRef.current) {
          sourceRef.current.disconnect();
          sourceRef.current = null;
      }
      
      if (inputContextRef.current && inputContextRef.current.state !== 'closed') {
          inputContextRef.current.close();
          inputContextRef.current = null;
      }
      if (outputContextRef.current && outputContextRef.current.state !== 'closed') {
          outputContextRef.current.close();
          outputContextRef.current = null;
      }
      
      stopAudioPlayback();
  };

  const endCall = () => {
      disconnect();
      setCallStatus('ended');
      setTimeout(() => {
          setIsInCall(false);
          setSelectedAgent(null);
          setCallDuration(0);
          setErrorMsg(null);
      }, 1000);
  };

  const formatTime = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

  // Chat UI Modal
  const ChatModal = () => (
      <div className="fixed inset-0 z-[70] bg-stone-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-800 w-full max-w-md rounded-2xl shadow-xl overflow-hidden flex flex-col h-[70vh]">
              <div className="p-4 border-b border-stone-200 dark:border-stone-700 flex justify-between items-center bg-emerald-600 text-white">
                  <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                          {selectedAgent ? selectedAgent.avatar : '🌱'}
                      </div>
                      <h3 className="font-bold">{selectedAgent ? selectedAgent.name : 'LIMA Assistant'}</h3>
                  </div>
                  <button onClick={() => setShowChat(false)}><MessageSquare className="w-5 h-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50 dark:bg-stone-900">
                  {messages.map((m, i) => (
                      <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] p-3 rounded-xl text-sm ${m.sender === 'user' ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white dark:bg-stone-800 text-stone-800 dark:text-white rounded-bl-none shadow-sm border border-stone-200 dark:border-stone-700'}`}>
                              {m.text}
                          </div>
                      </div>
                  ))}
                  {messages.length === 0 && (
                      <div className="text-center text-stone-400 text-sm mt-10">
                          <p>Type "Call me" for an instant callback.</p>
                      </div>
                  )}
              </div>
              <div className="p-3 border-t border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex gap-2">
                  <input 
                    type="text" 
                    value={inputText} 
                    onChange={e => setInputText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 bg-stone-100 dark:bg-stone-900 border-none rounded-full px-4 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <button onClick={handleSendMessage} className="bg-emerald-600 text-white p-2 rounded-full hover:bg-emerald-700">
                      <Send className="w-5 h-5" />
                  </button>
              </div>
          </div>
      </div>
  );

  if (isInCall && selectedAgent) {
      return (
          <div className="fixed inset-0 z-[60] bg-stone-900 text-white flex flex-col items-center justify-between p-8 animate-in slide-in-from-bottom">
              {/* Active Call Language Dropdown */}
              <div className="absolute top-6 right-6 z-50">
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Globe className="h-4 w-4 text-emerald-400" />
                    </div>
                    <select 
                        value={agentLang}
                        onChange={(e) => setAgentLang(e.target.value)}
                        className="appearance-none bg-stone-800/80 backdrop-blur-md border border-stone-600 text-white text-xs font-bold py-2 pl-9 pr-8 rounded-full focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer hover:bg-stone-700 transition-all shadow-lg"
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

              <div className="mt-16 flex flex-col items-center">
                  <div className={`w-40 h-40 rounded-full flex items-center justify-center text-7xl shadow-2xl mb-8 ${selectedAgent.color.replace('text-', 'bg-').split(' ')[0]} bg-opacity-20 relative overflow-hidden ring-4 ring-white/10`}>
                      <span className="relative z-10">{selectedAgent.avatar}</span>
                      {callStatus === 'ringing' && <div className="absolute inset-0 rounded-full border-4 border-emerald-500 animate-ping opacity-50"></div>}
                  </div>
                  <h2 className="text-3xl font-bold">{selectedAgent.name}</h2>
                  <p className={`font-medium mt-2 flex items-center gap-2 ${errorMsg ? 'text-orange-400' : 'text-emerald-400'}`}>
                      {errorMsg ? <><WifiOff className="w-4 h-4" /> {errorMsg}</> : 
                       callStatus === 'ringing' ? 'Calling...' : 
                       callStatus === 'ended' ? 'Call Ended' : formatTime(callDuration)}
                  </p>
                  <p className="text-sm text-stone-500 mt-1">{selectedAgent.role}</p>
              </div>

              {/* Audio Visualizer */}
              {callStatus === 'connected' && (
                  <div className="flex items-center justify-center gap-3 h-24 w-full">
                      {volume.map((h, i) => (
                          <div 
                              key={i} 
                              className="w-4 bg-gradient-to-t from-emerald-600 to-emerald-300 rounded-full transition-all duration-75 ease-in-out shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                              style={{ height: `${Math.max(10, h)}%` }}
                          ></div>
                      ))}
                  </div>
              )}

              {/* Controls */}
              <div className="w-full max-w-md pb-12">
                  <div className="flex justify-center gap-8 items-center">
                      <button 
                        onClick={() => setIsMuted(!isMuted)} 
                        className={`p-6 rounded-full transition-all ${isMuted ? 'bg-white text-stone-900' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'}`}
                      >
                          {isMuted ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                      </button>
                      
                      <button onClick={endCall} className="p-8 bg-red-600 rounded-full text-white hover:bg-red-700 shadow-xl shadow-red-600/30 transform hover:scale-105 transition-all">
                          <PhoneOff className="w-10 h-10" />
                      </button>
                      
                      <button className="p-6 bg-stone-800 rounded-full text-stone-400 cursor-not-allowed opacity-50">
                           <Volume2 className="w-8 h-8" />
                      </button>
                  </div>
                  <p className="text-center text-stone-500 text-xs mt-8">
                      {callStatus === 'connected' ? (isMuted ? "Microphone Muted" : `Speaking ${agentLang === 'en' ? 'English' : agentLang === 'sw' ? 'Swahili' : agentLang.toUpperCase()}`) : "Establishing Secure Line..."}
                  </p>
              </div>
          </div>
      );
  }

  return (
    <div className="flex flex-col h-full bg-transparent pb-32 md:pb-10 relative">
      <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md px-6 py-4 shadow-sm border-b border-white/40 dark:border-white/5 sticky top-0 z-20 flex justify-between items-center">
            <div>
                <h2 className="text-xl font-bold text-stone-900 dark:text-white flex items-center">
                    <User className="mr-3 text-emerald-600" /> Expert Phonebook
                </h2>
                <p className="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-1">Voice & Text Support</p>
            </div>
            <button onClick={() => setShowChat(true)} className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 p-2 rounded-full hover:bg-emerald-200">
                <MessageSquare className="w-6 h-6" />
            </button>
      </div>

      <div className="p-4 md:p-8 max-w-3xl mx-auto w-full grid grid-cols-1 gap-4">
          {agents.map(agent => (
              <div key={agent.id} className="bg-white dark:bg-stone-800 p-4 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-700 flex items-center justify-between group hover:border-emerald-400 transition-all cursor-pointer" onClick={() => startCall(agent)}>
                  <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl ${agent.color} bg-opacity-20`}>
                          {agent.avatar}
                      </div>
                      <div>
                          <h3 className="font-bold text-stone-800 dark:text-white text-lg">{agent.name}</h3>
                          <p className="text-xs font-bold text-stone-500 uppercase tracking-wide">{agent.role}</p>
                          <p className="text-sm text-stone-400 mt-1 line-clamp-1">{agent.description}</p>
                      </div>
                  </div>
                  <button className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 p-3 rounded-full hover:bg-green-200 transition-colors shadow-sm">
                      <Phone className="w-5 h-5" />
                  </button>
              </div>
          ))}
          
          <div className="text-center mt-6 p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-800/30">
              <p className="text-sm text-stone-600 dark:text-stone-300 mb-2">Prefer texting?</p>
              <button onClick={() => setShowChat(true)} className="text-emerald-600 dark:text-emerald-400 font-bold text-sm underline">Open Chat</button>
              <p className="text-xs text-stone-400 mt-2">Type "Call me" in chat for instant callback.</p>
          </div>
      </div>

      {showChat && <ChatModal />}
    </div>
  );
};

export default AgronomyChat;