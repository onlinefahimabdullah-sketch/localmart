"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ChangePasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (password.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("New passwords do not match.");
      return;
    }
    if (password === current) {
      setError("Your new password must be different from your current password.");
      return;
    }

    setLoading(true);
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user?.email) {
      setLoading(false);
      router.replace("/account/login?next=/account/change-password");
      return;
    }

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: authData.user.email,
      password: current,
    });

    if (verifyError) {
      setLoading(false);
      setError("Your current password is incorrect.");
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(updateError.message || "Password could not be updated. Please try again.");
      return;
    }

    setMessage("Your password has been changed successfully.");
    setCurrent("");
    setPassword("");
    setConfirm("");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-xl">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">Change Password</h1>
        <p className="mb-8 text-slate-500">Verify your current password before choosing a new one.</p>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl bg-white p-6 shadow-sm">
          <div>
            <label htmlFor="current-password" className="mb-2 block font-semibold">Current Password</label>
            <input id="current-password" type="password" autoComplete="current-password" required value={current} onChange={(event) => setCurrent(event.target.value)} className="w-full rounded-lg border p-3" />
          </div>
          <div>
            <label htmlFor="new-password" className="mb-2 block font-semibold">New Password</label>
            <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border p-3" />
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-2 block font-semibold">Confirm New Password</label>
            <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={(event) => setConfirm(event.target.value)} className="w-full rounded-lg border p-3" />
          </div>

          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}

          <button type="submit" disabled={loading} className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white disabled:opacity-50">
            {loading ? "Updating Password..." : "Update Password"}
          </button>
          <Link href="/account/dashboard" className="block text-center text-sm font-semibold text-emerald-700">← Back to Dashboard</Link>
        </form>
      </div>
    </main>
  );
}
