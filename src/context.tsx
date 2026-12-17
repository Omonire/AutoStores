import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api } from './lib/api';
import type { Category, Settings, ToastMessage, User } from './lib/types';

const DEFAULT_SETTINGS: Settings = {
  site_name: 'AutoStore',
  tagline: 'DISCOVER. CONNECT. TRADE.',
  support_email: 'hello@autostore.test',
  announcement: '',
  currency: 'USD',
  allow_ads: '1',
  allow_premium: '1',
  demo_mode: '1',
};

const ONBOARDING_KEY = 'autostore_onboarding_v1';

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  settings: Settings;
  categories: Category[];
  refreshUser: () => Promise<User | null>;
  refreshSettings: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  logout: () => Promise<void>;
  toast: (type: ToastMessage['type'], message: string) => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
  onboardingOpen: boolean;
  startOnboarding: () => void;
  completeOnboarding: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const toastId = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((list) => list.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = ++toastId.current;
      setToasts((list) => [...list.slice(-3), { id, type, message }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast],
  );

  const refreshUser = useCallback(async () => {
    try {
      const data = await api<{ user: User | null }>('/api/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await api<{ settings: Settings }>('/api/settings');
      setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
    } catch {
      // Keep defaults when the request fails.
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const data = await api<{ categories: Category[] }>('/api/categories');
      setCategories(data.categories || []);
    } catch {
      // Keep the current list on failure.
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api<{ user: User | null }>('/api/auth/me'),
      api<{ settings: Settings }>('/api/settings'),
      api<{ categories: Category[] }>('/api/categories'),
    ]).then(([me, settingsResult, categoriesResult]) => {
      if (!active) return;
      if (me.status === 'fulfilled') setUser(me.value.user);
      if (settingsResult.status === 'fulfilled') {
        setSettings({ ...DEFAULT_SETTINGS, ...settingsResult.value.settings });
      }
      if (categoriesResult.status === 'fulfilled') setCategories(categoriesResult.value.categories || []);
      setAuthLoading(false);
    });
    let seen = false;
    try {
      seen = window.localStorage.getItem(ONBOARDING_KEY) === 'done';
    } catch {
      seen = false;
    }
    const timer = window.setTimeout(() => {
      if (active && !seen) setOnboardingOpen(true);
    }, 700);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // The local session is cleared even if the request fails.
    }
    setUser(null);
    toast('info', 'You have signed out.');
  }, [toast]);

  const startOnboarding = useCallback(() => setOnboardingOpen(true), []);
  const completeOnboarding = useCallback(() => {
    try {
      window.localStorage.setItem(ONBOARDING_KEY, 'done');
    } catch {
      // Ignore private-mode storage errors.
    }
    setOnboardingOpen(false);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authLoading,
      settings,
      categories,
      refreshUser,
      refreshSettings,
      refreshCategories,
      logout,
      toast,
      toasts,
      dismissToast,
      onboardingOpen,
      startOnboarding,
      completeOnboarding,
    }),
    [
      user,
      authLoading,
      settings,
      categories,
      refreshUser,
      refreshSettings,
      refreshCategories,
      logout,
      toast,
      toasts,
      dismissToast,
      onboardingOpen,
      startOnboarding,
      completeOnboarding,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
