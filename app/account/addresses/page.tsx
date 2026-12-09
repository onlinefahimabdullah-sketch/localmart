"use client";

import { useState } from "react";

type Address = {
  id: number;
  label: string;
  name: string;
  phone: string;
  district: string;
  area: string;
  details: string;
  isDefault: boolean;
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([
    {
      id: 1,
      label: "Home",
      name: "Customer Name",
      phone: "01XXXXXXXXX",
      district: "Dhaka",
      area: "Mirpur",
      details: "House 10, Road 5",
      isDefault: true,
    },
  ]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    label: "Home",
    name: "",
    phone: "",
    district: "",
    area: "",
    details: "",
  });

  function saveAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (editingId !== null) {
      setAddresses((old) =>
        old.map((address) =>
          address.id === editingId ? { ...address, ...form } : address
        )
      );
    } else {
      setAddresses((old) => [
        ...old,
        {
          id: Date.now(),
          ...form,
          isDefault: old.length === 0,
        },
      ]);
    }

    setFormOpen(false);
    setEditingId(null);
    setForm({
      label: "Home",
      name: "",
      phone: "",
      district: "",
      area: "",
      details: "",
    });
  }

  function editAddress(address: Address) {
    setEditingId(address.id);
    setForm({
      label: address.label,
      name: address.name,
      phone: address.phone,
      district: address.district,
      area: address.area,
      details: address.details,
    });
    setFormOpen(true);
  }

  function makeDefault(id: number) {
    setAddresses((old) =>
      old.map((address) => ({
        ...address,
        isDefault: address.id === id,
      }))
    );
  }

  function deleteAddress(id: number) {
    setAddresses((old) => {
      const remaining = old.filter((address) => address.id !== id);
      if (!remaining.some((address) => address.isDefault) && remaining.length) {
        remaining[0].isDefault = true;
      }
      return [...remaining];
    });
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Addresses</h1>
            <p className="mt-2 text-gray-500">
              Manage your delivery addresses.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingId(null);
              setForm({
                label: "Home",
                name: "",
                phone: "",
                district: "",
                area: "",
                details: "",
              });
              setFormOpen(true);
            }}
            className="rounded-lg bg-gray-900 px-5 py-3 font-semibold text-white"
          >
            + Add New Address
          </button>
        </div>

        {formOpen && (
          <form
            onSubmit={saveAddress}
            className="mb-8 space-y-4 rounded-xl bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-bold">
              {editingId !== null ? "Edit Address" : "Add New Address"}
            </h2>

            <select
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="w-full rounded-lg border p-3"
            >
              <option>Home</option>
              <option>Office</option>
              <option>Other</option>
            </select>

            {[
              ["name", "Full Name"],
              ["phone", "Phone Number"],
              ["district", "District"],
              ["area", "Area / Thana"],
              ["details", "Full Address"],
            ].map(([key, label]) => (
              <input
                key={key}
                required
                placeholder={label}
                value={form[key as keyof typeof form]}
                onChange={(e) =>
                  setForm({ ...form, [key]: e.target.value })
                }
                className="w-full rounded-lg border p-3"
              />
            ))}

            <div className="flex flex-wrap gap-3">
              <button className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white">
                Save Address
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border px-6 py-3"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-5">
          {addresses.map((address) => (
            <div
              key={address.id}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">
                  📍 {address.label}
                  {address.isDefault && (
                    <span className="ml-3 rounded-full bg-green-100 px-3 py-1 text-xs text-green-700">
                      Default
                    </span>
                  )}
                </h2>
              </div>

              <p className="font-semibold">{address.name}</p>
              <p className="mt-1 text-gray-600">{address.phone}</p>
              <p className="mt-1 text-gray-600">
                {address.details}, {address.area}, {address.district}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  onClick={() => editAddress(address)}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold"
                >
                  Edit
                </button>

                {!address.isDefault && (
                  <button
                    onClick={() => makeDefault(address.id)}
                    className="rounded-lg border px-4 py-2 text-sm font-semibold text-green-700"
                  >
                    Set Default
                  </button>
                )}

                <button
                  onClick={() => deleteAddress(address.id)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

          {addresses.length === 0 && (
            <div className="rounded-xl bg-white p-10 text-center text-gray-500">
              No addresses saved yet.
            </div>
          )}
        </div>

        <a
          href="/account/dashboard"
          className="mt-8 inline-block font-semibold text-blue-600"
        >
          ← Back to Dashboard
        </a>
      </div>
    </main>
  );
}