import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useConfirm } from '../context/ConfirmContext';
import {
  HiArrowDownTray,
  HiArrowUpTray,
  HiShieldCheck,
  HiDocumentText,
  HiTableCells,
  HiCheckCircle,
  HiExclamationCircle,
  HiExclamationTriangle,
  HiArrowPath,
  HiCloudArrowDown,
  HiCloudArrowUp,
  HiClock,
} from 'react-icons/hi2';

const ReportsBackup = () => {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState('export'); // 'export', 'import', 'backup'

  // History state
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Import state
  const [importType, setImportType] = useState('customers');
  const [importFile, setImportFile] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [columnMapping, setColumnMapping] = useState({});
  const [previewLoading, setPreviewLoading] = useState(false);
  const [importSuccess, setImportSuccess] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);

  // Restore state
  const [restoreFile, setRestoreFile] = useState(null);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restoreSuccess, setRestoreSuccess] = useState('');
  const [restoreError, setRestoreError] = useState('');

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.get('/reports/backup-history');
      setHistory(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const triggerBlobDownload = (data, filename, fallbackMime = 'application/octet-stream') => {
    const blob = new Blob([data], { type: data?.type || fallbackMime });
    if (typeof window !== 'undefined' && window.ReactNativeWebView) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = String(reader.result || '').split(',')[1] || '';
        window.ReactNativeWebView.postMessage(
          JSON.stringify({
            type: 'DOWNLOAD_FILE',
            filename,
            mimeType: blob.type || fallbackMime,
            base64,
          })
        );
      };
      reader.readAsDataURL(blob);
      return;
    }
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  // Export Trigger
  const handleExport = async (type, format) => {
    try {
      const response = await api.get('/reports/export', {
        params: { type, format },
        responseType: 'blob',
      });

      const filename = `${type}_${new Date().toISOString().split('T')[0]}.${format}`;
      triggerBlobDownload(response.data, filename);

      fetchHistory();
    } catch (err) {
      alert('Failed to download report. Please try again.');
    }
  };

  // Full Backup Download Trigger (JSON or Excel)
  const handleDownloadFullBackup = async (format = 'json') => {
    try {
      const response = await api.get('/reports/full-backup', {
        params: { format },
        responseType: 'blob',
      });

      const filename = `system_full_backup_${new Date().toISOString().split('T')[0]}.${format}`;
      triggerBlobDownload(response.data, filename);

      fetchHistory();
    } catch (err) {
      alert('Failed to generate full backup.');
    }
  };

  // Download Demo Import Template
  const handleDownloadDemoTemplate = async (format = 'csv') => {
    try {
      const response = await api.get('/reports/import-template', {
        params: { type: importType, format },
        responseType: 'blob',
      });
      triggerBlobDownload(response.data, `demo_${importType}_template.${format}`);
    } catch (err) {
      alert('Failed to download demo template.');
    }
  };

  // Preview Uploaded Import File (with optional custom column mapping)
  const handlePreviewUpload = async (e, customMapping = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!importFile) {
      setImportError('Please select a file to import');
      return;
    }

    try {
      setPreviewLoading(true);
      setImportError('');
      setImportSuccess('');

      const formData = new FormData();
      formData.append('file', importFile);
      formData.append('type', importType);
      if (customMapping) {
        formData.append('column_mapping', JSON.stringify(customMapping));
      }

      const res = await api.post('/reports/import-preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setPreviewData(res.data);
      setColumnMapping(res.data.suggested_mapping || {});
    } catch (err) {
      setImportError(err.response?.data?.message || 'Failed to read import file.');
      setPreviewData(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  // Confirm Import
  const handleConfirmImport = async () => {
    if (!previewData || !previewData.all_rows) return;

    const ok = await confirm({
      title: 'Confirm Data Import?',
      message: `Are you sure you want to import ${previewData.valid_count + previewData.warning_count} records into the live database?`,
      confirmText: 'Import Records',
      variant: 'warning',
    });
    if (!ok) {
      return;
    }

    try {
      setImporting(true);
      setImportError('');
      setImportSuccess('');

      const validRows = previewData.all_rows.filter((r) => r.status !== 'error');

      const res = await api.post('/reports/import-confirm', {
        type: importType,
        rows: validRows,
      });

      setImportSuccess(res.data.message || 'Import completed successfully!');
      setPreviewData(null);
      setImportFile(null);
      fetchHistory();
    } catch (err) {
      setImportError(err.response?.data?.message || 'Failed to confirm import.');
    } finally {
      setImporting(false);
    }
  };

  // Handle Full System Restore
  const handleRestore = async (e) => {
    e.preventDefault();
    if (!restoreFile) {
      setRestoreError('Please select a backup JSON file to restore');
      return;
    }

    if (replaceExisting) {
      const ok = await confirm({
        title: 'Overwrite Existing Records?',
        message: 'WARNING: "Replace all existing records" is selected. This will overwrite current records with the backup file data. Continue?',
        confirmText: 'Yes, Overwrite',
        variant: 'danger',
      });
      if (!ok) {
        return;
      }
    }

    try {
      setRestoreLoading(true);
      setRestoreError('');
      setRestoreSuccess('');

      const formData = new FormData();
      formData.append('file', restoreFile);
      formData.append('replace_existing', replaceExisting ? '1' : '0');

      const res = await api.post('/reports/restore', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setRestoreSuccess(res.data.message || 'Backup successfully restored!');
      setRestoreFile(null);
      fetchHistory();
    } catch (err) {
      setRestoreError(err.response?.data?.message || 'Restore failed. Please verify backup file structure.');
    } finally {
      setRestoreLoading(false);
    }
  };

  const exportCards = [
    {
      title: 'All Customers',
      desc: 'Customer registry with total loans, balances, and contact info',
      type: 'customers',
    },
    {
      title: 'All Customer Loans',
      desc: 'Complete loans given ledger with principal, interest, terms & due dates',
      type: 'loans',
    },
    {
      title: 'Customer Payments',
      desc: 'Detailed repayment log, receipt numbers, payment modes & remarks',
      type: 'customer_payments',
    },
    {
      title: 'All Clients',
      desc: 'Lenders registry with total borrowed amounts and return status',
      type: 'clients',
    },
    {
      title: 'Client Payments',
      desc: 'All return payment installments paid back to clients',
      type: 'client_payments',
    },
    {
      title: 'Transaction History',
      desc: 'Complete immutable double-entry journal with inflows & outflows',
      type: 'transactions',
    },
    {
      title: 'Dashboard Summary',
      desc: 'KPI financial snapshot, market amount, collections, and net profit',
      type: 'dashboard_summary',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Reports & Backup</h2>
          <p className="text-xs text-slate-500">Export financial data, preview and import spreadsheets, or backup & restore entire database</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab('export')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === 'export'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <HiArrowDownTray className="w-4 h-4" />
          <span>Export & Download</span>
        </button>

        <button
          onClick={() => setActiveTab('import')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === 'import'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <HiArrowUpTray className="w-4 h-4" />
          <span>Import & Upload</span>
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === 'backup'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <HiShieldCheck className="w-4 h-4" />
          <span>Full Backup & Restore</span>
        </button>
      </div>

      {/* TAB 1: EXPORT & DOWNLOAD */}
      {activeTab === 'export' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {exportCards.map((card) => (
              <div key={card.type} className="clean-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                    <HiDocumentText className="w-5 h-5 text-blue-500" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => handleExport(card.type, 'xlsx')}
                    className="flex-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition"
                  >
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => handleExport(card.type, 'csv')}
                    className="flex-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition"
                  >
                    CSV (.csv)
                  </button>
                  <button
                    onClick={() => handleExport(card.type, 'json')}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                  >
                    JSON
                  </button>
                </div>
              </div>
            ))}

            {/* Complete System Backup card */}
            <div className="clean-card p-5 bg-gradient-to-br from-blue-50 to-indigo-50/50 border-blue-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-blue-900">Complete System Backup</h3>
                  <HiShieldCheck className="w-6 h-6 text-blue-600" />
                </div>
                <p className="text-xs text-blue-800/80 mt-1">
                  Full snapshot of all customers, loans, clients, deposits, payments, settings and transaction ledger in Excel or portable JSON format.
                </p>
              </div>

              <div className="pt-4 mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadFullBackup('xlsx')}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  <HiTableCells className="w-4 h-4" />
                  <span>Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadFullBackup('json')}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  <HiCloudArrowDown className="w-4 h-4" />
                  <span>Backup (.json)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: IMPORT & UPLOAD DATA */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          <div className="clean-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Import Spreadsheets (Excel / CSV)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Download a demo template to see the exact column titles, or upload your file and map columns before saving.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadDemoTemplate('csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  <HiArrowDownTray className="w-3.5 h-3.5" />
                  <span>Demo (.csv)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDemoTemplate('xlsx')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition cursor-pointer"
                >
                  <HiTableCells className="w-3.5 h-3.5" />
                  <span>Demo (.xlsx)</span>
                </button>
              </div>
            </div>

            {importError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
                <HiExclamationCircle className="w-5 h-5 text-rose-500 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            {importSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
                <HiCheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                <span>{importSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePreviewUpload} className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Import Data Type *</label>
                <select
                  value={importType}
                  onChange={(e) => setImportType(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 bg-white"
                >
                  <option value="customers">Customers (with optional Loans)</option>
                  <option value="clients">Clients (with optional Borrowings)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select File (.csv or .json) *</label>
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  required
                  onChange={(e) => setImportFile(e.target.files[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={previewLoading || !importFile}
                  className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {previewLoading ? (
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <HiArrowUpTray className="w-4 h-4" />
                      <span>Upload & Preview Data</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Column / Title Mapping Card */}
          {previewData && previewData.target_fields && (
            <div className="clean-card p-5 space-y-4 border-l-4 border-l-blue-600">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Map File Columns / Titles</h4>
                  <p className="text-xs text-slate-500">
                    Match your uploaded file&apos;s column headers to system fields before importing
                  </p>
                </div>
                <button
                  type="button"
                  disabled={previewLoading}
                  onClick={() => handlePreviewUpload(null, columnMapping)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
                >
                  {previewLoading ? 'Checking...' : 'Apply Mapping & Re-Check'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {previewData.target_fields.map((field) => (
                  <div key={field.key} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="block font-semibold text-slate-700 mb-1">
                      {field.label} {field.required && <span className="text-rose-500">*</span>}
                    </label>
                    <select
                      value={columnMapping[field.key] || ''}
                      onChange={(e) =>
                        setColumnMapping((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">-- Not Mapped --</option>
                      {(previewData.detected_headers || []).map((hdr) => (
                        <option key={hdr} value={hdr}>
                          {hdr}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Import Preview Table */}
          {previewData && (
            <div className="clean-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Uploaded Data Validation Preview</h4>
                  <p className="text-xs text-slate-500">Review validation status before committing records to the database</p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {previewData.valid_count} Valid
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    {previewData.warning_count} Warnings
                  </span>
                  {previewData.error_count > 0 && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                      {previewData.error_count} Errors
                    </span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Name</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Validation Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewData.preview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="p-3 text-slate-400 font-mono text-[11px]">{row.row_index}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            row.status === 'valid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : row.status === 'warning'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">
                          {row.data.name || row.data.full_name || row.data.customer_name || '—'}
                        </td>
                        <td className="p-3 text-slate-600">
                          {row.data.phone || row.data.mobile || row.data.phone_number || '—'}
                        </td>
                        <td className="p-3 font-medium text-slate-900">
                          ₹{row.data.loan_amount || row.data.amount || row.data.amount_received || 0}
                        </td>
                        <td className="p-3 text-[11px]">
                          {row.errors?.length > 0 && (
                            <span className="text-rose-600 block">{row.errors.join(', ')}</span>
                          )}
                          {row.warnings?.length > 0 && (
                            <span className="text-amber-600 block">{row.warnings.join(', ')}</span>
                          )}
                          {row.errors?.length === 0 && row.warnings?.length === 0 && (
                            <span className="text-emerald-600">Ready to save</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Showing first 50 rows. Only valid and warning rows will be saved.
                </span>

                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importing || (previewData.valid_count === 0 && previewData.warning_count === 0)}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50 flex items-center gap-2"
                >
                  {importing ? 'Importing into Database...' : 'Confirm & Save Records'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FULL BACKUP & RESTORE */}
      {activeTab === 'backup' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Download Full Backup Box */}
            <div className="clean-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <HiCloudArrowDown className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Download Complete Backup</h3>
                    <p className="text-xs text-slate-500">Save a comprehensive, portable JSON copy</p>
                  </div>
                </div>

                <div className="mt-4 text-xs text-slate-600 space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <p className="font-semibold text-slate-800">Included in Full Backup:</p>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-500 text-[11px]">
                    <li>All Customers & Multi-Loan records</li>
                    <li>Complete Customer Payment history & receipts</li>
                    <li>All Clients & Borrowings history</li>
                    <li>All Return Payments made to clients</li>
                    <li>Recorded business expenses</li>
                    <li>Full immutable transaction ledger</li>
                    <li>System settings & opening balance</li>
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadFullBackup}
                className="mt-6 w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center justify-center gap-2"
              >
                <HiArrowDownTray className="w-4 h-4" />
                <span>Download Backup Now (.json)</span>
              </button>
            </div>

            {/* Restore Full Backup Box */}
            <div className="clean-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <HiCloudArrowUp className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Restore System Backup</h3>
                    <p className="text-xs text-slate-500">Restore records from a previously downloaded JSON backup</p>
                  </div>
                </div>

                {restoreError && (
                  <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                    {restoreError}
                  </div>
                )}

                {restoreSuccess && (
                  <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-semibold">
                    {restoreSuccess}
                  </div>
                )}

                <form onSubmit={handleRestore} id="restore-form" className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Select Backup JSON File *</label>
                    <input
                      type="file"
                      accept=".json"
                      required
                      onChange={(e) => setRestoreFile(e.target.files[0] || null)}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                    />
                  </div>

                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replaceExisting}
                        onChange={(e) => setReplaceExisting(e.target.checked)}
                        className="mt-0.5 rounded text-indigo-600 focus:ring-0"
                      />
                      <div>
                        <span className="font-bold text-amber-900">Replace/Overwrite existing data</span>
                        <p className="text-[11px] text-amber-700">
                          If unchecked, records will be safely merged without deleting current data.
                        </p>
                      </div>
                    </label>
                  </div>
                </form>
              </div>

              <button
                type="submit"
                form="restore-form"
                disabled={restoreLoading || !restoreFile}
                className="mt-6 w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {restoreLoading ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <HiShieldCheck className="w-4 h-4" />
                    <span>Upload & Restore Backup</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Backup & Restore Activity History */}
          <div className="clean-card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HiClock className="w-5 h-5 text-slate-400" />
                <h4 className="text-sm font-bold text-slate-900">Recent Backup & Export Activity</h4>
              </div>
              <button
                onClick={fetchHistory}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1"
              >
                <HiArrowPath className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {loadingHistory ? (
              <div className="p-6 text-center text-slate-400 text-xs">Loading activity log...</div>
            ) : history.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">No recorded backup activity yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Action Type</th>
                      <th className="p-3">File / Label</th>
                      <th className="p-3">Records Count</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70">
                        <td className="p-3 text-slate-600">{rec.created_at?.replace('T', ' ').substring(0, 19)}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            rec.type === 'backup'
                              ? 'bg-blue-50 text-blue-700'
                              : rec.type === 'restore'
                              ? 'bg-purple-50 text-purple-700'
                              : rec.type === 'import'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}>
                            {rec.type}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-slate-800">{rec.filename}</td>
                        <td className="p-3 font-semibold text-slate-900">{rec.records_count}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                            {rec.status}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 text-[11px]">{rec.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsBackup;
