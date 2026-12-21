import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import DashboardLayout from './components/layout/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateCustomer from './pages/CreateCustomer';
import Customers from './pages/Customers';
import CreateClient from './pages/CreateClient';
import Clients from './pages/Clients';
import ClientDetails from './pages/ClientDetails';
import ReportsBackup from './pages/ReportsBackup';

function App() {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={<DashboardLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="create-customer" element={<CreateCustomer />} />
              <Route path="customers" element={<Customers />} />
              <Route path="create-client" element={<CreateClient />} />
              <Route path="clients" element={<Clients />} />
              <Route path="clients/:id" element={<ClientDetails />} />
              <Route path="reports-backup" element={<ReportsBackup />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ConfirmProvider>
    </AuthProvider>
  );
}

export default App;
