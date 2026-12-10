"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type WishlistProduct = {
  id: number;
  name: string;
  slug: string;
  price: number;
  compare_price: number | null;
  image_url: string | null;
  image: string | null;
  stock_quantity: number;
};

type WishlistEntry = {
  id: number;
  product_id: number;
  product: WishlistProduct | null;
};

export default function WishlistPage() {
  const [entries, setEntries] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWishlist() {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData.user) {
        window.location.replace("/account/login");
        return;
      }

      const { data: wishlistData, error: wishlistError } = await supabase
        .from("wishlist")
        .select("id, product_id")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });

      if (wishlistError) {
        setError("Could not load your wishlist. Please refresh and try again.");
        setLoading(false);
        return;
      }

      const rows = wishlistData ?? [];
      if (!rows.length) {
        setEntries([]);
        setLoading(false);
        return;
      }

      const productIds = rows.map((row) => row.product_id);
      const { data: productData, error: productError } = await supabase
        .from("products")
        .select("id, name, slug, price, compare_price, image_url, image, stock_quantity")
        .in("id", productIds);

      if (productError) {
        setError("Wishlist loaded, but product information could not be retrieved.");
        setLoading(false);
        return;
      }

      const products = new Map((productData ?? []).map((product) => [product.id, product as WishlistProduct]));
      setEntries(rows.map((row) => ({
        id: row.id,
        product_id: row.product_id,
        product: products.get(row.product_id) ?? null,
      })));
      setLoading(false);
    }

    loadWishlist();
  }, []);

  async function removeProduct(entry: WishlistEntry) {
    setError("");
    setRemovingId(entry.product_id);
    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      setRemovingId(null);
      setError("Your session has expired. Please log in again.");
      return;
    }

    const { error: deleteError } = await supabase
      .from("wishlist")
      .delete()
      .eq("id", entry.id)
      .eq("user_id", authData.user.id);

    setRemovingId(null);
    if (deleteError) {
      setError("Could not remove this product from your wishlist.");
      return;
    }
    setEntries((current) => current.filter((item) => item.id !== entry.id));
  }

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-50"><p className="text-slate-500">Loading your wishlist...</p></main>;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold text-slate-900">My Wishlist <span aria-hidden="true">♥</span></h1>
        <p className="mb-8 mt-2 text-slate-500">Your favorite products in one place.</p>

        {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        {entries.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
            <div className="text-4xl">♡</div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">Your wishlist is empty</h2>
            <p className="mt-1 text-sm text-slate-500">Save products you love and find them here later.</p>
            <Link href="/products" className="mt-5 inline-block rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white">Explore Products</Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry) => {
              const product = entry.product;
              if (!product) {
                return (
                  <article key={entry.id} className="rounded-2xl bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">This product is no longer available.</p>
                    <button onClick={() => removeProduct(entry)} disabled={removingId === entry.product_id} className="mt-4 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-60">Remove</button>
                  </article>
                );
              }

              return (
                <article key={entry.id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                  <Link href={`/products/${product.id}`} className="block">
                    <div className="flex h-52 items-center justify-center bg-slate-100">
                      {(product.image_url || product.image) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.image_url || product.image || ""} alt={product.name} className="h-full w-full object-contain" />
                      ) : <span className="text-5xl">🛍️</span>}
                    </div>
                    <div className="p-5">
                      <h2 className="font-semibold text-slate-900">{product.name}</h2>
                      <div className="mt-2 flex items-center gap-2">
                        <p className="text-lg font-bold text-slate-900">৳{Number(product.price).toLocaleString("en-BD")}</p>
                        {product.compare_price && product.compare_price > product.price && <p className="text-sm text-slate-400 line-through">৳{Number(product.compare_price).toLocaleString("en-BD")}</p>}
                      </div>
                      <p className={`mt-2 text-xs font-medium ${product.stock_quantity > 0 ? "text-emerald-700" : "text-red-600"}`}>{product.stock_quantity > 0 ? "In stock" : "Out of stock"}</p>
                    </div>
                  </Link>
                  <div className="px-5 pb-5">
                    <button onClick={() => removeProduct(entry)} disabled={removingId === entry.product_id} className="w-full rounded-xl border border-red-200 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60">
                      {removingId === entry.product_id ? "Removing..." : "Remove from Wishlist"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Link href="/account/dashboard" className="mt-8 inline-block text-sm font-semibold text-emerald-700 hover:underline">← Back to Dashboard</Link>
      </div>
    </main>
  );
}
