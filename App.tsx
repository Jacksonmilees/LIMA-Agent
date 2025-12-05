
import React, { useState } from 'react';
import { UserPhone } from './components/UserPhone';
import { FeaturePhone } from './components/FeaturePhone';
import { AdminDashboard } from './components/AdminDashboard';
import { ShieldCheck, Eye, EyeOff, Lock, User, Smartphone, MonitorSmartphone } from 'lucide-react';

const ADMIN_USER = 'admin';
const ADMIN_PASS = '3r14F65gMv';

const App: React.FC = () => {
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Device Toggle State
  const [deviceType, setDeviceType] = useState<'smartphone' | 'featurephone'>('smartphone');

  const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (username === ADMIN_USER && password === ADMIN_PASS) {
          setIsAuthenticated(true);
      } else {
          setError('Invalid credentials');
      }
  };

  const toggleMode = () => {
      setIsAdminMode(!isAdminMode);
      setIsAuthenticated(false);
      setUsername('');
      setPassword('');
      setError('');
  };

  if (isAdminMode) {
      if (!isAuthenticated) {
          return (
              <div className="min-h-screen w-full bg-[#0a0a0a] flex items-center justify-center p-4 relative overflow-hidden">
                  {/* Background Effects */}
                  <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
                  <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-emerald-600/20 rounded-full blur-[120px]"></div>
                  <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px]"></div>

                  <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8 w-full max-w-sm shadow-2xl relative z-10 animate-in zoom-in-95 duration-500">
                      <div className="text-center mb-8">
                          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-900/50">
                              <ShieldCheck className="w-8 h-8 text-white" />
                          </div>
                          <h2 className="text-2xl font-bold text-white tracking-tight">Command Center</h2>
                          <p className="text-stone-400 text-sm mt-1">Authorized Personnel Only</p>
                      </div>

                      <form onSubmit={handleLogin} className="space-y-5">
                          <div className="space-y-2">
                              <label className="text-[10px] font-bold uppercase text-stone-500 tracking-wider">Username</label>
                              <div className="relative group">
                                  <User className="absolute left-3 top-3 w-5 h-5 text-stone-500 group-focus-within:text-emerald-500 transition-colors" />
                                  <input 
                                    type="text" 
                                    value={username} 
                                    onChange={e=>setUsername(e.target.value)} 
                                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all" 
                                    placeholder="Enter ID" 
                                  />
                              </div>
                          </div>
                          <div className="space-y-2">
                              <label className="text-[10px] font-bold uppercase text-stone-500 tracking-wider">Password</label>
                              <div className="relative group">
                                  <Lock className="absolute left-3 top-3 w-5 h-5 text-stone-500 group-focus-within:text-emerald-500 transition-colors" />
                                  <input 
                                    type={showPassword ? "text" : "password"} 
                                    value={password} 
                                    onChange={e=>setPassword(e.target.value)} 
                                    className="w-full pl-10 pr-10 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all" 
                                    placeholder="Enter Password" 
                                  />
                                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-stone-500 hover:text-stone-300">
                                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                  </button>
                              </div>
                          </div>
                          
                          {error && (
                              <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg">
                                  <p className="text-red-400 text-xs font-bold text-center">{error}</p>
                              </div>
                          )}

                          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-emerald-900/20 transition-all active:scale-[0.98] mt-4">
                              Access Dashboard
                          </button>
                      </form>
                      
                      <div className="mt-8 pt-6 border-t border-white/5 text-center">
                          <button onClick={toggleMode} className="text-stone-500 text-xs hover:text-stone-300 transition-colors">
                              Switch to Simulator Mode
                          </button>
                      </div>
                  </div>
              </div>
          );
      }
      return <AdminDashboard onLogout={() => setIsAuthenticated(false)} />;
  }

  // User Mode (Phone Interface) - Full Screen
  return (
      <div className="h-[100dvh] w-full bg-[#111] overflow-hidden relative flex items-center justify-center perspective-[1000px]">
           
           {/* Device Switcher */}
           <div className="absolute top-6 right-6 z-[200] flex bg-stone-900 p-1 rounded-full border border-stone-700">
               <button 
                onClick={() => setDeviceType('smartphone')} 
                className={`p-2 rounded-full transition-all ${deviceType === 'smartphone' ? 'bg-emerald-600 text-white' : 'text-stone-500 hover:text-stone-300'}`}
                title="Smartphone View"
               >
                   <Smartphone className="w-5 h-5" />
               </button>
               <button 
                onClick={() => setDeviceType('featurephone')} 
                className={`p-2 rounded-full transition-all ${deviceType === 'featurephone' ? 'bg-emerald-600 text-white' : 'text-stone-500 hover:text-stone-300'}`}
                title="Feature Phone View"
               >
                   <MonitorSmartphone className="w-5 h-5" />
               </button>
           </div>

           {/* Phone Frame */}
           {deviceType === 'smartphone' ? (
               <div className="w-full h-full md:max-w-[375px] md:h-[812px] md:max-h-[812px] md:rounded-[3.5rem] md:border-[14px] md:border-stone-900 md:shadow-[0_0_0_2px_#333,0_30px_60px_-15px_rgba(0,0,0,0.6)] overflow-hidden relative bg-white transform transition-all duration-500 md:hover:scale-[1.01] md:hover:shadow-[0_0_0_2px_#333,0_40px_80px_-15px_rgba(0,0,0,0.7)]">
                    {/* Gloss Effect on Bezel */}
                    <div className="hidden md:block absolute inset-0 rounded-[2.5rem] pointer-events-none ring-1 ring-white/10 z-[200]"></div>
                    <UserPhone />
               </div>
           ) : (
               <div className="animate-in zoom-in-95 duration-500">
                   <FeaturePhone />
               </div>
           )}

           <div className="fixed bottom-0 right-0 z-[100] w-16 h-16 opacity-0" onDoubleClick={toggleMode}></div>
           <button onClick={toggleMode} className="fixed bottom-4 right-4 z-[50] bg-black/80 text-white text-[10px] px-3 py-1.5 rounded-full opacity-30 hover:opacity-100 transition-opacity backdrop-blur-md border border-white/10 font-bold">
               Admin Login
           </button>
      </div>
  );
};

export default App;
