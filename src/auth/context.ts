import { createContext } from 'react';
import type { Identity } from '../api/client';

export type AuthContextValue = {
  identity: Identity | null;
  expires: number | null;
  authEpoch: number;
  isAuthenticated: boolean;
  login: (workspace: string, login: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
