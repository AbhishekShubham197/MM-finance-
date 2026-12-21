import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import ReceiptModal from '../components/common/ReceiptModal';
import { TableRowSkeleton } from '../components/common/Skeleton';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiPrinter,
  HiArrowPathRoundedSquare,
  HiReceiptPercent,
} from 'react-icons/hi2';

const Repayments = () => {
  const [repayments, setRepayments] = useState([]);
  const [activeLoans, setActiveLoans] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [reverseModalOpen, setReverseModalOpen] = useState(false);
  const [selectedRepayment, setSelectedRepayment] = useState(null);
  const [receiptData, setReceiptData] = useState(null);

  const { register, handleSubmit, reset, watch, setValue } = useForm();
  const { register: regRev, handleSubmit: submitRev, reset: resetRev } = useForm();

  const watchedLoanId = watch('loan_given_id');
  const watchedPrincipal = watch('principal_amount') || 0;
  const watchedInterest = watch('interest_amount') || 0;
  const watchedPenalty = watch('penalty_amount') || 0;

  const totalCalculated = Number(watchedPrincipal) + Number(watchedInterest) + Number(watchedPenalty);

  const fetchRepayments = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/repayments?search=${search}`);
      setRepayments(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [lRes, aRes] = await Promise.all([
        api.get('/loans-given?status=active'),
        api.get('/accounts'),
      ]);
      setActiveLoans(lRes.data.data || []);
      setAccounts(aRes.data.accounts || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchRepayments();
    fetchMetadata();
  }, [search]);

  // When user selects a loan in the repayment modal, auto-fill expected installment amounts
  useEffect(() => {
    if (watchedLoanId && activeLoans.length > 0) {
      const loan = activeLoans.find((l) => String(l.id) === String(watchedLoanId));
      if (loan) {
        // Find next due installment or default estimate
        const pEst = Math.min(loan.principal_outstanding, loan.installment_amount * 0.8);
        const iEst = Math.min(loan.interest_outstanding, loan.installment_amount * 0.2);
        setValue('principal_amount', Math.round(pEst));
        setValue('interest_amount', Math.round(iEst));
      }
    }
  }, [watchedLoanId, activeLoans]);

  const handleOpenAdd = () => {
    reset({
      loan_given_id: activeLoans[0]?.id || '',
      payment_date: new Date().toISOString().split('T')[0],
      principal_amount: 0,
      interest_amount: 0,
      penalty_amount: 0,
      payment_method: 'bank_transfer',
      account_id: accounts[0]?.id || '',
      reference_number: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const onSubmitRepayment = async (formData) => {
    try {
      const res = await api.post('/repayments', formData);
      setModalOpen(false);
      fetchRepayments();
      // Show official printable receipt
      setReceiptData(res.data.receipt);
    } catch (err) {
      alert(err.response?.data?.message || 'Error recording repayment');
    }
  };

  const handleOpenReverse = (rep) => {
    setSelectedRepayment(rep);
    resetRev({ reversal_reason: '' });
    setReverseModalOpen(true);
  };

  const handleReverseSubmit = async (data) => {
    try {
      await api.post(`/repayments/${selectedRepayment.id}/reverse`, data);
      setReverseModalOpen(false);
      fetchRepayments();
      alert('Repayment reversed with full audit counter-entry.');
    } catch (err) {
      alert(err.response?.data?.message || 'Reversal failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Loan Repayments & Collections</h2>
          <p className="text-xs text-slate-400 mt-0.5">Record customer payments, auto installment settlements, and receipts</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Record Repayment
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by receipt #, customer name, loan code, UTR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Repayments Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Receipt Number</th>
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Customer & Loan</th>
                <th className="py-3.5 px-4 font-semibold">Principal Paid</th>
                <th className="py-3.5 px-4 font-semibold">Interest Paid</th>
                <th className="py-3.5 px-4 font-semibold">Penalty</th>
                <th className="py-3.5 px-4 font-semibold">Total Amount</th>
                <th className="py-3.5 px-4 font-semibold">Account / Method</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={10} rows={6} />
              ) : repayments.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-8 text-center text-slate-500">No repayments recorded.</td>
                </tr>
              ) : (
                repayments.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-400">
                      {rep.receipt_number}
                      <span className="block text-[10px] text-slate-500">{rep.repayment_code}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-mono">{rep.payment_date}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-white block">{rep.loan_given?.customer?.full_name || 'Customer'}</span>
                      <span className="text-[10px] font-mono text-emerald-400">{rep.loan_given?.loan_code}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-200">
                      ₹{Number(rep.principal_amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-emerald-400">
                      ₹{Number(rep.interest_amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-rose-400">
                      {Number(rep.penalty_amount) > 0 ? `₹${Number(rep.penalty_amount).toLocaleString()}` : '-'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-white text-sm">
                      ₹{Number(rep.total_amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-300">{rep.account?.account_name || 'N/A'}</div>
                      <div className="text-[10px] text-slate-500 uppercase">{rep.payment_method}</div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={rep.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setReceiptData(rep)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-medium transition"
                          title="Print Receipt"
                        >
                          <HiPrinter className="w-3.5 h-3.5" />
                          Receipt
                        </button>
                        {rep.status === 'completed' && (
                          <button
                            onClick={() => handleOpenReverse(rep)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                            title="Reverse Repayment"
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

      {/* Record Repayment Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Customer Loan Repayment"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmitRepayment)} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">Select Active Loan Account *</label>
            <select
              {...register('loan_given_id', { required: true })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            >
              {activeLoans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.loan_code} - {l.customer?.full_name} (Principal Bal: ₹{Number(l.principal_outstanding).toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3 p-3 bg-slate-900/80 rounded-xl border border-slate-800">
            <div>
              <label className="block text-slate-400 mb-1">Principal Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                {...register('principal_amount', { required: true, min: 0 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Interest Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                {...register('interest_amount', { required: true, min: 0 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Late Penalty (₹)</label>
              <input
                type="number"
                step="0.01"
                {...register('penalty_amount')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>
          </div>

          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 flex justify-between items-center">
            <span className="text-slate-300 font-medium">Total Payment Received:</span>
            <span className="text-xl font-bold font-mono text-emerald-400">₹{totalCalculated.toLocaleString()}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Credited Account (Receiving Cash/Bank) *</label>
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
                <option value="bank_transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
                <option value="cheque">Cheque</option>
                <option value="cash">Cash in Hand</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Payment Date</label>
              <input
                type="date"
                {...register('payment_date', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Transaction Ref / Cheque #</label>
              <input
                type="text"
                {...register('reference_number')}
                placeholder="Bank UTR or reference"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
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
              Post Repayment & Generate Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Reverse Repayment Modal */}
      {reverseModalOpen && selectedRepayment && (
        <Modal
          isOpen={reverseModalOpen}
          onClose={() => setReverseModalOpen(false)}
          title={`Reverse Repayment: ${selectedRepayment.receipt_number}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={submitRev(handleReverseSubmit)} className="space-y-4 text-xs">
            <p className="text-rose-400 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
              Reversal will restore loan outstanding balance, deduct credited cash/bank balance, and create an immutable audit counter-entry.
            </p>
            <div>
              <label className="block text-slate-400 mb-1">Reason for Reversal *</label>
              <textarea
                {...regRev('reversal_reason', { required: true, minLength: 5 })}
                rows="3"
                placeholder="e.g. Cheque bounced / incorrect entry recorded..."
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

      {/* Official Printable Receipt Modal */}
      <ReceiptModal
        isOpen={Boolean(receiptData)}
        onClose={() => setReceiptData(null)}
        data={receiptData}
      />
    </div>
  );
};

export default Repayments;
