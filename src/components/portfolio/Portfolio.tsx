import { Briefcase, TrendingUp, TrendingDown, X, ArrowRight } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';
import type { Page } from '../../types';

interface PortfolioProps {
  onNavigate: (page: Page) => void;
}

export default function Portfolio({ onNavigate }: PortfolioProps) {
  const { positions, trades, wallet, closePosition, setSelectedAsset, assets } = useTrading();

  const closedTrades = trades.filter(t => t.status === 'closed');
  const totalPnl = closedTrades.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const unrealizedPnl = positions.reduce((sum, p) => sum + (p.unrealizedPnl ?? 0), 0);

  const assetsBySymbol: Record<string, { qty: number; avgEntry: number; type: string; totalCost: number }> = {};
  for (const pos of positions) {
    if (!assetsBySymbol[pos.symbol]) {
      assetsBySymbol[pos.symbol] = { qty: 0, avgEntry: 0, type: pos.asset_type, totalCost: 0 };
    }
    assetsBySymbol[pos.symbol].qty += pos.quantity;
    assetsBySymbol[pos.symbol].totalCost += pos.entry_price * pos.quantity;
    assetsBySymbol[pos.symbol].avgEntry = assetsBySymbol[pos.symbol].totalCost / assetsBySymbol[pos.symbol].qty;
  }

  const holdings = Object.entries(assetsBySymbol).map(([symbol, data]) => {
    const asset = assets.find(a => a.symbol === symbol);
    const currentPrice = asset?.price ?? data.avgEntry;
    const pnl = (currentPrice - data.avgEntry) * data.qty;
    const pnlPct = (pnl / data.totalCost) * 100;
    return { symbol, ...data, currentPrice, pnl, pnlPct };
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white font-bold text-xl mb-1">Portfolio</h2>
        <p className="text-gray-500 text-sm">Your holdings and performance overview.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Balance', value: `$${(wallet?.balance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'text-white' },
          { label: 'Open Positions', value: String(positions.length), color: 'text-blue-400' },
          { label: 'Unrealized P&L', value: `${unrealizedPnl >= 0 ? '+' : ''}$${unrealizedPnl.toFixed(2)}`, color: unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400' },
          { label: 'Realized P&L', value: `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)}`, color: totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-[#111827] border border-[#1e2538] rounded-2xl p-4">
            <p className="text-gray-500 text-xs mb-2">{label}</p>
            <p className={`text-xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Briefcase size={16} className="text-emerald-400" />
            <span className="text-white font-semibold text-sm">Open Positions</span>
            <span className="bg-[#1e2538] text-gray-400 text-xs px-2 py-0.5 rounded-full">{positions.length}</span>
          </div>
          <button onClick={() => onNavigate('trading')} className="text-emerald-400 hover:text-emerald-300 text-xs flex items-center gap-1">
            Trade <ArrowRight size={12} />
          </button>
        </div>

        {positions.length === 0 ? (
          <div className="text-center py-10">
            <Briefcase size={32} className="text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm mb-2">No open positions</p>
            <button onClick={() => onNavigate('trading')} className="bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors">
              Start Trading
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-[#1e2538]">
                  <th className="text-left pb-3">Asset</th>
                  <th className="text-right pb-3">Quantity</th>
                  <th className="text-right pb-3">Avg Entry</th>
                  <th className="text-right pb-3">Current</th>
                  <th className="text-right pb-3">P&L</th>
                  <th className="text-right pb-3">%</th>
                  <th className="text-right pb-3">Side</th>
                  <th className="text-right pb-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2538]">
                {positions.map(p => {
                  const pnl = p.unrealizedPnl ?? 0;
                  const pnlPct = p.entry_price > 0 ? (pnl / (p.entry_price * p.quantity)) * 100 : 0;
                  const asset = assets.find(a => a.symbol === p.symbol);
                  return (
                    <tr key={p.id} className="text-xs hover:bg-[#0f1117] transition-colors">
                      <td className="py-3">
                        <button
                          onClick={() => { if (asset) { setSelectedAsset(asset); onNavigate('trading'); } }}
                          className="flex items-center gap-2 group"
                        >
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${p.asset_type === 'crypto' ? 'bg-orange-500/10 text-orange-400' : p.asset_type === 'forex' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                            {p.symbol.slice(0, 2)}
                          </div>
                          <div>
                            <p className="text-white font-medium group-hover:text-emerald-400 transition-colors">{p.symbol}</p>
                            <p className="text-gray-600">{p.asset_type}</p>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 text-right text-gray-400">{Number(p.quantity).toFixed(4).replace(/\.?0+$/, '')}</td>
                      <td className="py-3 text-right text-gray-400 font-mono">${p.entry_price.toFixed(p.entry_price < 10 ? 4 : 2)}</td>
                      <td className="py-3 text-right text-white font-mono">${(p.currentPrice ?? p.entry_price).toFixed(p.entry_price < 10 ? 4 : 2)}</td>
                      <td className={`py-3 text-right font-medium ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
                      </td>
                      <td className={`py-3 text-right ${pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%
                      </td>
                      <td className="py-3 text-right">
                        <span className={`flex items-center justify-end gap-1 font-medium ${p.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}`}>
                          {p.side === 'buy' ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                          {p.side.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => closePosition(p.id)}
                          className="flex items-center gap-1 ml-auto bg-red-500/10 hover:bg-red-500/20 text-red-400 px-2 py-1 rounded-lg transition-colors"
                        >
                          <X size={11} /> Close
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {holdings.length > 0 && (
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-4">Holdings Summary</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {holdings.map(h => {
              const pct = Math.min(Math.abs(h.pnlPct), 100);
              return (
                <div key={h.symbol} className="bg-[#0b0e1a] rounded-xl p-4 border border-[#1e2538]">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${h.type === 'crypto' ? 'bg-orange-500/10 text-orange-400' : h.type === 'forex' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                        {h.symbol.slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-white text-xs font-medium">{h.symbol}</p>
                        <p className="text-gray-600 text-xs">{h.qty.toFixed(4).replace(/\.?0+$/, '')} units</p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium ${h.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {h.pnl >= 0 ? '+' : ''}${h.pnl.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#1e2538] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${h.pnl >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-2 text-xs">
                    <span className="text-gray-600">Entry: ${h.avgEntry.toFixed(2)}</span>
                    <span className={h.pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>{h.pnlPct >= 0 ? '+' : ''}{h.pnlPct.toFixed(2)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <p className="text-white font-semibold text-sm mb-4">Trade History</p>
        {closedTrades.length === 0 ? (
          <p className="text-gray-600 text-xs text-center py-4">No closed trades yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-[#1e2538]">
                  <th className="text-left pb-2">Symbol</th>
                  <th className="text-left pb-2">Side</th>
                  <th className="text-right pb-2">Qty</th>
                  <th className="text-right pb-2">Entry</th>
                  <th className="text-right pb-2">Exit</th>
                  <th className="text-right pb-2">P&L</th>
                  <th className="text-right pb-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2538]">
                {closedTrades.slice(0, 20).map(t => (
                  <tr key={t.id} className="text-xs">
                    <td className="py-2.5 text-white font-medium">{t.symbol}</td>
                    <td className={`py-2.5 font-medium ${t.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}`}>{t.side.toUpperCase()}</td>
                    <td className="py-2.5 text-right text-gray-400">{t.quantity}</td>
                    <td className="py-2.5 text-right text-gray-400 font-mono">${t.entry_price.toFixed(2)}</td>
                    <td className="py-2.5 text-right text-gray-400 font-mono">{t.exit_price ? `$${t.exit_price.toFixed(2)}` : '-'}</td>
                    <td className={`py-2.5 text-right font-medium ${(t.pnl ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {(t.pnl ?? 0) >= 0 ? '+' : ''}${(t.pnl ?? 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-gray-600">{new Date(t.closed_at ?? t.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
