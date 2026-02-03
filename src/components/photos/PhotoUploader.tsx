"use client";

import { useState } from "react";

import { supabaseClient } from "../../lib/supabase/client";

type PhotoUploaderProps = {
  showId: string;
  entityType: "items" | "kits";
  entityId: string;
  onUploaded: (photoPath: string) => void;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  buttonLabel?: string;
};

export const PhotoUploader = ({
  showId,
  entityType,
  entityId,
  onUploaded,
  disabled = false,
  className,
  inputClassName,
  buttonLabel = "Upload photo",
}: PhotoUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setErrorMessage(null);

    const { data } = await supabaseClient.auth.getSession();
    const token = data.session?.access_token;

    if (!token) {
      setUploading(false);
      setErrorMessage("Missing session.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("showId", showId);
    formData.append("entityType", entityType);
    formData.append("entityId", entityId);

    const response = await fetch("/api/photos/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    setUploading(false);

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      setErrorMessage(payload?.error ?? "Unable to upload photo.");
      return;
    }

    const payload = (await response.json().catch(() => null)) as
      | { path?: string }
      | null;

    if (payload?.path) {
      onUploaded(payload.path);
    } else {
      setErrorMessage("Unable to upload photo.");
    }
  };

  return (
    <div className={className}>
      <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
        {buttonLabel}
        <input
          className={inputClassName}
          disabled={disabled || uploading}
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleUpload(file);
            }
          }}
        />
      </label>
      {uploading ? (
        <p className="mt-1 text-xs text-gray-500">Uploading…</p>
      ) : null}
      {errorMessage ? (
        <p className="mt-1 text-xs text-red-600">{errorMessage}</p>
      ) : null}
    </div>
  );
};
