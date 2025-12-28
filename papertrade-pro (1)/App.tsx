import React, { useState, useEffect, useRef } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Trade from './components/Trade';
import Portfolio from './components/Portfolio';
import Overview from './components/Overview';
import Settings from './components/Settings';
import Logo from './components/Logo'; // Import Logo
import { User, Transaction } from './types';
import * as storage from './services/storageService';
import { checkSupabaseConnection } from './services/supabaseClient';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [isLoading, setIsLoading] = useState(true);
  const [configError, setConfigError] = useState(false);
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);

  // Auth State
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Timer Ref
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initial Load & Theme
  useEffect(() => {
    const initData = async () => {
        setIsLoading(true);
        
        const isConnected = await checkSupabaseConnection();
        if (!isConnected) {
            setConfigError(true);
            setIsLoading(false);
            return;
        }

        // Auto-Login check (nur ID checken, User dann laden)
        const currentId = storage.getCurrentUserId();
        if (currentId) {
            try {
                const user = await storage.getUserById(currentId);
                if (user) {
                    setCurrentUser(user);
                } else {
                    storage.setCurrentUserId(null); // Invalid ID cleanup
                }
            } catch (e) {
                console.error("Auto-login failed", e);
            }
        }
        setIsLoading(false);
    };
    initData();
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // AUTO REFRESH LOGIC (Every 3 Minutes)
  useEffect(() => {
    if (!currentUser) return;

    // Clear existing interval if any
    if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);

    const REFRESH_RATE = 3 * 60 * 1000; // 3 Minutes

    refreshIntervalRef.current = setInterval(async () => {
        // Check if user has holdings before refreshing
        if (currentUser.holdings.length > 0 && !isRefreshingPrices) {
            console.log("Auto-refreshing prices...");
            await handleRefreshPrices(true); // Silent mode (no alert on error)
        }
    }, REFRESH_RATE);

    return () => {
        if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, [currentUser, isRefreshingPrices]);


  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleAuth = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!username.trim() || !password.trim()) {
          setAuthError("Bitte Name und Passwort eingeben.");
          return;
      }
      
      setAuthError(null);
      setIsAuthLoading(true);

      try {
          let user: User;
          if (authMode === 'login') {
              user = await storage.loginUser(username, password);
          } else {
              user = await storage.registerUser(username, password);
          }
          setCurrentUser(user);
          storage.setCurrentUserId(user.id);
          setActiveTab('dashboard');
          setUsername('');
          setPassword('');
      } catch (err: any) {
          setAuthError(err.message || "Ein Fehler ist aufgetreten.");
      } finally {
          setIsAuthLoading(false);
      }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    storage.setCurrentUserId(null);
    setUsername('');
    setPassword('');
    if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
  };

  const handleRefreshPrices = async (silent = false) => {
      if (!currentUser || isRefreshingPrices) return;
      
      // Um Race Conditions im State zu vermeiden, nutzen wir eine Ref oder Funktions-Update,
      // aber hier rufen wir storage direkt auf.
      setIsRefreshingPrices(true);
      try {
          const updatedUser = await storage.refreshUserPrices(currentUser);
          setCurrentUser(updatedUser);
      } catch (e: any) {
          console.error("Refresh failed", e.message || e);
          if (!silent) {
            alert("Fehler beim Aktualisieren: " + (e.message || "Datenbankverbindung prüfen."));
          }
      }
      setIsRefreshingPrices(false);
  }

  // Update user state handler (passed to Settings)
  const handleUserUpdate = (updatedUser: User) => {
      setCurrentUser(updatedUser);
  };

  // Transaction Handlers...
  const handleBuy = async (symbol: string, name: string, quantity: number, price: number, type: 'STOCK' | 'ETF' | 'CRYPTO', logoUrl?: string) => {
    if (!currentUser) return;
    const tx: Transaction = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      symbol,
      type: 'BUY',
      amount: price * quantity,
      quantity,
      pricePerUnit: price,
      logoUrl,
      assetType: type, // NEU: Typ übergeben
      assetName: name  // NEU: Name übergeben
    };
    const updatedUser = await storage.addTransaction(currentUser, tx);
    setCurrentUser(updatedUser);
  };

  const handleSell = async (symbol: string, quantity: number, price: number) => {
    if (!currentUser) return;
    const tx: Transaction = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      symbol,
      type: 'SELL',
      amount: price * quantity,
      quantity,
      pricePerUnit: price
    };
    const updatedUser = await storage.addTransaction(currentUser, tx);
    setCurrentUser(updatedUser);
  };

  const handleDividendPayout = async (amount: number, symbol: string) => {
     if (!currentUser) return;
     const tx: Transaction = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        symbol,
        type: 'DIVIDEND',
        amount: amount
     };
     const updatedUser = await storage.addTransaction(currentUser, tx);
     setCurrentUser(updatedUser);
  };

  // ---------------- RENDER UI ----------------

  if (configError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-6 text-center">
            <svg className="w-16 h-16 text-red-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <h1 className="text-2xl font-bold mb-2">Supabase Konfiguration fehlt</h1>
            <p className="text-gray-400 max-w-md mb-6">
                Bitte öffnen Sie die Datei <code className="bg-gray-800 px-1 py-0.5 rounded text-yellow-500">services/supabaseClient.ts</code> und tragen Sie Ihre Supabase URL und den Anon Key ein.
            </p>
        </div>
      )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#111827]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  // LOGIN / REGISTER SCREEN
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0f111a] flex flex-col items-center justify-center p-4 font-sans transition-colors duration-300">
         <div className="w-full max-w-md">
            <div className="text-center mb-8">
                {/* REPLACED LOGO LOGIC */}
                <div className="mb-6 flex justify-center">
                    <Logo className="w-24 h-24" />
                </div>
                <h1 className="text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">PaperTrade Pro</h1>
                <p className="text-gray-500 dark:text-gray-400">Der realistische Markt-Simulator</p>
            </div>

            <div className="bg-white dark:bg-gray-800/50 backdrop-blur-xl rounded-3xl shadow-xl border border-gray-100 dark:border-white/5 p-8 overflow-hidden relative">
                
                {/* Tabs */}
                <div className="flex p-1 bg-gray-100 dark:bg-gray-900/50 rounded-xl mb-6">
                    <button 
                        onClick={() => { setAuthMode('login'); setAuthError(null); }}
                        className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${authMode === 'login' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                    >
                        Anmelden
                    </button>
                    <button 
                        onClick={() => { setAuthMode('register'); setAuthError(null); }}
                        className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${authMode === 'register' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                    >
                        Registrieren
                    </button>
                </div>

                <form onSubmit={handleAuth} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Benutzername</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-10 pr-4 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                placeholder="MaxMustermann"
                            />
                            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Passwort</label>
                        <div className="relative">
                            <input 
                                type="password" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl py-3 pl-10 pr-4 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                placeholder="••••••••"
                            />
                            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        </div>
                    </div>

                    {authError && (
                        <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium text-center animate-pulse">
                            {authError}
                        </div>
                    )}

                    <button 
                        type="submit"
                        disabled={isAuthLoading}
                        className="w-full bg-primary hover:bg-primaryDark text-white py-3.5 rounded-xl font-bold transition-all shadow-lg shadow-primary/30 mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
                    >
                        {isAuthLoading ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                            authMode === 'login' ? 'Anmelden' : 'Account erstellen'
                        )}
                    </button>
                </form>
            </div>
            
            <p className="mt-8 text-center text-xs text-gray-400 dark:text-gray-500">
                Sicherer Cloud-Login via Supabase.
            </p>
         </div>
      </div>
    );
  }

  // MAIN APP
  return (
    <Layout 
      user={currentUser} 
      onLogout={handleLogout} 
      activeTab={activeTab} 
      onTabChange={setActiveTab}
      toggleTheme={toggleTheme}
      isDarkMode={theme === 'dark'}
      onRefreshPrices={() => handleRefreshPrices(false)}
      isRefreshing={isRefreshingPrices}
    >
      {activeTab === 'dashboard' && <Dashboard user={currentUser} />}
      {activeTab === 'trade' && <Trade user={currentUser} onBuy={handleBuy} onSell={handleSell} />}
      {activeTab === 'portfolio' && <Portfolio user={currentUser} />}
      {activeTab === 'overview' && <Overview user={currentUser} onDividendPayout={handleDividendPayout} />}
      {activeTab === 'settings' && <Settings user={currentUser} onUpdateUser={handleUserUpdate} />}
    </Layout>
  );
};

export default App;