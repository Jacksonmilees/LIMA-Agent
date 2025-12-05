import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Delete, Mic, MicOff, Volume2, Grid, UserPlus, Video, Clock, Star, Users, Voicemail, Search, Info, Smartphone, Check, Signal, Wifi, Battery, ChevronLeft, MoreVertical, Bell, MessageSquare, Send, ArrowLeft, ArrowRight } from 'lucide-react';
import { LiveAgentService, OutboundContext } from '../services/liveAgentService';

interface UserPhoneProps {
    startImmediately?: boolean;
    initialPhone?: string;
    onEndCall?: () => void;
    outboundContext?: OutboundContext;
}

const REALISTIC_CONTACTS = [
    { id: 'lima', name: 'LIMA Agent', phone: '*384*LIMA#', type: 'AI Assistant', avatar: '🌱', color: 'bg-emerald-100 text-emerald-600' },
    { id: 'alex', name: 'Alex Makori', phone: '0712 345 678', type: 'Mobile', avatar: 'AM', color: 'bg-blue-100 text-blue-600' },
    { id: 'briton', name: 'Briton Kamau', phone: '0722 999 888', type: 'Mobile', avatar: 'BK', color: 'bg-orange-100 text-orange-600' },
    { id: 'jared', name: 'Jared Ahaza', phone: '0733 111 222', type: 'Mobile', avatar: 'JA', color: 'bg-purple-100 text-purple-600' },
];

export const UserPhone: React.FC<UserPhoneProps> = ({ startImmediately, initialPhone, onEndCall, outboundContext }) => {
    const [activeTab, setActiveTab] = useState<'keypad' | 'contacts' | 'recents' | 'favorites' | 'messages'>('keypad');
    const [phoneNumber, setPhoneNumber] = useState(initialPhone || '');
    const [callStatus, setCallStatus] = useState<'idle' | 'dialing' | 'connected' | 'ended'>('idle');
    const [agentStatus, setAgentStatus] = useState('');
    const [volume, setVolume] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [activeContact, setActiveContact] = useState<any>(null);
    
    // Messaging State
    const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
    const [chatInput, setChatInput] = useState('');
    const [chats, setChats] = useState<any>({
        'lima': [
            { id: 1, sender: 'agent', text: 'Jambo! I am LIMA. How can I help you today?', time: '10:00 AM' }
        ]
    });

    // System State
    const [currentTime, setCurrentTime] = useState('');
    const [batteryLevel, setBatteryLevel] = useState(92);
    
    // Notification State
    const [notification, setNotification] = useState<{title: string, text: string, app: string, color: string} | null>(null);

    // STK PUSH STATE
    const [stkVisible, setStkVisible] = useState(false);
    const [stkAmount, setStkAmount] = useState(0);
    const [stkPin, setStkPin] = useState('');
    const [stkStep, setStkStep] = useState<'pin' | 'processing' | 'success'>('pin');

    const agentRef = useRef<LiveAgentService | null>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Clock & Battery Logic
    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        
        // Fake battery drain
        const batteryInterval = setInterval(() => {
            setBatteryLevel(prev => Math.max(5, prev - 1));
        }, 300000); 

        return () => {
            clearInterval(interval);
            clearInterval(batteryInterval);
        };
    }, []);

    useEffect(() => {
        if (startImmediately && initialPhone) {
            handleCall(initialPhone);
        }
        return () => {
            if (agentRef.current) agentRef.current.disconnect();
        };
    }, []);

    useEffect(() => {
        let interval: any;
        if (callStatus === 'connected') {
            interval = setInterval(() => setDuration(d => d + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [callStatus]);

    useEffect(() => {
        if (activeTab === 'messages' && selectedChatId) {
            chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chats, activeTab, selectedChatId]);

    const handleDigit = (digit: string) => {
        if (callStatus === 'idle') {
            if (phoneNumber.length < 15) {
                setPhoneNumber(prev => prev + digit);
            }
        }
    };

    const handleDelete = () => {
        setPhoneNumber(prev => prev.slice(0, -1));
    };

    const handleCall = async (numberOverride?: string) => {
        const numberToCall = numberOverride || phoneNumber;
        if (!numberToCall) return;

        const contact = REALISTIC_CONTACTS.find(c => c.phone === numberToCall || c.name === numberToCall);
        setActiveContact(contact || { name: numberToCall, type: 'Unknown' });

        setCallStatus('dialing');

        if (numberToCall.includes('LIMA') || contact?.id === 'lima' || startImmediately) {
            agentRef.current = new LiveAgentService();
            agentRef.current.onStatusChange = (s) => {
                setAgentStatus(s);
                if (s === 'Connected') setCallStatus('connected');
                if (s === 'Ended' || s === 'Failed') handleEndCall();
            };
            agentRef.current.onVolumeChange = setVolume;
            
            agentRef.current.onStkPush = (amount, phone) => {
                setStkAmount(amount);
                setStkStep('pin');
                setStkPin('');
                setStkVisible(true);
            };

            const userNumber = startImmediately ? initialPhone || 'User' : 'User';
            await agentRef.current.connect(userNumber, outboundContext); 
        } else {
            setTimeout(() => setAgentStatus('Ringing...'), 1000);
            setTimeout(() => {
                setAgentStatus('Busy');
                setTimeout(handleEndCall, 2000);
            }, 6000);
        }
    };

    const handleEndCall = () => {
        if (agentRef.current) agentRef.current.disconnect();
        setCallStatus('ended');
        setStkVisible(false);
        setTimeout(() => {
            setCallStatus('idle');
            setDuration(0);
            setAgentStatus('');
            setActiveContact(null);
            if (onEndCall) onEndCall();
        }, 2000);
    };

    const handleStkSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setStkStep('processing');
        
        // Simulate Network Process
        setTimeout(() => {
            setStkVisible(false); // Close Sim Toolkit overlay
            
            // Show Realistic Notification
            setTimeout(() => {
                setNotification({
                    title: 'M-PESA',
                    text: `Confirmed. Ksh ${stkAmount.toLocaleString()}.00 sent to LIMA INSURANCE. Transaction ID: QDH${Math.floor(Math.random()*1000)}K9L. Balance: Ksh 4,500.00.`,
                    app: 'M-PESA',
                    color: 'bg-green-600'
                });

                // Hide Notification after 6s
                setTimeout(() => setNotification(null), 6000);
            }, 1000);
            
        }, 2000);
    };

    const handleSendMessage = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!chatInput.trim() || !selectedChatId) return;

        const newMessage = {
            id: Date.now(),
            sender: 'user',
            text: chatInput,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        const chatId = selectedChatId;
        setChats((prev: any) => ({
            ...prev,
            [chatId]: [...(prev[chatId] || []), newMessage]
        }));
        
        const userText = chatInput.toLowerCase();
        setChatInput('');

        // AGENT LOGIC
        setTimeout(() => {
            if (userText.includes('call me') || userText.includes('nipigie')) {
                 const reply = {
                    id: Date.now() + 1,
                    sender: 'agent',
                    text: 'Calling you right away...',
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                setChats((prev: any) => ({
                    ...prev,
                    [chatId]: [...(prev[chatId] || []), reply]
                }));
                
                // Trigger Call
                setTimeout(() => {
                    const contact = REALISTIC_CONTACTS.find(c => c.id === chatId);
                    if (contact) handleCall(contact.phone);
                }, 1500);

            } else {
                const replyText = chatId === 'lima' 
                    ? "I can explain better over a call. Type 'Call me' to start a voice session." 
                    : "Hey, I'll call you later.";
                
                const reply = {
                    id: Date.now() + 1,
                    sender: 'agent',
                    text: replyText,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                 setChats((prev: any) => ({
                    ...prev,
                    [chatId]: [...(prev[chatId] || []), reply]
                }));
            }
        }, 1000);
    };

    const formatTime = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const getLetters = (key: string) => {
        const map: Record<string, string> = {
            '2': 'A B C', '3': 'D E F', '4': 'G H I', '5': 'J K L', 
            '6': 'M N O', '7': 'P Q R S', '8': 'T U V', '9': 'W X Y Z', '0': '+'
        };
        return map[key] || '';
    };

    // --- COMPONENTS ---

    const StatusBar = ({ dark = false }) => (
        <div className={`flex justify-between items-center px-6 py-2 text-[11px] font-semibold select-none z-50 absolute top-0 w-full ${dark ? 'text-white' : 'text-stone-900'}`}>
            <span className="w-12">{currentTime}</span>
            <div className="flex items-center gap-1.5">
                <Signal className="w-3.5 h-3.5 fill-current" />
                <Wifi className="w-3.5 h-3.5" />
                <div className="flex items-center gap-1 ml-1">
                    <span>{batteryLevel}%</span>
                    <Battery className="w-4 h-4" />
                </div>
            </div>
        </div>
    );

    const NotificationBanner = () => {
        if (!notification) return null;
        return (
            <div 
                className="absolute top-2 left-2 right-2 z-[200] bg-white/95 backdrop-blur-xl text-black rounded-2xl shadow-2xl border border-stone-100 p-3 animate-in slide-in-from-top duration-500 cursor-pointer" 
                onClick={() => setNotification(null)}
            >
                <div className="flex justify-between items-center mb-1">
                     <div className="flex items-center gap-2">
                         <div className={`w-5 h-5 ${notification.color} rounded flex items-center justify-center text-white font-bold text-[10px]`}>
                            {notification.app[0]}
                         </div>
                         <span className="font-bold text-xs uppercase text-stone-500 tracking-wide">{notification.app} • now</span>
                     </div>
                </div>
                <p className="text-sm font-medium leading-tight text-stone-900 pr-2">{notification.text}</p>
             </div>
        );
    };

    // --- VIEW: CONTACTS ---
    const ContactsView = () => {
        const [expandedContact, setExpandedContact] = useState<string | null>(null);

        return (
            <div className="flex-1 flex flex-col bg-stone-50 animate-in fade-in duration-300 pt-8">
                <div className="px-4 py-3 border-b border-stone-200 bg-stone-50/90 backdrop-blur-md sticky top-0 z-10">
                    <h1 className="text-3xl font-bold text-stone-900 mb-2">Contacts</h1>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-stone-400" />
                        <input type="text" placeholder="Search" className="w-full bg-stone-200 rounded-xl py-2 pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-stone-300 transition-all placeholder:text-stone-500" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <div className="py-2">
                        {REALISTIC_CONTACTS.sort((a,b) => a.name.localeCompare(b.name)).map(contact => (
                            <div key={contact.id}>
                                <div 
                                    onClick={() => setExpandedContact(expandedContact === contact.id ? null : contact.id)}
                                    className="px-4 py-3 flex items-center gap-4 hover:bg-stone-100 cursor-pointer active:bg-stone-200 transition-colors"
                                >
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${contact.color}`}>
                                        {contact.avatar}
                                    </div>
                                    <div className="flex-1 border-b border-stone-200 pb-3">
                                        <h3 className="font-bold text-stone-900">{contact.name}</h3>
                                        {contact.id === 'lima' && (
                                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">AI AGENT</span>
                                        )}
                                    </div>
                                </div>
                                {expandedContact === contact.id && (
                                    <div className="flex justify-around py-4 bg-stone-100 border-b border-stone-200 animate-in slide-in-from-top-2">
                                        <button 
                                            onClick={() => {
                                                setSelectedChatId(contact.id);
                                                setActiveTab('messages');
                                            }}
                                            className="flex flex-col items-center gap-1 group"
                                        >
                                            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white shadow-lg group-active:scale-95 transition-transform">
                                                <MessageSquare className="w-5 h-5" />
                                            </div>
                                            <span className="text-[10px] font-bold text-blue-600">Message</span>
                                        </button>
                                        <button 
                                            onClick={() => handleCall(contact.phone)}
                                            className="flex flex-col items-center gap-1 group"
                                        >
                                            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg group-active:scale-95 transition-transform">
                                                <Phone className="w-5 h-5 fill-current" />
                                            </div>
                                            <span className="text-[10px] font-bold text-green-600">Call</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    // --- VIEW: MESSAGES ---
    const MessagesView = () => {
        if (selectedChatId) {
            const contact = REALISTIC_CONTACTS.find(c => c.id === selectedChatId);
            const chatHistory = chats[selectedChatId] || [];

            return (
                <div className="flex-1 flex flex-col bg-white animate-in slide-in-from-right duration-300 pt-8">
                    <div className="px-4 py-2 border-b border-stone-200 flex items-center gap-3 bg-white/90 backdrop-blur-md sticky top-0 z-10">
                        <button onClick={() => setSelectedChatId(null)} className="text-blue-500 flex items-center gap-1 text-sm font-medium">
                            <ChevronLeft className="w-6 h-6" /> Back
                        </button>
                        <div className="flex flex-col items-center flex-1 pr-8">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${contact?.color}`}>
                                {contact?.avatar}
                            </div>
                            <span className="text-xs font-bold text-stone-900">{contact?.name}</span>
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50">
                        {chatHistory.length === 0 && (
                            <div className="text-center mt-10 opacity-50 text-xs">
                                <p>Start a conversation with {contact?.name}</p>
                                {contact?.id === 'lima' && <p className="mt-2 text-emerald-600 font-bold">Try typing "Call me"</p>}
                            </div>
                        )}
                        {chatHistory.map((msg: any) => (
                            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm shadow-sm ${
                                    msg.sender === 'user' 
                                        ? 'bg-blue-500 text-white rounded-br-none' 
                                        : 'bg-white text-stone-800 border border-stone-200 rounded-bl-none'
                                }`}>
                                    <p>{msg.text}</p>
                                </div>
                            </div>
                        ))}
                        <div ref={chatEndRef} />
                    </div>

                    <form onSubmit={handleSendMessage} className="p-2 bg-stone-100 flex gap-2 items-center">
                        <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            placeholder="iMessage"
                            className="flex-1 rounded-full border border-stone-300 px-4 py-2 text-sm focus:outline-none focus:border-stone-400"
                        />
                        <button type="submit" disabled={!chatInput.trim()} className="bg-blue-500 text-white p-2 rounded-full disabled:opacity-50 disabled:bg-stone-400">
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </form>
                </div>
            );
        }

        return (
            <div className="flex-1 flex flex-col bg-white animate-in fade-in duration-300 pt-8">
                <div className="px-4 py-3 border-b border-stone-200 sticky top-0 bg-white/90 backdrop-blur-md z-10">
                     <div className="flex justify-between items-center mb-2">
                        <button className="text-blue-500 text-sm font-medium">Edit</button>
                        <button className="text-blue-500"><MoreVertical className="w-5 h-5"/></button>
                     </div>
                     <h1 className="text-3xl font-bold text-stone-900">Messages</h1>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {Object.keys(chats).length === 0 ? (
                        <div className="text-center mt-20 text-stone-400 text-sm px-10">
                            No messages. Start a conversation from Contacts.
                        </div>
                    ) : (
                        Object.keys(chats).map(chatId => {
                            const contact = REALISTIC_CONTACTS.find(c => c.id === chatId);
                            const lastMsg = chats[chatId][chats[chatId].length - 1];
                            return (
                                <div 
                                    key={chatId} 
                                    onClick={() => setSelectedChatId(chatId)}
                                    className="flex gap-3 px-4 py-3 hover:bg-stone-50 cursor-pointer items-start"
                                >
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${contact?.color}`}>
                                        {contact?.avatar}
                                    </div>
                                    <div className="flex-1 border-b border-stone-100 pb-3 min-w-0">
                                        <div className="flex justify-between items-baseline mb-0.5">
                                            <h3 className="font-bold text-stone-900 truncate">{contact?.name}</h3>
                                            <span className="text-[10px] text-stone-400">{lastMsg?.time}</span>
                                        </div>
                                        <p className="text-xs text-stone-500 truncate">{lastMsg?.text}</p>
                                    </div>
                                    <ChevronLeft className="w-4 h-4 text-stone-300 rotate-180 mt-2" />
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        );
    };

    // --- VIEW: KEYPAD ---
    const KeypadView = () => (
        <div className="flex-1 flex flex-col bg-white pt-8">
            <div className="flex-1 flex flex-col items-center justify-end pb-8 transition-all min-h-[150px]">
                <div className="text-4xl font-normal text-stone-900 mb-2 h-12 tracking-tight px-4 truncate">
                    {phoneNumber}
                </div>
                {phoneNumber && <div className="text-emerald-500 text-sm font-medium cursor-pointer">Add Number</div>}
            </div>
            <div className="px-8 pb-8 w-full max-w-[400px] mx-auto">
                <div className="grid grid-cols-3 gap-x-6 gap-y-4 mb-6">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, '*', 0, '#'].map((key) => (
                        <button 
                            key={key}
                            onClick={() => handleDigit(key.toString())}
                            className="w-[72px] h-[72px] rounded-full bg-stone-100 active:bg-stone-300 flex flex-col items-center justify-center transition-colors mx-auto select-none"
                        >
                            <span className="text-3xl font-medium text-stone-900 leading-none mb-0.5">{key}</span>
                            {key !== '*' && key !== '#' && <span className="text-[9px] font-bold text-stone-400 tracking-[2px] leading-none">{getLetters(key.toString())}</span>}
                        </button>
                    ))}
                </div>
                <div className="grid grid-cols-3 gap-6 items-center">
                    <div className="w-[72px]"></div>
                    <button 
                        onClick={() => handleCall()}
                        disabled={!phoneNumber}
                        className={`w-[72px] h-[72px] rounded-full flex items-center justify-center mx-auto transition-all active:scale-95 disabled:opacity-50 ${phoneNumber ? 'bg-green-500 hover:bg-green-600 shadow-md' : 'bg-stone-200'}`}
                    >
                        <Phone className="w-8 h-8 fill-white text-white" />
                    </button>
                    <div className="w-[72px] flex justify-center">
                        {phoneNumber && <button onClick={handleDelete} className="text-stone-300 hover:text-stone-400 p-4"><Delete className="w-7 h-7" /></button>}
                    </div>
                </div>
            </div>
        </div>
    );

    // ACTIVE CALL UI
    if (callStatus !== 'idle') {
        return (
            <div className="fixed inset-0 z-[100] bg-[#1c2c2e] flex flex-col font-sans animate-in slide-in-from-bottom duration-500 overflow-hidden">
                <StatusBar dark={true} />
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/20 to-black/60"></div>
                
                {/* STK PUSH OVERLAY */}
                {stkVisible && (
                    <div className="absolute inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in zoom-in-95">
                        <div className="bg-[#e0e0e0] w-full max-w-[320px] rounded-sm overflow-hidden shadow-2xl font-mono text-black text-sm border-2 border-stone-400">
                            <div className="bg-[#00c458] text-black font-bold p-2 flex items-center gap-2 border-b border-stone-400">
                                <Smartphone className="w-5 h-5" /> SIM Toolkit
                            </div>
                            <div className="p-6">
                                {stkStep === 'pin' && (
                                    <>
                                        <p className="mb-4 text-stone-900 font-medium">
                                            Do you wish to pay KES {stkAmount.toLocaleString()} to LIMA INSURANCE via M-PESA?
                                        </p>
                                        <p className="mb-2 text-xs uppercase text-stone-600 font-bold">Enter M-PESA PIN:</p>
                                        <form onSubmit={handleStkSubmit}>
                                            <input 
                                                type="password" 
                                                value={stkPin}
                                                onChange={e => setStkPin(e.target.value)}
                                                autoFocus
                                                className="w-full bg-white border border-stone-400 text-black p-2 mb-6 text-center tracking-[8px] font-bold outline-none rounded-none" 
                                                maxLength={4}
                                            />
                                            <div className="flex gap-4">
                                                <button type="button" onClick={() => setStkVisible(false)} className="flex-1 bg-stone-300 py-2 font-bold hover:bg-stone-400 text-stone-800 border border-stone-400 rounded-sm uppercase text-xs">Cancel</button>
                                                <button type="submit" disabled={stkPin.length < 4} className="flex-1 bg-[#00c458] text-white py-2 font-bold hover:bg-green-600 border border-green-700 rounded-sm uppercase text-xs disabled:opacity-50">OK</button>
                                            </div>
                                        </form>
                                    </>
                                )}
                                {stkStep === 'processing' && (
                                    <div className="flex flex-col items-center py-6">
                                        <div className="w-8 h-8 border-4 border-[#00c458] border-t-transparent rounded-full animate-spin mb-4"></div>
                                        <p>Sending Request...</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div className="relative z-10 flex-1 flex flex-col h-full pt-16">
                    <div className="flex-1 flex flex-col items-center pt-12 px-6">
                        <div className="flex flex-col items-center gap-6">
                            {callStatus === 'connected' && (activeContact?.id === 'lima' || startImmediately) ? (
                                <div className="flex items-center justify-center h-32 w-full gap-3 mb-4">
                                    {Array(5).fill(0).map((_, i) => (
                                        <div 
                                            key={i} 
                                            className="w-4 bg-emerald-400/90 rounded-full transition-all duration-75 ease-in-out shadow-[0_0_20px_rgba(52,211,153,0.5)]"
                                            style={{ height: `${Math.max(16, Math.random() * volume * 2.5)}px` }}
                                        ></div>
                                    ))}
                                </div>
                            ) : (
                                <div className={`w-32 h-32 rounded-full flex items-center justify-center text-5xl shadow-2xl mb-4 ${activeContact?.color || 'bg-stone-700 text-stone-300'}`}>
                                    {activeContact?.avatar || (activeContact?.name ? activeContact.name[0] : '#')}
                                </div>
                            )}
                            <div className="text-center">
                                <h2 className="text-3xl font-medium text-white mb-2 tracking-tight">{activeContact?.name || phoneNumber}</h2>
                                <p className="text-stone-300 text-lg font-normal opacity-80">
                                    {callStatus === 'dialing' ? 'calling...' : callStatus === 'ended' ? 'Call Ended' : agentStatus || formatTime(duration)}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="px-8 pb-16 w-full max-w-md mx-auto">
                        <div className="grid grid-cols-3 gap-x-8 gap-y-8 mb-16">
                            <CallButton icon={isMuted ? MicOff : Mic} label="mute" active={isMuted} onClick={() => setIsMuted(!isMuted)} />
                            <CallButton icon={Grid} label="keypad" />
                            <CallButton icon={Volume2} label="audio" />
                            <CallButton icon={UserPlus} label="add call" disabled />
                            <CallButton icon={Video} label="facetime" disabled />
                            <CallButton icon={Users} label="contacts" disabled />
                        </div>
                        <div className="flex justify-center">
                            <button onClick={handleEndCall} className="w-[72px] h-[72px] rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <PhoneOff className="w-8 h-8 fill-white" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // MAIN TABS
    return (
        <div className="h-full w-full flex flex-col bg-white overflow-hidden relative">
            <StatusBar />
            <NotificationBanner />

            <div className="flex-1 flex flex-col overflow-hidden relative">
                {activeTab === 'favorites' && <div className="flex-1 flex items-center justify-center text-stone-400 pt-8">No Favorites</div>}
                {activeTab === 'recents' && (
                    <div className="flex-1 p-4 pt-12"><h1 className="text-3xl font-bold mb-4">Recents</h1><p className="text-stone-400">No recent calls</p></div>
                )}
                {activeTab === 'contacts' && <ContactsView />}
                {activeTab === 'keypad' && <KeypadView />}
                {activeTab === 'messages' && <MessagesView />}
            </div>

            <div className="border-t border-stone-200 py-2 pb-6 px-4 flex justify-between bg-stone-50/90 backdrop-blur-xl">
                <TabButton icon={Star} label="Favorites" id="favorites" active={activeTab} setTab={setActiveTab} />
                <TabButton icon={Clock} label="Recents" id="recents" active={activeTab} setTab={setActiveTab} />
                <TabButton icon={Users} label="Contacts" id="contacts" active={activeTab} setTab={setActiveTab} />
                <TabButton icon={Grid} label="Keypad" id="keypad" active={activeTab} setTab={setActiveTab} />
                <TabButton icon={MessageSquare} label="Messages" id="messages" active={activeTab} setTab={setActiveTab} />
            </div>
        </div>
    );
};

const TabButton = ({ icon: Icon, label, id, active, setTab }: any) => (
    <button onClick={() => setTab(id)} className={`flex flex-col items-center gap-1 w-16 transition-colors ${active === id ? 'text-blue-600' : 'text-stone-400 hover:text-stone-600'}`}>
        <Icon className={`w-6 h-6 ${active === id ? 'fill-current' : ''}`} strokeWidth={active === id ? 2.5 : 2} />
        <span className="text-[10px] font-medium">{label}</span>
    </button>
);

const CallButton = ({ icon: Icon, label, active = false, disabled = false, onClick }: any) => (
    <button onClick={onClick} disabled={disabled} className={`flex flex-col items-center gap-2 group ${disabled ? 'opacity-40' : ''}`}>
        <div className={`w-[60px] h-[60px] rounded-full flex items-center justify-center transition-all ${active ? 'bg-white text-stone-900' : 'bg-white/10 backdrop-blur-md text-white group-active:bg-white/20'}`}>
            <Icon className="w-7 h-7" strokeWidth={1.5} />
        </div>
        <span className="text-[12px] text-white font-medium tracking-wide capitalize">{label}</span>
    </button>
);