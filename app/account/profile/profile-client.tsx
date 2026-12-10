"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string | null;
  phone: string | null;
};

type Address = {
  full_name: string | null;
  phone: string | null;
  district: string | null;
  area: string | null;
  address_line: string | null;
};

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState<Address | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData.user) {
        window.location.replace("/account/login");
        return;
      }

      const user = authData.user;
      setEmail(user.email ?? "");

      const [profileResult, addressResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("addresses")
          .select("full_name, phone, district, area, address_line")
          .eq("user_id", user.id)
          .order("is_default", { ascending: false })
          .limit(1),
      ]);

      if (profileResult.error) {
        setError("Could not load your profile. Please refresh and try again.");
      } else {
        const profile = profileResult.data as Profile | null;
        setName(profile?.full_name || user.user_metadata?.full_name || "");
        setPhone(profile?.phone || user.user_metadata?.phone || "");
      }

      if (addressResult.error) {
        setError("Your profile loaded, but saved addresses could not be retrieved.");
      } else {
        setAddress((addressResult.data?.[0] as Address | undefined) ?? null);
      }

      setLoading(false);
    }

    loadProfile();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^01[3-9][0-9]{8}$/.test(cleanPhone)) {
      setError("Please enter a valid Bangladesh mobile number.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      setSaving(false);
      setError("Your session has expired. Please log in again.");
      return;
    }

    const user = authData.user;
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: cleanName, phone: cleanPhone, updated_at: new Date().toISOString() })
      .eq("id", user.id);

    if (profileError) {
      setSaving(false);
      setError("Could not save your profile. Please try again.");
      return;
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: { full_name: cleanName, phone: cleanPhone },
    });

    setSaving(false);
    if (metadataError) {
      setMessage("Profile saved. Your account details may take a moment to synchronize.");
      return;
    }

    setName(cleanName);
    setPhone(cleanPhone);
    setMessage("Your profile has been updated successfully.");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading your profile...</p>
      </main>
    );
  }

  const savedAddress = address
    ? [address.address_line, address.area, address.district].filter(Boolean).join(", ")
    : "";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
          <p className="mt-2 text-slate-500">Manage your personal information.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <label htmlFor="profile-name" className="mb-2 block text-sm font-semibold text-slate-700">Full Name</label>
            <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} autoComplete="name" className="w-full rounded-xl border border-slate-200 p-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>

          <div>
            <label htmlFor="profile-phone" className="mb-2 block text-sm font-semibold text-slate-700">Phone Number</label>
            <input id="profile-phone" type="tel" inputMode="numeric" value={phone} onChange={(event) => setPhone(event.target.value)} required pattern="01[3-9][0-9]{8}" autoComplete="tel" placeholder="01XXXXXXXXX" className="w-full rounded-xl border border-slate-200 p-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>

          <div>
            <label htmlFor="profile-email" className="mb-2 block text-sm font-semibold text-slate-700">Email Address</label>
            <input id="profile-email" type="email" value={email} readOnly className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-500" />
            <p className="mt-1 text-xs text-slate-500">Your login email is read-only here.</p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Saved Delivery Address</label>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {savedAddress || "You have not added a delivery address yet."}
            </div>
            <Link href="/account/addresses" className="mt-2 inline-block text-sm font-semibold text-emerald-700 hover:underline">
              Manage delivery addresses
            </Link>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800">{message}</p>}

          <button type="submit" disabled={saving} className="rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? "Saving..." : "Save Changes"}
          </button>

          <div>
            <Link href="/account/dashboard" className="text-sm font-semibold text-emerald-700 hover:underline">← Back to Dashboard</Link>
          </div>
        </form>
      </div>
    </main>
  );
}
