

import React, { useEffect, useState, useRef } from 'react';
import { ShieldCheck, AlertCircle, FileCheck, Phone, Download, Umbrella, CheckCircle2, AlertTriangle, TrendingDown, Calculator, RefreshCw, Calendar, ArrowRight, Camera, Upload, X, Info, ScanLine, Satellite, Signal, Sprout, Scale, BrainCircuit, Users, Smartphone, Loader2 } from 'lucide-react';
import { InsurancePolicy, UserProfile } from '../types';
import { getInsurancePolicy, submitGroundTruth } from '../services/climateService';

interface InsurancePortalProps {
    userProfile: UserProfile;
}

const InsurancePortal: React.FC<InsurancePortalProps> = ({ userProfile }) => {
    const [policy, setPolicy] = useState<InsurancePolicy | null>(null);
    const [loading, setLoading] = useState(true);
    
    // Verification State
    const [verifyModalOpen, setVerifyModalOpen] = useState(false);
    const [verifyType, setVerifyType] = useState<'Rainfall' | 'Vegetation'>('Rainfall');
    const [verifyValue, setVerifyValue] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [proofImage, setProofImage] = useState<string | null>(null);

    // Payment State
    const [isPaying, setIsPaying] = useState(false);

    useEffect(() => {
        setLoading(true);
        getInsurancePolicy(userProfile).then(p => {
            setPolicy(p);
            setLoading(false);
        });
    }, [userProfile]);

    const handleVerificationSubmit = async () => {
        if (!verifyValue || !proofImage) return;
        setIsVerifying(true);
        
        await submitGroundTruth(verifyType, verifyValue, proofImage);
        
        setIsVerifying(false);
        setVerifyModalOpen(false);
        setVerifyValue('');
        setProofImage(null);
        
        // Optimistic UI update to show "Retraining" effect
        if (policy) {
            const updatedTriggers = policy.triggers.map(t => {
                if (t.type.includes(verifyType === 'Rainfall' ? 'Rain' : 'Vegetation')) {
                    return { ...t, groundTruthValue: verifyValue };
                }
                return t;
            });
            setPolicy({
                ...policy,
                triggers: updatedTriggers,
                localConfidence: Math.min(100, policy.localConfidence + 15),
                basisRiskScore: Math.min(100, policy.basisRiskScore + 5),
                fairnessScore: Math.min(100, policy.fairnessScore + 2),
                modelVersion: `${policy.modelVersion.split(' ')[0]} (Retraining...)`
            });
            
            // Simulate "Retrained" state after a delay
            setTimeout(() => {
                 setPolicy(prev => prev ? ({...prev, modelVersion: `v${(parseFloat(prev.modelVersion.substring(1)) + 0.1).toFixed(1)} (Coop-Updated)` }) : null);
            }, 3000);
        }
    };

    const handlePayment = () => {
        setIsPaying(true);
        // Simulate payment processing
        setTimeout(() => {
            setIsPaying(false);
            if(policy) {
                setPolicy({...policy, status: 'ACTIVE'});
            }
        }, 2000);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setProofImage(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-10 space-y-4">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-stone-200 rounded-full"></div>
                    <div className="w-16 h-16 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
                </div>
                <p className="text-stone-500 text-sm animate-pulse font-medium">Syncing Satellite Data...</p>
            </div>
        );
    }

    if (!policy) return <div className="p-8 text-center text-stone-500">Insurance data unavailable.</div>;

    return (
        <div className="flex flex-col h-full bg-transparent pb-32 md:pb-10">
            {/* Header */}
            <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md px-6 py-4 md:py-6 shadow-sm border-b border-white/40 dark:border-white/5 sticky top-0 z-20">
                <div className="max-w-4xl mx-auto flex justify-between items-center">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-stone-900 dark:text-white flex items-center">
                            <ShieldCheck className="mr-3 text-emerald-600" /> Auto-Parametric
                        </h2>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="flex items-center text-[10px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                <Satellite className="w-3 h-3 mr-1" /> Active Monitoring
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="p-4 md:p-8 max-w-4xl mx-auto w-full space-y-6">
                
                {/* 1. Status Dashboard */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Main Policy Card */}
                    <div className="md:col-span-2 relative overflow-hidden bg-stone-900 dark:bg-black rounded-[2rem] p-6 text-white shadow-xl flex flex-col justify-between min-h-[220px]">
                        <div className="absolute top-0 right-0 p-32 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                        
                        <div className="flex justify-between items-start relative z-10">
                            <div>
                                <p className="text-stone-400 text-xs uppercase font-bold tracking-wider mb-1">Coverage Status</p>
                                <div className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border items-center gap-2 ${
                                    policy.status === 'ACTIVE' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 
                                    policy.status === 'CLAIM_PROCESSING' ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' :
                                    'bg-red-500/20 border-red-500/50 text-red-400'
                                }`}>
                                    <div className={`w-2 h-2 rounded-full ${policy.status === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></div>
                                    {policy.status.replace('_', ' ')}
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-stone-400 text-[10px] block mb-0.5">Coverage</span>
                                <span className="text-xl font-mono font-bold">KES {(policy.coverageAmount/1000).toFixed(0)}k</span>
                            </div>
                        </div>

                        {policy.status === 'PENDING_PAYMENT' ? (
                            <div className="relative z-10 mt-6 bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20">
                                <p className="text-sm font-bold mb-3 flex items-center"><Smartphone className="w-4 h-4 mr-2" /> Pending Premium: KES {policy.premium.toLocaleString()}</p>
                                <button 
                                    onClick={handlePayment}
                                    disabled={isPaying}
                                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded-lg flex items-center justify-center transition-colors"
                                >
                                    {isPaying ? <><Loader2 className="w-4 h-4 animate-spin mr-2"/> Processing M-PESA...</> : "Pay Now to Activate"}
                                </button>
                            </div>
                        ) : (
                            <div className="relative z-10 mt-6">
                                <div className="flex items-end justify-between mb-2">
                                    <div>
                                        <span className="text-stone-400 text-xs block mb-1">Payout Estimation</span>
                                        <span className={`text-3xl font-mono font-bold ${policy.payoutEstimation > 0 ? 'text-emerald-400' : 'text-stone-500'}`}>
                                            KES {(policy.payoutEstimation/1000).toFixed(0)}k
                                        </span>
                                    </div>
                                    {policy.payoutEstimation > 0 && (
                                        <span className="text-emerald-400 text-xs font-bold animate-pulse">Processing...</span>
                                    )}
                                </div>
                                {policy.payoutEstimation > 0 && (
                                    <div className="w-full bg-emerald-900/30 h-1.5 rounded-full overflow-hidden">
                                        <div className="h-full bg-emerald-500 w-2/3 animate-[shimmer_1s_infinite]"></div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Fairness & Model Monitor */}
                    <div className="bg-white dark:bg-stone-800 rounded-[2rem] p-6 shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <Scale className="w-5 h-5 text-purple-600" />
                                <h4 className="font-bold text-stone-800 dark:text-white text-sm">Model Fairness</h4>
                            </div>
                            
                            <div className="space-y-4">
                                <div>
                                    <div className="flex justify-between text-xs font-bold mb-1">
                                        <span className="text-stone-500">Fairness Score</span>
                                        <span className={`text-${policy.fairnessScore > 80 ? 'emerald' : 'orange'}-600`}>{policy.fairnessScore}%</span>
                                    </div>
                                    <div className="w-full bg-stone-100 dark:bg-stone-900 h-1.5 rounded-full overflow-hidden">
                                        <div className="h-full bg-purple-500 rounded-full" style={{width: `${policy.fairnessScore}%`}}></div>
                                    </div>
                                </div>
                                
                                <div className="bg-stone-50 dark:bg-stone-900 p-3 rounded-xl border border-stone-100 dark:border-stone-700">
                                    <div className="flex justify-between items-center text-[10px] text-stone-500 uppercase font-bold mb-1">
                                        <span>Current Version</span>
                                        <BrainCircuit className="w-3 h-3 text-stone-400" />
                                    </div>
                                    <p className="text-xs font-mono font-bold text-stone-700 dark:text-stone-300">{policy.modelVersion}</p>
                                    <p className="text--[10px] text-stone-400 mt-1">Retrained: {policy.lastRetrained}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Parametric Triggers Visualization */}
                <div>
                    <h3 className="font-bold text-lg text-stone-800 dark:text-white mb-4 flex items-center">
                        <ScanLine className="w-5 h-5 mr-2 text-stone-400" /> Automated Triggers
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                        {policy.triggers.map((trigger, idx) => (
                            <div key={idx} className="bg-white dark:bg-stone-800 p-6 rounded-3xl shadow-sm border border-stone-200 dark:border-stone-700 relative overflow-hidden">
                                {trigger.status === 'CRITICAL_PAYOUT' && <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/10 rounded-bl-full"></div>}
                                
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-3 rounded-full ${trigger.type === 'Rainfall' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>
                                            {trigger.type === 'Rainfall' ? <Umbrella className="w-6 h-6" /> : <Sprout className="w-6 h-6" />}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-stone-800 dark:text-white">{trigger.type} Index</h4>
                                            <p className="text-xs text-stone-500">Threshold: <span className="font-mono text-red-500">{trigger.threshold}</span></p>
                                        </div>
                                    </div>
                                    <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                                        trigger.status === 'SAFE' ? 'bg-stone-100 text-stone-500 border-stone-200' : 
                                        trigger.status === 'WARNING' ? 'bg-orange-100 text-orange-600 border-orange-200' : 
                                        'bg-emerald-100 text-emerald-600 border-emerald-200'
                                    }`}>
                                        {trigger.status.replace('_', ' ')}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {/* Comparative Bar Chart */}
                                    <div className="relative pt-6 pb-2">
                                        {/* Threshold Marker */}
                                        <div className="absolute top-0 bottom-0 w-0.5 bg-red-400 border-l border-dashed border-red-500 left-[70%] z-10 opacity-60">
                                            <span className="absolute -top-1 right-1 text-[9px] font-bold text-red-500 uppercase tracking-tight">Payout Line</span>
                                        </div>

                                        {/* Satellite Bar */}
                                        <div className="mb-4">
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className="font-bold text-stone-500 flex items-center"><Satellite className="w-3 h-3 mr-1"/> Satellite</span>
                                                <span className="font-mono font-bold text-stone-700 dark:text-stone-300">{trigger.currentValue}</span>
                                            </div>
                                            <div className="w-full bg-stone-100 dark:bg-stone-900 h-2 rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full rounded-full ${trigger.type === 'Rainfall' ? 'bg-blue-500' : 'bg-green-500'}`} 
                                                    style={{width: `${Math.min(100, (parseFloat(trigger.currentValue) / parseFloat(trigger.threshold.replace(/[^0-9.]/g, ''))) * 70)}%`}}
                                                ></div>
                                            </div>
                                        </div>

                                        {/* Ground Truth Section */}
                                        {trigger.groundTruthValue ? (
                                            <div className="bg-emerald-50 dark:bg-emerald-900/10 p-3 rounded-xl border border-emerald-100 dark:border-emerald-800/30 flex justify-between items-center">
                                                <div>
                                                    <span className="text-[10px] uppercase font-bold text-emerald-600 flex items-center mb-0.5"><Users className="w-3 h-3 mr-1" /> Cooperative Verified</span>
                                                    <span className="font-mono text-sm font-bold text-emerald-800 dark:text-emerald-400">{trigger.groundTruthValue}</span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-[10px] text-stone-400 block">Basis Risk</span>
                                                    <span className="text-xs font-bold text-emerald-600">Reduced (-5%)</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between mt-4">
                                                <p className="text-xs text-stone-400 italic">Discrepancy in data?</p>
                                                <button 
                                                    onClick={() => { setVerifyType(trigger.type === 'Rainfall' ? 'Rainfall' : 'Vegetation'); setVerifyModalOpen(true); }}
                                                    className="text-xs text-purple-600 font-bold hover:text-purple-700 bg-purple-50 dark:bg-purple-900/20 px-3 py-1.5 rounded-lg border border-purple-100 dark:border-purple-800"
                                                >
                                                    + Contribute Ground Truth
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 3. Claims History */}
                <div>
                     <h3 className="font-bold text-lg text-stone-800 dark:text-white mb-4 flex items-center">
                        <Calendar className="w-5 h-5 mr-2 text-stone-400" /> Recent Payouts
                    </h3>
                    <div className="bg-white dark:bg-stone-800 rounded-2xl p-6 shadow-sm border border-stone-200 dark:border-stone-700">
                        {policy.claimsHistory.length === 0 ? (
                            <div className="text-center py-6">
                                <p className="text-stone-400 text-sm">No payouts triggered yet this season.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {policy.claimsHistory.map((claim, i) => (
                                    <div key={i} className="flex justify-between items-center border-b border-stone-100 dark:border-stone-700 pb-3 last:border-0 last:pb-0">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center"><CheckCircle2 className="w-4 h-4 text-emerald-600" /></div>
                                            <div>
                                                <p className="font-bold text-sm text-stone-800 dark:text-white">{claim.trigger} Trigger</p>
                                                <p className="text-xs text-stone-500">{claim.date}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-emerald-600">KES {claim.amount.toLocaleString()}</p>
                                            <span className="text-[10px] text-stone-400 uppercase">{claim.status}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

            </div>

            {/* Verification Modal */}
            {verifyModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white dark:bg-stone-900 rounded-[2rem] p-6 w-full max-w-md shadow-2xl relative">
                        <button onClick={() => setVerifyModalOpen(false)} className="absolute top-4 right-4 text-stone-400"><X className="w-6 h-6" /></button>
                        
                        <div className="flex items-center gap-3 mb-2">
                             <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-full"><BrainCircuit className="w-5 h-5 text-purple-600" /></div>
                             <h3 className="text-xl font-bold text-stone-900 dark:text-white">Train the Model</h3>
                        </div>
                        <p className="text-sm text-stone-500 mb-6 leading-relaxed">
                            Your data helps the cooperative reduce basis risk for everyone. Upload verified field data to trigger local model retraining.
                        </p>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500 mb-1 block">Data Type</label>
                                <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
                                    <button onClick={() => setVerifyType('Rainfall')} className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${verifyType === 'Rainfall' ? 'bg-white dark:bg-stone-700 shadow text-emerald-600' : 'text-stone-500'}`}>Rainfall</button>
                                    <button onClick={() => setVerifyType('Vegetation')} className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${verifyType === 'Vegetation' ? 'bg-white dark:bg-stone-700 shadow text-emerald-600' : 'text-stone-500'}`}>Vegetation</button>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500 mb-1 block">Observed Value</label>
                                <input 
                                    type="text" 
                                    value={verifyValue}
                                    onChange={(e) => setVerifyValue(e.target.value)}
                                    placeholder={verifyType === 'Rainfall' ? "e.g. 10mm" : "e.g. Wilting / Green"}
                                    className="w-full p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 dark:text-white font-medium"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold uppercase text-stone-500 mb-1 block">Evidence (Photo)</label>
                                <div className="border-2 border-dashed border-stone-300 dark:border-stone-700 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 transition-colors bg-stone-50 dark:bg-stone-800 relative overflow-hidden group">
                                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileUpload} accept="image/*" />
                                    {proofImage ? (
                                        <img src={proofImage} alt="Proof" className="absolute inset-0 w-full h-full object-cover" />
                                    ) : (
                                        <>
                                            <Camera className="w-8 h-8 text-stone-400 mb-2 group-hover:scale-110 transition-transform" />
                                            <p className="text-xs text-stone-400 font-bold">Tap to take photo</p>
                                        </>
                                    )}
                                </div>
                            </div>

                            <button 
                                onClick={handleVerificationSubmit}
                                disabled={isVerifying || !verifyValue || !proofImage}
                                className="w-full bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                            >
                                {isVerifying ? 'Uploading to Training Set...' : 'Submit & Retrain'}
                                {!isVerifying && <ArrowRight className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InsurancePortal;
