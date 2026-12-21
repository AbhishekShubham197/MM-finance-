import React from 'react';

const Badge = ({ status, text }) => {
  const label = text || status;
  const s = (status || '').toLowerCase();

  let colorClasses = 'bg-slate-700/60 text-slate-300 border-slate-600/40';

  if (['active', 'approved', 'completed', 'paid', 'verified', 'posted'].includes(s)) {
    colorClasses = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  } else if (['pending', 'pending_approval', 'draft'].includes(s)) {
    colorClasses = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  } else if (['overdue', 'rejected', 'cancelled', 'blocked', 'reversed'].includes(s)) {
    colorClasses = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
  } else if (['closed', 'matured'].includes(s)) {
    colorClasses = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
  } else if (['partial'].includes(s)) {
    colorClasses = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${colorClasses}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5"></span>
      {label ? label.replace('_', ' ') : 'N/A'}
    </span>
  );
};

export default Badge;
