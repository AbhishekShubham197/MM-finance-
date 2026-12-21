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
  HiEye,
  HiCheckBadge,
  HiXCircle,
  HiBanknotes,
  HiCalendar,
  HiDocumentText,
} from 'react-icons/hi2';

const LoansGiven = () => {
  const confirm = useConfirm();
  const [loans, setLoans] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [disburseModalOpen, setDisburseModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [viewStatementLoan, setViewStatementLoan] = useState(null);
  const [schedulePreview, setSchedulePreview] = useState(null);

  const { register, handleSubmit, reset, watch } = useForm();
  const { register: regDisb, handleSubmit: submitDisb, reset: resetDisb } = useForm();
  const { register: regRej, handleSubmit: submitRej, reset: resetRej } = useForm();

  const watchedValues = watch(['principal_amount', 'interest_rate', 'interest_frequency', 'interest_calculation_method', 'number_of_installments', 'repayment_frequency', 'start_date']);

  const fetchLoans = async () => {
    setLoading(true);
    try {
      let url = `/loans-given?search=${search}`;
      if (statusFilter) url += `&status=${statusFilter}`;
      const res = await api.get(url);
      setLoans(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [cRes, aRes] = await Promise.all([
        api.get('/customers'),
        api.get('/accounts'),
      ]);
      setCustomers(cRes.data.data || []);
      setAccounts(aRes.data.accounts || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchLoans();
    fetchMetadata();
  }, [search, statusFilter]);

  // Live schedule preview calculation when creating loan
  useEffect(() => {
    const [p, r, rFreq, method, n, repFreq, sDate] = watchedValues;
    if (modalOpen && p > 0 && r >= 0 && n > 0 && sDate) {
      api.post('/calculate-preview', {
        principal_amount: Number(p),
        interest_rate: Number(r),
        interest_frequency: rFreq || 'monthly',
        interest_calculation_method: method || 'reducing_balance',
        number_of_installments: Number(n),
        repayment_frequency: repFreq || 'monthly',
        start_date: sDate,
      })
      .then((res) => setSchedulePreview(res.data))
      .catch((err) => console.error(err));
    }
  }, [modalOpen, ...watchedValues]);

  const handleOpenAdd = () => {
    reset({
      customer_id: customers[0]?.id || '',
      principal_amount: 100000,
      interest_rate: 1.5,
      interest_frequency: 'monthly',
      interest_calculation_method: 'reducing_balance',
      start_date: new Date().toISOString().split('T')[0],
      repayment_frequency: 'monthly',
      number_of_installments: 12,
      processing_fee: 1500,
      other_charges: 0,
      remarks: '',
      auto_approve: false,
    });
    setSchedulePreview(null);
    setModalOpen(true);
  };

  const onSubmitLoan = async (formData) => {
    try {
      await api.post('/loans-given', formData);
      setModalOpen(false);
      fetchLoans();
      alert('Loan application registered successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating loan');
    }
  };

  const handleApprove = async (loan) => {
    const ok = await confirm({
      title: 'Approve Loan Application?',
      message: `Approve loan application ${loan.loan_code}? Once approved, it will be ready for disbursement.`,
      confirmText: 'Approve Loan',
      variant: 'primary',
    });
    if (ok) {
      try {
        await api.post(`/loans-given/${loan.id}/approve`);
        fetchLoans();
        alert('Loan approved. Ready for disbursement.');
      } catch (err) {
        alert(err.response?.data?.message || 'Approval failed');
      }
    }
  };

  const handleOpenReject = (loan) => {
    setSelectedLoan(loan);
    resetRej({ reason: '' });
    setRejectModalOpen(true);
  };

  const handleRejectSubmit = async (data) => {
    try {
      await api.post(`/loans-given/${selectedLoan.id}/reject`, data);
      setRejectModalOpen(false);
      fetchLoans();
      alert('Loan rejected.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject loan');
    }
  };

  const handleOpenDisburse = (loan) => {
    setSelectedLoan(loan);
    resetDisb({
      account_id: accounts[0]?.id || '',
      disbursement_date: new Date().toISOString().split('T')[0],
      payment_method: 'bank_transfer',
      reference_number: '',
    });
    setDisburseModalOpen(true);
  };

  const handleDisburseSubmit = async (data) => {
    try {
      await api.post(`/loans-given/${selectedLoan.id}/disburse`, data);
      setDisburseModalOpen(false);
      fetchLoans();
      alert('Loan successfully disbursed and active. Account debited and ledger updated.');
    } catch (err) {
      alert(err.response?.data?.message || 'Disbursement failed');
    }
  };

  const handleViewStatement = async (loan) => {
    try {
      const res = await api.get(`/loans-given/${loan.id}`);
      setViewStatementLoan(res.data.loan);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Loans Given (Lending to Customers)</h2>
          <p className="text-xs text-slate-400 mt-0.5">Origination, underwriting approval, schedule generator & account disbursement</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          New Loan Application
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[240px]">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by loan code, customer name, agreement #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-slate-300 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="active">Active</option>
          <option value="overdue">Overdue</option>
          <option value="closed">Closed / Settled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Loans Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Loan Code</th>
                <th className="py-3.5 px-4 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Principal</th>
                <th className="py-3.5 px-4 font-semibold">Rate & Method</th>
                <th className="py-3.5 px-4 font-semibold">Installment (EMI)</th>
                <th className="py-3.5 px-4 font-semibold">Principal Due</th>
                <th className="py-3.5 px-4 font-semibold">Next Due Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={9} rows={6} />
              ) : loans.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-slate-500">No loan records found.</td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {loan.loan_code}
                      <span className="block text-[10px] text-slate-500 font-normal">{loan.loan_agreement_number}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {loan.customer?.full_name || 'N/A'}
                      <span className="block text-[10px] text-slate-400 font-normal">{loan.customer?.phone}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      ₹{Number(loan.principal_amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      <span className="font-semibold text-emerald-400">{loan.interest_rate}%</span> /{loan.interest_frequency}
                      <span className="block text-[10px] text-slate-400 capitalize">{loan.interest_calculation_method?.replace('_', ' ')}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-200">
                      ₹{Number(loan.installment_amount).toLocaleString()}
                      <span className="block text-[10px] text-slate-500">{loan.number_of_installments} x {loan.repayment_frequency}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      ₹{Number(loan.principal_outstanding).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {loan.next_due_date || 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={loan.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Statement */}
                        <button
                          onClick={() => handleViewStatement(loan)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          title="View Statement & Amortization Schedule"
                        >
                          <HiEye className="w-4 h-4" />
                        </button>

                        {/* Approve Button */}
                        {['pending_approval', 'draft'].includes(loan.status) && (
                          <>
                            <button
                              onClick={() => handleApprove(loan)}
                              className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-medium"
                              title="Approve Loan"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleOpenReject(loan)}
                              className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-medium"
                              title="Reject Loan"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {/* Disburse Button */}
                        {loan.status === 'approved' && (
                          <button
                            onClick={() => handleOpenDisburse(loan)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 font-medium"
                            title="Disburse Funds"
                          >
                            <HiBanknotes className="w-3.5 h-3.5" />
                            Disburse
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

      {/* New Loan Application Modal with Live Schedule Simulator */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Originate New Loan Application"
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSubmit(onSubmitLoan)} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Borrowing Customer *</label>
              <select
                {...register('customer_id', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name} ({c.customer_code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Principal Amount (₹) *</label>
              <input
                type="number"
                {...register('principal_amount', { required: true, min: 1000 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Interest Rate (%) *</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.05"
                  {...register('interest_rate', { required: true })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
                <select
                  {...register('interest_frequency')}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 text-white"
                >
                  <option value="monthly">/ Month</option>
                  <option value="yearly">/ Year</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Interest Calculation Method *</label>
              <select
                {...register('interest_calculation_method', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="reducing_balance">Reducing Balance (Standard EMI)</option>
                <option value="flat">Flat Interest</option>
                <option value="simple">Simple Interest</option>
                <option value="compound">Compound Interest</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Number of Installments *</label>
              <input
                type="number"
                {...register('number_of_installments', { required: true, min: 1 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Repayment Frequency</label>
              <select
                {...register('repayment_frequency')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="daily">Daily</option>
                <option value="quarterly">Quarterly</option>
                <option value="lump_sum">Lump Sum at Maturity</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Start Date</label>
              <input
                type="date"
                {...register('start_date', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Processing Fee (₹)</label>
              <input
                type="number"
                {...register('processing_fee')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="auto_approve"
                {...register('auto_approve')}
                className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-500"
              />
              <label htmlFor="auto_approve" className="text-slate-300">
                Direct Approve (Skip pending state)
              </label>
            </div>
          </div>

          {/* Live Schedule Calculation Preview Box */}
          {schedulePreview && (
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Live Amortization Preview</h4>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-2 bg-slate-800/60 rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Calculated Installment</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">₹{Number(schedulePreview.installment_amount).toLocaleString()}</span>
                </div>
                <div className="p-2 bg-slate-800/60 rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Total Expected Interest</span>
                  <span className="font-mono font-bold text-indigo-400 text-sm">₹{Number(schedulePreview.total_expected_interest).toLocaleString()}</span>
                </div>
                <div className="p-2 bg-slate-800/60 rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Maturity Date</span>
                  <span className="font-semibold text-white text-sm">{schedulePreview.maturity_date}</span>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-400 mb-1">Underwriting & Agreement Remarks</label>
            <textarea
              {...register('remarks')}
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
              Submit Loan Application
            </button>
          </div>
        </form>
      </Modal>

      {/* Disburse Modal */}
      {disburseModalOpen && selectedLoan && (
        <Modal
          isOpen={disburseModalOpen}
          onClose={() => setDisburseModalOpen(false)}
          title={`Disburse Loan: ${selectedLoan.loan_code}`}
        >
          <form onSubmit={submitDisb(handleDisburseSubmit)} className="space-y-4 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 flex justify-between items-center">
              <div>
                <span className="text-slate-400 block">Customer:</span>
                <span className="text-sm font-bold text-white">{selectedLoan.customer?.full_name}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block">Disbursement Principal:</span>
                <span className="text-base font-mono font-bold text-emerald-400">₹{Number(selectedLoan.principal_amount).toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Debited Account (Disbursement Source) *</label>
                <select
                  {...regDisb('account_id', { required: true })}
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
                <label className="block text-slate-400 mb-1">Disbursement Date</label>
                <input
                  type="date"
                  {...regDisb('disbursement_date', { required: true })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Payment Method</label>
                <select
                  {...regDisb('payment_method')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="bank_transfer">Direct Bank Transfer (NEFT/RTGS)</option>
                  <option value="cheque">Account Payee Cheque</option>
                  <option value="upi">UPI</option>
                  <option value="cash">Cash in Hand</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Cheque / UTR Ref Number</label>
                <input
                  type="text"
                  {...regDisb('reference_number')}
                  placeholder="UTR or Cheque #"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>

            <p className="text-[11px] text-amber-400 bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
              Note: Disbursement will automatically deduct available cash/bank balance, create the loan receivable asset, schedule installments, and record the transaction in the ledger.
            </p>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setDisburseModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg"
              >
                Confirm & Disburse Funds
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Reject Loan Modal */}
      {rejectModalOpen && selectedLoan && (
        <Modal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title={`Reject Loan Application: ${selectedLoan.loan_code}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={submitRej(handleRejectSubmit)} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Rejection Reason *</label>
              <textarea
                {...regRej('reason', { required: true, minLength: 5 })}
                rows="3"
                placeholder="e.g. Inadequate debt service coverage ratio or negative credit score..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded-lg"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Loan Statement & Amortization Schedule Modal */}
      {viewStatementLoan && (
        <Modal
          isOpen={Boolean(viewStatementLoan)}
          onClose={() => setViewStatementLoan(null)}
          title={`Loan Statement: ${viewStatementLoan.loan_code} - ${viewStatementLoan.customer?.full_name}`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-4 text-xs text-slate-300">
            {/* Agreement Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-900/80 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">Agreement #:</span>
                <span className="font-mono font-bold text-white">{viewStatementLoan.loan_agreement_number}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Principal:</span>
                <span className="font-mono font-bold text-emerald-400">₹{Number(viewStatementLoan.principal_amount).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Rate & Calculation:</span>
                <span className="text-white">{viewStatementLoan.interest_rate}% ({viewStatementLoan.interest_calculation_method})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Current Status:</span>
                <Badge status={viewStatementLoan.status} />
              </div>
            </div>

            {/* Installments Schedule Table */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Amortization Repayment Schedule</h4>
              <div className="max-h-72 overflow-y-auto border border-slate-800 rounded-xl bg-slate-900/60">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/90 text-slate-400 border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Due Date</th>
                      <th className="p-2.5">Principal Due</th>
                      <th className="p-2.5">Interest Due</th>
                      <th className="p-2.5">Total Installment</th>
                      <th className="p-2.5">Principal Paid</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {(viewStatementLoan.installments || []).map((inst) => (
                      <tr key={inst.id} className="hover:bg-slate-800/30">
                        <td className="p-2.5 font-mono">{inst.installment_number}</td>
                        <td className="p-2.5">{inst.due_date}</td>
                        <td className="p-2.5 font-mono">₹{Number(inst.principal_due).toLocaleString()}</td>
                        <td className="p-2.5 font-mono text-indigo-400">₹{Number(inst.interest_due).toLocaleString()}</td>
                        <td className="p-2.5 font-mono font-bold text-white">₹{Number(inst.total_due).toLocaleString()}</td>
                        <td className="p-2.5 font-mono text-emerald-400">₹{Number(inst.principal_paid).toLocaleString()}</td>
                        <td className="p-2.5"><Badge status={inst.status} /></td>
                      </tr>
                    ))}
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

export default LoansGiven;
