import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const categories = [
  "Groceries",
  "Fashion",
  "Electronics",
  "Home & Living",
  "Beauty",
  "Baby & Kids",
  "Sports",
  "Others",
];

const benefits = [
  { icon: "🚚", title: "Fast Delivery", text: "Get your orders delivered quickly." },
  { icon: "🔒", title: "Secure Shopping", text: "Shop with confidence and safety." },
  { icon: "💳", title: "Easy Payments", text: "Convenient payment options." },
  { icon: "↩️", title: "Easy Returns", text: "Simple and hassle-free returns." },
];

export default async function Home() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: settings } = await supabase
    .from("store_settings")
    .select("setting_key, setting_value");

  const setting = (key: string, fallback = "") =>
    settings?.find((item) => item.setting_key === key)?.setting_value || fallback;

  const storeName = setting("store_name", "LocalMart");
  const logoUrl = setting("logo_url");
  const storePhone = setting("store_phone");
  const storeEmail = setting("store_email");
  const storeAddress = setting("store_address");
  const freeDeliveryMinimum = Number(setting("free_delivery_minimum", "2000"));
  const storeOpen = setting("store_open", "true").toLowerCase() === "true";

  return (
    <main className="min-h-screen bg-white text-slate-800">
      {!storeOpen && (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-4 text-center">
          <p className="font-bold text-amber-900">
            🔔 Our Store Is Currently Closed
          </p>
          <p className="mt-1 text-sm text-amber-800">
            You can browse our products, but ordering is temporarily unavailable.
            Please visit us again soon.
          </p>
        </div>
      )}

      <div className="bg-slate-900 px-4 py-2 text-center text-xs text-white">
        Free delivery on orders over ৳{freeDeliveryMinimum.toLocaleString("en-BD")} · Shop more, save more!
      </div>

      <header className="border-b border-slate-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="flex items-center gap-2 text-2xl font-black tracking-tight">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={storeName}
                className="h-10 w-auto max-w-40 object-contain"
              />
            ) : (
              <span>
                {storeName}
                <span className="text-lime-600">.</span>
              </span>
            )}
          </Link>

          <form
            action="/products"
            method="GET"
            className="flex min-w-[240px] flex-1 md:max-w-xl"
          >
            <input
              type="search"
              name="search"
              placeholder="Search for products, brands and more..."
              className="w-full rounded-l-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-lime-500"
            />
            <button
              type="submit"
              className="flex items-center rounded-r-xl bg-lime-500 px-6 font-semibold text-slate-900 hover:bg-lime-400"
            >
              Search
            </button>
          </form>

          <nav className="flex items-center gap-5 text-sm font-medium">
            <Link href="/account/wishlist" className="hover:text-lime-600">♡ Wishlist</Link>
            <Link href="/cart" className="hover:text-lime-600">🛒 Cart</Link>
            <Link href="/account/login" className="hover:text-lime-600">Account</Link>
          </nav>
        </div>

        <div className="mx-auto flex max-w-7xl gap-7 overflow-x-auto px-5 pb-4 text-sm text-slate-600">
          <Link href="/products">All Categories</Link>
          {categories.slice(0, 5).map((category) => (
            <Link href="/products" key={category} className="whitespace-nowrap hover:text-lime-600">
              {category}
            </Link>
          ))}
          <Link href="/products" className="text-lime-700">Offers</Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 pt-8">
        <div className="relative flex min-h-[390px] items-center overflow-hidden rounded-3xl bg-gradient-to-br from-lime-50 to-green-100 px-8 py-12 md:px-16">
          <div className="relative z-10 max-w-xl">
            <span className="rounded-full bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-lime-800">
              Your everyday shopping destination
            </span>
            <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight text-slate-800 md:text-6xl">
              Everything you need.
              <span className="block text-lime-600">All in one place.</span>
            </h1>
            <p className="mt-5 max-w-md leading-7 text-slate-600">
              Discover everyday essentials, exciting finds and great deals.
              A better shopping experience starts here.
            </p>
            <Link
              href="/products"
              className="mt-8 inline-block rounded-xl bg-slate-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-lime-700"
            >
              Explore Products →
            </Link>
          </div>

          <div className="absolute right-8 top-10 hidden h-64 w-64 rounded-full bg-lime-200/70 md:block" />
          <div className="absolute right-20 top-28 hidden text-9xl md:block">🛍️</div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 py-10 md:grid-cols-4">
        {benefits.map((benefit) => (
          <div key={benefit.title} className="rounded-2xl border border-slate-100 p-5">
            <div className="text-3xl">{benefit.icon}</div>
            <h3 className="mt-3 font-bold">{benefit.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{benefit.text}</p>
          </div>
        ))}
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-7 flex items-end justify-between">
          <div>
            <p className="text-sm font-bold text-lime-700">EXPLORE OUR STORE</p>
            <h2 className="mt-2 text-3xl font-black">Shop by Category</h2>
          </div>
          <Link href="/products" className="text-sm font-bold text-lime-700">View all →</Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((category, index) => (
            <Link
              href="/products"
              key={category}
              className="rounded-2xl border border-slate-100 bg-slate-50 p-6 transition hover:-translate-y-1 hover:border-lime-300 hover:bg-lime-50"
            >
              <div className="text-4xl">
                {["🥬", "👕", "📱", "🏠", "💄", "🧸", "⚽", "✨"][index]}
              </div>
              <h3 className="mt-4 font-bold">{category}</h3>
              <p className="mt-1 text-xs text-slate-500">Explore products →</p>
            </Link>
          ))}
        </div>
      </section>

      <footer className="mt-16 bg-slate-950 px-5 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-black">
              {logoUrl ? (
                <img src={logoUrl} alt={storeName} className="h-10 w-auto max-w-40 object-contain" />
              ) : (
                <>
                  {storeName}<span className="text-lime-400">.</span>
                </>
              )}
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-400">
              Everything you need, all in one place.
              Your everyday shopping destination.
            </p>
          </div>

          <div className="text-sm leading-8 text-slate-400">
            <p className="font-bold text-white">Contact Information</p>
            {storePhone && <p>Phone: {storePhone}</p>}
            {storeEmail && <p>Email: {storeEmail}</p>}
            {storeAddress && <p>Address: {storeAddress}</p>}
          </div>

          <div className="text-sm leading-8 text-slate-400">
            <p>About Us</p>
            <p>Contact</p>
            <p>Shipping & Returns</p>
            <p>Privacy Policy</p>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-slate-800 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} {storeName}. All rights reserved.
        </div>
      </footer>
    </main>
  );
}