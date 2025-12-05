

import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, Phone, LogOut, ArrowUpRight, PhoneCall, Sprout, Shield, AlertTriangle, PieChart as PieChartIcon, Settings, Search, Download, MessageCircle, BarChart3, Wifi, Smartphone, CheckCircle2, XCircle, MapPin, X, FileText, ChevronRight, Edit, ThumbsUp, ThumbsDown, Minus, Wallet, Clock, History, Calendar, HelpCircle, ChevronDown, ChevronUp, Globe, Check } from 'lucide-react';
import { db } from '../utils/db';
import { Farmer, InsurancePolicy, CallLog, RiskAlert, Language } from '../types';
import { UserPhone } from './UserPhone';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, YAxis, CartesianGrid, AreaChart, Area } from 'recharts';
import { OutboundContext } from '../services/liveAgentService';

interface AdminDashboardProps {
    onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onLogout }) => {
    const [view, setView] = useState<'dashboard' | 'farmers' | 'calls' | 'insurance' | 'risk' | 'analytics' | 'settings'>('dashboard');
    const [farmers, setFarmers] = useState<Farmer[]>([]);
    const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
    const [calls, setCalls] = useState<CallLog[]>([]);
    const [risks, setRisks] = useState<RiskAlert[]>([]);
    
    // Call State
    const [activeOutboundNumber, setActiveOutboundNumber] = useState<string | null>(null);
    const [outboundContext, setOutboundContext] = useState<OutboundContext | undefined>(undefined);

    // Slide-over / Modal State
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
    const [farmerTab, setFarmerTab] = useState<'profile' | 'history' | 'policies'>('profile');
    const [selectedPolicy, setSelectedPolicy] = useState<InsurancePolicy | null>(null);
    
    // Call Log Expanded State
    const [expandedCallId, setExpandedCallId] = useState<string | null>(null);

    // Filters & Search
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    // Real-time data sync
    useEffect(() => {
        const loadData = () => {
            setFarmers(db.farmers.getAll());
            setPolicies(db.policies.getAll());
            setCalls(db.calls.getAll());
            setRisks(db.risks.getAll());
        };
        loadData();
        window.addEventListener('storage', loadData);
        return () => window.removeEventListener('storage', loadData);
    }, []);

    const handleCallFarmer = (phone: string, context: OutboundContext) => {
        setOutboundContext(context);
        setActiveOutboundNumber(phone);
    };

    const getFarmerById = (id: string) => farmers.find(f => f.id === id);

    // --- MODULES ---

    // 1. DASHBOARD OVERVIEW
    const DashboardModule = () => {
        const stats = [
            { title: 'Total Farmers', value: farmers.length, trend: '+12% this week', color: 'from-blue-500 to-blue-600' },
            { title: 'Total Calls', value: calls.length, trend: '+8% today', color: 'from-purple-500 to-purple-600' },
            { title: 'Insured Farmers', value: farmers.filter(f => f.status === 'Insured').length, trend: '+5 this month', color: 'from-emerald-500 to-emerald-600' },
            { title: 'Pending Onboarding', value: farmers.filter(f => f.status === 'Onboarding').length, trend: 'Needs Attention', color: 'from-orange-500 to-orange-600' },
        ];

        return (
            <div className="space-y-8 animate-in fade-in duration-500">
                <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 p-8 rounded-[2rem] text-white shadow-xl flex justify-between items-center relative overflow-hidden">
                    <div className="relative z-10">
                        <h2 className="text-3xl font-bold mb-2 tracking-tight">Welcome back, Admin</h2>
                        <p className="text-stone-400 font-medium">Here's what's happening with LIMA today.</p>
                    </div>
                    <div className="bg-emerald-500/10 p-4 rounded-full backdrop-blur-md border border-white/5 relative z-10">
                        <Sprout className="w-10 h-10 text-emerald-400" />
                    </div>
                    {/* Background Pattern */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {stats.map((stat, i) => (
                        <div key={i} className={`bg-gradient-to-br ${stat.color} p-6 rounded-[2rem] shadow-lg text-white relative overflow-hidden group hover:scale-[1.02] transition-transform`}>
                            <div className="relative z-10">
                                <p className="text-xs font-bold uppercase tracking-wider opacity-80 mb-2">{stat.title}</p>
                                <h3 className="text-4xl font-extrabold mb-2">{stat.value}</h3>
                                <div className="flex items-center gap-2 bg-white/20 w-fit px-2 py-1 rounded-lg backdrop-blur-sm">
                                    <ArrowUpRight className="w-3 h-3" />
                                    <span className="text-xs font-bold">{stat.trend}</span>
                                </div>
                            </div>
                            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500"></div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Recent Calls Feed */}
                    <div className="bg-white p-8 rounded-[2rem] border border-stone-100 shadow-sm lg:col-span-2">
                        <div className="flex justify-between items-center mb-8">
                            <h3 className="font-bold text-xl text-stone-800 flex items-center gap-2">
                                <PhoneCall className="w-5 h-5 text-purple-500" /> Recent Activity
                            </h3>
                            <button onClick={() => setView('calls')} className="text-sm text-stone-500 font-bold hover:text-emerald-600 bg-stone-50 px-3 py-1 rounded-full transition-colors">View All</button>
                        </div>
                        <div className="space-y-4">
                            {calls.slice(0, 5).map((call, i) => (
                                <div key={i} className="flex items-center justify-between p-4 hover:bg-stone-50 rounded-2xl transition-colors border border-transparent hover:border-stone-100 group">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white shadow-md ${call.direction === 'INBOUND' ? 'bg-blue-500' : 'bg-purple-500'}`}>
                                            {call.farmer_name?.[0] || '?'}
                                        </div>
                                        <div>
                                            <p className="font-bold text-stone-900 group-hover:text-emerald-600 transition-colors">{call.farmer_name}</p>
                                            <div className="flex items-center gap-2 text-xs text-stone-400 mt-0.5">
                                                <span>{call.farmer_phone}</span>
                                                <span>•</span>
                                                <span className="uppercase font-bold text-stone-300">{call.direction}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${call.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>{call.status}</span>
                                        <p className="text-xs text-stone-400 mt-1 font-mono">{Math.floor(call.duration_seconds/60)}:{String(call.duration_seconds%60).padStart(2, '0')}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Farmers List Mini */}
                    <div className="bg-white p-8 rounded-[2rem] border border-stone-100 shadow-sm flex flex-col">
                         <div className="flex justify-between items-center mb-8">
                            <h3 className="font-bold text-xl text-stone-800 flex items-center gap-2">
                                <Users className="w-5 h-5 text-blue-500" /> New Farmers
                            </h3>
                            <button onClick={() => setView('farmers')} className="text-sm text-stone-500 font-bold hover:text-emerald-600 bg-stone-50 px-3 py-1 rounded-full transition-colors">Manage</button>
                        </div>
                        <div className="space-y-4 flex-1 overflow-auto custom-scrollbar">
                             {farmers.slice(0, 6).map((f, i) => (
                                 <div key={i} onClick={() => setSelectedFarmer(f)} className="flex items-center gap-4 cursor-pointer hover:bg-stone-50 p-3 rounded-xl transition-all border border-transparent hover:border-stone-100">
                                     <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm ${f.status === 'Insured' ? 'bg-emerald-500' : f.status === 'Active' ? 'bg-blue-500' : 'bg-orange-400'}`}>
                                         {f.name[0]}
                                     </div>
                                     <div className="flex-1 min-w-0">
                                         <p className="font-bold text-sm truncate text-stone-800">{f.name}</p>
                                         <p className="text-xs text-stone-400 truncate flex items-center gap-1"><MapPin className="w-3 h-3"/> {f.location.sub_county}</p>
                                     </div>
                                     <ChevronRight className="w-4 h-4 text-stone-300" />
                                 </div>
                             ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // 2. FARMERS MODULE
    const FarmersModule = () => {
        const filtered = farmers.filter(f => 
            (statusFilter === 'All' || f.status === statusFilter) &&
            (f.name.toLowerCase().includes(searchTerm.toLowerCase()) || f.phone.includes(searchTerm))
        );

        return (
            <div className="space-y-6 h-full flex flex-col animate-in slide-in-from-right-4 duration-500">
                <div className="flex justify-between items-end">
                    <div>
                        <h2 className="text-3xl font-bold text-stone-800 tracking-tight">Farmers Directory</h2>
                        <p className="text-stone-500 mt-1">Manage all registered farmers and their statuses</p>
                    </div>
                    <button className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-3 rounded-xl text-sm font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-95">
                        <Download className="w-4 h-4" /> Export CSV
                    </button>
                </div>

                <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-sm flex gap-4 items-center">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-3.5 w-5 h-5 text-stone-400" />
                        <input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} type="text" placeholder="Search farmers..." className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium" />
                    </div>
                    <div className="flex bg-stone-100 p-1.5 rounded-xl gap-1">
                        {['All', 'New', 'Onboarding', 'Active', 'Insured'].map(s => (
                            <button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${statusFilter === s ? 'bg-white text-stone-900 shadow-md' : 'text-stone-500 hover:text-stone-700 hover:bg-stone-200/50'}`}>{s}</button>
                        ))}
                    </div>
                </div>

                <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm overflow-hidden flex-1 flex flex-col">
                    <div className="overflow-auto flex-1 custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-stone-50 sticky top-0 z-10">
                                <tr>
                                    <th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Farmer</th>
                                    <th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Location</th>
                                    <th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Language</th>
                                    <th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Risk Level</th>
                                    <th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Status</th>
                                    <th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {filtered.map(f => (
                                    <tr key={f.id} onClick={() => { setSelectedFarmer(f); setFarmerTab('profile'); }} className="hover:bg-stone-50/80 transition-colors cursor-pointer group">
                                        <td className="p-6">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm ${f.status === 'Insured' ? 'bg-emerald-500' : 'bg-stone-400'}`}>
                                                    {f.name[0]}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-sm text-stone-900 group-hover:text-emerald-600 transition-colors">{f.name}</p>
                                                    <p className="text-xs text-stone-400">{f.phone}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <p className="text-sm font-bold text-stone-700">{f.location.sub_county}</p>
                                            <p className="text-xs text-stone-400">{f.location.county}</p>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center gap-2">
                                                 <Globe className="w-3 h-3 text-stone-400" />
                                                 <span className="text-xs font-bold text-stone-600 uppercase">{f.language}</span>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
                                                f.risk_profile?.level === 'CRITICAL' || f.risk_profile?.level === 'HIGH' ? 'bg-red-50 text-red-600 border-red-100' : 
                                                f.risk_profile?.level === 'MEDIUM' ? 'bg-orange-50 text-orange-600 border-orange-100' : 
                                                'bg-emerald-50 text-emerald-600 border-emerald-100'
                                            }`}>
                                                {f.risk_profile?.level}
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <span className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wide ${
                                                f.status === 'Insured' ? 'bg-emerald-100 text-emerald-700' :
                                                f.status === 'Active' ? 'bg-blue-100 text-blue-700' :
                                                'bg-orange-100 text-orange-700'
                                            }`}>{f.status}</span>
                                        </td>
                                        <td className="p-6 text-right">
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleCallFarmer(f.phone, {
                                                        name: f.name,
                                                        topic: f.status === 'New' ? 'Onboarding' : 'General Check-in',
                                                        details: `Farmer in ${f.location.county} growing ${f.farm_details?.primary_crop}.`,
                                                        openingLine: `Jambo ${f.name}! I am calling to check on your ${f.farm_details?.primary_crop} farm in ${f.location.sub_county}.`
                                                    });
                                                }} 
                                                className="bg-stone-100 text-stone-600 hover:bg-emerald-600 hover:text-white p-2.5 rounded-xl transition-all shadow-sm group-hover:scale-105"
                                            >
                                                <PhoneCall className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };
    
    // ... existing modules (CallsModule, InsuranceModule, RiskModule, AnalyticsModule, SettingsModule) ...
    
    const CallsModule = () => {
         const filtered = calls.filter(c => 
            (statusFilter === 'All' || c.direction === statusFilter.toUpperCase()) &&
            (c.farmer_name?.toLowerCase().includes(searchTerm.toLowerCase()) || c.farmer_phone.includes(searchTerm))
        );
        return (
            <div className="space-y-6 h-full flex flex-col animate-in slide-in-from-right-4 duration-500">
                <div><h2 className="text-3xl font-bold text-stone-800 tracking-tight">Call History</h2><p className="text-stone-500 mt-1">Review logs and transcript interactions</p></div>
                <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-sm flex gap-4 items-center">
                    <div className="relative flex-1"><Search className="absolute left-4 top-3.5 w-5 h-5 text-stone-400" /><input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} type="text" placeholder="Search logs..." className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium" /></div>
                    <div className="flex bg-stone-100 p-1.5 rounded-xl gap-1">{['All', 'Inbound', 'Outbound'].map(s => (<button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${statusFilter === s ? 'bg-white text-stone-900 shadow-md' : 'text-stone-500 hover:text-stone-700 hover:bg-stone-200/50'}`}>{s}</button>))}</div>
                </div>
                <div className="bg-white rounded-[2rem] border border-stone-200 shadow-sm overflow-hidden flex-1 flex flex-col"><div className="overflow-auto flex-1 custom-scrollbar"><table className="w-full text-left border-collapse"><thead className="bg-stone-50 sticky top-0 z-10"><tr><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Direction</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Farmer</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Purpose</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Summary</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Duration</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Details</th></tr></thead><tbody className="divide-y divide-stone-100">{filtered.map(c => (<React.Fragment key={c.id}><tr className="hover:bg-stone-50/80 transition-colors group cursor-pointer" onClick={() => setExpandedCallId(expandedCallId === c.id ? null : c.id)}><td className="p-6"><span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide border ${c.direction === 'INBOUND' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-purple-50 text-purple-600 border-purple-100'}`}>{c.direction}</span></td><td className="p-6"><p className="font-bold text-sm text-stone-900">{c.farmer_name}</p><p className="text-xs text-stone-400 font-mono">{c.farmer_phone}</p></td><td className="p-6 text-sm capitalize font-medium text-stone-700">{c.purpose || 'General'}</td><td className="p-6"><div className="flex flex-col gap-1 max-w-[200px]">{c.sentiment === 'POSITIVE' && <span className="flex items-center text-[10px] font-bold text-emerald-600"><ThumbsUp className="w-3 h-3 mr-1"/> Positive</span>}{c.sentiment === 'NEGATIVE' && <span className="flex items-center text-[10px] font-bold text-red-500"><ThumbsDown className="w-3 h-3 mr-1"/> Negative</span>}<p className="text-xs text-stone-500 truncate" title={c.summary}>{c.summary || "No summary logged."}</p></div></td><td className="p-6 font-mono text-sm font-medium text-stone-600">{Math.floor(c.duration_seconds/60)}:{String(c.duration_seconds%60).padStart(2, '0')}</td><td className="p-6 text-right"><button className="text-stone-400 hover:text-stone-600">{expandedCallId === c.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</button></td></tr>{expandedCallId === c.id && (<tr className="bg-stone-50/50"><td colSpan={6} className="p-6 pt-0 border-b border-stone-100"><div className="bg-white rounded-xl border border-stone-200 p-4 mt-2"><h4 className="font-bold text-xs uppercase text-stone-400 mb-3 flex items-center"><MessageCircle className="w-3 h-3 mr-1"/> Interaction Log (Q&A)</h4>{c.interaction_logs && c.interaction_logs.length > 0 ? (<div className="space-y-3">{c.interaction_logs.map((log, idx) => (<div key={idx} className="text-sm bg-stone-50 p-3 rounded-lg border border-stone-100"><p className="font-bold text-stone-700 flex gap-2"><span className="text-purple-500">Q:</span> {log.question}</p><p className="text-stone-500 mt-1 pl-6 flex gap-2"><span className="text-emerald-500 font-bold">A:</span> {log.answer}</p></div>))}</div>) : (<p className="text-xs text-stone-400 italic">No Q&A pairs recorded for this call.</p>)}</div></td></tr>)}</React.Fragment>))}</tbody></table></div></div></div>
        )
    }

    const InsuranceModule = () => {
         const filtered = policies.filter(p => (statusFilter === 'All' || p.status.replace('_', ' ').toLowerCase() === statusFilter.toLowerCase()) && (p.farmer_name.toLowerCase().includes(searchTerm.toLowerCase()) || p.quote_reference.includes(searchTerm)));
        return (
            <div className="space-y-8 h-full flex flex-col animate-in slide-in-from-right-4 duration-500">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6"><div className="bg-white p-6 rounded-[2rem] border border-stone-100 shadow-sm flex items-center justify-between"><div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider mb-1">Total Quotes</p><h3 className="text-3xl font-extrabold text-stone-800">{policies.length}</h3></div><FileText className="w-10 h-10 text-stone-200" /></div><div className="bg-white p-6 rounded-[2rem] border border-stone-100 shadow-sm flex items-center justify-between"><div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider mb-1">Active Policies</p><h3 className="text-3xl font-extrabold text-emerald-600">{policies.filter(p=>p.status==='ACTIVE').length}</h3></div><Shield className="w-10 h-10 text-emerald-100" /></div><div className="bg-white p-6 rounded-[2rem] border border-stone-100 shadow-sm flex items-center justify-between"><div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider mb-1">Pending</p><h3 className="text-3xl font-extrabold text-orange-500">{policies.filter(p=>p.status!=='ACTIVE').length}</h3></div><AlertTriangle className="w-10 h-10 text-orange-100" /></div><div className="bg-white p-6 rounded-[2rem] border border-stone-100 shadow-sm flex items-center justify-between"><div><p className="text-xs text-stone-400 font-bold uppercase tracking-wider mb-1">Total Coverage</p><h3 className="text-2xl font-extrabold text-stone-800">KES {(policies.reduce((a,b)=>a+b.coverageAmount,0)/1000).toFixed(0)}k</h3></div><Wallet className="w-10 h-10 text-blue-100" /></div></div>
                <div className="bg-white p-2 rounded-2xl border border-stone-200 flex gap-4 shadow-sm"><div className="relative flex-1"><Search className="absolute left-4 top-3.5 w-5 h-5 text-stone-400" /><input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} type="text" placeholder="Search policies..." className="w-full pl-12 pr-4 py-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium" /></div><div className="flex bg-stone-100 p-1.5 rounded-xl gap-1">{['All', 'Pending', 'Active', 'Payment pending'].map(s => (<button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${statusFilter === s ? 'bg-white text-stone-900 shadow-md' : 'text-stone-500 hover:text-stone-700'}`}>{s}</button>))}</div></div>
                <div className="bg-white rounded-[2rem] border border-stone-200 overflow-hidden flex-1 flex flex-col shadow-sm"><div className="overflow-auto flex-1 custom-scrollbar"><table className="w-full text-left border-collapse"><thead className="bg-stone-50 sticky top-0 z-10"><tr><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Reference</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Farmer</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Details</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Risk Profile</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider">Status</th><th className="p-6 text-xs font-bold text-stone-400 uppercase tracking-wider text-right">Actions</th></tr></thead><tbody className="divide-y divide-stone-100">{filtered.map(p => (<tr key={p.id} onClick={() => setSelectedPolicy(p)} className="hover:bg-stone-50/80 transition-colors cursor-pointer group"><td className="p-6"><p className="font-mono text-xs font-bold text-stone-500 bg-stone-100 px-2 py-1 rounded w-fit">{p.quote_reference}</p></td><td className="p-6"><p className="font-bold text-sm text-stone-900 group-hover:text-emerald-600 transition-colors">{p.farmer_name}</p><p className="text-xs text-stone-400 mt-1">Provider: {p.provider}</p></td><td className="p-6"><div className="flex flex-col gap-1"><div className="flex justify-between text-xs w-32"><span className="text-stone-400">Cover:</span><span className="font-bold">{(p.coverageAmount/1000).toFixed(0)}k</span></div><div className="flex justify-between text-xs w-32"><span className="text-stone-400">Prem:</span><span className="font-bold text-stone-900">{(p.premium/1000).toFixed(1)}k</span></div></div></td><td className="p-6"><div className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${p.riskLevel === 'HIGH' ? 'bg-red-500' : p.riskLevel === 'MEDIUM' ? 'bg-orange-500' : 'bg-emerald-500'}`}></span><span className={`font-bold text-xs ${p.riskLevel === 'HIGH' ? 'text-red-500' : 'text-stone-500'}`}>{p.riskLevel}</span></div></td><td className="p-6"><span className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wide ${p.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : p.status === 'PENDING_PAYMENT' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>{p.status.replace('_', ' ')}</span></td><td className="p-6 text-right"><div className="flex justify-end gap-2">{p.status !== 'ACTIVE' && (<button onClick={(e) => { e.stopPropagation(); db.policies.updateStatus(p.quote_reference, 'ACTIVE'); }} className="bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-200 flex items-center"><CheckCircle2 className="w-3 h-3 mr-1"/> Activate</button>)}{p.status === 'PENDING_PAYMENT' && (<button onClick={(e) => {e.stopPropagation();handleCallFarmer(getFarmerById(p.farmer_id)?.phone || '', {name: p.farmer_name,topic: 'Insurance Payment',details: `Pending payment for ${p.quote_reference}. Amount: KES ${p.premium}.`,openingLine: `Hello ${p.farmer_name}, I am helping you complete your insurance payment of ${p.premium} shillings.`});}} className="bg-orange-50 text-orange-600 px-3 py-1.5 rounded-lg text-xs font-bold border border-orange-200 hover:bg-orange-100 flex items-center"><Smartphone className="w-3 h-3 mr-1"/> Push STK</button>)}</div></td></tr>))}</tbody></table></div></div></div>
        )
    }

    const RiskModule = () => (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
            <div className="flex justify-between items-center"><div><h2 className="text-3xl font-bold text-stone-800 tracking-tight">Risk Monitor</h2><p className="text-stone-500 mt-1">Real-time weather and crop risk alerts</p></div><div className="flex gap-2"><div className="bg-red-50 text-red-700 px-4 py-2 rounded-xl font-bold text-xs flex items-center border border-red-100"><AlertTriangle className="w-3 h-3 mr-2"/> Critical: {risks.filter(r=>r.level==='CRITICAL').length}</div><div className="bg-orange-50 text-orange-700 px-4 py-2 rounded-xl font-bold text-xs border border-orange-100">High: {risks.filter(r=>r.level==='HIGH').length}</div></div></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{risks.map(risk => (<div key={risk.id} className="bg-white p-6 rounded-[2rem] border border-stone-200 shadow-sm flex items-start justify-between hover:shadow-lg transition-all group"><div><div className="flex items-center gap-3 mb-3"><h3 className="font-bold text-lg text-stone-900">{risk.farmer_name}</h3><span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${risk.level === 'CRITICAL' ? 'bg-red-100 text-red-600' : risk.level === 'HIGH' ? 'bg-orange-100 text-orange-600' : risk.level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-600' : 'bg-blue-100 text-blue-600'}`}>{risk.level}</span></div><p className="text-stone-700 text-sm font-medium mb-2 leading-relaxed">{risk.description}</p><div className="flex items-center gap-4 text-xs text-stone-400"><span className="flex items-center gap-1"><MapPin className="w-3 h-3"/> {risk.location}</span><span className="flex items-center gap-1"><Sprout className="w-3 h-3"/> {risk.type}</span></div></div><div className="flex flex-col gap-2"><button onClick={() => handleCallFarmer(risk.farmer_phone, {name: risk.farmer_name,topic: 'Risk Alert',details: `${risk.level} risk: ${risk.description}.`,openingLine: `Jambo ${risk.farmer_name}. This is an urgent alert about ${risk.type} risk in ${risk.location}.`})} className="bg-emerald-600 text-white p-3 rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-600/30 active:scale-95 transition-transform"><PhoneCall className="w-5 h-5" /></button><button onClick={() => { db.risks.remove(risk.id); }} className="bg-stone-100 text-stone-400 p-3 rounded-2xl hover:bg-stone-200 hover:text-stone-600 transition-colors"><CheckCircle2 className="w-5 h-5" /></button></div></div>))}</div>
        </div>
    )

    const AnalyticsModule = () => (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
             <div><h2 className="text-3xl font-bold text-stone-800 tracking-tight">Analytics</h2><p className="text-stone-500 mt-1">Operational insights and performance metrics</p></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><div className="bg-white p-8 rounded-[2rem] border border-stone-200 shadow-sm h-96 flex flex-col"><h3 className="font-bold text-stone-800 mb-6 text-lg">Call Volume Trend</h3><div className="flex-1"><ResponsiveContainer width="100%" height="100%"><AreaChart data={[{d: 'Mon', v: 12}, {d: 'Tue', v: 19}, {d: 'Wed', v: 15}, {d: 'Thu', v: 22}, {d: 'Fri', v: 28}, {d: 'Sat', v: 10}, {d: 'Sun', v: 5}]}><defs><linearGradient id="colorV" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" /><XAxis dataKey="d" axisLine={false} tickLine={false} tick={{fill: '#a8a29e', fontSize: 12}} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{fill: '#a8a29e', fontSize: 12}} /><Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} /><Area type="monotone" dataKey="v" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorV)" /></AreaChart></ResponsiveContainer></div></div><div className="bg-white p-8 rounded-[2rem] border border-stone-200 shadow-sm h-96 flex flex-col"><h3 className="font-bold text-stone-800 mb-6 text-lg">Farmer Status Distribution</h3><div className="flex-1 relative"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name: 'New', value: farmers.filter(f=>f.status==='New').length}, {name: 'Onboarding', value: farmers.filter(f=>f.status==='Onboarding').length}, {name: 'Active', value: farmers.filter(f=>f.status==='Active').length}, {name: 'Insured', value: farmers.filter(f=>f.status==='Insured').length}]} innerRadius={80} outerRadius={110} paddingAngle={5} dataKey="value" cornerRadius={10}><Cell fill="#cbd5e1" /><Cell fill="#f59e0b" /><Cell fill="#3b82f6" /><Cell fill="#10b981" /></Pie><Tooltip contentStyle={{borderRadius: '12px'}} /></PieChart></ResponsiveContainer><div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="text-center"><span className="block text-3xl font-extrabold text-stone-800">{farmers.length}</span><span className="text-xs text-stone-400 uppercase font-bold">Total</span></div></div></div><div className="flex justify-center gap-6 text-xs font-bold text-stone-500 mt-2"><span className="flex items-center gap-2"><div className="w-2 h-2 bg-slate-400 rounded-full"></div> New</span><span className="flex items-center gap-2"><div className="w-2 h-2 bg-amber-500 rounded-full"></div> Onboarding</span><span className="flex items-center gap-2"><div className="w-2 h-2 bg-blue-500 rounded-full"></div> Active</span><span className="flex items-center gap-2"><div className="w-2 h-2 bg-emerald-500 rounded-full"></div> Insured</span></div></div></div>
        </div>
    )

    const SettingsModule = () => (
        <div className="max-w-3xl mx-auto space-y-8 animate-in slide-in-from-right-4 duration-500"><div><h2 className="text-3xl font-bold text-stone-800 tracking-tight">System Settings</h2><p className="text-stone-500 mt-1">Configure agents, automations and integrations</p></div><div className="bg-white p-8 rounded-[2rem] border border-stone-200 shadow-sm space-y-8"><div><h3 className="font-bold text-lg mb-4 text-stone-800">Agent Configuration</h3><div className="grid grid-cols-2 gap-6"><div><label className="block text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">Agent Name</label><input type="text" defaultValue="LIMA" className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all" /></div><div><label className="block text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">Default Language</label><div className="relative"><select className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all appearance-none"><option>Swahili</option><option>English</option><option>Sheng</option></select><ChevronRight className="absolute right-3 top-3.5 w-4 h-4 text-stone-400 rotate-90 pointer-events-none" /></div></div></div></div></div></div>
    );

    // --- MAIN RENDER ---

    return (
        <div className="flex h-screen bg-stone-50 font-sans text-stone-900 overflow-hidden relative">
            
            {/* FARMER DETAIL SLIDE-OVER (ENHANCED CRM VIEW) */}
            {selectedFarmer && (
                <div className="absolute inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in">
                    <div className="w-full max-w-xl bg-white h-full shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col">
                        <div className="p-8 pb-0">
                             <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-stone-800">Farmer CRM</h2>
                                <button onClick={() => setSelectedFarmer(null)} className="p-2 bg-stone-100 hover:bg-stone-200 rounded-full transition-colors"><X className="w-6 h-6 text-stone-500"/></button>
                            </div>
                            
                            <div className="flex items-center gap-6 mb-8">
                                <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold text-white shadow-lg ${selectedFarmer.status === 'Insured' ? 'bg-emerald-500' : 'bg-stone-400'}`}>
                                    {selectedFarmer.name[0]}
                                </div>
                                <div>
                                    <h3 className="text-2xl font-bold text-stone-900">{selectedFarmer.name}</h3>
                                    <p className="text-stone-500 font-mono text-sm">{selectedFarmer.phone}</p>
                                    <div className="flex gap-2 mt-2">
                                        <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                                            selectedFarmer.status === 'Insured' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                                        }`}>{selectedFarmer.status}</span>
                                        <span className="px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-stone-100 text-stone-500">{selectedFarmer.location.county}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex border-b border-stone-200">
                                <button onClick={() => setFarmerTab('profile')} className={`px-6 py-3 text-sm font-bold border-b-2 transition-all ${farmerTab === 'profile' ? 'border-emerald-500 text-emerald-700' : 'border-transparent text-stone-400 hover:text-stone-600'}`}>Profile</button>
                                <button onClick={() => setFarmerTab('history')} className={`px-6 py-3 text-sm font-bold border-b-2 transition-all ${farmerTab === 'history' ? 'border-emerald-500 text-emerald-700' : 'border-transparent text-stone-400 hover:text-stone-600'}`}>Call History</button>
                                <button onClick={() => setFarmerTab('policies')} className={`px-6 py-3 text-sm font-bold border-b-2 transition-all ${farmerTab === 'policies' ? 'border-emerald-500 text-emerald-700' : 'border-transparent text-stone-400 hover:text-stone-600'}`}>Policies</button>
                            </div>
                        </div>

                        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                            {farmerTab === 'profile' && (
                                <div className="space-y-6 animate-in fade-in">
                                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                                        <h4 className="font-bold text-xs text-stone-400 uppercase tracking-wider mb-4">Farm Details</h4>
                                        <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                                            <div><p className="text-xs text-stone-400 mb-1">Sub-County</p><p className="font-bold text-stone-800">{selectedFarmer.location.sub_county}</p></div>
                                            <div><p className="text-xs text-stone-400 mb-1">Size</p><p className="font-bold text-stone-800">{selectedFarmer.farm_details?.size} Acres</p></div>
                                            <div><p className="text-xs text-stone-400 mb-1">Main Crop</p><p className="font-bold text-stone-800 capitalize">{selectedFarmer.farm_details?.primary_crop}</p></div>
                                            <div>
                                                <p className="text-xs text-stone-400 mb-1">Preferred Language (Voice Agent)</p>
                                                <div className="relative group">
                                                    <select 
                                                        value={selectedFarmer.language} 
                                                        onChange={(e) => {
                                                            const newLang = e.target.value as Language;
                                                            // Optimistic UI Update
                                                            const updatedFarmer = {...selectedFarmer, language: newLang};
                                                            setSelectedFarmer(updatedFarmer);
                                                            db.farmers.update(selectedFarmer.id, { language: newLang });
                                                        }}
                                                        className="font-bold text-stone-800 uppercase bg-transparent border-b border-stone-300 focus:border-emerald-500 outline-none pb-1 pr-6 appearance-none cursor-pointer"
                                                    >
                                                        {['en', 'sw', 'sheng', 'ki', 'luo', 'luy', 'kal', 'kam'].map(l => (
                                                            <option key={l} value={l}>{l.toUpperCase()}</option>
                                                        ))}
                                                    </select>
                                                    <Edit className="w-3 h-3 text-stone-400 absolute right-0 top-1 pointer-events-none" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* KYC Section if available */}
                                    {selectedFarmer.kyc_details && (
                                        <div className="bg-stone-50 p-6 rounded-2xl border border-stone-200">
                                            <h4 className="font-bold text-xs text-stone-400 uppercase tracking-wider mb-4 flex items-center"><Shield className="w-3 h-3 mr-1"/> KYC Details</h4>
                                            <div className="grid grid-cols-2 gap-y-4 text-sm">
                                                <div><p className="text-xs text-stone-500">National ID</p><p className="font-bold">{selectedFarmer.kyc_details.id_number || 'N/A'}</p></div>
                                                <div><p className="text-xs text-stone-500">Age</p><p className="font-bold">{selectedFarmer.kyc_details.age || 'N/A'} Years</p></div>
                                                <div className="col-span-2 border-t border-stone-200 pt-2 mt-2">
                                                    <p className="text-xs text-stone-500">Beneficiary</p>
                                                    <p className="font-bold">{selectedFarmer.kyc_details.beneficiary_name} ({selectedFarmer.kyc_details.beneficiary_relationship})</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100 relative overflow-hidden">
                                        <h4 className="font-bold text-xs text-orange-700 uppercase tracking-wider mb-3">Risk Assessment</h4>
                                        <div className="flex items-end gap-2">
                                            <p className="text-4xl font-extrabold text-orange-900">{selectedFarmer.risk_profile?.score}</p>
                                            <span className="text-sm font-bold text-orange-600 mb-1.5">/ 100</span>
                                        </div>
                                        <p className="text-sm text-orange-800 mt-2 font-medium">{selectedFarmer.risk_profile?.description}</p>
                                    </div>

                                    <button 
                                        onClick={() => handleCallFarmer(selectedFarmer.phone, {
                                            name: selectedFarmer.name,
                                            topic: 'Detailed Check-in',
                                            details: `Full profile review. Farm: ${selectedFarmer.farm_details?.size} acres ${selectedFarmer.farm_details?.primary_crop}.`,
                                            openingLine: `Hello ${selectedFarmer.name}, calling to review your full farm profile.`
                                        })}
                                        className="w-full bg-emerald-600 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-emerald-700 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                                    >
                                        <PhoneCall className="w-5 h-5" /> Call Now
                                    </button>
                                </div>
                            )}

                            {farmerTab === 'history' && (
                                <div className="space-y-4 animate-in fade-in">
                                    {calls.filter(c => c.farmer_id === selectedFarmer.id || c.farmer_phone === selectedFarmer.phone).length === 0 ? (
                                        <div className="text-center py-10 text-stone-400">No calls recorded.</div>
                                    ) : (
                                        calls.filter(c => c.farmer_id === selectedFarmer.id || c.farmer_phone === selectedFarmer.phone).map((c, i) => (
                                            <div key={i} className="bg-stone-50 p-4 rounded-xl border border-stone-100">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${c.direction === 'INBOUND' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>{c.direction}</span>
                                                        <span className="text-xs text-stone-400 ml-2">{new Date(c.timestamp).toLocaleString()}</span>
                                                    </div>
                                                    <span className="font-mono text-xs font-bold text-stone-600">{Math.floor(c.duration_seconds/60)}:{String(c.duration_seconds%60).padStart(2,'0')}</span>
                                                </div>
                                                <p className="text-sm font-medium text-stone-800 mb-1 capitalize">{c.purpose}</p>
                                                <p className="text-xs text-stone-500 italic bg-white p-2 rounded border border-stone-100 mb-3">"{c.summary || 'No summary available.'}"</p>
                                                
                                                {/* Q&A Transcript */}
                                                {c.interaction_logs && c.interaction_logs.length > 0 && (
                                                    <div className="mt-2 space-y-2 border-t border-stone-200 pt-2">
                                                        {c.interaction_logs.map((log, lIdx) => (
                                                            <div key={lIdx} className="text-xs">
                                                                <p className="font-bold text-stone-700">Q: {log.question}</p>
                                                                <p className="text-stone-500 pl-2">A: {log.answer}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}

                            {farmerTab === 'policies' && (
                                <div className="space-y-4 animate-in fade-in">
                                    {policies.filter(p => p.farmer_id === selectedFarmer.id).length === 0 ? (
                                        <div className="text-center py-10">
                                            <p className="text-stone-400 mb-4">No policies found.</p>
                                            <button 
                                                onClick={() => handleCallFarmer(selectedFarmer.phone, {
                                                    name: selectedFarmer.name,
                                                    topic: 'Sales Pitch',
                                                    details: 'Farmer has no insurance.',
                                                    openingLine: `Hello ${selectedFarmer.name}, I noticed you don't have crop insurance yet.`
                                                })}
                                                className="text-emerald-600 text-sm font-bold hover:underline"
                                            >
                                                Call to Sell Insurance
                                            </button>
                                        </div>
                                    ) : (
                                        policies.filter(p => p.farmer_id === selectedFarmer.id).map((p, i) => (
                                            <div key={i} className="bg-stone-50 p-5 rounded-2xl border border-stone-200">
                                                <div className="flex justify-between items-center mb-4">
                                                    <span className="font-mono text-xs font-bold bg-white px-2 py-1 rounded border border-stone-100">{p.quote_reference}</span>
                                                    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${p.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>{p.status.replace('_', ' ')}</span>
                                                </div>
                                                <div className="flex justify-between items-end">
                                                    <div>
                                                        <p className="text-xs text-stone-400 uppercase font-bold">Cover</p>
                                                        <p className="text-xl font-bold text-stone-800">KES {p.coverageAmount.toLocaleString()}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs text-stone-400 uppercase font-bold">Premium</p>
                                                        <p className="text-sm font-bold text-stone-600">KES {p.premium.toLocaleString()}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* POLICY DETAIL SLIDE-OVER */}
            {selectedPolicy && (
                <div className="absolute inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in">
                    <div className="w-full max-w-lg bg-white h-full shadow-2xl p-8 overflow-y-auto animate-in slide-in-from-right duration-300">
                        {/* ... Policy Detail Content ... */}
                        <div className="flex justify-between items-center mb-8">
                            <h2 className="text-2xl font-bold text-stone-800">Policy Details</h2>
                            <button onClick={() => setSelectedPolicy(null)} className="p-2 bg-stone-100 hover:bg-stone-200 rounded-full transition-colors"><X className="w-6 h-6 text-stone-500"/></button>
                        </div>
                         <div className="bg-stone-900 text-white p-8 rounded-[2rem] mb-8 relative overflow-hidden shadow-xl">
                             <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <p className="text-[10px] text-stone-400 uppercase font-bold tracking-widest mb-1">Reference</p>
                                        <h3 className="text-xl font-mono font-bold tracking-tight">{selectedPolicy.quote_reference}</h3>
                                    </div>
                                    <Shield className="w-8 h-8 text-emerald-400" />
                                </div>
                                <div className="flex justify-between items-end pt-4 border-t border-white/10">
                                    <div>
                                        <p className="text-xs text-stone-400 mb-1">Coverage Amount</p>
                                        <p className="text-3xl font-bold text-emerald-400">KES {(selectedPolicy.coverageAmount/1000).toFixed(0)}k</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-stone-400 mb-1">Premium</p>
                                        <p className="text-xl font-bold">KES {(selectedPolicy.premium/1000).toFixed(1)}k</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* ... Actions ... */}
                         <div className="grid grid-cols-2 gap-4">
                            {selectedPolicy.status !== 'ACTIVE' && (
                                <button 
                                    onClick={() => { 
                                        db.policies.updateStatus(selectedPolicy.quote_reference, 'ACTIVE'); 
                                        setSelectedPolicy({...selectedPolicy, status: 'ACTIVE'}); 
                                    }} 
                                    className="flex-1 bg-emerald-600 text-white font-bold py-4 rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all active:scale-[0.98]"
                                >
                                    {selectedPolicy.status === 'PENDING_PAYMENT' ? 'Mark Paid & Activate' : 'Approve Policy'}
                                </button>
                            )}
                             <button 
                                onClick={() => handleCallFarmer(getFarmerById(selectedPolicy.farmer_id)?.phone || '', {
                                    name: selectedPolicy.farmer_name,
                                    topic: 'Policy Review',
                                    details: `Discussing policy ${selectedPolicy.quote_reference}.`,
                                    openingLine: `Hello ${selectedPolicy.farmer_name}, calling regarding your ${selectedPolicy.crop} insurance policy.`
                                })} 
                                className={`flex-1 bg-stone-100 text-stone-800 font-bold py-4 rounded-xl hover:bg-stone-200 flex items-center justify-center gap-2 transition-all ${selectedPolicy.status === 'ACTIVE' ? 'col-span-2' : ''}`}
                            >
                                <PhoneCall className="w-5 h-5"/> Contact Farmer
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* CALL OVERLAY - FLOATING PHONE ON DESKTOP */}
            {activeOutboundNumber && (
                <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-300 p-4">
                    {/* Back Button (Desktop: Top Left of overlay, Mobile: Fixed Top Left) */}
                    <div className="absolute top-6 left-6 z-[150]">
                        <button onClick={() => setActiveOutboundNumber(null)} className="bg-white/10 text-white px-5 py-2.5 rounded-full text-sm font-bold flex items-center hover:bg-white/20 border border-white/20 transition-colors backdrop-blur-md">
                            <ArrowUpRight className="w-4 h-4 mr-2 rotate-180" /> Back to Dashboard
                        </button>
                    </div>
                    
                    {/* Floating Phone Container */}
                    <div className="w-full h-full md:max-w-[380px] md:w-full md:h-[85vh] md:max-h-[820px] md:rounded-[3.5rem] md:border-[14px] md:border-stone-900 md:shadow-[0_0_0_2px_#333,0_50px_100px_-20px_rgba(0,0,0,0.7)] overflow-hidden relative bg-black transform transition-all duration-500 animate-in zoom-in-95">
                         {/* Gloss Effect */}
                         <div className="hidden md:block absolute inset-0 rounded-[2.5rem] pointer-events-none ring-1 ring-white/10 z-[200]"></div>
                        <UserPhone startImmediately={true} initialPhone={activeOutboundNumber} outboundContext={outboundContext} onEndCall={() => setActiveOutboundNumber(null)} />
                    </div>
                </div>
            )}

            {/* Sidebar */}
            <div className="w-72 bg-stone-950 text-white flex flex-col shrink-0 border-r border-stone-800">
                <div className="p-8 flex items-center gap-4">
                    <div className="bg-emerald-600 p-2.5 rounded-xl shadow-lg shadow-emerald-900/50"><Sprout className="w-7 h-7 text-white" /></div>
                    <div>
                        <span className="font-bold text-xl tracking-tight block text-white">LIMA Admin</span>
                        <span className="text--[10px] text-stone-500 uppercase tracking-[0.2em] font-bold">Command Center</span>
                    </div>
                </div>
                
                <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto custom-scrollbar">
                    {[
                        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                        { id: 'farmers', label: 'Farmers', icon: Users },
                        { id: 'calls', label: 'Call Logs', icon: Phone },
                        { id: 'insurance', label: 'Insurance', icon: Shield },
                        { id: 'risk', label: 'Risk Alerts', icon: AlertTriangle },
                        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                        { id: 'settings', label: 'Settings', icon: Settings },
                    ].map(item => (
                        <button 
                            key={item.id} 
                            onClick={() => setView(item.id as any)} 
                            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-200 group ${view === item.id ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-bold shadow-xl shadow-emerald-900/20' : 'text-stone-400 hover:bg-stone-900 hover:text-white'}`}
                        >
                            <item.icon className={`w-5 h-5 ${view === item.id ? 'text-white' : 'text-stone-500 group-hover:text-white transition-colors'}`} /> 
                            {item.label}
                            {view === item.id && <ChevronRight className="w-4 h-4 ml-auto opacity-50" />}
                        </button>
                    ))}
                </nav>

                <div className="p-6 border-t border-stone-800">
                    <button onClick={onLogout} className="flex items-center gap-3 text-stone-400 hover:text-red-400 text-sm font-bold w-full px-4 py-3 rounded-xl hover:bg-stone-900 transition-colors">
                        <LogOut className="w-5 h-5" /> Sign Out
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 bg-stone-50/50">
                <div className="flex-1 overflow-y-auto p-10 scroll-smooth">
                    {view === 'dashboard' && <DashboardModule />}
                    {view === 'farmers' && <FarmersModule />}
                    {view === 'calls' && <CallsModule />}
                    {view === 'insurance' && <InsuranceModule />}
                    {view === 'risk' && <RiskModule />}
                    {view === 'analytics' && <AnalyticsModule />}
                    {view === 'settings' && <SettingsModule />}
                </div>
            </div>
        </div>
    );
};
