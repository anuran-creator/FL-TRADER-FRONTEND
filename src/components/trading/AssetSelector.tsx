import { useState, useEffect } from 'react';
import { Search, Star } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';
import type { AssetType, Asset } from '../../types';

interface AssetSelectorProps {
  onSelect: (asset: Asset) => void;
  selectedSymbol: string;
}

const TABS: { label: string; type: AssetType | 'all' }[] = [
  { label: 'All', type: 'all' },
  { label: 'Stocks', type: 'stock' },
  { label: 'Forex', type: 'forex' },
  { label: 'Crypto', type: 'crypto' },
];

export default function AssetSelector({ onSelect, selectedSymbol }: AssetSelectorProps) {
  const { assets, watchlist, addToWatchlist, removeFromWatchlist } = useTrading();
  const [activeTab, setActiveTab] = useState<AssetType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [liveForex, setLiveForex] = useState<Asset[]>([]);

  // FIX: Forex fetch with timeout and silent fallback
  useEffect(() => {
    const BACKEND_URL =
      (import.meta.env.VITE_BACKEND_URL as string | undefined) || 'http://localhost:5000';

    const loadForex = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        const res = await fetch(`${BACKEND_URL}/api/forex`, { signal: controller.signal });
        clearTimeout(timeout);

        if (!res.ok) return;

        const data = await res.json();
        const formatted: Asset[] = data.map((item: any) => ({
          symbol: item.symbol,
          name: item.symbol,
          price: item.price,
          change: 0,
          changePercent: 0,
          type: 'forex' as AssetType,
        }));
        setLiveForex(formatted);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.warn('Forex API unavailable — using mock forex data.');
        }
        // Silently fall back to mock forex (already in assets)
      }
    };

    loadForex();
  }, []);

  // Merge: replace mock forex with live if available
  const combinedAssets: Asset[] = liveForex.length > 0
    ? [...assets.filter(a => a.type !== 'forex'), ...liveForex]
    : assets;

  const filtered = combinedAssets.filter(a => {
    const matchType = activeTab === 'all' || a.type === activeTab;
    const matchSearch =
      !search ||
      a.symbol.toLowerCase().includes(search.toLowerCase()) ||
      a.name.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const isWatched = (symbol: string) => watchlist.some(w => w.symbol === symbol);

  return (
    <div className="bg-[#111827] border border-[#1e2538] rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="p-3 border-b border-[#1e2538]">
        <div className="relative mb-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl pl-9 pr-3 py-2 text-white placeholder-gray-600 text-xs focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab.type}
              onClick={() => setActiveTab(tab.type)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === tab.type
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'text-gray-600 hover:text-gray-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered.map(asset => (
          <button
            key={asset.symbol}
            onClick={() => onSelect(asset)}
            className={`w-full flex items-center justify-between px-3 py-2.5 hover:bg-[#151929] transition-colors border-b border-[#1e2538]/50 group ${
              selectedSymbol === asset.symbol
                ? 'bg-emerald-500/5 border-l-2 border-l-emerald-500'
                : ''
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                  asset.type === 'crypto'
                    ? 'bg-orange-500/10 text-orange-400'
                    : asset.type === 'forex'
                    ? 'bg-blue-500/10 text-blue-400'
                    : 'bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {asset.symbol.slice(0, 2)}
              </div>
              <div className="text-left">
                <p className="text-white text-xs font-medium">{asset.symbol}</p>
                <p className="text-gray-600 text-xs truncate max-w-[100px]">{asset.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-right">
                <p className="text-white text-xs font-mono">
                  {asset.price.toLocaleString('en-US', {
                    minimumFractionDigits: asset.type === 'forex' ? 4 : 2,
                    maximumFractionDigits: asset.type === 'forex' ? 4 : 2,
                  })}
                </p>
                <p
                  className={`text-xs font-medium ${
                    (asset.changePercent ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {(asset.changePercent ?? 0) >= 0 ? '+' : ''}
                  {(asset.changePercent ?? 0).toFixed(2)}%
                </p>
              </div>

              <button
                onClick={e => {
                  e.stopPropagation();
                  isWatched(asset.symbol)
                    ? removeFromWatchlist(asset.symbol)
                    : addToWatchlist(asset.symbol, asset.type);
                }}
                className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                  isWatched(asset.symbol)
                    ? 'text-yellow-400'
                    : 'text-gray-600 hover:text-yellow-400'
                }`}
              >
                <Star size={13} fill={isWatched(asset.symbol) ? 'currentColor' : 'none'} />
              </button>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}