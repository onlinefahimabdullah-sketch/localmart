"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/account/reset-password`,
      }
    );

    setLoading(false);
    if (resetError) {
      console.error("Password reset email error:", resetError);
      setError(resetError.message || "We couldn't send the reset email. Please try again later.");
      return;
    }

    setMessage("If an account exists for this email, a password reset link has been sent. Please check your inbox and spam folder.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-lg md:p-10">
        <Link href="/" className="text-2xl font-black text-emerald-700">LocalMart<span className="text-amber-500">.</span></Link>
        <h1 className="mt-9 text-3xl font-black">Forgot Password?</h1>
        <p className="mt-2 text-slate-500">Enter your account email and we will send you a secure password reset link.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="reset-email" className="mb-2 block text-sm font-semibold">Email Address</label>
            <input id="reset-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="example@email.com" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{message}</p>}

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-emerald-700 py-4 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Sending Link..." : "Send Reset Link"}
          </button>
        </form>

        <Link href="/account/login" className="mt-7 block text-center text-sm font-semibold text-emerald-700">← Back to Login</Link>
      </div>
    </main>
  );
}
