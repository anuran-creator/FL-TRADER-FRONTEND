import { useState } from 'react';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';
import type { Asset } from '../../types';

interface OrderPanelProps {
  asset: Asset;
}

export default function OrderPanel({ asset }: OrderPanelProps) {
  const { wallet, positions, executeTrade } = useTrading();
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit'>('market');
  const [quantity, setQuantity] = useState('');
  const [limitPrice, setLimitPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const price = orderType === 'limit' && limitPrice ? parseFloat(limitPrice) : asset.price;
  const qty = parseFloat(quantity) || 0;
  const totalCost = price * qty;
  const availableBalance = wallet?.balance ?? 0;

  // Existing BUY positions for this asset
  const buyPositions = positions.filter(
    p => p.symbol === asset.symbol && p.side === 'buy' && p.status === 'open'
  );
  const totalHeld = buyPositions.reduce((sum, p) => sum + p.quantity, 0);

  // Existing SHORT positions for this asset
  const shortPositions = positions.filter(
    p => p.symbol === asset.symbol && p.side === 'sell' && p.status === 'open'
  );
  const totalShorted = shortPositions.reduce((sum, p) => sum + p.quantity, 0);

  // Sell mode: normal sell ya short?
  const isShortSell = side === 'sell' && qty > totalHeld;
  const shortQty = side === 'sell' ? Math.max(0, qty - totalHeld) : 0;
  const marginRequired = shortQty * price * 0.1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qty || qty <= 0) return;

    setLoading(true);
    setMessage(null);

    const result = await executeTrade({
      symbol: asset.symbol,
      asset_type: asset.type,
      side,
      order_type: orderType,
      quantity: qty,
      limit_price: orderType === 'limit' ? parseFloat(limitPrice) : undefined,
      stop_loss: stopLoss ? parseFloat(stopLoss) : undefined,
      take_profit: takeProfit ? parseFloat(takeProfit) : undefined,
    });

    if (result.error) {
      setMessage({ type: 'error', text: result.error });
    } else {
      const msg = side === 'buy'
        ? `✅ Bought ${qty} ${asset.symbol}`
        : totalHeld > 0 && qty <= totalHeld
          ? `✅ Sold ${qty} ${asset.symbol}`
          : `✅ Short opened: ${shortQty} ${asset.symbol}`;
      setMessage({ type: 'success', text: msg });
      setQuantity('');
      setLimitPrice('');
      setStopLoss('');
      setTakeProfit('');
    }

    setLoading(false);
    setTimeout(() => setMessage(null), 5000);
  };

  const quickAmounts = [25, 50, 75, 100];

  return (
    <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5 h-full">
      {/* Asset Info */}
      <div className="mb-4">
        <p className="text-white font-semibold text-sm mb-1">{asset.name}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-white font-bold text-2xl">
            ${asset.price.toLocaleString('en-US', {
              minimumFractionDigits: asset.type === 'forex' ? 4 : 2,
              maximumFractionDigits: asset.type === 'forex' ? 4 : 2,
            })}
          </span>
          <span className={`text-sm font-medium ${asset.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {asset.changePercent >= 0 ? '+' : ''}{asset.changePercent.toFixed(2)}%
          </span>
        </div>
        <div className="flex gap-3 mt-1">
          {totalHeld > 0 && (
            <p className="text-xs text-gray-500">
              Long: <span className="text-emerald-400">{totalHeld.toFixed(6).replace(/\.?0+$/, '')} {asset.symbol}</span>
            </p>
          )}
          {totalShorted > 0 && (
            <p className="text-xs text-gray-500">
              Short: <span className="text-red-400">{totalShorted.toFixed(6).replace(/\.?0+$/, '')} {asset.symbol}</span>
            </p>
          )}
        </div>
      </div>

      {/* Buy / Sell Toggle */}
      <div className="flex bg-[#0b0e1a] rounded-xl p-1 mb-4">
        {(['buy', 'sell'] as const).map(s => (
          <button
            key={s}
            onClick={() => setSide(s)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              side === s
                ? s === 'buy' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {s === 'buy' ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
            {s === 'buy' ? 'BUY / LONG' : 'SELL / SHORT'}
          </button>
        ))}
      </div>

      {/* Short selling info banner */}
      {side === 'sell' && totalHeld === 0 && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl px-3 py-2 mb-3">
          <p className="text-orange-400 text-xs font-medium">📉 Short Selling Mode</p>
          <p className="text-gray-500 text-xs mt-0.5">
            You don’t own any **{asset.symbol}**. Selling will open a **SHORT position**, and you’ll profit if the price goes down.

          </p>
        </div>
      )}
      {side === 'sell' && totalHeld > 0 && qty > totalHeld && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl px-3 py-2 mb-3">
          <p className="text-orange-400 text-xs font-medium">📉 Partial Short</p>
          <p className="text-gray-500 text-xs mt-0.5">
            {totalHeld.toFixed(4)} close hoga + {shortQty.toFixed(4)} SHORT open hoga
          </p>
        </div>
      )}

      {/* Market / Limit Toggle */}
      <div className="flex bg-[#0b0e1a] rounded-xl p-1 mb-4">
        {(['market', 'limit'] as const).map(t => (
          <button
            key={t}
            onClick={() => setOrderType(t)}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all capitalize ${
              orderType === t ? 'bg-[#1e2538] text-white' : 'text-gray-600 hover:text-gray-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {orderType === 'limit' && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">Limit Price</label>
            <input
              type="number" step="any"
              value={limitPrice}
              onChange={e => setLimitPrice(e.target.value)}
              placeholder={asset.price.toFixed(4)}
              className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-2.5 text-white placeholder-gray-700 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        )}

        <div>
          <label className="block text-xs text-gray-500 mb-1">Quantity</label>
          <input
            type="number" step="any" min="0"
            value={quantity}
            onChange={e => setQuantity(e.target.value)}
            placeholder="0.00"
            className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-2.5 text-white placeholder-gray-700 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
            required
          />
        </div>

        {/* Quick % buttons */}
        <div className="flex gap-1">
          {quickAmounts.map(pct => (
            <button
              key={pct}
              type="button"
              onClick={() => {
                if (side === 'buy') {
                  const maxQty = availableBalance / price;
                  setQuantity(((maxQty * pct) / 100).toFixed(6).replace(/\.?0+$/, ''));
                } else {
                  if (totalHeld > 0) {
                    setQuantity(((totalHeld * pct) / 100).toFixed(6).replace(/\.?0+$/, ''));
                  } else {
                    const maxShort = (availableBalance / (price * 0.1));
                    setQuantity(((maxShort * pct) / 100).toFixed(6).replace(/\.?0+$/, ''));
                  }
                }
              }}
              className="flex-1 bg-[#0b0e1a] border border-[#1e2538] text-gray-500 hover:text-white hover:border-gray-500 text-xs py-1.5 rounded-lg transition-colors"
            >
              {pct}%
            </button>
          ))}
        </div>

        {/* Stop Loss / Take Profit */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Stop Loss</label>
            <input
              type="number" step="any"
              value={stopLoss}
              onChange={e => setStopLoss(e.target.value)}
              placeholder="Optional"
              className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-2 text-white placeholder-gray-700 text-xs focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Take Profit</label>
            <input
              type="number" step="any"
              value={takeProfit}
              onChange={e => setTakeProfit(e.target.value)}
              placeholder="Optional"
              className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-2 text-white placeholder-gray-700 text-xs focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-[#0b0e1a] rounded-xl p-3 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">Order Value</span>
            <span className="text-white font-mono">${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          {side === 'buy' ? (
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Available Balance</span>
              <span className={totalCost > availableBalance ? 'text-red-400' : 'text-emerald-400'}>
                ${availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          ) : totalHeld > 0 ? (
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">You Hold</span>
              <span className="text-emerald-400">{totalHeld.toFixed(6).replace(/\.?0+$/, '')} {asset.symbol}</span>
            </div>
          ) : (
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Margin Required (10%)</span>
              <span className={marginRequired > availableBalance ? 'text-red-400' : 'text-orange-400'}>
                ${marginRequired.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Warnings */}
        {side === 'buy' && totalCost > availableBalance && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
            <AlertTriangle size={13} className="text-red-400 shrink-0" />
            <p className="text-red-400 text-xs">Insufficient balance.</p>
          </div>
        )}

        {isShortSell && marginRequired > availableBalance && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
            <AlertTriangle size={13} className="text-red-400 shrink-0" />
            <p className="text-red-400 text-xs">Insufficient margin for short position.</p>
          </div>
        )}

        {message && (
          <div className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
            message.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'
          }`}>
            {message.type === 'success'
              ? <CheckCircle size={13} className="text-emerald-400 shrink-0" />
              : <AlertTriangle size={13} className="text-red-400 shrink-0" />}
            <p className={`text-xs ${message.type === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>{message.text}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={
            loading || !quantity || parseFloat(quantity) <= 0 ||
            (side === 'buy' && totalCost > availableBalance) ||
            (side === 'sell' && isShortSell && marginRequired > availableBalance)
          }
          className={`w-full py-3 rounded-xl text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
            side === 'buy'
              ? 'bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98]'
              : 'bg-red-500 hover:bg-red-400 active:scale-[0.98]'
          }`}
        >
          {loading ? 'Placing Order...' : side === 'buy'
            ? `Buy ${qty > 0 ? qty : ''} ${asset.symbol}`
            : totalHeld >= qty && qty > 0
              ? `Sell ${qty} ${asset.symbol}`
              : `Short ${qty > 0 ? qty : ''} ${asset.symbol}`}
        </button>
      </form>
    </div>
  );
}