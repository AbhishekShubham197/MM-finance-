import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiArrowsRightLeft,
  HiEye,
  HiBuildingLibrary,
  HiCurrencyRupee,
  HiCalendar,
} from 'react-icons/hi2';

const Accounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);
  const [ledgerDate, setLedgerDate] = useState(new Date().toISOString().split('T')[0]);

  const { register: regAcc, handleSubmit: submitAcc, reset: resetAcc } = useForm();
  const { register: regTrf, handleSubmit: submitTrf, reset: resetTrf } = useForm();

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/accounts');
      setAccounts(res.data.accounts || []);
      setTotalBalance(res.data.total_balance || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleOpenAddAccount = () => {
    resetAcc({
      account_name: '',
      account_type: 'bank',
      bank_name: '',
      account_number: '',
      ifsc_code: '',
      branch: '',
      opening_balance: 0,
      notes: '',
    });
    setAccountModalOpen(true);
  };

  const handleCreateAccount = async (data) => {
    try {
      await api.post('/accounts', data);
      setAccountModalOpen(false);
      fetchAccounts();
      alert('Account added successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating account');
    }
  };

  const handleOpenTransfer = () => {
    resetTrf({
      from_account_id: accounts[0]?.id || '',
      to_account_id: accounts[1]?.id || '',
      amount: '',
      transfer_date: new Date().toISOString().split('T')[0],
      reference_number: '',
      notes: '',
    });
    setTransferModalOpen(true);
  };

  const handleTransferSubmit = async (data) => {
    try {
      await api.post('/accounts-transfer', data);
      setTransferModalOpen(false);
      fetchAccounts();
      alert('Internal fund transfer completed without affecting profit and loss.');
    } catch (err) {
      alert(err.response?.data?.message || 'Transfer failed');
    }
  };

  const handleViewLedger = async (acc, date = ledgerDate) => {
    setSelectedAccount(acc);
    try {
      const res = await api.get(`/accounts/${acc.id}/ledger?date=${date}`);
      setLedgerData(res.data);
      setLedgerModalOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Cashbook & Account Management</h2>
          <p className="text-xs text-slate-400 mt-0.5">Physical cashbox vaults, current bank accounts & internal fund transfers</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenTransfer}
            className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition"
          >
            <HiArrowsRightLeft className="w-4 h-4" />
            Transfer Funds
          </button>
          <button
            onClick={handleOpenAddAccount}
            className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition"
          >
            <HiPlus className="w-4 h-4" />
            Add Account
          </button>
        </div>
      </div>

      {/* Total Liquid Capital Highlight */}
      <div className="glass-card p-6 rounded-2xl glow-emerald flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Liquid Business Capital</span>
          <h3 className="text-3xl font-extrabold text-white mt-1 font-mono">
            ₹{Number(totalBalance).toLocaleString()}
          </h3>
          <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Available real-time across {accounts.length} active business accounts
          </p>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs border border-slate-700">
            Cash: ₹{Number(accounts.filter(a => a.account_type === 'cash').reduce((s, a) => s + Number(a.current_balance), 0)).toLocaleString()}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs border border-slate-700">
            Bank: ₹{Number(accounts.filter(a => a.account_type === 'bank').reduce((s, a) => s + Number(a.current_balance), 0)).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Account Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {accounts.map((acc) => (
          <div key={acc.id} className="glass-card p-5 rounded-2xl flex flex-col justify-between border border-slate-800 hover:border-slate-700 transition">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-slate-400">{acc.account_code}</span>
                <Badge status={acc.account_type} />
              </div>
              <h4 className="text-base font-bold text-white tracking-wide">{acc.account_name}</h4>
              <p className="text-xs text-slate-400 mt-0.5">{acc.bank_name || 'Cash In Hand Vault'}</p>
              {acc.account_number && (
                <p className="text-[11px] font-mono text-slate-500 mt-1">A/C: {acc.account_number}</p>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 flex items-end justify-between">
              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Current Balance</span>
                <span className="text-xl font-bold font-mono text-emerald-400">
                  ₹{Number(acc.current_balance).toLocaleString()}
                </span>
              </div>
              <button
                onClick={() => handleViewLedger(acc)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                <HiEye className="w-3.5 h-3.5" />
                Ledger
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Account Modal */}
      <Modal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        title="Add Cashbox or Bank Account"
        maxWidth="max-w-xl"
      >
        <form onSubmit={submitAcc(handleCreateAccount)} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Account Name *</label>
              <input
                type="text"
                {...regAcc('account_name', { required: true })}
                placeholder="e.g. HDFC Escrow Account"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Account Type *</label>
              <select
                {...regAcc('account_type', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white capitalize"
              >
                <option value="bank">Bank Account</option>
                <option value="cash">Cash in Hand (Vault)</option>
                <option value="reserve">Contingency Reserve</option>
                <option value="wallet">Digital Wallet</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Bank Name</label>
              <input
                type="text"
                {...regAcc('bank_name')}
                placeholder="e.g. HDFC Bank"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Account Number</label>
              <input
                type="text"
                {...regAcc('account_number')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">IFSC / Routing Code</label>
              <input
                type="text"
                {...regAcc('ifsc_code')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Opening Balance (₹) *</label>
              <input
                type="number"
                step="0.01"
                {...regAcc('opening_balance', { required: true, min: 0 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Notes</label>
            <textarea
              {...regAcc('notes')}
              rows="2"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setAccountModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg"
            >
              Create Account
            </button>
          </div>
        </form>
      </Modal>

      {/* Inter-Account Transfer Modal */}
      <Modal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transfer Funds Between Accounts"
        maxWidth="max-w-md"
      >
        <form onSubmit={submitTrf(handleTransferSubmit)} className="space-y-4 text-xs">
          <p className="text-slate-400 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
            Internal transfers do not affect profit, income, or expenses; they adjust cash and bank balances between accounts.
          </p>

          <div>
            <label className="block text-slate-400 mb-1">Source Account (Transfer From) *</label>
            <select
              {...regTrf('from_account_id', { required: true })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.account_name} (Bal: ₹{Number(a.current_balance).toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Destination Account (Transfer To) *</label>
            <select
              {...regTrf('to_account_id', { required: true })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.account_name} (Bal: ₹{Number(a.current_balance).toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Amount to Transfer (₹) *</label>
              <input
                type="number"
                step="0.01"
                {...regTrf('amount', { required: true, min: 1 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Transfer Date</label>
              <input
                type="date"
                {...regTrf('transfer_date', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Transfer Notes</label>
            <textarea
              {...regTrf('notes')}
              rows="2"
              placeholder="e.g. Replenishing main cashbox from HDFC Current Account"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setTransferModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg"
            >
              Execute Transfer
            </button>
          </div>
        </form>
      </Modal>

      {/* Daily Cashbook / Bank Ledger Modal */}
      {ledgerModalOpen && ledgerData && (
        <Modal
          isOpen={ledgerModalOpen}
          onClose={() => setLedgerModalOpen(false)}
          title={`Daily Ledger: ${ledgerData.account?.account_name} (${ledgerData.date})`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-4 text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">Select Date:</span>
              <input
                type="date"
                value={ledgerDate}
                onChange={(e) => {
                  setLedgerDate(e.target.value);
                  handleViewLedger(selectedAccount, e.target.value);
                }}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
              />
            </div>

            {/* Balances summary */}
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Opening Balance</span>
                <span className="text-base font-bold font-mono text-white">₹{Number(ledgerData.opening_balance).toLocaleString()}</span>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Daily Inflow (+)</span>
                <span className="text-base font-bold font-mono text-emerald-400">₹{Number(ledgerData.daily_inflow).toLocaleString()}</span>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Daily Outflow (-)</span>
                <span className="text-base font-bold font-mono text-rose-400">₹{Number(ledgerData.daily_outflow).toLocaleString()}</span>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Closing Balance</span>
                <span className="text-base font-bold font-mono text-indigo-400">₹{Number(ledgerData.closing_balance).toLocaleString()}</span>
              </div>
            </div>

            {/* Daily entries */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Transactions on this Date</h4>
              <div className="max-h-60 overflow-y-auto border border-slate-800 rounded-xl bg-slate-900/50">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/80 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-2.5">Transaction #</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">Flow</th>
                      <th className="p-2.5">Amount</th>
                      <th className="p-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {ledgerData.transactions?.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-4 text-center text-slate-500">No transactions recorded on this date.</td>
                      </tr>
                    ) : (
                      ledgerData.transactions.map((t) => (
                        <tr key={t.id}>
                          <td className="p-2.5 font-mono text-white">{t.transaction_number}</td>
                          <td className="p-2.5 capitalize">{t.transaction_type?.replace('_', ' ')}</td>
                          <td className="p-2.5">
                            <span className={t.type_flow === 'inflow' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                              {t.type_flow}
                            </span>
                          </td>
                          <td className="p-2.5 font-mono font-bold">₹{Number(t.amount).toLocaleString()}</td>
                          <td className="p-2.5 text-slate-400">{t.notes}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Accounts;
