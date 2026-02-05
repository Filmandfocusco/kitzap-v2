"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { supabaseClient } from "../lib/supabase/client";


export const AppNav = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;

    supabaseClient.auth.getSession().then(({ data }) => {
      if (!mounted) {
        return;
      }

      setAuthed(Boolean(data.session));
    });

    const { data: sub } = supabaseClient.auth.onAuthStateChange(
      (_event, session) => {
        setAuthed(Boolean(session));
      },
    );

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabaseClient.auth.signOut();
    router.push("/login");
  };

  const isActive = (href: string) => pathname?.startsWith(href);

  return (
    <div className="border-b border-neutral-200">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-semibold">
          Kitzap
        </Link>

        {authed === null ? null : authed ? (
          <div className="flex items-center gap-4 text-sm">
            <Link className={isActive("/shows") ? "underline" : ""} href="/shows">
              Shows
            </Link>
            <Link className={isActive("/scan") ? "underline" : ""} href="/scan">
              Scan
            </Link>
            <Link
              className={isActive("/ins-outs") ? "underline" : ""}
              href="/ins-outs"
            >
              Ins &amp; Outs
            </Link>
            <Link className={isActive("/kits") ? "underline" : ""} href="/kits">
              Kits
            </Link>
            <Link className={isActive("/items") ? "underline" : ""} href="/items">
              Items
            </Link>
            <button type="button" onClick={signOut} className="underline">
              Sign out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-4 text-sm">
            <Link className={isActive("/login") ? "underline" : ""} href="/login">
              Sign in
            </Link>
            <Link className={isActive("/signup") ? "underline" : ""} href="/signup">
              Create account
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
