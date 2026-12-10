"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (loginError) {
      setError("Email অথবা Password সঠিক নয়।");
      setLoading(false);
      return;
    }

    const { data, error: adminError } =
      await supabase.rpc("is_store_admin");

    if (adminError || data !== true) {
      await supabase.auth.signOut();
      setError("তোমার এই অ্যাকাউন্টে Admin Access নেই।");
      setLoading(false);
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f7f9f6] px-5 py-10">
      <div className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/[0.06]">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
            LocalMart
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Administration Portal
          </p>
        </div>

        <h2 className="mb-2 text-2xl font-semibold text-slate-950">
          Admin Login
        </h2>

        <p className="mb-6 text-sm text-slate-500">
          Sign in with your authorized administrator account.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full rounded-xl border border-slate-700 bg-[#f7f9f6] px-4 py-3 text-slate-950 outline-none focus:border-lime-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-600">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-700 bg-[#f7f9f6] px-4 py-3 text-slate-950 outline-none focus:border-lime-400"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-lime-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-lime-300 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Authorized administrators only.
        </p>
      </div>
    </main>
  );
}