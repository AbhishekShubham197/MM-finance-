import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { TableRowSkeleton } from '../components/common/Skeleton';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiEye,
  HiCurrencyDollar,
  HiScale,
  HiBuildingLibrary,
  HiShieldCheck,
} from 'react-icons/hi2';

const CATEGORY_LABELS = {
  own_capital: '1. Own Capital',
  borrowed_funds: '2. Borrowed Funds',
  investor_borrowed: '3. Investor / Third Party Borrowed',
  lent_to_customers: '4. Funds Lent to Customers',
  available_for_lending: '5. Available for Lending (Float)',
  reserved_future: '6. Reserved for Future Payments',
  bank_funds: '7. Funds in Bank Accounts',
  cash_in_hand: '8. Cash in Hand',
};

const Funds = () => {
  const [funds, setFunds] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewFund, setViewFund] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  const fetchFunds = async () => {
    setLoading(true);
    try {
      let url = `/funds?search=${search}`;
      if (categoryFilter) url += `&category=${categoryFilter}`;
      const res = await api.get(url);
      setFunds(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await api.get('/accounts');
      setAccounts(res.data.accounts || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchFunds();
    fetchAccounts();
  }, [search, categoryFilter]);

  const handleOpenAdd = () => {
    reset({
      fund_name: '',
      category: 'own_capital',
      provider_name: '',
      principal_amount: 500000,
      interest_rate: 0,
      interest_rate_type: 'yearly',
      interest_calculation_method: 'flat',
      repayment_frequency: 'monthly',
      start_date: new Date().toISOString().split('T')[0],
      account_id: accounts[0]?.id || '',
      status: 'active',
      notes: '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      await api.post('/funds', data);
      setModalOpen(false);
      fetchFunds();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating fund');
    }
  };

  const handleViewBreakdown = async (f) => {
    try {
      const res = await api.get(`/funds/${f.id}`);
      setViewFund(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Central Fund Management</h2>
          <p className="text-xs text-slate-400 mt-0.5">Categorized capital distribution across 8 dedicated financial buckets</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Create Fund Entry
        </button>
      </div>

      {/* 8 Fund Categories Quick Reference Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setCategoryFilter(categoryFilter === key ? '' : key)}
            className={`p-2 rounded-xl text-left border transition ${
              categoryFilter === key
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-semibold shadow-sm'
                : 'glass-card border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
          >
            <span className="block truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by fund name, code, or provider..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Funds Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Fund Code</th>
                <th className="py-3.5 px-4 font-semibold">Fund Name & Category</th>
                <th className="py-3.5 px-4 font-semibold">Provider / Source</th>
                <th className="py-3.5 px-4 font-semibold">Principal Amount</th>
                <th className="py-3.5 px-4 font-semibold">Rate & Method</th>
                <th className="py-3.5 px-4 font-semibold">Expected Interest</th>
                <th className="py-3.5 px-4 font-semibold">Outstanding Due</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={9} rows={6} />
              ) : funds.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-slate-500">No funds registered in this category.</td>
                </tr>
              ) : (
                funds.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">{f.fund_code}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-white block">{f.fund_name}</span>
                      <span className="text-[10px] text-indigo-400 uppercase font-medium">{CATEGORY_LABELS[f.category] || f.category}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{f.provider_name || 'Internal'}</td>
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      ₹{Number(f.principal_amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {f.interest_rate > 0 ? (
                        <>
                          <span className="font-semibold text-emerald-400">{f.interest_rate}%</span> /{f.interest_rate_type} ({f.interest_calculation_method})
                        </>
                      ) : (
                        <span className="text-slate-500">0% (Equity/Cash)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-indigo-400">
                      ₹{Number(f.total_interest_payable || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      ₹{Number(f.outstanding_amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4"><Badge status={f.status} /></td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleViewBreakdown(f)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                        title="View Detailed Breakdown"
                      >
                        <HiEye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Fund Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Initialize Capital Fund Entry"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Fund Name *</label>
              <input
                type="text"
                {...register('fund_name', { required: true })}
                placeholder="e.g. Angel Debt Tranche B"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Fund Category (8 Core Types) *</label>
              <select
                {...register('category', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="own_capital">1. Own Capital</option>
                <option value="borrowed_funds">2. Borrowed Funds</option>
                <option value="investor_borrowed">3. Investor Borrowed</option>
                <option value="lent_to_customers">4. Funds Lent to Customers</option>
                <option value="available_for_lending">5. Available for Lending</option>
                <option value="reserved_future">6. Reserved for Future</option>
                <option value="bank_funds">7. Bank Funds</option>
                <option value="cash_in_hand">8. Cash in Hand</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Provider / Investor Name</label>
              <input
                type="text"
                {...register('provider_name')}
                placeholder="Individual or Institution"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Principal Amount (₹) *</label>
              <input
                type="number"
                {...register('principal_amount', { required: true, min: 0 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Interest Rate (%)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.05"
                  {...register('interest_rate')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
                <select
                  {...register('interest_rate_type')}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 text-white"
                >
                  <option value="yearly">/ Year</option>
                  <option value="monthly">/ Month</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Interest Calculation Method</label>
              <select
                {...register('interest_calculation_method')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="flat">Flat Interest</option>
                <option value="reducing_balance">Reducing Balance (EMI)</option>
                <option value="simple">Simple Interest</option>
                <option value="compound">Compound Interest</option>
                <option value="custom">Custom Configuration</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Start Date</label>
              <input
                type="date"
                {...register('start_date')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Allocated Account</label>
              <select
                {...register('account_id')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="">None / General</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>{acc.account_name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows="2"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg"
            >
              Initialize Fund
            </button>
          </div>
        </form>
      </Modal>

      {/* Detailed Breakdown Modal */}
      {viewFund && (
        <Modal
          isOpen={Boolean(viewFund)}
          onClose={() => setViewFund(null)}
          title={`Fund Breakdown: ${viewFund.fund?.fund_name} (${viewFund.fund?.fund_code})`}
        >
          <div className="space-y-4 text-xs text-slate-300">
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-900/80 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">Category:</span>
                <span className="font-semibold text-emerald-400">{CATEGORY_LABELS[viewFund.fund?.category] || viewFund.fund?.category}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Source / Provider:</span>
                <span className="font-semibold text-white">{viewFund.fund?.provider_name || 'Internal'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Rate Terms:</span>
                <span className="text-white">{viewFund.fund?.interest_rate}% ({viewFund.fund?.interest_calculation_method})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Status:</span>
                <Badge status={viewFund.fund?.status} />
              </div>
            </div>

            <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/80 space-y-2">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Detailed Financial Breakdown</h4>
              <div className="flex justify-between">
                <span className="text-slate-400">Initial Principal:</span>
                <span className="font-mono font-semibold text-white">₹{Number(viewFund.breakdown?.principal || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Interest Payable:</span>
                <span className="font-mono text-indigo-400">₹{Number(viewFund.breakdown?.interest || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Amount Repaid:</span>
                <span className="font-mono text-emerald-400">₹{Number(viewFund.breakdown?.amount_repaid || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-slate-700">
                <span className="text-slate-200">Current Outstanding Due:</span>
                <span className="font-mono text-amber-400">₹{Number(viewFund.breakdown?.outstanding_amount || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Funds;
