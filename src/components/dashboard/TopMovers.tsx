import { TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';
import type { Page } from '../../types';

interface TopMoversProps {
  onNavigate: (page: Page) => void;
}

export default function TopMovers({ onNavigate }: TopMoversProps) {
  const { assets, setSelectedAsset } = useTrading();

  const sorted = [...assets].sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
  const gainers = sorted.filter(a => a.changePercent > 0).slice(0, 4);
  const losers = sorted.filter(a => a.changePercent < 0).slice(0, 4);

  const AssetRow = ({ asset }: { asset: typeof assets[0] }) => (
    <button
      onClick={() => { setSelectedAsset(asset); onNavigate('trading'); }}
      className="flex items-center justify-between w-full py-2.5 px-3 hover:bg-[#151929] rounded-xl transition-colors group"
    >
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${asset.type === 'crypto' ? 'bg-orange-500/10 text-orange-400' : asset.type === 'forex' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
          {asset.symbol.slice(0, 2)}
        </div>
        <div className="text-left">
          <p className="text-white text-xs font-medium">{asset.symbol}</p>
          <p className="text-gray-600 text-xs">{asset.name.split(' ').slice(0, 2).join(' ')}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-white text-xs font-mono">
          ${asset.price.toLocaleString('en-US', { minimumFractionDigits: asset.type === 'forex' ? 4 : 2, maximumFractionDigits: asset.type === 'forex' ? 4 : 2 })}
        </p>
        <div className={`flex items-center justify-end gap-0.5 text-xs font-medium ${asset.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {asset.changePercent >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {Math.abs(asset.changePercent).toFixed(2)}%
        </div>
      </div>
    </button>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-emerald-400" />
            <span className="text-white font-semibold text-sm">Top Gainers</span>
          </div>
          <button onClick={() => onNavigate('trading')} className="text-gray-500 hover:text-emerald-400 transition-colors">
            <ArrowRight size={15} />
          </button>
        </div>
        <div className="space-y-1">
          {gainers.map(a => <AssetRow key={a.symbol} asset={a} />)}
        </div>
      </div>

      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingDown size={16} className="text-red-400" />
            <span className="text-white font-semibold text-sm">Top Losers</span>
          </div>
          <button onClick={() => onNavigate('trading')} className="text-gray-500 hover:text-red-400 transition-colors">
            <ArrowRight size={15} />
          </button>
        </div>
        <div className="space-y-1">
          {losers.map(a => <AssetRow key={a.symbol} asset={a} />)}
        </div>
      </div>
    </div>
  );
}
