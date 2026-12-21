import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import {
  HiXMark,
  HiShieldCheck,
  HiCheckCircle,
  HiExclamationCircle,
  HiCog6Tooth,
} from 'react-icons/hi2';

const FineSettingsModal = ({ isOpen, onClose }) => {
  const [settings, setSettings] = useState({
    fine_enabled: true,
    fine_frequency: 'daily',
    fine_amount: 10,
    fine_grace_period_days: 0,
    max_fine_limit: 0,
    fine_type: 'fixed',
    fine_percentage: 1,
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchSettings();
    }
  }, [isOpen]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/settings/fine');
      if (res.data) {
        setSettings({
          fine_enabled: Boolean(res.data.fine_enabled),
          fine_frequency: res.data.fine_frequency || 'daily',
          fine_amount: Number(res.data.fine_amount) || 10,
          fine_grace_period_days: Number(res.data.fine_grace_period_days) || 0,
          max_fine_limit: Number(res.data.max_fine_limit) || 0,
          fine_type: res.data.fine_type || 'fixed',
          fine_percentage: Number(res.data.fine_percentage) || 1,
        });
      }
    } catch (err) {
      setError('Failed to load fine settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      await api.post('/settings/fine', settings);
      setSuccess('Fine settings updated and applied across all active loans!');
      setTimeout(() => {
        setSuccess('');
        onClose();
      }, 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update fine settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 my-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <HiShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Fine Management Settings</h3>
              <p className="text-[11px] text-slate-500">Configure late payment penalties & automatic rules</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <HiXMark className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
            <HiExclamationCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
            <HiCheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs">Loading fine settings...</div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 mt-4 text-xs">
            {/* Enable / Disable Fine */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Enable Automatic Late Fine</span>
                <span className="text-[11px] text-slate-500">
                  Automatically calculate and apply fine when installment is overdue
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.fine_enabled}
                  onChange={(e) => setSettings({ ...settings, fine_enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Fine Frequency */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fine Frequency *</label>
              <select
                value={settings.fine_frequency}
                onChange={(e) => setSettings({ ...settings, fine_frequency: e.target.value })}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
              >
                <option value="daily">Daily Fine (Calculated per overdue day)</option>
                <option value="weekly">Weekly Fine (Calculated per overdue week)</option>
                <option value="monthly">Monthly Fine (Calculated per overdue month)</option>
                <option value="yearly">Yearly Fine (Calculated per overdue year)</option>
              </select>
            </div>

            {/* Fine Calculation Type */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fine Type *</label>
                <select
                  value={settings.fine_type}
                  onChange={(e) => setSettings({ ...settings, fine_type: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
                >
                  <option value="fixed">Fixed Amount (₹)</option>
                  <option value="percentage">% of Installment Amount</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {settings.fine_type === 'fixed' ? 'Fine Amount (₹) *' : 'Fine Percentage (%) *'}
                </label>
                {settings.fine_type === 'fixed' ? (
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={settings.fine_amount}
                    onChange={(e) => setSettings({ ...settings, fine_amount: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-semibold"
                    placeholder="e.g. 10"
                  />
                ) : (
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={settings.fine_percentage}
                    onChange={(e) => setSettings({ ...settings, fine_percentage: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-semibold"
                    placeholder="e.g. 2"
                  />
                )}
              </div>
            </div>

            {/* Grace Period & Max Fine Limit */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Grace Period (Days) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={settings.fine_grace_period_days}
                  onChange={(e) => setSettings({ ...settings, fine_grace_period_days: Number(e.target.value) })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  placeholder="0 (no grace)"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">Days before fine calculation starts</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Maximum Fine Limit (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={settings.max_fine_limit}
                  onChange={(e) => setSettings({ ...settings, max_fine_limit: Number(e.target.value) })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  placeholder="0 (unlimited)"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">0 means no cap on total fine</p>
              </div>
            </div>

            {/* Example Preview Card */}
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-amber-900 text-[11px] space-y-1">
              <span className="font-bold block">Current Rule Preview:</span>
              <p>
                {settings.fine_enabled ? (
                  <>
                    Overdue installments will incur a fine of{' '}
                    <span className="font-bold">
                      {settings.fine_type === 'fixed'
                        ? `₹${settings.fine_amount}`
                        : `${settings.fine_percentage}%`}
                    </span>{' '}
                    per <span className="font-bold">{settings.fine_frequency}</span> period
                    {settings.fine_grace_period_days > 0 && ` after ${settings.fine_grace_period_days} grace days`}.
                    {settings.max_fine_limit > 0 && ` Capped at ₹${settings.max_fine_limit} per installment.`}
                  </>
                ) : (
                  <span className="text-slate-600 font-semibold">Automatic late fine is currently disabled.</span>
                )}
              </p>
            </div>

            {/* Action buttons */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <HiCog6Tooth className="w-4 h-4" />
                <span>{saving ? 'Applying Settings...' : 'Save & Recalculate Fines'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default FineSettingsModal;