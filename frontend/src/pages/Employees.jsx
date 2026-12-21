import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { TableRowSkeleton } from '../components/common/Skeleton';
import { useForm } from 'react-hook-form';
import {
  HiPlus,
  HiMagnifyingGlass,
  HiCurrencyRupee,
  HiPencilSquare,
  HiTrash,
  HiBriefcase,
} from 'react-icons/hi2';

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const { register: regSal, handleSubmit: submitSal, reset: resetSal } = useForm();

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/employees?search=${search}`);
      setEmployees(res.data.data || []);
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
    fetchEmployees();
    fetchAccounts();
  }, [search]);

  const handleOpenAdd = () => {
    setSelectedEmp(null);
    reset({
      full_name: '',
      phone: '',
      email: '',
      address: '',
      designation: '',
      department: '',
      salary: 50000,
      payment_frequency: 'monthly',
      assigned_branch: 'Main Branch',
      status: 'active',
    });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      if (selectedEmp) {
        await api.put(`/employees/${selectedEmp.id}`, data);
      } else {
        await api.post('/employees', data);
      }
      setModalOpen(false);
      fetchEmployees();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving employee');
    }
  };

  const handleOpenSalary = (emp) => {
    setSelectedEmp(emp);
    resetSal({
      amount: emp.salary,
      account_id: accounts[0]?.id || '',
      payment_method: 'bank_transfer',
      payment_date: new Date().toISOString().split('T')[0],
      reference_number: '',
      description: `Monthly salary payment for ${emp.full_name} (${emp.designation})`,
    });
    setSalaryModalOpen(true);
  };

  const handleSalarySubmit = async (data) => {
    try {
      await api.post(`/employees/${selectedEmp.id}/pay-salary`, data);
      alert('Salary payment processed and recorded as business expense.');
      setSalaryModalOpen(false);
      fetchEmployees();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to pay salary');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Employee Management</h2>
          <p className="text-xs text-slate-400 mt-0.5">Underwriters, credit officers, recovery team & salary expenses</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-600/20 transition self-start sm:self-auto"
        >
          <HiPlus className="w-4 h-4" />
          Add Employee
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-xl flex items-center justify-between text-xs">
        <div className="relative flex-1 max-w-md">
          <HiMagnifyingGlass className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by employee name, code, designation, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Employees Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Employee ID</th>
                <th className="py-3.5 px-4 font-semibold">Full Name</th>
                <th className="py-3.5 px-4 font-semibold">Designation & Dept</th>
                <th className="py-3.5 px-4 font-semibold">Contact</th>
                <th className="py-3.5 px-4 font-semibold">Salary Terms</th>
                <th className="py-3.5 px-4 font-semibold">Branch</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <TableRowSkeleton cols={8} rows={6} />
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">No employees registered.</td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">{emp.employee_code}</td>
                    <td className="py-3 px-4 font-semibold text-white">{emp.full_name}</td>
                    <td className="py-3 px-4">
                      <div className="text-slate-200 font-medium">{emp.designation}</div>
                      <div className="text-[10px] text-slate-500">{emp.department}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-300">{emp.phone}</div>
                      <div className="text-[10px] text-slate-500">{emp.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-emerald-400">₹{Number(emp.salary || 0).toLocaleString()}</span>
                      <span className="text-[10px] text-slate-400 block capitalize">/{emp.payment_frequency}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{emp.assigned_branch}</td>
                    <td className="py-3 px-4"><Badge status={emp.status} /></td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenSalary(emp)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition font-medium"
                          title="Pay Salary"
                        >
                          <HiCurrencyRupee className="w-3.5 h-3.5" />
                          Pay Salary
                        </button>
                        <button
                          onClick={() => {
                            setSelectedEmp(emp);
                            reset(emp);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                        >
                          <HiPencilSquare className="w-4 h-4" />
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
        title={selectedEmp ? `Edit Employee: ${selectedEmp.employee_code}` : 'Register New Employee'}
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
              <label className="block text-slate-400 mb-1">Designation</label>
              <input
                type="text"
                {...register('designation')}
                placeholder="e.g. Underwriter"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Department</label>
              <input
                type="text"
                {...register('department')}
                placeholder="e.g. Credit & Risk"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Monthly Salary (₹) *</label>
              <input
                type="number"
                {...register('salary', { required: true })}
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
              Save Employee
            </button>
          </div>
        </form>
      </Modal>

      {/* Salary Payment Modal */}
      {salaryModalOpen && selectedEmp && (
        <Modal
          isOpen={salaryModalOpen}
          onClose={() => setSalaryModalOpen(false)}
          title={`Process Salary: ${selectedEmp.full_name}`}
        >
          <form onSubmit={submitSal(handleSalarySubmit)} className="space-y-4 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block">Designation / Role:</span>
              <span className="text-sm font-bold text-white">{selectedEmp.designation} ({selectedEmp.department})</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Salary Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  {...regSal('amount', { required: true })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Disbursed From Account *</label>
                <select
                  {...regSal('account_id', { required: true })}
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
                  {...regSal('payment_method')}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="bank_transfer">Direct Bank Transfer</option>
                  <option value="upi">UPI Transfer</option>
                  <option value="cheque">Cheque</option>
                  <option value="cash">Cash in Hand</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Payment Date</label>
                <input
                  type="date"
                  {...regSal('payment_date', { required: true })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Transaction Reference / UTR</label>
              <input
                type="text"
                {...regSal('reference_number')}
                placeholder="Bank UTR Number"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setSalaryModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg"
              >
                Disburse & Record Salary
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Employees;
