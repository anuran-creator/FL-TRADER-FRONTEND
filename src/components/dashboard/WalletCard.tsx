import { useState } from 'react';
import { Wallet, Plus, RefreshCw, AlertTriangle, TrendingUp, DollarSign, X } from 'lucide-react';
import { useTrading } from '../../context/TradingContext';

export default function WalletCard() {
  const { wallet, positions, addFunds, takeLoan, resetWallet } = useTrading();
  const [showFundModal, setShowFundModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddFunds = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    setLoading(true);
    await addFunds(amt);
    setAmount('');
    setShowFundModal(false);
    setLoading(false);
  };

  const handleLoan = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;
    setLoading(true);
    await takeLoan(amt);
    setAmount('');
    setShowLoanModal(false);
    setLoading(false);
  };

  const handleReset = async () => {
    if (!confirm('Reset wallet to $10,000? All open positions will be closed.')) return;
    await resetWallet();
  };

  const closeModal = () => {
    setShowFundModal(false);
    setShowLoanModal(false);
    setAmount('');
  };

  // FIX: Show skeleton with working buttons instead of returning null
  if (!wallet) {
    return (
      <>
        <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                <Wallet size={16} className="text-emerald-400" />
              </div>
              <span className="text-white font-semibold text-sm">Trading Wallet</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowFundModal(true)}
                className="flex items-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
              >
                <Plus size={13} /> Add Funds
              </button>
              <button
                onClick={() => setShowLoanModal(true)}
                className="flex items-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
              >
                <DollarSign size={13} /> Loan
              </button>
            </div>
          </div>
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500 text-sm">Loading wallet data...</p>
            </div>
          </div>
        </div>

        {/* Modal still works even while wallet loads */}
        {(showFundModal || showLoanModal) && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-6 w-full max-w-sm mx-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-semibold">
                  {showFundModal ? 'Add Virtual Funds' : 'Take Virtual Loan'}
                </h3>
                <button onClick={closeModal} className="text-gray-500 hover:text-white">
                  <X size={18} />
                </button>
              </div>
              <p className="text-gray-500 text-xs text-center py-4">
                Wallet is still loading. Please wait a moment and try again.
              </p>
              <button onClick={closeModal} className="w-full py-3 rounded-xl bg-[#1e2538] text-gray-400 text-sm">
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  const unrealizedPnl = positions.reduce((sum, p) => sum + (p.unrealizedPnl ?? 0), 0);
  const usedMargin = positions.reduce((sum, p) => sum + p.entry_price * p.quantity, 0);
  const equity = wallet.balance + unrealizedPnl;
  const isOverLeveraged = wallet.loans > wallet.balance * 0.5;

  return (
    <>
      <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
              <Wallet size={16} className="text-emerald-400" />
            </div>
            <span className="text-white font-semibold text-sm">Trading Wallet</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFundModal(true)}
              className="flex items-center gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              <Plus size={13} /> Add Funds
            </button>
            <button
              onClick={() => setShowLoanModal(true)}
              className="flex items-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              <DollarSign size={13} /> Loan
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 bg-gray-500/10 hover:bg-gray-500/20 text-gray-400 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              <RefreshCw size={13} /> Reset
            </button>
          </div>
        </div>

        {isOverLeveraged && (
          <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 rounded-xl px-4 py-3 mb-4">
            <AlertTriangle size={15} className="text-orange-400 shrink-0" />
            <p className="text-orange-400 text-xs">
              Warning: High leverage detected. Loans exceed 50% of balance.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            {
              label: 'Balance',
              value: `$${wallet.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              color: 'text-white',
            },
            {
              label: 'Equity',
              value: `$${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              color: equity >= 10000 ? 'text-emerald-400' : 'text-red-400',
            },
            {
              label: 'Used Margin',
              value: `$${usedMargin.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              color: 'text-yellow-400',
            },
            {
              label: 'Unrealized P&L',
              value: `${unrealizedPnl >= 0 ? '+' : ''}$${unrealizedPnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              color: unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400',
            },
            {
              label: 'Loans',
              value: `$${wallet.loans.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              color: wallet.loans > 0 ? 'text-orange-400' : 'text-gray-500',
            },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[#0b0e1a] rounded-xl p-3">
              <p className="text-gray-500 text-xs mb-1">{label}</p>
              <p className={`font-bold text-sm ${color}`}>{value}</p>
            </div>
          ))}
        </div>
      </div>

      {(showFundModal || showLoanModal) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#111827] border border-[#1e2538] rounded-2xl p-6 w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold">
                {showFundModal ? 'Add Virtual Funds' : 'Take Virtual Loan'}
              </h3>
              <button onClick={closeModal} className="text-gray-500 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {showLoanModal && (
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl px-4 py-3 mb-4">
                <p className="text-orange-400 text-xs">
                  Virtual loans increase your risk. Trade responsibly with borrowed funds.
                </p>
              </div>
            )}

            <div className="flex gap-2 mb-4">
              {[1000, 5000, 10000, 25000].map(v => (
                <button
                  key={v}
                  onClick={() => setAmount(String(v))}
                  className="flex-1 bg-[#0b0e1a] border border-[#1e2538] text-gray-400 hover:text-white hover:border-emerald-500 text-xs py-2 rounded-lg transition-colors"
                >
                  ${v.toLocaleString()}
                </button>
              ))}
            </div>

            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="Enter amount..."
              className="w-full bg-[#0b0e1a] border border-[#1e2538] rounded-xl px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-emerald-500 mb-4"
            />

            <button
              onClick={showFundModal ? handleAddFunds : handleLoan}
              disabled={loading || !amount || parseFloat(amount) <= 0}
              className={`w-full py-3 rounded-xl text-white font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                showFundModal ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-blue-500 hover:bg-blue-400'
              }`}
            >
              {loading
                ? 'Processing...'
                : showFundModal
                ? `Add $${parseFloat(amount || '0').toLocaleString()}`
                : `Take $${parseFloat(amount || '0').toLocaleString()} Loan`}
            </button>
          </div>
        </div>
      )}
    </>
  );
}