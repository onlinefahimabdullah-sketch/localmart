"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: number;
  order_number: string;
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
};

type Profile = {
  full_name: string | null;
  phone: string | null;
};

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;

      if (!user) {
        window.location.href = "/account/login";
        return;
      }

      const [profileResult, ordersResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("id", user.id)
          .maybeSingle(),

        supabase
          .from("orders")
          .select("id, order_number, total, status, payment_status, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      setProfile(
        profileResult.data || {
          full_name: user.user_metadata?.full_name || user.email || "Customer",
          phone: null,
        }
      );

      if (ordersResult.error) {
        setLoadError("Your order summary could not be loaded. Please refresh the page.");
      } else {
        setOrders(ordersResult.data || []);
      }
      setLoading(false);
    }

    loadDashboard();
  }, []);

  const pendingOrders = orders.filter(
    (order) => ["pending", "confirmed", "processing", "shipped"].includes(order.status)
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "delivered"
  ).length;

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const formatStatus = (status: string) =>
    status.charAt(0).toUpperCase() + status.slice(1);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading your dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8 rounded-2xl bg-gradient-to-r from-emerald-800 to-lime-600 p-7 text-white shadow-sm">
          <p className="text-sm text-emerald-100">Customer Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold">
            Welcome, {profile?.full_name || "Customer"}!
          </h1>
          <p className="mt-2 text-sm text-emerald-100">
            Manage your account and track your orders.
          </p>
        </div>

        {loadError && (
          <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}
          </p>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              {orders.length}
            </h2>
            <p className="mt-1 text-sm text-gray-400">All time orders</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Active Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-amber-600">
              {pendingOrders}
            </h2>
            <p className="mt-1 text-sm text-gray-400">Currently processing</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Delivered Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-emerald-600">
              {deliveredOrders}
            </h2>
            <p className="mt-1 text-sm text-gray-400">Successfully delivered</p>
          </div>
        </div>

        <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              Recent Orders
            </h2>
            <Link
              href="/account/orders"
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              View All →
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-8 text-center">
              <div className="text-4xl">📦</div>
              <p className="mt-3 font-semibold text-gray-700">
                No orders yet
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Your orders will appear here.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="py-3 pr-4">Order</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((order) => (
                    <tr key={order.id} className="border-b last:border-0">
                      <td className="py-4 pr-4 font-semibold text-gray-900">
                        {order.order_number}
                      </td>
                      <td className="py-4 pr-4 text-gray-500">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="py-4 pr-4 font-semibold text-gray-900">
                        ৳{Number(order.total).toLocaleString("en-BD")}
                      </td>
                      <td className="py-4 pr-4">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {formatStatus(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <h2 className="mb-4 text-xl font-bold text-gray-900">
          Account Management
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: "👤",
              title: "My Profile",
              description: "Manage your personal information.",
              href: "/account/profile",
            },
            {
              icon: "📦",
              title: "My Orders",
              description: "View and track your orders.",
              href: "/account/orders",
            },
            {
              icon: "❤️",
              title: "My Wishlist",
              description: "Explore your favorite products.",
              href: "/account/wishlist",
            },
            {
              icon: "📍",
              title: "My Addresses",
              description: "Manage your delivery addresses.",
              href: "/account/addresses",
            },
            {
              icon: "🔒",
              title: "Change Password",
              description: "Update your account password.",
              href: "/account/change-password",
            },
            {
              icon: "🏠",
              title: "Continue Shopping",
              description: "Explore our latest products.",
              href: "/products",
            },
          ].map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="rounded-xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-3 text-3xl">{item.icon}</div>
              <h3 className="font-bold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-sm text-gray-500">
                {item.description}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            ← Back to Home
          </Link>
        </div>

      </div>
    </main>
  );
}