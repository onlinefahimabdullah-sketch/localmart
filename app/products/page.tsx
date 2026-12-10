"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/lib/cart-context";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: number;
  name: string;
  slug: string;
};

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock_quantity: number;
  image: string | null;
  category_id: number | null;
};

export default function ProductsPage() {
  const { addToCart } = useCart();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [wishlistBusyId, setWishlistBusyId] = useState<number | null>(null);
  const [wishlistMessage, setWishlistMessage] = useState("");

  useEffect(() => {
    void Promise.resolve().then(() => {
      const params = new URLSearchParams(window.location.search);
      const initialSearch = params.get("search");
      if (initialSearch) setSearch(initialSearch);
    });
  }, []);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setError("");

      const [categoryResult, productResult] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name, slug")
          .eq("active", true)
          .order("name"),

        supabase
          .from("products")
          .select(
            "id, name, description, price, compare_price, stock_quantity, image, category_id"
          )
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
      ]);

      if (categoryResult.error || productResult.error) {
        setError(
          categoryResult.error?.message ||
            productResult.error?.message ||
            "পণ্য লোড করা যায়নি।"
        );
      } else {
        const loadedCategories = categoryResult.data || [];
        setCategories(loadedCategories);
        setProducts(productResult.data || []);

        const requestedCategory = new URLSearchParams(window.location.search).get("category");
        if (requestedCategory) {
          const normalized = requestedCategory.trim().toLowerCase();
          const match = loadedCategories.find((category) =>
            category.slug?.trim().toLowerCase() === normalized ||
            category.name?.trim().toLowerCase() === normalized
          );
          setSelectedCategory(match ? String(match.id) : "__not_found__");
        }
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      const keyword = search.trim().toLowerCase();

      result = result.filter((product) => {
        return (
          product.name.toLowerCase().includes(keyword) ||
          product.description?.toLowerCase().includes(keyword)
        );
      });
    }

    if (selectedCategory !== "all") {
      result = result.filter(
        (product) => String(product.category_id) === selectedCategory
      );
    }

    if (sort === "low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    }

    return result;
  }, [products, search, selectedCategory, sort]);

  async function handleAddToWishlist(product: Product) {
    setWishlistMessage("");
    setWishlistBusyId(product.id);
    const client = createClient();
    const { data, error: authError } = await client.auth.getUser();
    if (authError || !data.user) {
      setWishlistBusyId(null);
      router.push(`/account/login?next=${encodeURIComponent("/account/wishlist")}`);
      return;
    }
    const { error: insertError } = await client
      .from("wishlist")
      .insert({ user_id: data.user.id, product_id: product.id });
    setWishlistBusyId(null);
    if (insertError?.code === "23505") setWishlistMessage("পণ্যটি আগে থেকেই Wishlist-এ আছে।");
    else if (insertError) setWishlistMessage("Wishlist-এ যোগ করা যায়নি। আবার চেষ্টা করুন।");
    else setWishlistMessage(`${product.name} Wishlist-এ যোগ হয়েছে।`);
  }

  function handleAddToCart(product: Product) {
    if (product.stock_quantity <= 0) return;

    addToCart({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image: product.image || "",
      stock_quantity: product.stock_quantity,
    });

    setMessage(`${product.name} কার্টে যোগ হয়েছে!`);

    setTimeout(() => {
      setMessage("");
    }, 2500);
  }

  return (
    <main className="min-h-screen bg-[#f7f9f6] px-4 py-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-sm text-gray-500 hover:text-black">
              ← হোমপেজ
            </Link>

            <h1 className="mt-4 text-3xl font-bold text-gray-900">
              আমাদের সব পণ্য
            </h1>

            <p className="mt-2 text-gray-500">
              আপনার পছন্দের পণ্য খুঁজে নিন।
            </p>
          </div>

          <Link
            href="/cart"
            className="rounded-xl bg-lime-600 px-5 py-3 text-sm font-bold text-white hover:bg-lime-700"
          >
            🛒 কার্ট দেখুন
          </Link>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
            ✓ {message}
          </div>
        )}

        <div className="mb-8 grid gap-3 md:grid-cols-3">
          <input
            type="text"
            placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-black"
          />

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none"
          >
            <option value="all">সব ক্যাটাগরি</option>
            {selectedCategory === "__not_found__" && <option value="__not_found__">ক্যাটাগরি পাওয়া যায়নি</option>}
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none"
          >
            <option value="default">ডিফল্ট সাজানো</option>
            <option value="low">দাম: কম থেকে বেশি</option>
            <option value="high">দাম: বেশি থেকে কম</option>
          </select>
        </div>

        {loading ? (
          <div className="py-20 text-center text-gray-500">
            পণ্য লোড হচ্ছে...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            পণ্য লোড করতে সমস্যা হয়েছে: {error}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl bg-white py-20 text-center text-gray-500">
            {selectedCategory === "__not_found__" ? "এই ক্যাটাগরিটি পাওয়া যায়নি।" : "কোনো পণ্য পাওয়া যায়নি।"}
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-gray-500">
              মোট {filteredProducts.length}টি পণ্য পাওয়া গেছে
            </p>

            {wishlistMessage && (
              <p role="status" className="mb-4 rounded-xl bg-lime-50 p-3 text-sm font-medium text-lime-800">{wishlistMessage}</p>
            )}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <button
                    type="button"
                    aria-label={`${product.name} Wishlist-এ যোগ করুন`}
                    title="Wishlist-এ যোগ করুন"
                    disabled={wishlistBusyId === product.id}
                    onClick={() => handleAddToWishlist(product)}
                    className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-2xl text-rose-600 shadow-sm transition hover:scale-110 hover:bg-rose-50 disabled:opacity-50"
                  >
                    {wishlistBusyId === product.id ? "…" : "♡"}
                  </button>
                  <Link
                    href={"/products/" + product.id}
                    className="block"
                  >
                    <div className="flex aspect-square items-center justify-center overflow-hidden bg-gray-100">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                      ) : (
                        <span className="text-6xl">🛍️</span>
                      )}
                    </div>

                    <div className="px-4 pt-4">
                      <h2 className="line-clamp-2 min-h-12 font-semibold text-gray-900">
                        {product.name}
                      </h2>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold text-gray-900">
                          ৳{Number(product.price).toLocaleString("en-BD")}
                        </span>

                        {product.compare_price &&
                          Number(product.compare_price) >
                            Number(product.price) && (
                            <span className="text-sm text-gray-400 line-through">
                              ৳
                              {Number(product.compare_price).toLocaleString(
                                "en-BD"
                              )}
                            </span>
                          )}
                      </div>

                      <p className="mt-2 text-xs text-gray-500">
                        {product.stock_quantity > 0
                          ? "স্টকে আছে"
                          : "স্টক শেষ"}
                      </p>
                    </div>
                  </Link>

                  <div className="p-4 pt-3">
                    <button
                      type="button"
                      disabled={product.stock_quantity <= 0}
                      onClick={() => handleAddToCart(product)}
                      className="w-full rounded-lg bg-lime-600 py-3 text-sm font-bold text-white transition hover:bg-lime-600 disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                      {product.stock_quantity > 0
                        ? "🛒 কার্টে যোগ করুন"
                        : "স্টক শেষ"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}