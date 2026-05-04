export type AssetType = 'stock' | 'forex' | 'crypto';
export type OrderType = 'market' | 'limit';
export type Side = 'buy' | 'sell';
export type TradeStatus = 'open' | 'closed';

export interface Asset {
  symbol: string;
  name: string;
  type: AssetType;
  price: number;
  change: number;
  changePercent: number;
  volume?: number;
  high24h?: number;
  low24h?: number;
}

export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  total_deposited: number;
  loans: number;
  created_at: string;
  updated_at: string;
}

export interface Position {
  id: string;
  user_id: string;
  symbol: string;
  asset_type: AssetType;
  quantity: number;
  entry_price: number;
  stop_loss?: number;
  take_profit?: number;
  order_type: OrderType;
  side: Side;
  status: string;
  created_at: string;
  currentPrice?: number;
  unrealizedPnl?: number;
}

export interface Trade {
  id: string;
  user_id: string;
  symbol: string;
  asset_type: AssetType;
  quantity: number;
  entry_price: number;
  exit_price?: number;
  side: Side;
  order_type: OrderType;
  pnl?: number;
  status: TradeStatus;
  stop_loss?: number;
  take_profit?: number;
  created_at: string;
  closed_at?: string;
}

export interface WatchlistItem {
  id: string;
  user_id: string;
  symbol: string;
  asset_type: AssetType;
  added_at: string;
}

export interface PriceAlert {
  id: string;
  user_id: string;
  symbol: string;
  target_price: number;
  condition: 'above' | 'below';
  triggered: boolean;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  user_id: string;
  username: string;
  total_pnl: number;
  win_rate: number;
  total_trades: number;
  updated_at: string;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  published_at: string;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface OrderForm {
  symbol: string;
  asset_type: AssetType;
  side: Side;
  order_type: OrderType;
  quantity: string;
  limit_price: string;
  stop_loss: string;
  take_profit: string;
}

export type Page = 'dashboard' | 'trading' | 'portfolio' | 'watchlist' | 'leaderboard' | 'analytics' | 'alerts';
