import { Star, TrendingUp, TrendingDown, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTrading } from '../../context/TradingContext';
import type { Page, AssetType } from '../../types';

interface WatchlistProps {
  onNavigate: (page: Page) => void;
}

export default function Watchlist({ onNavigate }: WatchlistProps) {
  const { watchlist, assets, addToWatchlist, removeFromWatchlist, setSelectedAsset } = useTrading();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');

  const watchedAssets = watchlist.map(w => {
    const asset = assets.find(a => a.symbol === w.symbol);
    return asset ? { ...asset, watchId: w.id } : null;
  }).filter(Boolean) as (typeof assets[0] & { watchId: string })[];

  const filteredSuggestions = assets.filter(a => {
    const inWatch = watchlist.some(w => w.symbol === a.symbol);
    const matchSearch = !search || a.symbol.toLowerCase().includes(search.toLowerCase()) || a.name.toLowerCase().includes(search.toLowerCase());
    return !inWatch && matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-bold text-xl mb-1">Watchlist</h2>
          <p className="text-gray-500 text-sm">Track your favorite assets.</p>
        </div>
        <button
          onClick={() => setShowAdd(p => !p)}
          className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
        >
          <Plus size={15} /> Add Asset
        </button>
      </div>

      {showAdd && (
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-3">Add to Watchlist</p>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search assets..."
            className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-4 py-2.5 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-emerald-500 mb-3"
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto">
            {filteredSuggestions.map(a => (
              <button
                key={a.symbol}
                onClick={() => { addToWatchlist(a.symbol, a.type); setSearch(''); }}
                className="flex items-center gap-2 bg-[#0b0e1a] hover:bg-[#151929] border border-[#1e2538] hover:border-emerald-500/30 rounded-xl p-3 transition-all text-left"
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${a.type === 'crypto' ? 'bg-orange-500/10 text-orange-400' : a.type === 'forex' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  {a.symbol.slice(0, 2)}
                </div>
                <div>
                  <p className="text-white text-xs font-medium">{a.symbol}</p>
                  <p className="text-gray-600 text-xs">{a.type}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {watchedAssets.length === 0 ? (
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-10 text-center">
          <Star size={36} className="text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 text-sm mb-1">Your watchlist is empty</p>
          <p className="text-gray-600 text-xs">Add assets to track their price movements</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {watchedAssets.map(asset => (
            <div key={asset.symbol} className="bg-[#111827] border border-[#1e2538] hover:border-emerald-500/20 rounded-2xl p-4 transition-all group">
              <div className="flex items-start justify-between mb-4">
                <button
                  onClick={() => { setSelectedAsset(asset); onNavigate('trading'); }}
                  className="flex items-center gap-3"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${asset.type === 'crypto' ? 'bg-orange-500/10 text-orange-400' : asset.type === 'forex' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                    {asset.symbol.slice(0, 2)}
                  </div>
                  <div className="text-left">
                    <p className="text-white font-semibold text-sm group-hover:text-emerald-400 transition-colors">{asset.symbol}</p>
                    <p className="text-gray-500 text-xs">{asset.name.split(' ').slice(0, 3).join(' ')}</p>
                  </div>
                </button>
                <button
                  onClick={() => removeFromWatchlist(asset.symbol)}
                  className="text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <p className="text-white font-bold text-xl font-mono">
                    ${asset.price.toLocaleString('en-US', { minimumFractionDigits: asset.type === 'forex' ? 4 : 2, maximumFractionDigits: asset.type === 'forex' ? 4 : 2 })}
                  </p>
                  <div className={`flex items-center gap-1 text-sm font-medium mt-0.5 ${asset.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {asset.changePercent >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {asset.changePercent >= 0 ? '+' : ''}{asset.changePercent.toFixed(2)}%
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-medium ${asset.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {asset.change >= 0 ? '+' : ''}{asset.change.toFixed(asset.type === 'forex' ? 4 : 2)}
                  </p>
                  <p className="text-gray-600 text-xs mt-0.5">{asset.type.charAt(0).toUpperCase() + asset.type.slice(1)}</p>
                </div>
              </div>

              <button
                onClick={() => { setSelectedAsset(asset); onNavigate('trading'); }}
                className="mt-3 w-full bg-[#0b0e1a] hover:bg-emerald-500/10 hover:border-emerald-500/20 border border-[#1e2538] text-gray-500 hover:text-emerald-400 text-xs py-2 rounded-xl transition-all"
              >
                Trade
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
