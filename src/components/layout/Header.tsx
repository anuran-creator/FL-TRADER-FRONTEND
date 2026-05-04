import { Menu, Search, Bell, TrendingUp, TrendingDown } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';
import type { Page } from '../../types';

interface HeaderProps {
  currentPage: Page;
  onToggleSidebar: () => void;
}

const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Dashboard',
  trading: 'Trade',
  portfolio: 'Portfolio',
  watchlist: 'Watchlist',
  leaderboard: 'Leaderboard',
  analytics: 'Analytics',
  alerts: 'Price Alerts',
};

export default function Header({ currentPage, onToggleSidebar }: HeaderProps) {
  const { assets } = useTrading();

  const topAssets = assets.slice(0, 5);

  return (
    <header className="h-14 bg-[#0f1117] border-b border-[#1e2538] flex items-center px-4 gap-4">
      <button onClick={onToggleSidebar} className="text-gray-500 hover:text-white transition-colors">
        <Menu size={20} />
      </button>

      <h1 className="text-white font-semibold text-base min-w-[100px]">{PAGE_TITLES[currentPage]}</h1>

      <div className="hidden md:flex items-center gap-4 flex-1 overflow-hidden">
        {topAssets.map(asset => (
          <div key={asset.symbol} className="flex items-center gap-2 shrink-0">
            <span className="text-gray-400 text-xs font-medium">{asset.symbol}</span>
            <span className="text-white text-xs font-mono">
              ${asset.price.toLocaleString('en-US', { minimumFractionDigits: asset.type === 'forex' ? 4 : 2, maximumFractionDigits: asset.type === 'forex' ? 4 : 2 })}
            </span>
            <span className={`flex items-center gap-0.5 text-xs font-medium ${asset.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {asset.changePercent >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
              {Math.abs(asset.changePercent).toFixed(2)}%
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <button className="w-8 h-8 bg-[#151929] border border-[#1e2538] rounded-lg flex items-center justify-center text-gray-500 hover:text-white transition-colors">
          <Search size={15} />
        </button>
        <button className="w-8 h-8 bg-[#151929] border border-[#1e2538] rounded-lg flex items-center justify-center text-gray-500 hover:text-white transition-colors relative">
          <Bell size={15} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-emerald-400 rounded-full" />
        </button>
      </div>
    </header>
  );
}
