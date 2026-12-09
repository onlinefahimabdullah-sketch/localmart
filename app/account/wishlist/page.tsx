"use client";

import Link from "next/link";
import { useState } from "react";

const initialProducts = [
  { id: 1, name: "Premium Wireless Headphones", price: 2490, emoji: "🎧" },
  { id: 2, name: "Classic Casual T-Shirt", price: 650, emoji: "👕" },
  { id: 3, name: "Modern Wrist Watch", price: 1890, emoji: "⌚" },
  { id: 4, name: "Smart LED Table Lamp", price: 1250, emoji: "💡" },
];

export default function WishlistPage() {
  const [products, setProducts] = useState(initialProducts);

  function removeProduct(id: number) {
    setProducts(products.filter((product) => product.id !== id));
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold text-gray-900">My Wishlist ❤️</h1>
        <p className="mb-8 mt-2 text-gray-500">
          Your favorite products in one place.
        </p>

        {products.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold">Your wishlist is empty.</p>
            <Link href="/products" className="mt-4 inline-block text-blue-600">
              Explore Products →
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <div key={product.id} className="rounded-xl bg-white p-6 shadow-sm">
                <div className="mb-4 flex h-32 items-center justify-center rounded-lg bg-gray-100 text-6xl">
                  {product.emoji}
                </div>
                <h2 className="font-bold">{product.name}</h2>
                <p className="my-3 text-xl font-bold">৳{product.price}</p>
                <button
                  onClick={() => removeProduct(product.id)}
                  className="w-full rounded-lg border border-red-200 py-2 font-semibold text-red-600 hover:bg-red-50"
                >
                  Remove from Wishlist
                </button>
              </div>
            ))}
          </div>
        )}

        <Link href="/account/dashboard" className="mt-8 inline-block font-semibold text-blue-600">
          ← Back to Dashboard
        </Link>
      </div>
    </main>
  );
}