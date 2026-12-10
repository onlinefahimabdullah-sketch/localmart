"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";

const menuItems = [
  { name: "Dashboard", href: "/admin", icon: "D" },
  { name: "Products", href: "/admin/products", icon: "P" },
  { name: "Categories", href: "/admin/categories", icon: "C" },
  { name: "Orders", href: "/admin/orders", icon: "O" },
  { name: "Customers", href: "/admin/customers", icon: "U" },
  { name: "Payments", href: "/admin/payments", icon: "M" },
  { name: "Inventory", href: "/admin/inventory", icon: "I" },
  { name: "Settings", href: "/admin/settings", icon: "S" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoggingOut(false);
      alert("Logout failed. Please try again.");
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <aside className="flex min-h-screen w-full flex-col border-r border-slate-800 bg-slate-900 text-white md:w-64 md:shrink-0">
      <div className="border-b border-slate-800 px-6 py-6">
        <h1 className="text-2xl font-bold tracking-tight">
          LocalMart
        </h1>
        <p className="mt-1 text-xs tracking-widest text-slate-500">
          ADMINISTRATION
        </p>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Main Menu
        </p>

        {menuItems.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition " +
                (active
                  ? "bg-lime-400 text-slate-950 shadow-lg shadow-lime-950/20"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white")
              }
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-xs font-bold">
                {item.icon}
              </span>
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <p className="mb-3 px-3 text-xs text-slate-500">
          Store Administration
        </p>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full rounded-xl px-3 py-3 text-left text-sm font-medium text-red-400 transition hover:bg-red-950/40 disabled:opacity-50"
        >
          {loggingOut ? "Signing out..." : "Sign Out"}
        </button>
      </div>
    </aside>
  );
}