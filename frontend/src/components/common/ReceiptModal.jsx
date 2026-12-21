import React from 'react';
import Modal from './Modal';
import { HiPrinter, HiArrowDownTray } from 'react-icons/hi2';
import { downloadReceiptPdf } from '../../utils/receiptPdf';

const ReceiptModal = ({ isOpen, onClose, data }) => {
  if (!data) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Payment Receipt" maxWidth="max-w-xl">
      <div id="printable-receipt" className="bg-slate-900 border border-slate-700/80 rounded-xl p-6 text-slate-200">
        {/* Company Header */}
        <div className="text-center pb-4 border-b border-slate-700">
          <h2 className="text-xl font-bold text-emerald-400 tracking-wider">MM FINANCE PRIVATE LIMITED</h2>
          <p className="text-xs text-slate-400 mt-0.5">Licensed Financial Services & Lending Business</p>
          <p className="text-xs text-slate-500">support@mmfinance.in</p>
          <div className="inline-block mt-2 px-3 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold uppercase tracking-wider border border-emerald-500/20">
            Official Payment Receipt
          </div>
        </div>

        {/* Receipt Meta */}
        <div className="grid grid-cols-2 gap-4 py-4 text-xs border-b border-slate-800">
          <div>
            <span className="text-slate-500 block">Receipt No:</span>
            <span className="font-mono font-semibold text-white text-sm">{data.receipt_number || data.repayment_code || 'RCP-0000'}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block">Payment Date:</span>
            <span className="font-semibold text-white">{data.date || data.payment_date || new Date().toISOString().split('T')[0]}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Customer Name:</span>
            <span className="font-semibold text-white text-sm">{data.customer_name || data.loan_given?.customer?.full_name || 'Valued Customer'}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block">Loan ID / Agreement:</span>
            <span className="font-mono text-emerald-400 font-semibold">{data.loan_code || data.loan_given?.loan_code || 'N/A'}</span>
          </div>
        </div>

        {/* Payment Breakdown Table */}
        <div className="py-4 border-b border-slate-800">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Payment Breakdown</p>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Principal Amount:</span>
              <span className="font-mono">₹{Number(data.principal_paid || data.principal_amount || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Interest Amount:</span>
              <span className="font-mono">₹{Number(data.interest_paid || data.interest_amount || 0).toLocaleString()}</span>
            </div>
            {Number(data.penalty_amount || 0) > 0 && (
              <div className="flex justify-between text-rose-400">
                <span>Late Fee / Penalty:</span>
                <span className="font-mono">₹{Number(data.penalty_amount).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-white text-base pt-2 border-t border-slate-700">
              <span>Total Received:</span>
              <span className="font-mono text-emerald-400">₹{Number(data.total_paid || data.total_amount || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Balance Status */}
        <div className="py-3 bg-slate-800/40 rounded-lg p-3 my-3 text-xs flex justify-between items-center">
          <div>
            <span className="text-slate-400 block">Payment Method:</span>
            <span className="font-semibold uppercase text-slate-200">{data.payment_method || 'Bank Transfer'}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block">Remaining Principal Due:</span>
            <span className="font-mono font-bold text-amber-400 text-sm">₹{Number(data.remaining_principal || data.loan_given?.principal_outstanding || 0).toLocaleString()}</span>
          </div>
        </div>

        {/* Footer & Signature */}
        <div className="pt-4 flex justify-between items-end text-xs text-slate-500">
          <div>
            <p>Authorized Cashier: <span className="text-slate-300 font-medium">Finance Accounts</span></p>
            <p className="text-[10px] text-slate-600 mt-1">Computer-generated receipt, valid without physical seal.</p>
          </div>
          <div className="text-center">
            <div className="w-24 h-8 border-b border-dashed border-slate-600 mb-1"></div>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Authorized Signatory</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
        >
          Close
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
        >
          <HiPrinter className="w-4 h-4" />
          Print
        </button>
        <button
          type="button"
          onClick={() => downloadReceiptPdf(data)}
          className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition shadow-lg shadow-emerald-600/30 cursor-pointer"
        >
          <HiArrowDownTray className="w-4 h-4" />
          Download PDF
        </button>
      </div>
    </Modal>
  );
};

export default ReceiptModal;
