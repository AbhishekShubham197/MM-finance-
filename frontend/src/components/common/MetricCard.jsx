import React from 'react';

const MetricCard = ({ title, value, subtext, icon: Icon, color = 'emerald', glow = false, badge }) => {
  const colorMap = {
    emerald: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/20',
      glow: 'glow-emerald',
    },
    indigo: {
      bg: 'bg-indigo-500/10',
      text: 'text-indigo-400',
      border: 'border-indigo-500/20',
      glow: 'glow-indigo',
    },
    amber: {
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/20',
      glow: 'glow-amber',
    },
    rose: {
      bg: 'bg-rose-500/10',
      text: 'text-rose-400',
      border: 'border-rose-500/20',
      glow: '',
    },
    blue: {
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/20',
      glow: '',
    },
    purple: {
      bg: 'bg-purple-500/10',
      text: 'text-purple-400',
      border: 'border-purple-500/20',
      glow: '',
    },
  };

  const scheme = colorMap[color] || colorMap.emerald;

  return (
    <div className={`glass-card p-5 rounded-2xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-slate-600/50 ${glow ? scheme.glow : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <h3 className="text-2xl font-bold text-white mt-1 tracking-tight">{value}</h3>
          {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
        </div>
        <div className={`p-3 rounded-xl ${scheme.bg} ${scheme.text} border ${scheme.border}`}>
          {Icon && <Icon className="w-6 h-6" />}
        </div>
      </div>
      {badge && (
        <div className="mt-3 pt-3 border-t border-slate-700/50 flex items-center justify-between text-xs">
          <span className="text-slate-400">{badge.label}</span>
          <span className={`font-semibold ${scheme.text}`}>{badge.value}</span>
        </div>
      )}
    </div>
  );
};

export default MetricCard;
