import { useEffect, useState, type ReactNode } from 'react';
import { SESSION_EXPIRED_EVENT, TOKEN_KEY } from '../api/axiosClient';
import {
  fetchProfile,
  loginRequest,
  registerRequest,
  type RegistrationData,
} from '../api/auth.api';
import { AuthContext } from './authContext';
import type { RoleName, User } from '../types';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // true while we check a saved token on first load
  const [loading, setLoading] = useState<boolean>(() => !!localStorage.getItem(TOKEN_KEY));

  // Restore the session after a page refresh
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;

    let cancelled = false;
    fetchProfile()
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Any API call that comes back 401 ends the session
  useEffect(() => {
    const handleExpired = () => {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.setItem('sessionExpired', '1');
      setUser(null);
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  const completeLogin = async (jwt: string) => {
    localStorage.setItem(TOKEN_KEY, jwt);
    try {
      setUser(await fetchProfile());
    } catch (error) {
      localStorage.removeItem(TOKEN_KEY);
      throw error;
    }
  };

  const login = async (identifier: string, password: string) => {
    const { jwt } = await loginRequest(identifier, password);
    await completeLogin(jwt);
  };

  const register = async (data: RegistrationData) => {
    const { jwt } = await registerRequest(data);
    await completeLogin(jwt);
  };

  const refreshProfile = async () => {
    setUser(await fetchProfile());
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const hasRole = (...roles: RoleName[]) => !!user?.role && roles.includes(user.role.name);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, refreshProfile, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}