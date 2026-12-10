"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminSidebar from "@/components/admin-sidebar";

type Order = {
  id: number;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  payment_method: string;
  payment_status: string;
  status: string;
  note: string | null;
  created_at: string | null;
};

type OrderItem = {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_price: number;
  quantity: number;
  line_total: number;
};

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

function money(value: number | string) {
  return "৳" + Number(value || 0).toLocaleString("en-BD");
}

function dateFormat(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusColor(status: string) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    processing: "bg-indigo-100 text-indigo-800",
    shipped: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
    returned: "bg-orange-100 text-orange-800",
    paid: "bg-green-100 text-green-800",
    failed: "bg-red-100 text-red-800",
    refunded: "bg-orange-100 text-orange-800",
  };

  return colors[status] || "bg-gray-100 text-gray-700";
}

export default function AdminOrdersPage() {
  const supabase = createClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  async function loadOrders() {
    setError("");

    const { data, error: ordersError } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (ordersError) {
      setError("Orders লোড করা যায়নি: " + ordersError.message);
      setLoading(false);
      return;
    }

    const loadedOrders = (data || []) as Order[];
    setOrders(loadedOrders);

    if (loadedOrders.length > 0) {
      const orderIds = loadedOrders.map((order) => order.id);

      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .in("order_id", orderIds);

      if (itemsError) {
        setError("Order Items লোড করা যায়নি: " + itemsError.message);
      } else {
        setOrderItems((items || []) as OrderItem[]);
      }
    } else {
      setOrderItems([]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void Promise.resolve().then(loadOrders);
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        order.order_number.toLowerCase().includes(searchText) ||
        order.customer_name.toLowerCase().includes(searchText) ||
        order.customer_phone.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const pendingCount = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const processingCount = orders.filter(
    (order) =>
      order.status === "processing" ||
      order.status === "confirmed"
  ).length;

  const deliveredCount = orders.filter(
    (order) => order.status === "delivered"
  ).length;

  const totalRevenue = orders
    .filter((order) => order.status === "delivered")
    .reduce((sum, order) => sum + Number(order.total), 0);

  async function updateOrder(
    orderId: number,
    field: "status" | "payment_status",
    value: string
  ) {
    setSavingId(orderId);
    setMessage("");
    setError("");

    const { error: updateError } = await supabase
      .from("orders")
      .update({ [field]: value })
      .eq("id", orderId);

    if (updateError) {
      setError("আপডেট করা যায়নি: " + updateError.message);
      setSavingId(null);
      return;
    }

    setOrders((current) =>
      current.map((order) =>
        order.id === orderId
          ? { ...order, [field]: value }
          : order
      )
    );

    setMessage("Order সফলভাবে আপডেট হয়েছে।");
    setSavingId(null);
  }

  return (
    <div className="min-h-screen bg-gray-100 md:flex">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Order Management
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Manage customer orders and payments.
              </p>
            </div>

            <button
              onClick={() => { setLoading(true); void loadOrders(); }}
              disabled={loading}
              className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh Orders"}
            </button>
          </div>

          {message && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Total Orders</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {orders.length}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Pending Orders</p>
              <p className="mt-2 text-3xl font-bold text-yellow-600">
                {pendingCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Processing / Confirmed</p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {processingCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Delivered Revenue</p>
              <p className="mt-2 text-3xl font-bold text-green-600">
                {money(totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                {deliveredCount} delivered orders
              </p>
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order number, customer name or phone..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900"
              />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-gray-900"
              >
                <option value="all">All Order Statuses</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="font-bold text-gray-900">All Orders</h2>
              <span className="text-sm text-gray-500">
                {filteredOrders.length} orders
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-gray-500">
                Loading orders...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                No orders found.
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredOrders.map((order) => {
                  const items = orderItems.filter(
                    (item) => item.order_id === order.id
                  );

                  const isOpen = selectedOrder === order.id;

                  return (
                    <div key={order.id}>
                      <div className="grid gap-4 p-5 lg:grid-cols-[1.2fr_1fr_0.8fr_0.8fr_auto] lg:items-center">
                        <div>
                          <p className="font-bold text-gray-900">
                            {order.order_number}
                          </p>
                          <p className="mt-1 text-sm text-gray-500">
                            {order.customer_name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {order.customer_phone}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {dateFormat(order.created_at)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Order Total
                          </p>
                          <p className="mt-1 font-bold text-gray-900">
                            {money(order.total)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {order.payment_method.toUpperCase()}
                          </p>
                        </div>

                        <div>
                          <p className="mb-2 text-xs text-gray-500">
                            Order Status
                          </p>
                          <select
                            value={order.status}
                            disabled={savingId === order.id}
                            onChange={(event) =>
                              updateOrder(
                                order.id,
                                "status",
                                event.target.value
                              )
                            }
                            className={`w-full rounded-lg border-0 px-3 py-2 text-xs font-semibold ${statusColor(order.status)}`}
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {statusLabels[status]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <p className="mb-2 text-xs text-gray-500">
                            Payment Status
                          </p>
                          <select
                            value={order.payment_status}
                            disabled={savingId === order.id}
                            onChange={(event) =>
                              updateOrder(
                                order.id,
                                "payment_status",
                                event.target.value
                              )
                            }
                            className={`w-full rounded-lg border-0 px-3 py-2 text-xs font-semibold ${statusColor(order.payment_status)}`}
                          >
                            {PAYMENT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {statusLabels[status]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          onClick={() =>
                            setSelectedOrder(isOpen ? null : order.id)
                          }
                          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                        >
                          {isOpen ? "Hide Details" : "View Details"}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="border-t border-gray-200 bg-gray-50 p-5">
                          <div className="grid gap-6 lg:grid-cols-2">
                            <div>
                              <h3 className="mb-3 font-bold text-gray-900">
                                Customer Information
                              </h3>

                              <div className="space-y-2 text-sm text-gray-600">
                                <p>
                                  <strong>Name:</strong>{" "}
                                  {order.customer_name}
                                </p>
                                <p>
                                  <strong>Phone:</strong>{" "}
                                  {order.customer_phone}
                                </p>
                                <p>
                                  <strong>Address:</strong>{" "}
                                  {order.delivery_address}
                                </p>
                                <p>
                                  <strong>Customer Account:</strong>{" "}
                                  {order.user_id ? "Registered" : "Guest"}
                                </p>
                                <p>
                                  <strong>Payment Method:</strong>{" "}
                                  {order.payment_method.toUpperCase()}
                                </p>
                                {order.note && (
                                  <p>
                                    <strong>Customer Note:</strong>{" "}
                                    {order.note}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div>
                              <h3 className="mb-3 font-bold text-gray-900">
                                Order Summary
                              </h3>

                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-gray-500">
                                    Subtotal
                                  </span>
                                  <span>{money(order.subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-500">
                                    Delivery Fee
                                  </span>
                                  <span>{money(order.delivery_fee)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-500">
                                    Discount
                                  </span>
                                  <span>{money(order.discount)}</span>
                                </div>
                                <div className="flex justify-between border-t border-gray-300 pt-3 text-base font-bold">
                                  <span>Total</span>
                                  <span>{money(order.total)}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="mt-6">
                            <h3 className="mb-3 font-bold text-gray-900">
                              Ordered Products
                            </h3>

                            {items.length === 0 ? (
                              <p className="text-sm text-gray-500">
                                No order items found.
                              </p>
                            ) : (
                              <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                                <table className="w-full min-w-[550px] text-left text-sm">
                                  <thead className="bg-gray-100 text-gray-600">
                                    <tr>
                                      <th className="p-3">Product</th>
                                      <th className="p-3">Price</th>
                                      <th className="p-3">Quantity</th>
                                      <th className="p-3">Total</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {items.map((item) => (
                                      <tr
                                        key={item.id}
                                        className="border-t border-gray-200"
                                      >
                                        <td className="p-3 font-medium text-gray-900">
                                          {item.product_name}
                                        </td>
                                        <td className="p-3">
                                          {money(item.product_price)}
                                        </td>
                                        <td className="p-3">
                                          {item.quantity}
                                        </td>
                                        <td className="p-3 font-semibold">
                                          {money(item.line_total)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}