import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const AuthProvider = ({ children }) => {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(localStorage.getItem('scmsc_token') || null);
  const [isAdmin, setIsAdmin] = useState(localStorage.getItem('scmsc_is_admin') === 'true');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) axios.defaults.headers.common['token'] = token;
    else delete axios.defaults.headers.common['token'];
  }, [token]);

  useEffect(() => {
    const checkAuth = async () => {
      if (!token) { setLoading(false); return; }
      try {
        const { data } = await axios.get(`${API}/api/auth/check`);
        if (data.success) {
          setUser(data.user);
          setIsAdmin(data.user.isAdmin || localStorage.getItem('scmsc_is_admin') === 'true');
        } else logout();
      } catch { logout(); }
      finally { setLoading(false); }
    };
    checkAuth();
  }, []);

  const _saveSession = (userData, token, adminFlag = false) => {
    setUser(userData);
    setToken(token);
    setIsAdmin(adminFlag);
    localStorage.setItem('scmsc_token', token);
    localStorage.setItem('scmsc_is_admin', adminFlag ? 'true' : 'false');
    axios.defaults.headers.common['token'] = token;
  };

  const login = async (email, password) => {
    const { data } = await axios.post(`${API}/api/auth/login`, { email, password });
    if (data.success) _saveSession(data.userData, data.token, false);
    return data;
  };

  const adminLoginFn = async (email, password, adminSecret) => {
    const { data } = await axios.post(`${API}/api/auth/admin-login`, { email, password, adminSecret });
    if (data.success) _saveSession(data.userData, data.token, true);
    return data;
  };

  const signup = async (payload) => {
    const { data } = await axios.post(`${API}/api/auth/signup`, payload);
    if (data.success) _saveSession(data.userData, data.token, false);
    return data;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setIsAdmin(false);
    localStorage.removeItem('scmsc_token');
    localStorage.removeItem('scmsc_is_admin');
    delete axios.defaults.headers.common['token'];
  };

  const updateUser = (u) => setUser(u);

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, loading, login, adminLoginFn, signup, logout, updateUser, API }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);