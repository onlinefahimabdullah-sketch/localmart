"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.resolve().then(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("verified") === "1") {
        setMessage("Email verified successfully. You can now log in.");
      }
      if (params.get("error") === "auth_callback") {
        setError("Email verification or password reset link is invalid or expired. Please try again.");
      }
      if (params.get("password_reset") === "1") {
        setMessage("Your password has been updated. Please log in with your new password.");
      }
    });
  }, []);
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);

    if (loginError) {
      setError(loginError.message.toLowerCase().includes("email not confirmed")
        ? "Please confirm your email address before logging in."
        : "Email or password is incorrect.");
      return;
    }
    const requestedNext = new URLSearchParams(window.location.search).get("next");
    const nextPath =
      requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
        ? requestedNext
        : "/account/dashboard";
    router.replace(nextPath);
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-lg md:p-10">
        <Link href="/" className="text-2xl font-black text-emerald-700">LocalMart<span className="text-amber-500">.</span></Link>
        <h1 className="mt-9 text-3xl font-black">Welcome Back!</h1>
        <p className="mt-2 text-slate-500">Login to your LocalMart account.</p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold">Email Address</label>
            <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@email.com" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold">Password</label>
            <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div className="text-right">
            <Link href="/account/forgot-password" className="text-sm font-semibold text-emerald-700">Forgot Password?</Link>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{message}</p>}

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-emerald-700 py-4 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Signing In..." : "Login"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-500">
          Do not have an account? <Link href="/account/register" className="font-bold text-emerald-700">Create Account</Link>
        </p>
        <Link href="/" className="mt-7 block text-center text-sm text-slate-500 hover:text-emerald-700">← Back to Home</Link>
      </div>
    </main>
  );
}