import { useState } from 'react';
import { Star } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';
import AssetSelector from './AssetSelector';
import Chart from './Chart';
import OrderPanel from './OrderPanel';
import OpenPositions from './OpenPositions';
import NewsSection from './NewsSection';
import type { Asset } from '../../types';

export default function TradingPage() {
  const { selectedAsset, setSelectedAsset, assets, watchlist, addToWatchlist, removeFromWatchlist } = useTrading();
  const [showAssetList, setShowAssetList] = useState(false);

  const asset = selectedAsset ?? assets[0];

  const handleAssetSelect = (a: Asset) => {
    setSelectedAsset(a);
    setShowAssetList(false);
  };

  const isWatched = watchlist.some(w => w.symbol === asset.symbol);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setShowAssetList(p => !p)}
          className="flex items-center gap-3 bg-[#111827] border border-[#1e2538] hover:border-emerald-500/30 rounded-xl px-4 py-2.5 transition-colors"
        >
          <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${asset.type === 'crypto' ? 'bg-orange-500/10 text-orange-400' : asset.type === 'forex' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
            {asset.symbol.slice(0, 2)}
          </div>
          <span className="text-white font-semibold text-sm">{asset.symbol}</span>
          <span className="text-gray-500 text-xs">{asset.name}</span>
        </button>

        <button
          onClick={() => isWatched ? removeFromWatchlist(asset.symbol) : addToWatchlist(asset.symbol, asset.type)}
          className={`flex items-center gap-1.5 text-xs px-3 py-2.5 rounded-xl border transition-colors ${isWatched ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400' : 'bg-[#111827] border-[#1e2538] text-gray-500 hover:text-yellow-400'}`}
        >
          <Star size={13} fill={isWatched ? 'currentColor' : 'none'} />
          {isWatched ? 'Watching' : 'Watchlist'}
        </button>

        <div className="flex items-center gap-3 text-xs ml-auto">
          {asset.high24h && <span className="text-gray-500">H: <span className="text-white">${asset.high24h.toLocaleString()}</span></span>}
          {asset.low24h && <span className="text-gray-500">L: <span className="text-white">${asset.low24h.toLocaleString()}</span></span>}
          {asset.volume && <span className="text-gray-500">Vol: <span className="text-white">{(asset.volume / 1000000).toFixed(1)}M</span></span>}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        {showAssetList && (
          <div className="col-span-12 md:col-span-3" style={{ maxHeight: '500px' }}>
            <AssetSelector onSelect={handleAssetSelect} selectedSymbol={asset.symbol} />
          </div>
        )}

        <div className={`${showAssetList ? 'col-span-12 md:col-span-9' : 'col-span-12 md:col-span-9'} flex flex-col gap-4`}>
          <Chart symbol={asset.symbol} currentPrice={asset.price} />

          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 md:col-span-4">
              <OrderPanel asset={asset} />
            </div>
            <div className="col-span-12 md:col-span-8 flex flex-col gap-4">
              <OpenPositions />
              <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-4">
                <p className="text-white font-semibold text-sm mb-3">Asset Info</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Symbol', value: asset.symbol },
                    { label: 'Type', value: asset.type.charAt(0).toUpperCase() + asset.type.slice(1) },
                    { label: 'Price', value: `$${asset.price.toLocaleString('en-US', { minimumFractionDigits: asset.type === 'forex' ? 4 : 2 })}` },
                    { label: '24h Change', value: `${asset.changePercent >= 0 ? '+' : ''}${asset.changePercent.toFixed(2)}%`, isPercent: true, positive: asset.changePercent >= 0 },
                  ].map(({ label, value, isPercent, positive }) => (
                    <div key={label} className="bg-[#0b0e1a] rounded-xl p-3">
                      <p className="text-gray-600 text-xs mb-1">{label}</p>
                      <p className={`text-sm font-medium ${isPercent ? (positive ? 'text-emerald-400' : 'text-red-400') : 'text-white'}`}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {!showAssetList && (
          <div className="col-span-12 md:col-span-3" style={{ maxHeight: '500px' }}>
            <AssetSelector onSelect={handleAssetSelect} selectedSymbol={asset.symbol} />
          </div>
        )}
      </div>

      <NewsSection symbol={asset.symbol} />
    </div>
  );
}
