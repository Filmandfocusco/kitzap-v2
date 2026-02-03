"use client";

import { useEffect, useState } from "react";

import { supabaseClient } from "../../lib/supabase/client";
import { useActiveShow } from "../../components/shows/ActiveShowProvider";

type Show = {
  id: string;
  name: string;
};

type MembershipRow = {
  show_id: string;
  shows?: {
    id: string;
    name: string;
  } | null;
};

export default function ShowsPage() {
  const { activeShowId, setActiveShowId } = useActiveShow();
  const [shows, setShows] = useState<Show[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "signed-out">(
    "loading",
  );

  useEffect(() => {
    let isActive = true;

    const loadShows = async () => {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        if (isActive) {
          setStatus("signed-out");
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
        data?.map((row: MembershipRow) => ({
          id: row.show_id ?? row.shows?.id ?? "",
          name: row.shows?.name ?? "Untitled Show",
        })) ?? [];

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

  if (status === "signed-out") {
    return (
      <section className="card">
        <h1>Shows</h1>
        <p>Sign in to view your shows.</p>
      </section>
    );
  }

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
