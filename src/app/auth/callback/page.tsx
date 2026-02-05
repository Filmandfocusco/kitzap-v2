"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { supabaseClient } from "../../../lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    supabaseClient.auth.getSession().then(() => {
      router.replace("/shows");
    });
  }, [router]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="border border-neutral-200 rounded-2xl p-6">
        <h1 className="text-2xl font-semibold">Signing you in…</h1>
        <p className="text-neutral-600 mt-2">Please wait.</p>
      </div>
    </div>
  );
}
