import type { Asset, CandleData, NewsItem } from '../types';
import { MOCK_ASSETS, MOCK_NEWS, generateCandleData } from './mockData';

const STOCK_API_KEY = import.meta.env.VITE_STOCK_API_KEY as string | undefined;
const CRYPTO_API_KEY = import.meta.env.VITE_CRYPTO_API_KEY as string | undefined;
const NEWS_API_KEY = import.meta.env.VITE_NEWS_API_KEY as string | undefined;

export async function fetchAssets(): Promise<Asset[]> {
  return MOCK_ASSETS;
}

export async function fetchAssetPrice(symbol: string): Promise<number | null> {
  const asset = MOCK_ASSETS.find(a => a.symbol === symbol);
  return asset ? asset.price : null;
}

export async function fetchCandleData(symbol: string, _timeframe = '1D'): Promise<CandleData[]> {
  const asset = MOCK_ASSETS.find(a => a.symbol === symbol);
  const basePrice = asset ? asset.price : 100;
  return generateCandleData(basePrice, 365);
}

export async function fetchNews(_symbol?: string): Promise<NewsItem[]> {
  if (NEWS_API_KEY) {
    return MOCK_NEWS;
  }
  return MOCK_NEWS;
}

export { STOCK_API_KEY, CRYPTO_API_KEY, NEWS_API_KEY };
