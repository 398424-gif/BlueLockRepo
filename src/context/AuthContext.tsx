import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, QuickLoginAccount } from '../types.ts';
import { apiFetch, setInMemoryAuthToken } from '../services/api.ts';

const SAVED_PROFILES_KEY = 'bl_saved_profiles';

interface AuthResult {
  success: boolean;
  message?: string;
  requiresPassword?: boolean;
  username?: string;
}

interface RegisterPayload {
  username: string;
  email?: string;
  phone?: string;
  password?: string;
  auto_login?: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  quickAccounts: QuickLoginAccount[];
  login: (identifier: string, password?: string) => Promise<AuthResult>;
  quickLogin: (
    accountOrCreds:
      | QuickLoginAccount
      | { userId?: string; username: string; password?: string }
  ) => Promise<AuthResult>;
  removeQuickAccount: (userId: string) => void;
  register: (
    usernameOrData: string | RegisterPayload,
    email?: string,
    phone?: string,
    password?: string
  ) => Promise<AuthResult>;
  logout: () => Promise<void>;
  isAuthModalOpen: boolean;
  openAuthModal: (promptMessage?: string) => void;
  closeAuthModal: () => void;
  authPromptMessage: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function loadStoredProfiles(): QuickLoginAccount[] {
  try {
    localStorage.removeItem('bl_user_id');
    localStorage.removeItem('bl_quick_accounts');
    const raw = localStorage.getItem(SAVED_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is QuickLoginAccount =>
          Boolean(item && typeof item.id === 'string' && typeof item.username === 'string')
      )
      .map((item) => ({
        id: item.id,
        username: item.username,
        email: item.email,
        avatar: item.avatar || '',
        role: item.role || 'egoist',
        hasQuickCookie: Boolean(item.hasQuickCookie),
        lastUsedAt: item.lastUsedAt || new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

async function storeBrowserCredential(username: string, password?: string) {
  if (!password || !username) return;
  try {
    const win = window as unknown as {
      PasswordCredential?: new (data: { id: string; password: string; name?: string }) => Credential;
    };
    if (typeof navigator !== 'undefined' && navigator.credentials?.store && win.PasswordCredential) {
      const cred = new win.PasswordCredential({
        id: username,
        password,
        name: username,
      });
      await navigator.credentials.store(cred);
    }
  } catch {
    // Ignore unsupported credential manager environments
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [quickAccounts, setQuickAccounts] = useState<QuickLoginAccount[]>(() => loadStoredProfiles());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authPromptMessage, setAuthPromptMessage] = useState<string>('');

  const persistProfiles = useCallback((accounts: QuickLoginAccount[]) => {
    const sanitized = accounts.map((acc) => ({
      id: acc.id,
      username: acc.username,
      email: acc.email,
      avatar: acc.avatar,
      role: acc.role,
      hasQuickCookie: Boolean(acc.hasQuickCookie),
      lastUsedAt: acc.lastUsedAt,
    }));
    setQuickAccounts(sanitized);
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const mergeServerRemembered = useCallback(
    (serverAccounts: QuickLoginAccount[]) => {
      const cookieIds = new Set(serverAccounts.map((a) => a.id));
      setQuickAccounts((prev) => {
        const mergedMap = new Map<string, QuickLoginAccount>();
        for (const srv of serverAccounts) {
          mergedMap.set(srv.id, { ...srv, hasQuickCookie: true });
        }
        for (const loc of prev) {
          if (!mergedMap.has(loc.id)) {
            mergedMap.set(loc.id, {
              ...loc,
              hasQuickCookie: cookieIds.has(loc.id),
            });
          }
        }
        const next = Array.from(mergedMap.values()).slice(0, 6);
        try {
          localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const upsertSavedProfile = useCallback((accountUser: User, hasQuickCookie = true) => {
    setQuickAccounts((prev) => {
      const entry: QuickLoginAccount = {
        id: accountUser.id,
        username: accountUser.username,
        email: accountUser.email || undefined,
        avatar: accountUser.avatar,
        role: accountUser.role,
        hasQuickCookie,
        lastUsedAt: new Date().toISOString(),
      };
      const filtered = prev.filter(
        (a) => a.id !== accountUser.id && a.username.toLowerCase() !== accountUser.username.toLowerCase()
      );
      const next = [entry, ...filtered].slice(0, 6);
      try {
        localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeQuickAccount = useCallback(
    (userId: string) => {
      const next = quickAccounts.filter((a) => a.id !== userId);
      persistProfiles(next);
      apiFetch('/api/auth/quick-accounts/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      }).catch(() => {});
    },
    [quickAccounts, persistProfiles]
  );

  const checkUser = useCallback(async () => {
    try {
      const res = await apiFetch('/api/auth/me');
      const data = await res.json();
      if (data.success) {
        setUser(data.user || null);
        if (Array.isArray(data.rememberedAccounts)) {
          mergeServerRemembered(data.rememberedAccounts);
        }
        if (data.user) {
          upsertSavedProfile(data.user, true);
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
  }, [mergeServerRemembered, upsertSavedProfile]);

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  const login = async (identifier: string, password?: string): Promise<AuthResult> => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        if (data.session_token) {
          setInMemoryAuthToken(data.session_token);
        }
        setUser(data.user);
        upsertSavedProfile(data.user, true);
        void storeBrowserCredential(data.user.username, password);
        setIsAuthModalOpen(false);
        return { success: true, username: data.user.username };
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
      | { userId?: string; username: string; password?: string }
  ): Promise<AuthResult> => {
    const userId = 'id' in accountOrCreds ? accountOrCreds.id : accountOrCreds.userId;
    const username = accountOrCreds.username;
    const password = 'password' in accountOrCreds ? accountOrCreds.password : undefined;

    try {
      const res = await apiFetch('/api/auth/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          username,
          password,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        if (data.session_token) {
          setInMemoryAuthToken(data.session_token);
        }
        setUser(data.user);
        upsertSavedProfile(data.user, true);
        void storeBrowserCredential(data.user.username, password);
        setIsAuthModalOpen(false);
        return { success: true, username: data.user.username };
      }
      if (data.requiresPassword && userId) {
        setQuickAccounts((prev) => {
          const next = prev.map((a) => (a.id === userId ? { ...a, hasQuickCookie: false } : a));
          try {
            localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
      return {
        success: false,
        requiresPassword: Boolean(data.requiresPassword),
        username,
        message: data.message || 'Quick Login credentials do not line up.',
      };
    } catch (e) {
      console.error('Quick login error:', e);
      return { success: false, message: 'Server connection failed' };
    }
  };

  const register = async (
    usernameOrData: string | RegisterPayload,
    emailParam?: string,
    phoneParam?: string,
    passwordParam?: string
  ): Promise<AuthResult> => {
    try {
      const body: RegisterPayload =
        typeof usernameOrData === 'object'
          ? usernameOrData
          : {
              username: usernameOrData,
              email: emailParam,
              phone: phoneParam,
              password: passwordParam,
            };

      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success && data.user) {
        upsertSavedProfile(data.user, true);
        void storeBrowserCredential(data.user.username, body.password);

        if (data.logged_in !== false && data.session_token) {
          setInMemoryAuthToken(data.session_token);
          setUser(data.user);
          setIsAuthModalOpen(false);
        }

        return { success: true, username: data.user.username };
      }
      return { success: false, message: data.message || 'Registration failed' };
    } catch (e) {
      console.error('Register error:', e);
      return { success: false, message: 'Server connection failed' };
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network failure on logout
    }
    setInMemoryAuthToken(null);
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
