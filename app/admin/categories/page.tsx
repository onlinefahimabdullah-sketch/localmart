"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  active: boolean;
};

const supabase = createClient();

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    setLoading(true);

    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, image_url, is_active, active")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Loading failed: " + error.message);
    } else {
      setCategories((data || []) as Category[]);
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
    setImageUrl("");
    setEditingCategory(null);
  }

  function openAddForm() {
    resetForm();
    setMessage("");
    setShowForm(true);
  }

  function startEditing(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setDescription(category.description || "");
    setImageUrl(category.image_url || "");
    setMessage("");
    setShowForm(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setMessage("Category name is required.");
      return;
    }

    setSaving(true);
    setMessage("");

    const categoryData = {
      name: name.trim(),
      slug: editingCategory ? editingCategory.slug : makeSlug(name),
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      is_active: editingCategory ? editingCategory.is_active : true,
      active: editingCategory ? editingCategory.active : true,
    };

    let error;

    if (editingCategory) {
      const result = await supabase
        .from("categories")
        .update(categoryData)
        .eq("id", editingCategory.id);

      error = result.error;
    } else {
      const result = await supabase
        .from("categories")
        .insert(categoryData);

      error = result.error;
    }

    if (error) {
      setMessage("Save failed: " + error.message);
      setSaving(false);
      return;
    }

    setMessage(
      editingCategory
        ? "Category updated successfully."
        : "Category added successfully."
    );

    resetForm();
    setShowForm(false);
    await loadCategories();
    setSaving(false);
  }

  async function toggleStatus(category: Category) {
    const newStatus = !category.is_active;

    const { error } = await supabase
      .from("categories")
      .update({
        is_active: newStatus,
        active: newStatus,
      })
      .eq("id", category.id);

    if (error) {
      setMessage("Status update failed: " + error.message);
      return;
    }

    setMessage("Category status updated.");
    await loadCategories();
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      "Are you sure you want to delete " + category.name + "?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      setMessage("Delete failed: " + error.message);
      return;
    }

    setMessage("Category deleted successfully.");
    await loadCategories();
  }

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-950 p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Categories</h1>
            <p className="mt-2 text-sm text-slate-400">
              Manage your store product categories.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-xl bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500"
          >
            + Add Category
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-200">
            {message}
          </div>
        )}

        {showForm && (
          <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingCategory ? "Edit Category" : "Add New Category"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                  setMessage("");
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Category Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Example: Electronics"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Category Image URL
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm text-slate-300">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe this category..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingCategory
                    ? "Update Category"
                    : "Save Category"}
              </button>
            </form>
          </section>
        )}

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Categories</p>
            <p className="mt-2 text-3xl font-bold">{categories.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Active Categories</p>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {categories.filter((c) => c.is_active).length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Inactive Categories</p>
            <p className="mt-2 text-3xl font-bold text-red-400">
              {categories.filter((c) => !c.is_active).length}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 p-5">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-400">
              Loading categories...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-10 text-center text-slate-400">
              No categories found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-950 text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Slug</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {filteredCategories.map((category) => (
                    <tr key={category.id} className="hover:bg-slate-800/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {category.image_url ? (
                            <img
                              src={category.image_url}
                              alt={category.name}
                              className="h-12 w-12 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-800 text-xs text-slate-500">
                              No Image
                            </div>
                          )}

                          <span className="font-semibold">
                            {category.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-400">
                        {category.slug}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            category.is_active
                              ? "rounded-full bg-green-950 px-3 py-1 text-xs text-green-400"
                              : "rounded-full bg-red-950 px-3 py-1 text-xs text-red-400"
                          }
                        >
                          {category.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <button
                            onClick={() => startEditing(category)}
                            className="rounded-lg border border-blue-700 px-3 py-2 text-xs text-blue-400 hover:bg-blue-950"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => toggleStatus(category)}
                            className="rounded-lg border border-yellow-700 px-3 py-2 text-xs text-yellow-400 hover:bg-yellow-950"
                          >
                            {category.is_active ? "Deactivate" : "Activate"}
                          </button>

                          <button
                            onClick={() => deleteCategory(category)}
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