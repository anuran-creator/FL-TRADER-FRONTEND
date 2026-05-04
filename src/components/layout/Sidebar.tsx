import { TrendingUp, LayoutDashboard, LineChart, Briefcase, Star, Trophy, BarChart2, Bell, LogOut, ChevronRight } from 'lucide-react';
import type { Page } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useTrading } from '../../context/TradingContext';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  collapsed: boolean;
}

const NAV_ITEMS: { page: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'trading', label: 'Trade', icon: LineChart },
  { page: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { page: 'watchlist', label: 'Watchlist', icon: Star },
  { page: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { page: 'analytics', label: 'Analytics', icon: BarChart2 },
  { page: 'alerts', label: 'Alerts', icon: Bell },
];

export default function Sidebar({ currentPage, onNavigate, collapsed }: SidebarProps) {
  const { signOut, user } = useAuth();
  const { wallet } = useTrading();

  const username = user?.user_metadata?.username || user?.email?.split('@')[0] || 'Trader';
  const initials = username.slice(0, 2).toUpperCase();

  return (
    <aside className={`h-full bg-[#0f1117] border-r border-[#1e2538] flex flex-col transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-[220px]'}`}>
      <div className="flex items-center gap-3 px-4 py-5 border-b border-[#1e2538]">
        <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center shrink-0">
          <TrendingUp size={18} className="text-white" />
        </div>
        {!collapsed && <span className="text-white font-bold text-base tracking-tight">Financial Lifeguard Trader</span>}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ page, label, icon: Icon }) => {
          const active = currentPage === page;
          return (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative ${
                active
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'text-gray-500 hover:text-gray-200 hover:bg-[#1a1f2e]'
              }`}
            >
              {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-emerald-400 rounded-r-full" />}
              <Icon size={18} className={active ? 'text-emerald-400' : 'group-hover:text-gray-200'} />
              {!collapsed && <span className="text-sm font-medium">{label}</span>}
              {!collapsed && active && <ChevronRight size={14} className="ml-auto text-emerald-400" />}
            </button>
          );
        })}
      </nav>

      {!collapsed && wallet && (
        <div className="mx-3 mb-3 p-3 bg-[#151929] rounded-xl border border-[#1e2538]">
          <p className="text-xs text-gray-500 mb-1">Available Balance</p>
          <p className="text-emerald-400 font-bold text-lg">${wallet.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
      )}

      <div className="p-3 border-t border-[#1e2538]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center shrink-0">
            <span className="text-white text-xs font-bold">{initials}</span>
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-medium truncate">{username}</p>
                <p className="text-gray-600 text-xs truncate">{user?.email}</p>
              </div>
              <button onClick={signOut} className="text-gray-600 hover:text-red-400 transition-colors">
                <LogOut size={15} />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
