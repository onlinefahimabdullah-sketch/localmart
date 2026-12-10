"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/lib/cart-context";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock_quantity: number;
  image: string | null;
  image_url: string | null;
  category_id: number | null;
  is_active: boolean;
};

export default function ProductDetailsPage() {
    const { addToCart } = useCart();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [category, setCategory] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState("");
  const [wishlistBusy, setWishlistBusy] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      setError("");

      const productId = Number(id);

      if (!Number.isInteger(productId) || productId <= 0) {
        setError("Invalid product ID.");
        setLoading(false);
        return;
      }

      const { data, error: productError } = await supabase
        .from("products")
        .select(
          "id, name, description, price, compare_price, stock_quantity, image, image_url, category_id, is_active"
        )
        .eq("id", productId)
        .eq("is_active", true)
        .maybeSingle();

      if (productError) {
        setError(productError.message);
        setLoading(false);
        return;
      }

      if (!data) {
        setProduct(null);
        setLoading(false);
        return;
      }

      setProduct(data);
      setQuantity(1);

      if (data.category_id) {
        const { data: categoryData } = await supabase
          .from("categories")
          .select("name")
          .eq("id", data.category_id)
          .maybeSingle();

        setCategory(categoryData?.name || "General");
      } else {
        setCategory("General");
      }

      setLoading(false);
    }

    loadProduct();
  }, [id]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-semibold text-slate-600">
          Loading product...
        </p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5">
        <h1 className="text-3xl font-black">Product Not Found</h1>
        <p className="mt-3 text-center text-red-600">
          {error || "This product does not exist or is unavailable."}
        </p>
        <Link
          href="/products"
          className="mt-5 font-semibold text-emerald-700"
        >
          ← Back to Products
        </Link>
      </main>
    );
  }

  const selectedProductId = product.id;

  async function addToWishlist() {
    setWishlistMessage("");
    setWishlistBusy(true);
    const client = createClient();
    const { data: authData, error: authError } = await client.auth.getUser();

    if (authError || !authData.user) {
      setWishlistBusy(false);
      setWishlistMessage("Please log in to save products to your wishlist.");
      return;
    }

    const { error: insertError } = await client
      .from("wishlist")
      .insert({ user_id: authData.user.id, product_id: selectedProductId });

    setWishlistBusy(false);
    if (insertError?.code === "23505") {
      setWishlistMessage("This product is already in your wishlist.");
    } else if (insertError) {
      setWishlistMessage("Could not save this product. Please try again.");
    } else {
      setWishlistMessage("Added to your wishlist.");
    }
  }

  const imageUrl = product.image_url || product.image;
  const inStock = product.stock_quantity > 0;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-2xl font-black text-emerald-700">
            LocalMart<span className="text-amber-500">.</span>
          </Link>

          <Link
            href="/products"
            className="text-sm font-semibold text-slate-600"
          >
            ← All Products
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-7 text-sm text-slate-500">
          Home / Products / {category} / {product.name}
        </div>

        <div className="grid gap-10 rounded-3xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-9xl">🛍️</span>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-emerald-700">
              {category}
            </p>

            <h1 className="text-3xl font-black md:text-4xl">
              {product.name}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-black text-emerald-700">
                ৳{Number(product.price).toLocaleString("en-US")}
              </span>

              {product.compare_price &&
                Number(product.compare_price) > Number(product.price) && (
                  <span className="text-lg text-slate-400 line-through">
                    ৳{Number(product.compare_price).toLocaleString("en-US")}
                  </span>
                )}
            </div>

            <p className="mt-6 leading-7 text-slate-600">
              {product.description || "No description available."}
            </p>

            <p
              className={`mt-6 font-semibold ${
                inStock ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {inStock
  ? "In Stock (" + product.stock_quantity + " available)"
  : "Out of Stock"}
            </p>

            {inStock && (
              <>
                <div className="mt-7 flex items-center gap-4">
                  <span className="font-semibold">Quantity:</span>

                  <div className="flex items-center rounded-xl border">
                    <button
                      onClick={() => {
                        setQuantity((q) => Math.max(1, q - 1));
                        setAdded(false);
                      }}
                      disabled={quantity <= 1}
                      className="px-4 py-2 text-xl disabled:opacity-30"
                    >
                      −
                    </button>

                    <span className="min-w-10 text-center font-bold">
                      {quantity}
                    </span>

                    <button
                      onClick={() => {
                        setQuantity((q) =>
                          Math.min(product.stock_quantity, q + 1)
                        );
                        setAdded(false);
                      }}
                      disabled={quantity >= product.stock_quantity}
                      className="px-4 py-2 text-xl disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>

            <button
              type="button"
              onClick={addToWishlist}
              disabled={wishlistBusy}
              className="mt-3 rounded-xl border border-emerald-200 px-7 py-3 font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
            >
              {wishlistBusy ? "Saving..." : "♡ Add to Wishlist"}
            </button>
            {wishlistMessage && (
              <p role="status" className="mt-3 text-sm font-medium text-emerald-700">{wishlistMessage}</p>
            )}

                <button
  onClick={() => {
    addToCart(
      {
        id: product.id,
        name: product.name,
        price: Number(product.price),
        image: product.image_url || product.image,
        stock_quantity: product.stock_quantity,
      },
      quantity
    );

    setAdded(true);
  }}
  className="mt-7 rounded-xl bg-emerald-700 px-7 py-4 font-bold text-white transition hover:bg-emerald-800"
>
  Add to Cart — ৳
  {(Number(product.price) * quantity).toLocaleString("en-US")}
</button>

                {added && (
  <div className="mt-4 rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">
    Product added to cart successfully!
    <Link
      href="/cart"
      className="ml-2 underline"
    >
      View Cart
    </Link>
  </div>
)}
              </>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t bg-white px-5 py-8 text-center text-sm text-slate-500">
        © 2026 LocalMart. All rights reserved.
      </footer>
    </main>
  );
}