import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, QuickLoginAccount } from '../types.ts';

const QUICK_ACCOUNTS_KEY = 'bl_quick_accounts';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  quickAccounts: QuickLoginAccount[];
  login: (identifier: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  quickLogin: (
    accountOrCreds:
      | QuickLoginAccount
      | { userId?: string; username: string; password?: string; quickToken?: string }
  ) => Promise<{ success: boolean; message?: string }>;
  removeQuickAccount: (userId: string) => void;
  register: (
    usernameOrData: string | { username: string; email?: string; phone?: string; password?: string },
    email?: string,
    phone?: string,
    password?: string
  ) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isAuthModalOpen: boolean;
  openAuthModal: (promptMessage?: string) => void;
  closeAuthModal: () => void;
  authPromptMessage: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function loadStoredQuickAccounts(): QuickLoginAccount[] {
  try {
    const raw = localStorage.getItem(QUICK_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QuickLoginAccount =>
        Boolean(item && typeof item.id === 'string' && typeof item.username === 'string' && typeof item.quickToken === 'string')
    );
  } catch {
    return [];
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [quickAccounts, setQuickAccounts] = useState<QuickLoginAccount[]>(() => loadStoredQuickAccounts());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authPromptMessage, setAuthPromptMessage] = useState<string>('');

  const persistQuickAccounts = useCallback((accounts: QuickLoginAccount[]) => {
    setQuickAccounts(accounts);
    try {
      localStorage.setItem(QUICK_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const saveQuickAccount = useCallback(
    (accountUser: User, quickToken?: string) => {
      if (!quickToken) return;
      setQuickAccounts((prev) => {
        const entry: QuickLoginAccount = {
          id: accountUser.id,
          username: accountUser.username,
          email: accountUser.email || undefined,
          avatar: accountUser.avatar,
          role: accountUser.role,
          quickToken,
          lastUsedAt: new Date().toISOString(),
        };
        const filtered = prev.filter(
          (a) => a.id !== accountUser.id && a.username.toLowerCase() !== accountUser.username.toLowerCase()
        );
        const next = [entry, ...filtered].slice(0, 6);
        try {
          localStorage.setItem(QUICK_ACCOUNTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const removeQuickAccount = useCallback(
    (userId: string) => {
      const next = quickAccounts.filter((a) => a.id !== userId);
      persistQuickAccounts(next);
    },
    [quickAccounts, persistQuickAccounts]
  );

  const checkUser = useCallback(async () => {
    try {
      const storedId = localStorage.getItem('bl_user_id');
      if (storedId) {
        const res = await fetch('/api/auth/me', {
          headers: { 'x-user-id': storedId },
        });
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
        } else {
          localStorage.removeItem('bl_user_id');
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch (e) {
      console.warn('Auth check failed:', e);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  const login = async (identifier: string, password?: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('bl_user_id', data.user.id);
        saveQuickAccount(data.user, data.quick_token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: data.message || 'Login failed' };
    } catch (e) {
      console.error('Login error:', e);
      return { success: false, message: 'Server connection failed' };
    }
  };

  const quickLogin = async (
    accountOrCreds:
      | QuickLoginAccount
      | { userId?: string; username: string; password?: string; quickToken?: string }
  ): Promise<{ success: boolean; message?: string }> => {
    const userId = 'id' in accountOrCreds ? accountOrCreds.id : accountOrCreds.userId;
    const username = accountOrCreds.username;
    const quickToken = 'quickToken' in accountOrCreds ? accountOrCreds.quickToken : undefined;
    const password = 'password' in accountOrCreds ? accountOrCreds.password : undefined;

    try {
      const res = await fetch('/api/auth/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          username,
          quick_token: quickToken,
          password,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('bl_user_id', data.user.id);
        saveQuickAccount(data.user, data.quick_token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      if (res.status === 401 && userId && !password) {
        removeQuickAccount(userId);
      }
      return { success: false, message: data.message || 'Quick Login credentials do not line up.' };
    } catch (e) {
      console.error('Quick login error:', e);
      return { success: false, message: 'Server connection failed' };
    }
  };

  const register = async (
    usernameOrData: string | { username: string; email?: string; phone?: string; password?: string },
    emailParam?: string,
    phoneParam?: string,
    passwordParam?: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      let body: any;
      if (typeof usernameOrData === 'object') {
        body = usernameOrData;
      } else {
        body = {
          username: usernameOrData,
          email: emailParam,
          phone: phoneParam,
          password: passwordParam,
        };
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('bl_user_id', data.user.id);
        saveQuickAccount(data.user, data.quick_token);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: data.message || 'Registration failed' };
    } catch (e) {
      console.error('Register error:', e);
      return { success: false, message: 'Server connection failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('bl_user_id');
    setUser(null);
  };

  const openAuthModal = (promptMessage?: string) => {
    setAuthPromptMessage(promptMessage || 'Unlock tactical scouting, note saving, and squad persistence.');
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        quickAccounts,
        login,
        quickLogin,
        removeQuickAccount,
        register,
        logout,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        authPromptMessage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
