import { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, TrendingUp, TrendingDown, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useTrading } from '../../context/TradingContext';
import type { PriceAlert } from '../../types';

export default function PriceAlerts() {
  const { user } = useAuth();
  const { assets } = useTrading();
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [price, setPrice] = useState('');

  const fetchAlerts = async () => {
    if (!user) return;
    const { data } = await supabase.from('price_alerts').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setAlerts(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchAlerts();
  }, [user]);

  useEffect(() => {
    const interval = setInterval(() => {
      alerts.filter(a => !a.triggered).forEach(async alert => {
        const asset = assets.find(a => a.symbol === alert.symbol);
        if (!asset) return;
        const triggered = alert.condition === 'above' ? asset.price >= alert.target_price : asset.price <= alert.target_price;
        if (triggered) {
          await supabase.from('price_alerts').update({ triggered: true }).eq('id', alert.id);
          setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, triggered: true } : a));
        }
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [alerts, assets]);

  const addAlert = async () => {
    if (!user || !symbol || !price) return;
    const asset = assets.find(a => a.symbol === symbol);
    if (!asset) return;

    const { data } = await supabase.from('price_alerts').insert({
      user_id: user.id,
      symbol,
      target_price: parseFloat(price),
      condition,
      triggered: false,
    }).select().maybeSingle();

    if (data) {
      setAlerts(prev => [data, ...prev]);
      setShowAdd(false);
      setSymbol('');
      setPrice('');
    }
  };

  const deleteAlert = async (id: string) => {
    await supabase.from('price_alerts').delete().eq('id', id);
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-bold text-xl mb-1">Price Alerts</h2>
          <p className="text-gray-500 text-sm">Get notified when assets hit your target price.</p>
        </div>
        <button
          onClick={() => setShowAdd(p => !p)}
          className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
        >
          <Plus size={15} /> New Alert
        </button>
      </div>

      {showAdd && (
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <p className="text-white font-semibold text-sm mb-4">Create Price Alert</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Asset</label>
              <select
                value={symbol}
                onChange={e => setSymbol(e.target.value)}
                className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
              >
                <option value="">Select asset...</option>
                {assets.map(a => <option key={a.symbol} value={a.symbol}>{a.symbol} — ${a.price.toFixed(2)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Condition</label>
              <div className="flex bg-[#0b0e1a] border border-[#1e2538] rounded-xl p-1">
                {(['above', 'below'] as const).map(c => (
                  <button
                    key={c}
                    onClick={() => setCondition(c)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${condition === c ? (c === 'above' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400') : 'text-gray-600'}`}
                  >
                    {c === 'above' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1.5">Target Price ($)</label>
              <input
                type="number"
                step="any"
                value={price}
                onChange={e => setPrice(e.target.value)}
                placeholder="0.00"
                className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-3 py-2.5 text-white placeholder-gray-700 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <button
            onClick={addAlert}
            disabled={!symbol || !price}
            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white text-sm font-medium px-6 py-2.5 rounded-xl transition-colors"
          >
            Create Alert
          </button>
        </div>
      )}

      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#1e2538] flex items-center gap-2">
          <Bell size={16} className="text-yellow-400" />
          <span className="text-white font-semibold text-sm">Active Alerts</span>
          <span className="bg-[#1e2538] text-gray-400 text-xs px-2 py-0.5 rounded-full">{alerts.filter(a => !a.triggered).length}</span>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-10 text-center">
            <Bell size={32} className="text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">No alerts configured</p>
            <p className="text-gray-600 text-xs mt-1">Create an alert to monitor asset prices</p>
          </div>
        ) : (
          <div className="divide-y divide-[#1e2538]">
            {alerts.map(alert => {
              const asset = assets.find(a => a.symbol === alert.symbol);
              const currentPrice = asset?.price ?? 0;
              const diff = alert.condition === 'above'
                ? ((alert.target_price - currentPrice) / currentPrice) * 100
                : ((currentPrice - alert.target_price) / currentPrice) * 100;

              return (
                <div key={alert.id} className={`flex items-center justify-between px-5 py-4 ${alert.triggered ? 'bg-emerald-500/5' : ''}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${alert.triggered ? 'bg-emerald-500/10' : alert.condition === 'above' ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                      {alert.triggered ? <CheckCircle size={18} className="text-emerald-400" /> :
                        alert.condition === 'above' ? <TrendingUp size={18} className="text-emerald-400" /> : <TrendingDown size={18} className="text-red-400" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold text-sm">{alert.symbol}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${alert.condition === 'above' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                          {alert.condition}
                        </span>
                        {alert.triggered && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400">Triggered</span>}
                      </div>
                      <p className="text-gray-500 text-xs mt-0.5">
                        Target: <span className="text-white">${alert.target_price.toFixed(alert.target_price < 10 ? 4 : 2)}</span>
                        <span className="mx-2">·</span>
                        Current: <span className="text-white">${currentPrice.toFixed(currentPrice < 10 ? 4 : 2)}</span>
                        {!alert.triggered && diff > 0 && <span className="ml-2 text-gray-600">{diff.toFixed(2)}% away</span>}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => deleteAlert(alert.id)} className="text-gray-700 hover:text-red-400 transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
