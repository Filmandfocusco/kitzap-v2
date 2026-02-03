"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/app/lib/supabase-client";

type ShowContextValue = {
  activeShowId: string | null;
  setActiveShowId: (showId: string | null) => void;
};

const ShowContext = createContext<ShowContextValue | undefined>(undefined);

export function useShow() {
  const context = useContext(ShowContext);
  if (!context) {
    throw new Error("useShow must be used within a ShowProvider");
  }
  return context;
}

type ShowProviderProps = {
  children: React.ReactNode;
};

export default function ShowProvider({ children }: ShowProviderProps) {
  const pathname = usePathname();
  const [activeShowId, setActiveShowId] = useState<string | null>(null);

  useEffect(() => {
    if (pathname === "/login") {
      return;
    }

    let isMounted = true;

    const ensureShow = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        return;
      }

      const { data: memberships, error: membershipError } = await supabase
        .from("show_members")
        .select("show_id")
        .eq("user_id", user.id)
        .limit(1);

      if (membershipError) {
        return;
      }

      let showId = memberships?.[0]?.show_id ?? null;

      if (!showId) {
        const { data: showData, error: showError } = await supabase
          .from("shows")
          .insert({ name: "My First Show" })
          .select("id")
          .single();

        if (showError || !showData?.id) {
          return;
        }

        showId = showData.id;

        const { error: memberError } = await supabase.from("show_members").insert({
          show_id: showId,
          user_id: user.id,
          role: "owner",
        });

        if (memberError) {
          return;
        }
      }

      if (isMounted) {
        setActiveShowId(showId);
      }
    };

    ensureShow();

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const value = useMemo(
    () => ({
      activeShowId,
      setActiveShowId,
    }),
    [activeShowId]
  );

  return <ShowContext.Provider value={value}>{children}</ShowContext.Provider>;
}
