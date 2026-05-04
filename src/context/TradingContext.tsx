import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import type { Asset, Wallet, Position, Trade, WatchlistItem } from '../types';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { MOCK_ASSETS, simulatePriceUpdate } from '../lib/mockData';

interface TradingContextType {
  assets: Asset[];
  selectedAsset: Asset | null;
  setSelectedAsset: (asset: Asset) => void;
  wallet: Wallet | null;
  positions: Position[];
  trades: Trade[];
  watchlist: WatchlistItem[];
  loading: boolean;
  executeTrade: (params: ExecuteTradeParams) => Promise<{ error: string | null }>;
  closePosition: (positionId: string) => Promise<void>;
  addToWatchlist: (symbol: string, assetType: string) => Promise<void>;
  removeFromWatchlist: (symbol: string) => Promise<void>;
  addFunds: (amount: number) => Promise<void>;
  takeLoan: (amount: number) => Promise<void>;
  resetWallet: () => Promise<void>;
  refreshData: () => Promise<void>;
}

interface ExecuteTradeParams {
  symbol: string;
  asset_type: string;
  side: 'buy' | 'sell';
  order_type: 'market' | 'limit';
  quantity: number;
  limit_price?: number;
  stop_loss?: number;
  take_profit?: number;
}

const TradingContext = createContext<TradingContextType | null>(null);

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return {};
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.access_token}`,
  };
}

export function TradingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>(MOCK_ASSETS);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(MOCK_ASSETS[0]);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWallet = useCallback(async () => {
    if (!user) return;

    try {
      // First try fetching via backend (authenticated) — most reliable
      const headers = await getAuthHeaders();
      if (headers.Authorization) {
        const res = await fetch(`${BACKEND_URL}/api/users/wallet`, {
          method: 'GET',
          headers,
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.balance !== undefined) {
            setWallet(data);
            return;
          }
        }
      }

      // Fallback: direct Supabase read
      const { data, error } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Wallet fetch error:', error.message);
        return;
      }

      if (data) {
        setWallet(data);
        return;
      }

      // No wallet found — create one via backend
      const headers2 = await getAuthHeaders();
      if (!headers2.Authorization) return;

      const initRes = await fetch(`${BACKEND_URL}/api/users/init-wallet`, {
        method: 'POST',
        headers: headers2,
      });

      if (initRes.ok) {
        const json = await initRes.json();
        if (json.wallet) setWallet(json.wallet);
        // If wallet already existed, fetch again
        else {
          const { data: existing } = await supabase
            .from('wallets')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();
          if (existing) setWallet(existing);
        }
      }
    } catch (err) {
      console.error('fetchWallet failed:', err);
    }
  }, [user]);

  const fetchPositions = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'open');
      if (data) setPositions(data);
    } catch (err) {
      console.error('fetchPositions failed:', err);
    }
  }, [user]);

  const fetchTrades = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (data) setTrades(data);
    } catch (err) {
      console.error('fetchTrades failed:', err);
    }
  }, [user]);

  const fetchWatchlist = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await supabase.from('watchlist').select('*').eq('user_id', user.id);
      if (data) setWatchlist(data);
    } catch (err) {
      console.error('fetchWatchlist failed:', err);
    }
  }, [user]);

  const refreshData = useCallback(async () => {
    await Promise.all([fetchWallet(), fetchPositions(), fetchTrades(), fetchWatchlist()]);
  }, [fetchWallet, fetchPositions, fetchTrades, fetchWatchlist]);

  useEffect(() => {
    if (user) {
      setLoading(true);
      refreshData().finally(() => setLoading(false));
    } else {
      setWallet(null);
      setPositions([]);
      setTrades([]);
      setWatchlist([]);
      setLoading(false);
    }
  }, [user, refreshData]);

  // Live stock prices
  useEffect(() => {
    const fetchLiveStocks = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const response = await fetch(`${BACKEND_URL}/api/stocks`, { signal: controller.signal });
        clearTimeout(timeout);
        if (response.ok) {
          const liveStocks = await response.json();
          setAssets(prev =>
            prev.map(asset => {
              const live = liveStocks.find((s: Asset) => s.symbol === asset.symbol);
              if (live && asset.type === 'stock' && live.price > 0) {
                return { ...asset, price: live.price, change: live.change, changePercent: live.changePercent, high24h: live.high24h || asset.high24h, low24h: live.low24h || asset.low24h };
              }
              return asset;
            })
          );
        }
      } catch (err: unknown) {
        const e = err as Error;
        if (e?.name !== 'AbortError') console.warn('Live stock API unavailable.');
      }
    };
    fetchLiveStocks();
    const interval = setInterval(fetchLiveStocks, 10000);
    return () => clearInterval(interval);
  }, []);

  // Live forex prices
  useEffect(() => {
    const fetchLiveForex = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const response = await fetch(`${BACKEND_URL}/api/forex`, { signal: controller.signal });
        clearTimeout(timeout);
        if (!response.ok) return;
        const liveForex: Array<{ symbol: string; price: number }> = await response.json();
        setAssets(prev => {
          const updated = prev.map(asset => {
            if (asset.type !== 'forex') return asset;
            const live = liveForex.find(f => f.symbol === asset.symbol);
            if (live && live.price > 0) return { ...asset, price: live.price };
            return asset;
          });
          const existingSymbols = new Set(updated.map(a => a.symbol));
          const newForexAssets: Asset[] = liveForex
            .filter(f => !existingSymbols.has(f.symbol) && f.price > 0)
            .map(f => ({
              symbol: f.symbol,
              name: f.symbol,
              type: 'forex' as const,
              price: f.price,
              change: 0,
              changePercent: 0,
              volume: 0,
            }));
          return [...updated, ...newForexAssets];
        });
      } catch (err: unknown) {
        const e = err as Error;
        if (e?.name !== 'AbortError') console.warn('Live forex API unavailable.');
      }
    };
    fetchLiveForex();
    const interval = setInterval(fetchLiveForex, 15000);
    return () => clearInterval(interval);
  }, []);

  // Simulated price ticks
  useEffect(() => {
    const interval = setInterval(() => {
      setAssets(prev =>
        prev.map(a => (a.type === 'crypto' || a.type === 'forex' ? simulatePriceUpdate(a) : a))
      );
    }, 2000);
    return () => clearInterval(interval);
  }, []);

 const executeTrade = async (params: ExecuteTradeParams) => {
    if (!user || !wallet) {
      return { error: 'Please login first. Your session may have expired.' };
    }

    const quantity = typeof params.quantity === 'string'
      ? parseFloat(params.quantity as string)
      : Number(params.quantity);

    if (!quantity || isNaN(quantity) || quantity <= 0) {
      return { error: 'Invalid quantity. Please enter a valid positive number.' };
    }

  

    let asset = assets.find(a => a.symbol === params.symbol);
    if (!asset) {
      const pos = positions.find(p => p.symbol === params.symbol);
      if (pos) {
        asset = {
          symbol: params.symbol,
          name: params.symbol,
          type: params.asset_type as Asset['type'],
          price: pos.entry_price,
          change: 0,
          changePercent: 0,
        };
      } else {
        return { error: `Asset "${params.symbol}" not found.` };
      }
    }

    const price =
      params.order_type === 'limit' && params.limit_price && params.limit_price > 0
        ? params.limit_price
        : asset.price;

    try {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) {
        return { error: 'Session expired. Please sign in again.' };
      }

      const endpoint = params.side === 'buy' ? '/api/trade/buy' : '/api/trade/sell';
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          symbol: params.symbol,
          assetType: params.asset_type,
          quantity,
          price,
          orderType: params.order_type,
          stopLoss: params.stop_loss ?? null,
          takeProfit: params.take_profit ?? null,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        return { error: data.error || 'Trade failed. Please try again.' };
      }

      // ✅ Optimistic update — turant positions update karo, server response ka wait mat karo
      if (params.side === 'sell') {
        let remainingToSell = quantity;
        setPositions(prev => {
          const sorted = [...prev]
            .filter(p => p.symbol === params.symbol && p.side === 'buy' && p.status === 'open')
            .sort((a, b) => new Date(a.created_at as string).getTime() - new Date(b.created_at as string).getTime());

          const otherPositions = prev.filter(
            p => !(p.symbol === params.symbol && p.side === 'buy' && p.status === 'open')
          );

          const updatedSameSymbol = sorted.map(pos => {
            if (remainingToSell <= 0) return pos;
            const sellQty = Math.min(pos.quantity, remainingToSell);
            remainingToSell -= sellQty;
            const newQty = pos.quantity - sellQty;
            if (newQty <= 0) return { ...pos, status: 'closed', quantity: 0 };
            return { ...pos, quantity: newQty };
          }).filter(p => p.status !== 'closed' && p.quantity > 0);

          return [...otherPositions, ...updatedSameSymbol];
        });

        // ✅ Wallet bhi optimistic update karo
        setWallet(prev => prev ? { ...prev, balance: prev.balance + (price * quantity) } : prev);
      }

      if (params.side === 'buy') {
        // ✅ Buy ke baad wallet balance update karo
        setWallet(prev => prev ? { ...prev, balance: prev.balance - (price * quantity) } : prev);
      }

      // Server se fresh data bhi fetch karo (background mein)
      setTimeout(() => refreshData(), 500);

      return { error: null };
    } catch (error: unknown) {
      const e = error as Error;
      return { error: e.message || 'Trade failed. Please try again.' };
    }
  };

  const closePosition = async (positionId: string) => {
    if (!user || !wallet) return;
    const position = positions.find(p => p.id === positionId);
    if (!position) return;

    const asset = assets.find(a => a.symbol === position.symbol);
    const currentPrice = asset ? asset.price : position.entry_price;

    try {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) return;

      const response = await fetch(`${BACKEND_URL}/api/trade/close`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ positionId, currentPrice }),
      });

      if (!response.ok) {
        const errData = await response.json();
        console.error('Close position failed:', errData);
        return;
      }

      await refreshData();
    } catch (err) {
      console.error('Close position error:', err);
    }
  };

  const addToWatchlist = async (symbol: string, assetType: string) => {
    if (!user) return;
    await supabase.from('watchlist').upsert({ user_id: user.id, symbol, asset_type: assetType });
    await fetchWatchlist();
  };

  const removeFromWatchlist = async (symbol: string) => {
    if (!user) return;
    await supabase.from('watchlist').delete().eq('user_id', user.id).eq('symbol', symbol);
    await fetchWatchlist();
  };

  const addFunds = async (amount: number) => {
    if (!user || !wallet) return;
    const headers = await getAuthHeaders();
    if (!headers.Authorization) return;

    const response = await fetch(`${BACKEND_URL}/api/users/add-funds/${user.id}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ amount }),
    });

    if (response.ok) {
      const json = await response.json();
      if (json.wallet) setWallet(json.wallet);
      else await fetchWallet();
    }
  };

  const takeLoan = async (amount: number) => {
    if (!user || !wallet) return;
    const headers = await getAuthHeaders();
    if (!headers.Authorization) return;

    const response = await fetch(`${BACKEND_URL}/api/users/take-loan/${user.id}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ amount }),
    });

    if (response.ok) {
      const json = await response.json();
      if (json.wallet) setWallet(json.wallet);
      else await fetchWallet();
    }
  };

  const resetWallet = async () => {
    if (!user) return;
    const headers = await getAuthHeaders();
    if (!headers.Authorization) return;

    const response = await fetch(`${BACKEND_URL}/api/users/reset-wallet/${user.id}`, {
      method: 'POST',
      headers,
    });

    if (response.ok) {
      const json = await response.json();
      if (json.wallet) setWallet(json.wallet);
      await refreshData();
    }
  };

  const positionsWithPnl = positions.map(p => {
    const asset = assets.find(a => a.symbol === p.symbol);
    const currentPrice = asset ? asset.price : p.entry_price;
    const unrealizedPnl =
      p.side === 'buy'
        ? (currentPrice - p.entry_price) * p.quantity
        : (p.entry_price - currentPrice) * p.quantity;
    return { ...p, currentPrice, unrealizedPnl };
  });

  return (
    <TradingContext.Provider value={{
      assets, selectedAsset, setSelectedAsset,
      wallet, positions: positionsWithPnl, trades, watchlist,
      loading, executeTrade, closePosition,
      addToWatchlist, removeFromWatchlist,
      addFunds, takeLoan, resetWallet, refreshData,
    }}>
      {children}
    </TradingContext.Provider>
  );
}

export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) throw new Error('useTrading must be used within TradingProvider');
  return ctx;
}