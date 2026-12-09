"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: number;
  name: string;
};

type Product = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sku: string | null;
  price: number;
  compare_price: number | null;
  stock_quantity: number;
  image_url: string | null;
  image: string | null;
  category_id: number | null;
  is_active: boolean;
};

const supabase = createClient();

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [comparePrice, setComparePrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [categoryId, setCategoryId] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);

    const [productResult, categoryResult] = await Promise.all([
      supabase
        .from("products")
        .select(
          "id, name, slug, description, sku, price, compare_price, stock_quantity, image_url, image, category_id, is_active"
        )
        .order("created_at", { ascending: false }),

      supabase
        .from("categories")
        .select("id, name")
        .order("name"),
    ]);

    if (productResult.error) {
      setMessage("Products loading failed: " + productResult.error.message);
    } else {
      setProducts((productResult.data || []) as Product[]);
    }

    if (categoryResult.error) {
      setMessage("Categories loading failed: " + categoryResult.error.message);
    } else {
      setCategories((categoryResult.data || []) as Category[]);
    }

    setLoading(false);
  }

  function makeSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function resetForm() {
    setName("");
    setDescription("");
    setSku("");
    setPrice("");
    setComparePrice("");
    setStock("");
    setImageUrl("");
    setSelectedImage(null);
    setFileInputKey((current) => current + 1);
    setCategoryId("");
    setEditingProduct(null);
  }

  function openAddForm() {
    resetForm();
    setMessage("");
    setShowForm(true);
  }

  function startEditing(product: Product) {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description || "");
    setSku(product.sku || "");
    setPrice(String(product.price));
    setComparePrice(
      product.compare_price === null ? "" : String(product.compare_price)
    );
    setStock(String(product.stock_quantity));
    setImageUrl(product.image_url || product.image || "");
    setSelectedImage(null);
    setCategoryId(product.category_id ? String(product.category_id) : "");
    setMessage("");
    setShowForm(true);
  }

  async function uploadProductImage(file: File): Promise<string> {
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath =
      "products/" +
      Date.now() +
      "-" +
      crypto.randomUUID() +
      "." +
      extension;

    const { error } = await supabase.storage
      .from("product-image")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (error) {
      throw new Error("Image upload failed: " + error.message);
    }

    const { data } = supabase.storage
      .from("product-image")
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setMessage("Product name is required.");
      return;
    }

    if (Number(price) < 0 || Number(stock) < 0) {
      setMessage("Price and stock cannot be negative.");
      return;
    }

    if (selectedImage) {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

      if (!allowedTypes.includes(selectedImage.type)) {
        setMessage("Only JPG, PNG and WEBP images are allowed.");
        return;
      }

      if (selectedImage.size > 5 * 1024 * 1024) {
        setMessage("Image size must be 5 MB or less.");
        return;
      }
    }

    setSaving(true);
    setMessage("");

    try {
      let finalImageUrl = imageUrl.trim() || null;

      if (selectedImage) {
        finalImageUrl = await uploadProductImage(selectedImage);
      }

      const productData = {
        name: name.trim(),
        slug: editingProduct ? editingProduct.slug : makeSlug(name),
        description: description.trim() || null,
        sku: sku.trim() || null,
        price: Number(price),
        compare_price: comparePrice ? Number(comparePrice) : null,
        stock_quantity: Number(stock),
        image_url: finalImageUrl,
        image: finalImageUrl,
        category_id: categoryId ? Number(categoryId) : null,
        is_active: editingProduct ? editingProduct.is_active : true,
      };

      let error;

      if (editingProduct) {
        const result = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingProduct.id);

        error = result.error;
      } else {
        const result = await supabase
          .from("products")
          .insert(productData);

        error = result.error;
      }

      if (error) {
        setMessage("Save failed: " + error.message);
        setSaving(false);
        return;
      }

      setMessage(
        editingProduct
          ? "Product updated successfully."
          : "Product added successfully."
      );

      resetForm();
      setShowForm(false);
      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    }

    setSaving(false);
  }

  async function toggleProductStatus(product: Product) {
    const { error } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);

    if (error) {
      setMessage("Status update failed: " + error.message);
      return;
    }

    setMessage("Product status updated successfully.");
    await loadData();
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      "Are you sure you want to delete " + product.name + "?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      setMessage("Delete failed: " + error.message);
      return;
    }

    setMessage("Product deleted successfully.");
    await loadData();
  }

  const filteredProducts = products.filter((product) => {
    const query = search.toLowerCase();

    return (
      product.name.toLowerCase().includes(query) ||
      (product.sku || "").toLowerCase().includes(query)
    );
  });

  return (
    <main className="min-h-screen bg-slate-950 p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Products</h1>
            <p className="mt-2 text-sm text-slate-400">
              Manage your store products, prices and inventory.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-xl bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500"
          >
            + Add New Product
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-200">
            {message}
          </div>
        )}

        {showForm && (
          <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                  setMessage("");
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Product Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                    placeholder="Enter product name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    SKU
                  </label>
                  <input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                    placeholder="Product SKU"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Price (৳) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Compare Price (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={comparePrice}
                    onChange={(e) => setComparePrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Stock Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 rounded-xl border border-slate-700 bg-slate-950 p-5">
                  <label className="mb-3 block text-sm font-semibold text-slate-200">
                    Upload Product Image
                  </label>

                  <input
                    key={fileInputKey}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setSelectedImage(file);
                    }}
                    className="block w-full cursor-pointer text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-500"
                  />

                  <p className="mt-3 text-xs text-slate-500">
                    JPG, PNG or WEBP. Maximum file size: 5 MB.
                  </p>

                  {selectedImage && (
                    <p className="mt-3 text-sm text-green-400">
                      Selected: {selectedImage.name}
                    </p>
                  )}

                  {!selectedImage && imageUrl && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs text-slate-400">
                        Current product image
                      </p>
                      <img
                        src={imageUrl}
                        alt="Current product"
                        className="h-28 w-28 rounded-xl border border-slate-700 object-cover"
                      />
                    </div>
                  )}

                  <div className="mt-5 border-t border-slate-800 pt-4">
                    <label className="mb-2 block text-xs text-slate-400">
                      Or use an existing Image URL
                    </label>
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-blue-500"
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm text-slate-300">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                    placeholder="Write product description..."
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
              >
                {saving
                  ? "Uploading and Saving..."
                  : editingProduct
                    ? "Update Product"
                    : "Save Product"}
              </button>
            </form>
          </section>
        )}

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Products</p>
            <p className="mt-2 text-3xl font-bold">{products.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Active Products</p>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {products.filter((p) => p.is_active).length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Out of Stock</p>
            <p className="mt-2 text-3xl font-bold text-red-400">
              {products.filter((p) => p.stock_quantity <= 0).length}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 p-5">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-400">
              Loading products...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-10 text-center text-slate-400">
              No products found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-950 text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">SKU</th>
                    <th className="px-5 py-4">Price</th>
                    <th className="px-5 py-4">Stock</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-800/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.image_url || product.image ? (
                            <img
                              src={product.image_url || product.image || ""}
                              alt={product.name}
                              className="h-12 w-12 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-800 text-xs text-slate-500">
                              No Image
                            </div>
                          )}

                          <span className="font-semibold">{product.name}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-400">
                        {product.sku || "-"}
                      </td>

                      <td className="px-5 py-4 font-semibold">
                        ৳{Number(product.price).toLocaleString("en-BD")}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            product.stock_quantity <= 0
                              ? "text-red-400"
                              : product.stock_quantity <= 5
                                ? "text-yellow-400"
                                : "text-green-400"
                          }
                        >
                          {product.stock_quantity}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            product.is_active
                              ? "rounded-full bg-green-950 px-3 py-1 text-xs text-green-400"
                              : "rounded-full bg-red-950 px-3 py-1 text-xs text-red-400"
                          }
                        >
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <button
                            onClick={() => startEditing(product)}
                            className="rounded-lg border border-blue-700 px-3 py-2 text-xs text-blue-400 hover:bg-blue-950"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => toggleProductStatus(product)}
                            className="rounded-lg border border-yellow-700 px-3 py-2 text-xs text-yellow-400 hover:bg-yellow-950"
                          >
                            {product.is_active ? "Deactivate" : "Activate"}
                          </button>

                          <button
                            onClick={() => deleteProduct(product)}
                            className="rounded-lg border border-red-800 px-3 py-2 text-xs text-red-400 hover:bg-red-950"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}