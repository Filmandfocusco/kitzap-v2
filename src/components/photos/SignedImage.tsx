"use client";

import { useEffect, useState } from "react";

import { supabaseClient } from "../../lib/supabase/client";

type SignedImageProps = {
  showId: string;
  photoPath: string | null;
  alt: string;
  className?: string;
};

type SignedUrlResponse = {
  signedUrls: Array<{ path: string; signedUrl: string }>;
};

export const SignedImage = ({
  showId,
  photoPath,
  alt,
  className,
}: SignedImageProps) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchSignedUrl = async () => {
      if (!photoPath) {
        setSignedUrl(null);
        return;
      }

      const { data } = await supabaseClient.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        setErrorMessage("Missing session.");
        setSignedUrl(null);
        return;
      }

      const response = await fetch("/api/photos/sign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          showId,
          paths: [photoPath],
        }),
      });

      if (!response.ok) {
        setErrorMessage("Unable to load photo.");
        setSignedUrl(null);
        return;
      }

      const payload = (await response.json()) as SignedUrlResponse;
      const url = payload.signedUrls?.[0]?.signedUrl ?? null;

      setErrorMessage(null);
      setSignedUrl(url);
    };

    void fetchSignedUrl();
  }, [photoPath, showId]);

  if (!photoPath) {
    return null;
  }

  if (!signedUrl) {
    return (
      <div className={className}>
        {errorMessage ? (
          <span className="text-xs text-red-600">{errorMessage}</span>
        ) : (
          <span className="text-xs text-gray-500">Loading…</span>
        )}
      </div>
    );
  }

  return <img className={className} src={signedUrl} alt={alt} />;
};
