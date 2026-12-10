"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Settings = {
  store_name: string;
  store_email: string;
  store_phone: string;
  store_address: string;
  logo_url: string;
  delivery_charge: string;
  free_delivery_minimum: string;
  low_stock_limit: string;
  currency: string;
  store_open: boolean;
  maintenance_mode: boolean;
};

const defaults: Settings = {
  store_name: "LocalMart",
  store_email: "",
  store_phone: "",
  store_address: "",
  logo_url: "",
  delivery_charge: "80",
  free_delivery_minimum: "2000",
  low_stock_limit: "5",
  currency: "BDT",
  store_open: true,
  maintenance_mode: false,
};

const settingKeys = Object.keys(defaults) as (keyof Settings)[];

export default function AdminSettingsPage() {
  const supabase = createClient();

  const [settings, setSettings] = useState<Settings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  async function loadSettings() {
    setMessage("");

    const { data, error } = await supabase
      .from("store_settings")
      .select("setting_key, setting_value");

    if (error) {
      setMessage("Settings লোড হয়নি: " + error.message);
      setLoading(false);
      return;
    }

    const loaded = { ...defaults };

    (data || []).forEach((item) => {
      const key = item.setting_key as keyof Settings;

      if (settingKeys.includes(key) && item.setting_value !== null) {
        if (key === "store_open" || key === "maintenance_mode") {
          loaded[key] = item.setting_value === "true";
        } else {
          loaded[key] = item.setting_value as never;
        }
      }
    });

    setSettings(loaded);
    setLoading(false);
  }

  useEffect(() => {
    void Promise.resolve().then(loadSettings);
  }, []);

  function updateField<K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function uploadLogo(file: File) {
    setMessage("");

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setMessage("শুধু PNG, JPG অথবা WEBP ছবি আপলোড করা যাবে।");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Logo-এর সাইজ সর্বোচ্চ 5 MB হতে পারবে।");
      return;
    }

    setUploading(true);

    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `store-logo/logo-${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from("product-image")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (error) {
      setMessage("Logo Upload হয়নি: " + error.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage
      .from("product-image")
      .getPublicUrl(filePath);

    updateField("logo_url", data.publicUrl);
    setMessage("Logo সফলভাবে Upload হয়েছে। এবার Save All Settings চাপো।");

    setUploading(false);
  }

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const numericFields = [
      ["delivery_charge", settings.delivery_charge],
      ["free_delivery_minimum", settings.free_delivery_minimum],
      ["low_stock_limit", settings.low_stock_limit],
    ];

    for (const [name, value] of numericFields) {
      if (!/^\d+(\.\d+)?$/.test(value) || Number(value) < 0) {
        setMessage(`${name} এর জন্য সঠিক সংখ্যা লিখো।`);
        setSaving(false);
        return;
      }
    }

    const rows = settingKeys.map((key) => ({
      setting_key: key,
      setting_value: String(settings[key]),
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("store_settings")
      .upsert(rows, { onConflict: "setting_key" });

    if (error) {
      setMessage("Settings Save হয়নি: " + error.message);
    } else {
      setMessage("সব Settings সফলভাবে Save হয়েছে!");
    }

    setSaving(false);
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-lime-500";

  if (loading) {
    return (
      <div className="p-10 text-center text-gray-500">
        Loading Settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f9f6] p-4 text-gray-900 md:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Store Settings</h1>
          <p className="mt-2 text-sm text-gray-500">
            তোমার Online Store-এর সাধারণ Settings পরিচালনা করো।
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-lime-200 bg-lime-50 p-4 text-sm text-lime-800">
            {message}
          </div>
        )}

        <form onSubmit={saveSettings} className="space-y-6">
          <section className="rounded-2xl border bg-white p-5 md:p-7">
            <h2 className="mb-5 text-xl font-bold">Store Information</h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Store Name
                </label>
                <input
                  required
                  value={settings.store_name}
                  onChange={(e) => updateField("store_name", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Store Email
                </label>
                <input
                  type="email"
                  value={settings.store_email}
                  onChange={(e) => updateField("store_email", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Store Phone
                </label>
                <input
                  value={settings.store_phone}
                  onChange={(e) => updateField("store_phone", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium">
                  Store Logo
                </label>

                {settings.logo_url && (
                  <div className="mb-4 rounded-xl border bg-[#f7f9f6] p-4">
                    <p className="mb-3 text-xs font-semibold text-gray-500">
                      Current Logo Preview
                    </p>
                    <img
                      src={settings.logo_url}
                      alt="Store Logo"
                      className="h-20 max-w-56 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => updateField("logo_url", "")}
                      className="mt-3 text-sm font-medium text-red-600 hover:text-red-700"
                    >
                      Remove Logo
                    </button>
                  </div>
                )}

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadLogo(file);
                    e.target.value = "";
                  }}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm"
                />

                <p className="mt-2 text-xs text-gray-500">
                  PNG, JPG অথবা WEBP। সর্বোচ্চ 5 MB।
                </p>

                {uploading && (
                  <p className="mt-3 text-sm font-medium text-lime-700">
                    Logo Upload হচ্ছে...
                  </p>
                )}

                <label className="mb-2 mt-5 block text-sm font-medium">
                  অথবা Logo URL ব্যবহার করো
                </label>
                <input
                  value={settings.logo_url}
                  onChange={(e) => updateField("logo_url", e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium">
                  Business Address
                </label>
                <textarea
                  rows={3}
                  value={settings.store_address}
                  onChange={(e) => updateField("store_address", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-5 md:p-7">
            <h2 className="mb-5 text-xl font-bold">Delivery Settings</h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Delivery Charge (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={settings.delivery_charge}
                  onChange={(e) =>
                    updateField("delivery_charge", e.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Free Delivery Minimum Order (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={settings.free_delivery_minimum}
                  onChange={(e) =>
                    updateField("free_delivery_minimum", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-5 md:p-7">
            <h2 className="mb-5 text-xl font-bold">Inventory Settings</h2>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Low Stock Alert Limit
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={settings.low_stock_limit}
                onChange={(e) =>
                  updateField("low_stock_limit", e.target.value)
                }
                className={inputClass}
              />
              <p className="mt-2 text-xs text-gray-500">
                এই সংখ্যার সমান বা কম Stock হলে Low Stock হিসেবে গণ্য হবে।
              </p>
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-5 md:p-7">
            <h2 className="mb-5 text-xl font-bold">General Settings</h2>

            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium">
                Currency
              </label>
              <select
                value={settings.currency}
                onChange={(e) => updateField("currency", e.target.value)}
                className={inputClass}
              >
                <option value="BDT">BDT - Bangladeshi Taka</option>
              </select>
            </div>

            <div className="space-y-4">
              <label className="flex items-center justify-between gap-4 rounded-xl border p-4">
                <div>
                  <p className="font-semibold">Store Open</p>
                  <p className="text-xs text-gray-500">
                    Store চালু রাখবে।
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.store_open}
                  onChange={(e) => updateField("store_open", e.target.checked)}
                  className="h-5 w-5"
                />
              </label>

              <label className="flex items-center justify-between gap-4 rounded-xl border p-4">
                <div>
                  <p className="font-semibold">Maintenance Mode</p>
                  <p className="text-xs text-gray-500">
                    Website Maintenance Mode চালু রাখবে।
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.maintenance_mode}
                  onChange={(e) =>
                    updateField("maintenance_mode", e.target.checked)
                  }
                  className="h-5 w-5"
                />
              </label>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full rounded-xl bg-lime-500 px-6 py-4 font-semibold text-slate-900 hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save All Settings"}
          </button>
        </form>
      </div>
    </div>
  );
}