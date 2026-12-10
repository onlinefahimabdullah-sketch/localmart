import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminSidebar from "@/components/admin-sidebar";

type RecentOrder = {
  id: number;
  order_number: string;
  customer_name: string;
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
};

type DashboardStats = {
  total_orders: number;
  total_products: number;
  total_customers: number;
  total_revenue: number;
  recent_orders: RecentOrder[];
};

function formatMoney(value: number) {
  return "৳" + Number(value || 0).toLocaleString("en-BD");
}

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_store_admin");

  if (adminError || isAdmin !== true) {
    redirect("/admin/login");
  }

  const { data, error } = await supabase.rpc(
    "get_admin_dashboard_stats"
  );

  const stats = data as DashboardStats | null;

  const cards = [
    {
      title: "Total Orders",
      value: stats?.total_orders ?? 0,
      icon: "Orders",
      description: "All store orders",
    },
    {
      title: "Total Products",
      value: stats?.total_products ?? 0,
      icon: "Products",
      description: "Products in inventory",
    },
    {
      title: "Registered Customers",
      value: stats?.total_customers ?? 0,
      icon: "Customers",
      description: "Customer profiles",
    },
    {
      title: "Delivered Revenue",
      value: formatMoney(stats?.total_revenue ?? 0),
      icon: "Revenue",
      description: "From delivered orders",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-white md:flex">
  <AdminSidebar />
  <div className="min-w-0 flex-1">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold">
              LocalMart Admin
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Store Administration Dashboard
            </p>
          </div>

          <span className="rounded-full bg-blue-950 px-4 py-2 text-sm text-blue-300">
            Store Admin
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <h2 className="text-3xl font-bold">
            Dashboard Overview
          </h2>
          <p className="mt-2 text-slate-400">
            Welcome back, {user.email}
          </p>
        </div>

        {error ? (
          <div className="mb-6 rounded-xl border border-red-800 bg-red-950 p-4 text-red-300">
            Dashboard data could not be loaded: {error.message}
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
                >
                  <p className="text-sm text-slate-400">
                    {card.title}
                  </p>

                  <p className="mt-4 text-3xl font-bold">
                    {card.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>

            <section className="mt-10 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <div className="border-b border-slate-800 px-6 py-5">
                <h3 className="text-xl font-semibold">
                  Recent Orders
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Latest 8 customer orders
                </p>
              </div>

              {!stats?.recent_orders?.length ? (
                <p className="p-8 text-center text-slate-400">
                  No orders found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-800/60 text-slate-400">
                      <tr>
                        <th className="px-6 py-4">Order</th>
                        <th className="px-6 py-4">Customer</th>
                        <th className="px-6 py-4">Total</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Payment</th>
                      </tr>
                    </thead>

                    <tbody>
                      {stats.recent_orders.map((order) => (
                        <tr
                          key={order.id}
                          className="border-t border-slate-800"
                        >
                          <td className="whitespace-nowrap px-6 py-4 font-medium">
                            {order.order_number}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-slate-300">
                            {order.customer_name}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            {formatMoney(order.total)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            {formatStatus(order.status)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-slate-300">
                            {formatStatus(order.payment_status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h3 className="text-lg font-semibold">
            Administrator Account
          </h3>
          <p className="mt-3 text-sm text-slate-400">
            {user.email}
          </p>
          <p className="mt-2 text-sm text-green-400">
            Admin access verified
          </p>
        </section>
      </div>
      </div>
    </main>
  );
}