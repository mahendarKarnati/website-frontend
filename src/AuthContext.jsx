import { createContext, useCallback, useEffect, useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from './axiosConfig';
import { getApiErrorMessage } from './apiError';
import { notify } from './toast';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
    setError('');
  }, []);

  const restore = useCallback(async (signal) => {
    const token = localStorage.getItem('token');
    setError('');
    setIsLoading(Boolean(token));
    if (!token) {
      setUser(null);
      return;
    }

    let decoded;
    try {
      decoded = jwtDecode(token);
      if (!decoded.exp || decoded.exp * 1000 <= Date.now()) {
        logout();
        return;
      }
      const { data } = await api.get('/auth/me', { signal });
      if (!signal?.aborted && localStorage.getItem('token') === token) {
        setUser({ ...decoded, ...data, userId: data.id });
      }
    } catch (requestError) {
      if (signal?.aborted) return;
      if (!decoded || requestError.response?.status === 401) logout();
      else setError(getApiErrorMessage(requestError, 'Could not restore your session.'));
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    const controller = new AbortController();
    restore(controller.signal);
    return () => controller.abort();
  }, [restore]);

  useEffect(() => {
    const expire = () => {
      if (localStorage.getItem('token')) {
        logout();
        notify('Your session expired. Sign in again.', 'error');
      }
    };
    const timer = user?.exp ? setTimeout(expire, Math.max(0, user.exp * 1000 - Date.now())) : undefined;
    window.addEventListener('store:session-expired', expire);
    return () => {
      window.removeEventListener('store:session-expired', expire);
      clearTimeout(timer);
    };
  }, [logout, user?.exp]);

  const login = (token) => {
    const session = jwtDecode(token);
    localStorage.setItem('token', token);
    setUser(session);
    setError('');
    return session;
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading, error, retry: () => restore() }}>
      {children}
    </AuthContext.Provider>
  );
}

export function accountHome(user) {
  if (user?.passwordChangeRequired) return '/account/password';
  switch (String(user?.role || '').toLowerCase()) {
    case 'admin': return '/admin';
    case 'vendor': return '/vendor';
    case 'marketing_sales': return '/vendor-registration';
    default: return '/products';
  }
}
