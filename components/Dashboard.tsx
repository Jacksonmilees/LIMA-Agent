import React, { useState, useEffect, useMemo } from 'react';
import { CloudRain, MapPin, Plus, ArrowRight, Sprout, Camera, Mic, TrendingUp, Info, Calendar, DollarSign, Wallet, CheckCircle2 } from 'lucide-react';
import { AppView, FarmRecord, ExpenseRecord, Reminder, UserProfile, Language, WeatherInsight } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
    onNavigate: (view: AppView) => void; 
    harvests: FarmRecord[];
    expenses: ExpenseRecord[];
    reminders: Reminder[];
    onAddRecord: () => void;
    onAddExpense: () => void;
    onToggleReminder: (id: string) => void;
    onDeleteReminder: (id: string) => void;
    userProfile: UserProfile;
    language: Language;
    loadingWeather: boolean;
    weather: WeatherInsight | null;
    journalInsight: string | null;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
    onNavigate, 
    onAddRecord, 
    onAddExpense,
    userProfile, 
    language, 
    loadingWeather, 
    weather,
    reminders,
    harvests,
    expenses
}) => {
  const [currentDate, setCurrentDate] = useState<string>('');
  
  useEffect(() => {
     let locale = 'en-KE';
     if (language === 'sw') locale = 'sw-KE';
     setCurrentDate(new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }));
  }, [language]);

  const upcomingTasks = reminders.filter(r => !r.completed).slice(0, 3);

  // Financial Data Processing
  const financialData = useMemo(() => {
      const currentYear = new Date().getFullYear();
      const monthNames = language === 'sw' ? 
        ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'] :
        ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      const data = Array(6).fill(0).map((_, i) => {
          const d = new Date();
          d.setMonth(d.getMonth() - (5 - i));
          return {
              name: monthNames[d.getMonth()],
              monthIndex: d.getMonth(),
              year: d.getFullYear(),
              revenue: 0,
              expense: 0
          };
      });

      harvests.forEach(h => {
          const d = new Date(h.date);
          const item = data.find(p => p.monthIndex === d.getMonth() && p.year === d.getFullYear());
          if (item && h.estimatedValue) item.revenue += h.estimatedValue;
      });

      expenses.forEach(e => {
          const d = new Date(e.date);
          const item = data.find(p => p.monthIndex === d.getMonth() && p.year === d.getFullYear());
          if (item) item.expense += e.amount;
      });

      return data;
  }, [harvests, expenses, language]);

  const totalRevenue = harvests.reduce((acc, curr) => acc + (curr.estimatedValue || 0), 0);
  const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const profit = totalRevenue - totalExpense;

  return (
    <div className="p-4 md:p-8 pb-32 md:pb-10 space-y-6 max-w-5xl mx-auto w-full relative z-10">
      
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-extrabold text-stone-800 dark:text-white truncate">
              Jambo, {userProfile.name.split(' ')[0]}
          </h1>
          <p className="text-stone-500 dark:text-stone-400 text-sm font-medium mt-1 flex items-center">
              <MapPin className="w-3 h-3 mr-1 text-emerald-600 shrink-0" /> 
              <span className="truncate">{userProfile.location}</span>
              <span className="mx-1">•</span> 
              <span className="truncate">{currentDate}</span>
          </p>
        </div>
        <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2 rounded-full shrink-0">
            <Sprout className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
        </div>
      </header>

      {/* Primary Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button onClick={() => onNavigate(AppView.VOICE)} className="group relative overflow-hidden bg-emerald-600 p-6 md:p-8 rounded-[2rem] shadow-xl shadow-emerald-600/20 flex flex-row items-center justify-between hover:bg-emerald-700 transition-all active:scale-[0.98]">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-8 -mt-8 pointer-events-none"></div>
              <div className="flex items-center gap-4 relative z-10 w-full">
                  <div className="bg-white/20 p-4 rounded-full backdrop-blur-sm group-hover:scale-110 transition-transform shrink-0">
                      <Mic className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                      <span className="block font-bold text-white text-xl truncate">
                          {language === 'sw' ? 'Msaidizi wa Sauti' : 'Voice Command'}
                      </span>
                      <span className="text-sm text-emerald-100 opacity-90 truncate block">Hands-free Mode</span>
                  </div>
                  <div className="bg-white/20 p-2 rounded-full shrink-0">
                       <ArrowRight className="w-6 h-6 text-white" />
                  </div>
              </div>
          </button>

          <button onClick={() => onNavigate(AppView.AGENTS)} className="group relative overflow-hidden bg-white dark:bg-stone-800 p-6 md:p-8 rounded-[2rem] shadow-sm border border-stone-200 dark:border-stone-700 flex flex-row items-center justify-between hover:border-emerald-400 transition-all active:scale-[0.98]">
              <div className="flex items-center gap-4 w-full">
                  <div className="bg-emerald-100 dark:bg-emerald-900/40 p-4 rounded-full group-hover:scale-110 transition-transform shrink-0">
                      <Camera className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                      <span className="block font-bold text-stone-800 dark:text-white text-xl truncate">Agent Phonebook</span>
                      <span className="text-sm text-stone-500 dark:text-stone-400 truncate block">Call Vet, Agronomist...</span>
                  </div>
                   <div className="bg-stone-100 dark:bg-stone-700 p-2 rounded-full shrink-0">
                      <ArrowRight className="w-6 h-6 text-stone-400 dark:text-stone-300" />
                  </div>
              </div>
          </button>
      </div>

      {/* Financial Health Chart */}
      <div className="bg-white dark:bg-stone-800 rounded-[2rem] p-6 shadow-sm border border-stone-200 dark:border-stone-700 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                  <h3 className="font-bold text-stone-800 dark:text-white flex items-center gap-2 text-lg">
                      <Wallet className="w-5 h-5 text-emerald-600" /> Financial Health
                  </h3>
                  <div className="flex flex-wrap gap-4 mt-2">
                       <div>
                           <span className="text-[10px] text-stone-400 uppercase font-bold">Revenue</span>
                           <p className="font-bold text-emerald-600">KES {(totalRevenue/1000).toFixed(1)}k</p>
                       </div>
                       <div>
                           <span className="text-[10px] text-stone-400 uppercase font-bold">Profit</span>
                           <p className={`font-bold ${profit >= 0 ? 'text-stone-800 dark:text-white' : 'text-red-500'}`}>KES {(profit/1000).toFixed(1)}k</p>
                       </div>
                  </div>
              </div>
              <button onClick={onAddExpense} className="w-full sm:w-auto bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-600 dark:text-stone-300 px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-center">
                  <Plus className="w-3 h-3 mr-1" /> Log Expense
              </button>
          </div>
          
          <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financialData} margin={{top: 10, right: 0, left: -20, bottom: 0}}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.3} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} />
                      <Tooltip 
                          cursor={{fill: 'transparent'}}
                          contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}}
                      />
                      <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                      <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
                  </BarChart>
              </ResponsiveContainer>
          </div>
      </div>

      {/* Weather & Tasks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 bg-gradient-to-br from-sky-500 to-blue-600 rounded-[2rem] p-6 text-white shadow-lg relative overflow-hidden cursor-pointer active:scale-[0.99] transition-transform group" onClick={() => onNavigate(AppView.CLIMATE)}>
               <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
               <div className="flex justify-between items-start mb-4 relative z-10">
                   <div>
                       <h3 className="text-blue-100 font-bold uppercase text-xs tracking-wider">Weather</h3>
                       <div className="flex items-baseline mt-1">
                           <span className="text-5xl font-bold tracking-tight">{weather?.temp || '--'}</span>
                           <span className="text-2xl font-normal opacity-70">°</span>
                           <span className="ml-3 text-lg opacity-90 font-medium truncate">{weather?.condition}</span>
                        </div>
                   </div>
                   <CloudRain className="w-10 h-10 text-white/80" />
               </div>
               <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10 relative z-10">
                   <p className="text-sm font-medium leading-relaxed line-clamp-2">💡 {loadingWeather ? "Loading..." : weather?.tip || "No data."}</p>
               </div>
          </div>

          <div className="bg-white dark:bg-stone-800 rounded-[2rem] p-6 shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col justify-between cursor-pointer hover:border-purple-400 transition-colors group" onClick={() => onNavigate(AppView.JOURNAL)}>
              <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-stone-800 dark:text-white flex items-center">
                      <Calendar className="w-5 h-5 mr-2 text-purple-600" /> Tasks
                  </h3>
                  <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded-full">{upcomingTasks.length}</span>
              </div>
              <div className="space-y-2 flex-1">
                  {upcomingTasks.length === 0 ? (
                       <div className="flex flex-col items-center justify-center h-full text-stone-400 py-4">
                          <CheckCircle2 className="w-8 h-8 mb-2 opacity-20" />
                          <p className="text-sm italic">All caught up!</p>
                      </div>
                  ) : upcomingTasks.map(t => (
                      <div key={t.id} className="text-sm p-3 bg-stone-50 dark:bg-stone-900 rounded-xl border-l-4 border-purple-500 truncate group-hover:bg-purple-50 dark:group-hover:bg-stone-800 transition-colors">
                          {t.text}
                      </div>
                  ))}
              </div>
          </div>
      </div>

      <button onClick={onAddRecord} className="w-full bg-white dark:bg-stone-800 p-5 rounded-2xl shadow-sm border-2 border-dashed border-stone-300 dark:border-stone-700 text-stone-500 dark:text-stone-400 font-bold flex items-center justify-center hover:border-emerald-500 hover:text-emerald-600 transition-all active:scale-[0.99]">
          <div className="bg-stone-200 dark:bg-stone-700 p-1.5 rounded-full mr-2">
              <Plus className="w-5 h-5" />
          </div>
          {language === 'sw' ? 'Rekodi Mavuno' : 'Log Harvest'}
      </button>
    </div>
  );
};