import React, { useState } from 'react';
import { User } from '../types';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface DashboardProps {
  user: User;
}

interface CardProps {
  title: string;
  value: string;
  subtext: string;
}

const Card: React.FC<CardProps> = ({ title, value, subtext }) => (
  <div className="bg-white dark:bg-gray-800/40 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/5 p-5 shadow-sm">
    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider mb-1">{title}</p>
    <p className="text-2xl font-bold text-gray-900 dark:text-white font-mono tracking-tight">
      {value}
    </p>
    <div className="mt-1 text-xs text-gray-500 dark:text-gray-500 font-medium">
       {subtext}
    </div>
  </div>
);

interface TimeButtonProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

const TimeButton: React.FC<TimeButtonProps> = ({ label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition-all ${
      active 
        ? 'bg-gray-200 dark:bg-white/10 text-gray-900 dark:text-white' 
        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'
    }`}
  >
    {label}
  </button>
);

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [timeRange, setTimeRange] = useState('1T'); // Default auf 1 Tag für "Live"-Gefühl
  const holdingsValue = user.holdings.reduce((sum, h) => sum + (h.quantity * (h.currentPrice || h.averageBuyPrice)), 0);
  const totalValue = user.cashBalance + holdingsValue;

  // CHART DATA FILTERING LOGIC
  const now = new Date();
  const allHistory = (user.portfolioHistory || []).map(p => ({
      date: p.date,
      // FIX: Wir nutzen p.value (Gesamtvermögen) statt p.assetsValue.
      // Dadurch wird ein Kauf (Cash -> Asset Tausch) nicht als Gewinn gewertet.
      value: p.value, 
      timestamp: new Date(p.date).getTime()
  }));

  // Filter based on selected Range
  let filteredData = allHistory;
  
  if (timeRange === '1T') {
      const startOfDay = new Date();
      startOfDay.setHours(0,0,0,0);
      filteredData = allHistory.filter(d => d.timestamp >= startOfDay.getTime());
      // Wenn keine Daten für heute da sind (erster Login), zeige den letzten bekannten Punkt als Startpunkt
      if (filteredData.length === 0 && allHistory.length > 0) {
          filteredData = [allHistory[allHistory.length - 1]];
      }
  } else if (timeRange === '1W') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      filteredData = allHistory.filter(d => d.timestamp >= weekAgo.getTime());
  } else if (timeRange === '1M') {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      filteredData = allHistory.filter(d => d.timestamp >= monthAgo.getTime());
  }

  // Calculate Performance for the chart stats (Total Net Worth Change)
  const currentVal = filteredData.length > 0 ? filteredData[filteredData.length - 1].value : 0;
  const startVal = filteredData.length > 0 ? filteredData[0].value : 0;
  
  const performanceAbs = currentVal - startVal;
  // Prevent division by zero
  const performancePct = startVal !== 0 ? (performanceAbs / startVal) * 100 : 0;
  const isPositive = performanceAbs >= 0;

  // X-Axis Formatter
  const formatXAxis = (tickItem: string) => {
      const date = new Date(tickItem);
      if (timeRange === '1T') {
          return date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      } else {
          return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
      }
  };

  return (
    <div className="animate-fade-in pt-2 md:pt-0">
      
      {/* Top Header Section: Total Net Worth (Big Number) & Asset Performance (Small) */}
      <div className="flex flex-col items-start mb-2 px-2 md:px-0">
         <div className="flex items-center gap-2 mb-1">
             <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">Gesamtvermögen</span>
             <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
         </div>
         <h1 className="text-5xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">
            ${totalValue.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
         </h1>
         <div className="flex items-center gap-2">
             <span className={`inline-flex items-center text-sm font-bold px-2 py-0.5 rounded-md ${isPositive ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'}`}>
                {isPositive ? '+' : ''}{performancePct.toFixed(2).replace('.', ',')}%
             </span>
             <span className={`text-sm font-semibold ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                 ({timeRange})
             </span>
         </div>
      </div>

      {/* Chart Section - Directly on background */}
      <div className="h-72 w-full -ml-2 mb-4 relative z-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredData}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} strokeOpacity={0.1} />
              
              <XAxis 
                dataKey="date" 
                hide={true} // Hidden for cleaner look, tooltip shows exact time
                tickFormatter={formatXAxis}
              />
              <YAxis 
                hide={true} 
                domain={['auto', 'auto']} // Auto-scale to show micro-movements of total worth
              />
              <Tooltip 
                contentStyle={{ 
                    backgroundColor: 'rgba(31, 41, 55, 0.9)', 
                    backdropFilter: 'blur(8px)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    color: '#f3f4f6', 
                    borderRadius: '12px',
                    fontSize: '12px',
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                }}
                itemStyle={{ color: isPositive ? '#10b981' : '#ef4444', fontWeight: 'bold' }}
                formatter={(value: number) => [`$${value.toLocaleString()}`, 'Portfolio']}
                labelFormatter={(label) => formatXAxis(label)}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke={isPositive ? "#10b981" : "#ef4444"} 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorValue)" 
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
      </div>

      {/* Time Filters */}
      <div className="flex justify-between md:justify-start md:gap-4 px-2 mb-8 bg-gray-100/50 dark:bg-white/5 p-1.5 rounded-xl backdrop-blur-sm mx-2 md:mx-0">
         {['1T', '1W', '1M', 'YTD', '1J', 'Max'].map(t => (
             <TimeButton key={t} label={t} active={timeRange === t} onClick={() => setTimeRange(t)} />
         ))}
      </div>

      {/* Stats Cards (Moved below) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-2 md:px-0 mb-8">
        <Card 
          title="Verfügbares Cash" 
          value={`$${user.cashBalance.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtext="Bereit zum Investieren"
        />
        <Card 
          title="Investiertes Kapital" 
          value={`$${holdingsValue.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtext={`${user.holdings.length} aktive Positionen`}
        />
      </div>

    </div>
  );
};

export default Dashboard;