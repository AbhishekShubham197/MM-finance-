import React, { useState } from 'react';
import { Outlet, Navigate, NavLink } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';
import { DashboardShellSkeleton } from '../common/Skeleton';
import {
  HiSquares2X2,
  HiUsers,
  HiBriefcase,
  HiEllipsisHorizontal,
} from 'react-icons/hi2';

const DashboardLayout = () => {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return <DashboardShellSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const bottomNavItems = [
    { name: 'Home', path: '/', icon: HiSquares2X2 },
    { name: 'Customers', path: '/customers', icon: HiUsers },
    { name: 'Clients', path: '/clients', icon: HiBriefcase },
  ];

  return (
    <div className="finance-shell min-h-screen bg-slate-50 text-slate-900">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="finance-main flex-1 min-w-0 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav aria-label="Mobile navigation" className="finance-bottom lg:hidden">
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                isActive ? 'finance-destination is-active' : 'finance-destination'
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
        <button type="button" className="finance-destination" aria-expanded={sidebarOpen}
          aria-controls="finance-sidebar" onClick={() => setSidebarOpen(true)}>
          <HiEllipsisHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};

export default DashboardLayout;
