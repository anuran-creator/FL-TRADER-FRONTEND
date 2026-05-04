import { useEffect, useState } from 'react';
import { Trophy, Medal, TrendingUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { MOCK_LEADERBOARD } from '../../lib/mockData';
import { useAuth } from '../../context/AuthContext';

interface Entry {
  rank: number;
  username: string;
  total_pnl: number;
  win_rate: number;
  total_trades: number;
  avatar: string;
  user_id?: string;
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      const { data } = await supabase
        .from('leaderboard_entries')
        .select('*')
        .order('total_pnl', { ascending: false })
        .limit(20);

      if (data && data.length > 0) {
        const mapped = data.map((d, i) => ({
          rank: i + 1,
          username: d.username,
          total_pnl: d.total_pnl,
          win_rate: d.win_rate,
          total_trades: d.total_trades,
          avatar: d.username.slice(0, 2).toUpperCase(),
          user_id: d.user_id,
        }));
        const merged = [...mapped, ...MOCK_LEADERBOARD.slice(mapped.length)].map((e, i) => ({ ...e, rank: i + 1 }));
        setEntries(merged);
      } else {
        setEntries(MOCK_LEADERBOARD);
      }
      setLoading(false);
    };

    fetchLeaderboard();
  }, []);

  const RankIcon = ({ rank }: { rank: number }) => {
    if (rank === 1) return <Trophy size={16} className="text-yellow-400" />;
    if (rank === 2) return <Medal size={16} className="text-gray-400" />;
    if (rank === 3) return <Medal size={16} className="text-orange-600" />;
    return <span className="text-gray-600 text-sm font-medium w-4 text-center">{rank}</span>;
  };

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white font-bold text-xl mb-1">Leaderboard</h2>
        <p className="text-gray-500 text-sm">Top performing demo traders this month.</p>
      </div>

      {!loading && top3.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[top3[1], top3[0], top3[2]].filter(Boolean).map((entry, idx) => {
            const isFirst = entry.rank === 1;
            return (
              <div
                key={entry.username}
                className={`bg-[#111827] border rounded-2xl p-5 text-center transition-all ${isFirst ? 'border-yellow-500/30 ring-1 ring-yellow-500/10' : 'border-[#1e2538]'} ${idx === 1 ? 'md:-mt-4' : ''}`}
              >
                {isFirst && <div className="text-2xl mb-2">👑</div>}
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold mx-auto mb-3 ${isFirst ? 'bg-yellow-500/10 text-yellow-400' : entry.rank === 2 ? 'bg-gray-500/10 text-gray-400' : 'bg-orange-600/10 text-orange-500'}`}>
                  {entry.avatar}
                </div>
                <p className="text-white font-semibold text-sm">{entry.username}</p>
                <p className={`text-xl font-bold mt-1 ${entry.total_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {entry.total_pnl >= 0 ? '+' : ''}${entry.total_pnl.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <RankIcon rank={entry.rank} />
                  <span className="text-gray-500 text-xs">{entry.win_rate.toFixed(1)}% win rate</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#1e2538] flex items-center gap-2">
          <TrendingUp size={16} className="text-emerald-400" />
          <span className="text-white font-semibold text-sm">Full Rankings</span>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : (
          <div className="divide-y divide-[#1e2538]">
            {entries.map(entry => {
              const isMe = entry.user_id === user?.id;
              return (
                <div
                  key={entry.username}
                  className={`flex items-center gap-4 px-5 py-3 transition-colors hover:bg-[#0f1117] ${isMe ? 'bg-emerald-500/5 border-l-2 border-l-emerald-500' : ''}`}
                >
                  <div className="w-8 flex items-center justify-center">
                    <RankIcon rank={entry.rank} />
                  </div>

                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">
                    {entry.avatar}
                  </div>

                  <div className="flex-1">
                    <p className={`text-sm font-medium ${isMe ? 'text-emerald-400' : 'text-white'}`}>
                      {entry.username} {isMe && <span className="text-xs text-emerald-600">(You)</span>}
                    </p>
                    <p className="text-gray-600 text-xs">{entry.total_trades} trades</p>
                  </div>

                  <div className="text-right hidden md:block">
                    <p className="text-gray-500 text-xs">Win Rate</p>
                    <p className={`text-sm font-medium ${entry.win_rate >= 50 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {entry.win_rate.toFixed(1)}%
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-gray-500 text-xs">P&L</p>
                    <p className={`text-sm font-bold ${entry.total_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {entry.total_pnl >= 0 ? '+' : ''}${entry.total_pnl.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
