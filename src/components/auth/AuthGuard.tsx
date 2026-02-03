"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { supabaseClient } from "../../lib/supabase/client";

export const AuthGuard = () => {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      if (pathname === "/login" || pathname === "/signup") {
        return;
      }

      if (!supabaseClient) {
        return;
      }

      const { data } = await supabaseClient.auth.getSession();
      if (!data.session && isMounted) {
        router.replace("/login");
      }
    };

    void checkSession();

    return () => {
      isMounted = false;
    };
  }, [pathname, router]);

  return null;
};
