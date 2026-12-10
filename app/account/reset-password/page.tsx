"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError("This reset link may be invalid or expired. Please request a new one.");
      return;
    }

    setMessage("Your password has been updated successfully. You can now log in with your new password.");
    setPassword("");
    setConfirmPassword("");
    window.setTimeout(() => {
      router.replace("/account/login?password_reset=1");
      router.refresh();
    }, 1800);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-lg md:p-10">
        <Link href="/" className="text-2xl font-black text-emerald-700">LocalMart<span className="text-amber-500">.</span></Link>
        <h1 className="mt-9 text-3xl font-black">Set New Password</h1>
        <p className="mt-2 text-slate-500">Choose a strong password with at least 8 characters.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="new-password" className="mb-2 block text-sm font-semibold">New Password</label>
            <input id="new-password" required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label htmlFor="confirm-new-password" className="mb-2 block text-sm font-semibold">Confirm New Password</label>
            <input id="confirm-new-password" required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter password again" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{message}</p>}

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-emerald-700 py-4 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        <Link href="/account/login" className="mt-7 block text-center text-sm font-semibold text-emerald-700">Back to Login</Link>
      </div>
    </main>
  );
}
