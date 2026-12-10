"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { supabase } from "@/lib/supabase";

export default function CartPage() {
  const {
    items,
    loading,
    updateQuantity,
    removeFromCart,
    subtotal,
  } = useCart();

  const [deliveryBaseCharge, setDeliveryBaseCharge] = useState(80);
  const [freeDeliveryMinimum, setFreeDeliveryMinimum] = useState(2000);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsError, setSettingsError] = useState("");

  useEffect(() => {
    async function loadDeliverySettings() {
      try {
        const { data, error } = await supabase
          .from("store_settings")
          .select("setting_key, setting_value")
          .in("setting_key", [
            "delivery_charge",
            "free_delivery_minimum",
          ]);

        if (error) throw error;

        for (const setting of data || []) {
          const value = Number(setting.setting_value);

          if (!Number.isFinite(value) || value < 0) continue;

          if (setting.setting_key === "delivery_charge") {
            setDeliveryBaseCharge(value);
          }

          if (setting.setting_key === "free_delivery_minimum") {
            setFreeDeliveryMinimum(value);
          }
        }
      } catch (error) {
        console.error("Delivery settings error:", error);
        setSettingsError(
          "Delivery settings could not be loaded. Please refresh the page."
        );
      } finally {
        setSettingsLoaded(true);
      }
    }

    loadDeliverySettings();
  }, []);

  const deliveryCharge =
    items.length === 0
      ? 0
      : subtotal >= freeDeliveryMinimum
        ? 0
        : deliveryBaseCharge;

  const total = subtotal + deliveryCharge;

  const remainingForFreeDelivery = Math.max(
    0,
    freeDeliveryMinimum - subtotal
  );

  const progress =
    freeDeliveryMinimum > 0
      ? Math.min(100, (subtotal / freeDeliveryMinimum) * 100)
      : 100;

  if (loading || !settingsLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-lime-600" />
          <p className="text-gray-500">Your cart is loading...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/products"
              className="text-sm text-gray-500 hover:text-lime-700"
            >
              ← Continue Shopping
            </Link>

            <h1 className="mt-3 text-3xl font-black text-gray-900">
              Shopping Cart
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {items.length} {items.length === 1 ? "item" : "items"} in your cart
            </p>
          </div>

          <Link
            href="/products"
            className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:border-lime-500"
          >
            + Add More Products
          </Link>
        </div>

        {settingsError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {settingsError}
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-20 text-center shadow-sm">
            <div className="text-7xl">🛒</div>

            <h2 className="mt-6 text-2xl font-bold text-gray-900">
              Your cart is empty
            </h2>

            <p className="mt-3 text-gray-500">
              Looks like you have not added anything to your cart yet.
            </p>

            <Link
              href="/products"
              className="mt-8 inline-block rounded-xl bg-slate-900 px-8 py-4 font-bold text-white transition hover:bg-lime-600"
            >
              Explore Products →
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-3">

            <div className="space-y-5 lg:col-span-2">

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                {remainingForFreeDelivery > 0 ? (
                  <>
                    <p className="text-sm font-semibold text-gray-800">
                      আর ৳{remainingForFreeDelivery.toLocaleString("en-BD")} টাকার
                      পণ্য কিনলেই পাবেন Free Delivery!
                    </p>

                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-lime-500 transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      Free delivery threshold: ৳
                      {freeDeliveryMinimum.toLocaleString("en-BD")}
                    </p>
                  </>
                ) : (
                  <p className="font-semibold text-emerald-700">
                    ✓ Congratulations! You unlocked Free Delivery.
                  </p>
                )}
              </div>

              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

                    <Link
                      href={`/products/${item.id}`}
                      className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-4xl">🛍️</span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item.id}`}
                        className="font-bold text-gray-900 hover:text-lime-700"
                      >
                        {item.name}
                      </Link>

                      <p className="mt-2 text-lg font-bold text-gray-900">
                        ৳{Number(item.price).toLocaleString("en-BD")}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {item.stock_quantity > 0
                          ? `${item.stock_quantity} available in stock`
                          : "Out of stock"}
                      </p>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="mt-3 text-sm font-semibold text-red-500 hover:text-red-700"
                      >
                        Remove Item
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                      <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-1">
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="flex h-9 w-9 items-center justify-center rounded-lg font-bold hover:bg-gray-100 disabled:opacity-30"
                        >
                          −
                        </button>

                        <span className="min-w-6 text-center font-bold">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock_quantity}
                          className="flex h-9 w-9 items-center justify-center rounded-lg font-bold hover:bg-gray-100 disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>

                      <p className="font-bold text-gray-900">
                        ৳
                        {(Number(item.price) * item.quantity).toLocaleString(
                          "en-BD"
                        )}
                      </p>
                    </div>

                  </div>
                </div>
              ))}
            </div>

            <aside className="sticky top-6 h-fit rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-black text-gray-900">
                Order Summary
              </h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-semibold">
                    ৳{subtotal.toLocaleString("en-BD")}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Delivery Charge</span>
                  <span className="font-semibold">
                    {deliveryCharge === 0
                      ? "FREE"
                      : `৳${deliveryCharge.toLocaleString("en-BD")}`}
                  </span>
                </div>

                <div className="border-t border-dashed border-gray-200 pt-5">
                  <div className="flex justify-between text-lg font-black">
                    <span>Total</span>
                    <span className="text-emerald-700">
                      ৳{total.toLocaleString("en-BD")}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-7 block rounded-xl bg-slate-900 px-5 py-4 text-center font-bold text-white transition hover:bg-lime-600"
              >
                Proceed to Checkout →
              </Link>

              <div className="mt-5 space-y-3 text-xs text-gray-500">
                <p>🔒 Secure Checkout</p>
                <p>🚚 Reliable Delivery</p>
                <p>↩️ Customer Support</p>
              </div>

              <Link
                href="/products"
                className="mt-6 block text-center text-sm font-semibold text-gray-500 hover:text-lime-700"
              >
                Continue Shopping
              </Link>
            </aside>

          </div>
        )}
      </div>
    </main>
  );
}