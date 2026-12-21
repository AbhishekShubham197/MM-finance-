import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  HiBars3, 
  HiCalculator, 
  HiArrowRightOnRectangle,
  HiUserCircle,
  HiShieldCheck,
  HiKey,
  HiEllipsisVertical,
} from 'react-icons/hi2';
import CalculatorModal from '../common/CalculatorModal';
import FineSettingsModal from '../common/FineSettingsModal';
import ProfileSettingsModal from '../common/ProfileSettingsModal';

const Navbar = ({ onToggleSidebar, sidebarOpen }) => {
  const { user, logout } = useAuth();
  const [calcOpen, setCalcOpen] = useState(false);
  const [fineSettingsOpen, setFineSettingsOpen] = useState(false);
  const [profileSettingsOpen, setProfileSettingsOpen] = useState(false);
  const mobileActions = [
    ['Calculator', HiCalculator, () => setCalcOpen(true)],
    ['Fine settings', HiShieldCheck, () => setFineSettingsOpen(true)],
    ['Password & profile', HiKey, () => setProfileSettingsOpen(true)],
    ['Sign out', HiArrowRightOnRectangle, logout],
  ];

  return (
    <>
      <header className="mobile-app-bar h-16 bg-white border-b border-slate-200 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 lg:hidden"
            aria-label="Open navigation"
            aria-controls="finance-sidebar"
            aria-expanded={sidebarOpen}
          >
            <HiBars3 className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-sm font-semibold text-slate-900 tracking-tight sm:text-base">
              <span className="lg:hidden">MM Finance</span>
              <span className="hidden lg:inline">MM Finance Private Limited</span>
            </h1>
            <p className="hidden sm:block text-[11px] text-slate-500">
              Simple Credit Control & Transaction Ledger
            </p>
          </div>
        </div>

        <details className="finance-header-menu relative lg:hidden">
          <summary aria-label="Account and tools">
            <HiEllipsisVertical className="h-6 w-6" />
          </summary>
          <div className="finance-header-actions">
            {mobileActions.map(([label, Icon, action]) => (
              <button key={label} type="button" onClick={(event) => {
                event.currentTarget.closest('details').open = false;
                action();
              }}>
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </details>
        <div className="hidden lg:flex items-center gap-2 sm:gap-2.5">
          {/* Username & Password Profile Settings */}
          <button
            type="button"
            onClick={() => setProfileSettingsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold border border-blue-200/80 transition cursor-pointer"
            title="Change Username & Password"
          >
            <HiKey className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Password & Profile</span>
          </button>

          {/* Fine Settings */}
          <button
            type="button"
            onClick={() => setFineSettingsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold border border-amber-200/80 transition cursor-pointer"
            title="Configure Late Fine Rules"
          >
            <HiShieldCheck className="w-4 h-4 text-amber-600" />
            <span className="hidden sm:inline">Fine Settings</span>
          </button>

          {/* Quick Calculator */}
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
          >
            <HiCalculator className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Calculator</span>
          </button>

          {/* User & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <button
              type="button"
              onClick={() => setProfileSettingsOpen(true)}
              className="hidden md:flex items-center gap-1.5 text-xs text-slate-700 hover:text-blue-600 font-semibold transition cursor-pointer"
              title="Click to change username/password"
            >
              <HiUserCircle className="w-4 h-4 text-slate-400" />
              <span>{user?.name || 'Admin'}</span>
            </button>
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
            >
              <HiArrowRightOnRectangle className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* EMI Calculator modal */}
      <CalculatorModal isOpen={calcOpen} onClose={() => setCalcOpen(false)} />

      {/* Late Fine Settings Modal */}
      <FineSettingsModal isOpen={fineSettingsOpen} onClose={() => setFineSettingsOpen(false)} />

      {/* Admin Username & Password Settings Modal */}
      <ProfileSettingsModal isOpen={profileSettingsOpen} onClose={() => setProfileSettingsOpen(false)} />
    </>
  );
};

export default Navbar;
