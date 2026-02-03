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

import {
  readActiveShowIdCookie,
  writeActiveShowIdCookie,
} from "../../lib/shows/activeShowCookie";

type ActiveShowContextValue = {
  activeShowId: string | null;
  setActiveShowId: (showId: string | null) => void;
};

const ActiveShowContext = createContext<ActiveShowContextValue | undefined>(
  undefined,
);

export const ActiveShowProvider = ({ children }: { children: ReactNode }) => {
  const [activeShowId, setActiveShowIdState] = useState<string | null>(null);

  useEffect(() => {
    const initialShowId = readActiveShowIdCookie();
    if (initialShowId) {
      setActiveShowIdState(initialShowId);
    }
  }, []);

  const setActiveShowId = useCallback((showId: string | null) => {
    setActiveShowIdState(showId);
    writeActiveShowIdCookie(showId);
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
