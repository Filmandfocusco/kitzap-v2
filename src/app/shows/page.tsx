"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { supabaseClient } from "../../lib/supabase/client";
import { useActiveShow } from "../../components/shows/ActiveShowProvider";
import RequireAuth from "../../components/RequireAuth";

type Show = {
  id: string;
  name: string;
};

type MembershipRow = {
  show_id: string;
  shows: {
    id: string;
    name: string;
  }[] | null;
};

function ShowsPageContent() {
  const { activeShowId, setActiveShowId } = useActiveShow();
  const router = useRouter();
  const [shows, setShows] = useState<Show[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let isActive = true;

    const loadShows = async () => {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        if (isActive) {
          router.replace("/login");
        }
        return;
      }

      const { data, error } = await supabaseClient
        .from("show_members")
        .select("show_id, shows(id, name)")
        .eq("user_id", sessionData.session.user.id);

      if (error) {
        if (isActive) {
          setStatus("error");
        }
        return;
      }

      const mappedShows =
        data?.map((row) => {
          const show = row.shows?.[0];
          return {
            id: row.show_id ?? show?.id ?? "",
            name: show?.name ?? "Untitled Show",
          };
        }) ?? [];

      if (isActive) {
        setShows(mappedShows.filter((show) => show.id));
        setStatus("ready");
      }
    };

    void loadShows();

    return () => {
      isActive = false;
    };
  }, []);

  if (status === "error") {
    return (
      <section className="card">
        <h1>Shows</h1>
        <p>Unable to load shows right now.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h1>Shows</h1>
      {status === "loading" ? (
        <p>Loading shows...</p>
      ) : (
        <ul>
          {shows.length === 0 ? (
            <li>No shows yet.</li>
          ) : (
            shows.map((show) => {
              const isActive = show.id === activeShowId;
              return (
                <li key={show.id}>
                  <button
                    type="button"
                    onClick={() => setActiveShowId(show.id)}
                  >
                    {isActive ? "Active: " : ""}
                    {show.name}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </section>
  );
}

export default function ShowsPage() {
  return (
    <RequireAuth>
      <ShowsPageContent />
    </RequireAuth>
  );
}
