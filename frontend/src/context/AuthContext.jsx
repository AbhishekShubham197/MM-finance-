import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.get('/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          setUser(null);
          setToken(null);
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/login', { email, password });
    const { token: authToken, user: authUser } = res.data;
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(authUser));
    setToken(authToken);
    setUser(authUser);
    return authUser;
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post('/logout');
      }
    } catch (e) {
      // ignore
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
    }
  };

  const can = (module, action = 'view') => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;

    // Check custom overrides
    if (user.custom_permissions && user.custom_permissions[module]) {
      if (typeof user.custom_permissions[module][action] !== 'undefined') {
        return Boolean(user.custom_permissions[module][action]);
      }
    }

    // Default role matrices
    const rolePermissions = {
      manager: {
        dashboard: { view: true },
        clients: { view: true, create: true, edit: true },
        customers: { view: true, create: true, edit: true },
        associates: { view: true },
        employees: { view: true },
        funds: { view: true },
        loans_given: { view: true, create: true, edit: true, approve: false },
        repayments: { view: true, create: true },
        loans_taken: { view: true },
        transactions: { view: true, create: true },
        expenses: { view: true, create: true },
        accounts: { view: true },
        reports: { view: true },
      },
      accountant: {
        dashboard: { view: true },
        clients: { view: true },
        customers: { view: true },
        repayments: { view: true, create: true },
        loans_given: { view: true },
        loans_taken: { view: true, create: true },
        transactions: { view: true, create: true, approve: true },
        expenses: { view: true, create: true, approve: true },
        accounts: { view: true, create: true, edit: true, transfer: true },
        reports: { view: true, export: true },
        profit_loss: { view: true, export: true },
      },
      associate: {
        dashboard: { view: true },
        clients: { view: true, create: true },
        customers: { view: true, create: true },
        loans_given: { view: true, create: true },
        repayments: { view: true },
        commissions: { view: true },
      },
      employee: {
        dashboard: { view: true },
        clients: { view: true, create: true },
        customers: { view: true, create: true },
        loans_given: { view: true, create: true },
        repayments: { view: true, create: true },
        expenses: { view: true, create: true },
      },
      customer: {
        dashboard: { view: true },
        loans_given: { view: true },
        repayments: { view: true },
      },
    };

    return Boolean(rolePermissions[user.role]?.[module]?.[action]);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser, can }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
