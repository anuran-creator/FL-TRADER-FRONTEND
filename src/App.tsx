import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TradingProvider } from './context/TradingContext';
import AuthPage from './components/auth/AuthPage';
import ResetPasswordPage from './components/auth/ResetPasswordPage';
import Layout from './components/layout/Layout';
import Dashboard from './components/dashboard/Dashboard';
import TradingPage from './components/trading/TradingPage';
import Portfolio from './components/portfolio/Portfolio';
import Watchlist from './components/watchlist/Watchlist';
import Leaderboard from './components/leaderboard/Leaderboard';
import Analytics from './components/analytics/Analytics';
import PriceAlerts from './components/alerts/PriceAlerts';
import type { Page } from './types';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  // ── Handle /reset-password URL (from Supabase email link) ───────────────────
  const isResetPasswordPage = window.location.pathname === '/reset-password';
  if (isResetPasswordPage) {
    return <ResetPasswordPage />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0e1a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">FL Trader</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard onNavigate={setCurrentPage} />;
      case 'trading': return <TradingPage onNavigate={setCurrentPage} />;
      case 'portfolio': return <Portfolio onNavigate={setCurrentPage} />;
      case 'watchlist': return <Watchlist onNavigate={setCurrentPage} />;
      case 'leaderboard': return <Leaderboard />;
      case 'analytics': return <Analytics />;
      case 'alerts': return <PriceAlerts />;
      default: return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <TradingProvider>
      <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
        {renderPage()}
      </Layout>
    </TradingProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}