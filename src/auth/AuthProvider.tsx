import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient, type Identity } from '../api/client';
import { AuthContext, type AuthContextValue } from './context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [expires, setExpires] = useState<number | null>(null);
  const [authEpoch, setAuthEpoch] = useState(0);

  const clearSession = useCallback(() => {
    apiClient.setToken(null);
    setIdentity(null);
    setExpires(null);
    setAuthEpoch((value) => value + 1);
    void queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    apiClient.setUnauthorizedHandler(clearSession);
    return () => apiClient.setUnauthorizedHandler(null);
  }, [clearSession]);

  const login = useCallback(
    async (workspace: string, userLogin: string, password: string) => {
      const session = await apiClient.login(workspace, userLogin, password);
      await queryClient.cancelQueries();
      queryClient.clear();
      apiClient.setToken(session.access_token);
      setIdentity({ workspace: session.workspace, login: session.login, role: session.role });
      setExpires(session.expires);
      setAuthEpoch((value) => value + 1);
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      identity,
      expires,
      authEpoch,
      isAuthenticated: identity !== null,
      login,
      logout,
    }),
    [authEpoch, expires, identity, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
