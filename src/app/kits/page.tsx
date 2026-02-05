"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useActiveShow } from "../../components/shows/ActiveShowProvider";
import { supabaseClient } from "../../lib/supabase/client";
import { PhotoUploader } from "../../components/photos/PhotoUploader";
import { SignedImage } from "../../components/photos/SignedImage";
import RequireAuth from "../../components/RequireAuth";

type Kit = {
  id: string;
  name: string;
  description: string | null;
  photo_path: string | null;
  created_at: string;
};

function KitsPageContent() {
  const { activeShowId } = useActiveShow();
  const router = useRouter();
  const [kits, setKits] = useState<Kit[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [createStatus, setCreateStatus] = useState<
    "idle" | "saving" | "error" | "success"
  >("idle");
  const [createError, setCreateError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");

  const canCreate = useMemo(
    () => Boolean(activeShowId && newName.trim()),
    [activeShowId, newName],
  );

  useEffect(() => {
    let isActive = true;

    const loadKits = async () => {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        if (isActive) {
          router.replace("/login");
        }
        return;
      }

      if (!activeShowId) {
        if (isActive) {
          setKits([]);
          setStatus("ready");
        }
        return;
      }

      const { data, error } = await supabaseClient
        .from("kits")
        .select("id, name, description, photo_path, created_at")
        .eq("show_id", activeShowId)
        .order("created_at", { ascending: true });

      if (error) {
        if (isActive) {
          setStatus("error");
        }
        return;
      }

      if (isActive) {
        setKits((data as Kit[]) ?? []);
        setStatus("ready");
      }
    };

    void loadKits();

    return () => {
      isActive = false;
    };
  }, [activeShowId, router]);

  const handleCreateKit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!activeShowId || !newName.trim()) {
      return;
    }

    setCreateStatus("saving");
    setCreateError(null);

    const { data, error } = await supabaseClient
      .from("kits")
      .insert({
        show_id: activeShowId,
        name: newName.trim(),
        description: newDescription.trim() || null,
      })
      .select("id, name, description, photo_path, created_at")
      .single();

    if (error || !data) {
      setCreateStatus("error");
      setCreateError("Unable to create kit right now.");
      return;
    }

    setKits((prev) => [...prev, data as Kit]);
    setNewName("");
    setNewDescription("");
    setCreateStatus("success");
  };

  const handlePhotoUploaded = async (kitId: string, path: string) => {
    if (!activeShowId) {
      return;
    }

    const { error } = await supabaseClient
      .from("kits")
      .update({ photo_path: path })
      .eq("id", kitId)
      .eq("show_id", activeShowId);

    if (error) {
      return;
    }

    setKits((prev) =>
      prev.map((kit) =>
        kit.id === kitId ? { ...kit, photo_path: path } : kit,
      ),
    );
  };

  if (status === "error") {
    return (
      <section className="card">
        <h1>Kits</h1>
        <p>Unable to load kits right now.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h1>Kits</h1>

      {!activeShowId ? (
        <p>Select a show to manage kits.</p>
      ) : (
        <>
          <form className="mt-4 space-y-3" onSubmit={handleCreateKit}>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700" htmlFor="kit-name">
                Kit name
              </label>
              <input
                id="kit-name"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Camera kit"
              />
            </div>
            <div className="space-y-1">
              <label
                className="text-sm font-medium text-gray-700"
                htmlFor="kit-description"
              >
                Description
              </label>
              <textarea
                id="kit-description"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                rows={3}
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                placeholder="Optional details for this kit"
              />
            </div>
            <button
              type="submit"
              className="rounded bg-black px-4 py-2 text-sm font-semibold text-white disabled:bg-gray-400"
              disabled={!canCreate || createStatus === "saving"}
            >
              {createStatus === "saving" ? "Creating…" : "Create kit"}
            </button>
            {createStatus === "error" ? (
              <p className="text-sm text-red-600">{createError}</p>
            ) : null}
            {createStatus === "success" ? (
              <p className="text-sm text-green-600">Kit created.</p>
            ) : null}
          </form>

          <div className="mt-6">
            {status === "loading" ? (
              <p>Loading kits...</p>
            ) : kits.length === 0 ? (
              <p>No kits yet.</p>
            ) : (
              <ul className="space-y-4">
                {kits.map((kit) => (
                  <li
                    key={kit.id}
                    className="rounded border border-gray-200 p-4"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2">
                        <h2 className="text-lg font-semibold">{kit.name}</h2>
                        {kit.description ? (
                          <p className="text-sm text-gray-600">
                            {kit.description}
                          </p>
                        ) : (
                          <p className="text-sm text-gray-500">
                            No description yet.
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-3 md:items-end">
                        {kit.photo_path ? (
                          <SignedImage
                            showId={activeShowId}
                            photoPath={kit.photo_path}
                            alt={`${kit.name} photo`}
                            className="h-24 w-24 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-24 w-24 items-center justify-center rounded border border-dashed border-gray-300 text-xs text-gray-500">
                            No photo
                          </div>
                        )}
                        <PhotoUploader
                          showId={activeShowId}
                          entityType="kits"
                          entityId={kit.id}
                          buttonLabel={
                            kit.photo_path ? "Change photo" : "Add photo"
                          }
                          onUploaded={(path) =>
                            void handlePhotoUploaded(kit.id, path)
                          }
                          inputClassName="block text-xs"
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default function KitsPage() {
  return (
    <RequireAuth>
      <KitsPageContent />
    </RequireAuth>
  );
}
