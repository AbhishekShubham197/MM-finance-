import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { TableRowSkeleton } from '../components/common/Skeleton';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiArrowPathRoundedSquare,
  HiArrowDownLeft,
  HiArrowUpRight,
  HiArrowsRightLeft,
} from 'react-icons/hi2';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [flowFilter, setFlowFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [reverseModalOpen, setReverseModalOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const { register: regRev, handleSubmit: submitRev, reset: resetRev } = useForm();

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      let url = `/transactions?search=${search}`;
      if (typeFilter) url += `&transaction_type=${typeFilter}`;
      if (flowFilter) url += `&type_flow=${flowFilter}`;
      const res = await api.get(url);
      setTransactions(res.data.data || []);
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
    fetchTransactions();
    fetchAccounts();
  }, [search, typeFilter, flowFilter]);

  const handleOpenAdd = () => {
    reset({
      transaction_date: new Date().toISOString().split('T')[0],
      transaction_type: 'capital_introduced',
      amount: 100000,
      account_id: accounts[0]?.id || '',
      payment_method: 'bank_transfer',
      reference_number: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const onSubmitTransaction = async (formData) => {
    try {
      await api.post('/transactions', formData);
      setModalOpen(false);
      fetchTransactions();
      alert('Transaction entry posted to ledger successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Error posting transaction');
    }
  };

  const handleOpenReverse = (txn) => {
    setSelectedTxn(txn);
    resetRev({ reversal_reason: '' });
    setReverseModalOpen(true);
  };

  const handleReverseSubmit = async (data) => {
    try {
      await api.post(`/transactions/${selectedTxn.id}/reverse`, data);
      setReverseModalOpen(false);
      fetchTransactions();
      alert('Transaction reversed with counter-entry in ledger.');
    } catch (err) {
      alert(err.response?.data?.message || 'Reversal failed');
    }
  };

  const getFlowBadge = (flow) => {
    if (flow === 'inflow') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
          <HiArrowDownLeft className="w-3 h-3" /> Inflow
        </span>
      );
    } else if (flow === 'outflow') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
          <HiArrowUpRight className="w-3 h-3" /> Outflow
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
        <HiArrowsRightLeft className="w-3 h-3" /> Transfer
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Central Financial Transaction Ledger</h2>
          <p className="text-xs text-slate-400 mt-0.5">Immutable audit trail of all capital inflows, outflows & disbursements</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Post Manual Journal Entry
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[240px]">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by transaction #, reference, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={flowFilter}
            onChange={(e) => setFlowFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-slate-300 focus:outline-none capitalize"
          >
            <option value="">All Flows</option>
            <option value="inflow">Inflow (+)</option>
            <option value="outflow">Outflow (-)</option>
            <option value="transfer">Transfer (=)</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-slate-300 focus:outline-none capitalize"
          >
            <option value="">All Transaction Types</option>
            <option value="loan_disbursement">Loan Disbursement</option>
            <option value="loan_repayment">Loan Repayment</option>
            <option value="principal_received">Principal Received (Borrowing)</option>
            <option value="principal_repaid">Principal Repaid</option>
            <option value="interest_paid">Interest Paid</option>
            <option value="capital_introduced">Capital Introduced</option>
            <option value="capital_withdrawn">Capital Withdrawn</option>
            <option value="expense">Expense</option>
            <option value="salary_payment">Salary Payment</option>
            <option value="associate_commission">Associate Commission</option>
            <option value="fund_transfer">Fund Transfer</option>
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Transaction #</th>
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Type</th>
                <th className="py-3.5 px-4 font-semibold">Flow</th>
                <th className="py-3.5 px-4 font-semibold">Amount</th>
                <th className="py-3.5 px-4 font-semibold">Account</th>
                <th className="py-3.5 px-4 font-semibold">Notes / Reference</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={9} rows={6} />
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-slate-500">No transactions found.</td>
                </tr>
              ) : (
                transactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      {txn.transaction_number}
                      {txn.reference_number && (
                        <span className="block text-[10px] text-slate-500 font-normal">Ref: {txn.reference_number}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-mono">{txn.transaction_date}</td>
                    <td className="py-3 px-4 capitalize text-slate-300 font-medium">
                      {txn.transaction_type?.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4">{getFlowBadge(txn.type_flow)}</td>
                    <td className="py-3 px-4 font-mono font-bold text-sm">
                      <span className={txn.type_flow === 'inflow' ? 'text-emerald-400' : (txn.type_flow === 'outflow' ? 'text-rose-400' : 'text-blue-400')}>
                        {txn.type_flow === 'inflow' ? '+' : (txn.type_flow === 'outflow' ? '-' : '')}
                        ₹{Number(txn.amount).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {txn.account?.account_name || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-slate-400 max-w-xs truncate" title={txn.notes}>
                      {txn.notes || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={txn.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!txn.is_reversed && txn.status === 'posted' && (
                        <button
                          onClick={() => handleOpenReverse(txn)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Reverse Transaction Entry"
                        >
                          <HiArrowPathRoundedSquare className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Journal Entry Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Post Manual Journal Entry"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit(onSubmitTransaction)} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Transaction Type *</label>
              <select
                {...register('transaction_type', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white capitalize"
              >
                <option value="capital_introduced">Capital Introduced (Inflow)</option>
                <option value="capital_withdrawn">Capital Withdrawn (Outflow)</option>
                <option value="bank_deposit">Bank Cash Deposit (Inflow)</option>
                <option value="bank_withdrawal">Bank Cash Withdrawal (Outflow)</option>
                <option value="other">Other Authorized Entry</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                {...register('amount', { required: true, min: 1 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Target Account *</label>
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
              <label className="block text-slate-400 mb-1">Transaction Date</label>
              <input
                type="date"
                {...register('transaction_date', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Payment Method</label>
              <select
                {...register('payment_method')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Reference Number</label>
              <input
                type="text"
                {...register('reference_number')}
                placeholder="Bank or voucher reference"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Audit Notes & Narrative *</label>
            <textarea
              {...register('notes', { required: true })}
              rows="2"
              placeholder="Detailed description for audit trail..."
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
              Post to Ledger
            </button>
          </div>
        </form>
      </Modal>

      {/* Reversal Modal */}
      {reverseModalOpen && selectedTxn && (
        <Modal
          isOpen={reverseModalOpen}
          onClose={() => setReverseModalOpen(false)}
          title={`Reverse Transaction: ${selectedTxn.transaction_number}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={submitRev(handleReverseSubmit)} className="space-y-4 text-xs">
            <p className="text-rose-400 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
              Financial transactions cannot be permanently deleted. Reversing will post an opposing counter-entry and record an audit reason.
            </p>
            <div>
              <label className="block text-slate-400 mb-1">Reason for Reversal *</label>
              <textarea
                {...regRev('reversal_reason', { required: true, minLength: 5 })}
                rows="3"
                placeholder="Audit reason for reversing this transaction..."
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

export default Transactions;
