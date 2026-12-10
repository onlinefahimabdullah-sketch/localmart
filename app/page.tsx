import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const categoryDesign = [
  { name: "Groceries", icon: "🥬", note: "Fresh everyday picks", tone: "from-lime-100 to-emerald-50" },
  { name: "Fashion", icon: "👕", note: "Style your day", tone: "from-rose-100 to-orange-50" },
  { name: "Electronics", icon: "🎧", note: "Smart essentials", tone: "from-sky-100 to-cyan-50" },
  { name: "Home & Living", icon: "🪴", note: "Make room for better", tone: "from-amber-100 to-yellow-50" },
  { name: "Beauty", icon: "🧴", note: "Your daily ritual", tone: "from-fuchsia-100 to-pink-50" },
  { name: "Baby & Kids", icon: "🧸", note: "Little happy things", tone: "from-violet-100 to-indigo-50" },
  { name: "Sports", icon: "⚽", note: "Move with energy", tone: "from-orange-100 to-amber-50" },
  { name: "Others", icon: "✨", note: "Find something new", tone: "from-slate-200 to-slate-50" },
];

const benefits = [
  { icon: "↗", title: "Delivery you can count on", text: "A smooth journey from checkout to doorstep." },
  { icon: "◇", title: "Shopping made secure", text: "Your account and orders are handled with care." },
  { icon: "৳", title: "Convenient payments", text: "Choose a payment option that works for you." },
  { icon: "↺", title: "Support when you need it", text: "We're here to help make things right." },
];

export default async function Home() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [{ data: settings }, { data: databaseCategories }] = await Promise.all([
    supabase.from("store_settings").select("setting_key, setting_value"),
    supabase.from("categories").select("id, name, slug").eq("active", true).order("name"),
  ]);

  const setting = (key: string, fallback = "") =>
    settings?.find((item) => item.setting_key === key)?.setting_value || fallback;

  const categoryRows = (databaseCategories || []) as Array<{ name: string; slug: string | null }>;
  const storeCategories = categoryRows.map((category) => {
    const design = categoryDesign.find((item) =>
      item.name.toLowerCase() === category.name.trim().toLowerCase() ||
      item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === category.slug?.trim().toLowerCase()
    );
    return {
      name: category.name,
      slug: category.slug || category.name,
      icon: design?.icon || "✨",
      note: design?.note || "Explore this collection",
      tone: design?.tone || "from-lime-100 to-emerald-50",
    };
  });
  const categories = storeCategories;

  const storeName = setting("store_name", "LocalMart");
  const logoUrl = setting("logo_url");
  const storePhone = setting("store_phone");
  const storeEmail = setting("store_email");
  const storeAddress = setting("store_address");
  const freeDeliveryMinimum = Number(setting("free_delivery_minimum", "2000"));
  const storeOpen = setting("store_open", "true").toLowerCase() === "true";

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      {!storeOpen && (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-center text-sm text-amber-900">
          <span className="font-semibold">Store currently closed.</span> You can still browse our collection.
        </div>
      )}

      <div className="bg-[#17251b] px-4 py-2.5 text-center text-[11px] font-semibold tracking-[0.13em] text-lime-100 sm:text-xs">
        A LITTLE MORE JOY IN EVERYDAY SHOPPING <span className="mx-2 text-lime-400">·</span> FREE DELIVERY OVER ৳{freeDeliveryMinimum.toLocaleString("en-BD")}
      </div>

      <header className="sticky top-0 z-30 border-b border-slate-100/90 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-4 px-4 py-4 sm:px-7 lg:flex-nowrap lg:px-10">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            {logoUrl ? <img src={logoUrl} alt={storeName} className="h-10 w-auto max-w-40 object-contain" /> : (
              <>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime-400 text-xl font-black text-slate-950">L</span>
                <span className="text-[23px] font-black tracking-[-0.07em] text-slate-900">{storeName}<span className="text-lime-500">.</span></span>
              </>
            )}
          </Link>

          <form action="/products" method="GET" className="order-3 flex w-full min-w-0 lg:order-none lg:mx-8 lg:flex-1">
            <label className="flex w-full items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-5 py-3 transition focus-within:border-lime-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-lime-100">
              <span className="text-lg text-slate-400" aria-hidden="true">⌕</span>
              <input type="search" name="search" placeholder="Search products, categories and more" className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400" />
              <button type="submit" className="hidden rounded-full bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-lime-700 sm:block">Search</button>
            </label>
          </form>

          <nav className="ml-auto flex items-center gap-2 text-sm font-semibold sm:gap-5">
            <Link href="/account/wishlist" className="rounded-full px-2 py-2 text-slate-600 hover:bg-lime-50 hover:text-lime-800"><span className="mr-1.5">♡</span><span className="hidden sm:inline">Wishlist</span></Link>
            <Link href="/cart" className="rounded-full px-2 py-2 text-slate-600 hover:bg-lime-50 hover:text-lime-800"><span className="mr-1.5">▢</span><span className="hidden sm:inline">Cart</span></Link>
            <Link href="/account/login" className="rounded-full bg-lime-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm shadow-lime-200 hover:bg-lime-300 sm:px-5">My account</Link>
          </nav>
        </div>
        <div className="mx-auto flex max-w-[1440px] items-center gap-7 overflow-x-auto px-4 pb-3 text-xs font-semibold text-slate-500 sm:px-7 lg:px-10">
          <Link href="/products" className="whitespace-nowrap text-slate-900 hover:text-lime-700">Shop all</Link>
          {categories.slice(0, 6).map((category) => <Link href={`/products?category=${encodeURIComponent("slug" in category ? category.slug : category.name)}`} key={category.name} className="whitespace-nowrap hover:text-lime-700">{category.name}</Link>)}
          <Link href="/products" className="whitespace-nowrap text-lime-700">Special offers ↗</Link>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-7 sm:pt-9 lg:px-10">
        <div className="relative isolate overflow-hidden rounded-[30px] bg-[#eff8df] px-6 py-12 sm:rounded-[38px] sm:px-12 sm:py-16 lg:min-h-[490px] lg:px-20 lg:py-20">
          <div className="absolute -right-20 -top-28 -z-10 h-[420px] w-[420px] rounded-full border-[1px] border-lime-300/70 sm:right-0 sm:top-[-170px] sm:h-[650px] sm:w-[650px]" />
          <div className="absolute right-10 top-12 -z-10 h-52 w-52 rounded-full bg-lime-300/40 blur-3xl sm:right-28 sm:top-20 sm:h-72 sm:w-72" />
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-lime-800/10 bg-white/70 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-lime-900">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-500" /> Everyday finds, thoughtfully brought together
            </span>
            <h1 className="mt-7 max-w-xl text-[42px] font-black leading-[1.04] tracking-[-0.065em] text-[#17251b] sm:text-6xl lg:text-[76px]">
              Good finds.<br />Better <span className="text-lime-700">everyday.</span>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">
              From little essentials to things you’ll love discovering — make every shopping trip feel easy.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/products" className="inline-flex items-center gap-4 rounded-full bg-[#17251b] px-7 py-4 text-sm font-bold text-white shadow-xl shadow-slate-900/10 hover:-translate-y-0.5 hover:bg-lime-800">
                Explore the collection <span className="text-lime-300">↗</span>
              </Link>
              <Link href="#categories" className="px-3 py-3 text-sm font-bold text-slate-700 hover:text-lime-800">Browse categories</Link>
            </div>
          </div>
          <div className="pointer-events-none absolute -bottom-12 right-[-20px] hidden h-[410px] w-[410px] items-center justify-center rounded-full bg-lime-300/35 lg:flex">
            <div className="flex h-[310px] w-[310px] rotate-[-8deg] items-center justify-center rounded-full border border-white/70 bg-gradient-to-br from-white/90 to-lime-100 text-[150px] shadow-2xl shadow-lime-900/10">🛍️</div>
            <div className="absolute right-4 top-12 rounded-2xl bg-white px-5 py-4 text-xs font-bold text-slate-700 shadow-xl">A better kind<br/><span className="text-lime-700">of everyday.</span></div>
          </div>
          <div className="absolute bottom-0 right-0 h-2 w-1/3 bg-lime-400 lg:w-1/4" />
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] grid-cols-2 gap-3 px-4 py-8 sm:grid-cols-4 sm:gap-4 sm:px-7 sm:py-10 lg:px-10">
        {benefits.map((benefit) => (
          <div key={benefit.title} className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-4 sm:items-center sm:gap-4 sm:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-50 text-xl font-bold text-lime-800">{benefit.icon}</span>
            <div><h3 className="text-xs font-extrabold text-slate-800 sm:text-sm">{benefit.title}</h3><p className="mt-1 hidden text-xs leading-5 text-slate-500 sm:block">{benefit.text}</p></div>
          </div>
        ))}
      </section>

      <section id="categories" className="mx-auto max-w-[1440px] px-4 py-9 sm:px-7 sm:py-14 lg:px-10">
        <div className="mb-7 flex items-end justify-between sm:mb-9">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-lime-700">Find your favourites</p><h2 className="mt-2 text-3xl font-black tracking-[-0.055em] text-slate-900 sm:text-4xl">Explore categories</h2><p className="mt-2 text-sm text-slate-500">A little something for every part of your day.</p></div>
          <Link href="/products" className="hidden rounded-full border border-slate-200 px-5 py-3 text-xs font-bold text-slate-700 hover:border-lime-400 hover:text-lime-800 sm:block">View everything ↗</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
          {categories.map((category) => (
            <Link href={`/products?category=${encodeURIComponent("slug" in category ? category.slug : category.name)}`} key={category.name} className="group relative overflow-hidden rounded-[22px] border border-slate-100 bg-white p-4 transition duration-300 hover:-translate-y-1 hover:border-lime-200 hover:shadow-xl hover:shadow-lime-900/5 sm:rounded-[26px] sm:p-6">
              <div className={`flex aspect-[1.55/1] items-center justify-center rounded-[17px] bg-gradient-to-br ${category.tone} text-5xl transition duration-300 group-hover:scale-[1.02] sm:text-6xl`}>{category.icon}</div>
              <div className="mt-4 flex items-center justify-between gap-2"><div><h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{category.name}</h3><p className="mt-1 text-[11px] text-slate-500">{category.note}</p></div><span className="text-lg text-lime-700 transition group-hover:translate-x-1">↗</span></div>
            </Link>
          ))}
        </div>
        <Link href="/products" className="mt-5 block rounded-full border border-slate-200 px-5 py-3 text-center text-xs font-bold text-slate-700 sm:hidden">View all products ↗</Link>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-5 sm:px-7 sm:py-10 lg:px-10">
        <div className="relative overflow-hidden rounded-[28px] bg-[#17251b] px-7 py-10 text-white sm:px-12 sm:py-14">
          <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-lime-400/10" />
          <div className="relative max-w-xl"><p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-lime-300">Your next favourite is waiting</p><h2 className="mt-3 text-3xl font-black tracking-[-0.05em] sm:text-4xl">Make room for a little discovery.</h2><p className="mt-3 max-w-md text-sm leading-6 text-slate-300">Explore the store and find the things that make everyday life feel that bit better.</p><Link href="/products" className="mt-6 inline-flex rounded-full bg-lime-400 px-6 py-3.5 text-xs font-extrabold text-slate-950 hover:bg-lime-300">Start exploring ↗</Link></div>
        </div>
      </section>

      <footer className="mt-14 bg-[#111c15] px-4 pb-7 pt-14 text-white sm:px-7 sm:pt-16 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 text-2xl font-black tracking-[-0.06em]">{logoUrl ? <img src={logoUrl} alt={storeName} className="h-10 w-auto max-w-40 object-contain" /> : <><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-400 text-lg text-slate-950">L</span>{storeName}<span className="text-lime-400">.</span></>}</Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">Thoughtful finds for everyday living. Discover more of what you love, all in one place.</p>
          </div>
          <div className="text-sm leading-8 text-slate-400"><p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-lime-300">Get in touch</p>{storePhone && <p>Phone: {storePhone}</p>}{storeEmail && <p>Email: {storeEmail}</p>}{storeAddress && <p>{storeAddress}</p>}</div>
          <div className="text-sm leading-8 text-slate-400"><p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-lime-300">Helpful links</p><Link className="block hover:text-white" href="/products">Shop all</Link><Link className="block hover:text-white" href="/account">My account</Link><Link className="block hover:text-white" href="/cart">Shopping cart</Link><Link className="block hover:text-white" href="/account/wishlist">Wishlist</Link></div>
        </div>
        <div className="mx-auto mt-12 max-w-[1440px] border-t border-white/10 pt-6 text-xs text-slate-500">© {new Date().getFullYear()} {storeName}. All rights reserved.</div>
      </footer>
    </main>
  );
}