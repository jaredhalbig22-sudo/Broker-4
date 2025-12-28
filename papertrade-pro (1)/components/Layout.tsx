import React, { useState, useEffect } from 'react';
import { User } from '../types';
import Logo from './Logo';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  toggleTheme: () => void;
  isDarkMode: boolean;
  onRefreshPrices?: () => void; // New Prop
  isRefreshing?: boolean;      // New Prop
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, activeTab, onTabChange, toggleTheme, isDarkMode, onRefreshPrices, isRefreshing }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  // Icon components for reuse
  const Icons = {
    Dashboard: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
    Trade: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
    Portfolio: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>,
    Overview: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>,
    Settings: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
  };

  const NavItemDesktop = ({ id, label, icon }: { id: string, label: string, icon: React.ReactNode }) => (
    <button
      onClick={() => onTabChange(id)}
      className={`flex items-center w-full px-4 py-3 mb-2 rounded-xl transition-all duration-300 ${
        activeTab === id 
          ? 'bg-gradient-to-r from-primary/20 to-primary/5 text-primary border-r-2 border-primary shadow-sm' 
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'
      }`}
    >
      <span className="mr-3">{icon}</span>
      <span className="font-medium">{label}</span>
    </button>
  );

  const NavItemMobile = ({ id, label, icon }: { id: string, label: string, icon: React.ReactNode }) => (
    <button
      onClick={() => onTabChange(id)}
      className={`flex flex-col items-center justify-center w-full py-2 transition-all duration-300 ${
        activeTab === id 
          ? 'text-primary scale-105' 
          : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
      }`}
    >
      <span className={`${activeTab === id ? 'bg-primary/10 rounded-full p-1' : ''}`}>{icon}</span>
      <span className="text-[10px] font-medium mt-1">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans selection:bg-primary/30 bg-gray-50 dark:bg-[#0f111a] text-gray-900 dark:text-white transition-colors duration-300">
      
      {/* Background Gradients */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-30 dark:opacity-100 transition-opacity">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2"></div>
      </div>

      {/* OFFLINE BANNER */}
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-red-500 text-white text-xs font-bold text-center py-1 safe-top shadow-md">
            Keine Internetverbindung. Preise können veraltet sein.
        </div>
      )}

      {/* MOBILE TOP BAR - Added pt-safe for Notch */}
      <div className={`md:hidden fixed left-0 right-0 z-50 bg-white/80 dark:bg-[#0f111a]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/5 px-4 py-3 pt-safe flex justify-between items-center shadow-sm h-[calc(60px+env(safe-area-inset-top))] ${!isOnline ? 'top-6' : 'top-0'} transition-all`}>
         <div className="flex items-center gap-2">
            <div className="w-8 h-8 flex items-center justify-center">
              <Logo />
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-gray-800 to-gray-500 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">Pro</span>
         </div>
         <div className="flex items-center gap-2">
             {/* Mobile Refresh */}
             {onRefreshPrices && (
                <button onClick={onRefreshPrices} disabled={isRefreshing || !isOnline} className={`p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 ${isRefreshing ? 'animate-spin text-primary' : ''} ${!isOnline ? 'opacity-50' : ''}`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                </button>
             )}
             <button onClick={toggleTheme} className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                 {isDarkMode ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                 ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                 )}
            </button>
            <button onClick={onLogout} className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-red-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
         </div>
      </div>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex sticky top-0 z-40 w-72 h-screen bg-white/90 dark:bg-gray-900/60 backdrop-blur-xl border-r border-gray-200 dark:border-white/5 flex-col p-6">
          <div className="mb-10 flex items-center justify-between">
             <div className="flex items-center gap-3">
                 <div className="w-10 h-10 flex items-center justify-center">
                    <Logo />
                 </div>
                 <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-500 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">PaperTrade</h2>
             </div>
          </div>
          
          {user && (
            <div className="mb-8 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-white/10 backdrop-blur-sm shadow-sm dark:shadow-xl">
              <div className="flex items-center gap-3 mb-3">
                 <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-accent to-blue-600 flex items-center justify-center text-sm font-bold text-white overflow-hidden border border-white/20">
                    {user.avatarUrl ? (
                         <img src={user.avatarUrl} alt="User" className="w-full h-full object-cover" />
                    ) : (
                        user.name.charAt(0).toUpperCase()
                    )}
                 </div>
                 <div className="overflow-hidden">
                    <p className="text-sm font-semibold truncate text-gray-900 dark:text-white">{user.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Pro Trader</p>
                 </div>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-200 dark:border-white/5">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Verfügbares Cash</p>
                <p className="text-lg font-mono text-primary font-bold">
                  ${user.cashBalance.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          )}

          <nav className="space-y-1">
            <NavItemDesktop id="dashboard" label="Dashboard" icon={Icons.Dashboard} />
            <NavItemDesktop id="trade" label="Handeln" icon={Icons.Trade} />
            <NavItemDesktop id="portfolio" label="Portfolio" icon={Icons.Portfolio} />
            <NavItemDesktop id="overview" label="Übersicht" icon={Icons.Overview} />
            <div className="my-2 border-t border-gray-100 dark:border-white/5"></div>
            <NavItemDesktop id="settings" label="Einstellungen" icon={Icons.Settings} />
          </nav>
          
          {/* Desktop Refresh Button */}
          {user && onRefreshPrices && (
            <button 
                onClick={onRefreshPrices} 
                disabled={isRefreshing || !isOnline}
                className="mt-6 w-full flex items-center justify-center px-4 py-2 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 rounded-xl transition-all font-medium text-sm disabled:opacity-50"
            >
                <svg className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin text-primary' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                {isRefreshing ? 'Preise laden...' : (isOnline ? 'Markt aktualisieren' : 'Keine Verbindung')}
            </button>
          )}

          <div className="mt-auto pt-6 border-t border-gray-200 dark:border-white/10 flex flex-col gap-4">
            <button onClick={toggleTheme} className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors w-full px-4 py-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg">
                {isDarkMode ? (
                    <><svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg><span>Light Mode</span></>
                ) : (
                    <><svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg><span>Dark Mode</span></>
                )}
            </button>
            <button onClick={onLogout} className="flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors w-full px-4 py-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg">
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              Abmelden
            </button>
          </div>
      </aside>

      {/* MOBILE BOTTOM NAVIGATION - Added pb-safe for Home Indicator */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-[#0f111a]/90 backdrop-blur-xl border-t border-gray-200 dark:border-white/5 pb-safe">
        <div className="flex justify-around items-center px-2 py-3">
            <NavItemMobile id="dashboard" label="Home" icon={Icons.Dashboard} />
            <NavItemMobile id="trade" label="Handel" icon={Icons.Trade} />
            <NavItemMobile id="portfolio" label="Depot" icon={Icons.Portfolio} />
            <NavItemMobile id="overview" label="Übersicht" icon={Icons.Overview} />
            <NavItemMobile id="settings" label="Profil" icon={Icons.Settings} />
        </div>
      </div>

      {/* MAIN CONTENT - Adjusted paddings for safe areas & offline banner */}
      <main className={`flex-1 overflow-y-auto relative z-10 pt-24 pb-24 md:pt-8 md:pb-8 px-4 md:px-8 h-screen transition-all ${!isOnline ? 'mt-6' : ''}`}>
        <div className="max-w-7xl mx-auto pb-safe">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;