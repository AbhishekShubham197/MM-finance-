import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { EntityPhotoGallery } from '../components/common/PhotoSection';
import PhotoViewerModal from '../components/common/PhotoViewerModal';
import { ListSkeleton, DetailSkeleton } from '../components/common/Skeleton';
import { useConfirm } from '../context/ConfirmContext';
import { downloadReceiptPdf } from '../utils/receiptPdf';
import {
  HiMagnifyingGlass,
  HiUserPlus,
  HiEye,
  HiXMark,
  HiPlusCircle,
  HiPencilSquare,
  HiTrash,
  HiPhone,
  HiMapPin,
  HiDocumentCheck,
  HiCalendarDays,
  HiCurrencyRupee,
  HiArrowPath,
  HiExclamationTriangle,
  HiPaperClip,
  HiPrinter,
  HiCheckCircle,
  HiArrowDownTray,
  HiArrowLeft,
} from 'react-icons/hi2';

const Customers = () => {
  const confirm = useConfirm();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('');

  // Selected Customer Profile State
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [activeLoanId, setActiveLoanId] = useState(null);

  // Add / Edit Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null); // null if new, object if editing
  const [paymentForm, setPaymentForm] = useState({
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_mode: 'cash',
    remarks: '',
  });
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  // Payment Receipt Modal State
  const [receiptData, setReceiptData] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [profilePhotoViewerOpen, setProfilePhotoViewerOpen] = useState(false);

  // Add Loan to Existing Customer Modal State
  const [addLoanModalOpen, setAddLoanModalOpen] = useState(false);

  // Edit Customer Modal State
  const [editCustomerModalOpen, setEditCustomerModalOpen] = useState(false);
  const [editCustomerForm, setEditCustomerForm] = useState({
    full_name: '',
    relation_type: 'S/O',
    relation_name: '',
    phone: '',
    address: '',
    nominee_name: '',
    nominee_phone: '',
    nominee_relationship: '',
    nominee_address: '',
  });
  const [editCustomerSubmitting, setEditCustomerSubmitting] = useState(false);
  const [newLoanForm, setNewLoanForm] = useState({
    loan_amount: '',
    interest_rate: '2',
    interest_type: 'monthly',
    duration_value: '6',
    duration_unit: 'months',
    start_date: new Date().toISOString().split('T')[0],
    payment_type: 'monthly',
    remarks: '',
    fine_enabled: true,
    fine_frequency: 'daily',
    fine_type: 'fixed',
    fine_amount: '10',
    fine_percentage: '1',
    fine_grace_period_days: '0',
    max_fine_limit: '0',
  });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/customers', { params });
      setCustomers(res.data.data || res.data || []);
    } catch (err) {
      console.error('Failed to fetch customers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCustomers();
  };

  const openProfile = async (customer) => {
    try {
      setProfileLoading(true);
      setSelectedCustomer(null);
      const res = await api.get(`/customers/${customer.id}`);
      setSelectedCustomer(res.data);
      if (res.data.loans && res.data.loans.length > 0) {
        setActiveLoanId(res.data.loans[0].id);
      }
    } catch (err) {
      alert('Failed to load customer profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const refreshProfile = async (customerId) => {
    try {
      const res = await api.get(`/customers/${customerId}`);
      setSelectedCustomer(res.data);
      fetchCustomers();
    } catch (err) {
      console.error(err);
    }
  };

  const openEditCustomerModal = () => {
    const c = selectedCustomer?.customer;
    if (!c) return;
    const relType = c.wife_of ? 'W/O' : c.daughter_of ? 'D/O' : 'S/O';
    const relName = c.wife_of || c.daughter_of || c.son_of || '';
    setEditCustomerForm({
      full_name: c.full_name || '',
      relation_type: relType,
      relation_name: relName,
      phone: c.phone || '',
      address: c.address || '',
      nominee_name: c.nominee_name || '',
      nominee_phone: c.nominee_phone || '',
      nominee_relationship: c.nominee_relationship || '',
      nominee_address: c.nominee_address || '',
    });
    setEditCustomerModalOpen(true);
  };

  const handleSaveCustomerEdit = async (e) => {
    e.preventDefault();
    if (!selectedCustomer?.customer?.id) return;
    try {
      setEditCustomerSubmitting(true);
      const payload = {
        full_name: editCustomerForm.full_name,
        phone: editCustomerForm.phone,
        address: editCustomerForm.address,
        nominee_name: editCustomerForm.nominee_name,
        nominee_phone: editCustomerForm.nominee_phone,
        nominee_relationship: editCustomerForm.nominee_relationship,
        nominee_address: editCustomerForm.nominee_address,
        son_of: editCustomerForm.relation_type === 'S/O' ? editCustomerForm.relation_name : '',
        daughter_of: editCustomerForm.relation_type === 'D/O' ? editCustomerForm.relation_name : '',
        wife_of: editCustomerForm.relation_type === 'W/O' ? editCustomerForm.relation_name : '',
      };
      await api.put(`/customers/${selectedCustomer.customer.id}`, payload);
      setEditCustomerModalOpen(false);
      await refreshProfile(selectedCustomer.customer.id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update customer details');
    } finally {
      setEditCustomerSubmitting(false);
    }
  };

  // Currently viewed loan inside modal
  const currentLoan = selectedCustomer?.loans?.find((l) => l.id === activeLoanId) || selectedCustomer?.loans?.[0];
  const currentLoanPayments = selectedCustomer?.repayments?.filter((r) => r.loan_given_id === currentLoan?.id) || [];
  const currentLoanInstallments = currentLoan?.installments || [];

  // Active / next installment calculation for payment modal
  const nextInstallment = currentLoanInstallments.find((i) => ['overdue', 'pending', 'partial'].includes(i.status)) || currentLoanInstallments[0];
  const instDue = nextInstallment ? Math.max(0, Number(nextInstallment.total_due) - Number(nextInstallment.total_paid || 0)) : (Number(currentLoan?.installment_amount) || 0);
  const fineDue = nextInstallment ? Math.max(0, Number(nextInstallment.fine_amount || 0) - Number(nextInstallment.fine_paid || 0)) : 0;
  const totalDueNow = instDue + fineDue;

  // Open Add Payment Modal
  const openAddPayment = (loanId) => {
    setEditingPayment(null);
    setPaymentForm({
      amount_paid: totalDueNow > 0 ? totalDueNow : (currentLoan?.remaining_amount || ''),
      payment_date: new Date().toISOString().split('T')[0],
      payment_mode: 'cash',
      remarks: '',
    });
    setPaymentModalOpen(true);
  };

  // Open Edit Payment Modal
  const openEditPayment = (payment) => {
    setEditingPayment(payment);
    setPaymentForm({
      amount_paid: payment.total_amount,
      payment_date: payment.payment_date?.split('T')[0] || payment.payment_date,
      payment_mode: payment.payment_method || 'cash',
      remarks: payment.remarks || payment.notes || '',
    });
    setPaymentModalOpen(true);
  };

  // Handle Save (Add or Edit) Payment
  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (!paymentForm.amount_paid || Number(paymentForm.amount_paid) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    try {
      setPaymentSubmitting(true);
      if (editingPayment) {
        // Edit existing payment
        await api.put(`/repayments/${editingPayment.id}`, paymentForm);
        setPaymentModalOpen(false);
        refreshProfile(selectedCustomer.customer.id);
      } else {
        // Add new payment with automatic fine allocation & receipt generation
        const res = await api.post('/repayments', {
          ...paymentForm,
          loan_given_id: currentLoan.id,
        });

        setPaymentModalOpen(false);
        refreshProfile(selectedCustomer.customer.id);

        if (res.data?.receipt) {
          setReceiptData(res.data.receipt);
          setReceiptModalOpen(true);
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Payment operation failed');
    } finally {
      setPaymentSubmitting(false);
    }
  };

  // Delete Payment with confirmation
  const handleDeletePayment = async (paymentId) => {
    const ok = await confirm({
      title: 'Delete Payment Record?',
      message: 'Are you sure you want to delete this payment record? This will restore the loan balance.',
      confirmText: 'Delete Payment',
      variant: 'danger',
    });
    if (!ok) {
      return;
    }
    try {
      await api.delete(`/repayments/${paymentId}`);
      refreshProfile(selectedCustomer.customer.id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete payment');
    }
  };

  // Open Add Additional Loan Modal
  const openAddLoanModal = async () => {
    try {
      const res = await api.get('/settings/fine');
      if (res.data) {
        setNewLoanForm((prev) => ({
          ...prev,
          fine_enabled: Boolean(res.data.fine_enabled),
          fine_frequency: res.data.fine_frequency || 'daily',
          fine_type: res.data.fine_type || 'fixed',
          fine_amount: String(res.data.fine_amount ?? '10'),
          fine_percentage: String(res.data.fine_percentage ?? '1'),
          fine_grace_period_days: String(res.data.fine_grace_period_days ?? '0'),
          max_fine_limit: String(res.data.max_fine_limit ?? '0'),
        }));
      }
    } catch (e) {
      // ignore
    }
    setAddLoanModalOpen(true);
  };

  // Add Additional Loan to this Customer
  const handleAddAdditionalLoan = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    try {
      setPaymentSubmitting(true);
      const cust = selectedCustomer.customer;
      await api.post('/customers', {
        full_name: cust.full_name,
        phone: cust.phone,
        address: cust.address,
        ...newLoanForm,
      });

      setAddLoanModalOpen(false);
      refreshProfile(cust.id);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to issue additional loan');
    } finally {
      setPaymentSubmitting(false);
    }
  };

  // Delete Customer with confirmation
  const handleDeleteCustomer = async (customerId, name) => {
    const ok = await confirm({
      title: 'Delete Customer?',
      message: `Are you sure you want to delete customer "${name}" and all associated loans? This action cannot be undone.`,
      confirmText: 'Delete Customer',
      variant: 'danger',
    });
    if (!ok) {
      return;
    }
    try {
      await api.delete(`/customers/${customerId}`);
      setSelectedCustomer(null);
      fetchCustomers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete customer');
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  // Compute 10 summary cards for currently selected loan
  const totalLoanAmt = Number(currentLoan?.principal_amount) || 0;
  const totalInstallmentsCount = currentLoanInstallments.length || (Number(currentLoan?.number_of_installments) || 1);
  const paidInstallmentsCount = currentLoanInstallments.filter((i) => i.status === 'paid').length;
  const pendingInstallmentsCount = currentLoanInstallments.filter((i) => ['pending', 'partial'].includes(i.status)).length;
  const overdueInstallmentsCount = currentLoanInstallments.filter((i) => i.status === 'overdue').length;
  const nextDueDate = currentLoan?.next_due_date?.split('T')[0] || '—';
  const installmentAmt = Number(currentLoan?.installment_amount) || 0;
  const totalLoanFine = Number(currentLoan?.total_fine) || 0;
  const totalPaidAmt = (Number(currentLoan?.amount_repaid) || 0) + (Number(currentLoan?.total_fine_paid) || 0);
  const remainingBalance = Number(currentLoan?.remaining_amount) || 0;

  return (
    <div className="space-y-5">
      {!(selectedCustomer || profileLoading) && (
        <>
          {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Customer Details</h2>
          <p className="text-xs text-slate-500">
            Directory of all borrowers, installment schedules, late fines, and payment records
          </p>
        </div>
        <Link
          to="/create-customer"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition self-start sm:self-auto cursor-pointer"
        >
          <HiUserPlus className="w-4 h-4" />
          <span>+ Create Customer</span>
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="clean-card p-3 sm:p-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name or phone number..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Search
          </button>
          {search && (
            <button
              type="button"
              onClick={() => { setSearch(''); fetchCustomers(); }}
              className="px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Customers Table / Card list */}
      <div className="clean-card overflow-hidden">
        {loading ? (
          <ListSkeleton rows={6} />
        ) : customers.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No customers found matching your criteria. Click "+ Create Customer" to add one.
          </div>
        ) : (
          <>
            {/* Mobile / Narrow Screen Card View (No horizontal scrollbar) */}
            <div className="md:hidden divide-y divide-slate-100">
              {customers.map((c) => {
                const status = c.calculated_status || 'active';
                return (
                  <div key={c.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {c.profile_photo_url ? (
                          <img
                            src={c.profile_photo_url}
                            alt={c.full_name}
                            loading="lazy"
                            onClick={() => openProfile(c)}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 cursor-pointer"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center shrink-0">
                            {c.full_name?.[0]}
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            onClick={() => openProfile(c)}
                            className="text-sm font-bold text-blue-600 hover:underline text-left block leading-tight cursor-pointer truncate"
                          >
                            {c.full_name}
                          </button>
                          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <HiPhone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{c.phone}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize shrink-0 ${
                        status === 'overdue'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : status === 'active'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Loan Amount</span>
                        <span className="font-semibold text-slate-800">{formatCurrency(c.total_loan_amount)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Remaining</span>
                        <span className="font-bold text-slate-900">{formatCurrency(c.remaining_amount)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Total Paid</span>
                        <span className="text-emerald-700 font-semibold">{formatCurrency(c.total_paid)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Next Due</span>
                        <span className="text-slate-600">{c.next_installment_date || '—'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button
                        onClick={() => openProfile(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        <HiEye className="w-4 h-4" />
                        <span>View Profile & Schedule</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Customer Name</th>
                    <th className="p-3.5">Phone Number</th>
                    <th className="p-3.5">Loan Amount</th>
                    <th className="p-3.5">Total Payable</th>
                    <th className="p-3.5">Amount Paid</th>
                    <th className="p-3.5">Remaining Amount</th>
                    <th className="p-3.5">Next Installment</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => {
                    const status = c.calculated_status || 'active';
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 font-bold text-slate-900">
                          <button
                            onClick={() => openProfile(c)}
                            className="hover:text-blue-600 text-left font-semibold cursor-pointer flex items-center gap-2.5"
                          >
                            {c.profile_photo_url ? (
                              <img
                                src={c.profile_photo_url}
                                alt={c.full_name}
                                loading="lazy"
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                                {c.full_name?.[0]}
                              </div>
                            )}
                            <span>{c.full_name}</span>
                          </button>
                        </td>
                        <td className="p-3.5 text-blue-600 font-medium">
                          <button
                            onClick={() => openProfile(c)}
                            className="hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <HiPhone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{c.phone}</span>
                          </button>
                        </td>
                        <td className="p-3.5 font-semibold text-slate-800">{formatCurrency(c.total_loan_amount)}</td>
                        <td className="p-3.5 text-slate-700">{formatCurrency(c.total_payable)}</td>
                        <td className="p-3.5 text-emerald-600 font-semibold">{formatCurrency(c.total_paid)}</td>
                        <td className="p-3.5 font-bold text-slate-900">{formatCurrency(c.remaining_amount)}</td>
                        <td className="p-3.5 text-slate-600">{c.next_installment_date || '—'}</td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                            status === 'overdue'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : status === 'active'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => openProfile(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                          >
                            <HiEye className="w-3.5 h-3.5" />
                            <span>View Profile</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
        </>
      )}

      {/* Customer Profile Full-Screen View */}
      {(selectedCustomer || profileLoading) && (
        <div className="space-y-5">
          {/* Top Back Bar */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedCustomer(null)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 shadow-xs transition cursor-pointer"
            >
              <HiArrowLeft className="w-4 h-4" />
              <span>Back to Customers</span>
            </button>
          </div>

          {profileLoading ? (
            <DetailSkeleton />
          ) : (
            <div className="clean-card bg-white rounded-2xl w-full p-4 sm:p-6 border border-slate-200 space-y-6">
              <>
                {/* Profile Header */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-start gap-3">
                    {selectedCustomer.customer.profile_photo_url ? (
                      <button
                        type="button"
                        onClick={() => setProfilePhotoViewerOpen(true)}
                        className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-blue-200 shrink-0 cursor-pointer hover:opacity-90 transition"
                        title="Click to view full photo"
                      >
                        <img
                          src={selectedCustomer.customer.profile_photo_url}
                          alt={selectedCustomer.customer.full_name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 font-bold text-lg flex items-center justify-center shrink-0">
                        {selectedCustomer.customer.full_name[0]}
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{selectedCustomer.customer.full_name}</h3>
                      {(selectedCustomer.customer.son_of || selectedCustomer.customer.daughter_of || selectedCustomer.customer.wife_of) && (
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-0.5">
                          {selectedCustomer.customer.son_of && (
                            <span><strong className="text-slate-700">S/O:</strong> {selectedCustomer.customer.son_of}</span>
                          )}
                          {selectedCustomer.customer.daughter_of && (
                            <span><strong className="text-slate-700">D/O:</strong> {selectedCustomer.customer.daughter_of}</span>
                          )}
                          {selectedCustomer.customer.wife_of && (
                            <span><strong className="text-slate-700">W/O:</strong> {selectedCustomer.customer.wife_of}</span>
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1 font-medium text-slate-700">
                          <HiPhone className="w-3.5 h-3.5 text-slate-400" />
                          {selectedCustomer.customer.phone}
                        </span>
                        {selectedCustomer.customer.address && (
                          <span className="flex items-center gap-1">
                            <HiMapPin className="w-3.5 h-3.5 text-slate-400" />
                            {selectedCustomer.customer.address}
                          </span>
                        )}
                        {selectedCustomer.customer.id_proof && (
                          <a
                            href={`${api.defaults.baseURL.replace(/\/?api\/?$/, '')}/storage/${selectedCustomer.customer.id_proof}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                          >
                            <HiPaperClip className="w-3.5 h-3.5" />
                            <span>View ID Proof</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={openEditCustomerModal}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      <HiPencilSquare className="w-4 h-4" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={openAddLoanModal}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
                    >
                      <HiPlusCircle className="w-4 h-4" />
                      <span>+ Another Loan</span>
                    </button>
                    <button
                      onClick={() => handleDeleteCustomer(selectedCustomer.customer.id, selectedCustomer.customer.full_name)}
                      title="Delete Customer"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    >
                      <HiTrash className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Nominee Details Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Nominee Details</span>
                    <button
                      onClick={openEditCustomerModal}
                      className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      {selectedCustomer.customer.nominee_name ? 'Edit Nominee' : '+ Add Nominee'}
                    </button>
                  </div>
                  {selectedCustomer.customer.nominee_name || selectedCustomer.customer.nominee_phone || selectedCustomer.customer.nominee_address || selectedCustomer.customer.nominee_relationship ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block">Nominee Name</span>
                        <span className="font-semibold text-slate-800">{selectedCustomer.customer.nominee_name || '—'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Relationship</span>
                        <span className="font-semibold text-slate-800">{selectedCustomer.customer.nominee_relationship || '—'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Phone Number</span>
                        <span className="font-semibold text-slate-800">{selectedCustomer.customer.nominee_phone || '—'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Address</span>
                        <span className="font-semibold text-slate-800">{selectedCustomer.customer.nominee_address || '—'}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No nominee details recorded yet.</p>
                  )}
                </div>

                {/* Multi-Loan Selector Tabs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Loans Issued ({selectedCustomer.loans?.length || 0})
                    </span>
                    <span className="text-[11px] text-slate-500">Select loan to inspect installments & fine details</span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {selectedCustomer.loans?.map((loan) => (
                      <button
                        key={loan.id}
                        onClick={() => setActiveLoanId(loan.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-medium border shrink-0 transition text-left cursor-pointer ${
                          loan.id === activeLoanId
                            ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div>{loan.loan_agreement_number || loan.loan_code}</div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          {formatCurrency(loan.principal_amount)} • {loan.status}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 10 Required Profile Summary Metrics */}
                {currentLoan ? (
                  <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                      <div>
                        <span className="text-xs font-bold text-slate-900">
                          Loan Agreement: {currentLoan.loan_agreement_number || currentLoan.loan_code}
                        </span>
                        <span className="text-[11px] text-slate-500 ml-2">
                          (Started: {currentLoan.start_date?.split('T')[0]})
                        </span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        currentLoan.status === 'closed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : currentLoan.status === 'overdue'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {currentLoan.status}
                      </span>
                    </div>

                    {/* 10 Required Summary Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                      <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">1. Total Loan Amount</span>
                        <div className="font-bold text-slate-900 text-sm mt-0.5">{formatCurrency(totalLoanAmt)}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">2. Total Installments</span>
                        <div className="font-bold text-slate-900 text-sm mt-0.5">{totalInstallmentsCount}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-emerald-200 bg-emerald-50/20">
                        <span className="text-[10px] text-emerald-600 uppercase font-semibold block">3. Paid Installments</span>
                        <div className="font-bold text-emerald-700 text-sm mt-0.5">{paidInstallmentsCount}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">4. Pending Installments</span>
                        <div className="font-bold text-slate-800 text-sm mt-0.5">{pendingInstallmentsCount}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-rose-200 bg-rose-50/20">
                        <span className="text-[10px] text-rose-600 uppercase font-semibold block">5. Overdue Installments</span>
                        <div className="font-bold text-rose-700 text-sm mt-0.5">{overdueInstallmentsCount}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">6. Next Due Date</span>
                        <div className="font-bold text-blue-700 text-sm mt-0.5">{nextDueDate}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">7. Installment Amount</span>
                        <div className="font-bold text-slate-900 text-sm mt-0.5">{formatCurrency(installmentAmt)}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-amber-200 bg-amber-50/20">
                        <span className="text-[10px] text-amber-700 uppercase font-semibold block">8. Total Fine</span>
                        <div className="font-bold text-amber-700 text-sm mt-0.5">{formatCurrency(totalLoanFine)}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-emerald-200 bg-emerald-50/20">
                        <span className="text-[10px] text-emerald-700 uppercase font-semibold block">9. Total Paid Amount</span>
                        <div className="font-bold text-emerald-700 text-sm mt-0.5">{formatCurrency(totalPaidAmt)}</div>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-300">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">10. Remaining Balance</span>
                        <div className="font-bold text-slate-900 text-sm mt-0.5">{formatCurrency(remainingBalance)}</div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Section 4: Installment History Table */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Installment Schedule & Status</h4>
                      <p className="text-[11px] text-slate-500">Every scheduled installment, due date, late fine, and payment status</p>
                    </div>
                    {currentLoan && currentLoan.status !== 'closed' && (
                      <button
                        onClick={() => openAddPayment(currentLoan.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
                      >
                        <HiPlusCircle className="w-4 h-4" />
                        <span>+ Collect Payment</span>
                      </button>
                    )}
                  </div>

                  <div className="clean-card overflow-hidden">
                    {currentLoanInstallments.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-xs">
                        No installments generated for this loan.
                      </div>
                    ) : (
                      <div className="overflow-x-auto max-h-64 overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-semibold sticky top-0 border-b border-slate-200">
                            <tr>
                              <th className="p-3">Installment</th>
                              <th className="p-3">Due Date</th>
                              <th className="p-3">Amount</th>
                              <th className="p-3">Fine</th>
                              <th className="p-3">Total Due</th>
                              <th className="p-3">Paid Amount</th>
                              <th className="p-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {currentLoanInstallments.map((inst) => {
                              const fine = Number(inst.fine_amount) || 0;
                              const due = Number(inst.total_due) || 0;
                              const paid = (Number(inst.total_paid) || 0) + (Number(inst.fine_paid) || 0);

                              return (
                                <tr key={inst.id} className="hover:bg-slate-50/70 transition">
                                  <td className="p-3 font-bold text-slate-800">
                                    Installment #{inst.installment_number}
                                  </td>
                                  <td className="p-3 font-medium text-slate-700">
                                    {inst.due_date?.split('T')[0]}
                                    {inst.overdue_days > 0 && inst.status !== 'paid' && (
                                      <span className="text-[10px] text-rose-600 font-bold block">
                                        ({inst.overdue_days} days late)
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 font-semibold text-slate-800">{formatCurrency(due)}</td>
                                  <td className="p-3 font-bold text-amber-700">
                                    {fine > 0 ? formatCurrency(fine) : '₹0'}
                                  </td>
                                  <td className="p-3 font-bold text-slate-900">{formatCurrency(due + fine)}</td>
                                  <td className="p-3 font-semibold text-emerald-700">{formatCurrency(paid)}</td>
                                  <td className="p-3">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                      inst.status === 'paid'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : inst.status === 'overdue'
                                        ? 'bg-rose-100 text-rose-800'
                                        : inst.status === 'partial'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-blue-100 text-blue-800'
                                    }`}>
                                      {inst.status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Photos / Gallery Section */}
                <EntityPhotoGallery
                  entityType="customer"
                  entityId={selectedCustomer.customer.id}
                  photos={selectedCustomer.photos || []}
                  onUpdated={() => refreshProfile(selectedCustomer.customer.id)}
                />

                <PhotoViewerModal
                  isOpen={profilePhotoViewerOpen}
                  onClose={() => setProfilePhotoViewerOpen(false)}
                  photos={
                    selectedCustomer.photos?.length > 0
                      ? selectedCustomer.photos
                      : selectedCustomer.customer.profile_photo_url
                      ? [{ url: selectedCustomer.customer.profile_photo_url, original_name: selectedCustomer.customer.full_name }]
                      : []
                  }
                  initialIndex={0}
                />

                {/* Payment History Section */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Recorded Payment History</h4>
                      <p className="text-[11px] text-slate-500">Every repayment and fine transaction recorded</p>
                    </div>
                  </div>

                  <div className="clean-card overflow-hidden">
                    {currentLoanPayments.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-xs">
                        No payments recorded for this loan yet. Click "+ Collect Payment" to record a collection.
                      </div>
                    ) : (
                      <div className="overflow-x-auto max-h-48 overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-semibold sticky top-0 border-b border-slate-200">
                            <tr>
                              <th className="p-3">Payment Date</th>
                              <th className="p-3">Amount Paid</th>
                              <th className="p-3">Fine Portion</th>
                              <th className="p-3">Installment #</th>
                              <th className="p-3">Mode</th>
                              <th className="p-3">Remaining Balance</th>
                              <th className="p-3">Receipt / Remarks</th>
                              <th className="p-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {currentLoanPayments.map((p) => (
                              <tr key={p.id} className="hover:bg-slate-50/70 transition">
                                <td className="p-3 font-medium text-slate-700">{p.payment_date?.split('T')[0]}</td>
                                <td className="p-3 font-bold text-emerald-700">{formatCurrency(p.total_amount)}</td>
                                <td className="p-3 font-semibold text-amber-700">{formatCurrency(p.penalty_amount || 0)}</td>
                                <td className="p-3 text-slate-600">#{p.installment_number || 1}</td>
                                <td className="p-3 uppercase text-[11px] text-slate-600">{p.payment_method}</td>
                                <td className="p-3 font-semibold text-slate-900">{formatCurrency(p.remaining_balance)}</td>
                                <td className="p-3 text-slate-500">
                                  <div className="font-mono text-[10px] text-blue-600">{p.receipt_number}</div>
                                  <div className="text-[11px]">{p.remarks || '—'}</div>
                                </td>
                                <td className="p-3 text-right space-x-1">
                                  <button
                                    onClick={() => openEditPayment(p)}
                                    title="Edit Payment"
                                    className="p-1 text-slate-500 hover:text-blue-600 rounded transition cursor-pointer"
                                  >
                                    <HiPencilSquare className="w-4 h-4 inline" />
                                  </button>
                                  <button
                                    onClick={() => handleDeletePayment(p.id)}
                                    title="Delete Payment"
                                    className="p-1 text-slate-500 hover:text-rose-600 rounded transition cursor-pointer"
                                  >
                                    <HiTrash className="w-4 h-4 inline" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Complete Transaction Ledger for this Customer */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Complete Ledger History
                  </h4>
                  <div className="clean-card overflow-hidden">
                    <div className="overflow-x-auto max-h-40 overflow-y-auto">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200">
                          <tr>
                            <th className="p-2.5">Date</th>
                            <th className="p-2.5">Type</th>
                            <th className="p-2.5">Amount</th>
                            <th className="p-2.5">Flow</th>
                            <th className="p-2.5">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedCustomer.transactions?.map((t) => (
                            <tr key={t.id}>
                              <td className="p-2.5 text-slate-600">{t.transaction_date?.split('T')[0]}</td>
                              <td className="p-2.5 capitalize font-medium text-slate-800">{t.transaction_type?.replace('_', ' ')}</td>
                              <td className="p-2.5 font-bold text-slate-900">{formatCurrency(t.amount)}</td>
                              <td className="p-2.5">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                  t.type_flow === 'inflow' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                                }`}>
                                  {t.type_flow}
                                </span>
                              </td>
                              <td className="p-2.5 text-slate-500 truncate max-w-xs">{t.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            </div>
          )}
        </div>
      )}

      {/* Section 5: Payment Collection Modal */}
      {paymentModalOpen && selectedCustomer && currentLoan && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 my-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingPayment ? 'Edit Payment' : 'Collect Loan Payment'}
                </h3>
                <p className="text-[11px] text-slate-500">Record collection with automatic fine breakdown</p>
              </div>
              <button
                onClick={() => setPaymentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
              >
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Installment Summary */}
            <div className="my-3.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Name:</span>
                <span className="font-bold text-slate-900">{selectedCustomer.customer.full_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone Number:</span>
                <span className="font-semibold text-slate-800">{selectedCustomer.customer.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Loan ID:</span>
                <span className="font-mono font-semibold text-blue-600">{currentLoan.loan_code}</span>
              </div>
              <div className="border-t border-slate-200/80 pt-2 flex justify-between">
                <span className="text-slate-500">Installment Amount:</span>
                <span className="font-semibold text-slate-800">{formatCurrency(instDue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Overdue Fine:</span>
                <span className="font-bold text-amber-700">{formatCurrency(fineDue)}</span>
              </div>
              <div className="border-t border-slate-200/80 pt-1.5 flex justify-between text-sm font-bold">
                <span className="text-slate-900">Total Payable Now:</span>
                <span className="text-blue-700">{formatCurrency(totalDueNow)}</span>
              </div>
            </div>

            <form onSubmit={handleSavePayment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={paymentForm.amount_paid}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: e.target.value })}
                  className="w-full border border-blue-400 bg-blue-50/20 rounded-xl px-3 py-2 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600"
                  placeholder="e.g. 1050"
                />
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
                  <span>
                    New Balance: {formatCurrency(Math.max(0, remainingBalance - (Number(paymentForm.amount_paid) || 0)))}
                  </span>
                  {Number(paymentForm.amount_paid) < totalDueNow && Number(paymentForm.amount_paid) > 0 && (
                    <span className="text-amber-600 font-semibold">Partial Payment</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Payment Mode *</label>
                  <select
                    value={paymentForm.payment_mode}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_mode: e.target.value })}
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
                  value={paymentForm.remarks}
                  onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
                  placeholder="Installment payment / reference"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paymentSubmitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                >
                  {paymentSubmitting ? 'Recording...' : 'Collect & Print Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Receipt Modal */}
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

            {/* Printable Receipt Paper Container */}
            <div id="payment-receipt-print" className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-3 font-sans">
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

            {/* Action Buttons */}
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

      {/* Add Additional Loan Modal */}
      {addLoanModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Issue Another Loan</h3>
                <p className="text-xs text-slate-500">For {selectedCustomer.customer.full_name} ({selectedCustomer.customer.phone})</p>
              </div>
              <button onClick={() => setAddLoanModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer">
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAdditionalLoan} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Loan Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newLoanForm.loan_amount}
                    onChange={(e) => setNewLoanForm({ ...newLoanForm, loan_amount: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-semibold focus:outline-none focus:border-blue-600"
                    placeholder="e.g. 25000"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Interest Rate (%) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newLoanForm.interest_rate}
                    onChange={(e) => setNewLoanForm({ ...newLoanForm, interest_rate: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Interest Type *</label>
                  <select
                    value={newLoanForm.interest_type}
                    onChange={(e) => setNewLoanForm({ ...newLoanForm, interest_type: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="daily">Daily</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Duration *</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      required
                      value={newLoanForm.duration_value}
                      onChange={(e) => setNewLoanForm({ ...newLoanForm, duration_value: e.target.value })}
                      className="w-2/3 border border-slate-300 rounded-xl px-2 py-2 text-xs text-slate-900"
                    />
                    <select
                      value={newLoanForm.duration_unit}
                      onChange={(e) => setNewLoanForm({ ...newLoanForm, duration_unit: e.target.value })}
                      className="w-1/3 border border-slate-300 rounded-xl px-1 py-2 text-[11px] text-slate-900 bg-white"
                    >
                      <option value="months">Mo</option>
                      <option value="days">Days</option>
                      <option value="years">Yrs</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={newLoanForm.start_date}
                    onChange={(e) => setNewLoanForm({ ...newLoanForm, start_date: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Frequency *</label>
                  <select
                    value={newLoanForm.payment_type}
                    onChange={(e) => setNewLoanForm({ ...newLoanForm, payment_type: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>

              {/* Fine Settings inside Additional Loan Modal */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-amber-200/80 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <span className="text-amber-600">🛡️</span> Automatic Late Fine Protection
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newLoanForm.fine_enabled}
                      onChange={(e) => setNewLoanForm({ ...newLoanForm, fine_enabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fine Frequency</label>
                    <select
                      value={newLoanForm.fine_frequency}
                      onChange={(e) => setNewLoanForm({ ...newLoanForm, fine_frequency: e.target.value })}
                      disabled={!newLoanForm.fine_enabled}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white disabled:bg-slate-100"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fine Type</label>
                    <select
                      value={newLoanForm.fine_type}
                      onChange={(e) => setNewLoanForm({ ...newLoanForm, fine_type: e.target.value })}
                      disabled={!newLoanForm.fine_enabled}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white disabled:bg-slate-100"
                    >
                      <option value="fixed">Fixed (₹)</option>
                      <option value="percentage">% of Installment</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {newLoanForm.fine_type === 'fixed' ? 'Fine Amount (₹)' : 'Fine Percentage (%)'}
                    </label>
                    {newLoanForm.fine_type === 'fixed' ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={!newLoanForm.fine_enabled}
                        value={newLoanForm.fine_amount}
                        onChange={(e) => setNewLoanForm({ ...newLoanForm, fine_amount: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold disabled:bg-slate-100"
                      />
                    ) : (
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        disabled={!newLoanForm.fine_enabled}
                        value={newLoanForm.fine_percentage}
                        onChange={(e) => setNewLoanForm({ ...newLoanForm, fine_percentage: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold disabled:bg-slate-100"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grace Days</label>
                    <input
                      type="number"
                      min="0"
                      disabled={!newLoanForm.fine_enabled}
                      value={newLoanForm.fine_grace_period_days}
                      onChange={(e) => setNewLoanForm({ ...newLoanForm, fine_grace_period_days: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs disabled:bg-slate-100"
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="p-2 bg-amber-50 rounded-lg text-[11px] text-amber-800">
                  {newLoanForm.fine_enabled ? (
                    <span>
                      If overdue, fine applies at{' '}
                      <strong>
                        {newLoanForm.fine_type === 'fixed' ? `₹${newLoanForm.fine_amount || 0}` : `${newLoanForm.fine_percentage || 0}%`}
                      </strong>{' '}
                      per <strong>{newLoanForm.fine_frequency}</strong> automatically.
                    </span>
                  ) : (
                    <span className="text-slate-500">Late fine disabled for this loan.</span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddLoanModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paymentSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition cursor-pointer"
                >
                  {paymentSubmitting ? 'Creating...' : 'Disburse New Loan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customer Profile & Nominee Modal */}
      {editCustomerModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">Edit Customer &amp; Nominee Details</h3>
              <button onClick={() => setEditCustomerModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <HiXMark className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomerEdit} className="p-5 space-y-4 text-xs overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={editCustomerForm.full_name}
                    onChange={(e) => setEditCustomerForm({ ...editCustomerForm, full_name: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone <span className="text-rose-500">*</span></label>
                  <input
                    type="tel"
                    required
                    value={editCustomerForm.phone}
                    onChange={(e) => setEditCustomerForm({ ...editCustomerForm, phone: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">S/O / D/O / W/O</label>
                  <div className="flex border border-slate-300 rounded-xl overflow-hidden bg-white">
                    <select
                      value={editCustomerForm.relation_type}
                      onChange={(e) => setEditCustomerForm({ ...editCustomerForm, relation_type: e.target.value })}
                      className="px-2.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border-r border-slate-300 focus:outline-none cursor-pointer"
                    >
                      <option value="S/O">S/O</option>
                      <option value="D/O">D/O</option>
                      <option value="W/O">W/O</option>
                    </select>
                    <input
                      type="text"
                      value={editCustomerForm.relation_name}
                      onChange={(e) => setEditCustomerForm({ ...editCustomerForm, relation_name: e.target.value })}
                      placeholder="Father's / Mother's / Husband's name"
                      className="flex-1 px-3 py-2 text-sm text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={editCustomerForm.address}
                    onChange={(e) => setEditCustomerForm({ ...editCustomerForm, address: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Nominee Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nominee Name</label>
                    <input
                      type="text"
                      value={editCustomerForm.nominee_name}
                      onChange={(e) => setEditCustomerForm({ ...editCustomerForm, nominee_name: e.target.value })}
                      placeholder="e.g. Sunita Devi"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={editCustomerForm.nominee_relationship}
                      onChange={(e) => setEditCustomerForm({ ...editCustomerForm, nominee_relationship: e.target.value })}
                      placeholder="e.g. Spouse, Son, Mother"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nominee Phone</label>
                    <input
                      type="tel"
                      value={editCustomerForm.nominee_phone}
                      onChange={(e) => setEditCustomerForm({ ...editCustomerForm, nominee_phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nominee Address</label>
                    <input
                      type="text"
                      value={editCustomerForm.nominee_address}
                      onChange={(e) => setEditCustomerForm({ ...editCustomerForm, nominee_address: e.target.value })}
                      placeholder="Nominee address"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditCustomerModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editCustomerSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition cursor-pointer"
                >
                  {editCustomerSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
