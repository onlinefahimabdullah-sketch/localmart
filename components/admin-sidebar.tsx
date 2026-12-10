"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";

const menuItems = [
  { name: "Dashboard", href: "/admin", icon: "⌂" },
  { name: "Products", href: "/admin/products", icon: "▦" },
  { name: "Categories", href: "/admin/categories", icon: "◫" },
  { name: "Orders", href: "/admin/orders", icon: "▤" },
  { name: "Customers", href: "/admin/customers", icon: "♙" },
  { name: "Payments", href: "/admin/payments", icon: "৳" },
  { name: "Inventory", href: "/admin/inventory", icon: "▥" },
  { name: "Settings", href: "/admin/settings", icon: "⚙" },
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
    <aside className="z-20 flex w-full shrink-0 flex-col border-b border-slate-200 bg-white text-slate-800 md:sticky md:top-0 md:h-screen md:w-[260px] md:border-b-0 md:border-r">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 md:px-6 md:py-7">
        <Link href="/admin" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime-400 text-xl font-black text-slate-950 shadow-sm shadow-lime-200">L</span>
          <span><span className="block text-lg font-black tracking-[-0.06em] text-slate-900">LocalMart</span><span className="mt-0.5 block text-[9px] font-extrabold tracking-[0.2em] text-slate-400">STORE CONSOLE</span></span>
        </Link>
        <span className="hidden rounded-full bg-lime-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-lime-800 md:inline-flex">Admin</span>
      </div>

      <nav className="flex flex-1 gap-1 overflow-x-auto px-3 py-3 md:block md:space-y-1 md:overflow-y-auto md:px-4 md:py-6">
        <p className="mb-3 hidden px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400 md:block">Workspace</p>
        {menuItems.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
              className={"flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-xs font-bold transition md:mb-1 md:px-3.5 md:text-[13px] " +
                (active ? "bg-lime-100 text-lime-950 shadow-sm shadow-lime-900/5" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}>
              <span className={"flex h-7 w-7 items-center justify-center rounded-lg text-base " + (active ? "bg-lime-300/70 text-lime-950" : "bg-slate-100 text-slate-500")}>{item.icon}</span>
              <span className="whitespace-nowrap">{item.name}</span>
              {active && <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-lime-600 md:block" />}
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t border-slate-100 p-4 md:block">
        <div className="mb-3 rounded-2xl bg-slate-50 p-3">
          <p className="text-xs font-bold text-slate-800">Store administration</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">Manage your products, orders and customers.</p>
        </div>
        <button type="button" onClick={handleLogout} disabled={loggingOut}
          className="w-full rounded-xl px-3 py-3 text-left text-xs font-bold text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50">
          {loggingOut ? "Signing out..." : "↗  Sign out"}
        </button>
      </div>
      <button type="button" onClick={handleLogout} disabled={loggingOut}
        className="shrink-0 px-4 py-3 text-xs font-bold text-red-600 md:hidden">
        {loggingOut ? "Signing out..." : "Sign out"}
      </button>
    </aside>
  );
}