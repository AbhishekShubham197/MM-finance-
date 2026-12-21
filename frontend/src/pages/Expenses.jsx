import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { TableRowSkeleton } from '../components/common/Skeleton';
import { useConfirm } from '../context/ConfirmContext';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiCheck,
  HiArrowPathRoundedSquare,
} from 'react-icons/hi2';

const Expenses = () => {
  const confirm = useConfirm();
  const [expenses, setExpenses] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [reverseModalOpen, setReverseModalOpen] = useState(false);
  const [selectedExp, setSelectedExp] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const { register: regRev, handleSubmit: submitRev, reset: resetRev } = useForm();

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      let url = `/expenses?search=${search}`;
      if (categoryFilter) url += `&category=${categoryFilter}`;
      if (statusFilter) url += `&status=${statusFilter}`;
      const res = await api.get(url);
      setExpenses(res.data.data || []);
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
    fetchExpenses();
    fetchAccounts();
  }, [search, categoryFilter, statusFilter]);

  const handleOpenAdd = () => {
    reset({
      category: 'office_supplies',
      expense_date: new Date().toISOString().split('T')[0],
      amount: 5000,
      account_id: accounts[0]?.id || '',
      payment_method: 'bank_transfer',
      description: '',
      auto_pay: true,
    });
    setModalOpen(true);
  };

  const onSubmitExpense = async (data) => {
    try {
      await api.post('/expenses', data);
      setModalOpen(false);
      fetchExpenses();
      alert('Expense recorded successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Error recording expense');
    }
  };

  const handleApprove = async (exp) => {
    const ok = await confirm({
      title: 'Approve Expense?',
      message: `Approve expense ${exp.expense_code} for ₹${exp.amount}? This will debit the selected account.`,
      confirmText: 'Approve Expense',
      variant: 'primary',
    });
    if (ok) {
      try {
        await api.post(`/expenses/${exp.id}/approve`);
        fetchExpenses();
        alert('Expense approved and debited from account.');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to approve expense');
      }
    }
  };

  const handleOpenReverse = (exp) => {
    setSelectedExp(exp);
    resetRev({ reversal_reason: '' });
    setReverseModalOpen(true);
  };

  const handleReverseSubmit = async (data) => {
    try {
      await api.post(`/expenses/${selectedExp.id}/reverse`, data);
      setReverseModalOpen(false);
      fetchExpenses();
      alert('Expense reversed and account balance restored.');
    } catch (err) {
      alert(err.response?.data?.message || 'Reversal failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Business Expense Management</h2>
          <p className="text-xs text-slate-400 mt-0.5">Track, categorize, approve operational overheads, and maintain audit records</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Record Expense
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[240px]">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by expense code or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-slate-300 focus:outline-none capitalize"
          >
            <option value="">All Categories</option>
            <option value="rent">Rent</option>
            <option value="utilities">Utilities</option>
            <option value="salaries">Salaries</option>
            <option value="commissions">Commissions</option>
            <option value="office_supplies">Office Supplies</option>
            <option value="legal_professional">Legal & Professional</option>
            <option value="it_software">IT & Software</option>
            <option value="travel">Travel</option>
            <option value="marketing">Marketing</option>
            <option value="bank_charges">Bank Charges</option>
            <option value="miscellaneous">Miscellaneous</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-slate-300 focus:outline-none capitalize"
          >
            <option value="">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="reversed">Reversed</option>
          </select>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Expense ID</th>
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Description</th>
                <th className="py-3.5 px-4 font-semibold">Amount</th>
                <th className="py-3.5 px-4 font-semibold">Account / Method</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={8} rows={6} />
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">No expenses recorded.</td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">{exp.expense_code}</td>
                    <td className="py-3 px-4 text-slate-300 font-mono">{exp.expense_date}</td>
                    <td className="py-3 px-4">
                      <span className="capitalize font-medium text-white">{exp.category?.replace('_', ' ')}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 max-w-xs truncate" title={exp.description}>
                      {exp.description}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-400 text-sm">
                      ₹{Number(exp.amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-300">{exp.account?.account_name || 'N/A'}</div>
                      <div className="text-[10px] text-slate-500 uppercase">{exp.payment_method}</div>
                    </td>
                    <td className="py-3 px-4"><Badge status={exp.status} /></td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {exp.status === 'pending_approval' && (
                          <button
                            onClick={() => handleApprove(exp)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-medium transition"
                            title="Approve & Pay"
                          >
                            <HiCheck className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        )}
                        {exp.status === 'paid' && (
                          <button
                            onClick={() => handleOpenReverse(exp)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                            title="Reverse Expense"
                          >
                            <HiArrowPathRoundedSquare className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Expense Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Business Expense"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit(onSubmitExpense)} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Expense Category *</label>
              <select
                {...register('category', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white capitalize"
              >
                <option value="office_supplies">Office Supplies</option>
                <option value="rent">Rent</option>
                <option value="utilities">Utilities & Internet</option>
                <option value="salaries">Salaries</option>
                <option value="commissions">Commissions</option>
                <option value="legal_professional">Legal & Professional</option>
                <option value="it_software">IT & Software</option>
                <option value="travel">Travel</option>
                <option value="marketing">Marketing</option>
                <option value="bank_charges">Bank Charges</option>
                <option value="miscellaneous">Miscellaneous</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Expense Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                {...register('amount', { required: true, min: 1 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Paid From Account *</label>
              <select
                {...register('account_id', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.account_name} (Bal: ₹{Number(acc.current_balance).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Payment Method</label>
              <select
                {...register('payment_method')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash in Hand</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Expense Date</label>
              <input
                type="date"
                {...register('expense_date', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="auto_pay"
                {...register('auto_pay')}
                className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-500"
              />
              <label htmlFor="auto_pay" className="text-slate-300">
                Direct Pay & Post (Skip approval)
              </label>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Description & Purpose *</label>
            <textarea
              {...register('description', { required: true })}
              rows="2"
              placeholder="Detailed description of the expense..."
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
              Save Expense Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Reverse Expense Modal */}
      {reverseModalOpen && selectedExp && (
        <Modal
          isOpen={reverseModalOpen}
          onClose={() => setReverseModalOpen(false)}
          title={`Reverse Expense: ${selectedExp.expense_code}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={submitRev(handleReverseSubmit)} className="space-y-4 text-xs">
            <p className="text-rose-400 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
              Reversal will restore ₹{Number(selectedExp.amount).toLocaleString()} back to {selectedExp.account?.account_name} and create an auditable counter-entry.
            </p>
            <div>
              <label className="block text-slate-400 mb-1">Reason for Reversal *</label>
              <textarea
                {...regRev('reversal_reason', { required: true, minLength: 5 })}
                rows="3"
                placeholder="Reason for correcting/reversing this expense..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReverseModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded-lg"
              >
                Confirm Reversal
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Expenses;
