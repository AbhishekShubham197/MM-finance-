import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { EntityPhotoGallery } from '../components/common/PhotoSection';
import PhotoViewerModal from '../components/common/PhotoViewerModal';
import { DetailSkeleton } from '../components/common/Skeleton';
import { useConfirm } from '../context/ConfirmContext';
import {
  HiArrowLeft,
  HiPhone,
  HiMapPin,
  HiPlusCircle,
  HiBanknotes,
  HiPencilSquare,
  HiClock,
  HiLockClosed,
  HiCheckCircle,
  HiExclamationCircle,
  HiXMark,
  HiTrash,
} from 'react-icons/hi2';

const ClientDetails = () => {
  const confirm = useConfirm();
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('investments'); // 'investments' | 'payments' | 'transactions'
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false); // Add Transaction (New Deposit / Additional Money)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false); // Interest Payment / Principal Return / Withdrawal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [profilePhotoViewerOpen, setProfilePhotoViewerOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  // Payment Modal State
  const [paymentMode, setPaymentMode] = useState('interest_payment'); // FD: interest_payout|partial_withdrawal|full_withdrawal | NI: interest_payment|principal_return|combined
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer',
    reference_number: '',
    notes: '',
  });

  // Add Transaction (Additional Deposit or Additional Money Given)
  const [newTxForm, setNewTxForm] = useState({
    amount: '',
    interest_rate: '12',
    interest_calculation_type: 'yearly',
    start_date: new Date().toISOString().split('T')[0],
    duration_value: '12',
    duration_unit: 'months',
    payout_or_freq: 'at_maturity',
    notes: '',
  });

  // Edit Client Form
  const [editForm, setEditForm] = useState({
    full_name: '',
    relation_type: 'S/O',
    relation_name: '',
    phone: '',
    address: '',
    remarks: '',
  });

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/clients/${id}`);
      setData(res.data);

      const cl = res.data.client;
      const relType = cl.wife_of ? 'W/O' : cl.daughter_of ? 'D/O' : 'S/O';
      const relName = cl.wife_of || cl.daughter_of || cl.son_of || '';
      setEditForm({
        full_name: cl.full_name || '',
        relation_type: relType,
        relation_name: relName,
        phone: cl.phone || '',
        address: cl.address || '',
        remarks: cl.remarks || '',
      });

      if (cl.client_type === 'fixed_deposit') {
        const firstDep = res.data.deposits?.[0];
        if (firstDep) setSelectedRecordId(firstDep.id);
        setNewTxForm((prev) => ({
          ...prev,
          interest_rate: firstDep?.interest_rate || '12',
          interest_calculation_type: firstDep?.interest_calculation_type || 'yearly',
          payout_or_freq: firstDep?.interest_payout_type || 'at_maturity',
        }));
      } else if (cl.client_type === 'recurring_deposit') {
        const firstRd = res.data.recurring_deposits?.[0];
        if (firstRd) setSelectedRecordId(firstRd.id);
      } else if (cl.client_type === 'daily_deposit') {
        const firstDd = res.data.daily_deposits?.[0];
        if (firstDd) setSelectedRecordId(firstDd.id);
      } else {
        const firstLoan = res.data.loans_taken?.[0];
        if (firstLoan) setSelectedRecordId(firstLoan.id);
        setNewTxForm((prev) => ({
          ...prev,
          interest_rate: firstLoan?.interest_rate || '2',
          interest_calculation_type: firstLoan?.interest_type || 'monthly',
          payout_or_freq: firstLoan?.interest_payment_frequency || 'monthly',
        }));
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to load client details.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(Number(val) || 0);

  const openPaymentModal = (mode, recordId = null, defaultAmount = '') => {
    const client = data?.client;
    const defaultId =
      recordId ||
      (client?.client_type === 'fixed_deposit'
        ? data?.deposits?.[0]?.id
        : client?.client_type === 'recurring_deposit'
        ? data?.recurring_deposits?.[0]?.id
        : client?.client_type === 'daily_deposit'
        ? data?.daily_deposits?.[0]?.id
        : data?.loans_taken?.[0]?.id);

    setSelectedRecordId(defaultId);
    setPaymentMode(mode);
    setPaymentForm({
      amount: defaultAmount,
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'bank_transfer',
      reference_number: '',
      notes: '',
    });
    setPaymentModalOpen(true);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedRecordId) {
      alert('No active deposit or borrowing record found.');
      return;
    }

    try {
      setSubmitting(true);
      if (data.client.client_type === 'fixed_deposit') {
        await api.post(`/client-deposits/${selectedRecordId}/transaction`, {
          transaction_type: paymentMode,
          payment_date: paymentForm.payment_date,
          amount: paymentForm.amount,
          payment_method: paymentForm.payment_method,
          reference_number: paymentForm.reference_number,
          notes: paymentForm.notes,
        });
      } else if (data.client.client_type === 'recurring_deposit') {
        await api.post(`/recurring-deposits/${selectedRecordId}/transaction`, {
          transaction_type: paymentMode,
          payment_date: paymentForm.payment_date,
          amount: paymentForm.amount,
          payment_method: paymentForm.payment_method,
          reference_number: paymentForm.reference_number,
          notes: paymentForm.notes,
        });
      } else if (data.client.client_type === 'daily_deposit') {
        await api.post(`/daily-deposits/${selectedRecordId}/transaction`, {
          transaction_type: paymentMode,
          payment_date: paymentForm.payment_date,
          amount: paymentForm.amount,
          payment_method: paymentForm.payment_method,
          reference_number: paymentForm.reference_number,
          notes: paymentForm.notes,
        });
      } else {
        await api.post(`/loans-taken/${selectedRecordId}/repay`, {
          payment_date: paymentForm.payment_date,
          payment_type: paymentMode,
          amount: paymentForm.amount,
          payment_method: paymentForm.payment_method,
          reference_number: paymentForm.reference_number,
          remarks: paymentForm.notes,
        });
      }

      setPaymentModalOpen(false);
      showToast('success', 'Payment recorded successfully!');
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    const cl = data.client;

    try {
      setSubmitting(true);
      const payload = {
        add_to_existing: true,
        client_type: cl.client_type,
        full_name: cl.full_name,
        phone: cl.phone,
        address: cl.address,
        notes: newTxForm.notes,
      };

      if (cl.client_type === 'fixed_deposit') {
        Object.assign(payload, {
          deposit_amount: newTxForm.amount,
          interest_rate: newTxForm.interest_rate,
          interest_calculation_type: newTxForm.interest_calculation_type,
          deposit_start_date: newTxForm.start_date,
          duration_value: newTxForm.duration_value,
          duration_unit: newTxForm.duration_unit,
          interest_payout_type: newTxForm.payout_or_freq,
        });
      } else {
        Object.assign(payload, {
          amount_given: newTxForm.amount,
          interest_rate: newTxForm.interest_rate,
          interest_calculation_type: newTxForm.interest_calculation_type,
          date_of_giving_money: newTxForm.start_date,
          duration_value: newTxForm.duration_value,
          duration_unit: newTxForm.duration_unit,
          interest_payment_frequency: newTxForm.payout_or_freq,
        });
      }

      await api.post('/clients', payload);
      setTxModalOpen(false);
      showToast('success', 'New transaction added successfully!');
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClient = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const payload = {
        full_name: editForm.full_name,
        phone: editForm.phone,
        address: editForm.address,
        remarks: editForm.remarks,
        son_of: editForm.relation_type === 'S/O' ? editForm.relation_name : '',
        daughter_of: editForm.relation_type === 'D/O' ? editForm.relation_name : '',
        wife_of: editForm.relation_type === 'W/O' ? editForm.relation_name : '',
      };
      await api.put(`/clients/${id}`, payload);
      setEditModalOpen(false);
      showToast('success', 'Client details updated successfully!');
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update client');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseAccount = async () => {
    const ok = await confirm({
      title: 'Close Client Account?',
      message: 'Are you sure you want to close this client account? All transaction history will be preserved.',
      confirmText: 'Close Account',
      variant: 'warning',
    });
    if (!ok) {
      return;
    }
    try {
      await api.post(`/clients/${id}/close`);
      showToast('success', 'Client account closed.');
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to close account');
    }
  };

  const handleDeleteRepayment = async (repId) => {
    const ok = await confirm({
      title: 'Delete Repayment Entry?',
      message: 'Are you sure you want to delete this repayment entry? This action cannot be undone.',
      confirmText: 'Delete Entry',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/loans-taken/repayments/${repId}`);
      showToast('success', 'Payment entry deleted.');
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete payment');
    }
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (!data?.client) {
    return (
      <div className="p-10 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700">Client not found</p>
        <button
          onClick={() => navigate('/clients')}
          className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
        >
          Back to Clients
        </button>
      </div>
    );
  }

  const handleCalculateDailyInterest = async (ddId) => {
    try {
      await api.post(`/daily-deposits/${ddId}/calculate-interest`);
      showToast('success', 'Interest calculated and applied to Daily Deposit!');
      fetchDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not calculate interest');
    }
  };

  const {
    client,
    summary,
    deposits = [],
    deposit_transactions = [],
    recurring_deposits = [],
    recurring_deposit_transactions = [],
    daily_deposits = [],
    daily_deposit_transactions = [],
    loans_taken = [],
    repayments = [],
    transactions = [],
  } = data;
  const isFD = client.client_type === 'fixed_deposit';
  const isRD = client.client_type === 'recurring_deposit';
  const isDD = client.client_type === 'daily_deposit';

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/clients')}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 transition cursor-pointer"
          >
            <HiArrowLeft className="w-5 h-5" />
          </button>
          {client.profile_photo_url ? (
            <button
              type="button"
              onClick={() => setProfilePhotoViewerOpen(true)}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border-2 border-indigo-200 shrink-0 cursor-pointer hover:opacity-90 transition"
              title="Click to view profile photo"
            >
              <img
                src={client.profile_photo_url}
                alt={client.full_name}
                className="w-full h-full object-cover"
              />
            </button>
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 font-bold text-lg flex items-center justify-center shrink-0">
              {client.full_name?.[0]}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{client.full_name}</h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isFD
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : isRD
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : isDD
                    ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {isFD
                  ? 'Fixed Deposit Client'
                  : isRD
                  ? 'Recurring Deposit (RD) Client'
                  : isDD
                  ? 'Daily Deposit Client'
                  : 'Normal Interest Client'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 capitalize">
                {summary.status}
              </span>
            </div>
            {(client.son_of || client.daughter_of || client.wife_of) && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-0.5">
                {client.son_of && (
                  <span><strong className="text-slate-700">S/O:</strong> {client.son_of}</span>
                )}
                {client.daughter_of && (
                  <span><strong className="text-slate-700">D/O:</strong> {client.daughter_of}</span>
                )}
                {client.wife_of && (
                  <span><strong className="text-slate-700">W/O:</strong> {client.wife_of}</span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
              <span className="font-mono">{client.client_code}</span>
              <span className="inline-flex items-center gap-1">
                <HiPhone className="w-3.5 h-3.5" /> {client.phone}
              </span>
              {client.address && (
                <span className="inline-flex items-center gap-1">
                  <HiMapPin className="w-3.5 h-3.5" /> {client.address}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {feedback.message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {feedback.type === 'error' ? <HiExclamationCircle className="w-4 h-4" /> : <HiCheckCircle className="w-4 h-4" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Action Buttons Bar */}
      <div className="clean-card p-3.5 flex flex-wrap items-center gap-2">
        {isRD ? (
          <>
            <button
              type="button"
              onClick={() => openPaymentModal('deposit', recurring_deposits[0]?.id, recurring_deposits[0]?.deposit_amount || '')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiPlusCircle className="w-4 h-4" />
              <span>Record RD Deposit</span>
            </button>
            <button
              type="button"
              onClick={() => openPaymentModal('interest_payout', recurring_deposits[0]?.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiBanknotes className="w-4 h-4" />
              <span>Pay Interest</span>
            </button>
            <button
              type="button"
              onClick={() => openPaymentModal('withdrawal', recurring_deposits[0]?.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiBanknotes className="w-4 h-4" />
              <span>Withdraw</span>
            </button>
          </>
        ) : isDD ? (
          <>
            <button
              type="button"
              onClick={() => openPaymentModal('daily_deposit', daily_deposits[0]?.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiPlusCircle className="w-4 h-4" />
              <span>Record Daily Deposit</span>
            </button>
            <button
              type="button"
              onClick={() => openPaymentModal('withdrawal', daily_deposits[0]?.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiBanknotes className="w-4 h-4" />
              <span>Withdraw</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setTxModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiPlusCircle className="w-4 h-4" />
              <span>Add Transaction</span>
            </button>

            <button
              type="button"
              onClick={() => openPaymentModal(isFD ? 'interest_payout' : 'interest_payment')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiBanknotes className="w-4 h-4" />
              <span>Add Interest Payment</span>
            </button>

            <button
              type="button"
              onClick={() => openPaymentModal(isFD ? 'partial_withdrawal' : 'principal_return')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <HiBanknotes className="w-4 h-4" />
              <span>{isFD ? 'Add Withdrawal / Principal Return' : 'Add Principal Return'}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setEditModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
        >
          <HiPencilSquare className="w-4 h-4" />
          <span>Edit Client</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
        >
          <HiClock className="w-4 h-4" />
          <span>View History</span>
        </button>

        {summary.status !== 'closed' && (
          <button
            type="button"
            onClick={handleCloseAccount}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer ml-auto"
          >
            <HiLockClosed className="w-4 h-4" />
            <span>Close Account</span>
          </button>
        )}
      </div>

      {/* Key Financial Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="clean-card p-3.5">
          <p className="text-[11px] text-slate-500">{isFD ? 'Total Deposited' : 'Total Given'}</p>
          <p className="text-base font-bold text-slate-900 mt-0.5">{formatCurrency(summary.total_deposited_or_given)}</p>
        </div>
        <div className="clean-card p-3.5">
          <p className="text-[11px] text-slate-500">Interest Rate</p>
          <p className="text-base font-bold text-indigo-700 mt-0.5">{summary.interest_rate}</p>
        </div>
        <div className="clean-card p-3.5">
          <p className="text-[11px] text-slate-500">{isFD ? 'Interest Earned' : 'Total Interest'}</p>
          <p className="text-base font-bold text-amber-700 mt-0.5">{formatCurrency(summary.total_interest_expected)}</p>
        </div>
        <div className="clean-card p-3.5">
          <p className="text-[11px] text-slate-500">Interest Paid</p>
          <p className="text-base font-bold text-emerald-700 mt-0.5">{formatCurrency(summary.total_interest_earned_or_paid)}</p>
        </div>
        <div className="clean-card p-3.5">
          <p className="text-[11px] text-slate-500">Remaining Principal</p>
          <p className="text-base font-bold text-slate-900 mt-0.5">{formatCurrency(summary.remaining_principal)}</p>
        </div>
        <div className="clean-card p-3.5 bg-slate-900 text-white">
          <p className="text-[11px] text-slate-400">Total Amount Payable</p>
          <p className="text-base font-bold text-emerald-400 mt-0.5">{formatCurrency(summary.total_amount_payable)}</p>
        </div>
      </div>

      {/* Photos / Gallery Section */}
      <EntityPhotoGallery
        entityType="client"
        entityId={client.id}
        photos={data.photos || []}
        onUpdated={fetchDetails}
      />

      <PhotoViewerModal
        isOpen={profilePhotoViewerOpen}
        onClose={() => setProfilePhotoViewerOpen(false)}
        photos={
          data.photos?.length > 0
            ? data.photos
            : client.profile_photo_url
            ? [{ url: client.profile_photo_url, original_name: client.full_name }]
            : []
        }
        initialIndex={0}
      />

      {/* History Tabs */}
      <div className="clean-card overflow-hidden">
        <div className="flex border-b border-slate-200 bg-slate-50/70 px-4">
          <button
            type="button"
            onClick={() => setActiveTab('investments')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'investments'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {isFD
              ? `Deposit / Investment History (${deposits.length})`
              : isRD
              ? `Recurring Deposits (${recurring_deposits.length})`
              : isDD
              ? `Daily Deposits (${daily_deposits.length})`
              : `Money Given History (${loans_taken.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'payments'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Payment History ({
              isFD
                ? deposit_transactions.length
                : isRD
                ? recurring_deposit_transactions.length
                : isDD
                ? daily_deposit_transactions.length
                : repayments.length
            })
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transactions')}
            className={`px-4 py-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'transactions'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Transaction Ledger ({transactions.length})
          </button>
        </div>

        {/* Tab 1: Deposit / Investment History */}
        {activeTab === 'investments' && (
          <div className="p-4 space-y-3">
            {isFD ? (
              deposits.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No deposits recorded yet.</p>
              ) : (
                deposits.map((dep) => (
                  <div key={dep.id} className="p-4 border border-slate-200 rounded-xl bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-indigo-700">{dep.deposit_code}</span>
                        <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 capitalize">
                          {dep.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {dep.status !== 'closed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openPaymentModal('interest_payout', dep.id)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
                            >
                              Pay Interest
                            </button>
                            <button
                              type="button"
                              onClick={() => openPaymentModal('partial_withdrawal', dep.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                            >
                              Withdraw
                            </button>
                            <button
                              type="button"
                              onClick={() => openPaymentModal('full_withdrawal', dep.id)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100 cursor-pointer"
                            >
                              Full Settle
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Deposit Amount</span>
                        <span className="font-bold text-slate-900">{formatCurrency(dep.deposit_amount)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Rate &amp; Payout</span>
                        <span className="font-semibold text-slate-700">
                          {dep.interest_rate}% ({dep.interest_calculation_type}) • {dep.interest_payout_type.replace('_', ' ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Start → Maturity</span>
                        <span className="font-semibold text-slate-700">
                          {dep.deposit_start_date?.split('T')[0]} → {dep.maturity_date?.split('T')[0]}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Total Maturity</span>
                        <span className="font-bold text-indigo-700">{formatCurrency(dep.total_maturity_amount)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Remaining Principal</span>
                        <span className="font-bold text-emerald-700">{formatCurrency(dep.remaining_principal)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )
            ) : isRD ? (
              recurring_deposits.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No Recurring Deposits (RD) recorded yet.</p>
              ) : (
                recurring_deposits.map((rd) => (
                  <div key={rd.id} className="p-4 border border-purple-200 rounded-xl bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-purple-700">{rd.rd_code}</span>
                        <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 capitalize">
                          {rd.status}
                        </span>
                      </div>
                      {rd.status !== 'closed' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openPaymentModal('deposit', rd.id, rd.deposit_amount)}
                            className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 text-[11px] font-semibold hover:bg-purple-100 cursor-pointer"
                          >
                            + Record Deposit
                          </button>
                          <button
                            type="button"
                            onClick={() => openPaymentModal('interest_payout', rd.id)}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
                          >
                            Pay Interest
                          </button>
                          <button
                            type="button"
                            onClick={() => openPaymentModal('withdrawal', rd.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                          >
                            Withdraw
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Deposit Amount</span>
                        <span className="font-bold text-slate-900">{formatCurrency(rd.deposit_amount)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Frequency</span>
                        <span className="font-semibold text-slate-700 capitalize">{rd.deposit_frequency}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Interest Rate</span>
                        <span className="font-semibold text-slate-700">{rd.interest_rate}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Start → Maturity</span>
                        <span className="font-semibold text-slate-700">
                          {rd.start_date?.split('T')[0]} → {rd.maturity_date?.split('T')[0]}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Total Deposited</span>
                        <span className="font-bold text-purple-700">{formatCurrency(rd.total_deposited_amount)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Interest Earned</span>
                        <span className="font-bold text-emerald-700">{formatCurrency(rd.total_interest_earned)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )
            ) : isDD ? (
              daily_deposits.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No Daily Deposits recorded yet.</p>
              ) : (
                daily_deposits.map((dd) => {
                  const pct = dd.target_amount > 0 ? Math.min(100, Math.round((Number(dd.total_accumulated) / Number(dd.target_amount)) * 100)) : 0;
                  const targetReached = Number(dd.total_accumulated) >= Number(dd.target_amount);
                  return (
                    <div key={dd.id} className="p-4 border border-cyan-200 rounded-xl bg-white space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-cyan-700">{dd.daily_deposit_code}</span>
                          <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-50 text-cyan-700 capitalize">
                            {dd.status.replace('_', ' ')}
                          </span>
                        </div>
                        {dd.status !== 'closed' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openPaymentModal('daily_deposit', dd.id)}
                              className="px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-700 text-[11px] font-semibold hover:bg-cyan-100 cursor-pointer"
                            >
                              + Record Daily Deposit
                            </button>
                            {targetReached && (
                              <button
                                type="button"
                                onClick={() => handleCalculateDailyInterest(dd.id)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
                              >
                                {dd.interest_applied ? 'Recalculate Interest' : 'Calculate & Apply Interest'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openPaymentModal('withdrawal', dd.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                            >
                              Withdraw
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Progress toward Target ({pct}%)</span>
                          <span>{formatCurrency(dd.total_accumulated)} / {formatCurrency(dd.target_amount)}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[11px]">Target Amount</span>
                          <span className="font-bold text-slate-900">{formatCurrency(dd.target_amount)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Total Accumulated</span>
                          <span className="font-bold text-cyan-700">{formatCurrency(dd.total_accumulated)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Interest Rate</span>
                          <span className="font-semibold text-slate-700">{dd.interest_rate}%</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Interest Applied</span>
                          <span className="font-semibold text-amber-700">
                            {dd.interest_applied ? formatCurrency(dd.interest_amount) : 'Pending Target'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Final Amount (Incl. Interest)</span>
                          <span className="font-bold text-emerald-700">
                            {formatCurrency(dd.final_amount > 0 ? dd.final_amount : dd.total_accumulated)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Start Date</span>
                          <span className="font-semibold text-slate-700">{dd.start_date?.split('T')[0]}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )
            ) : loans_taken.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No borrowings recorded yet.</p>
            ) : (
              loans_taken.map((loan) => (
                <div key={loan.id} className="p-4 border border-slate-200 rounded-xl bg-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-emerald-700">{loan.borrowing_code}</span>
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 capitalize">
                        {loan.status}
                      </span>
                    </div>
                    {loan.status !== 'closed' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPaymentModal('interest_payment', loan.id)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
                        >
                          Pay Interest
                        </button>
                        <button
                          type="button"
                          onClick={() => openPaymentModal('principal_return', loan.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                        >
                          Return Principal
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Amount Given</span>
                      <span className="font-bold text-slate-900">{formatCurrency(loan.amount_received || loan.principal_amount)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Rate &amp; Frequency</span>
                      <span className="font-semibold text-slate-700">
                        {loan.interest_rate}% ({loan.interest_type}) • {loan.interest_payment_frequency || loan.return_method}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Date Given</span>
                      <span className="font-semibold text-slate-700">{loan.borrowing_date?.split('T')[0]}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Interest Paid</span>
                      <span className="font-bold text-amber-700">{formatCurrency(loan.interest_paid)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Remaining Principal</span>
                      <span className="font-bold text-rose-700">{formatCurrency(loan.outstanding_principal)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Payment History */}
        {activeTab === 'payments' && (
          <div className="overflow-x-auto">
            {isFD ? (
              deposit_transactions.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No deposit payments recorded yet.</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Deposit Code</th>
                      <th className="py-2.5 px-4">Amount</th>
                      <th className="py-2.5 px-4">Method</th>
                      <th className="py-2.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deposit_transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2.5 px-4">{tx.payment_date?.split('T')[0]}</td>
                        <td className="py-2.5 px-4 capitalize font-semibold">{tx.transaction_type.replace('_', ' ')}</td>
                        <td className="py-2.5 px-4 font-mono">{tx.deposit?.deposit_code || '—'}</td>
                        <td className="py-2.5 px-4 font-bold text-slate-900">{formatCurrency(tx.amount)}</td>
                        <td className="py-2.5 px-4 uppercase text-[11px]">{tx.payment_method}</td>
                        <td className="py-2.5 px-4 text-slate-500">{tx.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : isRD ? (
              recurring_deposit_transactions.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No RD transactions recorded yet.</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">RD Code</th>
                      <th className="py-2.5 px-4">Amount</th>
                      <th className="py-2.5 px-4">Method</th>
                      <th className="py-2.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recurring_deposit_transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2.5 px-4">{tx.payment_date?.split('T')[0]}</td>
                        <td className="py-2.5 px-4 capitalize font-semibold">{tx.transaction_type.replace('_', ' ')}</td>
                        <td className="py-2.5 px-4 font-mono">{tx.recurring_deposit?.rd_code || '—'}</td>
                        <td className="py-2.5 px-4 font-bold text-slate-900">{formatCurrency(tx.amount)}</td>
                        <td className="py-2.5 px-4 uppercase text-[11px]">{tx.payment_method}</td>
                        <td className="py-2.5 px-4 text-slate-500">{tx.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : isDD ? (
              daily_deposit_transactions.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No daily deposit transactions recorded yet.</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Account Code</th>
                      <th className="py-2.5 px-4">Amount</th>
                      <th className="py-2.5 px-4">Method</th>
                      <th className="py-2.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {daily_deposit_transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2.5 px-4">{tx.payment_date?.split('T')[0]}</td>
                        <td className="py-2.5 px-4 capitalize font-semibold">{tx.transaction_type.replace('_', ' ')}</td>
                        <td className="py-2.5 px-4 font-mono">{tx.daily_deposit?.daily_deposit_code || '—'}</td>
                        <td className="py-2.5 px-4 font-bold text-slate-900">{formatCurrency(tx.amount)}</td>
                        <td className="py-2.5 px-4 uppercase text-[11px]">{tx.payment_method}</td>
                        <td className="py-2.5 px-4 text-slate-500">{tx.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : repayments.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No payments recorded yet.</p>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Principal</th>
                    <th className="py-2.5 px-4">Interest</th>
                    <th className="py-2.5 px-4">Total Paid</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {repayments.map((rep) => (
                    <tr key={rep.id}>
                      <td className="py-2.5 px-4">{rep.payment_date?.split('T')[0]}</td>
                      <td className="py-2.5 px-4 capitalize font-semibold">{(rep.payment_type || 'combined').replace('_', ' ')}</td>
                      <td className="py-2.5 px-4">{formatCurrency(rep.principal_paid)}</td>
                      <td className="py-2.5 px-4">{formatCurrency(rep.interest_paid)}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{formatCurrency(rep.total_paid)}</td>
                      <td className="py-2.5 px-4 uppercase text-[11px]">{rep.payment_method}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRepayment(rep.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete Payment"
                        >
                          <HiTrash className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 3: Transaction Ledger */}
        {activeTab === 'transactions' && (
          <div className="overflow-x-auto">
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No ledger transactions found.</p>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <th className="py-2.5 px-4">Txn Number</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Flow</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Amount</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 px-4 font-mono text-indigo-700">{t.transaction_number}</td>
                      <td className="py-2.5 px-4">{t.transaction_date?.split('T')[0]}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            t.type_flow === 'inflow' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {t.type_flow}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 capitalize">{t.transaction_type?.replace('_', ' ')}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{formatCurrency(t.amount)}</td>
                      <td className="py-2.5 px-4 text-slate-500">{t.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Modal: Record Payment / Interest / Principal Return / Withdrawal */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 capitalize">
                {paymentMode.replace('_', ' ')}
              </h3>
              <button type="button" onClick={() => setPaymentModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transaction Type</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                >
                  {isFD ? (
                    <>
                      <option value="interest_payout">Interest Payout</option>
                      <option value="partial_withdrawal">Partial Withdrawal (Principal)</option>
                      <option value="full_withdrawal">Full Withdrawal (Close FD)</option>
                    </>
                  ) : isRD ? (
                    <>
                      <option value="deposit">RD Deposit Installment</option>
                      <option value="interest_payout">Interest Payout</option>
                      <option value="withdrawal">Withdrawal</option>
                    </>
                  ) : isDD ? (
                    <>
                      <option value="daily_deposit">Daily Deposit</option>
                      <option value="withdrawal">Withdrawal</option>
                    </>
                  ) : (
                    <>
                      <option value="interest_payment">Interest Payment</option>
                      <option value="principal_return">Principal Return</option>
                      <option value="combined">Combined (Principal + Interest)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="any"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Method</label>
                  <select
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="upi">UPI</option>
                    <option value="cheque">Cheque</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reference No.</label>
                  <input
                    type="text"
                    value={paymentForm.reference_number}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })}
                    placeholder="UTR / Cheque #"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add New Deposit / Additional Money Transaction */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {isFD ? 'Add New Fixed Deposit' : 'Receive Additional Money'}
              </h3>
              <button type="button" onClick={() => setTxModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={newTxForm.amount}
                    onChange={(e) => setNewTxForm({ ...newTxForm, amount: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Interest Rate (%) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={newTxForm.interest_rate}
                    onChange={(e) => setNewTxForm({ ...newTxForm, interest_rate: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Calculation Type</label>
                  <select
                    value={newTxForm.interest_calculation_type}
                    onChange={(e) => setNewTxForm({ ...newTxForm, interest_calculation_type: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    {!isFD && <option value="daily">Daily</option>}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={newTxForm.start_date}
                    onChange={(e) => setNewTxForm({ ...newTxForm, start_date: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="1"
                      value={newTxForm.duration_value}
                      onChange={(e) => setNewTxForm({ ...newTxForm, duration_value: e.target.value })}
                      className="w-16 border border-slate-300 rounded-xl px-2 py-2"
                    />
                    <select
                      value={newTxForm.duration_unit}
                      onChange={(e) => setNewTxForm({ ...newTxForm, duration_unit: e.target.value })}
                      className="flex-1 border border-slate-300 rounded-xl px-2 py-2 bg-white"
                    >
                      <option value="days">Days</option>
                      <option value="months">Months</option>
                      <option value="years">Years</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isFD ? 'Payout Type' : 'Payment Frequency'}
                  </label>
                  <select
                    value={newTxForm.payout_or_freq}
                    onChange={(e) => setNewTxForm({ ...newTxForm, payout_or_freq: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    {isFD ? (
                      <>
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="yearly">Yearly</option>
                        <option value="at_maturity">At Maturity</option>
                      </>
                    ) : (
                      <>
                        <option value="monthly">Monthly</option>
                        <option value="weekly">Weekly</option>
                        <option value="daily">Daily</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="yearly">Yearly</option>
                        <option value="custom">Custom</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newTxForm.notes}
                  onChange={(e) => setNewTxForm({ ...newTxForm, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTxModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Add Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Client */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Client Profile</h3>
              <button type="button" onClick={() => setEditModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditClient} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Client Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">S/O / D/O / W/O</label>
                <div className="flex border border-slate-300 rounded-xl overflow-hidden bg-white">
                  <select
                    value={editForm.relation_type}
                    onChange={(e) => setEditForm({ ...editForm, relation_type: e.target.value })}
                    className="px-2.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border-r border-slate-300 focus:outline-none cursor-pointer"
                  >
                    <option value="S/O">S/O</option>
                    <option value="D/O">D/O</option>
                    <option value="W/O">W/O</option>
                  </select>
                  <input
                    type="text"
                    value={editForm.relation_name}
                    onChange={(e) => setEditForm({ ...editForm, relation_name: e.target.value })}
                    placeholder="Father's / Mother's / Husband's name"
                    className="flex-1 px-3 py-2 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
                <textarea
                  rows={2}
                  value={editForm.remarks}
                  onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                >
                  {submitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDetails;
