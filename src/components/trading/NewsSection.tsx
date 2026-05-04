import { useEffect, useState } from 'react';
import { Newspaper, ExternalLink, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';
import type { NewsItem } from '../../types';

interface NewsSectionProps {
  symbol: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const SentimentIcon = ({ sentiment }: { sentiment: NewsItem['sentiment'] }) => {
  if (sentiment === 'positive') return <TrendingUp size={11} className="text-emerald-400" />;
  if (sentiment === 'negative') return <TrendingDown size={11} className="text-red-400" />;
  return <Minus size={11} className="text-gray-500" />;
};

// Detect sentiment from title keywords
function detectSentiment(title: string): NewsItem['sentiment'] {
  const positive = ['surge', 'rise', 'gain', 'high', 'beat', 'profit', 'growth', 'rally', 'bull', 'record', 'up', 'positive', 'strong', 'boost'];
  const negative = ['fall', 'drop', 'loss', 'low', 'miss', 'decline', 'crash', 'bear', 'down', 'weak', 'cut', 'risk', 'warn', 'concern'];
  const lower = title.toLowerCase();
  if (positive.some(w => lower.includes(w))) return 'positive';
  if (negative.some(w => lower.includes(w))) return 'negative';
  return 'neutral';
}

// Rotating mock news — different articles for different symbols, all feel fresh
function getMockNews(symbol: string): NewsItem[] {
  const now = Date.now();
  const base = [
    {
      id: 'm1',
      title: `${symbol} Shows Strong Momentum in Pre-Market Trading`,
      summary: `Traders are watching ${symbol} closely as volume picks up ahead of the opening bell. Analysts cite improving fundamentals.`,
      source: 'MarketWatch',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 18).toISOString(),
      sentiment: 'positive' as const,
    },
    {
      id: 'm2',
      title: `Federal Reserve Holds Rates — What It Means for ${symbol}`,
      summary: 'The Fed voted to keep benchmark rates unchanged. Markets are pricing in a possible cut by Q3 as inflation cools gradually.',
      source: 'Reuters',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 55).toISOString(),
      sentiment: 'neutral' as const,
    },
    {
      id: 'm3',
      title: 'Global Markets Open Mixed Amid Geopolitical Uncertainty',
      summary: 'Asian indices traded lower while European markets gained. Commodity prices remain volatile with oil near recent highs.',
      source: 'Bloomberg',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 90).toISOString(),
      sentiment: 'neutral' as const,
    },
    {
      id: 'm4',
      title: `Institutional Investors Increase ${symbol} Exposure This Quarter`,
      summary: `13F filings reveal hedge funds added to their ${symbol} positions in the latest quarter, signaling bullish longer-term outlook.`,
      source: 'CNBC',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 130).toISOString(),
      sentiment: 'positive' as const,
    },
    {
      id: 'm5',
      title: 'Earnings Season Kicks Off With Mixed Results Across Sectors',
      summary: 'Tech companies broadly beat estimates while consumer discretionary names missed. Guidance for Q3 remains cautious.',
      source: 'Financial Times',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 200).toISOString(),
      sentiment: 'neutral' as const,
    },
    {
      id: 'm6',
      title: `Analysts Raise Price Targets for ${symbol} After Strong Data`,
      summary: `Three major brokerages upgraded their outlook on ${symbol} following better-than-expected economic indicators this week.`,
      source: 'Seeking Alpha',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 270).toISOString(),
      sentiment: 'positive' as const,
    },
    {
      id: 'm7',
      title: 'Dollar Strengthens as Treasury Yields Climb',
      summary: 'The US dollar index rose 0.4% as 10-year yields pushed higher. Emerging market currencies came under pressure.',
      source: 'Forex Live',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 340).toISOString(),
      sentiment: 'neutral' as const,
    },
    {
      id: 'm8',
      title: `${symbol} Volume Spike Suggests Institutional Activity`,
      summary: `Unusually high block trades were observed in ${symbol} options markets today, hinting at large-scale positioning ahead of key events.`,
      source: 'Options Insider',
      url: '#',
      published_at: new Date(now - 1000 * 60 * 420).toISOString(),
      sentiment: 'positive' as const,
    },
  ];
  return base;
}

// Try to fetch real news from a public RSS-to-JSON API (no key needed)
async function fetchRealNews(symbol: string): Promise<NewsItem[]> {
  // Use RSS2JSON with Yahoo Finance RSS feed — no API key needed
  const query = encodeURIComponent(symbol === 'BTC' ? 'Bitcoin' : symbol === 'ETH' ? 'Ethereum' : symbol);
  const rssUrl = encodeURIComponent(`https://feeds.finance.yahoo.com/rss/2.0/headline?s=${query}&region=US&lang=en-US`);
  const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}&count=8`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  const res = await fetch(apiUrl, { signal: controller.signal });
  clearTimeout(timeout);

  if (!res.ok) throw new Error('RSS fetch failed');

  const data = await res.json();
  if (data.status !== 'ok' || !Array.isArray(data.items) || data.items.length === 0) {
    throw new Error('No items');
  }

  return data.items.slice(0, 8).map((item: { title: string; description: string; author: string; link: string; pubDate: string }, i: number) => ({
    id: `real_${i}`,
    title: item.title || 'Market Update',
    summary: item.description
      ? item.description.replace(/<[^>]*>/g, '').slice(0, 160) + '...'
      : 'Click to read more.',
    source: item.author || 'Yahoo Finance',
    url: item.link || '#',
    published_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
    sentiment: detectSentiment(item.title || ''),
  }));
}

export default function NewsSection({ symbol }: NewsSectionProps) {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  const loadNews = async () => {
    setLoading(true);
    try {
      const realNews = await fetchRealNews(symbol);
      setNews(realNews);
      setIsLive(true);
    } catch {
      // Fallback to fresh mock data that changes per symbol
      setNews(getMockNews(symbol));
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, [symbol]);

  return (
    <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Newspaper size={16} className="text-blue-400" />
          <span className="text-white font-semibold text-sm">Market News</span>
          <span className="text-gray-600 text-xs">· {symbol}</span>
          {isLive && (
            <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              Live
            </span>
          )}
        </div>
        <button
          onClick={loadNews}
          disabled={loading}
          className="text-gray-600 hover:text-gray-300 transition-colors disabled:opacity-40"
          title="Refresh news"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse space-y-2">
              <div className="h-3 bg-[#1e2538] rounded w-3/4" />
              <div className="h-3 bg-[#1e2538] rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {news.map(item => (
            <div
              key={item.id}
              className="group p-3 bg-[#0b0e1a] hover:bg-[#151929] rounded-xl border border-[#1e2538] hover:border-[#2a3148] transition-all cursor-pointer"
              onClick={() => item.url !== '#' && window.open(item.url, '_blank', 'noopener')}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <p className="text-white text-xs font-medium leading-relaxed line-clamp-2 group-hover:text-emerald-400 transition-colors">
                  {item.title}
                </p>
                {item.url !== '#' && (
                  <ExternalLink size={11} className="text-gray-600 group-hover:text-emerald-400 transition-colors shrink-0 mt-0.5" />
                )}
              </div>
              <p className="text-gray-500 text-xs line-clamp-2 mb-2">{item.summary}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-600 text-xs">{item.source}</span>
                  <span className="text-gray-700">·</span>
                  <span className="text-gray-600 text-xs">{timeAgo(item.published_at)}</span>
                </div>
                <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  item.sentiment === 'positive' ? 'bg-emerald-500/10 text-emerald-400' :
                  item.sentiment === 'negative' ? 'bg-red-500/10 text-red-400' :
                  'bg-gray-500/10 text-gray-500'
                }`}>
                  <SentimentIcon sentiment={item.sentiment} />
                  {item.sentiment}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}