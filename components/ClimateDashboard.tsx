

import React, { useEffect, useState } from 'react';
import { CloudRain, Sun, Thermometer, AlertTriangle, ArrowUpRight, Droplets, Leaf, Info, Map, ChevronRight, FileText, ArrowLeft, BarChart3, Wind, ThumbsUp, ThumbsDown } from 'lucide-react';
import { ClimateRiskData } from '../types';
import { getClimateRiskData } from '../services/climateService';

interface ClimateDashboardProps {
    location: string;
}

const ClimateDashboard: React.FC<ClimateDashboardProps> = ({ location }) => {
    const [data, setData] = useState<ClimateRiskData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        getClimateRiskData(location).then(res => {
            setData(res);
            setLoading(false);
        });
    }, [location]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-10 space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
                <p className="text-stone-500 text-sm animate-pulse">Scanning satellites...</p>
            </div>
        );
    }

    if (!data) return <div className="p-8 text-center text-stone-500">Climate data unavailable.</div>;

    const isGoodCondition = data.score < 50;

    return (
        <div className="flex flex-col h-full bg-transparent pb-32 md:pb-10">
            {/* Header */}
            <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md px-6 py-4 md:py-6 shadow-sm border-b border-white/40 dark:border-white/5 sticky top-0 z-20">
                <div className="max-w-5xl mx-auto flex justify-between items-center">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-stone-900 dark:text-white flex items-center">
                            <CloudRain className="mr-3 text-emerald-600" /> Farm Weather
                        </h2>
                        <p className="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-1">Real-time guide for {location}.</p>
                    </div>
                </div>
            </div>

            <div className="p-4 md:p-8 max-w-5xl mx-auto w-full space-y-6">
                
                {/* 1. Main Action Card (Can I work today?) */}
                <div className={`rounded-[2.5rem] p-8 shadow-xl text-white relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 ${isGoodCondition ? 'bg-gradient-to-br from-emerald-500 to-green-600' : 'bg-gradient-to-br from-red-500 to-orange-600'}`}>
                    {/* Background Pattern */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                    
                    <div className="relative z-10 text-center md:text-left">
                        <div className="inline-flex items-center bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
                            {isGoodCondition ? "Optimal Conditions" : "Risk Alert"}
                        </div>
                        <h3 className="text-3xl md:text-4xl font-extrabold mb-2 leading-tight">
                            {isGoodCondition ? "Safe to Plant & Spray" : "Caution Recommended"}
                        </h3>
                        <p className="text-white/90 font-medium text-lg max-w-md">
                            {data.recommendations[0].action}
                        </p>
                    </div>

                    <div className="relative z-10 bg-white/20 backdrop-blur-xl p-6 rounded-3xl flex flex-col items-center justify-center min-w-[140px]">
                        {isGoodCondition ? <ThumbsUp className="w-12 h-12 mb-2" /> : <ThumbsDown className="w-12 h-12 mb-2" />}
                        <span className="font-bold text-xl">{data.score}/100</span>
                        <span className="text-xs opacity-80 uppercase">Risk Score</span>
                    </div>
                </div>

                {/* 2. Simplified Forecast Row */}
                <div className="overflow-x-auto pb-4 custom-scrollbar">
                     <div className="flex gap-4 min-w-max">
                         {data.forecast.map((day, idx) => (
                             <div key={idx} className="bg-white dark:bg-stone-800 p-4 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-700 flex flex-col items-center min-w-[100px] hover:scale-105 transition-transform">
                                 <span className="text-xs font-bold text-stone-400 uppercase mb-2">{day.day}</span>
                                 {day.rainProb > 50 ? <CloudRain className="w-8 h-8 text-blue-500 mb-2" /> : <Sun className="w-8 h-8 text-yellow-500 mb-2" />}
                                 <span className="font-bold text-xl text-stone-800 dark:text-white">{day.temp}°</span>
                                 <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded-full">
                                     <Droplets className="w-3 h-3" /> {day.rainProb}%
                                 </div>
                             </div>
                         ))}
                     </div>
                </div>

                {/* 3. Soil & Water Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-blue-50 dark:bg-blue-900/10 p-6 rounded-[2rem] border border-blue-100 dark:border-blue-800/30">
                        <div className="flex items-center gap-3 mb-4">
                             <div className="bg-blue-100 dark:bg-blue-800 p-2 rounded-full"><Droplets className="w-6 h-6 text-blue-600 dark:text-blue-300" /></div>
                             <h4 className="font-bold text-lg text-stone-800 dark:text-white">Soil Moisture</h4>
                        </div>
                        <div className="flex items-end justify-between">
                             <div>
                                 <p className="text-3xl font-extrabold text-blue-600 dark:text-blue-400">{data.factors.soil.moisture}%</p>
                                 <p className="text-sm text-stone-500 font-medium">{data.factors.soil.label}</p>
                             </div>
                             <div className="text-right">
                                 <p className="text-xs font-bold text-stone-400 uppercase mb-1">Status</p>
                                 <div className={`px-3 py-1 rounded-full text-xs font-bold ${data.factors.soil.score < 50 ? 'bg-green-200 text-green-800' : 'bg-orange-200 text-orange-800'}`}>
                                     {data.factors.soil.score < 50 ? "Good" : "Dry"}
                                 </div>
                             </div>
                        </div>
                    </div>

                    <div className="bg-green-50 dark:bg-green-900/10 p-6 rounded-[2rem] border border-green-100 dark:border-green-800/30">
                        <div className="flex items-center gap-3 mb-4">
                             <div className="bg-green-100 dark:bg-green-800 p-2 rounded-full"><Leaf className="w-6 h-6 text-green-600 dark:text-green-300" /></div>
                             <h4 className="font-bold text-lg text-stone-800 dark:text-white">Crop Health</h4>
                        </div>
                        <div className="flex items-end justify-between">
                             <div>
                                 <p className="text-3xl font-extrabold text-green-600 dark:text-green-400">{data.factors.vegetation.label}</p>
                                 <p className="text-sm text-stone-500 font-medium">NDVI Status</p>
                             </div>
                             <div className="text-right">
                                 <p className="text-xs font-bold text-stone-400 uppercase mb-1">Stress</p>
                                 <div className={`px-3 py-1 rounded-full text-xs font-bold ${data.factors.vegetation.score < 50 ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                     {data.factors.vegetation.score < 50 ? "Low" : "High"}
                                 </div>
                             </div>
                        </div>
                    </div>
                </div>

                {/* 4. Actionable Advice List */}
                <div className="bg-white dark:bg-stone-800 rounded-[2rem] p-6 shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="font-bold text-lg mb-4 flex items-center">
                        <Info className="w-5 h-5 mr-2 text-purple-600" /> Smart Recommendations
                    </h3>
                    <div className="space-y-4">
                        {data.recommendations.map(rec => (
                            <div key={rec.id} className="flex gap-4 items-start border-b border-stone-100 dark:border-stone-700 last:border-0 pb-4 last:pb-0">
                                <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                                    rec.priority === 'CRITICAL' ? 'bg-red-500' : 
                                    rec.priority === 'HIGH' ? 'bg-orange-500' : 'bg-emerald-500'
                                }`}></div>
                                <div>
                                    <p className="font-bold text-stone-800 dark:text-white">{rec.action}</p>
                                    <p className="text-sm text-stone-500 mt-1">{rec.reason}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default ClimateDashboard;