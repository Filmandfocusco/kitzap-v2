"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { supabaseClient } from "../lib/supabase/client";

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;

    supabaseClient.auth.getSession().then(({ data }) => {
      if (!alive) return;

      if (!data.session) {
        const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
        router.replace(`/login${next}`);
        return;
      }

      setReady(true);
    });

    return () => {
      alive = false;
    };
  }, [router, pathname]);

  if (!ready) return null;
  return <>{children}</>;
}
