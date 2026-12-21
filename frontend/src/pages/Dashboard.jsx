import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import PhotoViewerModal from '../components/common/PhotoViewerModal';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { downloadReceiptPdf } from '../utils/receiptPdf';
import {
  HiBanknotes,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiScale,
  HiWallet,
  HiExclamationTriangle,
  HiCheckCircle,
  HiPlusCircle,
  HiUserPlus,
  HiBuildingOffice2,
  HiArrowPath,
  HiXMark,
  HiShieldCheck,
  HiClock,
  HiPrinter,
  HiArrowDownTray,
} from 'react-icons/hi2';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const dashboardRequest = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [frequencyFilter, setFrequencyFilter] = useState('all'); // all, daily, weekly, monthly, yearly
  const [photoViewer, setPhotoViewer] = useState({ open: false, photos: [] });
  const [summaryModal, setSummaryModal] = useState(null);

  // Quick Payment Modal state
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [remarks, setRemarks] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState('');

  // Payment Receipt Modal State
  const [receiptData, setReceiptData] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const fetchDashboard = async (filter = frequencyFilter) => {
    const request = ++dashboardRequest.current;
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (filter && filter !== 'all') {
        params.filter = filter;
      }
      const res = await api.get('/dashboard', { params });
      if (request === dashboardRequest.current) setData(res.data);
    } catch (err) {
      if (request === dashboardRequest.current) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      }
    } finally {
      if (request === dashboardRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(frequencyFilter);
  }, [frequencyFilter]);

  const openPaymentModal = (item) => {
    setSelectedLoan(item);
    const totalToPay =
      item.total_due_with_fine > 0
        ? item.total_due_with_fine
        : item.total_due > 0
        ? item.total_due
        : item.today_due_amount || item.amount;
    const fineAmt = item.fine_amount ?? item.fine ?? 0;
    setPaymentAmount(totalToPay || '');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentMode('cash');
    setRemarks(
      fineAmt > 0
        ? `Installment ${item.installment_number ? '#' + item.installment_number + ' ' : ''}+ Fine: ₹${fineAmt}`
        : `Installment ${item.installment_number ? '#' + item.installment_number + ' ' : ''}collection`
    );
    setPaymentSuccess('');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedLoan || !paymentAmount) return;

    try {
      setSubmittingPayment(true);
      setPaymentSuccess('');
      const res = await api.post('/repayments', {
        loan_given_id: selectedLoan.loan_id,
        installment_id: selectedLoan.installment_id || null,
        payment_date: paymentDate,
        amount_paid: Number(paymentAmount),
        payment_mode: paymentMode,
        remarks: remarks,
      });

      setPaymentSuccess('Payment recorded successfully!');
      if (res.data?.receipt) {
        setReceiptData(res.data.receipt);
      }
      setTimeout(() => {
        setSelectedLoan(null);
        fetchDashboard(frequencyFilter);
        if (res.data?.receipt) {
          setReceiptModalOpen(true);
        }
      }, 700);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const filterTabs = [
    { id: 'all', label: 'All Portfolios' },
    { id: 'daily', label: 'Daily Loans' },
    { id: 'weekly', label: 'Weekly Loans' },
    { id: 'monthly', label: 'Monthly Loans' },
    { id: 'yearly', label: 'Yearly Loans' },
  ];

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm flex items-center justify-between">
        <span>{error}</span>
        <button onClick={() => fetchDashboard(frequencyFilter)} className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-medium cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const {
    cards = {},
    profit_loss = {},
    fine_stats = {},
    today_collections = [],
    alerts = {},
    breakdowns = {},
  } = data || {};

  return (
    <div className="finance-dashboard space-y-6" aria-busy={loading}>
      {/* Top Header & Frequency Report Filter Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Financial & Installment Dashboard</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time loan portfolios, overdue fines, and automated installment schedules
          </p>
        </div>

        {/* Filter Pills for Daily, Weekly, Monthly, Yearly */}
        <div className="flex min-w-0 items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <div className="finance-filter-bar flex flex-wrap items-center gap-1.5" role="group" aria-label="Portfolio filters">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              aria-pressed={frequencyFilter === tab.id}
              onClick={() => setFrequencyFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                frequencyFilter === tab.id
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
          </div>
          <button
            onClick={() => fetchDashboard(frequencyFilter)}
            title="Refresh All Balances"
            aria-label="Refresh all balances"
            disabled={loading}
            className="finance-refresh flex shrink-0 items-center justify-center p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-white transition cursor-pointer"
          >
            <HiArrowPath className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error} Previous balances are still shown.</p>}
      {loading && <p role="status" className="sr-only">Updating balances…</p>}

      {/* Feature 7: Installment & Fine Key Statistics Cards */}
      <div>
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
          Installment Due & Late Fine Statistics ({frequencyFilter.toUpperCase()})
        </div>
        <div className="finance-stats grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* 1. Total Outstanding Loan */}
          <button
            type="button"
            onClick={() => setSummaryModal('total_outstanding')}
            className="clean-card p-3.5 border-blue-200 bg-blue-50/20 text-left cursor-pointer hover:shadow-md hover:border-blue-400 transition"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block truncate">
              Total Outstanding
            </span>
            <p className="text-lg font-bold text-blue-900 mt-1">
              {formatCurrency(fine_stats.total_outstanding_loan ?? cards.total_market_amount)}
            </p>
            <span className="text-[10px] text-blue-600 font-medium">To collect from loans →</span>
          </button>

          {/* 2. Total Fine Collected */}
          <button
            type="button"
            onClick={() => setSummaryModal('fine_collected')}
            className="clean-card p-3.5 border-amber-200 bg-amber-50/20 text-left cursor-pointer hover:shadow-md hover:border-amber-400 transition"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 block truncate">
              Total Fine Collected
            </span>
            <p className="text-lg font-bold text-amber-800 mt-1">
              {formatCurrency(fine_stats.total_fine_collected ?? 0)}
            </p>
            <span className="text-[10px] text-amber-600 font-medium">Late fees realized →</span>
          </button>

          {/* 3. Total Overdue Installments */}
          <button
            type="button"
            onClick={() => setSummaryModal('overdue_installments')}
            className="clean-card p-3.5 border-rose-200 bg-rose-50/20 text-left cursor-pointer hover:shadow-md hover:border-rose-400 transition"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 block truncate">
              Overdue Installments
            </span>
            <p className="text-lg font-bold text-rose-800 mt-1">
              {fine_stats.total_overdue_installments ?? 0}
            </p>
            <span className="text-[10px] text-rose-600 font-medium">Missed due dates →</span>
          </button>

          {/* 4. Customers with Pending Payments */}
          <button
            type="button"
            onClick={() => setSummaryModal('pending_borrowers')}
            className="clean-card p-3.5 border-indigo-200 bg-indigo-50/20 text-left cursor-pointer hover:shadow-md hover:border-indigo-400 transition"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700 block truncate">
              Pending Borrowers
            </span>
            <p className="text-lg font-bold text-indigo-900 mt-1">
              {fine_stats.customers_pending_payments ?? 0}
            </p>
            <span className="text-[10px] text-indigo-600 font-medium">Active with due dues →</span>
          </button>

          {/* 5. Today's Due Installments */}
          <button
            type="button"
            onClick={() => setSummaryModal('today_due')}
            className="clean-card p-3.5 border-emerald-200 bg-emerald-50/20 text-left cursor-pointer hover:shadow-md hover:border-emerald-400 transition"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 block truncate">
              Today's Due Count
            </span>
            <p className="text-lg font-bold text-emerald-800 mt-1">
              {fine_stats.today_due_installments_count ?? today_collections.length}
            </p>
            <span className="text-[10px] text-emerald-600 font-medium">Scheduled for today →</span>
          </button>

          {/* 6. Overdue Payments Amount */}
          <button
            type="button"
            onClick={() => setSummaryModal('overdue_amount')}
            className="clean-card p-3.5 border-rose-300 bg-rose-50/30 text-left cursor-pointer hover:shadow-md hover:border-rose-400 transition"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 block truncate">
              Overdue Amount
            </span>
            <p className="text-lg font-bold text-rose-900 mt-1">
              {formatCurrency(fine_stats.total_overdue_amount ?? alerts.total_overdue_amount)}
            </p>
            <span className="text-[10px] text-rose-600 font-medium">Pending installment total →</span>
          </button>
        </div>
      </div>

      {/* Primary Financial Summary Cards */}
      <div className="finance-stats grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* A. Total Market Amount */}
        <button
          type="button"
          onClick={() => setSummaryModal('market_outstanding')}
          className="clean-card p-5 text-left cursor-pointer hover:shadow-md hover:border-blue-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Market Outstanding</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <HiBanknotes className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3">{formatCurrency(cards.total_market_amount)}</p>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Money lent to borrowers</span>
            <span className="font-medium text-blue-600">View Summary →</span>
          </p>
        </button>

        {/* D. Total Money to Pay (Clients) */}
        <button
          type="button"
          onClick={() => setSummaryModal('money_to_return')}
          className="clean-card p-5 text-left cursor-pointer hover:shadow-md hover:border-amber-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Money to Return</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <HiArrowTrendingDown className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-3">{formatCurrency(cards.total_money_to_pay)}</p>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Client borrowings &amp; FD</span>
            <span className="font-medium text-amber-600">View Summary →</span>
          </p>
        </button>

        {/* E. Total Money Available */}
        <button
          type="button"
          onClick={() => setSummaryModal('available_money')}
          className="clean-card p-5 text-left cursor-pointer hover:shadow-md hover:border-emerald-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Available Money</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <HiWallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600 mt-3">{formatCurrency(cards.total_money_available)}</p>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Cash in hand &amp; Bank</span>
            <span className="font-medium text-emerald-600">View Breakdown →</span>
          </p>
        </button>

        {/* F. Net Profit / Loss */}
        <button
          type="button"
          onClick={() => setSummaryModal('net_profit_loss')}
          className="clean-card p-5 text-left cursor-pointer hover:shadow-md hover:border-emerald-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Net Profit / Loss</span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              profit_loss.net_profit_loss >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            }`}>
              <HiScale className="w-5 h-5" />
            </div>
          </div>
          <p className={`text-2xl font-bold mt-3 ${
            profit_loss.net_profit_loss >= 0 ? 'text-emerald-700' : 'text-rose-700'
          }`}>
            {formatCurrency(profit_loss.net_profit_loss)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Interest: {formatCurrency(profit_loss.interest_earned)} • Exp: {formatCurrency(profit_loss.expenses)}</span>
            <span className="font-medium text-slate-600">Details →</span>
          </p>
        </button>
      </div>

      {/* B. Today's Collection Section */}
      <div className="clean-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Today's Collection Schedule</h3>
            <p className="text-xs text-slate-500">
              Borrowers with installment scheduled for today or overdue ({frequencyFilter.toUpperCase()} view)
            </p>
          </div>
          <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full self-start sm:self-auto">
            {today_collections.length} Installments
          </span>
        </div>

        {today_collections.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No installments due today in the selected filter. All active customer loans are in good standing!
          </div>
        ) : (
          <>
            {/* Mobile / Narrow Screen Card View (No scrollbar at all) */}
            <div className="md:hidden divide-y divide-slate-100">
              {today_collections.map((item, idx) => (
                <div key={idx} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.profile_photo_url ? (
                        <img
                          src={item.profile_photo_url}
                          alt={item.customer_name}
                          loading="lazy"
                          onClick={() => setPhotoViewer({ open: true, photos: [{ url: item.profile_photo_url, original_name: item.customer_name }] })}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 cursor-pointer"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center shrink-0">
                          {item.customer_name?.[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/customers?search=${encodeURIComponent(item.customer_name)}`}
                          className="text-sm font-bold text-blue-600 hover:underline block leading-tight cursor-pointer truncate"
                        >
                          {item.customer_name}
                        </Link>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span>{item.phone}</span>
                          <span className="mx-1.5 text-slate-300">•</span>
                          <span className="font-mono text-[11px] text-slate-400">{item.loan_code}</span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                      item.status === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.status === 'Partial'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Due Amount</span>
                      <span className="text-xs font-semibold text-slate-800">{formatCurrency(item.today_due_amount)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-amber-700 uppercase tracking-wider block">Pending Installment</span>
                      <span className="text-xs font-bold text-amber-700">
                        {item.pending_installments_count || 1} Pending ({item.overdue_days > 0 ? `${item.overdue_days}d late` : 'Due Today'})
                      </span>
                    </div>
                    <div className="col-span-2 flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <div>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Total Due with Fine</span>
                        <span className="text-sm font-bold text-slate-900">
                          {formatCurrency(item.total_due_with_fine || item.today_due_amount)}
                        </span>
                      </div>
                      <button
                        onClick={() => openPaymentModal(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
                      >
                        <HiPlusCircle className="w-4 h-4" />
                        <span>Collect</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Customer Name</th>
                    <th className="p-3.5">Phone Number</th>
                    <th className="p-3.5">Loan ID</th>
                    <th className="p-3.5">Installment Due</th>
                    <th className="p-3.5">Pending Installment</th>
                    <th className="p-3.5">Total Payable</th>
                    <th className="p-3.5">Due Date</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {today_collections.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-semibold text-slate-800">
                        <div className="flex items-center gap-2.5">
                          {item.profile_photo_url ? (
                            <img
                              src={item.profile_photo_url}
                              alt={item.customer_name}
                              loading="lazy"
                              onClick={() => setPhotoViewer({ open: true, photos: [{ url: item.profile_photo_url, original_name: item.customer_name }] })}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 cursor-pointer hover:opacity-90 transition"
                              title="Click to view photo"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {item.customer_name?.[0]}
                            </div>
                          )}
                          <Link to={`/customers?search=${encodeURIComponent(item.customer_name)}`} className="text-blue-600 hover:underline">
                            {item.customer_name}
                          </Link>
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-600">{item.phone}</td>
                      <td className="p-3.5 font-mono text-[11px] text-slate-500">{item.loan_code}</td>
                      <td className="p-3.5 font-semibold text-slate-800">{formatCurrency(item.today_due_amount)}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-amber-700">
                          {item.pending_installments_count || 1} Pending
                          {item.missed_installments_count > 0 && (
                            <span className="ml-1 text-[10px] font-semibold text-rose-600">
                              ({item.missed_installments_count} Missed)
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {item.overdue_days > 0 ? `${item.overdue_days} days late` : 'Due Today'}
                          {item.fine_amount > 0 && ` • Fine: ${formatCurrency(item.fine_amount)}`}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-900">
                        {formatCurrency(item.total_due_with_fine || item.today_due_amount)}
                      </td>
                      <td className="p-3.5 text-slate-600">{item.due_date}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.status === 'Partial'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => openPaymentModal(item)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
                        >
                          <HiPlusCircle className="w-3.5 h-3.5" />
                          <span>Add Payment</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Quick Add Payment Modal */}
      {selectedLoan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 my-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Customer Payment</h3>
                <p className="text-xs text-slate-500">{selectedLoan.customer_name} ({selectedLoan.phone})</p>
              </div>
              <button
                onClick={() => setSelectedLoan(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            {paymentSuccess ? (
              <div className="py-8 text-center text-emerald-600 font-semibold text-sm flex flex-col items-center gap-2">
                <HiCheckCircle className="w-10 h-10 text-emerald-500" />
                <span>{paymentSuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleRecordPayment} className="space-y-4 mt-4 text-xs">
                {/* Breakdown details */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Installment Due:</span>
                    <span className="font-semibold text-slate-800">{formatCurrency(selectedLoan.today_due_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Accrued Late Fine:</span>
                    <span className="font-bold text-amber-700">{formatCurrency(selectedLoan.fine_amount || 0)}</span>
                  </div>
                  <div className="border-t border-slate-200 pt-1 flex justify-between font-bold text-sm">
                    <span className="text-slate-900">Total Payable:</span>
                    <span className="text-blue-700">
                      {formatCurrency(selectedLoan.total_due_with_fine || selectedLoan.today_due_amount)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount Received (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full border border-blue-400 bg-blue-50/20 rounded-xl px-3 py-2 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                    placeholder="Enter payment amount"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Payment Date *</label>
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Payment Mode *</label>
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI / GPay / PhonePe</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="cheque">Cheque</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Remarks</label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                    placeholder="e.g. Installment payment"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedLoan(null)}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                  >
                    {submittingPayment ? 'Saving...' : 'Collect & Print Receipt'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Payment Receipt Modal from Dashboard */}
      {receiptModalOpen && receiptData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 my-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <HiCheckCircle className="w-6 h-6 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Payment Receipt</h3>
              </div>
              <button
                onClick={() => setReceiptModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
              >
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-3 font-sans">
              <div className="text-center pb-2 border-b border-slate-200">
                <h4 className="font-bold text-slate-900 text-sm">MM FINANCE PRIVATE LIMITED</h4>
                <p className="text-[10px] text-slate-500">Official Payment Acknowledgement</p>
                <div className="mt-1 font-mono text-[11px] font-semibold text-blue-700">
                  {receiptData.receipt_number}
                </div>
              </div>

              <div className="space-y-1.5 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">Date:</span>
                  <span className="font-semibold">{receiptData.payment_date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-bold text-slate-900">{receiptData.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span>{receiptData.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Loan ID:</span>
                  <span className="font-mono">{receiptData.loan_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Installment:</span>
                  <span className="font-semibold">Installment #{receiptData.installment_number}</span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between">
                  <span className="text-slate-500">Installment Portion:</span>
                  <span>{formatCurrency(receiptData.installment_amount_paid)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Late Fine Paid:</span>
                  <span className="font-semibold text-amber-700">{formatCurrency(receiptData.fine_paid)}</span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-slate-900 text-sm">
                  <span>Amount Received:</span>
                  <span className="text-emerald-700">{formatCurrency(receiptData.amount_received)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Payment Mode:</span>
                  <span className="uppercase font-semibold">{receiptData.payment_mode}</span>
                </div>
                <div className="flex justify-between pt-1 font-semibold text-slate-800">
                  <span>Remaining Loan Balance:</span>
                  <span>{formatCurrency(receiptData.remaining_amount)}</span>
                </div>
              </div>

              <div className="pt-2 text-center text-[10px] text-slate-400 border-t border-slate-200">
                Thank you for your payment. Fines have stopped on paid installments.
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptModalOpen(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="hidden sm:flex px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition items-center gap-1.5 cursor-pointer"
              >
                <HiPrinter className="w-4 h-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => downloadReceiptPdf(receiptData)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <HiArrowDownTray className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <PhotoViewerModal
        isOpen={photoViewer.open}
        onClose={() => setPhotoViewer({ open: false, photos: [] })}
        photos={photoViewer.photos}
        initialIndex={0}
      />

      {/* Interactive Summary Breakdown Modal */}
      {summaryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {summaryModal === 'total_outstanding' && 'Total Outstanding Breakdown'}
                  {summaryModal === 'market_outstanding' && 'Market Outstanding Breakdown'}
                  {summaryModal === 'fine_collected' && 'Total Fine Collected Breakdown'}
                  {summaryModal === 'overdue_installments' && 'Overdue Installments Breakdown'}
                  {summaryModal === 'overdue_amount' && 'Overdue Amount Breakdown'}
                  {summaryModal === 'pending_borrowers' && 'Pending Borrowers Summary'}
                  {summaryModal === 'today_due' && "Today's Due Installments Summary"}
                  {summaryModal === 'money_to_return' && 'Money to Return (Clients) Breakdown'}
                  {summaryModal === 'available_money' && 'Available Money Calculation'}
                  {summaryModal === 'net_profit_loss' && 'Net Profit / Loss Calculation'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Source &amp; itemized summary from live database records ({frequencyFilter.toUpperCase()} filter)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSummaryModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-4 text-xs flex-1">
              {(summaryModal === 'total_outstanding' || summaryModal === 'market_outstanding') && (
                <>
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                    <p className="font-semibold text-blue-900">
                      Formula: Sum of (Total Expected Repayment − Amount Repaid) across all active/overdue customer loans
                    </p>
                    <p className="text-lg font-bold text-blue-700 mt-1">
                      Total: {formatCurrency(cards.total_market_amount)}
                    </p>
                  </div>
                  {(breakdowns.outstanding_loans || []).length === 0 ? (
                    <p className="text-center text-slate-400 py-6">No active or overdue customer loans.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <th className="p-2.5">Customer</th>
                          <th className="p-2.5">Loan ID</th>
                          <th className="p-2.5">Principal</th>
                          <th className="p-2.5">Paid</th>
                          <th className="p-2.5 text-right">Remaining</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {breakdowns.outstanding_loans.map((l, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold">
                              <Link to={`/customers?search=${encodeURIComponent(l.customer_name)}`} className="text-blue-600 hover:underline">
                                {l.customer_name}
                              </Link>
                            </td>
                            <td className="p-2.5 font-mono text-slate-500">{l.loan_code}</td>
                            <td className="p-2.5">{formatCurrency(l.principal_amount)}</td>
                            <td className="p-2.5 text-emerald-600">{formatCurrency(l.amount_repaid)}</td>
                            <td className="p-2.5 text-right font-bold text-slate-900">{formatCurrency(l.remaining_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {summaryModal === 'fine_collected' && (
                <>
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="font-semibold text-amber-900">
                      Formula: Sum of Late Fine / Penalty collected across all completed customer repayments
                    </p>
                    <p className="text-lg font-bold text-amber-700 mt-1">
                      Total: {formatCurrency(fine_stats.total_fine_collected)}
                    </p>
                  </div>
                  {(breakdowns.fine_repayments || []).length === 0 ? (
                    <p className="text-center text-slate-400 py-6">No late fines have been collected yet.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <th className="p-2.5">Customer</th>
                          <th className="p-2.5">Date</th>
                          <th className="p-2.5">Mode</th>
                          <th className="p-2.5 text-right">Fine Collected</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {breakdowns.fine_repayments.map((r, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold text-slate-900">{r.customer_name}</td>
                            <td className="p-2.5">{r.payment_date}</td>
                            <td className="p-2.5 uppercase">{r.payment_mode}</td>
                            <td className="p-2.5 text-right font-bold text-amber-700">{formatCurrency(r.penalty_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {(summaryModal === 'overdue_installments' || summaryModal === 'overdue_amount') && (
                <>
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                    <p className="font-semibold text-rose-900">
                      Formula: Sum of remaining unpaid installment amounts for past-due installments (excluding fine)
                    </p>
                    <p className="text-lg font-bold text-rose-700 mt-1">
                      {fine_stats.total_overdue_installments ?? 0} Installments • Pending Amount: {formatCurrency(alerts.total_pending_installment_amount ?? fine_stats.total_overdue_amount)}
                    </p>
                  </div>
                  {(alerts.overdue_customers || []).length === 0 ? (
                    <p className="text-center text-slate-400 py-6">No overdue installments right now.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <th className="p-2.5">Customer</th>
                          <th className="p-2.5">Due Date</th>
                          <th className="p-2.5">Inst. Due</th>
                          <th className="p-2.5">Fine</th>
                          <th className="p-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {alerts.overdue_customers.map((o, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold">
                              <Link to={`/customers?search=${encodeURIComponent(o.customer_name)}`} className="text-blue-600 hover:underline">
                                {o.customer_name}
                              </Link>
                            </td>
                            <td className="p-2.5">{o.due_date} ({o.overdue_days}d late)</td>
                            <td className="p-2.5">{formatCurrency(o.amount)}</td>
                            <td className="p-2.5 text-amber-700">{formatCurrency(o.fine)}</td>
                            <td className="p-2.5 text-right font-bold text-rose-700">{formatCurrency(o.total_due)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {summaryModal === 'pending_borrowers' && (
                <>
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                    <p className="font-semibold text-indigo-900">
                      Formula: Active borrowers who still have pending, partial, or overdue installments
                    </p>
                    <p className="text-lg font-bold text-indigo-700 mt-1">
                      Total Pending Borrowers: {fine_stats.customers_pending_payments ?? 0}
                    </p>
                  </div>
                  {(breakdowns.pending_borrowers || []).length === 0 ? (
                    <p className="text-center text-slate-400 py-6">No pending borrowers.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <th className="p-2.5">Customer</th>
                          <th className="p-2.5">Phone</th>
                          <th className="p-2.5">Active Loans</th>
                          <th className="p-2.5 text-right">Remaining Due</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {breakdowns.pending_borrowers.map((b, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold">
                              <Link to={`/customers?search=${encodeURIComponent(b.customer_name)}`} className="text-blue-600 hover:underline">
                                {b.customer_name}
                              </Link>
                            </td>
                            <td className="p-2.5">{b.phone}</td>
                            <td className="p-2.5">{b.active_loans}</td>
                            <td className="p-2.5 text-right font-bold text-slate-900">{formatCurrency(b.remaining_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {summaryModal === 'today_due' && (
                <>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="font-semibold text-emerald-900">
                      Formula: Unpaid installments scheduled for today&apos;s date
                    </p>
                    <p className="text-lg font-bold text-emerald-700 mt-1">
                      Scheduled Today: {fine_stats.today_due_installments_count ?? 0}
                    </p>
                  </div>
                  {(alerts.today_due_customers || []).length === 0 ? (
                    <p className="text-center text-slate-400 py-6">No installments due specifically today.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <th className="p-2.5">Customer</th>
                          <th className="p-2.5">Phone</th>
                          <th className="p-2.5">Due Date</th>
                          <th className="p-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {alerts.today_due_customers.map((t, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold">
                              <Link to={`/customers?search=${encodeURIComponent(t.customer_name)}`} className="text-blue-600 hover:underline">
                                {t.customer_name}
                              </Link>
                            </td>
                            <td className="p-2.5">{t.phone}</td>
                            <td className="p-2.5">{t.due_date}</td>
                            <td className="p-2.5 text-right font-bold text-slate-900">{formatCurrency(t.total_due)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {summaryModal === 'money_to_return' && (
                <>
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="font-semibold text-amber-900">
                      Formula: Sum of remaining payable balances to all Normal Interest &amp; Fixed Deposit Clients
                    </p>
                    <p className="text-lg font-bold text-amber-700 mt-1">
                      Total Payable: {formatCurrency(cards.total_money_to_pay)}
                    </p>
                  </div>
                  {(breakdowns.money_to_return || []).length === 0 ? (
                    <p className="text-center text-slate-400 py-6">No active client borrowings or deposits to return.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                          <th className="p-2.5">Client Name</th>
                          <th className="p-2.5">Type</th>
                          <th className="p-2.5">Code</th>
                          <th className="p-2.5">Due / Maturity</th>
                          <th className="p-2.5 text-right">Remaining</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {breakdowns.money_to_return.map((m, idx) => (
                          <tr key={idx}>
                            <td className="p-2.5 font-semibold">
                              <Link to={`/clients/${m.client_id}`} className="text-indigo-600 hover:underline">
                                {m.client_name}
                              </Link>
                            </td>
                            <td className="p-2.5">{m.client_type}</td>
                            <td className="p-2.5 font-mono">{m.code}</td>
                            <td className="p-2.5">{m.due_date || '—'}</td>
                            <td className="p-2.5 text-right font-bold text-slate-900">{formatCurrency(m.remaining_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {summaryModal === 'available_money' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="font-semibold text-emerald-900">
                      Formula: Opening Balance + Customer Collections − Client Returns − Other Expenses
                    </p>
                    <p className="text-lg font-bold text-emerald-700 mt-1">
                      Available Money: {formatCurrency(cards.total_money_available)}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Opening Balance (System Settings)</span>
                      <span className="font-semibold text-slate-900">+ {formatCurrency(cards.opening_balance)}</span>
                    </div>
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Total Customer Collections (Completed Repayments)</span>
                      <span className="font-semibold text-emerald-600">+ {formatCurrency(cards.total_customer_collections)}</span>
                    </div>
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Total Client Returns Paid</span>
                      <span className="font-semibold text-rose-600">− {formatCurrency(cards.total_client_returns)}</span>
                    </div>
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Other Paid Expenses</span>
                      <span className="font-semibold text-rose-600">− {formatCurrency(cards.other_expenses)}</span>
                    </div>
                    <div className="p-3 flex justify-between bg-slate-50 font-bold text-sm">
                      <span>Net Available Cash / Bank Balance</span>
                      <span className="text-emerald-700">{formatCurrency(cards.total_money_available)}</span>
                    </div>
                  </div>
                </div>
              )}

              {summaryModal === 'net_profit_loss' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="font-semibold text-emerald-900">
                      Formula: Interest Earned (from Borrowers) − Interest Payable (to Clients) − Other Expenses
                    </p>
                    <p className="text-lg font-bold text-emerald-700 mt-1">
                      Net Profit / Loss: {formatCurrency(profit_loss.net_profit_loss)}
                    </p>
                  </div>
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Interest Earned (Customer Loan Repayments)</span>
                      <span className="font-semibold text-emerald-600">+ {formatCurrency(profit_loss.interest_earned)}</span>
                    </div>
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Interest Paid / Payable to Clients</span>
                      <span className="font-semibold text-rose-600">− {formatCurrency(profit_loss.interest_payable)}</span>
                    </div>
                    <div className="p-3 flex justify-between">
                      <span className="text-slate-600">Other Paid Expenses</span>
                      <span className="font-semibold text-rose-600">− {formatCurrency(profit_loss.expenses)}</span>
                    </div>
                    <div className="p-3 flex justify-between bg-slate-50 font-bold text-sm">
                      <span>Net Profit / Loss</span>
                      <span className={profit_loss.net_profit_loss >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                        {formatCurrency(profit_loss.net_profit_loss)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSummaryModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
