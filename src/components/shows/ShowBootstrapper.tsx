"use client";

import { useEffect, useRef } from "react";

import { supabaseClient } from "../../lib/supabase/client";
import { useActiveShow } from "./ActiveShowProvider";

type BootstrapResponse = {
  showId?: string;
};

export const ShowBootstrapper = () => {
  const { activeShowId, setActiveShowId } = useActiveShow();
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let isActive = true;

    const ensureShow = async (accessToken: string, userId: string) => {
      const isSameUser = lastUserIdRef.current === userId;
      if (isSameUser && activeShowId) {
        return;
      }

      lastUserIdRef.current = userId;
      const response = await fetch("/api/shows/bootstrap", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as BootstrapResponse;
      if (!isActive) {
        return;
      }

      if (payload.showId && (!activeShowId || !isSameUser)) {
        setActiveShowId(payload.showId);
      }
    };

    const init = async () => {
      const { data } = await supabaseClient.auth.getSession();
      if (data.session) {
        await ensureShow(data.session.access_token, data.session.user.id);
      }
    };

    void init();

    const { data: authListener } = supabaseClient.auth.onAuthStateChange(
      (_event, session) => {
        if (session) {
          void ensureShow(session.access_token, session.user.id);
          return;
        }
        lastUserIdRef.current = null;
        setActiveShowId(null);
      },
    );

    return () => {
      isActive = false;
      authListener.subscription.unsubscribe();
    };
  }, [activeShowId, setActiveShowId]);

  return null;
};
