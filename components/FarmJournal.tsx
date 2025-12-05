

import React, { useState } from 'react';
import { Calendar, Droplets, Bug, Sprout, Leaf, Plus, Clock, FileText, Trash2, CalendarDays, Loader2, X, CheckSquare, Sun, Cloud, CloudRain, ArrowRight, Play } from 'lucide-react';
import { FarmActivity, Language, Reminder, CropType } from '../types';
import { generateCropCalendar } from '../services/geminiService';
import { t } from '../utils/translations';

interface FarmJournalProps {
    activities: FarmActivity[];
    reminders: Reminder[];
    onAddActivity: (activity: FarmActivity) => void;
    onDeleteActivity: (id: string) => void;
    onAddReminders: (reminders: Reminder[]) => void;
    onToggleReminder: (id: string) => void;
    language: Language;
    showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const FarmJournal: React.FC<FarmJournalProps> = ({ activities = [], reminders = [], onAddActivity, onDeleteActivity, onAddReminders, onToggleReminder, language, showToast }) => {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isPlannerOpen, setIsPlannerOpen] = useState(false);
    const [viewDate, setViewDate] = useState(new Date());

    // Form State (Manual Entry)
    const [type, setType] = useState<FarmActivity['type']>('Scouting');
    const [details, setDetails] = useState('');
    const [quantity, setQuantity] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState('');

    // Planner Wizard State
    const [plannerStep, setPlannerStep] = useState(1);
    const [plannerCrop, setPlannerCrop] = useState<string>('Maize');
    const [plannerDate, setPlannerDate] = useState(new Date().toISOString().split('T')[0]);
    const [generatingSchedule, setGeneratingSchedule] = useState(false);
    const [generatedTasks, setGeneratedTasks] = useState<Partial<Reminder>[]>([]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newActivity: FarmActivity = {
            id: Date.now().toString(),
            type,
            details,
            quantity: quantity || undefined,
            date,
            notes: notes || undefined
        };
        onAddActivity(newActivity);
        setIsFormOpen(false);
        setDetails(''); setQuantity(''); setNotes('');
        showToast(t('save_entry', language), "success");
    };

    const handleGenerateSchedule = async () => {
        setGeneratingSchedule(true);
        try {
            const tasks = await generateCropCalendar(plannerCrop, plannerDate, "Kenya", language);
            if (tasks && tasks.length > 0) {
                setGeneratedTasks(tasks);
                setPlannerStep(2); // Move to review step
            } else {
                showToast("Could not generate schedule.", "error");
            }
        } catch (e) {
            console.error(e);
            showToast("Failed to connect to AI.", "error");
        } finally {
            setGeneratingSchedule(false);
        }
    };

    const saveSchedule = () => {
        if (onAddReminders && generatedTasks.length > 0) {
             const newReminders: Reminder[] = generatedTasks.map((t: any) => ({
                id: Date.now().toString() + Math.random().toString(),
                text: t.text,
                date: t.date,
                time: t.time || '08:00',
                type: 'Task',
                completed: false,
                color: t.color || 'blue'
            }));
            onAddReminders(newReminders);
            showToast(`Added ${newReminders.length} tasks to your calendar.`, "success");
            
            // Reset Planner
            setIsPlannerOpen(false);
            setPlannerStep(1);
            setGeneratedTasks([]);
        }
    };

    const getTypeIcon = (type: FarmActivity['type']) => {
        switch(type) {
            case 'Pesticide': return <Bug className="w-4 h-4 text-red-500" />;
            case 'Fertilizer': return <Sprout className="w-4 h-4 text-amber-500" />;
            case 'Irrigation': return <Droplets className="w-4 h-4 text-blue-500" />;
            case 'Planting': return <Leaf className="w-4 h-4 text-emerald-500" />;
            case 'Scouting': return <Clock className="w-4 h-4 text-purple-500" />;
            default: return <FileText className="w-4 h-4 text-stone-500" />;
        }
    };

    const getColorClass = (color?: string) => {
        switch(color) {
            case 'emerald': return 'bg-emerald-500';
            case 'amber': return 'bg-amber-500';
            case 'red': return 'bg-red-500';
            case 'yellow': return 'bg-yellow-500';
            case 'purple': return 'bg-purple-500';
            default: return 'bg-blue-500';
        }
    }

    // Calendar Helper
    const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const getFirstDay = (year: number, month: number) => new Date(year, month, 1).getDay();

    const renderCalendar = () => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const daysInMonth = getDaysInMonth(year, month);
        const firstDay = getFirstDay(year, month);
        const days = [];

        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-24 bg-stone-50 dark:bg-stone-900 border border-stone-100 dark:border-stone-800"></div>);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayReminders = (reminders || []).filter(r => r.date === dateStr);
            const isToday = new Date().toISOString().split('T')[0] === dateStr;

            days.push(
                <div key={day} className={`h-24 p-2 border border-stone-100 dark:border-stone-800 relative group overflow-hidden transition-colors ${isToday ? 'bg-emerald-50/50 dark:bg-emerald-900/10' : 'bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700'}`}>
                    <div className="flex justify-between items-start">
                        <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${isToday ? 'bg-emerald-600 text-white shadow-lg' : 'text-stone-500'}`}>{day}</span>
                        {dayReminders.length > 0 && <span className="text-[10px] font-bold text-stone-300">{dayReminders.length} Tasks</span>}
                    </div>

                    <div className="mt-2 space-y-1 overflow-y-auto max-h-[50px] custom-scrollbar">
                        {dayReminders.map(r => (
                            <div key={r.id} onClick={() => onToggleReminder(r.id)} className={`flex items-center gap-1.5 cursor-pointer p-1 rounded transition-opacity ${r.completed ? 'opacity-40' : 'opacity-100'}`}>
                                <div className={`w-2 h-2 rounded-full ${getColorClass(r.color)}`}></div>
                                <div className="truncate text-[10px] text-stone-600 dark:text-stone-300 font-medium leading-none">
                                    <span className="opacity-70 mr-1">{r.time}</span>
                                    <span className={r.completed ? 'line-through' : ''}>{r.text}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    {/* Add Button on Hover */}
                    <button 
                        onClick={() => { setDate(dateStr); setIsFormOpen(true); }}
                        className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 bg-emerald-100 text-emerald-600 rounded p-1 transition-opacity"
                    >
                        <Plus className="w-3 h-3" />
                    </button>
                </div>
            );
        }
        return days;
    };

    return (
        <div className="flex flex-col bg-transparent pb-32 md:pb-10 min-h-full">
            <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md p-4 md:p-6 shadow-sm sticky top-0 z-20 border-b border-white/40 dark:border-white/10 transition-colors">
                <div className="max-w-5xl mx-auto flex justify-between items-center">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-stone-900 dark:text-stone-100 flex items-center">
                            <Calendar className="mr-3 text-emerald-600" /> 
                            {t('journal_title', language)}
                        </h2>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => setIsPlannerOpen(true)} className="bg-purple-600 text-white px-4 py-2.5 rounded-xl font-bold shadow-lg shadow-purple-200 dark:shadow-none flex items-center hover:bg-purple-700 text-sm transition-all active:scale-95">
                            <CalendarDays className="w-4 h-4 mr-2" /> {t('plan_season', language)}
                        </button>
                    </div>
                </div>
            </div>

            <div className="p-4 md:p-8 max-w-5xl mx-auto w-full space-y-6 flex-1">
                
                {/* Visual Calendar */}
                <div className="bg-white dark:bg-stone-800 rounded-[2rem] shadow-sm border border-stone-200 dark:border-stone-700 overflow-hidden">
                    <div className="p-6 bg-stone-50 dark:bg-stone-900 flex justify-between items-center border-b border-stone-200 dark:border-stone-700">
                        <h3 className="font-bold text-2xl text-stone-800 dark:text-white">{viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                        <div className="flex bg-white dark:bg-stone-800 rounded-lg p-1 border border-stone-200 dark:border-stone-700">
                             <button onClick={() => setViewDate(new Date(viewDate.setMonth(viewDate.getMonth() - 1)))} className="px-4 py-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-md font-bold text-stone-600 dark:text-stone-300">←</button>
                             <div className="w-px bg-stone-200 dark:bg-stone-700 mx-1"></div>
                             <button onClick={() => setViewDate(new Date(viewDate.setMonth(viewDate.getMonth() + 1)))} className="px-4 py-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-md font-bold text-stone-600 dark:text-stone-300">→</button>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 text-center bg-stone-100/50 dark:bg-stone-900/50 border-b border-stone-200 dark:border-stone-700 text-xs font-bold text-stone-400 uppercase tracking-widest py-3">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d}>{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7">
                        {renderCalendar()}
                    </div>
                </div>

                {/* AI Planner Modal Wizard */}
                {isPlannerOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-md animate-in fade-in">
                        <div className="bg-white dark:bg-stone-800 rounded-[2.5rem] shadow-2xl w-full max-w-lg p-8 border border-white/50 dark:border-stone-700 relative overflow-hidden">
                            {/* Decorative Blob */}
                            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>

                            <button onClick={() => {setIsPlannerOpen(false); setPlannerStep(1); setGeneratedTasks([]);}} className="absolute top-6 right-6 p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-full transition-colors"><X className="w-5 h-5 text-stone-400" /></button>
                            
                            <div className="mb-6">
                                <h3 className="font-bold text-2xl text-stone-900 dark:text-white flex items-center">
                                    <CalendarDays className="w-8 h-8 mr-3 text-purple-600" /> 
                                    {plannerStep === 1 ? "Season Planner" : "Review Schedule"}
                                </h3>
                                <p className="text-stone-500 dark:text-stone-400 mt-2">
                                    {plannerStep === 1 ? "Let AI organize your entire farming season." : "Here is your custom plan. Adjust if needed."}
                                </p>
                            </div>

                            {plannerStep === 1 ? (
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2 tracking-wide">What are you planting?</label>
                                        <select value={plannerCrop} onChange={(e) => setPlannerCrop(e.target.value)} className="w-full border p-4 rounded-xl bg-stone-50 dark:bg-stone-900 outline-none dark:text-stone-200 font-medium text-lg focus:ring-2 focus:ring-purple-500 transition-all">
                                            {Object.values(CropType).map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2 tracking-wide">When did/will you plant?</label>
                                        <input type="date" value={plannerDate} onChange={(e) => setPlannerDate(e.target.value)} className="w-full border p-4 rounded-xl bg-stone-50 dark:bg-stone-900 outline-none dark:text-stone-200 font-medium text-lg focus:ring-2 focus:ring-purple-500 transition-all"/>
                                    </div>
                                    
                                    <div className="pt-4">
                                        <button onClick={handleGenerateSchedule} disabled={generatingSchedule} className="w-full bg-purple-600 text-white font-bold py-4 rounded-xl hover:bg-purple-700 shadow-xl shadow-purple-200 dark:shadow-none flex items-center justify-center transition-all active:scale-[0.98]">
                                            {generatingSchedule ? <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Planning Season...</> : <><Play className="w-5 h-5 mr-2 fill-current" /> Generate Schedule</>}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="bg-stone-50 dark:bg-stone-900 rounded-2xl p-4 space-y-3 max-h-[40vh] overflow-y-auto custom-scrollbar border border-stone-200 dark:border-stone-700">
                                        {generatedTasks.map((task, idx) => (
                                            <div key={idx} className="flex gap-4 items-center bg-white dark:bg-stone-800 p-3 rounded-xl border border-stone-100 dark:border-stone-700 shadow-sm">
                                                <div className={`w-3 h-3 rounded-full shrink-0 ${getColorClass(task.color)}`}></div>
                                                <div className="flex-1">
                                                    <p className="font-bold text-sm text-stone-800 dark:text-white">{task.text}</p>
                                                    <p className="text-xs text-stone-400 mt-1 flex gap-2">
                                                        <span>{task.date}</span> • <span>{task.time}</span>
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="pt-2 flex gap-3">
                                        <button onClick={() => setPlannerStep(1)} className="flex-1 bg-stone-100 text-stone-600 font-bold py-3 rounded-xl hover:bg-stone-200">Back</button>
                                        <button onClick={saveSchedule} className="flex-[2] bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 shadow-lg flex items-center justify-center">
                                            <CheckSquare className="w-5 h-5 mr-2" /> Save to Calendar
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Manual Entry Form */}
                {isFormOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in zoom-in-95">
                        <div className="bg-white dark:bg-stone-800 rounded-[2.5rem] shadow-2xl w-full max-w-lg p-8 relative">
                            <button onClick={() => setIsFormOpen(false)} className="absolute top-6 right-6 text-stone-400 hover:text-stone-600"><X className="w-5 h-5"/></button>
                            <h3 className="font-bold text-2xl mb-6 text-stone-800 dark:text-white">Quick Entry</h3>
                            
                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-xs font-bold text-stone-500 uppercase mb-1">Type</label><select value={type} onChange={(e) => setType(e.target.value as any)} className="w-full border p-3 rounded-xl bg-stone-50 dark:bg-stone-900 dark:text-white outline-none"><option>Scouting</option><option>Pesticide</option><option>Fertilizer</option><option>Irrigation</option><option>Planting</option><option>Harvesting</option></select></div>
                                    <div><label className="text-xs font-bold text-stone-500 uppercase mb-1">Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full border p-3 rounded-xl bg-stone-50 dark:bg-stone-900 dark:text-white outline-none" /></div>
                                </div>
                                <div><label className="text-xs font-bold text-stone-500 uppercase mb-1">Details</label><input type="text" value={details} onChange={(e) => setDetails(e.target.value)} className="w-full border p-3 rounded-xl bg-stone-50 dark:bg-stone-900 dark:text-white outline-none placeholder:text-stone-300" placeholder="e.g. Sprayed for aphids" required /></div>
                                <div className="flex gap-3 pt-4">
                                    <button type="submit" className="flex-1 bg-emerald-600 text-white font-bold py-3.5 rounded-xl hover:bg-emerald-700 shadow-lg">Save Record</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FarmJournal;