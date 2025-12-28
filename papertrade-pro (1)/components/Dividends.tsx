import React, { useState } from 'react';
import { User, Transaction } from '../types';
import { checkDividends } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface DividendsProps {
  user: User;
  onDividendPayout: (amount: number, symbol: string) => void;
}

const Dividends: React.FC<DividendsProps> = ({ user, onDividendPayout }) => {
  const [isChecking, setIsChecking] = useState(false);
  const [report, setReport] = useState<string | null>(null);

  // Filter only dividend transactions
  const dividendTransactions = user.transactions.filter(t => t.type === 'DIVIDEND');

  // Group by Month for Chart
  const chartData = dividendTransactions.reduce((acc: {month: string, amount: number}[], curr) => {
    const date = new Date(curr.date);
    const monthKey = date.toLocaleString('de-DE', { month: 'short', year: '2-digit' });
    const existing = acc.find(item => item.month === monthKey);
    if (existing) {
      existing.amount += curr.amount;
    } else {
      acc.push({ month: monthKey, amount: curr.amount });
    }
    return acc;
  }, []).reverse(); 

  const handleCheckDividends = async () => {
    if (user.holdings.length === 0) {
      setReport("Keine Aktien im Portfolio zum Überprüfen.");
      return;
    }

    setIsChecking(true);
    setReport(null);

    // Call API to find real world ex-dates
    const newDividends = await checkDividends(user.holdings.map(h => ({ symbol: h.symbol, quantity: h.quantity })));
    
    if (newDividends.length > 0) {
      let totalPayout = 0;
      let msgParts: string[] = ["Gefundene Dividenden:\n"];
      let count = 0;
      
      for (const div of newDividends) {
        const holding = user.holdings.find(h => h.symbol === div.symbol);
        
        // Find the earliest BUY transaction for this asset to verify they held it
        const earliestBuy = user.transactions
            .filter(t => t.symbol === div.symbol && t.type === 'BUY')
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

        if (holding && earliestBuy) {
            const exDate = new Date(div.exDate);
            const buyDate = new Date(earliestBuy.date);
            
            // Normalize to midnight for fair comparison
            exDate.setHours(0,0,0,0);
            buyDate.setHours(0,0,0,0);

            // REALITY CHECK: Did user buy BEFORE the Ex-Date?
            if (buyDate < exDate) {
                const amount = div.amountPerShare * holding.quantity;
                onDividendPayout(amount, div.symbol);
                totalPayout += amount;
                msgParts.push(`✅ ${div.symbol}: $${amount.toFixed(2)} (Ex-Tag: ${div.exDate})`);
                count++;
            } else {
                msgParts.push(`❌ ${div.symbol}: Ex-Tag (${div.exDate}) war vor deinem Kaufdatum (${buyDate.toISOString().split('T')[0]}). Keine Berechtigung.`);
            }
        }
      }

      if (count > 0) {
          msgParts.push(`\nGesamt gutgeschrieben: $${totalPayout.toFixed(2)}`);
      } else if (msgParts.length === 1) {
          msgParts.push("Keine Berechtigungen für gefundene Ex-Tage (Kaufdatum zu spät).");
      }
      
      setReport(msgParts.join("\n"));
    } else {
      setReport("Keine Ex-Dividend Dates in den letzten 30 Tagen gefunden.");
    }
    
    setIsChecking(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Dividenden Historie</h2>
        <button
          onClick={handleCheckDividends}
          disabled={isChecking}
          className="bg-accent hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center disabled:opacity-50"
        >
          {isChecking ? (
            <span className="animate-pulse">Prüfe Ex-Tage...</span>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              Dividenden Prüfen
            </>
          )}
        </button>
      </div>

      {report && (
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-600 whitespace-pre-line text-sm font-mono leading-relaxed text-gray-700 dark:text-gray-300">
          {report}
        </div>
      )}

      {/* Chart */}
      <div className="bg-white dark:bg-gray-800/40 p-6 rounded-xl border border-gray-200 dark:border-gray-700 h-80 shadow-md dark:shadow-none">
        <h3 className="text-lg font-bold mb-4 text-gray-500 dark:text-gray-400">Monatliche Ausschüttungen</h3>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} strokeOpacity={0.2} />
              <XAxis dataKey="month" stroke="#9ca3af" axisLine={false} tickLine={false} />
              <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
              <Tooltip 
                cursor={{fill: 'rgba(55, 65, 81, 0.2)'}}
                contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.9)', borderColor: '#374151', color: '#f3f4f6' }}
                itemStyle={{ color: '#3b82f6' }}
              />
              <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500">
            Noch keine Dividendendaten vorhanden.
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800/40 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-md dark:shadow-none">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <th className="p-4 font-semibold text-gray-500 dark:text-gray-400">Datum</th>
              <th className="p-4 font-semibold text-gray-500 dark:text-gray-400">Asset</th>
              <th className="p-4 font-semibold text-gray-500 dark:text-gray-400 text-right">Betrag</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {dividendTransactions.length === 0 ? (
              <tr><td colSpan={3} className="p-6 text-center text-gray-500">Keine Ausschüttungen bisher.</td></tr>
            ) : (
              dividendTransactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="p-4 text-gray-700 dark:text-gray-300">{new Date(tx.date).toLocaleDateString()}</td>
                  <td className="p-4 font-bold text-gray-900 dark:text-white">{tx.symbol}</td>
                  <td className="p-4 text-right text-green-600 dark:text-green-400 font-mono">+${tx.amount.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dividends;