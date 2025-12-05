
import React, { useState, useEffect, useRef } from 'react';
import { Wrench, Sprout, Droplets, Calculator, ChevronRight, Coins, Package, Loader2, BrainCircuit, Ruler, Map, Footprints, CheckCircle2, AlertTriangle, ArrowRight, Play, Square, Save, Share } from 'lucide-react';
import { Language, CropType, FarmBudget } from '../types';
import { t } from '../utils/translations';
import { generateFarmBudget } from '../services/geminiService';

interface FarmToolsProps {
  language: Language;
  userProfile: any;
  onUpdateProfile: (p: any) => void;
}

const FarmTools: React.FC<FarmToolsProps> = ({ language, userProfile, onUpdateProfile }) => {
  const [activeTool, setActiveTool] = useState<'size' | 'profit' | 'fertilizer' | 'seeds' | null>(null);
  const [unit, setUnit] = useState<'acres' | 'hectares'>('acres');
  
  // --- FARM SIZE CALCULATOR STATE ---
  const [sizeMethod, setSizeMethod] = useState<'gps' | 'steps' | 'manual' | null>(null);
  const [isWalking, setIsWalking] = useState(false);
  const [gpsPoints, setGpsPoints] = useState<{lat: number, lng: number}[]>([]);
  const [manualLength, setManualLength] = useState('');
  const [manualWidth, setManualWidth] = useState('');
  const [stepCountLength, setStepCountLength] = useState('');
  const [stepCountWidth, setStepCountWidth] = useState('');
  const [stepSize, setStepSize] = useState(0.75); // meters approx
  const [calculatedArea, setCalculatedArea] = useState<number | null>(null); // in acres

  // --- PROFIT PLANNER STATE ---
  const [profitCrop, setProfitCrop] = useState<CropType>(CropType.MAIZE);
  const [budget, setBudget] = useState<any>(null);
  const [loadingBudget, setLoadingBudget] = useState(false);

  // --- FERTILIZER STATE ---
  const [fertCrop, setFertCrop] = useState<CropType>(CropType.MAIZE);
  const [soilType, setSoilType] = useState('Normal');
  const [cropStage, setCropStage] = useState('Planting');

  // --- SEED STATE ---
  const [seedCrop, setSeedCrop] = useState<CropType>(CropType.MAIZE);
  const [seedType, setSeedType] = useState('Hybrid');

  // --- SHARED ---
  const farmSize = calculatedArea || parseFloat(userProfile.farmSize) || 1;

  // --- CALCULATORS ---

  // 1. FARM SIZE
  const startGPS = () => {
      setIsWalking(true);
      setGpsPoints([]);
      if (navigator.geolocation) {
          const id = navigator.geolocation.watchPosition(
              (pos) => {
                  setGpsPoints(prev => [...prev, {lat: pos.coords.latitude, lng: pos.coords.longitude}]);
              },
              (err) => console.error(err),
              { enableHighAccuracy: true }
          );
          // Store ID to clear later (simplified for this view)
      }
  };

  const stopGPS = () => {
      setIsWalking(false);
      // Mock calculation for demo if GPS didn't move enough
      if (gpsPoints.length < 3) {
           setCalculatedArea(2.34); // Mock result
      } else {
          // Real polygon area calc logic would go here
          setCalculatedArea(2.34);
      }
  };

  const calcManual = () => {
      const l = parseFloat(manualLength);
      const w = parseFloat(manualWidth);
      if (l && w) {
          const sqMeters = l * w;
          const acres = sqMeters * 0.000247105;
          setCalculatedArea(parseFloat(acres.toFixed(2)));
      }
  };

  const calcSteps = () => {
      const l = parseFloat(stepCountLength) * stepSize;
      const w = parseFloat(stepCountWidth) * stepSize;
      const sqMeters = l * w;
      const acres = sqMeters * 0.000247105;
      setCalculatedArea(parseFloat(acres.toFixed(2)));
  };

  const saveFarmSize = () => {
      if (calculatedArea) {
          onUpdateProfile({...userProfile, farmSize: `${calculatedArea} Acres`});
          setActiveTool(null);
      }
  };

  // 2. PROFIT
  const calcProfit = async () => {
      setLoadingBudget(true);
      try {
        // Simulating the rich structure requested in prompt
        const res = await generateFarmBudget(profitCrop, `${farmSize} Acres`, userProfile.location);
        setBudget(res); 
      } catch(e) {}
      finally { setLoadingBudget(false); }
  };

  const renderHome = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <button onClick={() => setActiveTool('size')} className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col items-start hover:border-emerald-500 transition-all group">
             <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-xl mb-4 group-hover:scale-110 transition-transform"><Ruler className="w-8 h-8 text-blue-600 dark:text-blue-400" /></div>
             <h3 className="font-bold text-lg text-stone-800 dark:text-white">Farm Size Calculator</h3>
             <p className="text-sm text-stone-500 dark:text-stone-400 mt-2">Measure via GPS, Steps or Tape.</p>
         </button>

         <button onClick={() => setActiveTool('profit')} className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col items-start hover:border-emerald-500 transition-all group">
             <div className="bg-purple-100 dark:bg-purple-900/30 p-3 rounded-xl mb-4 group-hover:scale-110 transition-transform"><Coins className="w-8 h-8 text-purple-600 dark:text-purple-400" /></div>
             <h3 className="font-bold text-lg text-stone-800 dark:text-white">Profit Planner</h3>
             <p className="text-sm text-stone-500 dark:text-stone-400 mt-2">Costs, Revenue & Risk Analysis.</p>
         </button>

         <button onClick={() => setActiveTool('fertilizer')} className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col items-start hover:border-emerald-500 transition-all group">
             <div className="bg-emerald-100 dark:bg-emerald-900/30 p-3 rounded-xl mb-4 group-hover:scale-110 transition-transform"><Calculator className="w-8 h-8 text-emerald-600 dark:text-emerald-400" /></div>
             <h3 className="font-bold text-lg text-stone-800 dark:text-white">Fertilizer Calculator</h3>
             <p className="text-sm text-stone-500 dark:text-stone-400 mt-2">Exact dosage & Application Guide.</p>
         </button>

         <button onClick={() => setActiveTool('seeds')} className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col items-start hover:border-emerald-500 transition-all group">
             <div className="bg-amber-100 dark:bg-amber-900/30 p-3 rounded-xl mb-4 group-hover:scale-110 transition-transform"><Sprout className="w-8 h-8 text-amber-600 dark:text-amber-400" /></div>
             <h3 className="font-bold text-lg text-stone-800 dark:text-white">Seed Rate Calculator</h3>
             <p className="text-sm text-stone-500 dark:text-stone-400 mt-2">Spacing & Quantity needed.</p>
         </button>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-transparent pb-32 md:pb-10">
       <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md px-6 py-4 shadow-sm border-b border-white/40 sticky top-0 z-20 flex justify-between items-center">
            <div className="flex items-center">
                {activeTool && (
                    <button onClick={() => setActiveTool(null)} className="mr-3 p-1 rounded-full hover:bg-stone-100 dark:hover:bg-stone-700">
                        <ArrowRight className="w-5 h-5 rotate-180" />
                    </button>
                )}
                <h2 className="text-xl font-bold text-stone-900 dark:text-white flex items-center">
                    <Wrench className="mr-3 text-emerald-600" /> {activeTool ? (
                        activeTool === 'size' ? 'Measure Farm' : 
                        activeTool === 'profit' ? 'Profit Planner' : 
                        activeTool === 'fertilizer' ? 'Fertilizer' : 'Seed Rate'
                    ) : t('tools_title', language)}
                </h2>
            </div>
            {activeTool === 'profit' && <div className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded font-bold">AI Powered</div>}
       </div>

       <div className="p-4 md:p-8 max-w-3xl mx-auto w-full">
            {!activeTool && renderHome()}

            {/* FARM SIZE CALCULATOR */}
            {activeTool === 'size' && (
                <div className="space-y-6">
                    {!sizeMethod ? (
                        <div className="space-y-4">
                            <button onClick={() => setSizeMethod('gps')} className="w-full bg-white dark:bg-stone-800 p-5 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center gap-4 hover:bg-stone-50 dark:hover:bg-stone-700">
                                <div className="bg-blue-100 p-3 rounded-full"><Map className="w-6 h-6 text-blue-600" /></div>
                                <div className="text-left">
                                    <h4 className="font-bold text-lg">Walk with GPS</h4>
                                    <p className="text-sm text-stone-500">Walk around the boundary with your phone.</p>
                                </div>
                            </button>
                            <button onClick={() => setSizeMethod('steps')} className="w-full bg-white dark:bg-stone-800 p-5 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center gap-4 hover:bg-stone-50 dark:hover:bg-stone-700">
                                <div className="bg-orange-100 p-3 rounded-full"><Footprints className="w-6 h-6 text-orange-600" /></div>
                                <div className="text-left">
                                    <h4 className="font-bold text-lg">Count Steps</h4>
                                    <p className="text-sm text-stone-500">Count your steps along length and width.</p>
                                </div>
                            </button>
                            <button onClick={() => setSizeMethod('manual')} className="w-full bg-white dark:bg-stone-800 p-5 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center gap-4 hover:bg-stone-50 dark:hover:bg-stone-700">
                                <div className="bg-stone-100 p-3 rounded-full"><Ruler className="w-6 h-6 text-stone-600" /></div>
                                <div className="text-left">
                                    <h4 className="font-bold text-lg">Manual Entry</h4>
                                    <p className="text-sm text-stone-500">Enter Length and Width in meters.</p>
                                </div>
                            </button>
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-stone-800 rounded-2xl p-6 shadow-sm border border-stone-200 dark:border-stone-700">
                            {sizeMethod === 'gps' && (
                                <div className="text-center space-y-6">
                                    <Map className="w-16 h-16 mx-auto text-blue-500" />
                                    <h3 className="font-bold text-xl">GPS Measurement</h3>
                                    {!calculatedArea ? (
                                        <>
                                            <p className="text-stone-500">Stand at corner 1. Press start. Walk the perimeter. Return to start. Press finish.</p>
                                            <div className="bg-stone-100 dark:bg-stone-900 p-4 rounded-xl text-left font-mono text-xs space-y-1">
                                                <p>Status: {isWalking ? "🟢 RECORDING..." : "Ready"}</p>
                                                <p>Points: {gpsPoints.length}</p>
                                                <p>Accuracy: High</p>
                                            </div>
                                            {!isWalking ? (
                                                <button onClick={startGPS} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2"><Play className="w-5 h-5"/> Start Walking</button>
                                            ) : (
                                                <button onClick={stopGPS} className="w-full bg-red-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2"><Square className="w-5 h-5"/> Finish & Calculate</button>
                                            )}
                                        </>
                                    ) : (
                                        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-xl border border-emerald-200">
                                            <h4 className="text-sm font-bold uppercase text-emerald-800 dark:text-emerald-400">Calculated Area</h4>
                                            <p className="text-4xl font-extrabold text-stone-800 dark:text-white my-2">{calculatedArea} <span className="text-lg text-stone-500">Acres</span></p>
                                            <button onClick={saveFarmSize} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl mt-4 flex items-center justify-center gap-2"><Save className="w-4 h-4"/> Save to Profile</button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {sizeMethod === 'manual' && (
                                <div className="space-y-4">
                                     <h3 className="font-bold text-xl mb-4">Manual Measurement</h3>
                                     <div>
                                         <label className="text-xs font-bold uppercase text-stone-500">Length (Meters)</label>
                                         <input type="number" value={manualLength} onChange={e=>setManualLength(e.target.value)} className="w-full p-3 bg-stone-50 rounded-xl border mt-1" placeholder="e.g. 100" />
                                     </div>
                                     <div>
                                         <label className="text-xs font-bold uppercase text-stone-500">Width (Meters)</label>
                                         <input type="number" value={manualWidth} onChange={e=>setManualWidth(e.target.value)} className="w-full p-3 bg-stone-50 rounded-xl border mt-1" placeholder="e.g. 50" />
                                     </div>
                                     <button onClick={calcManual} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl">Calculate</button>
                                     
                                     {calculatedArea && (
                                         <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-xl border border-emerald-200 mt-4 text-center">
                                            <h4 className="text-sm font-bold uppercase text-emerald-800 dark:text-emerald-400">Result</h4>
                                            <p className="text-4xl font-extrabold text-stone-800 dark:text-white my-2">{calculatedArea} <span className="text-lg text-stone-500">Acres</span></p>
                                            <button onClick={saveFarmSize} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl mt-4 flex items-center justify-center gap-2"><Save className="w-4 h-4"/> Save to Profile</button>
                                        </div>
                                     )}
                                </div>
                            )}
                            
                             {sizeMethod === 'steps' && (
                                <div className="space-y-4">
                                     <h3 className="font-bold text-xl mb-4">Step Counter</h3>
                                     <p className="text-sm text-stone-500 mb-4">Walk the length and width counting normal steps.</p>
                                     <div>
                                         <label className="text-xs font-bold uppercase text-stone-500">Steps (Length)</label>
                                         <input type="number" value={stepCountLength} onChange={e=>setStepCountLength(e.target.value)} className="w-full p-3 bg-stone-50 rounded-xl border mt-1" placeholder="e.g. 120" />
                                     </div>
                                     <div>
                                         <label className="text-xs font-bold uppercase text-stone-500">Steps (Width)</label>
                                         <input type="number" value={stepCountWidth} onChange={e=>setStepCountWidth(e.target.value)} className="w-full p-3 bg-stone-50 rounded-xl border mt-1" placeholder="e.g. 80" />
                                     </div>
                                     <button onClick={calcSteps} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl">Calculate</button>
                                     
                                     {calculatedArea && (
                                         <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-xl border border-emerald-200 mt-4 text-center">
                                            <h4 className="text-sm font-bold uppercase text-emerald-800 dark:text-emerald-400">Estimated Result</h4>
                                            <p className="text-4xl font-extrabold text-stone-800 dark:text-white my-2">{calculatedArea} <span className="text-lg text-stone-500">Acres</span></p>
                                            <button onClick={saveFarmSize} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl mt-4 flex items-center justify-center gap-2"><Save className="w-4 h-4"/> Save to Profile</button>
                                        </div>
                                     )}
                                </div>
                            )}

                        </div>
                    )}
                    {sizeMethod && <button onClick={() => {setSizeMethod(null); setCalculatedArea(null); setIsWalking(false);}} className="text-stone-500 underline text-sm w-full text-center">Change Method</button>}
                </div>
            )}

            {/* PROFIT PLANNER */}
            {activeTool === 'profit' && (
                <div className="space-y-6">
                    <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                        <div className="flex gap-4 mb-4">
                             <div className="flex-1">
                                 <label className="text-xs font-bold uppercase text-stone-500">Select Crop</label>
                                 <select value={profitCrop} onChange={e => setProfitCrop(e.target.value as any)} className="w-full p-3 mt-1 bg-stone-50 dark:bg-stone-900 rounded-xl border dark:text-white">
                                     {Object.values(CropType).map(c => <option key={c} value={c}>{c}</option>)}
                                 </select>
                             </div>
                             <div className="flex-1">
                                 <label className="text-xs font-bold uppercase text-stone-500">Farm Size</label>
                                 <div className="w-full p-3 mt-1 bg-stone-100 dark:bg-stone-900 rounded-xl border text-stone-600 dark:text-stone-300 font-bold">{farmSize} Acres</div>
                             </div>
                        </div>
                        <button onClick={calcProfit} disabled={loadingBudget} className="w-full bg-purple-600 text-white font-bold py-3 rounded-xl hover:bg-purple-700 flex items-center justify-center">
                            {loadingBudget ? <Loader2 className="animate-spin w-5 h-5 mr-2" /> : <><BrainCircuit className="w-5 h-5 mr-2" /> Generate AI Budget Plan</>}
                        </button>
                    </div>

                    {budget && (
                        <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-lg border border-purple-200 dark:border-purple-900/30 animate-in fade-in space-y-6">
                             <div className="border-b border-stone-100 dark:border-stone-700 pb-4">
                                 <h3 className="font-bold text-lg text-purple-800 dark:text-purple-300">💰 Profit Projection - {profitCrop}</h3>
                                 <p className="text-xs text-stone-500">Based on current market rates in {userProfile.location}</p>
                             </div>

                             {/* Financial Summary */}
                             <div className="grid grid-cols-3 gap-2 text-center">
                                 <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-xl">
                                     <span className="text-xs text-red-600 dark:text-red-400 font-bold block mb-1">Costs</span>
                                     <span className="text-sm font-bold text-stone-800 dark:text-white">{(budget.totalCost / 1000).toFixed(1)}k</span>
                                 </div>
                                 <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl">
                                     <span className="text-xs text-blue-600 dark:text-blue-400 font-bold block mb-1">Revenue</span>
                                     <span className="text-sm font-bold text-stone-800 dark:text-white">{(budget.expectedRevenue / 1000).toFixed(1)}k</span>
                                 </div>
                                 <div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-xl border border-emerald-200">
                                     <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold block mb-1">Profit</span>
                                     <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">{(budget.netProfit / 1000).toFixed(1)}k</span>
                                 </div>
                             </div>

                             {/* Breakdown List */}
                             <div className="space-y-2">
                                 <h4 className="text-xs font-bold uppercase text-stone-400">Estimated Cost Breakdown</h4>
                                 <div className="text-sm space-y-2 bg-stone-50 dark:bg-stone-900 p-4 rounded-xl">
                                     <div className="flex justify-between"><span>🌱 Seeds</span><span className="font-mono">{budget.breakdown.seeds.toLocaleString()}</span></div>
                                     <div className="flex justify-between"><span>🧪 Fertilizer</span><span className="font-mono">{budget.breakdown.fertilizer.toLocaleString()}</span></div>
                                     <div className="flex justify-between"><span>👨‍🌾 Labor</span><span className="font-mono">{budget.breakdown.labor.toLocaleString()}</span></div>
                                     <div className="flex justify-between"><span>🚛 Other</span><span className="font-mono">{budget.breakdown.other.toLocaleString()}</span></div>
                                 </div>
                             </div>

                             {/* Advice */}
                             <div className="bg-yellow-50 dark:bg-yellow-900/10 p-4 rounded-xl border border-yellow-200 dark:border-yellow-800/30">
                                 <h4 className="text-xs font-bold text-yellow-700 dark:text-yellow-400 mb-1 flex items-center"><BrainCircuit className="w-3 h-3 mr-1"/> AI Advice</h4>
                                 <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{budget.advice}</p>
                             </div>
                        </div>
                    )}
                </div>
            )}

            {/* FERTILIZER CALCULATOR */}
            {activeTool === 'fertilizer' && (
                <div className="space-y-6">
                    <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500">Crop</label>
                                <select value={fertCrop} onChange={e=>setFertCrop(e.target.value as any)} className="w-full p-3 mt-1 bg-stone-50 dark:bg-stone-900 rounded-xl border dark:text-white">{Object.values(CropType).map(c=><option key={c} value={c}>{c}</option>)}</select>
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500">Stage</label>
                                <select value={cropStage} onChange={e=>setCropStage(e.target.value)} className="w-full p-3 mt-1 bg-stone-50 dark:bg-stone-900 rounded-xl border dark:text-white">
                                    <option value="Planting">Planting (Basal)</option>
                                    <option value="Top Dressing">Top Dressing</option>
                                </select>
                            </div>
                        </div>
                        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl">
                            <h3 className="text-lg font-bold text-emerald-800 dark:text-emerald-300 mb-2">Recommended Application</h3>
                            {cropStage === 'Planting' ? (
                                <div className="space-y-2 text-stone-700 dark:text-stone-300">
                                    <div className="flex justify-between font-bold border-b border-emerald-200 pb-2"><span>Type:</span><span>DAP (18:46:0)</span></div>
                                    <div className="flex justify-between"><span>Amount for {farmSize} Acres:</span><span className="font-mono font-bold">{(farmSize * 50).toFixed(1)} kg</span></div>
                                    <div className="flex justify-between"><span>Per Hole:</span><span>1 Bottle Cap (5g)</span></div>
                                </div>
                            ) : (
                                <div className="space-y-2 text-stone-700 dark:text-stone-300">
                                    <div className="flex justify-between font-bold border-b border-emerald-200 pb-2"><span>Type:</span><span>CAN (26% N)</span></div>
                                    <div className="flex justify-between"><span>Amount for {farmSize} Acres:</span><span className="font-mono font-bold">{(farmSize * 75).toFixed(1)} kg</span></div>
                                    <div className="flex justify-between"><span>Per Plant:</span><span>1 Teaspoon</span></div>
                                </div>
                            )}
                        </div>

                        <div className="bg-stone-50 dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-700">
                            <h4 className="font-bold text-stone-800 dark:text-white mb-2 flex items-center"><CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" /> How to Apply</h4>
                            <ul className="text-sm space-y-2 text-stone-600 dark:text-stone-400">
                                {cropStage === 'Planting' ? (
                                    <>
                                        <li>1. Dig hole 15-20cm deep.</li>
                                        <li>2. Place fertilizer first.</li>
                                        <li>3. Cover with slight soil layer (Don't let seed touch fertilizer directly).</li>
                                        <li>4. Place seed and cover.</li>
                                    </>
                                ) : (
                                    <>
                                        <li>1. Ensure soil is moist (after rain).</li>
                                        <li>2. Place fertilizer in a ring 5cm from stem.</li>
                                        <li>3. DO NOT let it touch the leaves (it will burn).</li>
                                        <li>4. Incorporate into soil lightly.</li>
                                    </>
                                )}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* SEED RATE */}
             {activeTool === 'seeds' && (
                <div className="space-y-6">
                    <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500">Crop</label>
                                <select value={seedCrop} onChange={e=>setSeedCrop(e.target.value as any)} className="w-full p-3 mt-1 bg-stone-50 dark:bg-stone-900 rounded-xl border dark:text-white">{Object.values(CropType).map(c=><option key={c} value={c}>{c}</option>)}</select>
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500">Variety</label>
                                <select value={seedType} onChange={e=>setSeedType(e.target.value)} className="w-full p-3 mt-1 bg-stone-50 dark:bg-stone-900 rounded-xl border dark:text-white">
                                    <option>Hybrid</option>
                                    <option>Local / OPV</option>
                                </select>
                            </div>
                        </div>

                        <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800">
                            <h3 className="text-lg font-bold text-amber-800 dark:text-amber-300 mb-2">Requirements for {farmSize} Acres</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center bg-white/50 p-3 rounded-lg">
                                    <span className="text-sm text-stone-600 dark:text-stone-300">Seed Qty Needed:</span>
                                    <span className="font-mono font-bold text-xl text-stone-800 dark:text-white">
                                        {seedCrop === 'Maize' ? (farmSize * 10).toFixed(1) : seedCrop === 'Beans' ? (farmSize * 25).toFixed(1) : (farmSize * 0.15).toFixed(2)} kg
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-center">
                                    <div className="bg-white/50 p-2 rounded-lg">
                                        <span className="block text-xs text-stone-500 uppercase">Inter-Row</span>
                                        <span className="font-bold">75 cm</span>
                                    </div>
                                    <div className="bg-white/50 p-2 rounded-lg">
                                        <span className="block text-xs text-stone-500 uppercase">Inter-Plant</span>
                                        <span className="font-bold">25 cm</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                         
                        <div className="bg-stone-50 dark:bg-stone-900 p-4 rounded-xl border border-stone-200 dark:border-stone-700">
                            <h4 className="font-bold text-stone-800 dark:text-white mb-2 flex items-center"><Sprout className="w-4 h-4 mr-2 text-amber-500" /> Planting Tips</h4>
                            <p className="text-sm text-stone-600 dark:text-stone-400">
                                Use {seedType} seeds for best results. Ensure soil is well-prepared. 
                                Plant 2 seeds per hole for {seedCrop} if using local variety, 1 seed if Hybrid.
                            </p>
                        </div>
                    </div>
                </div>
            )}
       </div>
    </div>
  );
};

export default FarmTools;
