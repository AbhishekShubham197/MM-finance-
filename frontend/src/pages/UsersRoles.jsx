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
  HiKey,
  HiShieldCheck,
  HiPencilSquare,
  HiTrash,
} from 'react-icons/hi2';

const MODULES = [
  'dashboard',
  'clients',
  'customers',
  'associates',
  'employees',
  'funds',
  'loans_given',
  'repayments',
  'loans_taken',
  'expenses',
  'transactions',
  'accounts',
  'reports',
  'profit_loss',
  'users',
];

const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'];

const UsersRoles = () => {
  const confirm = useConfirm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [permModalOpen, setPermModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [customPerms, setCustomPerms] = useState({});

  const { register, handleSubmit, reset } = useForm();

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/users?search=${search}`);
      setUsers(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search]);

  const handleOpenAdd = () => {
    setSelectedUser(null);
    reset({
      name: '',
      email: '',
      password: '',
      phone: '',
      role: 'employee',
      status: 'active',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (u) => {
    setSelectedUser(u);
    reset({
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: u.role,
      status: u.status,
    });
    setModalOpen(true);
  };

  const onSubmit = async (formData) => {
    try {
      if (selectedUser) {
        await api.put(`/users/${selectedUser.id}`, formData);
      } else {
        await api.post('/users', formData);
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving user');
    }
  };

  const handleOpenPermissions = (u) => {
    setSelectedUser(u);
    setCustomPerms(u.custom_permissions || {});
    setPermModalOpen(true);
  };

  const togglePermission = (mod, act) => {
    setCustomPerms((prev) => {
      const currentMod = prev[mod] || {};
      const newVal = !currentMod[act];
      return {
        ...prev,
        [mod]: {
          ...currentMod,
          [act]: newVal,
        },
      };
    });
  };

  const savePermissions = async () => {
    try {
      await api.put(`/users/${selectedUser.id}`, {
        custom_permissions: customPerms,
      });
      setPermModalOpen(false);
      fetchUsers();
      alert('Custom granular permissions saved.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save permissions');
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: 'Delete User Account?',
      message: 'Are you sure you want to delete this user login account? They will immediately lose system access.',
      confirmText: 'Delete User',
      variant: 'danger',
    });
    if (ok) {
      try {
        await api.delete(`/users/${id}`);
        fetchUsers();
      } catch (err) {
        alert(err.response?.data?.message || 'Cannot delete user');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">User Account & Access Control (RBAC)</h2>
          <p className="text-xs text-slate-400 mt-0.5">Manage portal user logins, roles, and fine-grained module-action permissions</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Create User Login
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by user name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">User</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Linked Entity</th>
                <th className="py-3.5 px-4 font-semibold">Last Login</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={6} rows={6} />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">No users found.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-white block">{u.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{u.email}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 capitalize">
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {u.customer && `Customer: ${u.customer.full_name}`}
                      {u.associate && `Associate: ${u.associate.full_name}`}
                      {u.employee && `Employee: ${u.employee.full_name}`}
                      {u.client && `Client: ${u.client.full_name}`}
                      {!u.customer && !u.associate && !u.employee && !u.client && 'System Operator'}
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono">
                      {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge status={u.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenPermissions(u)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] transition"
                          title="Granular Permissions Matrix"
                        >
                          <HiShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          Perms
                        </button>
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                        >
                          <HiPencilSquare className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(u.id)}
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
        title={selectedUser ? `Edit User: ${selectedUser.name}` : 'Create New User Login'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">User Full Name *</label>
            <input
              type="text"
              {...register('name', { required: true })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Email Address *</label>
            <input
              type="email"
              {...register('email', { required: true })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">
              Password {selectedUser ? '(Leave blank to retain current)' : '*'}
            </label>
            <input
              type="password"
              {...register('password', { required: !selectedUser })}
              placeholder="••••••••"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Assigned Role *</label>
            <select
              {...register('role', { required: true })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white capitalize"
            >
              <option value="super_admin">Super Admin / Business Owner (Full Control)</option>
              <option value="manager">Manager (Loans & Customers)</option>
              <option value="accountant">Accountant (Ledgers & P&L)</option>
              <option value="associate">Associate (Commissions & Originations)</option>
              <option value="employee">Employee (Operational Field Entry)</option>
              <option value="customer">Customer (Self-service Portal)</option>
              <option value="client">Client (Self-service Portal)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Account Status</label>
            <select
              {...register('status')}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="blocked">Blocked</option>
            </select>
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
              Save User
            </button>
          </div>
        </form>
      </Modal>

      {/* Granular Module & Action Permissions Matrix Modal */}
      {permModalOpen && selectedUser && (
        <Modal
          isOpen={permModalOpen}
          onClose={() => setPermModalOpen(false)}
          title={`Fine-Grained Permissions Matrix: ${selectedUser.name} (${selectedUser.role})`}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-4 text-xs text-slate-300">
            <p className="text-slate-400">
              Configure fine-grained module and action overrides for this specific user. Checkboxes override default role rules.
            </p>

            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60 max-h-96 overflow-y-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-800/90 text-slate-300 border-b border-slate-800 sticky top-0">
                  <tr>
                    <th className="p-2.5 font-semibold">Module</th>
                    {ACTIONS.map((act) => (
                      <th key={act} className="p-2.5 text-center font-semibold capitalize">{act}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {MODULES.map((mod) => (
                    <tr key={mod} className="hover:bg-slate-800/30">
                      <td className="p-2.5 capitalize font-medium text-white">{mod.replace('_', ' ')}</td>
                      {ACTIONS.map((act) => {
                        const checked = Boolean(customPerms[mod]?.[act]);
                        return (
                          <td key={act} className="p-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(mod, act)}
                              className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0 cursor-pointer"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setPermModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePermissions}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg"
              >
                Save Permissions Matrix
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default UsersRoles;
