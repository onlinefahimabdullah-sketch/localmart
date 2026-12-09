"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage(
      "Demo login submitted! Real authentication is not connected yet."
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-lg md:p-10">
        <Link href="/" className="text-2xl font-black text-emerald-700">
          LocalMart<span className="text-amber-500">.</span>
        </Link>

        <h1 className="mt-9 text-3xl font-black">Welcome Back!</h1>
        <p className="mt-2 text-slate-500">
          Login to your LocalMart account.
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Email Address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600"
            />
          </div>

          <div className="text-right">
            <Link
              href="/account/forgot-password"
              className="text-sm font-semibold text-emerald-700"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-700 py-4 font-bold text-white hover:bg-emerald-800"
          >
            Login
          </button>
        </form>

        {message && (
          <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            {message}
          </p>
        )}

        <p className="mt-7 text-center text-sm text-slate-500">
          Don't have an account?{" "}
          <Link
            href="/account/register"
            className="font-bold text-emerald-700"
          >
            Create Account
          </Link>
        </p>

        <Link
          href="/"
          className="mt-7 block text-center text-sm text-slate-500 hover:text-emerald-700"
        >
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}