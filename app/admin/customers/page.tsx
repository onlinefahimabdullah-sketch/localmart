"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminSidebar from "@/components/admin-sidebar";

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string | null;
};

type Order = {
  id: number;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  payment_method: string;
  payment_status: string;
  status: string;
  created_at: string | null;
};

type CustomerView = {
  key: string;
  type: "registered" | "guest";
  id: string;
  name: string;
  phone: string;
  avatar: string | null;
  createdAt: string | null;
  orders: Order[];
};

function money(value: number) {
  return "৳" + Number(value || 0).toLocaleString("en-BD");
}

function dateFormat(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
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
  };

  return colors[status] || "bg-gray-100 text-gray-700";
}

function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export default function AdminCustomersPage() {
  const supabase = createClient();

  const [customers, setCustomers] = useState<Profile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  async function loadCustomers() {
    setError("");

    const [profileResult, orderResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, phone, avatar_url, created_at")
        .order("created_at", { ascending: false }),

      supabase
        .from("orders")
        .select(
          "id, order_number, user_id, customer_name, customer_phone, subtotal, delivery_fee, discount, total, payment_method, payment_status, status, created_at"
        )
        .order("created_at", { ascending: false }),
    ]);

    if (profileResult.error) {
      setError("Customer লোড করা যায়নি: " + profileResult.error.message);
      setLoading(false);
      return;
    }

    if (orderResult.error) {
      setError("Order লোড করা যায়নি: " + orderResult.error.message);
      setLoading(false);
      return;
    }

    setCustomers((profileResult.data || []) as Profile[]);
    setOrders((orderResult.data || []) as Order[]);
    setLoading(false);
  }

  useEffect(() => {
    void Promise.resolve().then(loadCustomers);
  }, []);

  const allCustomers = useMemo(() => {
    const result: CustomerView[] = [];

    // Registered Customers
    customers.forEach((profile) => {
      const customerOrders = orders.filter(
        (order) => order.user_id === profile.id
      );

      result.push({
        key: "registered-" + profile.id,
        type: "registered",
        id: profile.id,
        name: profile.full_name || "Unnamed Customer",
        phone: profile.phone || "",
        avatar: profile.avatar_url,
        createdAt: profile.created_at,
        orders: customerOrders,
      });
    });

    // Guest Customers: Group orders by normalized phone number.
    const guestOrders = orders.filter((order) => !order.user_id);
    const guestGroups = new Map<string, Order[]>();

    guestOrders.forEach((order) => {
      const phone = normalizePhone(order.customer_phone);
      const groupKey = phone || "order-" + order.id;

      const existing = guestGroups.get(groupKey) || [];
      existing.push(order);
      guestGroups.set(groupKey, existing);
    });

    guestGroups.forEach((group, groupKey) => {
      const latestOrder = group[0];

      result.push({
        key: "guest-" + groupKey,
        type: "guest",
        id: groupKey,
        name: latestOrder.customer_name || "Guest Customer",
        phone: latestOrder.customer_phone || "",
        avatar: null,
        createdAt: latestOrder.created_at,
        orders: group,
      });
    });

    return result.sort((a, b) => {
      const dateA = a.createdAt
        ? new Date(a.createdAt).getTime()
        : 0;
      const dateB = b.createdAt
        ? new Date(b.createdAt).getTime()
        : 0;

      return dateB - dateA;
    });
  }, [customers, orders]);

  const filteredCustomers = useMemo(() => {
    const term = search.toLowerCase().trim();

    return allCustomers.filter((customer) => {
      const matchesSearch =
        !term ||
        customer.name.toLowerCase().includes(term) ||
        customer.phone.toLowerCase().includes(term) ||
        customer.id.toLowerCase().includes(term);

      const matchesType =
        typeFilter === "all" || customer.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [allCustomers, search, typeFilter]);

  function deliveredSpending(customer: CustomerView) {
    return customer.orders
      .filter((order) => order.status === "delivered")
      .reduce((sum, order) => sum + Number(order.total), 0);
  }

  const registeredCount = allCustomers.filter(
    (customer) => customer.type === "registered"
  ).length;

  const guestCount = allCustomers.filter(
    (customer) => customer.type === "guest"
  ).length;

  const totalDeliveredRevenue = orders
    .filter((order) => order.status === "delivered")
    .reduce((sum, order) => sum + Number(order.total), 0);

  const selected = allCustomers.find(
    (customer) => customer.key === selectedKey
  );

  return (
    <div className="min-h-screen bg-gray-100 md:flex">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">

          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Customer Management
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Manage registered and guest customers.
              </p>
            </div>

            <button
              onClick={() => { setLoading(true); void loadCustomers(); }}
              disabled={loading}
              className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Total Customers</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {allCustomers.length}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Registered Customers</p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {registeredCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Guest Customers</p>
              <p className="mt-2 text-3xl font-bold text-purple-600">
                {guestCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Delivered Revenue</p>
              <p className="mt-2 text-3xl font-bold text-green-600">
                {money(totalDeliveredRevenue)}
              </p>
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search customer name or phone..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-gray-900"
              />

              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-gray-900"
              >
                <option value="all">All Customers</option>
                <option value="registered">Registered Customers</option>
                <option value="guest">Guest Customers</option>
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="font-bold text-gray-900">All Customers</h2>
              <span className="text-sm text-gray-500">
                {filteredCustomers.length} customers
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-gray-500">
                Loading customers...
              </div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                No customers found.
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredCustomers.map((customer) => (
                  <div
                    key={customer.key}
                    className="grid gap-4 p-5 lg:grid-cols-[1.4fr_0.8fr_0.7fr_0.9fr_auto] lg:items-center"
                  >
                    <div className="flex items-center gap-3">
                      {customer.avatar ? (
                        <img
                          src={customer.avatar}
                          alt={customer.name}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-200 font-bold text-gray-600">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate font-bold text-gray-900">
                          {customer.name}
                        </p>
                        <span
                          className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                            customer.type === "registered"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-purple-100 text-purple-700"
                          }`}
                        >
                          {customer.type === "registered"
                            ? "Registered"
                            : "Guest"}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Phone</p>
                      <p className="mt-1 text-sm font-medium text-gray-800">
                        {customer.phone || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Total Orders</p>
                      <p className="mt-1 font-bold text-gray-900">
                        {customer.orders.length}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">
                        Delivered Spending
                      </p>
                      <p className="mt-1 font-bold text-green-700">
                        {money(deliveredSpending(customer))}
                      </p>
                    </div>

                    <button
                      onClick={() =>
                        setSelectedKey(
                          selectedKey === customer.key
                            ? null
                            : customer.key
                        )
                      }
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      {selectedKey === customer.key
                        ? "Hide Details"
                        : "View Details"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selected && (
            <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {selected.name}
                  </h2>
                  <span
                    className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                      selected.type === "registered"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    {selected.type === "registered"
                      ? "Registered Customer"
                      : "Guest Customer"}
                  </span>
                </div>

                <button
                  onClick={() => setSelectedKey(null)}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Customer ID / Reference</p>
                  <p className="mt-1 break-all text-sm font-medium text-gray-800">
                    {selected.id}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="mt-1 text-sm font-medium text-gray-800">
                    {selected.phone || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    {selected.type === "registered"
                      ? "Registration Date"
                      : "First Recorded Order"}
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-800">
                    {dateFormat(
                      selected.type === "registered"
                        ? selected.createdAt
                        : selected.orders[selected.orders.length - 1]?.created_at || null
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Total Orders</p>
                  <p className="mt-1 text-sm font-medium text-gray-800">
                    {selected.orders.length}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Delivered Spending</p>
                  <p className="mt-1 text-lg font-bold text-green-700">
                    {money(deliveredSpending(selected))}
                  </p>
                </div>
              </div>

              <div className="border-t border-gray-200 p-5">
                <h3 className="mb-4 font-bold text-gray-900">
                  Customer Order History
                </h3>

                {selected.orders.length === 0 ? (
                  <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
                    এই Customer এখনো কোনো Order করেননি।
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-gray-100 text-gray-600">
                        <tr>
                          <th className="p-3">Order Number</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Total</th>
                          <th className="p-3">Payment</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {selected.orders.map((order) => (
                          <tr
                            key={order.id}
                            className="border-t border-gray-200"
                          >
                            <td className="p-3 font-semibold text-gray-900">
                              {order.order_number}
                            </td>
                            <td className="p-3 text-gray-600">
                              {dateFormat(order.created_at)}
                            </td>
                            <td className="p-3 font-semibold">
                              {money(order.total)}
                            </td>
                            <td className="p-3">
                              {order.payment_status}
                            </td>
                            <td className="p-3">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor(order.status)}`}
                              >
                                {order.status}
                              </span>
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
      </main>
    </div>
  );
}