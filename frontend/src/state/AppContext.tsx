"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { account, balance, notifications } from "@/api";
import type { LoginInput, RegisterInput, User } from "@/types";

type ToastTone = "neutral" | "warn";

type Toast = {
  message: string;
  tone: ToastTone;
  key: number;
};

// Everything the pages and the header share.
type AppState = {
  currentUser: User | null;
  credits: number;
  unreadCount: number;
  ready: boolean;
  toast: Toast | null;
  showToast: (message: string, tone?: ToastTone) => void;
  refresh: () => Promise<User | null>;
  login: (input: LoginInput) => Promise<User | null>;
  register: (input: RegisterInput) => Promise<User | null>;
  logout: () => Promise<void>;
  switchPersona: (id: string) => Promise<User | null>;
};

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [credits, setCredits] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [ready, setReady] = useState(false);
  // Goes up after every long-poll answer, so the next wait starts.
  const [pollTick, setPollTick] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = "neutral") => {
    setToast({ message: message, tone: tone, key: Date.now() });
  }, []);

  // The toast hides itself after a few seconds.
  useEffect(() => {
    if (toast === null) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  // Loads the user, the credits and the unread number again.
  // Pages call this after anything that changes them (offers, deals, top-up).
  const refresh = useCallback(async () => {
    let user: User | null = null;
    try {
      user = await account.me();
    } catch (error) {
      user = null;
    }
    setCurrentUser(user);

    if (user === null) {
      setCredits(0);
      setUnreadCount(0);
      return null;
    }

    try {
      const result = await balance.get();
      setCredits(result.credits);
    } catch (error) {
      setCredits(0);
    }

    try {
      const unread = await notifications.unreadCount();
      setUnreadCount(unread);
    } catch (error) {
      setUnreadCount(0);
    }
    return user;
  }, []);

  // Runs once when the app opens.
  useEffect(() => {
    refresh().then(() => setReady(true));
  }, [refresh]);

  // Long polling: ask the Notification service "tell me when my unread number is no longer N".
  // The service holds the request open until something happens (or ~25 seconds), so the bell
  // updates at once without asking over and over. Only the real service has this call.
  useEffect(() => {
    const wait = notifications.waitForChange;
    if (currentUser === null || !wait) {
      return;
    }
    let stopped = false;
    wait(unreadCount)
      .then((count) => {
        if (stopped) {
          return;
        }
        setUnreadCount(count);
        if (count !== unreadCount) {
          // News usually means credits moved too (deal bonus, refund).
          balance.get().then((result) => setCredits(result.credits)).catch(() => undefined);
        }
        setPollTick((tick) => tick + 1);
      })
      .catch(() => {
        // The service is down or the session ended: try again in a few seconds.
        if (!stopped) {
          setTimeout(() => setPollTick((tick) => tick + 1), 5000);
        }
      });
    return () => {
      stopped = true;
    };
  }, [currentUser, unreadCount, pollTick]);

  async function login(input: LoginInput) {
    await account.login(input);
    return refresh();
  }

  async function register(input: RegisterInput) {
    await account.register(input);
    return refresh();
  }

  async function logout() {
    await account.logout();
    await refresh();
  }

  async function switchPersona(id: string) {
    if (account.switchPersona) {
      await account.switchPersona(id);
    }
    return refresh();
  }

  const value: AppState = {
    currentUser: currentUser,
    credits: credits,
    unreadCount: unreadCount,
    ready: ready,
    toast: toast,
    showToast: showToast,
    refresh: refresh,
    login: login,
    register: register,
    logout: logout,
    switchPersona: switchPersona,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// Pages call useApp() to get the shared state.
export function useApp(): AppState {
  const context = useContext(AppContext);
  if (context === null) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return context;
}
