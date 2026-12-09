"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: number;
  name: string;
  sku: string | null;
  price: number;
  stock_quantity: number;
  is_active: boolean | null;
};

type History = {
  id: number;
  product_id: number;
  change_type: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  note: string | null;
  created_at: string | null;
};

export default function InventoryPage() {
  const supabase = createClient();

  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [lowStockLimit, setLowStockLimit] = useState(5);

  const [selectedProduct, setSelectedProduct] = useState("");
  const [changeType, setChangeType] = useState("increase");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");

  async function loadData() {
    setLoading(true);

    const [productResult, historyResult, settingsResult] =
      await Promise.all([
        supabase
          .from("products")
          .select("id, name, sku, price, stock_quantity, is_active")
          .order("name", { ascending: true }),

        supabase
          .from("inventory_history")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),

        supabase
          .from("store_settings")
          .select("setting_value")
          .eq("setting_key", "low_stock_limit")
          .maybeSingle(),
      ]);

    if (productResult.error) {
      setMessage("Products লোড হয়নি: " + productResult.error.message);
      setLoading(false);
      return;
    }

    if (historyResult.error) {
      setMessage(
        "Inventory History লোড হয়নি: " + historyResult.error.message
      );
      setLoading(false);
      return;
    }

    setProducts((productResult.data || []) as Product[]);
    setHistory((historyResult.data || []) as History[]);

    if (settingsResult.error) {
      setMessage(
        "Low Stock Limit লোড হয়নি। Default Limit 5 ব্যবহার করা হচ্ছে।"
      );
      setLowStockLimit(5);
    } else if (settingsResult.data) {
      const limit = Number(settingsResult.data.setting_value);

      if (Number.isInteger(limit) && limit >= 0) {
        setLowStockLimit(limit);
      }
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const totalStock = products.reduce(
    (sum, product) => sum + Number(product.stock_quantity),
    0
  );

  const lowStock = products.filter(
    (product) =>
      product.stock_quantity > 0 &&
      product.stock_quantity <= lowStockLimit
  );

  const outOfStock = products.filter(
    (product) => product.stock_quantity <= 0
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        (product.sku || "").toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "low" &&
          product.stock_quantity > 0 &&
          product.stock_quantity <= lowStockLimit) ||
        (filter === "out" && product.stock_quantity <= 0) ||
        (filter === "available" &&
          product.stock_quantity > lowStockLimit);

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter, lowStockLimit]);

  async function updateStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const productId = Number(selectedProduct);
    const amount = Number(quantity);

    if (!productId || !Number.isInteger(amount) || amount <= 0) {
      setMessage("সঠিক Product এবং Quantity নির্বাচন করো।");
      return;
    }

    const product = products.find((item) => item.id === productId);

    if (!product) {
      setMessage("Product পাওয়া যায়নি।");
      return;
    }

    const previousStock = product.stock_quantity;

    let newStock = previousStock;

    if (changeType === "increase") {
      newStock = previousStock + amount;
    } else if (changeType === "decrease") {
      newStock = previousStock - amount;
    } else {
      newStock = amount;
    }

    if (newStock < 0) {
      setMessage("Stock শূন্যের নিচে হতে পারবে না।");
      return;
    }

    const confirmed = window.confirm(
      `${product.name}: ${previousStock} থেকে ${newStock} করতে চাও?`
    );

    if (!confirmed) return;

    setSaving(true);

    const { error: updateError } = await supabase
      .from("products")
      .update({
        stock_quantity: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq("id", productId);

    if (updateError) {
      setMessage("Stock Update হয়নি: " + updateError.message);
      setSaving(false);
      return;
    }

    const { data: authData } = await supabase.auth.getUser();

    const { error: historyError } = await supabase
      .from("inventory_history")
      .insert({
        product_id: productId,
        change_type: changeType,
        quantity: amount,
        previous_stock: previousStock,
        new_stock: newStock,
        note: note.trim() || null,
        created_by: authData.user?.id || null,
      });

    if (historyError) {
      setMessage(
        "Stock Update হয়েছে, কিন্তু History Save হয়নি: " +
          historyError.message
      );
    } else {
      setMessage("Stock সফলভাবে Update হয়েছে!");
    }

    setQuantity("1");
    setNote("");
    await loadData();
    setSaving(false);
  }

  function formatDate(date: string | null) {
    if (!date) return "—";
    return new Date(date).toLocaleString("en-BD");
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">
              Inventory Management
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Product Stock এবং Inventory পরিচালনা করো।
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="rounded-xl bg-gray-900 px-5 py-3 text-white disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            {message}
          </div>
        )}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Total Products</p>
            <p className="mt-2 text-3xl font-bold">{products.length}</p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Total Stock Units</p>
            <p className="mt-2 text-3xl font-bold">{totalStock}</p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Low Stock (1–{lowStockLimit})
            </p>
            <p className="mt-2 text-3xl font-bold text-orange-600">
              {lowStock.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Out of Stock</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {outOfStock.length}
            </p>
          </div>
        </div>

        <div className="mb-8 rounded-2xl border bg-white p-5 md:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              Update Product Stock
            </h2>

            <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700">
              Low Stock Limit: {lowStockLimit}
            </span>
          </div>

          <form onSubmit={updateStock} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Select Product
              </label>

              <select
                required
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="w-full rounded-xl border px-4 py-3"
              >
                <option value="">Choose a product</option>

                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — Stock: {product.stock_quantity}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Change Type
              </label>

              <select
                value={changeType}
                onChange={(e) => setChangeType(e.target.value)}
                className="w-full rounded-xl border px-4 py-3"
              >
                <option value="increase">Increase Stock</option>
                <option value="decrease">Decrease Stock</option>
                <option value="adjustment">Set Exact Stock</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Quantity
              </label>

              <input
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border px-4 py-3"
              />

              <p className="mt-1 text-xs text-gray-500">
                Set Exact Stock নির্বাচন করলে এখানে নতুন মোট Stock লিখবে।
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Note (Optional)
              </label>

              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="যেমন: নতুন পণ্য এসেছে"
                className="w-full rounded-xl border px-4 py-3"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving || loading}
                className="w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Updating..." : "Update Stock"}
              </button>
            </div>
          </form>
        </div>

        <div className="mb-8 rounded-2xl border bg-white p-5">
          <h2 className="mb-4 text-xl font-bold">
            Product Stock List
          </h2>

          <div className="mb-5 flex flex-col gap-3 md:flex-row">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or SKU..."
              className="w-full rounded-xl border px-4 py-3"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border px-4 py-3"
            >
              <option value="all">All Products</option>
              <option value="available">Available Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>

          {loading ? (
            <p className="p-8 text-center text-gray-500">
              Loading...
            </p>
          ) : filteredProducts.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              কোনো Product পাওয়া যায়নি।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">SKU</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td className="p-4 font-medium">
                        {product.name}
                      </td>

                      <td className="p-4">{product.sku || "—"}</td>

                      <td className="p-4">
                        ৳{Number(product.price).toLocaleString("en-BD")}
                      </td>

                      <td className="p-4 font-bold">
                        {product.stock_quantity}
                      </td>

                      <td className="p-4">
                        {product.stock_quantity <= 0 ? (
                          <span className="rounded-full bg-red-100 px-3 py-1 text-red-700">
                            Out of Stock
                          </span>
                        ) : product.stock_quantity <= lowStockLimit ? (
                          <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-700">
                            Low Stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                            In Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <h2 className="mb-4 text-xl font-bold">
            Recent Stock History
          </h2>

          {loading ? (
            <p className="p-8 text-center text-gray-500">
              Loading...
            </p>
          ) : history.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              এখনো কোনো Stock History নেই।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Previous</th>
                    <th className="p-4">Change</th>
                    <th className="p-4">New Stock</th>
                    <th className="p-4">Note</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {history.map((item) => {
                    const product = products.find(
                      (p) => p.id === item.product_id
                    );

                    return (
                      <tr key={item.id}>
                        <td className="p-4 font-medium">
                          {product?.name || `Product #${item.product_id}`}
                        </td>

                        <td className="p-4 capitalize">
                          {item.change_type}
                        </td>

                        <td className="p-4">{item.previous_stock}</td>
                        <td className="p-4">{item.quantity}</td>

                        <td className="p-4 font-bold">
                          {item.new_stock}
                        </td>

                        <td className="p-4">{item.note || "—"}</td>
                        <td className="p-4">
                          {formatDate(item.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}