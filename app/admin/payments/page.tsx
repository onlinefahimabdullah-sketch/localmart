"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Payment = {
  id: number;
  order_id: number;
  user_id: string | null;
  method: string;
  transaction_id: string | null;
  amount: number;
  status: string | null;
  created_at: string | null;
};

type Order = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  payment_status: string;
};

const statuses = ["pending", "paid", "failed", "refunded"];

const statusLabel: Record<string, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export default function AdminPaymentsPage() {
  const supabase = createClient();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");

  async function loadData() {
    setLoading(true);
    setMessage("");

    const { data: paymentData, error: paymentError } = await supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (paymentError) {
      setMessage("Payments লোড করা যায়নি: " + paymentError.message);
      setLoading(false);
      return;
    }

    const paymentRows = (paymentData || []) as Payment[];
    setPayments(paymentRows);

    const orderIds = [...new Set(paymentRows.map((p) => p.order_id))];

    if (orderIds.length > 0) {
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, customer_phone, payment_status")
        .in("id", orderIds);

      if (orderError) {
        setMessage("Order details লোড করা যায়নি: " + orderError.message);
      } else {
        setOrders((orderData || []) as Order[]);
      }
    } else {
      setOrders([]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const orderMap = useMemo(() => {
    return new Map(orders.map((order) => [order.id, order]));
  }, [orders]);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const order = orderMap.get(payment.order_id);

      const matchesSearch =
        !search ||
        (order?.order_number || "").toLowerCase().includes(search.toLowerCase()) ||
        (order?.customer_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (order?.customer_phone || "").includes(search) ||
        (payment.transaction_id || "").toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" || (payment.status || "pending") === filter;

      return matchesSearch && matchesFilter;
    });
  }, [payments, orders, search, filter, orderMap]);

  const totalAmount = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const paidAmount = payments
    .filter((payment) => payment.status === "paid")
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const pendingCount = payments.filter(
    (payment) => !payment.status || payment.status === "pending"
  ).length;

  async function updateStatus(payment: Payment, newStatus: string) {
    const confirmed = window.confirm(
      `এই Payment-এর Status ${statusLabel[newStatus]} করতে চাও?`
    );

    if (!confirmed) return;

    setSavingId(payment.id);
    setMessage("");

    const { error: paymentError } = await supabase
      .from("payments")
      .update({ status: newStatus })
      .eq("id", payment.id);

    if (paymentError) {
      setMessage("Payment Status পরিবর্তন হয়নি: " + paymentError.message);
      setSavingId(null);
      return;
    }

    const { error: orderError } = await supabase
      .from("orders")
      .update({ payment_status: newStatus })
      .eq("id", payment.order_id);

    if (orderError) {
      setMessage(
        "Payment Status পরিবর্তন হয়েছে, কিন্তু Order Status Sync হয়নি: " +
          orderError.message
      );
    } else {
      setMessage("Payment Status সফলভাবে পরিবর্তন হয়েছে।");
    }

    await loadData();
    setSavingId(null);
  }

  function formatDate(date: string | null) {
    if (!date) return "—";
    return new Date(date).toLocaleString("en-BD");
  }

  function formatMoney(amount: number) {
    return "৳" + Number(amount || 0).toLocaleString("en-BD");
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Payment Management</h1>
          <p className="mt-2 text-sm text-gray-500">
            সব Payment এবং Transaction পরিচালনা করো।
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            {message}
          </div>
        )}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Total Payments</p>
            <p className="mt-2 text-2xl font-bold">{payments.length}</p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="mt-2 text-2xl font-bold">{formatMoney(totalAmount)}</p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Paid Amount</p>
            <p className="mt-2 text-2xl font-bold text-green-600">
              {formatMoney(paidAmount)}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Pending Payments</p>
            <p className="mt-2 text-2xl font-bold text-orange-600">
              {pendingCount}
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order number, customer, phone বা Transaction ID খুঁজো..."
            className="w-full rounded-xl border bg-white px-4 py-3 outline-none focus:border-blue-500"
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border bg-white px-4 py-3"
          >
            <option value="all">All Payments</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusLabel[status]}
              </option>
            ))}
          </select>

          <button
            onClick={loadData}
            className="rounded-xl bg-gray-900 px-5 py-3 font-medium text-white"
          >
            Refresh
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-white">
          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading payments...
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              কোনো Payment পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="p-4">Order</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Method</th>
                    <th className="p-4">Transaction ID</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Payment Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {filteredPayments.map((payment) => {
                    const order = orderMap.get(payment.order_id);
                    const currentStatus = payment.status || "pending";

                    return (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="p-4 font-semibold">
                          {order?.order_number || `#${payment.order_id}`}
                        </td>

                        <td className="p-4">
                          <p className="font-medium">
                            {order?.customer_name || "Unknown"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {order?.customer_phone || "—"}
                          </p>
                        </td>

                        <td className="p-4 uppercase">{payment.method}</td>

                        <td className="p-4">
                          {payment.transaction_id || "—"}
                        </td>

                        <td className="p-4 font-semibold">
                          {formatMoney(Number(payment.amount))}
                        </td>

                        <td className="p-4 text-gray-500">
                          {formatDate(payment.created_at)}
                        </td>

                        <td className="p-4">
                          <select
                            value={currentStatus}
                            disabled={savingId === payment.id}
                            onChange={(e) =>
                              updateStatus(payment, e.target.value)
                            }
                            className="rounded-lg border bg-white px-3 py-2 disabled:opacity-50"
                          >
                            {statuses.map((status) => (
                              <option key={status} value={status}>
                                {statusLabel[status]}
                              </option>
                            ))}
                          </select>

                          {savingId === payment.id && (
                            <p className="mt-1 text-xs text-gray-400">
                              Saving...
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Payment Status পরিবর্তন করলে সংশ্লিষ্ট Order-এর Payment Status-ও
          একই সঙ্গে আপডেট করার চেষ্টা করা হবে।
        </p>
      </div>
    </div>
  );
}