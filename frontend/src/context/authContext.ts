import { createContext } from 'react';
import type { RoleName, User } from '../types';
import type { RegistrationData } from '../api/auth.api';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: RegistrationData) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => void;
  hasRole: (...roles: RoleName[]) => boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);