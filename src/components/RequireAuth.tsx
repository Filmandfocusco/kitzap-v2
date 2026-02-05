"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { supabaseClient } from "../lib/supabase/client";

type RequireAuthProps = {
  children: ReactNode;
};

export const RequireAuth = ({ children }: RequireAuthProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabaseClient.auth.getSession().then(({ data }) => {
      if (!mounted) {
        return;
      }

      if (!data.session) {
        router.replace("/login");
      }

      setReady(true);
    });

    return () => {
      mounted = false;
    };
  }, [router, pathname]);

  if (!ready) {
    return null;
  }

  return <>{children}</>;
};
