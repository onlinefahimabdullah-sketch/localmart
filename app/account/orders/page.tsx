"use client";

const orders = [
  {
    id: "LM-1001",
    date: "09 December 2026",
    items: "Wireless Headphones",
    total: 2570,
    status: "Delivered",
  },
  {
    id: "LM-1002",
    date: "08 December 2026",
    items: "Casual T-Shirt, Wrist Watch",
    total: 3190,
    status: "Processing",
  },
  {
    id: "LM-1003",
    date: "07 December 2026",
    items: "Kitchen Storage Set",
    total: 1070,
    status: "Cancelled",
  },
];

export default function OrdersPage() {
  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Orders
          </h1>
          <p className="mt-2 text-gray-500">
            Track and manage your purchases.
          </p>
        </div>

        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500">Order Number</p>
                  <h2 className="font-bold text-gray-900">
                    {order.id}
                  </h2>
                </div>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${
                    order.status === "Delivered"
                      ? "bg-green-100 text-green-700"
                      : order.status === "Processing"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {order.status}
                </span>
              </div>

              <div className="my-5 grid gap-4 border-y border-gray-100 py-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-gray-500">Order Date</p>
                  <p className="mt-1 font-medium">{order.date}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Products</p>
                  <p className="mt-1 font-medium">{order.items}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="mt-1 font-bold">৳{order.total}</p>
                </div>
              </div>

              <button
                type="button"
                className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
              >
                View Order Details
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <a
            href="/account/dashboard"
            className="font-semibold text-blue-600 hover:underline"
          >
            ← Back to Dashboard
          </a>
        </div>
      </div>
    </main>
  );
}