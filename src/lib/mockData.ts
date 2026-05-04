import type { Asset, CandleData, NewsItem } from '../types';

export const MOCK_ASSETS: Asset[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock', price: 185.42, change: 2.31, changePercent: 1.26, volume: 58234100, high24h: 186.74, low24h: 182.93 },
  { symbol: 'TSLA', name: 'Tesla Inc.', type: 'stock', price: 214.65, change: -3.42, changePercent: -1.57, volume: 92145600, high24h: 219.80, low24h: 213.10 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', type: 'stock', price: 421.30, change: 5.12, changePercent: 1.23, volume: 22341200, high24h: 423.50, low24h: 416.80 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'stock', price: 174.50, change: 1.85, changePercent: 1.07, volume: 18234500, high24h: 176.20, low24h: 172.30 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'stock', price: 188.92, change: -0.73, changePercent: -0.38, volume: 31245800, high24h: 190.40, low24h: 187.10 },
  { symbol: 'META', name: 'Meta Platforms', type: 'stock', price: 508.75, change: 8.34, changePercent: 1.67, volume: 14523600, high24h: 511.20, low24h: 499.60 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', type: 'stock', price: 878.35, change: 15.42, changePercent: 1.79, volume: 41234700, high24h: 882.50, low24h: 859.90 },
  { symbol: 'RELIANCE', name: 'Reliance Industries', type: 'stock', price: 28.14, change: 0.42, changePercent: 1.51, volume: 8523400, high24h: 28.50, low24h: 27.70 },
  { symbol: 'INFOSYS', name: 'Infosys Ltd.', type: 'stock', price: 19.32, change: -0.18, changePercent: -0.92, volume: 5234100, high24h: 19.60, low24h: 19.10 },

  { symbol: 'EUR/USD', name: 'Euro / US Dollar', type: 'forex', price: 1.0852, change: 0.0012, changePercent: 0.11, volume: 0, high24h: 1.0878, low24h: 1.0829 },
  { symbol: 'GBP/USD', name: 'British Pound / USD', type: 'forex', price: 1.2643, change: -0.0021, changePercent: -0.17, volume: 0, high24h: 1.2681, low24h: 1.2618 },
  { symbol: 'USD/JPY', name: 'USD / Japanese Yen', type: 'forex', price: 151.52, change: 0.38, changePercent: 0.25, volume: 0, high24h: 152.10, low24h: 151.10 },
  { symbol: 'USD/INR', name: 'USD / Indian Rupee', type: 'forex', price: 83.24, change: 0.12, changePercent: 0.14, volume: 0, high24h: 83.45, low24h: 83.10 },
  { symbol: 'EUR/INR', name: 'Euro / Indian Rupee', type: 'forex', price: 90.28, change: 0.23, changePercent: 0.26, volume: 0, high24h: 90.55, low24h: 89.98 },
  { symbol: 'AUD/USD', name: 'Australian Dollar / USD', type: 'forex', price: 0.6521, change: -0.0018, changePercent: -0.28, volume: 0, high24h: 0.6551, low24h: 0.6498 },

  { symbol: 'BTC', name: 'Bitcoin', type: 'crypto', price: 64250.00, change: 1250.00, changePercent: 1.98, volume: 28456000000, high24h: 65100.00, low24h: 62800.00 },
  { symbol: 'ETH', name: 'Ethereum', type: 'crypto', price: 3218.50, change: -42.30, changePercent: -1.30, volume: 14523000000, high24h: 3290.00, low24h: 3185.00 },
  { symbol: 'BNB', name: 'Binance Coin', type: 'crypto', price: 582.40, change: 8.70, changePercent: 1.52, volume: 1845200000, high24h: 589.00, low24h: 571.00 },
  { symbol: 'SOL', name: 'Solana', type: 'crypto', price: 142.85, change: 3.21, changePercent: 2.30, volume: 3245000000, high24h: 145.20, low24h: 138.90 },
  { symbol: 'XRP', name: 'Ripple', type: 'crypto', price: 0.5521, change: -0.0134, changePercent: -2.37, volume: 2145000000, high24h: 0.5680, low24h: 0.5490 },
  { symbol: 'DOGE', name: 'Dogecoin', type: 'crypto', price: 0.1524, change: 0.0043, changePercent: 2.90, volume: 1845000000, high24h: 0.1560, low24h: 0.1478 },
  { symbol: 'ADA', name: 'Cardano', type: 'crypto', price: 0.4812, change: -0.0125, changePercent: -2.53, volume: 987000000, high24h: 0.4960, low24h: 0.4780 },
];

export function generateCandleData(basePrice: number, days = 365): CandleData[] {
  const data: CandleData[] = [];
  let price = basePrice * 0.75;
  const now = Math.floor(Date.now() / 1000);
  const daySeconds = 86400;

  for (let i = days; i >= 0; i--) {
    const time = now - i * daySeconds;
    const volatility = basePrice * 0.02;
    const trend = (Math.random() - 0.48) * volatility;
    const open = price;
    const close = Math.max(price + trend + (Math.random() - 0.5) * volatility, price * 0.01);
    const high = Math.max(open, close) + Math.random() * volatility * 0.5;
    const low = Math.min(open, close) - Math.random() * volatility * 0.5;
    const volume = Math.floor(Math.random() * 1000000 + 200000);

    data.push({
      time,
      open: parseFloat(open.toFixed(6)),
      high: parseFloat(high.toFixed(6)),
      low: Math.max(parseFloat(low.toFixed(6)), 0.0001),
      close: parseFloat(close.toFixed(6)),
      volume,
    });

    price = close;
  }

  return data;
}

export const MOCK_NEWS: NewsItem[] = [
  {
    id: '1',
    title: 'Federal Reserve Holds Rates Steady Amid Inflation Concerns',
    summary: 'The Fed opted to keep interest rates unchanged as policymakers assess the impact of previous hikes on the economy.',
    source: 'Reuters',
    url: '#',
    published_at: new Date(Date.now() - 1800000).toISOString(),
    sentiment: 'neutral',
  },
  {
    id: '2',
    title: 'Apple Beats Q4 Earnings Estimates, iPhone Sales Surge 8%',
    summary: "Apple Inc. reported stronger-than-expected quarterly results, driven by record iPhone sales and services revenue growth.",
    source: 'Bloomberg',
    url: '#',
    published_at: new Date(Date.now() - 3600000).toISOString(),
    sentiment: 'positive',
  },
  {
    id: '3',
    title: 'Bitcoin Hits 3-Month High as Institutional Buying Picks Up',
    summary: 'Bitcoin surged past $64,000 as institutional investors continued to accumulate the cryptocurrency amid ETF inflows.',
    source: 'CoinDesk',
    url: '#',
    published_at: new Date(Date.now() - 5400000).toISOString(),
    sentiment: 'positive',
  },
  {
    id: '4',
    title: 'Tesla Faces Production Challenges at Gigafactory Berlin',
    summary: 'Supply chain disruptions and labor disputes are causing production slowdowns at Tesla\'s European manufacturing facility.',
    source: 'Financial Times',
    url: '#',
    published_at: new Date(Date.now() - 7200000).toISOString(),
    sentiment: 'negative',
  },
  {
    id: '5',
    title: 'EUR/USD Edges Higher as ECB Signals Rate Pause',
    summary: 'The euro gained against the dollar after European Central Bank officials indicated a potential pause in rate hikes.',
    source: 'Forex Live',
    url: '#',
    published_at: new Date(Date.now() - 9000000).toISOString(),
    sentiment: 'positive',
  },
  {
    id: '6',
    title: 'NVIDIA Reports Record Data Center Revenue Amid AI Boom',
    summary: 'NVIDIA\'s data center segment hit a new record as demand for AI chips continues to outpace supply globally.',
    source: 'CNBC',
    url: '#',
    published_at: new Date(Date.now() - 10800000).toISOString(),
    sentiment: 'positive',
  },
  {
    id: '7',
    title: 'Ethereum Developers Confirm Next Network Upgrade Timeline',
    summary: 'Ethereum core developers announced the testnet schedule for the next major protocol upgrade, boosting developer confidence.',
    source: 'The Block',
    url: '#',
    published_at: new Date(Date.now() - 14400000).toISOString(),
    sentiment: 'positive',
  },
  {
    id: '8',
    title: 'Reliance Industries Expands Green Energy Portfolio',
    summary: 'Reliance announced a $2B investment in renewable energy projects across India, reinforcing its clean energy transition strategy.',
    source: 'Economic Times',
    url: '#',
    published_at: new Date(Date.now() - 18000000).toISOString(),
    sentiment: 'positive',
  },
];

export function getAssetBySymbol(symbol: string): Asset | undefined {
  return MOCK_ASSETS.find(a => a.symbol === symbol);
}

export function simulatePriceUpdate(asset: Asset): Asset {
  const volatility = asset.price * 0.003;
  const change = (Math.random() - 0.5) * volatility;
  const newPrice = Math.max(asset.price + change, 0.0001);
  const dailyChange = asset.change + change * 0.1;
  return {
    ...asset,
    price: parseFloat(newPrice.toFixed(asset.type === 'forex' ? 4 : 2)),
    change: parseFloat(dailyChange.toFixed(asset.type === 'forex' ? 4 : 2)),
    changePercent: parseFloat(((dailyChange / (newPrice - dailyChange)) * 100).toFixed(2)),
  };
}

export const MOCK_LEADERBOARD = [
  { rank: 1, username: 'CryptoWolf_99', total_pnl: 48250.50, win_rate: 78.3, total_trades: 234, avatar: 'CW' },
  { rank: 2, username: 'StockHunter_X', total_pnl: 32180.25, win_rate: 71.5, total_trades: 187, avatar: 'SH' },
  { rank: 3, username: 'ForexMaster_Pro', total_pnl: 28940.00, win_rate: 68.9, total_trades: 312, avatar: 'FM' },
  { rank: 4, username: 'TradingBot_Alpha', total_pnl: 21560.75, win_rate: 65.2, total_trades: 421, avatar: 'TB' },
  { rank: 5, username: 'BullMarket_Sam', total_pnl: 18320.40, win_rate: 63.1, total_trades: 156, avatar: 'BM' },
  { rank: 6, username: 'DayTrader_Elite', total_pnl: 14875.20, win_rate: 61.8, total_trades: 289, avatar: 'DT' },
  { rank: 7, username: 'SwingKing_2024', total_pnl: 12430.90, win_rate: 59.4, total_trades: 98, avatar: 'SK' },
  { rank: 8, username: 'QuantQueen_Ana', total_pnl: 9870.60, win_rate: 57.2, total_trades: 178, avatar: 'QQ' },
  { rank: 9, username: 'ValueInvestor_J', total_pnl: 7654.30, win_rate: 54.9, total_trades: 67, avatar: 'VI' },
  { rank: 10, username: 'NightScalper_7', total_pnl: 5230.10, win_rate: 52.3, total_trades: 543, avatar: 'NS' },
];
