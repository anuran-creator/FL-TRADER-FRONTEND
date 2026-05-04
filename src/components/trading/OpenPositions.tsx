import { X, TrendingUp, TrendingDown } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';

export default function OpenPositions() {
  const { positions, closePosition } = useTrading();

  if (positions.length === 0) {
    return (
      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <p className="text-white font-semibold text-sm mb-3">Open Positions</p>
        <p className="text-gray-600 text-xs text-center py-4">No open positions. Place a trade to get started.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
      <p className="text-white font-semibold text-sm mb-3">Open Positions ({positions.length})</p>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-gray-500 text-xs border-b border-[#1e2538]">
              <th className="text-left pb-2">Symbol</th>
              <th className="text-left pb-2">Side</th>
              <th className="text-right pb-2">Qty</th>
              <th className="text-right pb-2">Entry</th>
              <th className="text-right pb-2">Current</th>
              <th className="text-right pb-2">P&L</th>
              <th className="text-right pb-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e2538]">
            {positions.map(p => {
              const pnl = p.unrealizedPnl ?? 0;
              const pnlPct = p.entry_price > 0 ? (pnl / (p.entry_price * p.quantity)) * 100 : 0;
              return (
                <tr key={p.id} className="text-xs">
                  <td className="py-2.5">
                    <span className="text-white font-medium">{p.symbol}</span>
                    <span className="text-gray-600 ml-1">{p.asset_type}</span>
                  </td>
                  <td className="py-2.5">
                    <span className={`flex items-center gap-1 font-medium ${p.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {p.side === 'buy' ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {p.side.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-2.5 text-right text-gray-400">{p.quantity}</td>
                  <td className="py-2.5 text-right text-gray-400 font-mono">${p.entry_price.toFixed(p.entry_price < 10 ? 4 : 2)}</td>
                  <td className="py-2.5 text-right text-white font-mono">${(p.currentPrice ?? p.entry_price).toFixed(p.entry_price < 10 ? 4 : 2)}</td>
                  <td className={`py-2.5 text-right font-medium ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    <div>{pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}</div>
                    <div className="text-xs opacity-70">{pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%</div>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => closePosition(p.id)}
                      className="flex items-center gap-1 ml-auto bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs px-2 py-1 rounded-lg transition-colors"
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
    </div>
  );
}
