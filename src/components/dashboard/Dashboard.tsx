import { TrendingUp, TrendingDown, Activity, BarChart2, Briefcase, Target } from 'lucide-react';
import WalletCard from './WalletCard';
import TopMovers from './TopMovers';
import { useTrading } from '../../context/TradingContext';
import type { Page } from '../../types';

interface DashboardProps {
  onNavigate: (page: Page) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { wallet, positions, trades } = useTrading();

  const closedTrades = trades.filter(t => t.status === 'closed');
  const totalPnl = closedTrades.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const winningTrades = closedTrades.filter(t => (t.pnl ?? 0) > 0);
  const winRate = closedTrades.length > 0 ? (winningTrades.length / closedTrades.length) * 100 : 0;
  const unrealizedPnl = positions.reduce((sum, p) => sum + (p.unrealizedPnl ?? 0), 0);

  const stats = [
    {
      label: 'Portfolio Value',
      value: wallet ? `$${((wallet.balance) + unrealizedPnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-',
      sub: wallet ? `Starting: $${wallet.total_deposited.toLocaleString()}` : '',
      icon: Briefcase,
      color: 'emerald',
    },
    {
      label: 'Total P&L',
      value: `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: `${closedTrades.length} closed trades`,
      icon: TrendingUp,
      color: totalPnl >= 0 ? 'emerald' : 'red',
    },
    {
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      sub: `${winningTrades.length}W / ${closedTrades.length - winningTrades.length}L`,
      icon: Target,
      color: winRate >= 50 ? 'emerald' : 'orange',
    },
    {
      label: 'Open Positions',
      value: String(positions.length),
      sub: `Unrealized: ${unrealizedPnl >= 0 ? '+' : ''}$${unrealizedPnl.toFixed(2)}`,
      icon: Activity,
      color: 'blue',
    },
  ];

  const colorMap: Record<string, { bg: string; text: string; icon: string }> = {
    emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', icon: 'text-emerald-400' },
    red: { bg: 'bg-red-500/10', text: 'text-red-400', icon: 'text-red-400' },
    orange: { bg: 'bg-orange-500/10', text: 'text-orange-400', icon: 'text-orange-400' },
    blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', icon: 'text-blue-400' },
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white font-bold text-xl mb-1">Overview</h2>
        <p className="text-gray-500 text-sm">Welcome back. Here's your trading summary.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(({ label, value, sub, icon: Icon, color }) => {
          const c = colorMap[color] || colorMap.emerald;
          return (
            <div key={label} className="bg-[#111827] border border-[#1e2538] rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-8 h-8 ${c.bg} rounded-lg flex items-center justify-center`}>
                  <Icon size={16} className={c.icon} />
                </div>
              </div>
              <p className={`text-xl font-bold mb-0.5 ${c.text}`}>{value}</p>
              <p className="text-gray-500 text-xs">{label}</p>
              <p className="text-gray-600 text-xs mt-1">{sub}</p>
            </div>
          );
        })}
      </div>

      <WalletCard />

      <TopMovers onNavigate={onNavigate} />

      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 size={16} className="text-blue-400" />
          <span className="text-white font-semibold text-sm">Recent Trades</span>
        </div>

        {trades.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 text-sm">No trades yet. Start trading to see your history here.</p>
            <button onClick={() => onNavigate('trading')} className="mt-3 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors">
              Start Trading
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-[#1e2538]">
                  <th className="text-left pb-3">Symbol</th>
                  <th className="text-left pb-3">Side</th>
                  <th className="text-right pb-3">Qty</th>
                  <th className="text-right pb-3">Entry</th>
                  <th className="text-right pb-3">P&L</th>
                  <th className="text-right pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2538]">
                {trades.slice(0, 8).map(t => (
                  <tr key={t.id} className="text-xs">
                    <td className="py-2.5 text-white font-medium">{t.symbol}</td>
                    <td className={`py-2.5 font-medium ${t.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}`}>{t.side.toUpperCase()}</td>
                    <td className="py-2.5 text-right text-gray-400">{t.quantity}</td>
                    <td className="py-2.5 text-right text-gray-400">${t.entry_price.toFixed(2)}</td>
                    <td className={`py-2.5 text-right font-medium ${t.status === 'open' ? 'text-gray-500' : (t.pnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {t.status === 'open' ? '-' : `${(t.pnl ?? 0) >= 0 ? '+' : ''}$${(t.pnl ?? 0).toFixed(2)}`}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${t.status === 'open' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-gray-500/10 text-gray-400'}`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={16} className="text-emerald-400" />
            <span className="text-white font-semibold text-sm">Market Summary</span>
          </div>
          <div className="space-y-2">
            {[
              { label: 'Stocks', status: 'Market Open', color: 'emerald' },
              { label: 'Forex', status: '24/5 Trading', color: 'blue' },
              { label: 'Crypto', status: '24/7 Trading', color: 'orange' },
            ].map(({ label, status, color }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-[#1e2538] last:border-0">
                <span className="text-gray-400 text-xs">{label}</span>
                <span className={`flex items-center gap-1.5 text-xs font-medium ${color === 'emerald' ? 'text-emerald-400' : color === 'blue' ? 'text-blue-400' : 'text-orange-400'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${color === 'emerald' ? 'bg-emerald-400' : color === 'blue' ? 'bg-blue-400' : 'bg-orange-400'}`} />
                  {status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Target size={16} className="text-blue-400" />
            <span className="text-white font-semibold text-sm">Quick Stats</span>
          </div>
          <div className="space-y-2">
            {[
              { label: 'Best Trade', value: closedTrades.length > 0 ? `+$${Math.max(...closedTrades.map(t => t.pnl ?? 0)).toFixed(2)}` : '-', color: 'text-emerald-400' },
              { label: 'Worst Trade', value: closedTrades.length > 0 ? `$${Math.min(...closedTrades.map(t => t.pnl ?? 0)).toFixed(2)}` : '-', color: 'text-red-400' },
              { label: 'Avg. Trade P&L', value: closedTrades.length > 0 ? `$${(totalPnl / closedTrades.length).toFixed(2)}` : '-', color: 'text-gray-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-[#1e2538] last:border-0">
                <span className="text-gray-400 text-xs">{label}</span>
                <span className={`text-xs font-medium ${color}`}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
