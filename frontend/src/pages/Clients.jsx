import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { ListSkeleton } from '../components/common/Skeleton';
import { useConfirm } from '../context/ConfirmContext';
import {
  HiMagnifyingGlass,
  HiBuildingOffice2,
  HiEye,
  HiTrash,
  HiPhone,
  HiBanknotes,
  HiUsers,
  HiClock,
  HiCheckBadge,
  HiExclamationTriangle,
  HiCalendarDays,
} from 'react-icons/hi2';

const Clients = () => {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [stats, setStats] = useState({
    total_fd_clients: 0,
    total_normal_clients: 0,
    total_rd_clients: 0,
    total_daily_deposit_clients: 0,
    total_fd_amount: 0,
    total_rd_amount: 0,
    total_daily_deposit_amount: 0,
    total_normal_amount: 0,
    total_interest_payable: 0,
    total_active_clients: 0,
    total_matured_deposits: 0,
    total_pending_payments: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [clientTypeFilter, setClientTypeFilter] = useState(''); // '' | 'fixed_deposit' | 'normal_interest'
  const [statusFilter, setStatusFilter] = useState(''); // '' | 'active' | 'completed' | 'overdue' | 'matured'

  const fetchClients = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (clientTypeFilter) params.client_type = clientTypeFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/clients', { params });
      setClients(res.data.data || []);
      if (res.data.dashboard_stats) {
        setStats(res.data.dashboard_stats);
      }
    } catch (err) {
      console.error('Failed to fetch clients', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [clientTypeFilter, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchClients();
  };

  const handleDeleteClient = async (clientId, name) => {
    const ok = await confirm({
      title: 'Delete Client?',
      message: `Are you sure you want to delete client "${name}" and all associated records? This action cannot be undone.`,
      confirmText: 'Delete Client',
      variant: 'danger',
    });
    if (!ok) {
      return;
    }
    try {
      await api.delete(`/clients/${clientId}`);
      fetchClients();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete client');
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      matured: 'bg-amber-50 text-amber-700 border-amber-200',
      overdue: 'bg-rose-50 text-rose-700 border-rose-200',
      completed: 'bg-blue-50 text-blue-700 border-blue-200',
      closed: 'bg-slate-100 text-slate-600 border-slate-200',
    };
    const cls = styles[status] || styles.active;
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${cls}`}>
        {status}
      </span>
    );
  };

  const summaryCards = [
    {
      label: 'Total Fixed Deposit Clients',
      value: stats.total_fd_clients,
      icon: HiUsers,
      color: 'text-indigo-600 bg-indigo-50',
      isCurrency: false,
    },
    {
      label: 'Total Normal Interest Clients',
      value: stats.total_normal_clients,
      icon: HiUsers,
      color: 'text-emerald-600 bg-emerald-50',
      isCurrency: false,
    },
    {
      label: 'Total Fixed Deposit Amount',
      value: stats.total_fd_amount,
      icon: HiBanknotes,
      color: 'text-indigo-700 bg-indigo-50',
      isCurrency: true,
    },
    {
      label: 'Recurring Deposit (RD)',
      value: stats.total_rd_amount,
      icon: HiCalendarDays,
      color: 'text-purple-700 bg-purple-50',
      isCurrency: true,
    },
    {
      label: 'Daily Deposit Accumulated',
      value: stats.total_daily_deposit_amount,
      icon: HiBanknotes,
      color: 'text-cyan-700 bg-cyan-50',
      isCurrency: true,
    },
    {
      label: 'Total Normal Client Amount',
      value: stats.total_normal_amount,
      icon: HiBanknotes,
      color: 'text-emerald-700 bg-emerald-50',
      isCurrency: true,
    },
    {
      label: 'Total Interest Payable',
      value: stats.total_interest_payable,
      icon: HiClock,
      color: 'text-amber-700 bg-amber-50',
      isCurrency: true,
    },
    {
      label: 'Total Active Clients',
      value: stats.total_active_clients,
      icon: HiCheckBadge,
      color: 'text-blue-700 bg-blue-50',
      isCurrency: false,
    },
    {
      label: 'Total Matured Deposits',
      value: stats.total_matured_deposits,
      icon: HiCalendarDays,
      color: 'text-purple-700 bg-purple-50',
      isCurrency: false,
    },
    {
      label: 'Total Pending Payments',
      value: stats.total_pending_payments,
      icon: HiExclamationTriangle,
      color: 'text-rose-700 bg-rose-50',
      isCurrency: false,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Client Dashboard &amp; Directory</h2>
          <p className="text-xs text-slate-500">
            Manage Fixed Deposit Clients &amp; Normal Interest Clients separately with live transaction tracking
          </p>
        </div>
        <Link
          to="/create-client"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition self-start sm:self-auto"
        >
          <HiBuildingOffice2 className="w-4 h-4" />
          <span>+ Create Client</span>
        </Link>
      </div>

      {/* 8 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="clean-card p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 truncate">{card.label}</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {card.isCurrency ? formatCurrency(card.value) : card.value}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Type Tabs + Search & Status Filters */}
      <div className="clean-card p-3 sm:p-4 space-y-3">
        {/* Quick Type Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'All Clients', value: '' },
            { label: 'Fixed Deposit', value: 'fixed_deposit' },
            { label: 'Daily Deposit (FD Plan)', value: 'daily_deposit' },
            { label: 'Recurring Deposit (RD)', value: 'recurring_deposit' },
            { label: 'Normal Interest', value: 'normal_interest' },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setClientTypeFilter(tab.value)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                clientTypeFilter === tab.value
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by client name or phone number..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-600 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="matured">Matured</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {/* Clients Table */}
      <div className="clean-card overflow-hidden">
        {loading ? (
          <ListSkeleton rows={6} />
        ) : clients.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">No clients found</p>
            <p className="text-xs text-slate-500">Create a Fixed Deposit or Normal Interest client to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Deposited / Given</th>
                  <th className="py-3 px-4">Interest Rate</th>
                  <th className="py-3 px-4">Remaining Payable</th>
                  <th className="py-3 px-4">Maturity / Next Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {client.profile_photo_url ? (
                          <img
                            src={client.profile_photo_url}
                            alt={client.full_name}
                            loading="lazy"
                            onClick={() => navigate(`/clients/${client.id}`)}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0 cursor-pointer"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {client.full_name?.[0]}
                          </div>
                        )}
                        <div>
                          <button
                            type="button"
                            onClick={() => navigate(`/clients/${client.id}`)}
                            className="font-semibold text-slate-900 hover:text-indigo-600 text-left cursor-pointer"
                          >
                            {client.full_name}
                          </button>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono">{client.client_code}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5">
                              <HiPhone className="w-3 h-3" /> {client.phone}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {client.client_type === 'fixed_deposit' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Fixed Deposit
                        </span>
                      ) : client.client_type === 'recurring_deposit' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                          Recurring Deposit (RD)
                        </span>
                      ) : client.client_type === 'daily_deposit' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
                          Daily Deposit
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Normal Interest
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {formatCurrency(client.total_received)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{client.interest_rate_display || '—'}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {formatCurrency(client.remaining_amount)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{client.next_due_date || '—'}</td>
                    <td className="py-3 px-4">{getStatusBadge(client.calculated_status)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/clients/${client.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] transition cursor-pointer"
                        >
                          <HiEye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(client.id, client.full_name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete Client"
                        >
                          <HiTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Clients;
