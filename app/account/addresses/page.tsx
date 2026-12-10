"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Address = {
  id: number;
  label: string;
  full_name: string;
  phone: string;
  district: string;
  area: string;
  address_line: string;
  is_default: boolean;
};

const emptyForm = {
  label: "Home",
  full_name: "",
  phone: "",
  district: "",
  area: "",
  address_line: "",
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAddresses = useCallback(async () => {
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      window.location.replace("/account/login");
      return;
    }

    const { data, error: queryError } = await supabase
      .from("addresses")
      .select("id, label, full_name, phone, district, area, address_line, is_default")
      .eq("user_id", authData.user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (queryError) {
      setError("Could not load your saved addresses. Please refresh and try again.");
    } else {
      setAddresses((data ?? []) as Address[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadAddresses);
  }, [loadAddresses]);

  function openNewForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  function editAddress(address: Address) {
    setEditingId(address.id);
    setForm({
      label: address.label,
      full_name: address.full_name,
      phone: address.phone,
      district: address.district,
      area: address.area,
      address_line: address.address_line,
    });
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const clean = {
      label: form.label,
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      district: form.district.trim(),
      area: form.area.trim(),
      address_line: form.address_line.trim(),
    };

    if (clean.full_name.length < 2 || !/^01[3-9][0-9]{8}$/.test(clean.phone)) {
      setError("Enter a valid name and Bangladesh mobile number.");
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

    let saveError;
    if (editingId !== null) {
      const result = await supabase
        .from("addresses")
        .update(clean)
        .eq("id", editingId)
        .eq("user_id", authData.user.id);
      saveError = result.error;
    } else {
      const result = await supabase
        .from("addresses")
        .insert({ ...clean, user_id: authData.user.id, is_default: addresses.length === 0 });
      saveError = result.error;
    }

    setSaving(false);
    if (saveError) {
      setError("Could not save this address. Please try again.");
      return;
    }

    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setMessage(editingId !== null ? "Address updated successfully." : "Address added successfully.");
    await loadAddresses();
  }

  async function makeDefault(id: number) {
    setError("");
    setMessage("");
    setBusyId(id);
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      setBusyId(null);
      setError("Your session has expired. Please log in again.");
      return;
    }

    const { error: clearError } = await supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", authData.user.id);

    if (clearError) {
      setBusyId(null);
      setError("Could not update your default address.");
      return;
    }

    const { error: updateError } = await supabase
      .from("addresses")
      .update({ is_default: true })
      .eq("id", id)
      .eq("user_id", authData.user.id);

    setBusyId(null);
    if (updateError) {
      setError("Could not set the selected address as default.");
      await loadAddresses();
      return;
    }
    setMessage("Default address updated.");
    await loadAddresses();
  }

  async function deleteAddress(id: number) {
    if (!window.confirm("Are you sure you want to delete this address?")) return;

    setError("");
    setMessage("");
    setBusyId(id);
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      setBusyId(null);
      setError("Your session has expired. Please log in again.");
      return;
    }

    const { error: deleteError } = await supabase
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", authData.user.id);

    setBusyId(null);
    if (deleteError) {
      setError("Could not delete this address.");
      return;
    }

    const remaining = addresses.filter((address) => address.id !== id);
    if (addresses.find((address) => address.id === id)?.is_default && remaining.length) {
      const { error: defaultError } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", remaining[0].id)
        .eq("user_id", authData.user.id);
      if (defaultError) {
        setError("Address deleted, but the replacement default could not be set.");
      }
    }

    setMessage("Address deleted.");
    await loadAddresses();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading your addresses...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">My Addresses</h1>
            <p className="mt-2 text-slate-500">Manage your delivery addresses.</p>
          </div>
          <button onClick={openNewForm} className="rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white transition hover:bg-emerald-800">
            + Add New Address
          </button>
        </div>

        {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}

        {formOpen && (
          <form onSubmit={saveAddress} className="mb-8 space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">{editingId !== null ? "Edit Address" : "Add New Address"}</h2>
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">Address Label</label>
              <select value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} className="w-full rounded-xl border border-slate-200 p-3">
                <option>Home</option><option>Office</option><option>Other</option>
              </select>
            </div>
            {([
              ["full_name", "Full Name"],
              ["phone", "Phone Number"],
              ["district", "District"],
              ["area", "Area / Thana"],
              ["address_line", "House, Road, Village and Full Address"],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>
                <input
                  required
                  type={key === "phone" ? "tel" : "text"}
                  inputMode={key === "phone" ? "numeric" : undefined}
                  pattern={key === "phone" ? "01[3-9][0-9]{8}" : undefined}
                  value={form[key]}
                  onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  placeholder={key === "phone" ? "01XXXXXXXXX" : label}
                  className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            ))}
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={saving} className="rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : "Save Address"}</button>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-700">Cancel</button>
            </div>
          </form>
        )}

        <div className="space-y-5">
          {addresses.map((address) => (
            <article key={address.id} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">📍 {address.label}</h2>
                {address.is_default && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Default</span>}
              </div>
              <p className="font-semibold text-slate-900">{address.full_name}</p>
              <p className="mt-1 text-slate-600">{address.phone}</p>
              <p className="mt-1 text-slate-600">{[address.address_line, address.area, address.district].filter(Boolean).join(", ")}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => editAddress(address)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Edit</button>
                {!address.is_default && <button disabled={busyId === address.id} onClick={() => makeDefault(address.id)} className="rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 disabled:opacity-60">Set Default</button>}
                <button disabled={busyId === address.id} onClick={() => deleteAddress(address.id)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-60">Delete</button>
              </div>
            </article>
          ))}
          {addresses.length === 0 && !formOpen && (
            <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
              <div className="text-4xl">📍</div>
              <p className="mt-3 font-semibold text-slate-800">No addresses saved yet</p>
              <p className="mt-1 text-sm text-slate-500">Add a delivery address to make checkout easier.</p>
              <button onClick={openNewForm} className="mt-5 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white">Add Your First Address</button>
            </div>
          )}
        </div>

        <Link href="/account/dashboard" className="mt-8 inline-block text-sm font-semibold text-emerald-700 hover:underline">← Back to Dashboard</Link>
      </div>
    </main>
  );
}
