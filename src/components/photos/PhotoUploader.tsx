"use client";

import { useState } from "react";

import { supabaseClient } from "../../lib/supabase/client";

type PhotoUploaderProps = {
  showId: string;
  onUploaded: (photoPath: string) => void;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  buttonLabel?: string;
};

const BUCKET_NAME = "kitzap-photos";

export const PhotoUploader = ({
  showId,
  onUploaded,
  disabled = false,
  className,
  inputClassName,
  buttonLabel = "Upload photo",
}: PhotoUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    const extension = file.name.split(".").pop() ?? "jpg";
    const filename = `${crypto.randomUUID()}.${extension}`;
    const path = `${showId}/${filename}`;

    setUploading(true);
    setErrorMessage(null);

    const { data, error } = await supabaseClient.storage
      .from(BUCKET_NAME)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });

    setUploading(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (data?.path) {
      onUploaded(data.path);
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
