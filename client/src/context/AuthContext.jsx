import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authStorage } from '../lib/authStorage';
import { authApi } from '../api/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(authStorage.getToken()));
  const [sessionError, setSessionError] = useState('');

  const verifySession = useCallback(async (isCancelled = () => false) => {
    const token = authStorage.getToken();
    if (!token) {
      if (!isCancelled()) {
        setUser(null);
        setSessionError('');
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setSessionError('');
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await authApi.getMe();
        if (!isCancelled() && response?.data?.user) {
          setUser(response.data.user);
          setSessionError('');
        }
        break;
      } catch (error) {
        console.warn('Session verification failed:', error.message);
        if (error?.status === 401 || error?.status === 403 || error?.response?.status === 401) {
          authStorage.removeToken();
          if (!isCancelled()) {
            setUser(null);
            setSessionError('');
          }
          break;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 900));
          if (isCancelled()) break;
        } else if (!isCancelled()) {
          setSessionError(
            error?.message || 'Server is waking up or unreachable. Please retry.'
          );
        }
      }
    }
    if (!isCancelled()) {
      setLoading(false);
    }
  }, []);

  // Bootstrap session from stored token
  useEffect(() => {
    let isMounted = true;
    verifySession(() => !isMounted);
    return () => {
      isMounted = false;
    };
  }, [verifySession]);

  // Listen for global auth:unauthorized events dispatched from API client
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    if (res?.data?.token && res?.data?.user) {
      authStorage.setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error('Unexpected response format during login');
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const res = await authApi.signup({ name, email, password });
    if (res?.data?.token && res?.data?.user) {
      authStorage.setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error('Unexpected response format during signup');
  }, []);

  const loginWithGoogle = useCallback(async (authData) => {
    const payload =
      typeof authData === 'string'
        ? { credential: authData }
        : authData?.accessToken
        ? { accessToken: authData.accessToken }
        : { credential: authData?.credential || '' };
    const res = await authApi.googleLogin(payload);
    if (res?.data?.token && res?.data?.user) {
      authStorage.setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error('Unexpected response format during Google login');
  }, []);

  const setAuthSession = useCallback((token, userData) => {
    if (token) authStorage.setToken(token);
    if (userData) setUser(userData);
  }, []);

  const logout = useCallback(() => {
    authStorage.removeToken();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (updateData) => {
    const res = await authApi.updateProfile(updateData);
    if (res?.data?.token) {
      authStorage.setToken(res.data.token);
    }
    if (res?.data?.user) {
      setUser(res.data.user);
      return res.data.user;
    }
    return null;
  }, []);

  const value = {
    user,
    loading,
    sessionError,
    isAuthenticated: !!user,
    retryAuth: () => verifySession(() => false),
    login,
    loginWithGoogle,
    setAuthSession,
    signup,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
