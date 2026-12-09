"use client";

import { useState } from "react";

export default function ChangePasswordPage() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirm) {
      setMessage("New passwords do not match.");
      return;
    }

    setMessage("Password changed successfully! (Demo only)");
    setCurrent("");
    setPassword("");
    setConfirm("");
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-xl">
        <h1 className="mb-2 text-3xl font-bold">Change Password</h1>
        <p className="mb-8 text-gray-500">
          Keep your account secure.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl bg-white p-6 shadow-sm">
          <div>
            <label className="mb-2 block font-semibold">Current Password</label>
            <input
              type="password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold">New Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-semibold">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              {message}
            </p>
          )}

          <button className="w-full rounded-lg bg-gray-900 py-3 font-semibold text-white">
            Update Password
          </button>

          <a href="/account/dashboard" className="block text-center text-sm font-semibold text-blue-600">
            ← Back to Dashboard
          </a>
        </form>
      </div>
    </main>
  );
}