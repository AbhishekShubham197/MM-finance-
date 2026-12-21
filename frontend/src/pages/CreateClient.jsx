import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { PhotoFormUploader } from '../components/common/PhotoSection';
import {
  HiBuildingOffice2,
  HiCalculator,
  HiCheckCircle,
  HiExclamationCircle,
  HiArrowLeft,
  HiPaperClip,
  HiBanknotes,
  HiCalendarDays,
} from 'react-icons/hi2';

const CreateClient = () => {
  const navigate = useNavigate();

  // 1. Required Client Type Selection
  const [clientType, setClientType] = useState('fixed_deposit'); // 'fixed_deposit' | 'normal_interest'

  // Shared Personal Details
  const [fullName, setFullName] = useState('');
  const [relationType, setRelationType] = useState('S/O'); // S/O | D/O | W/O
  const [relationName, setRelationName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [idProofFile, setIdProofFile] = useState(null);
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [additionalPhotoFiles, setAdditionalPhotoFiles] = useState([]);
  const [notes, setNotes] = useState('');

  // 2B. Recurring Deposit (RD) Fields
  const [rdDepositAmount, setRdDepositAmount] = useState('');
  const [rdFrequency, setRdFrequency] = useState('monthly');
  const [rdInterestRate, setRdInterestRate] = useState('10');
  const [rdCalcType, setRdCalcType] = useState('yearly');
  const [rdStartDate, setRdStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [rdMaturityDate, setRdMaturityDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().split('T')[0];
  });
  const [rdInitialDeposit, setRdInitialDeposit] = useState('');

  // 2C. Daily Deposit (Target-based Fixed Deposit) Fields
  const [ddTargetAmount, setDdTargetAmount] = useState('');
  const [ddInterestRate, setDdInterestRate] = useState('10');
  const [ddStartDate, setDdStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [ddInitialDeposit, setDdInitialDeposit] = useState('');

  // 2. Fixed Deposit Client Fields
  const [depositAmount, setDepositAmount] = useState('');
  const [fdInterestRate, setFdInterestRate] = useState('12');
  const [fdCalcType, setFdCalcType] = useState('yearly'); // monthly | yearly
  const [fdStartDate, setFdStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [fdDurationValue, setFdDurationValue] = useState('12');
  const [fdDurationUnit, setFdDurationUnit] = useState('months'); // days | months | years
  const [fdPayoutType, setFdPayoutType] = useState('at_maturity'); // monthly | quarterly | yearly | at_maturity

  // 3. Normal Interest Client Fields
  const [amountGiven, setAmountGiven] = useState('');
  const [niInterestRate, setNiInterestRate] = useState('2');
  const [niCalcType, setNiCalcType] = useState('monthly'); // monthly | yearly | daily
  const [niDateGiven, setNiDateGiven] = useState(new Date().toISOString().split('T')[0]);
  const [niDurationValue, setNiDurationValue] = useState('');
  const [niDurationUnit, setNiDurationUnit] = useState('months');
  const [niExpectedReturnDate, setNiExpectedReturnDate] = useState('');
  const [niFrequency, setNiFrequency] = useState('monthly'); // daily | weekly | monthly | quarterly | yearly | custom
  const [niPrincipalReturnAmount, setNiPrincipalReturnAmount] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Auto-calculations for Fixed Deposit
  const fdSummary = useMemo(() => {
    const amount = Number(depositAmount) || 0;
    const rate = Number(fdInterestRate) || 0;
    const dur = Math.max(1, Number(fdDurationValue) || 1);

    let maturityDateStr = '—';
    if (fdStartDate) {
      const d = new Date(fdStartDate);
      if (fdDurationUnit === 'days') d.setDate(d.getDate() + dur);
      else if (fdDurationUnit === 'years') d.setFullYear(d.getFullYear() + dur);
      else d.setMonth(d.getMonth() + dur);
      maturityDateStr = d.toISOString().split('T')[0];
    }

    if (amount <= 0) {
      return {
        depositAmount: 0,
        totalInterest: 0,
        totalMaturity: 0,
        maturityDate: maturityDateStr,
      };
    }

    let totalInterest = 0;
    if (fdCalcType === 'monthly') {
      const months = fdDurationUnit === 'days' ? dur / 30 : fdDurationUnit === 'years' ? dur * 12 : dur;
      totalInterest = amount * (rate / 100) * months;
    } else {
      const years = fdDurationUnit === 'days' ? dur / 365 : fdDurationUnit === 'months' ? dur / 12 : dur;
      totalInterest = amount * (rate / 100) * years;
    }

    return {
      depositAmount: amount,
      totalInterest: Math.round(totalInterest * 100) / 100,
      totalMaturity: Math.round((amount + totalInterest) * 100) / 100,
      maturityDate: maturityDateStr,
    };
  }, [depositAmount, fdInterestRate, fdCalcType, fdStartDate, fdDurationValue, fdDurationUnit]);

  // Auto-calculations for Normal Interest
  const niSummary = useMemo(() => {
    const principal = Number(amountGiven) || 0;
    const rate = Number(niInterestRate) || 0;
    const dur = Number(niDurationValue) || 1;

    if (principal <= 0) {
      return {
        principal: 0,
        estimatedInterest: 0,
        totalPayable: 0,
      };
    }

    let interest = 0;
    if (niCalcType === 'monthly') {
      const months = niDurationUnit === 'days' ? dur / 30 : niDurationUnit === 'years' ? dur * 12 : dur;
      interest = principal * (rate / 100) * months;
    } else if (niCalcType === 'daily') {
      const days = niDurationUnit === 'months' ? dur * 30 : niDurationUnit === 'years' ? dur * 365 : dur;
      interest = principal * (rate / 100) * days;
    } else {
      const years = niDurationUnit === 'days' ? dur / 365 : niDurationUnit === 'months' ? dur / 12 : dur;
      interest = principal * (rate / 100) * years;
    }

    return {
      principal,
      estimatedInterest: Math.round(interest * 100) / 100,
      totalPayable: Math.round((principal + interest) * 100) / 100,
    };
  }, [amountGiven, niInterestRate, niCalcType, niDurationValue, niDurationUnit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim() || !phone.trim()) {
      setError('Client Name and Phone Number are required.');
      return;
    }

    const formData = new FormData();
    formData.append('client_type', clientType);
    formData.append('full_name', fullName.trim());
    if (relationName.trim()) {
      if (relationType === 'S/O') formData.append('son_of', relationName.trim());
      else if (relationType === 'D/O') formData.append('daughter_of', relationName.trim());
      else if (relationType === 'W/O') formData.append('wife_of', relationName.trim());
    }
    formData.append('phone', phone.trim());
    if (address.trim()) formData.append('address', address.trim());
    if (idProofFile) formData.append('id_proof', idProofFile);
    if (profilePhotoFile) formData.append('profile_photo', profilePhotoFile);
    additionalPhotoFiles.forEach((f) => formData.append('photos[]', f));
    if (notes.trim()) formData.append('notes', notes.trim());

    if (clientType === 'fixed_deposit') {
      if (!depositAmount || Number(depositAmount) <= 0) {
        setError('Please enter a valid Deposit Amount.');
        return;
      }
      formData.append('deposit_amount', depositAmount);
      formData.append('interest_rate', fdInterestRate || 0);
      formData.append('interest_calculation_type', fdCalcType);
      formData.append('deposit_start_date', fdStartDate);
      formData.append('duration_value', fdDurationValue || 1);
      formData.append('duration_unit', fdDurationUnit);
      formData.append('interest_payout_type', fdPayoutType);
    } else if (clientType === 'recurring_deposit') {
      if (!rdDepositAmount || Number(rdDepositAmount) <= 0) {
        setError('Please enter a valid RD Deposit Amount.');
        return;
      }
      formData.append('deposit_amount', rdDepositAmount);
      formData.append('deposit_frequency', rdFrequency);
      formData.append('interest_rate', rdInterestRate || 0);
      formData.append('interest_calculation_type', rdCalcType);
      formData.append('start_date', rdStartDate);
      formData.append('maturity_date', rdMaturityDate);
      if (rdInitialDeposit !== '') formData.append('initial_deposit', rdInitialDeposit);
    } else if (clientType === 'daily_deposit') {
      if (!ddTargetAmount || Number(ddTargetAmount) <= 0) {
        setError('Please enter a valid Target Deposit Amount.');
        return;
      }
      formData.append('target_amount', ddTargetAmount);
      formData.append('interest_rate', ddInterestRate || 0);
      formData.append('start_date', ddStartDate);
      if (ddInitialDeposit !== '') formData.append('initial_deposit', ddInitialDeposit);
    } else {
      if (!amountGiven || Number(amountGiven) <= 0) {
        setError('Please enter a valid Amount Given.');
        return;
      }
      formData.append('amount_given', amountGiven);
      formData.append('interest_rate', niInterestRate || 0);
      formData.append('interest_calculation_type', niCalcType);
      formData.append('date_of_giving_money', niDateGiven);
      if (niDurationValue) {
        formData.append('duration_value', niDurationValue);
        formData.append('duration_unit', niDurationUnit);
      }
      if (niExpectedReturnDate) formData.append('expected_return_date', niExpectedReturnDate);
      formData.append('interest_payment_frequency', niFrequency);
      if (niPrincipalReturnAmount) formData.append('principal_return_amount', niPrincipalReturnAmount);
    }

    try {
      setLoading(true);
      await api.post('/clients', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSuccess(
        clientType === 'fixed_deposit'
          ? 'Fixed Deposit Client registered successfully!'
          : clientType === 'recurring_deposit'
          ? 'Recurring Deposit (RD) Client registered successfully!'
          : clientType === 'daily_deposit'
          ? 'Daily Deposit Client registered successfully!'
          : 'Normal Interest Client registered successfully!'
      );
      setTimeout(() => navigate('/clients'), 1000);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (apiErrors) {
        const firstMsg = Object.values(apiErrors).flat()[0];
        setError(firstMsg || 'Validation failed.');
      } else {
        setError(err.response?.data?.message || 'Failed to save client record.');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(val || 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 transition cursor-pointer"
          >
            <HiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Create Client</h2>
            <p className="text-xs text-slate-500">
              Select client type (Fixed Deposit or Normal Interest) and record complete agreement details
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
          <HiExclamationCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <HiCheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 0: Client Type Selection */}
        <div className="clean-card p-5 sm:p-6 space-y-4 border-l-4 border-l-indigo-600">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <HiBanknotes className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">1. Client Type Selection</h3>
            </div>
            <span className="text-[11px] font-semibold text-rose-500">* Required</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Client Type <span className="text-rose-500">*</span>
            </label>
            <select
              value={clientType}
              onChange={(e) => setClientType(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 bg-white focus:outline-none focus:border-indigo-600"
            >
              <option value="fixed_deposit">Fixed Deposit Client (Fixed Term &amp; Maturity Deposit)</option>
              <option value="daily_deposit">Daily Deposit Client (Fixed Deposit Target Plan)</option>
              <option value="recurring_deposit">Recurring Deposit (RD) Client</option>
              <option value="normal_interest">Normal Interest Client (Regular Agreed Interest Money)</option>
            </select>
            <p className="text-[11px] text-slate-500 mt-1.5">
              {clientType === 'fixed_deposit'
                ? 'Fixed Deposit Clients deposit a fixed sum for a defined period with automatic maturity date and interest calculation.'
                : clientType === 'daily_deposit'
                ? 'Daily Deposit Clients deposit money daily toward a target amount; once the target is reached, interest is calculated and applied.'
                : clientType === 'recurring_deposit'
                ? 'Recurring Deposit (RD) Clients deposit a fixed amount at a regular frequency until the maturity date.'
                : 'Normal Interest Clients provide funds at an agreed interest rate with flexible interest payouts and partial principal returns.'}
            </p>
          </div>
        </div>

        {/* Section 1: Personal Details */}
        <div className="clean-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <HiBuildingOffice2 className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">2. Client Personal Details</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Client Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Suresh Gupta"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number (Unique Primary Identifier) <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                S/O / D/O / W/O (Father / Mother / Husband Name)
              </label>
              <div className="flex border border-slate-300 rounded-xl overflow-hidden focus-within:border-indigo-600 bg-white">
                <select
                  value={relationType}
                  onChange={(e) => setRelationType(e.target.value)}
                  className="px-3 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 border-r border-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="S/O">S/O (Son of)</option>
                  <option value="D/O">D/O (Daughter of)</option>
                  <option value="W/O">W/O (Wife of)</option>
                </select>
                <input
                  type="text"
                  value={relationName}
                  onChange={(e) => setRelationName(e.target.value)}
                  placeholder="Enter father's, mother's, or husband's name"
                  className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full residential or office address"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ID Proof (Optional - Image / PDF)
              </label>
              <label className="flex items-center gap-2 w-full border border-dashed border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-600 hover:border-indigo-500 cursor-pointer bg-slate-50">
                <HiPaperClip className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{idProofFile ? idProofFile.name : 'Upload Aadhaar / PAN / ID Document'}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setIdProofFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="sm:col-span-2 pt-2">
              <PhotoFormUploader
                profileFile={profilePhotoFile}
                setProfileFile={setProfilePhotoFile}
                additionalFiles={additionalPhotoFiles}
                setAdditionalFiles={setAdditionalPhotoFiles}
                labelPrefix="Client"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Dynamic Terms based on Client Type */}
        {clientType === 'fixed_deposit' ? (
          <div className="clean-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <HiCalculator className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                3. Fixed Deposit Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deposit Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="e.g. 100000"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Rate (%) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={fdInterestRate}
                  onChange={(e) => setFdInterestRate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Calculation Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={fdCalcType}
                  onChange={(e) => setFdCalcType(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                >
                  <option value="monthly">Monthly (% per month)</option>
                  <option value="yearly">Yearly (% per annum)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deposit Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={fdStartDate}
                  onChange={(e) => setFdStartDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deposit Duration <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    required
                    min="1"
                    value={fdDurationValue}
                    onChange={(e) => setFdDurationValue(e.target.value)}
                    className="w-24 border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                  <select
                    value={fdDurationUnit}
                    onChange={(e) => setFdDurationUnit(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                  >
                    <option value="days">Days</option>
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Payout Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={fdPayoutType}
                  onChange={(e) => setFdPayoutType(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                  <option value="at_maturity">At Maturity</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special FD terms, nominee or payout remarks..."
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            {/* Auto-Calculated FD Preview */}
            <div className="p-4 sm:p-5 bg-indigo-50/60 border border-indigo-200 rounded-2xl">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-800 mb-3 flex items-center gap-1.5">
                <HiCalendarDays className="w-4 h-4" />
                Automatic Fixed Deposit Calculation
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <span className="text-[11px] text-slate-500 block">Deposit Amount</span>
                  <span className="text-sm font-bold text-slate-900">{formatCurrency(fdSummary.depositAmount)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Interest Amount</span>
                  <span className="text-sm font-bold text-amber-700">{formatCurrency(fdSummary.totalInterest)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Maturity Amount</span>
                  <span className="text-sm font-bold text-indigo-700">{formatCurrency(fdSummary.totalMaturity)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Maturity Date</span>
                  <span className="text-sm font-bold text-emerald-700">{fdSummary.maturityDate}</span>
                </div>
              </div>
            </div>
          </div>
        ) : clientType === 'recurring_deposit' ? (
          <div className="clean-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <HiCalendarDays className="w-5 h-5 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                3. Recurring Deposit (RD) Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deposit Amount per Installment (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={rdDepositAmount}
                  onChange={(e) => setRdDepositAmount(e.target.value)}
                  placeholder="e.g. 2000"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deposit Frequency <span className="text-rose-500">*</span>
                </label>
                <select
                  value={rdFrequency}
                  onChange={(e) => setRdFrequency(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-purple-600 bg-white"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Rate (%) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={rdInterestRate}
                  onChange={(e) => setRdInterestRate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={rdStartDate}
                  onChange={(e) => setRdStartDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Maturity Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={rdMaturityDate}
                  onChange={(e) => setRdMaturityDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Deposit Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={rdInitialDeposit}
                  onChange={(e) => setRdInitialDeposit(e.target.value)}
                  placeholder={rdDepositAmount || '0'}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any remarks about Recurring Deposit..."
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-purple-600"
              />
            </div>
          </div>
        ) : clientType === 'daily_deposit' ? (
          <div className="clean-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <HiCalculator className="w-5 h-5 text-cyan-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                3. Daily Deposit (Target Fixed Deposit) Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Deposit Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={ddTargetAmount}
                  onChange={(e) => setDdTargetAmount(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Agreed Interest Rate (%) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={ddInterestRate}
                  onChange={(e) => setDdInterestRate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={ddStartDate}
                  onChange={(e) => setDdStartDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Daily Deposit (₹, Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={ddInitialDeposit}
                  onChange={(e) => setDdInitialDeposit(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any remarks about daily deposit plan..."
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-cyan-600"
              />
            </div>

            <div className="p-4 bg-cyan-50/60 border border-cyan-200 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <span className="text-[11px] text-slate-500 block">Target Amount</span>
                <span className="text-sm font-bold text-slate-900">{formatCurrency(Number(ddTargetAmount) || 0)}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Interest on Target ({ddInterestRate || 0}%)</span>
                <span className="text-sm font-bold text-amber-700">
                  {formatCurrency(((Number(ddTargetAmount) || 0) * (Number(ddInterestRate) || 0)) / 100)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Projected Final Amount (With Interest)</span>
                <span className="text-sm font-bold text-cyan-800">
                  {formatCurrency((Number(ddTargetAmount) || 0) * (1 + (Number(ddInterestRate) || 0) / 100))}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="clean-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <HiCalculator className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                3. Normal Interest Client Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Amount Given (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={amountGiven}
                  onChange={(e) => setAmountGiven(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Rate (%) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={niInterestRate}
                  onChange={(e) => setNiInterestRate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Calculation Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={niCalcType}
                  onChange={(e) => setNiCalcType(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                >
                  <option value="monthly">Monthly (% per month)</option>
                  <option value="yearly">Yearly (% per annum)</option>
                  <option value="daily">Daily (% per day)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date of Giving Money <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={niDateGiven}
                  onChange={(e) => setNiDateGiven(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Duration (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    value={niDurationValue}
                    onChange={(e) => setNiDurationValue(e.target.value)}
                    placeholder="e.g. 6"
                    className="w-24 border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                  <select
                    value={niDurationUnit}
                    onChange={(e) => setNiDurationUnit(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                  >
                    <option value="days">Days</option>
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Expected Return Date (Optional)</label>
                <input
                  type="date"
                  value={niExpectedReturnDate}
                  onChange={(e) => setNiExpectedReturnDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Payment Frequency <span className="text-rose-500">*</span>
                </label>
                <select
                  value={niFrequency}
                  onChange={(e) => setNiFrequency(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="daily">Daily</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                  <option value="custom">Custom / On Demand</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Principal Return Amount (Optional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={niPrincipalReturnAmount}
                  onChange={(e) => setNiPrincipalReturnAmount(e.target.value)}
                  placeholder="0"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any remarks about interest agreement or return schedule..."
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            {/* Auto-Calculated Normal Interest Preview */}
            <div className="p-4 sm:p-5 bg-emerald-50/60 border border-emerald-200 rounded-2xl">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3">
                Estimated Interest &amp; Payable Summary
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="text-[11px] text-slate-500 block">Principal Given</span>
                  <span className="text-sm font-bold text-slate-900">{formatCurrency(niSummary.principal)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Estimated Interest ({niDurationValue || 1} {niDurationUnit})
                  </span>
                  <span className="text-sm font-bold text-amber-700">{formatCurrency(niSummary.estimatedInterest)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Amount Payable</span>
                  <span className="text-sm font-bold text-emerald-700">{formatCurrency(niSummary.totalPayable)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/clients')}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <HiCheckCircle className="w-4 h-4" />
            )}
            <span>
              {clientType === 'fixed_deposit'
                ? 'Save Fixed Deposit Client'
                : clientType === 'recurring_deposit'
                ? 'Save Recurring Deposit Client'
                : clientType === 'daily_deposit'
                ? 'Save Daily Deposit Client'
                : 'Save Normal Interest Client'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateClient;
