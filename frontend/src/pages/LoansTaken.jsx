import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { TableRowSkeleton } from '../components/common/Skeleton';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiBanknotes,
  HiArrowTrendingDown,
  HiEye,
} from 'react-icons/hi2';

const LoansTaken = () => {
  const [loansTaken, setLoansTaken] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [associates, setAssociates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [repayModalOpen, setRepayModalOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const { register: regRepay, handleSubmit: submitRepay, reset: resetRepay } = useForm();

  const fetchLoansTaken = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/loans-taken?search=${search}`);
      setLoansTaken(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [accRes, ascRes] = await Promise.all([
        api.get('/accounts'),
        api.get('/associates'),
      ]);
      setAccounts(accRes.data.accounts || []);
      setAssociates(ascRes.data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchLoansTaken();
    fetchMetadata();
  }, [search]);

  const handleOpenAdd = () => {
    reset({
      lender_name: '',
      lender_type: 'individual',
      associate_id: '',
      principal_amount: 1000000,
      interest_rate: 1.0,
      interest_frequency: 'monthly',
      interest_calculation_method: 'flat',
      borrowing_date: new Date().toISOString().split('T')[0],
      repayment_frequency: 'monthly',
      account_id: accounts[0]?.id || '',
      notes: '',
    });
    setModalOpen(true);
  };

  const onSubmitBorrowing = async (formData) => {
    try {
      await api.post('/loans-taken', formData);
      setModalOpen(false);
      fetchLoansTaken();
      alert('Borrowed funds registered. Cash/Bank account credited and liability established.');
    } catch (err) {
      alert(err.response?.data?.message || 'Error recording borrowing');
    }
  };

  const handleOpenRepay = (loan) => {
    setSelectedLoan(loan);
    resetRepay({
      principal_paid: 0,
      interest_paid: Math.round(loan.outstanding_principal * (loan.interest_rate / 100)),
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'bank_transfer',
      account_id: accounts[0]?.id || '',
      reference_number: '',
      notes: `Periodic payment to lender ${loan.lender_name}`,
    });
    setRepayModalOpen(true);
  };

  const handleRepaySubmit = async (data) => {
    try {
      await api.post(`/loans-taken/${selectedLoan.id}/repay`, data);
      setRepayModalOpen(false);
      fetchLoansTaken();
      alert('Repayment processed. Liability reduced and interest expense recorded.');
    } catch (err) {
      alert(err.response?.data?.message || 'Repayment failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Loans Taken (Business Borrowings & Liabilities)</h2>
          <p className="text-xs text-slate-400 mt-0.5">Capital borrowed from investors, banks & associates (Principal received is liability, not income)</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Record Borrowed Funds
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by borrowing ID, lender name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Loans Taken Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Borrowing ID</th>
                <th className="py-3.5 px-4 font-semibold">Lender Name & Type</th>
                <th className="py-3.5 px-4 font-semibold">Principal Borrowed</th>
                <th className="py-3.5 px-4 font-semibold">Interest Rate</th>
                <th className="py-3.5 px-4 font-semibold">Repaid Amount</th>
                <th className="py-3.5 px-4 font-semibold">Outstanding Principal</th>
                <th className="py-3.5 px-4 font-semibold">Outstanding Interest</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={9} rows={6} />
              ) : loansTaken.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-slate-500">No borrowing records found.</td>
                </tr>
              ) : (
                loansTaken.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-rose-400">{b.borrowing_code}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-white block">{b.lender_name}</span>
                      <span className="text-[10px] text-slate-400 capitalize">{b.lender_type}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      ₹{Number(b.principal_amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      <span className="font-semibold text-rose-400">{b.interest_rate}%</span> /{b.interest_frequency}
                      <span className="block text-[10px] text-slate-500 capitalize">{b.interest_calculation_method}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-emerald-400">
                      ₹{Number(b.amount_repaid).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      ₹{Number(b.outstanding_principal).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      ₹{Number(b.outstanding_interest).toLocaleString()}
                    </td>
                    <td className="py-3 px-4"><Badge status={b.status} /></td>
                    <td className="py-3 px-4 text-right">
                      {b.status === 'active' && (
                        <button
                          onClick={() => handleOpenRepay(b)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-medium transition"
                          title="Repay Lender"
                        >
                          <HiBanknotes className="w-3.5 h-3.5" />
                          Repay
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

      {/* Record Borrowed Funds Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record New Borrowed Funds (Liability)"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmitBorrowing)} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Lender Name *</label>
              <input
                type="text"
                {...register('lender_name', { required: true })}
                placeholder="Individual or Institution Name"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Lender Type</label>
              <select
                {...register('lender_type')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="individual">Individual Lender</option>
                <option value="investor">HNI Debt Investor</option>
                <option value="associate">Associate / Partner</option>
                <option value="financial_institution">Bank / Financial Institution</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Principal Amount Borrowed (₹) *</label>
              <input
                type="number"
                {...register('principal_amount', { required: true, min: 1000 })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Interest Rate (%)</label>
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
              <label className="block text-slate-400 mb-1">Calculation Method</label>
              <select
                {...register('interest_calculation_method')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="flat">Flat Interest</option>
                <option value="reducing_balance">Reducing Balance</option>
                <option value="simple">Simple Interest</option>
                <option value="compound">Compound Interest</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Destination Account (Credited) *</label>
              <select
                {...register('account_id', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.account_name} (Current: ₹{Number(acc.current_balance).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Borrowing Date</label>
              <input
                type="date"
                {...register('borrowing_date', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Source Associate (if referred)</label>
              <select
                {...register('associate_id')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="">None / Direct</option>
                {associates.map((a) => (
                  <option key={a.id} value={a.id}>{a.full_name} ({a.associate_code})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Notes & Repayment Terms</label>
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
              Receive & Record Funds
            </button>
          </div>
        </form>
      </Modal>

      {/* Repay Lender Modal (Splits Principal vs Interest) */}
      {repayModalOpen && selectedLoan && (
        <Modal
          isOpen={repayModalOpen}
          onClose={() => setRepayModalOpen(false)}
          title={`Repay Lender: ${selectedLoan.lender_name} (${selectedLoan.borrowing_code})`}
        >
          <form onSubmit={submitRepay(handleRepaySubmit)} className="space-y-4 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 flex justify-between">
              <div>
                <span className="text-slate-400 block">Outstanding Principal:</span>
                <span className="font-mono font-bold text-white text-base">₹{Number(selectedLoan.outstanding_principal).toLocaleString()}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block">Outstanding Interest:</span>
                <span className="font-mono font-bold text-rose-400 text-base">₹{Number(selectedLoan.outstanding_interest).toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Principal Paid (Reduces Liability) *</label>
                <input
                  type="number"
                  step="0.01"
                  {...regRepay('principal_paid', { required: true, min: 0 })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Interest Paid (Interest Expense) *</label>
                <input
                  type="number"
                  step="0.01"
                  {...regRepay('interest_paid', { required: true, min: 0 })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Paid From Account *</label>
                <select
                  {...regRepay('account_id', { required: true })}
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
                <label className="block text-slate-400 mb-1">Payment Date</label>
                <input
                  type="date"
                  {...regRepay('payment_date', { required: true })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Payment Method</label>
                <select
                  {...regRepay('payment_method')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="bank_transfer">Direct Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="cheque">Cheque</option>
                  <option value="cash">Cash</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Reference / UTR</label>
                <input
                  type="text"
                  {...regRepay('reference_number')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400 bg-slate-800/40 p-2.5 rounded-lg border border-slate-700">
              Note: Principal repayment directly reduces business liabilities without counting as expense; interest paid is counted as business interest expense.
            </p>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setRepayModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg"
              >
                Confirm Payment to Lender
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default LoansTaken;
