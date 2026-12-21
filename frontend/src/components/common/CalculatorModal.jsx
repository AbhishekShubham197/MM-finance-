import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import api from '../../api/axios';
import { HiArrowPath } from 'react-icons/hi2';

const CalculatorModal = ({ isOpen, onClose }) => {
  const [form, setForm] = useState({
    principal_amount: 100000,
    interest_rate: 1.5,
    interest_frequency: 'monthly',
    interest_calculation_method: 'simple',
    number_of_installments: 12,
    repayment_frequency: 'monthly',
    start_date: new Date().toISOString().split('T')[0],
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const calculate = async () => {
    setLoading(true);
    try {
      const res = await api.post('/calculate-preview', form);
      setResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      calculate();
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: ['principal_amount', 'interest_rate', 'number_of_installments'].includes(name) 
        ? Number(value) 
        : value
    }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Loan EMI & Interest Calculator" maxWidth="max-w-3xl">
      <div className="space-y-6 text-slate-800">
        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Principal Amount (₹)</label>
            <input
              type="number"
              name="principal_amount"
              value={form.principal_amount}
              onChange={handleChange}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-xs focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Interest Rate (%)</label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.05"
                name="interest_rate"
                value={form.interest_rate}
                onChange={handleChange}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-xs focus:border-blue-600 focus:outline-none"
              />
              <select
                name="interest_frequency"
                value={form.interest_frequency}
                onChange={handleChange}
                className="bg-white border border-slate-300 rounded-lg px-2 text-xs text-slate-900"
              >
                <option value="monthly">/ Month</option>
                <option value="yearly">/ Year</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Calculation Method</label>
            <select
              name="interest_calculation_method"
              value={form.interest_calculation_method}
              onChange={handleChange}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="simple">Simple Interest</option>
              <option value="flat">Flat Rate Interest</option>
              <option value="reducing_balance">Reducing Balance (EMI)</option>
              <option value="compound">Compound Interest</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Installments Count</label>
            <input
              type="number"
              name="number_of_installments"
              value={form.number_of_installments}
              onChange={handleChange}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-xs focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Repayment Frequency</label>
            <select
              name="repayment_frequency"
              value={form.repayment_frequency}
              onChange={handleChange}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 text-xs focus:border-blue-600 focus:outline-none"
            >
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
              <option value="daily">Daily</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={calculate}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg text-xs transition"
            >
              <HiArrowPath className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Recalculate
            </button>
          </div>
        </div>

        {/* Results Summary Cards */}
        {result && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] text-slate-500 uppercase font-medium block">Installment Amount</span>
              <span className="text-xl font-bold text-slate-900 mt-1 block">
                ₹{Number(result.installment_amount).toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 capitalize">{form.repayment_frequency} EMI</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] text-slate-500 uppercase font-medium block">Total Interest</span>
              <span className="text-xl font-bold text-blue-700 mt-1 block">
                ₹{Number(result.total_expected_interest).toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500">Rate: {form.interest_rate}%</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] text-slate-500 uppercase font-medium block">Total Payable</span>
              <span className="text-xl font-bold text-emerald-700 mt-1 block">
                ₹{Number(result.total_expected_repayment).toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500">Maturity: {result.maturity_date}</span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default CalculatorModal;
