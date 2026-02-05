"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { supabaseClient } from "../lib/supabase/client";

export default function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;

    supabaseClient.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setAuthed(Boolean(data.session));
    });

    const { data: sub } = supabaseClient.auth.onAuthStateChange(
      (_evt, session) => {
        setAuthed(Boolean(session));
      },
    );

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await supabaseClient.auth.signOut();
    router.push("/login");
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  const linkClass = (href: string) =>
    `px-2 py-1 rounded-lg ${isActive(href) ? "underline" : "hover:underline"}`;

  return (
    <div className="border-b border-neutral-200">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold">
          Kitzap
        </Link>

        {authed === null ? (
          <div className="text-sm text-neutral-500">Loading…</div>
        ) : authed ? (
          <nav className="flex items-center gap-2 text-sm">
            <Link className={linkClass("/shows")} href="/shows">
              Shows
            </Link>
            <Link className={linkClass("/scan")} href="/scan">
              Scan
            </Link>
            <Link className={linkClass("/ins-outs")} href="/ins-outs">
              Ins &amp; Outs
            </Link>
            <Link className={linkClass("/kits")} href="/kits">
              Kits
            </Link>
            <Link className={linkClass("/items")} href="/items">
              Items
            </Link>

            <button
              onClick={() => void signOut()}
              className="rounded-lg px-2 py-1 hover:underline"
              type="button"
            >
              Sign out
            </button>
          </nav>
        ) : (
          <nav className="flex items-center gap-2 text-sm">
            <Link className={linkClass("/login")} href="/login">
              Sign in
            </Link>
            <Link className={linkClass("/signup")} href="/signup">
              Create account
            </Link>
          </nav>
        )}
      </div>
    </div>
  );
}
