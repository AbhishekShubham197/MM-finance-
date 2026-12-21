import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { PhotoFormUploader } from '../components/common/PhotoSection';
import {
  HiUserPlus,
  HiCalculator,
  HiCheckCircle,
  HiExclamationCircle,
  HiArrowLeft,
  HiPaperClip,
  HiCalendarDays,
  HiShieldCheck,
} from 'react-icons/hi2';

const CreateCustomer = () => {
  const navigate = useNavigate();

  // Personal Details
  const [fullName, setFullName] = useState('');
  const [relationType, setRelationType] = useState('S/O'); // S/O | D/O | W/O
  const [relationName, setRelationName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [idProofFile, setIdProofFile] = useState(null);
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [additionalPhotoFiles, setAdditionalPhotoFiles] = useState([]);

  // Nominee Details
  const [nomineeName, setNomineeName] = useState('');
  const [nomineePhone, setNomineePhone] = useState('');
  const [nomineeAddress, setNomineeAddress] = useState('');
  const [nomineeRelationship, setNomineeRelationship] = useState('');

  // Loan Details
  const [loanAmount, setLoanAmount] = useState('');
  const [interestRate, setInterestRate] = useState('2'); // default 2%
  const [interestType, setInterestType] = useState('monthly'); // monthly, daily, yearly
  const [durationValue, setDurationValue] = useState('6'); // e.g. 6
  const [durationUnit, setDurationUnit] = useState('months'); // days, months, years
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [firstDueDate, setFirstDueDate] = useState('');
  const [paymentType, setPaymentType] = useState('monthly'); // daily, weekly, monthly, yearly, custom
  const [numberOfInstallments, setNumberOfInstallments] = useState('');
  const [customInstallmentAmount, setCustomInstallmentAmount] = useState('');
  const [remarks, setRemarks] = useState('');

  // Fine Management Settings (Matching System Defaults)
  const [fineEnabled, setFineEnabled] = useState(true);
  const [fineFrequency, setFineFrequency] = useState('daily');
  const [fineType, setFineType] = useState('fixed');
  const [fineAmount, setFineAmount] = useState('10');
  const [finePercentage, setFinePercentage] = useState('1');
  const [fineGracePeriodDays, setFineGracePeriodDays] = useState('0');
  const [maxFineLimit, setMaxFineLimit] = useState('0');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [recordStatus, setRecordStatus] = useState('active'); // active | partial | completed
  const [partialEntryMode, setPartialEntryMode] = useState('lump_sum'); // 'lump_sum' | 'one_by_one'
  const [amountAlreadyPaid, setAmountAlreadyPaid] = useState('');
  const [lastPaymentDate, setLastPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [oneByOnePayments, setOneByOnePayments] = useState({}); // { [installmentNumber]: { paid: bool, amount: string, date: string } }
  const [quickMarkCount, setQuickMarkCount] = useState('');
  const [savedCount, setSavedCount] = useState(0);

  // Fetch system default fine rules on mount
  useEffect(() => {
    api.get('/settings/fine')
      .then((res) => {
        if (res.data) {
          setFineEnabled(Boolean(res.data.fine_enabled));
          setFineFrequency(res.data.fine_frequency || 'daily');
          setFineType(res.data.fine_type || 'fixed');
          setFineAmount(String(res.data.fine_amount ?? '10'));
          setFinePercentage(String(res.data.fine_percentage ?? '1'));
          setFineGracePeriodDays(String(res.data.fine_grace_period_days ?? '0'));
          setMaxFineLimit(String(res.data.max_fine_limit ?? '0'));
        }
      })
      .catch(() => {
        // use default fallback
      });
  }, []);

  // Automatically update firstDueDate when startDate or paymentType changes if not manually locked
  useEffect(() => {
    if (!startDate) return;
    const d = new Date(startDate);
    if (isNaN(d.getTime())) return;

    if (paymentType === 'daily') {
      d.setDate(d.getDate() + 1);
    } else if (paymentType === 'weekly') {
      d.setDate(d.getDate() + 7);
    } else if (paymentType === 'monthly') {
      d.setMonth(d.getMonth() + 1);
    } else if (paymentType === 'yearly') {
      d.setFullYear(d.getFullYear() + 1);
    } else {
      d.setMonth(d.getMonth() + 1);
    }
    setFirstDueDate(d.toISOString().split('T')[0]);
  }, [startDate, paymentType]);

  // Auto Loan Calculation & Schedule Generator
  const calculation = useMemo(() => {
    const principal = Number(loanAmount) || 0;
    const rate = Number(interestRate) || 0;
    const duration = Number(durationValue) || 1;

    if (principal <= 0) {
      return {
        principal: 0,
        totalInterest: 0,
        totalPayable: 0,
        installmentsCount: 1,
        installmentAmount: 0,
        remainingAmount: 0,
        completionDate: startDate,
      };
    }

    let totalInterest = 0;
    if (interestType === 'monthly') {
      const months = durationUnit === 'months' ? duration : (durationUnit === 'years' ? duration * 12 : duration / 30);
      totalInterest = principal * (rate / 100) * months;
    } else if (interestType === 'daily') {
      const days = durationUnit === 'days' ? duration : (durationUnit === 'months' ? duration * 30 : duration * 365);
      totalInterest = principal * (rate / 100) * days;
    } else if (interestType === 'yearly') {
      const years = durationUnit === 'years' ? duration : (durationUnit === 'months' ? duration / 12 : duration / 365);
      totalInterest = principal * (rate / 100) * years;
    }

    const totalPayable = principal + totalInterest;

    let computedInstallments = 1;
    if (numberOfInstallments && Number(numberOfInstallments) > 0) {
      computedInstallments = Math.max(1, parseInt(numberOfInstallments, 10));
    } else {
      if (paymentType === 'daily') {
        computedInstallments = durationUnit === 'days' ? duration : (durationUnit === 'months' ? duration * 30 : duration * 365);
      } else if (paymentType === 'weekly') {
        computedInstallments = Math.ceil(durationUnit === 'days' ? duration / 7 : (durationUnit === 'months' ? duration * 4.33 : duration * 52));
      } else if (paymentType === 'monthly') {
        computedInstallments = Math.ceil(durationUnit === 'months' ? duration : (durationUnit === 'years' ? duration * 12 : duration / 30));
      } else if (paymentType === 'yearly') {
        computedInstallments = Math.ceil(durationUnit === 'years' ? duration : Math.max(1, duration / 12));
      } else if (paymentType === 'custom') {
        computedInstallments = 1;
      }
    }
    computedInstallments = Math.max(1, Math.round(computedInstallments));

    const computedInstAmount = customInstallmentAmount && Number(customInstallmentAmount) > 0
      ? Number(customInstallmentAmount)
      : (totalPayable / computedInstallments);

    // Compute Completion Date
    const baseDue = firstDueDate ? new Date(firstDueDate) : new Date(startDate);
    const compDate = new Date(baseDue);
    if (!isNaN(compDate.getTime())) {
      const steps = computedInstallments - 1;
      if (steps > 0) {
        if (paymentType === 'daily') compDate.setDate(compDate.getDate() + steps);
        else if (paymentType === 'weekly') compDate.setDate(compDate.getDate() + (steps * 7));
        else if (paymentType === 'monthly') compDate.setMonth(compDate.getMonth() + steps);
        else if (paymentType === 'yearly') compDate.setFullYear(compDate.getFullYear() + steps);
      }
    }

    const completionDateStr = !isNaN(compDate.getTime()) ? compDate.toISOString().split('T')[0] : startDate;

    return {
      principal,
      totalInterest: Math.round(totalInterest),
      totalPayable: Math.round(totalPayable),
      installmentsCount: computedInstallments,
      installmentAmount: Math.round(computedInstAmount),
      remainingAmount: Math.round(totalPayable),
      completionDate: completionDateStr,
    };
  }, [
    loanAmount,
    interestRate,
    interestType,
    durationValue,
    durationUnit,
    paymentType,
    numberOfInstallments,
    customInstallmentAmount,
    startDate,
    firstDueDate,
  ]);

  // Build generated installment schedule preview for One-by-One entry & Due-Days calculation
  const installmentSchedule = useMemo(() => {
    const count = calculation.installmentsCount || 0;
    const baseStr = firstDueDate || startDate;
    if (!baseStr || count <= 0) return [];
    const baseDate = new Date(baseStr);
    const list = [];
    for (let i = 1; i <= count; i++) {
      const d = new Date(baseDate);
      if (paymentType === 'daily') d.setDate(d.getDate() + (i - 1));
      else if (paymentType === 'weekly') d.setDate(d.getDate() + (i - 1) * 7);
      else if (paymentType === 'monthly') d.setMonth(d.getMonth() + (i - 1));
      else if (paymentType === 'yearly') d.setFullYear(d.getFullYear() + (i - 1));
      list.push({
        number: i,
        dueDate: d.toISOString().split('T')[0],
        amount: calculation.installmentAmount || 0,
      });
    }
    return list;
  }, [calculation.installmentsCount, calculation.installmentAmount, firstDueDate, startDate, paymentType]);

  // Live Due-Days & Paid Summary calculation
  const historicalSummary = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayDate = new Date(todayStr);
    const totalPayable = calculation.totalPayable || 0;
    const instAmt = calculation.installmentAmount || 0;

    let totalPaid = 0;
    let paidCount = 0;
    let firstUnpaidDateStr = null;

    if (recordStatus === 'completed') {
      totalPaid = totalPayable;
      paidCount = installmentSchedule.length;
    } else if (recordStatus === 'partial') {
      if (partialEntryMode === 'one_by_one') {
        installmentSchedule.forEach((inst) => {
          const entry = oneByOnePayments[inst.number];
          const amt = entry?.paid ? Number(entry.amount || inst.amount) : 0;
          totalPaid += amt;
          if (amt >= inst.amount && inst.amount > 0) {
            paidCount++;
          } else if (!firstUnpaidDateStr) {
            firstUnpaidDateStr = inst.dueDate;
          }
        });
      } else {
        totalPaid = Math.min(totalPayable, Number(amountAlreadyPaid) || 0);
        paidCount = instAmt > 0 ? Math.floor(totalPaid / instAmt) : 0;
        const firstUnpaid = installmentSchedule[paidCount];
        firstUnpaidDateStr = firstUnpaid ? firstUnpaid.dueDate : null;
      }
    } else {
      firstUnpaidDateStr = installmentSchedule[0]?.dueDate || null;
    }

    // Count how many unpaid installments have dueDate <= today & how many days due
    let dueCountTillToday = 0;
    let daysOverdue = 0;
    if (recordStatus !== 'completed') {
      if (partialEntryMode === 'one_by_one' && recordStatus === 'partial') {
        installmentSchedule.forEach((inst) => {
          const entry = oneByOnePayments[inst.number];
          const amt = entry?.paid ? Number(entry.amount || inst.amount) : 0;
          if (amt < inst.amount && inst.dueDate <= todayStr) {
            dueCountTillToday++;
          }
        });
      } else {
        const upToToday = installmentSchedule.filter((inst) => inst.dueDate <= todayStr).length;
        dueCountTillToday = Math.max(0, upToToday - paidCount);
      }

      if (firstUnpaidDateStr && firstUnpaidDateStr < todayStr) {
        daysOverdue = Math.floor((todayDate - new Date(firstUnpaidDateStr)) / (1000 * 60 * 60 * 24));
      }
    }

    return {
      totalPaid: Math.round(totalPaid * 100) / 100,
      paidCount,
      remainingCount: Math.max(0, installmentSchedule.length - paidCount),
      remainingAmount: Math.max(0, Math.round((totalPayable - totalPaid) * 100) / 100),
      dueCountTillToday,
      daysOverdue,
      nextDueDate: firstUnpaidDateStr || '—',
    };
  }, [recordStatus, partialEntryMode, amountAlreadyPaid, oneByOnePayments, installmentSchedule, calculation]);

  const handleMarkFirstN = (n) => {
    setQuickMarkCount(n);
    const count = Math.max(0, Math.min(installmentSchedule.length, Number(n) || 0));
    const next = {};
    for (let i = 0; i < count; i++) {
      const inst = installmentSchedule[i];
      next[inst.number] = {
        paid: true,
        amount: String(inst.amount),
        date: lastPaymentDate || inst.dueDate,
      };
    }
    setOneByOnePayments(next);
  };

  const toggleOneByOne = (inst) => {
    setOneByOnePayments((prev) => {
      const curr = prev[inst.number];
      if (curr?.paid) {
        const copy = { ...prev };
        delete copy[inst.number];
        return copy;
      }
      return {
        ...prev,
        [inst.number]: {
          paid: true,
          amount: String(inst.amount),
          date: lastPaymentDate || inst.dueDate,
        },
      };
    });
  };

  const handleSubmit = async (e, addNext = false) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim()) {
      setError('Customer Name is required.');
      return;
    }
    if (!phone.trim()) {
      setError('Phone Number is required.');
      return;
    }
    if (!loanAmount || Number(loanAmount) <= 0) {
      setError('Please enter a valid loan amount.');
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append('full_name', fullName);
      if (relationName.trim()) {
        if (relationType === 'S/O') formData.append('son_of', relationName.trim());
        else if (relationType === 'D/O') formData.append('daughter_of', relationName.trim());
        else if (relationType === 'W/O') formData.append('wife_of', relationName.trim());
      }
      formData.append('phone', phone);
      if (address) formData.append('address', address);
      if (nomineeName.trim()) formData.append('nominee_name', nomineeName.trim());
      if (nomineePhone.trim()) formData.append('nominee_phone', nomineePhone.trim());
      if (nomineeAddress.trim()) formData.append('nominee_address', nomineeAddress.trim());
      if (nomineeRelationship.trim()) formData.append('nominee_relationship', nomineeRelationship.trim());
      if (idProofFile) formData.append('id_proof', idProofFile);
      if (profilePhotoFile) formData.append('profile_photo', profilePhotoFile);
      additionalPhotoFiles.forEach((f) => formData.append('photos[]', f));

      formData.append('loan_amount', loanAmount);
      formData.append('interest_rate', interestRate);
      formData.append('interest_type', interestType);
      formData.append('duration_value', durationValue);
      formData.append('duration_unit', durationUnit);
      formData.append('start_date', startDate);
      formData.append('first_due_date', firstDueDate || startDate);
      formData.append('payment_type', paymentType);
      formData.append('number_of_installments', calculation.installmentsCount);
      formData.append('installment_amount', calculation.installmentAmount);
      formData.append('completion_date', calculation.completionDate);
      if (remarks) formData.append('remarks', remarks);

      // Fine Management Parameters (Auto-fine if deadline passes)
      formData.append('fine_enabled', fineEnabled ? '1' : '0');
      formData.append('fine_frequency', fineFrequency);
      formData.append('fine_type', fineType);
      formData.append('fine_amount', fineAmount || '0');
      formData.append('fine_percentage', finePercentage || '0');
      formData.append('fine_grace_period_days', fineGracePeriodDays || '0');
      formData.append('max_fine_limit', maxFineLimit || '0');

      // Historical / Backdated Record Status
      formData.append('record_status', recordStatus);
      if (recordStatus === 'completed') {
        formData.append('amount_already_paid', String(calculation.totalPayable));
        formData.append('last_payment_date', lastPaymentDate || startDate);
      } else if (recordStatus === 'partial') {
        if (partialEntryMode === 'one_by_one') {
          const list = Object.entries(oneByOnePayments)
            .filter(([, val]) => val?.paid && Number(val.amount) > 0)
            .map(([num, val]) => ({
              installment_number: Number(num),
              paid_amount: Number(val.amount),
              paid_date: val.date || lastPaymentDate || startDate,
            }));
          formData.append('paid_installments', JSON.stringify(list));
          formData.append('last_payment_date', lastPaymentDate || startDate);
        } else if (Number(amountAlreadyPaid) > 0) {
          formData.append('amount_already_paid', amountAlreadyPaid);
          formData.append('last_payment_date', lastPaymentDate || startDate);
        }
      }

      await api.post('/customers', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (addNext) {
        setSavedCount((c) => c + 1);
        setSuccess(`Record #${savedCount + 1} (${fullName}) saved! Enter next customer record below.`);
        setFullName('');
        setPhone('');
        setAddress('');
        setIdProofFile(null);
        setProfilePhotoFile(null);
        setAdditionalPhotoFiles([]);
        setRelationType('S/O');
        setRelationName('');
        setNomineeName('');
        setNomineePhone('');
        setNomineeAddress('');
        setNomineeRelationship('');
        setLoanAmount('');
        setRemarks('');
        setRecordStatus('active');
        setAmountAlreadyPaid('');
        setOneByOnePayments({});
        setQuickMarkCount('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setSuccess('Customer and Loan successfully registered!');
        setTimeout(() => {
          navigate('/customers');
        }, 1000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save customer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 transition cursor-pointer"
          >
            <HiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Create Customer & Loan</h2>
            <p className="text-xs text-slate-500">
              Register borrower details, installment schedules & configure automatic late fines if deadline passes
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
        {/* Section 1: Personal Details */}
        <div className="clean-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <HiUserPlus className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">1. Personal Details</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number <span className="text-rose-500">* (Primary Identification)</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Multiple loans can be issued to the same customer using this phone number.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                S/O / D/O / W/O (Father / Mother / Husband Name)
              </label>
              <div className="flex border border-slate-300 rounded-xl overflow-hidden focus-within:border-blue-600 bg-white">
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

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address, city, state"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ID Proof <span className="text-slate-400 font-normal">(Optional – Upload PDF, JPG, PNG)</span>
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition">
                  <HiPaperClip className="w-4 h-4 text-slate-500" />
                  <span>{idProofFile ? idProofFile.name : 'Choose File'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setIdProofFile(e.target.files[0] || null)}
                    className="hidden"
                  />
                </label>
                {idProofFile && (
                  <button
                    type="button"
                    onClick={() => setIdProofFile(null)}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 pt-2">
              <PhotoFormUploader
                profileFile={profilePhotoFile}
                setProfileFile={setProfilePhotoFile}
                additionalFiles={additionalPhotoFiles}
                setAdditionalFiles={setAdditionalPhotoFiles}
                labelPrefix="Customer"
              />
            </div>
          </div>
        </div>

        {/* Nominee Details Section */}
        <div className="clean-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <HiShieldCheck className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Nominee Details</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nominee Name</label>
              <input
                type="text"
                value={nomineeName}
                onChange={(e) => setNomineeName(e.target.value)}
                placeholder="e.g. Sunita Devi"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nominee Phone Number</label>
              <input
                type="tel"
                value={nomineePhone}
                onChange={(e) => setNomineePhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Relationship with Customer</label>
              <input
                type="text"
                value={nomineeRelationship}
                onChange={(e) => setNomineeRelationship(e.target.value)}
                placeholder="e.g. Spouse, Father, Mother, Son"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nominee Address</label>
              <input
                type="text"
                value={nomineeAddress}
                onChange={(e) => setNomineeAddress(e.target.value)}
                placeholder="Nominee full address"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Loan & Installment Duration Settings */}
        <div className="clean-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <HiCalendarDays className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              2. Loan & Installment Duration Settings
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Loan Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={loanAmount}
                onChange={(e) => setLoanAmount(e.target.value)}
                placeholder="e.g. 50000"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Interest Rate (%) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Interest Type *</label>
              <select
                value={interestType}
                onChange={(e) => setInterestType(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
              >
                <option value="monthly">Monthly</option>
                <option value="daily">Daily</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Loan Duration *</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  value={durationValue}
                  onChange={(e) => setDurationValue(e.target.value)}
                  className="w-2/3 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                />
                <select
                  value={durationUnit}
                  onChange={(e) => setDurationUnit(e.target.value)}
                  className="w-1/3 border border-slate-300 rounded-xl px-2 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
                >
                  <option value="months">Months</option>
                  <option value="days">Days</option>
                  <option value="years">Years</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Installment Frequency <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
              >
                <option value="daily">Daily (Every Day)</option>
                <option value="weekly">Weekly (Every 7 Days)</option>
                <option value="monthly">Monthly (Every Month)</option>
                <option value="yearly">Yearly (Every Year)</option>
                <option value="custom">Custom (Lump Sum / Single)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Loan Start Date *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                First Installment Due Date <span className="text-blue-600 font-semibold">*</span>
              </label>
              <input
                type="date"
                required
                value={firstDueDate}
                onChange={(e) => setFirstDueDate(e.target.value)}
                className="w-full border border-blue-300 bg-blue-50/30 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-blue-900 focus:outline-none focus:border-blue-600"
              />
              <p className="text-[10px] text-slate-400 mt-1">Auto-calculated from frequency, fully editable</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Number of Installments
              </label>
              <input
                type="number"
                min="1"
                value={numberOfInstallments}
                onChange={(e) => setNumberOfInstallments(e.target.value)}
                placeholder={`Auto: ${calculation.installmentsCount}`}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
              <p className="text-[10px] text-slate-400 mt-1">Leave empty to use auto-computed count</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Installment Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={customInstallmentAmount}
                onChange={(e) => setCustomInstallmentAmount(e.target.value)}
                placeholder={`Auto: ₹${calculation.installmentAmount}`}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
              <p className="text-[10px] text-slate-400 mt-1">Leave empty to use auto-calculated amount</p>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Guarantor, purpose of loan, or special conditions"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Fine Management Settings (Overdue Protection - Matching User's Design) */}
        <div className="clean-card p-5 sm:p-6 space-y-4 border-amber-200/80 bg-white">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <HiShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  3. Fine Management Settings
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure late payment penalties & automatic fine when customer passes deadline
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Auto-Calculated
            </span>
          </div>

          {/* Enable / Disable Fine Toggle */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-900 block text-xs">Enable Automatic Late Fine</span>
              <span className="text-[11px] text-slate-500">
                Automatically calculate and apply fine if customer passes their installment deadline
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={fineEnabled}
                onChange={(e) => setFineEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Fine Settings Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fine Frequency *</label>
              <select
                value={fineFrequency}
                onChange={(e) => setFineFrequency(e.target.value)}
                disabled={!fineEnabled}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white disabled:bg-slate-100"
              >
                <option value="daily">Daily Fine (Calculated per overdue day)</option>
                <option value="weekly">Weekly Fine (Calculated per overdue week)</option>
                <option value="monthly">Monthly Fine (Calculated per overdue month)</option>
                <option value="yearly">Yearly Fine (Calculated per overdue year)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fine Type *</label>
              <select
                value={fineType}
                onChange={(e) => setFineType(e.target.value)}
                disabled={!fineEnabled}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white disabled:bg-slate-100"
              >
                <option value="fixed">Fixed Amount (₹)</option>
                <option value="percentage">% of Installment Amount</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {fineType === 'fixed' ? 'Fine Amount (₹) *' : 'Fine Percentage (%) *'}
              </label>
              {fineType === 'fixed' ? (
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={!fineEnabled}
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                  placeholder="e.g. 10"
                />
              ) : (
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  disabled={!fineEnabled}
                  value={finePercentage}
                  onChange={(e) => setFinePercentage(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                  placeholder="e.g. 2"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Grace Period (Days) *
              </label>
              <input
                type="number"
                min="0"
                disabled={!fineEnabled}
                value={fineGracePeriodDays}
                onChange={(e) => setFineGracePeriodDays(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                placeholder="0 (no grace)"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">Days before fine calculation starts</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Maximum Fine Limit (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={!fineEnabled}
                value={maxFineLimit}
                onChange={(e) => setMaxFineLimit(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
                placeholder="0 (unlimited)"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">0 means no cap on total fine</p>
            </div>
          </div>

          {/* Current Rule Preview Box */}
          <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-amber-900 text-xs space-y-1">
            <span className="font-bold block">Current Rule Preview:</span>
            <p>
              {fineEnabled ? (
                <>
                  Overdue installments will incur a fine of{' '}
                  <span className="font-bold">
                    {fineType === 'fixed' ? `₹${fineAmount || 0}` : `${finePercentage || 0}%`}
                  </span>{' '}
                  per <span className="font-bold">{fineFrequency}</span> period
                  {Number(fineGracePeriodDays) > 0 && ` after ${fineGracePeriodDays} grace days`}.
                  {Number(maxFineLimit) > 0 && ` Capped at ₹${maxFineLimit} per installment.`}
                </>
              ) : (
                <span className="text-slate-600 font-semibold">Automatic late fine is disabled for this loan.</span>
              )}
            </p>
          </div>
        </div>

        {/* Section 4: Automatic Calculations Preview */}
        <div className="clean-card p-5 sm:p-6 bg-gradient-to-br from-blue-50/60 to-slate-50 border-blue-200">
          <div className="flex items-center gap-2 pb-3 border-b border-blue-100 mb-4">
            <HiCalculator className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              4. Automatic Loan & Schedule Calculation
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center sm:text-left">
            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">Principal Amount</span>
              <span className="text-base sm:text-lg font-bold text-slate-800">
                {formatCurrency(calculation.principal)}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">Total Interest</span>
              <span className="text-base sm:text-lg font-bold text-blue-600">
                {formatCurrency(calculation.totalInterest)}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">Total Payable</span>
              <span className="text-base sm:text-lg font-bold text-slate-900">
                {formatCurrency(calculation.totalPayable)}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-emerald-600 block">Installment Amount</span>
              <span className="text-base sm:text-lg font-bold text-emerald-700">
                {formatCurrency(calculation.installmentAmount)}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">Installments Count</span>
              <span className="text-base sm:text-lg font-bold text-slate-800">
                {calculation.installmentsCount} Installments
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">First Due Date</span>
              <span className="text-sm sm:text-base font-bold text-blue-700">
                {firstDueDate || '—'}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">Loan Completion Date</span>
              <span className="text-sm sm:text-base font-bold text-indigo-700">
                {calculation.completionDate}
              </span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">Remaining Balance</span>
              <span className="text-base sm:text-lg font-bold text-slate-900">
                {formatCurrency(
                  recordStatus === 'completed'
                    ? 0
                    : Math.max(0, calculation.totalPayable - (recordStatus === 'partial' ? Number(amountAlreadyPaid) || 0 : 0))
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Record Status & Historical Payments */}
        <div className="clean-card p-5 sm:p-6 space-y-4 border-l-4 border-l-indigo-600">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                4. Record Status (Old / Historical Entry)
              </h3>
              <p className="text-[11px] text-slate-500">
                Select whether this loan is currently running, partially paid, or already completed/closed
              </p>
            </div>
            {savedCount > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold self-start sm:self-auto">
                {savedCount} Records Added This Session
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'active', title: 'Active / Ongoing', desc: 'Chal raha hai (0 paid)' },
              { id: 'partial', title: 'Partial Paid', desc: 'Kuch jama ho chuka hai' },
              { id: 'completed', title: 'Completed / Closed', desc: 'Poora khatam ho gaya hai' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRecordStatus(opt.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  recordStatus === opt.id
                    ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>

          {recordStatus === 'partial' && (
            <div className="space-y-4 pt-2">
              {/* Switch between Total Lump Sum Auto-Calculate vs One-by-One Installment */}
              <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1 rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setPartialEntryMode('lump_sum')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    partialEntryMode === 'lump_sum' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Total Paid Amount (Auto-Calculate)
                </button>
                <button
                  type="button"
                  onClick={() => setPartialEntryMode('one_by_one')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    partialEntryMode === 'one_by_one' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  One-by-One Installments ({installmentSchedule.length})
                </button>
              </div>

              {partialEntryMode === 'lump_sum' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Total Amount Already Paid (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={calculation.totalPayable || undefined}
                      step="any"
                      required
                      value={amountAlreadyPaid}
                      onChange={(e) => setAmountAlreadyPaid(e.target.value)}
                      placeholder="Enter total paid amount (auto-calculates due days)"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Last Payment Date</label>
                    <input
                      type="date"
                      value={lastPaymentDate}
                      onChange={(e) => setLastPaymentDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-700">Quick Mark First</span>
                      <input
                        type="number"
                        min="0"
                        max={installmentSchedule.length}
                        value={quickMarkCount}
                        onChange={(e) => handleMarkFirstN(e.target.value)}
                        placeholder="0"
                        className="w-20 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 bg-white"
                      />
                      <span className="text-slate-500">installments paid</span>
                    </div>
                    <div className="text-xs font-semibold text-indigo-700">
                      Selected: {historicalSummary.paidCount} / {installmentSchedule.length} ({formatCurrency(historicalSummary.totalPaid)})
                    </div>
                  </div>

                  <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {installmentSchedule.map((inst) => {
                      const entry = oneByOnePayments[inst.number];
                      const isChecked = Boolean(entry?.paid);
                      return (
                        <div key={inst.number} className={`p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${isChecked ? 'bg-emerald-50/50' : 'bg-white'}`}>
                          <label className="flex items-center gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleOneByOne(inst)}
                              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            />
                            <span className="font-bold text-slate-800">Inst #{inst.number}</span>
                            <span className="text-slate-500">Due: {inst.dueDate}</span>
                            <span className="font-semibold text-slate-700">({formatCurrency(inst.amount)})</span>
                          </label>
                          {isChecked && (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                step="any"
                                value={entry.amount}
                                onChange={(e) =>
                                  setOneByOnePayments((prev) => ({
                                    ...prev,
                                    [inst.number]: { ...prev[inst.number], amount: e.target.value },
                                  }))
                                }
                                className="w-24 border border-slate-300 rounded-lg px-2 py-1 text-xs font-semibold bg-white"
                              />
                              <input
                                type="date"
                                value={entry.date}
                                onChange={(e) =>
                                  setOneByOnePayments((prev) => ({
                                    ...prev,
                                    [inst.number]: { ...prev[inst.number], date: e.target.value },
                                  }))
                                }
                                className="border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Auto-Calculated Due Days & Installments Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 block">Installments Paid</span>
                  <span className="font-bold text-emerald-700 text-sm">
                    {historicalSummary.paidCount} / {installmentSchedule.length}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 block">Due Till Today</span>
                  <span className="font-bold text-rose-700 text-sm">
                    {historicalSummary.dueCountTillToday} Installments ({historicalSummary.daysOverdue} days due)
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 block">Next Unpaid Due Date</span>
                  <span className="font-bold text-slate-900 text-sm">{historicalSummary.nextDueDate}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-500 block">Remaining Balance</span>
                  <span className="font-bold text-indigo-700 text-sm">{formatCurrency(historicalSummary.remainingAmount)}</span>
                </div>
              </div>
            </div>
          )}

          {recordStatus === 'completed' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 items-center">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                Full amount ({formatCurrency(calculation.totalPayable)}) will be marked Paid and loan status will be saved as <strong>Closed</strong>.
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Completion / Last Payment Date</label>
                <input
                  type="date"
                  value={lastPaymentDate}
                  onChange={(e) => setLastPaymentDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="w-full sm:w-auto min-h-11 px-5 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={(e) => handleSubmit(e, true)}
            className="w-full sm:w-auto min-h-11 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-sm sm:text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <HiCheckCircle className="w-4 h-4" />
            <span>{loading ? 'Saving...' : 'Save & Add Next Record'}</span>
          </button>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto min-h-11 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm sm:text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <HiUserPlus className="w-4 h-4" />
            <span>{loading ? 'Saving Customer...' : 'Save & View Directory'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateCustomer;
