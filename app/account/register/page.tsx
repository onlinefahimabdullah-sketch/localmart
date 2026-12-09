"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", confirmPassword: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!/^01[3-9][0-9]{8}$/.test(form.phone.trim())) {
      setError("Please enter a valid Bangladesh mobile number.");
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: {
        data: { full_name: form.name.trim(), phone: form.phone.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account/dashboard`,
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    if (data.session) {
      router.replace("/account/dashboard");
      router.refresh();
      return;
    }
    setMessage("Your account has been created. Please check your email and confirm your address before logging in.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-lg md:p-10">
        <Link href="/" className="text-2xl font-black text-emerald-700">LocalMart<span className="text-amber-500">.</span></Link>
        <h1 className="mt-8 text-3xl font-black">Create Account</h1>
        <p className="mt-2 text-slate-500">Join LocalMart and enjoy convenient shopping.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold">Full Name</label>
            <input required minLength={2} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Enter your full name" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold">Mobile Number</label>
            <input required type="tel" inputMode="numeric" pattern="01[3-9][0-9]{8}" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold">Email Address</label>
            <input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="example@email.com" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold">Password</label>
            <input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold">Confirm Password</label>
            <input required type="password" minLength={8} autoComplete="new-password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Enter password again" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{message}</p>}

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-emerald-700 py-4 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-500">
          Already have an account? <Link href="/account/login" className="font-bold text-emerald-700">Login</Link>
        </p>
      </div>
    </main>
  );
}