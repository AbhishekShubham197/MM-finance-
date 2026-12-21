import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/logo.jpg';
import {
  HiSquares2X2,
  HiUserPlus,
  HiUsers,
  HiBuildingOffice2,
  HiBriefcase,
  HiArrowDownTray,
  HiArrowRightOnRectangle,
  HiXMark,
  HiKey,
  HiCog6Tooth,
} from 'react-icons/hi2';
import ProfileSettingsModal from '../common/ProfileSettingsModal';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: HiSquares2X2 },
    { name: 'Create Customer', path: '/create-customer', icon: HiUserPlus },
    { name: 'Customer Details', path: '/customers', icon: HiUsers },
    { name: 'Create Client', path: '/create-client', icon: HiBuildingOffice2 },
    { name: 'Client Details', path: '/clients', icon: HiBriefcase },
    { name: 'Reports & Backup', path: '/reports-backup', icon: HiArrowDownTray },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside id="finance-sidebar" className={`fixed top-0 left-0 z-40 h-dvh w-64 bg-white border-r border-slate-200 transition-transform duration-300 lg:visible lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : 'invisible -translate-x-full'
      }`}>
        <div className="flex flex-col h-full">
          {/* Logo & Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src={logo} alt="MM Finance" className="w-10 h-10 object-contain rounded-lg shrink-0" />
              <div className="truncate">
                <span className="font-bold text-slate-900 text-sm tracking-tight block leading-tight truncate">MM FINANCE</span>
                <span className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase block truncate">Private Limited</span>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close navigation"
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg lg:hidden shrink-0"
            >
              <HiXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Main Menu
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onClose();
                setProfileOpen(true);
              }}
              className="flex w-full items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all text-left"
            >
              <HiCog6Tooth className="w-5 h-5 flex-shrink-0" />
              <span>Settings</span>
            </button>
          </nav>

          {/* User info & Logout at bottom */}
          <div className="p-3.5 border-t border-slate-100 bg-slate-50/70">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition cursor-pointer"
                title="Click to edit username & password"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                  {user?.name ? user.name[0].toUpperCase() : 'A'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{user?.name || 'Administrator'}</p>
                  <p className="text-[10px] text-blue-600 font-medium">Edit Credentials →</p>
                </div>
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  title="Password & Profile"
                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                >
                  <HiKey className="w-4 h-4" />
                </button>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                >
                  <HiArrowRightOnRectangle className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Admin Username & Password Settings Modal */}
      <ProfileSettingsModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
};

export default Sidebar;
