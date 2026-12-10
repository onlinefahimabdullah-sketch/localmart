"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart-context";

const links = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/dashboard", label: "My Account" },
  { href: "/cart", label: "Cart" },
];

export function StoreChrome() {
  const pathname = usePathname();
  const { cartCount } = useCart();

  if (pathname === "/" || pathname.startsWith("/admin") || pathname.startsWith("/auth")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm shadow-slate-900/[0.025] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7 lg:px-10">
        <Link href="/" className="flex items-center gap-2.5" aria-label="LocalMart home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-500 text-lg font-black text-slate-950">L</span>
          <span className="text-xl font-black tracking-tight text-slate-950">LocalMart</span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {links.map((link) => {
            const active = link.href === "/"
              ? pathname === "/"
              : pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-2 text-xs font-bold transition sm:px-4 sm:text-sm ${active ? "bg-lime-100 text-lime-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
              >
                {link.label === "Cart" && cartCount > 0 ? "Cart · " + cartCount : link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
