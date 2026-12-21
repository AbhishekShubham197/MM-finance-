import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  HiChartBar,
  HiCurrencyRupee,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiScale,
  HiPrinter,
} from 'react-icons/hi2';

const ProfitLoss = () => {
  const [statement, setStatement] = useState(null);
  const [customerInterest, setCustomerInterest] = useState([]);
  const [loanProfitability, setLoanProfitability] = useState([]);
  const [associateReport, setAssociateReport] = useState([]);
  const [activeTab, setActiveTab] = useState('statement');
  const [period, setPeriod] = useState('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStatement = async () => {
    setLoading(true);
    try {
      let url = `/reports/profit-loss?period=${period}`;
      if (period === 'custom' && startDate && endDate) {
        url += `&start_date=${startDate}&end_date=${endDate}`;
      }
      const res = await api.get(url);
      setStatement(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubReports = async () => {
    try {
      const [ciRes, lpRes, ascRes] = await Promise.all([
        api.get('/reports/customer-interest'),
        api.get('/reports/loan-profitability'),
        api.get('/reports/associate-commission'),
      ]);
      setCustomerInterest(ciRes.data || []);
      setLoanProfitability(lpRes.data || []);
      setAssociateReport(ascRes.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStatement();
    fetchSubReports();
  }, [period]);

  const handlePrint = () => {
    window.print();
  };

  const inc = statement?.income || {};
  const exp = statement?.expenses || {};
  const net = statement?.net_profit_loss || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Profit and Loss Financial Reports</h2>
          <p className="text-xs text-slate-400 mt-0.5">Strict accounting logic: interest income vs borrowing & operating overheads</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-900 border border-slate-700 rounded-xl p-1 text-xs">
            {['monthly', 'daily', 'yearly'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg capitalize transition font-medium ${
                  period === p ? 'bg-emerald-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium transition"
          >
            <HiPrinter className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 gap-6 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('statement')}
          className={`pb-3 transition relative ${
            activeTab === 'statement' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          P&L Income Statement
        </button>
        <button
          onClick={() => setActiveTab('customer_interest')}
          className={`pb-3 transition relative ${
            activeTab === 'customer_interest' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          Customer-wise Interest Income
        </button>
        <button
          onClick={() => setActiveTab('loan_profitability')}
          className={`pb-3 transition relative ${
            activeTab === 'loan_profitability' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          Loan-wise Profitability
        </button>
        <button
          onClick={() => setActiveTab('associate_commissions')}
          className={`pb-3 transition relative ${
            activeTab === 'associate_commissions' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          Associate Commission Ledger
        </button>
      </div>

      {/* Tab 1: P&L Statement */}
      {activeTab === 'statement' && (
        <div className="space-y-6">
          {/* Highlights summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-slate-800">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Operating Income</span>
              <h3 className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">₹{Number(inc.total_income || 0).toLocaleString()}</h3>
              <p className="text-xs text-slate-500 mt-1">Interest collected + late penalties + fees</p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Operating Expenses</span>
              <h3 className="text-2xl font-extrabold text-rose-400 font-mono mt-1">₹{Number(exp.total_expenses || 0).toLocaleString()}</h3>
              <p className="text-xs text-slate-500 mt-1">Borrowing interest + overheads + salaries</p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 glow-emerald">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Net Profit / Loss</span>
              <h3 className={`text-2xl font-extrabold font-mono mt-1 ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                ₹{Number(net).toLocaleString()}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Margin: {statement?.profit_margin_pct || 0}%</p>
            </div>
          </div>

          {/* Statement Detailed Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Income Side */}
            <div className="glass-card p-5 rounded-2xl border border-slate-800">
              <h3 className="text-sm font-bold text-emerald-400 tracking-wider uppercase mb-4 flex items-center gap-2">
                <HiArrowTrendingUp className="w-4 h-4" />
                Revenue & Income
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-800 text-slate-300">
                  <span>Interest Income Collected on Loans:</span>
                  <span className="font-mono font-bold text-white">₹{Number(inc.interest_income || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800 text-slate-300">
                  <span>Loan Processing & Origination Fees:</span>
                  <span className="font-mono font-bold text-white">₹{Number(inc.processing_fees || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800 text-slate-300">
                  <span>Late Repayment Penalties Collected:</span>
                  <span className="font-mono font-bold text-white">₹{Number(inc.late_penalty_income || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-3 text-sm font-bold text-emerald-400">
                  <span>Gross Operating Income:</span>
                  <span className="font-mono">₹{Number(inc.total_income || 0).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Expenses Side */}
            <div className="glass-card p-5 rounded-2xl border border-slate-800">
              <h3 className="text-sm font-bold text-rose-400 tracking-wider uppercase mb-4 flex items-center gap-2">
                <HiArrowTrendingDown className="w-4 h-4" />
                Expenses & Borrowing Costs
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-800 text-slate-300">
                  <span>Interest Expense on Borrowed Funds:</span>
                  <span className="font-mono font-bold text-rose-400">₹{Number(exp.interest_expense || 0).toLocaleString()}</span>
                </div>

                {/* Overhead Category breakdown */}
                {Object.entries(exp.operating_expenses_breakdown || {}).map(([cat, amt]) => (
                  <div key={cat} className="flex justify-between py-1.5 border-b border-slate-800/60 text-slate-400">
                    <span className="capitalize">{cat.replace('_', ' ')}:</span>
                    <span className="font-mono text-slate-200">₹{Number(amt).toLocaleString()}</span>
                  </div>
                ))}

                <div className="flex justify-between pt-3 text-sm font-bold text-rose-400">
                  <span>Total Expenses:</span>
                  <span className="font-mono">₹{Number(exp.total_expenses || 0).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Customer-wise Interest */}
      {activeTab === 'customer_interest' && (
        <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Customer ID</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Total Loans</th>
                  <th className="py-3 px-4">Principal Repaid</th>
                  <th className="py-3 px-4 text-right">Interest Income Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {customerInterest.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-400">{row.customer_code}</td>
                    <td className="py-2.5 px-4 font-semibold text-white">{row.full_name}</td>
                    <td className="py-2.5 px-4">{row.loans_count}</td>
                    <td className="py-2.5 px-4 font-mono">₹{Number(row.total_principal_repaid).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-400 text-right">
                      ₹{Number(row.total_interest_paid).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Loan-wise Profitability */}
      {activeTab === 'loan_profitability' && (
        <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Loan Code</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Principal Disbursed</th>
                  <th className="py-3 px-4">Processing Fee</th>
                  <th className="py-3 px-4">Interest Earned</th>
                  <th className="py-3 px-4">Principal Bal</th>
                  <th className="py-3 px-4 text-right">Gross Profit Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {loanProfitability.map((lp) => (
                  <tr key={lp.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-400">{lp.loan_code}</td>
                    <td className="py-2.5 px-4 text-white font-medium">{lp.customer_name}</td>
                    <td className="py-2.5 px-4 font-mono">₹{Number(lp.principal_amount).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">₹{Number(lp.processing_fee).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono text-emerald-400">₹{Number(lp.interest_earned).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono text-amber-400">₹{Number(lp.principal_outstanding).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-400 text-right">
                      ₹{Number(lp.gross_profit).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Associate Commissions */}
      {activeTab === 'associate_commissions' && (
        <div className="glass-card rounded-2xl overflow-hidden border border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Associate Code</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Commission Type</th>
                  <th className="py-3 px-4">Rate</th>
                  <th className="py-3 px-4">Total Payable</th>
                  <th className="py-3 px-4">Total Paid</th>
                  <th className="py-3 px-4 text-right">Outstanding Commission Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {associateReport.map((asc) => (
                  <tr key={asc.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono font-bold text-indigo-400">{asc.associate_code}</td>
                    <td className="py-2.5 px-4 text-white font-semibold">{asc.full_name}</td>
                    <td className="py-2.5 px-4 capitalize">{asc.commission_type?.replace('_', ' ')}</td>
                    <td className="py-2.5 px-4">{asc.commission_rate}%</td>
                    <td className="py-2.5 px-4 font-mono">₹{Number(asc.commission_payable).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono text-emerald-400">₹{Number(asc.commission_paid).toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-amber-400 text-right">
                      ₹{Number(asc.commission_outstanding).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfitLoss;
