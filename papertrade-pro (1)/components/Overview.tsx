import React, { useState } from 'react';
import { User } from '../types';
import { checkDividends } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';

interface OverviewProps {
  user: User;
  onDividendPayout: (amount: number, symbol: string) => void;
}

const Overview: React.FC<OverviewProps> = ({ user, onDividendPayout }) => {
  const [isChecking, setIsChecking] = useState(false);
  const [report, setReport] = useState<string | null>(null);

  // --- ALLOCATION LOGIC ---
  const allocationData = user.holdings.reduce((acc, curr) => {
    const value = curr.quantity * (curr.currentPrice || curr.averageBuyPrice);
    const type = curr.type;
    const existing = acc.find(a => a.name === type);
    if (existing) {
      existing.value += value;
    } else {
      acc.push({ name: type, value });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  const COLORS = {
    'STOCK': '#f97316', // Orange (Primary)
    'ETF': '#3b82f6',   // Blue
    'CRYPTO': '#8b5cf6' // Violet
  };

  const RADIAN = Math.PI / 180;
  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (percent > 0.05) ? (
      <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold shadow-sm">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    ) : null;
  };

  // --- DIVIDEND LOGIC ---
  const dividendTransactions = user.transactions.filter(t => t.type === 'DIVIDEND');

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

    const newDividends = await checkDividends(user.holdings.map(h => ({ symbol: h.symbol, quantity: h.quantity })));
    
    if (newDividends.length > 0) {
      let totalPayout = 0;
      let msgParts: string[] = ["Gefundene Dividenden:\n"];
      let count = 0;
      
      for (const div of newDividends) {
        const holding = user.holdings.find(h => h.symbol === div.symbol);
        const earliestBuy = user.transactions
            .filter(t => t.symbol === div.symbol && t.type === 'BUY')
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

        if (holding && earliestBuy) {
            const exDate = new Date(div.exDate);
            const buyDate = new Date(earliestBuy.date);
            exDate.setHours(0,0,0,0);
            buyDate.setHours(0,0,0,0);

            if (buyDate < exDate) {
                const amount = div.amountPerShare * holding.quantity;
                onDividendPayout(amount, div.symbol);
                totalPayout += amount;
                msgParts.push(`✅ ${div.symbol}: $${amount.toFixed(2)} (Ex-Tag: ${div.exDate})`);
                count++;
            } else {
                msgParts.push(`❌ ${div.symbol}: Ex-Tag (${div.exDate}) war vor Kaufdatum.`);
            }
        }
      }

      if (count > 0) msgParts.push(`\nGesamt gutgeschrieben: $${totalPayout.toFixed(2)}`);
      else if (msgParts.length === 1) msgParts.push("Keine Berechtigungen (Kaufdatum zu spät).");
      
      setReport(msgParts.join("\n"));
    } else {
      setReport("Keine Ex-Dividend Dates in den letzten 30 Tagen.");
    }
    setIsChecking(false);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <header>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Vermögensübersicht</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Asset Allokation und Dividenden Historie.</p>
      </header>

      {/* Asset Allocation Chart */}
      <div className="bg-white dark:bg-gray-800/40 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/5 p-6 shadow-xl">
         <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Asset Allokation</h3>
         <div className="h-64 w-full flex items-center justify-center">
             {allocationData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={allocationData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            fill="#8884d8"
                            paddingAngle={5}
                            dataKey="value"
                            labelLine={false}
                            label={renderCustomizedLabel}
                        >
                            {allocationData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#9ca3af'} strokeWidth={0} />
                            ))}
                        </Pie>
                        <Tooltip 
                             formatter={(value: number) => `$${value.toLocaleString()}`}
                             contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.9)', borderColor: '#374151', color: '#f3f4f6', borderRadius: '8px' }}
                        />
                        <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                 </ResponsiveContainer>
             ) : (
                 <p className="text-gray-500">Keine Assets investiert.</p>
             )}
         </div>
      </div>

      <div className="w-full border-t border-gray-200 dark:border-white/10 my-8"></div>

      {/* Dividends Section */}
      <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Dividenden</h3>
            <button
            onClick={handleCheckDividends}
            disabled={isChecking}
            className="bg-primary hover:bg-orange-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center disabled:opacity-50 shadow-lg shadow-primary/20"
            >
            {isChecking ? (
                <span className="animate-pulse">Prüfe...</span>
            ) : (
                <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                Prüfen
                </>
            )}
            </button>
        </div>

        {report && (
            <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-600 whitespace-pre-line text-sm font-mono leading-relaxed text-gray-700 dark:text-gray-300">
            {report}
            </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart */}
            <div className="bg-white dark:bg-gray-800/40 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-80 shadow-md">
                <h4 className="text-sm font-bold uppercase text-gray-500 dark:text-gray-400 mb-4">Monatsverlauf</h4>
                {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} strokeOpacity={0.1} />
                    <XAxis dataKey="month" stroke="#9ca3af" axisLine={false} tickLine={false} />
                    <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
                    <Tooltip 
                        cursor={{fill: 'rgba(55, 65, 81, 0.2)'}}
                        contentStyle={{ backgroundColor: 'rgba(31, 41, 55, 0.9)', borderColor: '#374151', color: '#f3f4f6' }}
                        itemStyle={{ color: '#f97316' }}
                    />
                    <Bar dataKey="amount" fill="#f97316" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
                ) : (
                <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500 text-sm">
                    Keine Daten vorhanden.
                </div>
                )}
            </div>

            {/* List */}
            <div className="bg-white dark:bg-gray-800/40 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-md h-80 overflow-y-auto">
                <table className="w-full text-left">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900 z-10">
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="p-4 font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase">Datum</th>
                    <th className="p-4 font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase">Asset</th>
                    <th className="p-4 font-semibold text-gray-500 dark:text-gray-400 text-xs uppercase text-right">Betrag</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {dividendTransactions.length === 0 ? (
                    <tr><td colSpan={3} className="p-6 text-center text-gray-500 text-sm">Keine Ausschüttungen.</td></tr>
                    ) : (
                    dividendTransactions.map((tx) => (
                        <tr key={tx.id}>
                        <td className="p-4 text-gray-700 dark:text-gray-300 text-sm">{new Date(tx.date).toLocaleDateString()}</td>
                        <td className="p-4 font-bold text-gray-900 dark:text-white text-sm">{tx.symbol}</td>
                        <td className="p-4 text-right text-green-600 dark:text-green-400 font-mono text-sm font-bold">+${tx.amount.toFixed(2)}</td>
                        </tr>
                    ))
                    )}
                </tbody>
                </table>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Overview;