import React, { useState } from 'react';
import { User, Holding } from '../types';

interface PortfolioProps {
  user: User;
}

const Portfolio: React.FC<PortfolioProps> = ({ user }) => {
  const [selectedHolding, setSelectedHolding] = useState<Holding | null>(null);

  return (
    <div className="space-y-6">
      <header className="px-2 md:px-0">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Investitionen</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Deine aktuellen Positionen im Überblick.</p>
      </header>

      {/* List Container */}
      <div className="bg-white dark:bg-gray-900/40 backdrop-blur-md rounded-3xl border border-gray-200 dark:border-white/5 overflow-hidden shadow-sm">
        
        <div className="divide-y divide-gray-100 dark:divide-white/5">
            {user.holdings.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                        <svg className="w-16 h-16 mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                        <p className="text-lg font-medium">Dein Depot ist leer.</p>
                        <p className="text-sm mt-1">Starte deine Investitionen im Handelsbereich.</p>
                    </div>
                </div>
            ) : (
                user.holdings.map((holding) => {
                  const currentPrice = holding.currentPrice || holding.averageBuyPrice; 
                  const totalValue = holding.quantity * currentPrice;
                  const totalCost = holding.quantity * holding.averageBuyPrice;
                  const profitLoss = totalValue - totalCost;
                  const profitLossPercent = totalCost !== 0 ? (profitLoss / totalCost) * 100 : 0;
                  const isPositive = profitLoss >= 0;

                  return (
                    <div 
                        key={holding.symbol} 
                        onClick={() => setSelectedHolding(holding)}
                        className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer group"
                    >
                        
                        {/* LEFT: Icon & Name/Qty */}
                        <div className="flex items-center gap-4 overflow-hidden">
                             {/* Logo */}
                             <div className="w-12 h-12 rounded-full bg-gray-50 dark:bg-gray-800 p-2 flex items-center justify-center shrink-0 border border-gray-100 dark:border-white/5">
                                {holding.logoUrl ? (
                                    <img src={holding.logoUrl} alt={holding.symbol} className="w-full h-full object-contain" />
                                ) : (
                                    <div className="text-gray-800 dark:text-gray-200 font-bold text-xs">{holding.symbol.substring(0,2)}</div>
                                )}
                            </div>

                            {/* Text Info */}
                            <div className="min-w-0">
                                <h3 className="font-bold text-gray-900 dark:text-white truncate pr-2 text-[15px] md:text-base">
                                    {holding.name}
                                </h3>
                                <div className="flex items-center mt-0.5 gap-2">
                                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{holding.symbol}</span>
                                    {/* Pill Badge for Quantity like Screenshot */}
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                                        x{holding.quantity.toLocaleString('de-DE', { maximumFractionDigits: 3 })}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT: Value & Performance */}
                        <div className="text-right shrink-0 pl-2">
                             <div className="font-bold text-gray-900 dark:text-white text-[15px] md:text-base">
                                ${totalValue.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                             </div>
                             <div className={`text-xs mt-1 font-medium flex items-center justify-end gap-1 ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                <span>{isPositive ? '↗' : '↘'}</span>
                                <span>{Math.abs(profitLossPercent).toFixed(2).replace('.', ',')} %</span>
                             </div>
                        </div>

                    </div>
                  );
                })
            )}
        </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedHolding && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setSelectedHolding(null)}>
            <div className="bg-white dark:bg-[#1f2937] w-full max-w-lg rounded-t-3xl md:rounded-2xl border-t md:border border-gray-200 dark:border-gray-600 shadow-2xl overflow-hidden animate-slide-up md:animate-scale-in" onClick={e => e.stopPropagation()}>
                
                {/* Mobile Drag Handle */}
                <div className="md:hidden flex justify-center pt-3 pb-1">
                    <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                </div>

                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-between items-center relative">
                     <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden shadow-lg border border-gray-100 dark:border-none">
                             {selectedHolding.logoUrl ? (
                                <img src={selectedHolding.logoUrl} alt={selectedHolding.symbol} className="w-full h-full object-contain" />
                            ) : (
                                <div className="text-gray-800 font-bold text-xl">{selectedHolding.symbol.substring(0,2)}</div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white leading-tight truncate">{selectedHolding.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded text-xs font-bold font-mono">{selectedHolding.symbol}</span>
                                <span className={`text-xs font-bold px-2 py-0.5 rounded ${selectedHolding.type === 'CRYPTO' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                                    {selectedHolding.type || 'STOCK'}
                                </span>
                            </div>
                        </div>
                     </div>
                     <button onClick={() => setSelectedHolding(null)} className="p-2 bg-gray-200 dark:bg-gray-700 rounded-full text-gray-500 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                     </button>
                </div>

                {/* Body Details */}
                <div className="p-6 space-y-4">
                     
                     {/* Stats Grid */}
                     <div className="grid grid-cols-2 gap-4">
                         <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                             <p className="text-xs text-gray-500 uppercase font-bold mb-1">Einstiegspreis</p>
                             <p className="text-lg font-mono font-bold text-gray-900 dark:text-white">${selectedHolding.averageBuyPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                         </div>
                         <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                             <p className="text-xs text-gray-500 uppercase font-bold mb-1">Aktueller Preis</p>
                             <p className="text-lg font-mono font-bold text-gray-900 dark:text-white">${(selectedHolding.currentPrice || selectedHolding.averageBuyPrice).toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                         </div>
                         <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                             <p className="text-xs text-gray-500 uppercase font-bold mb-1">Anteile</p>
                             <p className="text-lg font-mono font-bold text-gray-900 dark:text-white">{selectedHolding.quantity.toLocaleString()}</p>
                         </div>
                         <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                             <p className="text-xs text-gray-500 uppercase font-bold mb-1">Gesamtwert</p>
                             <p className="text-lg font-mono font-bold text-primary">${(selectedHolding.quantity * (selectedHolding.currentPrice || selectedHolding.averageBuyPrice)).toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
                         </div>
                     </div>

                     {/* Performance Big Display */}
                     <div className="pt-2">
                        <p className="text-xs text-gray-500 uppercase font-bold mb-2 text-center">Performance seit Kauf</p>
                         {(() => {
                            const totalVal = selectedHolding.quantity * (selectedHolding.currentPrice || selectedHolding.averageBuyPrice);
                            const totalCost = selectedHolding.quantity * selectedHolding.averageBuyPrice;
                            const diff = totalVal - totalCost;
                            const pct = totalCost > 0 ? (diff / totalCost) * 100 : 0;
                            const isPos = diff >= 0;

                            return (
                                <div className={`flex flex-col items-center justify-center p-6 rounded-2xl ${isPos ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}`}>
                                    <span className="text-4xl font-bold tracking-tight">
                                        {isPos ? '+' : ''}{diff.toLocaleString(undefined, { maximumFractionDigits: 2 })} $
                                    </span>
                                    <span className="text-sm font-bold opacity-80 mt-1">
                                        {isPos ? '▲' : '▼'} {pct.toFixed(2)}%
                                    </span>
                                </div>
                            );
                         })()}
                     </div>

                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Portfolio;