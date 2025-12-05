
import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Signal, Battery, Wifi, Menu, User, Settings, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, MessageSquare, Mic } from 'lucide-react';
import { LiveAgentService, OutboundContext } from '../services/liveAgentService';

interface FeaturePhoneProps {
    startImmediately?: boolean;
    initialPhone?: string;
    onEndCall?: () => void;
    outboundContext?: OutboundContext;
}

// Menu Structure
interface MenuItem {
    id: string;
    label: string;
    action?: () => void;
    children?: MenuItem[];
}

export const FeaturePhone: React.FC<FeaturePhoneProps> = ({ startImmediately, initialPhone, onEndCall, outboundContext }) => {
    // Phone State
    const [screen, setScreen] = useState<'HOME' | 'MENU' | 'CALL' | 'USSD' | 'CONTACTS'>('HOME');
    const [inputBuffer, setInputBuffer] = useState('');
    const [currentTime, setCurrentTime] = useState('');
    
    // USSD State
    const [ussdStep, setUssdStep] = useState(0); // 0 = idle, 1 = main menu, 2+ = submenus
    const [ussdMessage, setUssdMessage] = useState('');
    
    // Call State
    const [callStatus, setCallStatus] = useState<'idle' | 'dialing' | 'connected' | 'ended'>('idle');
    const [agentStatus, setAgentStatus] = useState('');
    const [callDuration, setCallDuration] = useState(0);
    const [volume, setVolume] = useState(0);
    
    const agentRef = useRef<LiveAgentService | null>(null);

    // Initialization
    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        
        if (startImmediately && initialPhone) {
            setInputBuffer(initialPhone);
            handleCall(initialPhone);
        }

        return () => {
            clearInterval(interval);
            if (agentRef.current) agentRef.current.disconnect();
        };
    }, []);

    // Call Timer
    useEffect(() => {
        let interval: any;
        if (callStatus === 'connected') {
            interval = setInterval(() => setCallDuration(d => d + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [callStatus]);

    const formatTime = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const handleKey = (key: string) => {
        if (callStatus === 'idle' && screen === 'HOME') {
            setInputBuffer(prev => prev + key);
        } else if (screen === 'USSD') {
            setInputBuffer(prev => prev + key);
        }
    };

    const handleDelete = () => {
        setInputBuffer(prev => prev.slice(0, -1));
    };

    const handleCall = async (numberOverride?: string) => {
        const number = numberOverride || inputBuffer;
        if (!number) return;

        // Check for USSD
        if (number.startsWith('*') && number.endsWith('#')) {
            handleUSSD(number);
            return;
        }

        // Voice Call
        setScreen('CALL');
        setCallStatus('dialing');
        
        // Always connect to LIMA Agent for demo purposes if it's not USSD
        agentRef.current = new LiveAgentService();
        agentRef.current.onStatusChange = (s) => {
            setAgentStatus(s);
            if (s === 'Connected') setCallStatus('connected');
            if (s === 'Ended' || s === 'Failed') endCall();
        };
        agentRef.current.onVolumeChange = setVolume;

        const context = outboundContext || undefined;
        await agentRef.current.connect(number, context);
    };

    const endCall = () => {
        if (agentRef.current) agentRef.current.disconnect();
        setCallStatus('ended');
        setTimeout(() => {
            setCallStatus('idle');
            setScreen('HOME');
            setInputBuffer('');
            setCallDuration(0);
            setAgentStatus('');
            if (onEndCall) onEndCall();
        }, 1500);
    };

    // USSD Logic
    const handleUSSD = (code: string) => {
        setScreen('USSD');
        setInputBuffer(''); // Clear dial buffer
        
        if (code === '*811#') {
            setUssdMessage("LIMA Menu:\n1. Check Balance\n2. Call LIMA AI\n3. Weather\n0. Exit");
            setUssdStep(1);
        } else {
            setUssdMessage("Unknown Code.\n0. Exit");
            setUssdStep(1);
        }
    };

    const submitUSSD = () => {
        const input = inputBuffer;
        setInputBuffer(''); // Clear input after submit

        if (ussdStep === 1) {
            if (input === '1') {
                setUssdMessage("Balance: KES 450.00\nSMS: 200\nData: 50MB\n0. Back");
                setUssdStep(2);
            } else if (input === '2') {
                setUssdMessage("Initiating Call to LIMA AI...");
                setTimeout(() => {
                    handleCall("0700000000"); // Dummy number to trigger LIMA
                }, 1500);
            } else if (input === '3') {
                setUssdMessage("Nakuru: Rainy, 18°C.\nPlanting recommended.\n0. Back");
                setUssdStep(2);
            } else if (input === '0') {
                setScreen('HOME');
            }
        } else if (ussdStep === 2) {
             if (input === '0') {
                handleUSSD('*811#');
             } else {
                 setScreen('HOME');
             }
        }
    };

    return (
        <div className="w-[320px] h-[640px] bg-[#222] rounded-[30px] p-4 shadow-2xl relative border-[4px] border-[#333] flex flex-col items-center select-none">
            {/* Speaker Grill */}
            <div className="w-16 h-1.5 bg-[#111] rounded-full mb-4"></div>
            
            {/* Screen */}
            <div className="w-full h-[240px] bg-[#9ca] border-[4px] border-[#444] rounded-lg mb-4 relative overflow-hidden font-mono text-black flex flex-col">
                {/* Status Bar */}
                <div className="bg-[#8b9] px-2 py-0.5 flex justify-between items-center text-[10px] border-b border-[#7a8]">
                    <div className="flex gap-1"><Signal className="w-3 h-3"/> <span className="font-bold">SAFARICOM</span></div>
                    <div className="flex gap-1"><span>{currentTime}</span> <Battery className="w-3 h-3"/></div>
                </div>

                {/* Content Area */}
                <div className="flex-1 p-2 flex flex-col">
                    {screen === 'HOME' && (
                        <div className="flex-1 flex flex-col items-center justify-center">
                            <h2 className="text-xl font-bold mb-4">LIMA Mobile</h2>
                            {inputBuffer ? (
                                <div className="text-2xl font-bold break-all text-center">{inputBuffer}</div>
                            ) : (
                                <div className="text-xs text-center opacity-60">
                                    Menu &gt; Contacts<br/>
                                    Dial *811# for LIMA
                                </div>
                            )}
                        </div>
                    )}

                    {screen === 'USSD' && (
                        <div className="flex-1 flex flex-col justify-between">
                            <pre className="whitespace-pre-wrap font-bold text-sm leading-tight">{ussdMessage}</pre>
                            <div className="border-t border-black pt-1 mt-2">
                                <div className="flex justify-between text-xs">
                                    <span>Answer: {inputBuffer}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {screen === 'CALL' && (
                        <div className="flex-1 flex flex-col items-center justify-center">
                            <div className="animate-pulse mb-2"><Phone className="w-8 h-8 fill-black"/></div>
                            <div className="font-bold text-lg mb-1">LIMA AI</div>
                            <div className="text-sm">{callStatus === 'dialing' ? 'Calling...' : callStatus === 'ended' ? 'Call Ended' : formatTime(callDuration)}</div>
                            
                            {/* Audio Viz */}
                            {callStatus === 'connected' && (
                                <div className="flex gap-1 h-8 items-end mt-4">
                                     {Array(5).fill(0).map((_, i) => (
                                        <div key={i} className="w-2 bg-black transition-all duration-75" style={{height: `${Math.max(20, Math.random() * volume * 2)}%`}}></div>
                                     ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Soft Key Labels */}
                <div className="bg-[#8b9] px-2 py-1 flex justify-between text-[10px] font-bold uppercase border-t border-[#7a8]">
                    <span>{screen === 'USSD' ? 'Reply' : screen === 'HOME' && !inputBuffer ? 'Menu' : ''}</span>
                    <span>{screen === 'USSD' ? 'Cancel' : screen === 'HOME' && !inputBuffer ? 'Contacts' : 'Back'}</span>
                </div>
            </div>

            {/* Navigation Pad */}
            <div className="w-full flex justify-center mb-4 gap-4">
                 <button onClick={() => screen === 'USSD' ? submitUSSD() : null} className="w-12 h-8 bg-[#333] rounded-t-lg border-b-2 border-[#111] active:border-0 active:translate-y-[2px] shadow-sm"></button> {/* Left Soft */}
                 
                 <div className="w-20 h-20 bg-[#1a1a1a] rounded-full flex items-center justify-center relative shadow-inner">
                     <div className="absolute top-1"><ArrowUp className="w-4 h-4 text-gray-500"/></div>
                     <div className="absolute bottom-1"><ArrowDown className="w-4 h-4 text-gray-500"/></div>
                     <div className="absolute left-1"><ArrowLeft className="w-4 h-4 text-gray-500"/></div>
                     <div className="absolute right-1"><ArrowRight className="w-4 h-4 text-gray-500"/></div>
                     <button className="w-8 h-8 bg-[#333] rounded-full shadow-lg active:scale-95"></button> {/* OK Button */}
                 </div>

                 <button onClick={() => { if(screen === 'USSD') setScreen('HOME'); else if(inputBuffer) handleDelete(); }} className="w-12 h-8 bg-[#333] rounded-t-lg border-b-2 border-[#111] active:border-0 active:translate-y-[2px] shadow-sm"></button> {/* Right Soft */}
            </div>

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-3 w-full px-2">
                 <button onClick={() => handleCall()} className="h-10 bg-green-700 rounded-lg flex items-center justify-center shadow-md active:scale-95 border-b-4 border-green-900 active:border-0 text-white"><Phone className="w-4 h-4 fill-current"/></button>
                 <div className="h-10"></div>
                 <button onClick={() => endCall()} className="h-10 bg-red-700 rounded-lg flex items-center justify-center shadow-md active:scale-95 border-b-4 border-red-900 active:border-0 text-white"><PhoneOff className="w-4 h-4 fill-current"/></button>

                 {[1, 2, 3, 4, 5, 6, 7, 8, 9, '*', 0, '#'].map(key => (
                     <button 
                        key={key}
                        onClick={() => handleKey(key.toString())}
                        className="h-10 bg-[#e0e0e0] rounded-md flex flex-col items-center justify-center shadow-md active:scale-95 border-b-4 border-[#bbb] active:border-0 active:translate-y-1"
                    >
                         <span className="text-sm font-bold text-black leading-none">{key}</span>
                         {key !== '*' && key !== '#' && <span className="text-[7px] font-bold text-gray-500 tracking-widest leading-none mt-0.5">ABC</span>}
                     </button>
                 ))}
            </div>
        </div>
    );
};
