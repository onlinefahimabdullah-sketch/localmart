"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: number;
  order_number: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  payment_method: string;
  payment_status: string;
  status: string;
  delivery_address: string;
  created_at: string;
};

type OrderItem = {
  id: number;
  order_id: number;
  product_name: string;
  product_price: number;
  quantity: number;
  line_total: number;
};

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-sky-50 text-sky-700",
  processing: "bg-blue-50 text-blue-700",
  shipped: "bg-violet-50 text-violet-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
  returned: "bg-slate-100 text-slate-700",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrders() {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        window.location.replace("/account/login");
        return;
      }

      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select("id, order_number, subtotal, delivery_fee, discount, total, payment_method, payment_status, status, delivery_address, created_at")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });

      if (orderError) {
        setError("Your orders could not be loaded. Please refresh and try again.");
        setLoading(false);
        return;
      }

      const loadedOrders = (orderData ?? []) as Order[];
      setOrders(loadedOrders);

      if (loadedOrders.length) {
        const { data: itemData, error: itemError } = await supabase
          .from("order_items")
          .select("id, order_id, product_name, product_price, quantity, line_total")
          .in("order_id", loadedOrders.map((order) => order.id));

        if (itemError) {
          setError("Orders loaded, but some item details could not be retrieved.");
        } else {
          setItems((itemData ?? []) as OrderItem[]);
        }
      }
      setLoading(false);
    }

    loadOrders();
  }, []);

  const money = (value: number) => "৳" + Number(value ?? 0).toLocaleString("en-BD");
  const date = (value: string) => new Date(value).toLocaleString("en-BD", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  });
  const label = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-50"><p className="text-slate-500">Loading your orders...</p></main>;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">My Orders</h1>
          <p className="mt-2 text-slate-500">Track and review your purchases.</p>
        </div>

        {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
            <div className="text-4xl">📦</div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">No orders yet</h2>
            <p className="mt-1 text-sm text-slate-500">Your confirmed purchases will appear here.</p>
            <Link href="/products" className="mt-5 inline-block rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const orderItems = items.filter((item) => item.order_id === order.id);
              const isExpanded = expanded === order.id;
              return (
                <article key={order.id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order Number</p>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">{order.order_number}</h2>
                      <p className="mt-1 text-sm text-slate-500">{date(order.created_at)}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle[order.status] ?? "bg-slate-100 text-slate-700"}`}>{label(order.status)}</span>
                  </div>

                  <div className="my-5 grid gap-4 border-y border-slate-100 py-4 sm:grid-cols-3">
                    <div><p className="text-xs text-slate-500">Total Amount</p><p className="mt-1 text-xl font-bold text-slate-900">{money(order.total)}</p></div>
                    <div><p className="text-xs text-slate-500">Payment</p><p className="mt-1 font-semibold text-slate-800">{label(order.payment_method)} · {label(order.payment_status)}</p></div>
                    <div><p className="text-xs text-slate-500">Items</p><p className="mt-1 font-semibold text-slate-800">{orderItems.length || "—"} product line(s)</p></div>
                  </div>

                  <button type="button" onClick={() => setExpanded(isExpanded ? null : order.id)} aria-expanded={isExpanded} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    {isExpanded ? "Hide Order Details" : "View Order Details"}
                  </button>

                  {isExpanded && (
                    <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                      <div>
                        <h3 className="font-semibold text-slate-900">Products</h3>
                        {orderItems.length ? (
                          <div className="mt-3 divide-y divide-slate-100">
                            {orderItems.map((item) => (
                              <div key={item.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                                <div><p className="font-medium text-slate-800">{item.product_name}</p><p className="text-slate-500">{money(item.product_price)} × {item.quantity}</p></div>
                                <p className="font-semibold text-slate-900">{money(item.line_total)}</p>
                              </div>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-sm text-slate-500">No item details available.</p>}
                      </div>
                      <div className="rounded-xl bg-slate-50 p-4 text-sm">
                        <div className="flex justify-between py-1"><span className="text-slate-500">Subtotal</span><span>{money(order.subtotal)}</span></div>
                        <div className="flex justify-between py-1"><span className="text-slate-500">Delivery</span><span>{money(order.delivery_fee)}</span></div>
                        <div className="flex justify-between py-1"><span className="text-slate-500">Discount</span><span>−{money(order.discount)}</span></div>
                        <div className="mt-2 flex justify-between border-t border-slate-200 pt-3 font-bold"><span>Total</span><span>{money(order.total)}</span></div>
                      </div>
                      <div><h3 className="font-semibold text-slate-900">Delivery Address</h3><p className="mt-1 whitespace-pre-line text-sm text-slate-600">{order.delivery_address}</p></div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <Link href="/account/dashboard" className="mt-8 inline-block text-sm font-semibold text-emerald-700 hover:underline">← Back to Dashboard</Link>
      </div>
    </main>
  );
}
