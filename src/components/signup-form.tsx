"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);

  async function onGoogleSignIn() {
    setGoogleLoading(true);
    await signIn("google");
    setGoogleLoading(false);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    setLoading(false);

    if (!res.ok) {
      const body = await res.json();
      setError(body.error ?? "Unable to sign up");
      return;
    }

    router.push("/login");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <button
        type="button"
        onClick={onGoogleSignIn}
        className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        disabled={googleLoading || loading}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill="#4285F4"
            d="M21.805 12.23c0-.68-.061-1.334-.174-1.964H12v3.717h5.502a4.705 4.705 0 0 1-2.04 3.087v2.565h3.297c1.93-1.778 3.046-4.399 3.046-7.405z"
          />
          <path
            fill="#34A853"
            d="M12 22c2.76 0 5.075-.914 6.766-2.469l-3.297-2.565c-.914.613-2.083.974-3.47.974-2.67 0-4.93-1.802-5.737-4.226H2.857v2.648A10 10 0 0 0 12 22z"
          />
          <path
            fill="#FBBC05"
            d="M6.263 13.714A5.996 5.996 0 0 1 5.94 12c0-.595.103-1.173.286-1.714V7.638H2.857A10 10 0 0 0 2 12c0 1.61.386 3.131 1.07 4.472l3.193-2.758z"
          />
          <path
            fill="#EA4335"
            d="M12 6.06c1.5 0 2.847.516 3.907 1.531l2.93-2.93C17.07 3.02 14.756 2 12 2a10 10 0 0 0-9.143 5.638l3.369 2.648C7.066 7.862 9.327 6.06 12 6.06z"
          />
        </svg>
        {googleLoading ? "Redirecting..." : "Continue with Google"}
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-xs font-medium uppercase tracking-wide text-slate-400">
          <span className="bg-white px-2">or</span>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Name (optional)
        </label>
        <input
          type="text"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          type="email"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Password
        </label>
        <input
          type="password"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
        disabled={loading}
      >
        {loading ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
