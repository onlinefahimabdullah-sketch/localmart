"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { supabase } from "@/lib/supabase";

type OrderResult = {
  success: boolean;
  order_id: number;
  order_number: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  email_saved?: boolean | null;
};

export default function CheckoutPage() {
  const { items, loading, subtotal, clearCart } = useCart();

  const [payment, setPayment] = useState("cod");
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [requiresLogin, setRequiresLogin] = useState(false);

  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsError, setSettingsError] = useState(false);
  const [storeOpen, setStoreOpen] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const [deliveryBaseCharge, setDeliveryBaseCharge] = useState(80);
  const [freeDeliveryMinimum, setFreeDeliveryMinimum] = useState(2000);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    district: "",
    area: "",
    note: "",
  });

  useEffect(() => {
    async function loadSettings() {
      try {
        const { data, error } = await supabase
          .from("store_settings")
          .select("setting_key, setting_value")
          .in("setting_key", [
            "delivery_charge",
            "free_delivery_minimum",
            "store_open",
            "maintenance_mode",
          ]);

        if (error) throw error;

        for (const setting of data || []) {
          if (setting.setting_key === "store_open") {
            setStoreOpen(setting.setting_value === "true");
          }

          if (setting.setting_key === "maintenance_mode") {
            setMaintenanceMode(setting.setting_value === "true");
          }

          const value = Number(setting.setting_value);

          if (setting.setting_key === "delivery_charge" && Number.isFinite(value) && value >= 0) {
            setDeliveryBaseCharge(value);
          }

          if (setting.setting_key === "free_delivery_minimum" && Number.isFinite(value) && value >= 0) {
            setFreeDeliveryMinimum(value);
          }
        }
      } catch (error) {
        console.error("Store settings error:", error);
        setSettingsError(true);
      } finally {
        setSettingsLoaded(true);
      }
    }

    loadSettings();
  }, []);

  const deliveryCharge =
    items.length === 0
      ? 0
      : subtotal >= freeDeliveryMinimum
        ? 0
        : deliveryBaseCharge;

  const total = subtotal + deliveryCharge;

  function updateField(field: string, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      submitting ||
      items.length === 0 ||
      !settingsLoaded ||
      settingsError ||
      !storeOpen ||
      maintenanceMode
    ) {
      return;
    }

    setSubmitting(true);
    setErrorMessage("");

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        setRequiresLogin(true);
        setErrorMessage("Please log in to your LocalMart account before placing an order. This lets you track your order from your account.");
        return;
      }
      setRequiresLogin(false);

      const fullAddress =
        form.district.trim() +
        ", " +
        form.area.trim() +
        ", " +
        form.address.trim();

      const orderItems = items.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));

      const { data, error } = await supabase.rpc(
        "create_customer_order",
        {
          p_customer_name: form.name.trim(),
          p_customer_phone: form.phone.trim(),
          p_delivery_address: fullAddress,
          p_payment_method: payment,
          p_note: form.note.trim(),
          p_items: orderItems,
        }
      );

      if (error) throw new Error(error.message);

      if (!data || data.success !== true || !data.order_number) {
        throw new Error("Order confirmation could not be received.");
      }

      const result = data as OrderResult;
      let emailSaved: boolean | null = null;

      if (form.email.trim()) {
        const { error: emailError } = await supabase.rpc("set_customer_order_email", {
          p_order_id: result.order_id,
          p_email: form.email.trim().toLowerCase(),
        });
        emailSaved = !emailError;
      }

      setOrderResult({ ...result, email_saved: emailSaved });
      clearCart();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !settingsLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        Loading checkout...
      </main>
    );
  }

  if (settingsError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 text-center">
        <h1 className="text-3xl font-black">Unable to Load Store Settings</h1>
        <p className="mt-3 text-slate-500">
          Please refresh the page or try again later.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-7 rounded-xl bg-emerald-700 px-7 py-3 font-bold text-white"
        >
          Refresh Page
        </button>
      </main>
    );
  }

  if (maintenanceMode || !storeOpen) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 text-center">
        <div className="text-7xl">{maintenanceMode ? "🛠️" : "🔒"}</div>

        <h1 className="mt-6 text-3xl font-black">
          {maintenanceMode ? "We're Under Maintenance" : "Store Is Currently Closed"}
        </h1>

        <p className="mt-3 max-w-md text-slate-500">
          {maintenanceMode
            ? "Our website is currently under maintenance. Please come back later."
            : "We are not accepting new orders right now. Please visit us again later."}
        </p>

        <Link
          href="/"
          className="mt-7 rounded-xl bg-emerald-700 px-7 py-3 font-bold text-white"
        >
          Back to Home
        </Link>
      </main>
    );
  }

  if (orderResult) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 text-center">
        <div className="text-7xl">🎉</div>

        <h1 className="mt-6 text-3xl font-black">
          Order Placed Successfully!
        </h1>

        <p className="mt-3 text-slate-600">
          Thank you! Your order has been received.
        </p>

        <div className="mt-7 w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-sm">
          <div className="flex justify-between border-b pb-4">
            <span className="text-slate-500">Order Number</span>
            <span className="font-black text-emerald-700">{orderResult.order_number}</span>
          </div>

          <div className="mt-4 flex justify-between">
            <span className="text-slate-500">Order ID</span>
            <span className="font-bold">{orderResult.order_id}</span>
          </div>

          <div className="mt-4 flex justify-between">
            <span className="text-slate-500">Subtotal</span>
            <span className="font-bold">৳{Number(orderResult.subtotal).toLocaleString("en-BD")}</span>
          </div>

          <div className="mt-4 flex justify-between">
            <span className="text-slate-500">Delivery Fee</span>
            <span className="font-bold">
              {Number(orderResult.delivery_fee) === 0
                ? "Free"
                : `৳${Number(orderResult.delivery_fee).toLocaleString("en-BD")}`}
            </span>
          </div>

          <div className="mt-4 flex justify-between border-t pt-4 text-lg font-black">
            <span>Total</span>
            <span className="text-emerald-700">
              ৳{Number(orderResult.total).toLocaleString("en-BD")}
            </span>
          </div>
        </div>

        <p className="mt-5 max-w-md text-sm text-slate-500">
          Your order is currently pending. Online payment methods are not connected to a payment gateway yet.
        </p>
        {orderResult.email_saved === false && (
          <p role="status" className="mt-3 max-w-md text-sm text-amber-700">
            Your order was placed, but the contact email could not be saved. Please contact the store with your order number.
          </p>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/account/orders"
            className="rounded-xl bg-emerald-700 px-7 py-3 font-bold text-white"
          >
            View My Orders
          </Link>
          <Link
            href="/products"
            className="rounded-xl border border-slate-200 bg-white px-7 py-3 font-bold text-slate-700"
          >
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 text-center">
        <h1 className="text-3xl font-black">Your Cart Is Empty</h1>
        <p className="mt-3 text-slate-500">
          Add some products before proceeding to checkout.
        </p>
        <Link
          href="/products"
          className="mt-7 rounded-xl bg-emerald-700 px-7 py-3 font-bold text-white"
        >
          Browse Products
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white px-5 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="text-2xl font-black text-emerald-700">
            LocalMart<span className="text-amber-500">.</span>
          </Link>
          <Link href="/cart" className="text-sm font-semibold text-slate-600">
            Back to Cart
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <h1 className="mb-2 text-3xl font-black md:text-4xl">Checkout</h1>
        <p className="mb-8 text-slate-500">
          Enter your information to complete your order.
        </p>

        <form onSubmit={placeOrder} className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-7 lg:col-span-2">
            <section className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-black">Customer Information</h2>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">Full Name *</label>
                  <input required minLength={2} value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="Your full name" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Mobile Number *</label>
                  <input required type="tel" pattern="01[3-9][0-9]{8}" value={form.phone} onChange={(e) => updateField("phone", e.target.value)} placeholder="01XXXXXXXXX" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">Email Address</label>
                  <input type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} placeholder="example@email.com" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>
              </div>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-black">Delivery Address</h2>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">District *</label>
                  <input required value={form.district} onChange={(e) => updateField("district", e.target.value)} placeholder="Your district" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">Area / Thana *</label>
                  <input required value={form.area} onChange={(e) => updateField("area", e.target.value)} placeholder="Your area" className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">Full Address *</label>
                  <textarea required minLength={8} value={form.address} onChange={(e) => updateField("address", e.target.value)} placeholder="House, road, village and other details" rows={3} className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">Order Note (Optional)</label>
                  <textarea value={form.note} onChange={(e) => updateField("note", e.target.value)} placeholder="Any special delivery instructions?" rows={2} className="w-full rounded-xl border p-3 outline-none focus:border-emerald-600" />
                </div>
              </div>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-black">Payment Method</h2>

              <div className="space-y-3">
                {[
                  { id: "cod", label: "Cash on Delivery", description: "Pay when your order arrives", enabled: true },
                  { id: "bkash", label: "bKash", description: "Online payment setup is pending", enabled: false },
                  { id: "nagad", label: "Nagad", description: "Online payment setup is pending", enabled: false },
                  { id: "rocket", label: "Rocket", description: "Online payment setup is pending", enabled: false },
                ].map((method) => (
                  <label key={method.id} className={`flex items-center gap-3 rounded-xl border p-4 ${method.enabled ? "cursor-pointer hover:border-emerald-600" : "cursor-not-allowed bg-slate-50 opacity-60"}`}>
                    <input type="radio" name="payment" value={method.id} checked={payment === method.id} disabled={!method.enabled} onChange={() => setPayment(method.id)} />
                    <div>
                      <p className="font-bold">{method.label}</p>
                      <p className="text-sm text-slate-500">{method.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          </div>

          <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-black">Order Summary</h2>

            <div className="mb-6 space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-slate-500">Quantity: {item.quantity}</p>
                  </div>
                  <p className="shrink-0 font-bold">
                    ৳{(item.price * item.quantity).toLocaleString("en-BD")}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-bold">৳{subtotal.toLocaleString("en-BD")}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Charge</span>
                <span className="font-bold">
                  {deliveryCharge === 0 ? "Free Delivery" : `৳${deliveryCharge.toLocaleString("en-BD")}`}
                </span>
              </div>

              {deliveryCharge > 0 && (
                <p className="text-xs text-emerald-700">
                  ৳{freeDeliveryMinimum.toLocaleString("en-BD")} বা তার বেশি অর্ডারে ডেলিভারি ফ্রি।
                </p>
              )}

              <div className="flex justify-between border-t pt-4 text-lg font-black">
                <span>Total</span>
                <span className="text-emerald-700">৳{total.toLocaleString("en-BD")}</span>
              </div>
            </div>

            {errorMessage && (
              <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
                {requiresLogin && (
                  <Link
                    href="/account/login?next=/checkout"
                    className="mt-3 inline-block font-bold text-emerald-800 underline"
                  >
                    Log in to continue checkout
                  </Link>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-7 w-full rounded-xl bg-emerald-700 px-5 py-4 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Processing Order..." : "Place Order"}
            </button>

            <p className="mt-4 text-center text-xs text-slate-400">
              Your order will be securely saved in our database.
            </p>
          </aside>
        </form>
      </section>
    </main>
  );
}