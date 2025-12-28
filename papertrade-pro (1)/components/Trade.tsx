import React, { useState } from 'react';
import { User, SearchResult } from '../types';
import { searchAsset } from '../services/geminiService';

interface TradeProps {
  user: User;
  onBuy: (symbol: string, name: string, quantity: number, price: number, type: 'STOCK' | 'ETF' | 'CRYPTO', logoUrl?: string) => void;
  onSell: (symbol: string, quantity: number, price: number) => void;
}

const Trade: React.FC<TradeProps> = ({ user, onBuy, onSell }) => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<SearchResult | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [tradeType, setTradeType] = useState<'BUY' | 'SELL'>('BUY');
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setResults([]);
    setSelectedAsset(null);
    setMessage(null);

    const data = await searchAsset(query);
    if (data && data.length > 0) {
      setResults(data);
    } else {
      setMessage({ type: 'error', text: 'Keine Assets gefunden.' });
    }
    setIsLoading(false);
  };

  const handleSelectAsset = (asset: SearchResult) => {
    setSelectedAsset(asset);
    setQuantity(1);
    setTradeType('BUY');
    setMessage(null);
  };

  const handleTrade = () => {
    if (!selectedAsset) return;

    const totalCost = selectedAsset.price * quantity;

    if (tradeType === 'BUY') {
      if (user.cashBalance < totalCost) {
        setMessage({ type: 'error', text: 'Nicht genügend Guthaben.' });
        return;
      }
      onBuy(selectedAsset.symbol, selectedAsset.name, quantity, selectedAsset.price, selectedAsset.type, selectedAsset.logoUrl);
      setMessage({ type: 'success', text: `Erfolgreich ${quantity} ${selectedAsset.symbol} gekauft!` });
    } else {
      const holding = user.holdings.find(h => h.symbol === selectedAsset.symbol);
      if (!holding || holding.quantity < quantity) {
        setMessage({ type: 'error', text: 'Nicht genügend Anteile im Besitz.' });
        return;
      }
      onSell(selectedAsset.symbol, quantity, selectedAsset.price);
      setMessage({ type: 'success', text: `Erfolgreich ${quantity} ${selectedAsset.symbol} verkauft!` });
    }
    
    // Close modal after delay if success, or keep open? Let's just reset quantity.
    if (tradeType === 'SELL' && quantity === user.holdings.find(h => h.symbol === selectedAsset.symbol)?.quantity) {
        // Sold all
        setTradeType('BUY');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
      <div>
        <h2 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">Markt Suche</h2>
        <p className="text-gray-500 dark:text-gray-400">Aktien, ETFs & Krypto handeln.</p>
      </div>
      
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative group">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Apple, Bitcoin..."
          className="w-full bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-600 rounded-2xl px-5 py-4 pl-12 text-gray-900 dark:text-white text-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm dark:shadow-xl backdrop-blur-sm transition-all"
        />
        <svg className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400 dark:text-gray-500 group-focus-within:text-primary transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <button 
          type="submit" 
          disabled={isLoading}
          className="absolute right-2 top-2 bottom-2 bg-gradient-to-r from-primary to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white px-4 md:px-6 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md text-sm md:text-base"
        >
          {isLoading ? '...' : 'Finden'}
        </button>
      </form>

      {/* Results Grid */}
      {results.length > 0 && !selectedAsset && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 animate-fade-in pb-20">
          {results.map((asset) => (
            <div 
                key={asset.symbol} 
                onClick={() => handleSelectAsset(asset)}
                className="group bg-white dark:bg-gray-800/40 backdrop-blur-md border border-gray-100 dark:border-white/5 p-4 md:p-6 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-800/80 active:bg-gray-100 dark:active:bg-gray-700/80 hover:border-primary/30 transition-all cursor-pointer shadow-sm dark:shadow-lg relative overflow-hidden flex flex-col justify-between"
            >
                <div className="flex items-center gap-4 mb-4">
                    {/* Fixed Logo Styling */}
                    <div className="w-12 h-12 rounded-full bg-gray-50 dark:bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden shadow-sm border border-gray-100 dark:border-none">
                         {asset.logoUrl ? (
                            <img src={asset.logoUrl} alt={asset.symbol} className="w-full h-full object-contain" />
                        ) : (
                            <div className="text-gray-800 font-bold text-xs">{asset.symbol.substring(0,2)}</div>
                        )}
                    </div>
                    
                    <div className="overflow-hidden min-w-0">
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white group-hover:text-primary transition-colors truncate">{asset.name}</h3>
                        <div className="flex gap-2">
                             <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700/50 px-2 py-0.5 rounded">{asset.symbol}</span>
                             {asset.type === 'CRYPTO' && <span className="text-xs text-orange-500 font-bold bg-orange-500/10 px-2 py-0.5 rounded">CRYPTO</span>}
                        </div>
                    </div>
                </div>
                <div className="flex justify-between items-end border-t border-gray-100 dark:border-white/5 pt-3">
                    <span className="text-2xl font-bold text-gray-900 dark:text-white font-mono tracking-tight">${asset.price.toLocaleString()}</span>
                    <button className="bg-gray-100 dark:bg-gray-700/50 p-2 rounded-full text-primary">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    </button>
                </div>
            </div>
          ))}
        </div>
      )}

      {message && !selectedAsset && (
        <div className="text-center p-8 bg-gray-100 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-red-500/20 text-gray-500 dark:text-red-400">
           {message.text}
        </div>
      )}

      {/* Trade Modal / Overlay */}
      {selectedAsset && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setSelectedAsset(null)}>
            <div className="bg-white dark:bg-[#1f2937] w-full max-w-lg rounded-t-3xl md:rounded-2xl border-t md:border border-gray-200 dark:border-gray-600 shadow-2xl overflow-hidden animate-slide-up md:animate-scale-in" onClick={e => e.stopPropagation()}>
                
                {/* Mobile Drag Handle */}
                <div className="md:hidden flex justify-center pt-3 pb-1">
                    <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                </div>

                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-between items-center relative">
                     <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-full bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden shadow-lg border border-gray-100 dark:border-none">
                             {selectedAsset.logoUrl ? (
                                <img src={selectedAsset.logoUrl} alt={selectedAsset.symbol} className="w-full h-full object-contain" />
                            ) : (
                                <div className="text-gray-800 font-bold text-xl">{selectedAsset.symbol.substring(0,2)}</div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white leading-tight truncate">{selectedAsset.name}</h3>
                            <div className="flex flex-wrap gap-2 mt-1">
                                <span className="text-primary font-mono text-sm font-bold">{selectedAsset.symbol}</span>
                            </div>
                        </div>
                     </div>
                     <button onClick={() => setSelectedAsset(null)} className="p-2 bg-gray-200 dark:bg-gray-700 rounded-full text-gray-500 dark:text-gray-300">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                     </button>
                </div>

                {/* Body */}
                <div className="p-6 md:p-8 space-y-6">
                     <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
                        <span className="text-gray-500 dark:text-gray-400">Kurs</span>
                        <span className="text-2xl font-bold text-gray-900 dark:text-white font-mono">${selectedAsset.price.toLocaleString()}</span>
                     </div>

                     <div className="flex bg-gray-100 dark:bg-gray-900 rounded-xl p-1.5 border border-gray-200 dark:border-gray-700">
                        <button 
                          onClick={() => setTradeType('BUY')}
                          className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all ${tradeType === 'BUY' ? 'bg-primary text-white shadow-md' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                          Kaufen
                        </button>
                        <button 
                          onClick={() => setTradeType('SELL')}
                          className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all ${tradeType === 'SELL' ? 'bg-red-500 text-white shadow-md' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                          Verkaufen
                        </button>
                     </div>

                     <div>
                        <label className="block text-sm text-gray-500 dark:text-gray-400 mb-2 font-medium">Anzahl</label>
                        <div className="relative">
                            <input 
                            type="number" 
                            min="0.000001" 
                            step="any"
                            value={quantity}
                            onChange={(e) => setQuantity(parseFloat(e.target.value))}
                            className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-4 text-gray-900 dark:text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/50 font-mono text-xl"
                            />
                        </div>
                     </div>

                     <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
                        <span className="text-gray-500 dark:text-gray-400 font-medium">Gesamt</span>
                        <span className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">${(selectedAsset.price * quantity).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                     </div>

                     {message && (
                        <div className={`p-3 rounded-lg text-center text-sm ${message.type === 'success' ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300'}`}>
                            {message.text}
                        </div>
                     )}

                     <button 
                        onClick={handleTrade}
                        className={`w-full py-4 rounded-xl font-bold text-lg shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all mb-4 md:mb-0 ${
                        tradeType === 'BUY' 
                            ? 'bg-gradient-to-r from-primary to-emerald-600 text-white' 
                            : 'bg-gradient-to-r from-red-500 to-red-600 text-white'
                        }`}
                     >
                        {tradeType === 'BUY' ? 'Kauf Bestätigen' : 'Verkauf Bestätigen'}
                     </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Trade;