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
  HiBanknotes,
  HiPencilSquare,
  HiTrash,
  HiUserGroup,
} from 'react-icons/hi2';

const Associates = () => {
  const confirm = useConfirm();
  const [associates, setAssociates] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [selectedAssociate, setSelectedAssociate] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const { register: regPayout, handleSubmit: submitPayout, reset: resetPayout } = useForm();

  const fetchAssociates = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/associates?search=${search}`);
      setAssociates(res.data.data || []);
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
    fetchAssociates();
    fetchAccounts();
  }, [search]);

  const handleOpenAdd = () => {
    setSelectedAssociate(null);
    reset({
      full_name: '',
      phone: '',
      email: '',
      address: '',
      joining_date: new Date().toISOString().split('T')[0],
      commission_type: 'percentage_principal',
      commission_rate: 1.5,
      status: 'active',
      notes: '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (formData) => {
    try {
      if (selectedAssociate) {
        await api.put(`/associates/${selectedAssociate.id}`, formData);
      } else {
        await api.post('/associates', formData);
      }
      setModalOpen(false);
      fetchAssociates();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving associate');
    }
  };

  const handleOpenPayout = (assoc) => {
    setSelectedAssociate(assoc);
    resetPayout({
      amount: assoc.commission_outstanding > 0 ? assoc.commission_outstanding : '',
      account_id: accounts[0]?.id || '',
      payment_method: 'bank_transfer',
      payment_date: new Date().toISOString().split('T')[0],
      reference_number: '',
      description: `Commission settlement for ${assoc.full_name}`,
    });
    setPayoutModalOpen(true);
  };

  const handlePayoutSubmit = async (data) => {
    try {
      await api.post(`/associates/${selectedAssociate.id}/pay-commission`, data);
      alert('Commission payout recorded and debited successfully.');
      setPayoutModalOpen(false);
      fetchAssociates();
    } catch (err) {
      alert(err.response?.data?.message || 'Payout failed');
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: 'Delete Associate?',
      message: 'Are you sure you want to delete this associate? This action cannot be undone.',
      confirmText: 'Delete Associate',
      variant: 'danger',
    });
    if (ok) {
      try {
        await api.delete(`/associates/${id}`);
        fetchAssociates();
      } catch (err) {
        alert(err.response?.data?.message || 'Cannot delete associate');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Associate Management</h2>
          <p className="text-xs text-slate-400 mt-0.5">Loan brokers, commission calculation rules and payout ledgers</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Add Associate
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by associate name, code, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Associates Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Associate ID</th>
                <th className="py-3.5 px-4 font-semibold">Full Name</th>
                <th className="py-3.5 px-4 font-semibold">Commission Rule</th>
                <th className="py-3.5 px-4 font-semibold">Total Payable</th>
                <th className="py-3.5 px-4 font-semibold">Total Paid</th>
                <th className="py-3.5 px-4 font-semibold">Outstanding Due</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={8} rows={6} />
              ) : associates.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">No associates found.</td>
                </tr>
              ) : (
                associates.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">{a.associate_code}</td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {a.full_name}
                      <span className="block text-[10px] text-slate-400 font-normal">{a.phone} • {a.email}</span>
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-300">
                      <span className="font-medium text-indigo-400">{a.commission_rate}%</span> ({a.commission_type?.replace('_', ' ')})
                    </td>
                    <td className="py-3 px-4 font-mono">₹{Number(a.commission_payable || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-emerald-400">₹{Number(a.commission_paid || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      ₹{Number(a.commission_outstanding || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={a.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenPayout(a)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition font-medium"
                          title="Pay Commission"
                        >
                          <HiBanknotes className="w-3.5 h-3.5" />
                          Pay
                        </button>
                        <button
                          onClick={() => {
                            setSelectedAssociate(a);
                            reset(a);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                        >
                          <HiPencilSquare className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <HiTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={selectedAssociate ? `Edit Associate: ${selectedAssociate.associate_code}` : 'Register New Associate'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Full Name *</label>
              <input
                type="text"
                {...register('full_name', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Commission Type</label>
              <select
                {...register('commission_type')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              >
                <option value="percentage_principal">% of Principal Originated</option>
                <option value="percentage_interest">% of Interest Collected</option>
                <option value="fixed">Fixed Flat Amount</option>
                <option value="custom">Custom Rule</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Commission Rate (% or Flat)</label>
              <input
                type="number"
                step="0.1"
                {...register('commission_rate', { required: true })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Phone Number</label>
              <input
                type="text"
                {...register('phone')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Email Address</label>
              <input
                type="email"
                {...register('email')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Joining Date</label>
              <input
                type="date"
                {...register('joining_date')}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Address & Details</label>
            <textarea
              {...register('address')}
              rows="2"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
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
              Save Associate
            </button>
          </div>
        </form>
      </Modal>

      {/* Commission Payout Modal */}
      {payoutModalOpen && selectedAssociate && (
        <Modal
          isOpen={payoutModalOpen}
          onClose={() => setPayoutModalOpen(false)}
          title={`Pay Commission to ${selectedAssociate.full_name}`}
        >
          <form onSubmit={submitPayout(handlePayoutSubmit)} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center">
              <div>
                <span className="text-slate-400 block">Total Outstanding Commission:</span>
                <span className="text-lg font-bold text-amber-400 font-mono">
                  ₹{Number(selectedAssociate.commission_outstanding || 0).toLocaleString()}
                </span>
              </div>
              <span className="text-xs text-slate-500">Rate: {selectedAssociate.commission_rate}%</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Payout Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  {...regPayout('amount', { required: true, min: 1 })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Disburse From Account *</label>
                <select
                  {...regPayout('account_id', { required: true })}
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
                  {...regPayout('payment_method')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="bank_transfer">Bank Transfer (NEFT/RTGS)</option>
                  <option value="upi">UPI / Instant</option>
                  <option value="cheque">Cheque</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Payment Date</label>
                <input
                  type="date"
                  {...regPayout('payment_date', { required: true })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Reference / UTR Number</label>
              <input
                type="text"
                {...regPayout('reference_number')}
                placeholder="UTR / Bank reference"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setPayoutModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg"
              >
                Confirm Commission Payout
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Associates;
