"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { supabaseClient } from "../../lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const isSupabaseReady = Boolean(supabaseClient);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setLoading(true);

    if (!supabaseClient) {
      setErrorMessage(
        "Supabase is not configured. Check your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY env vars."
      );
      setLoading(false);
      return;
    }

    const { error } = await supabaseClient.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setStatusMessage(
      "Account created. If email confirmation is enabled, check your inbox."
    );
    router.push("/shows");
  };

  return (
    <section className="auth">
      <div className="card auth-card">
        <h1>Create account</h1>
        <p>Create your Kitzap account to start tracking gear.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>Email</span>
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>

          <label>
            <span>Password</span>
            <input
              autoComplete="new-password"
              minLength={6}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>

          {errorMessage ? (
            <div className="auth-message error">{errorMessage}</div>
          ) : null}
          {statusMessage ? (
            <div className="auth-message success">{statusMessage}</div>
          ) : null}

          <button disabled={loading || !isSupabaseReady} type="submit">
            {loading ? "Creating..." : "Create account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <Link href="/login" className="auth-link">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
