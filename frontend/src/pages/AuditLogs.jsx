import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { HiMagnifyingGlass, HiClipboardDocumentList } from 'react-icons/hi2';
import { TableRowSkeleton } from '../components/common/Skeleton';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      let url = `/audit-logs?search=${search}`;
      if (moduleFilter) url += `&module=${moduleFilter}`;
      const res = await api.get(url);
      setLogs(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [search, moduleFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">System Audit Logs</h2>
          <p className="text-xs text-slate-400 mt-0.5">Comprehensive chronological security and operational activity log</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs gap-3">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by action, user name, record ID, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-slate-300 focus:outline-none capitalize"
        >
          <option value="">All Modules</option>
          <option value="loans_given">Loans Given</option>
          <option value="repayments">Repayments</option>
          <option value="customers">Customers</option>
          <option value="clients">Clients</option>
          <option value="associates">Associates</option>
          <option value="employees">Employees</option>
          <option value="expenses">Expenses</option>
          <option value="transactions">Transactions</option>
          <option value="accounts">Accounts</option>
          <option value="auth">Authentication</option>
        </select>
      </div>

      {/* Audit Logs Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Timestamp</th>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Module</th>
                <th className="py-3 px-4 font-semibold">Action</th>
                <th className="py-3 px-4 font-semibold">Record ID</th>
                <th className="py-3 px-4 font-semibold">Narrative / Description</th>
                <th className="py-3 px-4 font-semibold">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={7} rows={6} />
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500">No audit logs found.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-2.5 px-4 font-mono text-slate-400">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-white">
                      {log.user_name || 'System'}
                    </td>
                    <td className="py-2.5 px-4 capitalize font-mono text-indigo-400">
                      {log.module?.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-400">
                      {log.record_id || '-'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 max-w-sm truncate" title={log.description}>
                      {log.description}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                      {log.ip_address || '127.0.0.1'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;
