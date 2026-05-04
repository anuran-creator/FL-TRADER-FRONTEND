import { BarChart2, TrendingUp, TrendingDown, Target, Activity, Award } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';

export default function Analytics() {
  const { trades } = useTrading();

  const closed = trades.filter(t => t.status === 'closed');
  const wins = closed.filter(t => (t.pnl ?? 0) > 0);
  const losses = closed.filter(t => (t.pnl ?? 0) < 0);
  const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : 0;
  const totalPnl = closed.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const avgWin = wins.length > 0 ? wins.reduce((sum, t) => sum + (t.pnl ?? 0), 0) / wins.length : 0;
  const avgLoss = losses.length > 0 ? losses.reduce((sum, t) => sum + (t.pnl ?? 0), 0) / losses.length : 0;
  const profitFactor = Math.abs(avgLoss) > 0 ? avgWin / Math.abs(avgLoss) : 0;
  const bestTrade = closed.length > 0 ? Math.max(...closed.map(t => t.pnl ?? 0)) : 0;
  const worstTrade = closed.length > 0 ? Math.min(...closed.map(t => t.pnl ?? 0)) : 0;

  const byType = closed.reduce((acc, t) => {
    if (!acc[t.asset_type]) acc[t.asset_type] = { count: 0, pnl: 0 };
    acc[t.asset_type].count++;
    acc[t.asset_type].pnl += t.pnl ?? 0;
    return acc;
  }, {} as Record<string, { count: number; pnl: number }>);

  const pnlSeries = closed.slice(-20).reduce<{ label: string; cumPnl: number }[]>((acc, t, i) => {
    const prev = acc[i - 1]?.cumPnl ?? 0;
    acc.push({ label: String(i + 1), cumPnl: prev + (t.pnl ?? 0) });
    return acc;
  }, []);

  const maxCum = Math.max(...pnlSeries.map(p => Math.abs(p.cumPnl)), 1);

  const stats = [
    { label: 'Total Trades', value: String(closed.length), icon: Activity, color: 'blue' },
    { label: 'Win Rate', value: `${winRate.toFixed(1)}%`, icon: Target, color: winRate >= 50 ? 'emerald' : 'orange' },
    { label: 'Total P&L', value: `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)}`, icon: TrendingUp, color: totalPnl >= 0 ? 'emerald' : 'red' },
    { label: 'Profit Factor', value: profitFactor.toFixed(2), icon: Award, color: profitFactor >= 1 ? 'emerald' : 'red' },
    { label: 'Avg Win', value: `+$${avgWin.toFixed(2)}`, icon: TrendingUp, color: 'emerald' },
    { label: 'Avg Loss', value: `$${avgLoss.toFixed(2)}`, icon: TrendingDown, color: 'red' },
    { label: 'Best Trade', value: `+$${bestTrade.toFixed(2)}`, icon: TrendingUp, color: 'emerald' },
    { label: 'Worst Trade', value: `$${worstTrade.toFixed(2)}`, icon: TrendingDown, color: 'red' },
  ];

  const colorMap: Record<string, string> = {
    emerald: 'text-emerald-400',
    red: 'text-red-400',
    orange: 'text-orange-400',
    blue: 'text-blue-400',
  };
  const bgMap: Record<string, string> = {
    emerald: 'bg-emerald-500/10',
    red: 'bg-red-500/10',
    orange: 'bg-orange-500/10',
    blue: 'bg-blue-500/10',
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white font-bold text-xl mb-1">Analytics</h2>
        <p className="text-gray-500 text-sm">Detailed breakdown of your trading performance.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-[#111827] border border-[#1e2538] rounded-2xl p-4">
            <div className={`w-8 h-8 ${bgMap[color]} rounded-lg flex items-center justify-center mb-3`}>
              <Icon size={16} className={colorMap[color]} />
            </div>
            <p className={`text-xl font-bold ${colorMap[color]}`}>{value}</p>
            <p className="text-gray-500 text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {pnlSeries.length > 1 && (
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 size={16} className="text-blue-400" />
            <span className="text-white font-semibold text-sm">Cumulative P&L (Last 20 Trades)</span>
          </div>
          <div className="flex items-end gap-1 h-32">
            {pnlSeries.map((point, i) => {
              const height = Math.abs(point.cumPnl) / maxCum * 100;
              const isPositive = point.cumPnl >= 0;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#1e2538] text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    ${point.cumPnl.toFixed(2)}
                  </div>
                  <div className="w-full flex flex-col justify-end" style={{ height: '128px' }}>
                    <div
                      className={`w-full rounded-t-sm transition-all ${isPositive ? 'bg-emerald-500/70 hover:bg-emerald-500' : 'bg-red-500/70 hover:bg-red-500'}`}
                      style={{ height: `${Math.max(height, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-600">
            <span>Trade 1</span>
            <span>Trade {pnlSeries.length}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-4">Win/Loss Breakdown</p>
          {closed.length === 0 ? (
            <p className="text-gray-600 text-xs text-center py-4">No closed trades yet.</p>
          ) : (
            <>
              <div className="flex items-center justify-center gap-8 mb-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-emerald-400">{wins.length}</p>
                  <p className="text-gray-500 text-xs">Wins</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-red-400">{losses.length}</p>
                  <p className="text-gray-500 text-xs">Losses</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-gray-400">{closed.length - wins.length - losses.length}</p>
                  <p className="text-gray-500 text-xs">Break Even</p>
                </div>
              </div>
              <div className="h-2 bg-[#1e2538] rounded-full overflow-hidden flex">
                <div className="bg-emerald-500 h-full" style={{ width: `${winRate}%` }} />
                <div className="bg-red-500 h-full" style={{ width: `${(losses.length / closed.length) * 100}%` }} />
              </div>
              <div className="flex justify-between mt-1 text-xs">
                <span className="text-emerald-400">{winRate.toFixed(1)}% win</span>
                <span className="text-red-400">{((losses.length / closed.length) * 100).toFixed(1)}% loss</span>
              </div>
            </>
          )}
        </div>

        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-4">Performance by Asset Type</p>
          {Object.keys(byType).length === 0 ? (
            <p className="text-gray-600 text-xs text-center py-4">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(byType).map(([type, data]) => {
                const colorClass = type === 'crypto' ? 'text-orange-400 bg-orange-500/10' : type === 'forex' ? 'text-blue-400 bg-blue-500/10' : 'text-emerald-400 bg-emerald-500/10';
                return (
                  <div key={type} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </div>
                      <span className="text-gray-500 text-xs">{data.count} trades</span>
                    </div>
                    <span className={`text-sm font-medium ${data.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {closed.length > 0 && (
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-4">Recent Trade Log</p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-[#1e2538]">
                  <th className="text-left pb-2">Symbol</th>
                  <th className="text-left pb-2">Side</th>
                  <th className="text-right pb-2">Entry</th>
                  <th className="text-right pb-2">Exit</th>
                  <th className="text-right pb-2">P&L</th>
                  <th className="text-right pb-2">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2538]">
                {closed.slice(0, 15).map(t => (
                  <tr key={t.id} className="text-xs">
                    <td className="py-2 text-white font-medium">{t.symbol}</td>
                    <td className={`py-2 ${t.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}`}>{t.side.toUpperCase()}</td>
                    <td className="py-2 text-right text-gray-400 font-mono">${t.entry_price.toFixed(2)}</td>
                    <td className="py-2 text-right text-gray-400 font-mono">{t.exit_price ? `$${t.exit_price.toFixed(2)}` : '-'}</td>
                    <td className={`py-2 text-right font-medium ${(t.pnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {(t.pnl ?? 0) >= 0 ? '+' : ''}${(t.pnl ?? 0).toFixed(2)}
                    </td>
                    <td className="py-2 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${(t.pnl ?? 0) > 0 ? 'bg-emerald-500/10 text-emerald-400' : (t.pnl ?? 0) < 0 ? 'bg-red-500/10 text-red-400' : 'bg-gray-500/10 text-gray-400'}`}>
                        {(t.pnl ?? 0) > 0 ? 'Win' : (t.pnl ?? 0) < 0 ? 'Loss' : 'Even'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
