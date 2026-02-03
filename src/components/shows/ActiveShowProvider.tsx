"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ActiveShowContextValue = {
  activeShowId: string | null;
  setActiveShowId: (showId: string | null) => void;
};

const ActiveShowContext = createContext<ActiveShowContextValue | undefined>(
  undefined,
);

const ACTIVE_SHOW_COOKIE = "active_show_id";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const readCookieValue = (name: string) => {
  if (typeof document === "undefined") {
    return null;
  }

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.split("=")[1]) : null;
};

const writeCookieValue = (name: string, value: string | null) => {
  if (typeof document === "undefined") {
    return;
  }

  if (!value) {
    document.cookie = `${name}=; path=/; max-age=0`;
    return;
  }

  document.cookie = `${name}=${encodeURIComponent(
    value,
  )}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}`;
};

export const ActiveShowProvider = ({ children }: { children: ReactNode }) => {
  const [activeShowId, setActiveShowIdState] = useState<string | null>(null);

  useEffect(() => {
    const initialShowId = readCookieValue(ACTIVE_SHOW_COOKIE);
    if (initialShowId) {
      setActiveShowIdState(initialShowId);
    }
  }, []);

  const setActiveShowId = useCallback((showId: string | null) => {
    setActiveShowIdState(showId);
    writeCookieValue(ACTIVE_SHOW_COOKIE, showId);
  }, []);

  const value = useMemo(
    () => ({
      activeShowId,
      setActiveShowId,
    }),
    [activeShowId, setActiveShowId],
  );

  return (
    <ActiveShowContext.Provider value={value}>
      {children}
    </ActiveShowContext.Provider>
  );
};

export const useActiveShow = () => {
  const context = useContext(ActiveShowContext);
  if (!context) {
    throw new Error("useActiveShow must be used within ActiveShowProvider");
  }

  return context;
};
