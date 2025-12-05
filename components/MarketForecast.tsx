import React, { useState, useEffect, useRef } from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { generateMarketForecast, generateMarketComparison, findIndustrialBuyers, generateTransportQuote, findTransporters } from '../services/geminiService';
import { MarketAnalysis, CropType, MarketComparisonItem, Language, IndustrialBuyer, TransportQuote, Transporter } from '../types';
import { Send, ShoppingBag, Users, Factory, Truck, MapPin, Calculator, Phone, Mic } from 'lucide-react';

interface MarketForecastProps {
    defaultLocation: string;
    language: Language;
    showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
    onStartNegotiation: () => void;
}

const MarketForecast: React.FC<MarketForecastProps> = ({ defaultLocation, language, showToast, onStartNegotiation }) => {
  const [activeTab, setActiveTab] = useState<'forecast' | 'compare' | 'sell' | 'negotiate' | 'buyers' | 'transport'>('forecast');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<MarketAnalysis | null>(null);
  const [comparisonData, setComparisonData] = useState<MarketComparisonItem[]>([]);
  
  const [selectedCrop, setSelectedCrop] = useState<CropType>(CropType.MAIZE);
  const [location, setLocation] = useState<string>(defaultLocation || "Nakuru");

  // Negotiation Voice State
  const [voiceNeg, setVoiceNeg] = useState(false);

  // Buyers State
  const [buyers, setBuyers] = useState<IndustrialBuyer[]>([]);

  // Transport State
  const [transportFrom, setTransportFrom] = useState(defaultLocation || '');
  const [transportTo, setTransportTo] = useState('');
  const [transportQty, setTransportQty] = useState('');
  const [transportQuote, setTransportQuote] = useState<TransportQuote | null>(null);
  const [transporters, setTransporters] = useState<Transporter[]>([]);
  const [loadingTransport, setLoadingTransport] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
        if (activeTab === 'forecast') {
            setLoading(true);
            try {
                const result = await generateMarketForecast(selectedCrop, location, language);
                setData(result);
            } catch (e) { console.error(e); } finally { setLoading(false); }
        } else if (activeTab === 'buyers') {
            setLoading(true);
            try {
                const result = await findIndustrialBuyers(selectedCrop, location);
                setBuyers(result);
            } catch (e) { console.error(e); } finally { setLoading(false); }
        } else if (activeTab === 'transport') {
             if (transporters.length === 0) {
                 const res = await findTransporters(location);
                 setTransporters(res);
             }
        }
    };
    fetchData();
  }, [activeTab, selectedCrop, language, location, transporters.length]); // Added dependencies

  const chartData = data?.data.map(d => ({
      ...d,
      range: d.minPrice && d.maxPrice ? [d.minPrice, d.maxPrice] : null,
      price: d.price 
  }));

  const handleGetTransportQuote = async () => {
      setLoadingTransport(true);
      const res = await generateTransportQuote(transportFrom, transportTo, transportQty);
      setTransportQuote(res);
      setLoadingTransport(false);
  };

  return (
    <div className="flex flex-col h-full bg-transparent pb-32 md:pb-10 relative">
      <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md p-4 shadow-sm sticky top-0 z-20 border-b border-white/40 dark:border-white/10">
        <div className="max-w-5xl mx-auto w-full">
            <div className="flex flex-col md:flex-row gap-4 mb-4">
                 <div className="flex-1">
                     <select value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value as CropType)} className="w-full mt-1 p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 font-bold text-stone-800 dark:text-white">
                        {Object.values(CropType).map((crop) => <option key={crop} value={crop}>{crop}</option>)}
                    </select>
                 </div>
                 <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-xl self-end overflow-x-auto">
                    {[
                        {id: 'forecast', label: 'Price'}, {id: 'buyers', label: 'Bulk Buyers'}, 
                        {id: 'transport', label: 'Transport'}, {id: 'negotiate', label: 'Coach'}
                    ].map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap ${activeTab === tab.id ? 'bg-white dark:bg-stone-600 shadow text-emerald-800 dark:text-emerald-300' : 'text-stone-500'}`}>{tab.label}</button>
                    ))}
                 </div>
            </div>
        </div>
      </div>

      <div className="p-4 md:p-8 flex-1 max-w-5xl mx-auto w-full space-y-6">
        {loading ? <div className="text-center p-10"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mx-auto"></div></div> : 
        activeTab === 'forecast' && data ? (
          <div className="space-y-6">
            <div className="bg-white dark:bg-stone-800 rounded-[2rem] p-6 shadow-lg border border-stone-100 dark:border-stone-700 flex flex-col items-center text-center">
                 <span className="text-stone-500 dark:text-stone-400 font-bold uppercase text-xs tracking-widest">Market Price (Per KG)</span>
                 <div className="flex items-baseline mt-2"><span className="text-5xl font-extrabold text-stone-900 dark:text-white">{data.currentPrice}</span><span className="text-xl text-stone-500 ml-1">KES</span></div>
                 <p className="text-stone-500 dark:text-stone-400 text-sm mt-4 max-w-md">{data.reasoning}</p>
            </div>
            <div className="bg-white dark:bg-stone-800 rounded-[2rem] p-6 shadow-sm border border-stone-100 dark:border-stone-700 h-[300px] w-full">
                 {/* Parent div must have defined height for ResponsiveContainer */}
                 <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                    <XAxis dataKey="month" tick={{fontSize: 10}} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip />
                    <Area type="monotone" dataKey="range" fill="#dcfce7" stroke="none" fillOpacity={0.5} />
                    <Line type="monotone" dataKey="price" stroke="#059669" strokeWidth={3} dot={{r:4}} />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
          </div>
        ) : activeTab === 'buyers' ? (
             <div className="space-y-6">
                 <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-[2rem] border border-blue-100 dark:border-blue-800">
                     <h3 className="font-bold text-blue-900 dark:text-blue-200 text-lg mb-2">Industrial Off-Takers</h3>
                     <p className="text-sm text-blue-700 dark:text-blue-300">Verified companies buying {selectedCrop}.</p>
                 </div>
                 {buyers.length === 0 ? <div className="text-center p-8 text-stone-500">No specific buyers found.</div> : (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {buyers.map((buyer, idx) => (
                             <div key={idx} className="bg-white dark:bg-stone-800 p-6 rounded-2xl border border-stone-200 dark:border-stone-700 shadow-sm">
                                 <h4 className="font-bold text-lg text-stone-800 dark:text-white">{buyer.name}</h4>
                                 <span className="text-xs font-bold uppercase bg-stone-100 dark:bg-stone-700 text-stone-500 px-2 py-0.5 rounded">{buyer.type}</span>
                                 <div className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-300">
                                     <p><strong>Loc:</strong> {buyer.location}</p>
                                     <p><strong>Req:</strong> {buyer.requirements}</p>
                                 </div>
                             </div>
                         ))}
                     </div>
                 )}
             </div>
        ) : activeTab === 'transport' ? (
            <div className="space-y-6">
                 <div className="bg-white dark:bg-stone-800 p-6 rounded-[2rem] border border-stone-200 dark:border-stone-700 shadow-sm">
                    <h3 className="font-bold text-lg text-stone-800 dark:text-white mb-4 flex items-center"><Calculator className="w-5 h-5 mr-2 text-orange-600" /> Fair Price Estimator</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <input value={transportFrom} onChange={e=>setTransportFrom(e.target.value)} placeholder="From" className="w-full p-3 rounded-xl border bg-stone-50 dark:bg-stone-900 dark:text-white" />
                        <input value={transportTo} onChange={e=>setTransportTo(e.target.value)} placeholder="To" className="w-full p-3 rounded-xl border bg-stone-50 dark:bg-stone-900 dark:text-white" />
                        <input value={transportQty} onChange={e=>setTransportQty(e.target.value)} placeholder="Qty (Bags)" className="w-full p-3 rounded-xl border bg-stone-50 dark:bg-stone-900 dark:text-white" />
                    </div>
                    <button onClick={handleGetTransportQuote} className="w-full bg-orange-600 text-white font-bold py-3 rounded-xl">{loadingTransport ? "Calculating..." : "Get Quote"}</button>
                    {transportQuote && (
                        <div className="mt-6 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl border border-orange-100 dark:border-orange-800">
                             <div className="flex justify-between font-bold text-lg"><span className="text-stone-800 dark:text-white">Fair Price</span><span className="text-orange-600">{transportQuote.priceRange}</span></div>
                             <p className="text-xs text-stone-500 mt-2">{transportQuote.reasoning}</p>
                        </div>
                    )}
                 </div>
            </div>
        ) : activeTab === 'negotiate' ? (
            <div className="text-center p-10">
                <div className="w-32 h-32 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6"><Users className="w-16 h-16 text-purple-600" /></div>
                <h3 className="text-2xl font-bold mb-2">Negotiation Coach</h3>
                <p className="text-stone-500 mb-8">Practice selling your {selectedCrop} to a strict broker.</p>
                <button 
                    onClick={onStartNegotiation}
                    className="bg-purple-600 text-white px-8 py-4 rounded-full font-bold shadow-xl flex items-center justify-center mx-auto hover:bg-purple-700 transition-transform hover:scale-105"
                >
                    <Phone className="w-5 h-5 mr-3" /> Start Voice Roleplay
                </button>
            </div>
        ) : null}
      </div>
    </div>
  );
};

export default MarketForecast;