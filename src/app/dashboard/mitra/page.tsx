"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  XCircle,
  KeyRound,
  PackageCheck,
  X,
} from "lucide-react";

interface RequestItem {
  id: string;
  requestedPortions: number;
  pickupCode: string;
  estimatedPickupTime: string;
  status: string;
  recipient?: {
    recipientType: string;
    address: string;
    user: { name: string; phone: string };
  };
  food?: {
    foodName: string;
  };
}

interface FoodItem {
  id: string;
  foodName: string;
  category: string;
  imageUrl?: string | null;
  initialPortions: number;
  availablePortions: number;
  weightPerPortionGram: number;
  price: number;
  expiredAt: string;
  status: string;
  requests: RequestItem[];
}

interface MonitoringData {
  summary: {
    totalPortionsSaved: number;
    totalKgSaved: number;
    totalCompletedTransactions: number;
  };
}

export default function MitraDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: "MITRA" | "PENERIMA" | "ADMIN" } | null>(
    null
  );
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [monitoring, setMonitoring] = useState<MonitoringData | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pickupCodeInputs, setPickupCodeInputs] = useState<Record<string, string>>({});

  // Form tambah makanan
  const [foodName, setFoodName] = useState("");
  const [category, setCategory] = useState("Makanan Berat");
  const [imageUrl, setImageUrl] = useState("");
  const [initialPortions, setInitialPortions] = useState("10");
  const [weightPerPortionGram, setWeightPerPortionGram] = useState("300");
  const [price, setPrice] = useState("0");
  const [expiredHoursFromNow, setExpiredHoursFromNow] = useState("5");

  // State modal edit makanan (CRUD Update)
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [editFoodName, setEditFoodName] = useState("");
  const [editCategory, setEditCategory] = useState("Makanan Berat");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editAvailablePortions, setEditAvailablePortions] = useState("0");
  const [editPrice, setEditPrice] = useState("0");
  const [editExpiredHours, setEditExpiredHours] = useState("4");
  const [savingEdit, setSavingEdit] = useState(false);

  async function loadAll() {
    const meRes = await fetch("/api/auth/me");
    const meData = await meRes.json();
    if (!meData.user) {
      router.push("/login");
      return;
    }
    if (meData.user.role !== "MITRA") {
      router.push("/dashboard/penerima");
      return;
    }
    setUser(meData.user);

    const [foodsRes, reqRes, monRes] = await Promise.all([
      fetch("/api/foods?mine=true"),
      fetch("/api/requests"),
      fetch("/api/monitoring"),
    ]);

    if (foodsRes.ok) {
      const fData = await foodsRes.json();
      setFoods(fData.foods || []);
    }
    if (reqRes.ok) {
      const rData = await reqRes.json();
      setRequests(rData.requests || []);
    }
    if (monRes.ok) {
      const mData = await monRes.json();
      setMonitoring(mData);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddFood(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    const hours = Number(expiredHoursFromNow || 4);
    const expiredAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

    const res = await fetch("/api/foods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        foodName,
        category,
        imageUrl: imageUrl.trim() || null,
        initialPortions: Number(initialPortions),
        weightPerPortionGram: Number(weightPerPortionGram),
        price: Number(price),
        expiredAt,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menambah makanan.");
      return;
    }

    setFoodName("");
    setImageUrl("");
    setMessage("Makanan berlebih berhasil dipublikasikan ke katalog.");
    await loadAll();
  }

  function openEditModal(food: FoodItem) {
    setError("");
    setMessage("");
    setEditingFood(food);
    setEditFoodName(food.foodName);
    setEditCategory(food.category);
    setEditImageUrl(food.imageUrl || "");
    setEditAvailablePortions(String(food.availablePortions));
    setEditPrice(String(food.price));

    const diffHours = Math.max(
      1,
      Math.round((new Date(food.expiredAt).getTime() - Date.now()) / (1000 * 60 * 60))
    );
    setEditExpiredHours(String(Math.min(48, diffHours)));
  }

  async function handleUpdateFood(e: FormEvent) {
    e.preventDefault();
    if (!editingFood) return;

    setError("");
    setMessage("");
    setSavingEdit(true);

    try {
      const hours = Math.max(1, Number(editExpiredHours || 1));
      const expiredAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

      const res = await fetch(`/api/foods/${editingFood.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foodName: editFoodName,
          category: editCategory,
          imageUrl: editImageUrl.trim() || null,
          availablePortions: Number(editAvailablePortions),
          price: Number(editPrice),
          expiredAt,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memperbarui data makanan.");
        return;
      }

      setEditingFood(null);
      setMessage("Data makanan berhasil diperbarui.");
      await loadAll();
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteFood(id: string) {
    setError("");
    setMessage("");
    const res = await fetch(`/api/foods/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus makanan.");
      return;
    }
    setMessage(data.message || "Data makanan diperbarui.");
    await loadAll();
  }

  async function handleRequestAction(reqId: string, status: string, pickupCode?: string) {
    setError("");
    setMessage("");
    const res = await fetch(`/api/requests/${reqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, pickupCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal memperbarui status pengajuan.");
      return;
    }
    setMessage(`Status pengajuan diperbarui menjadi ${status}.`);
    await loadAll();
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-forest-leaf">
              Portal Mitra Penyedia
            </span>
            <h1 className="text-2xl font-extrabold text-forest sm:text-3xl">
              Dashboard Restoran & Kantin
            </h1>
          </div>

          {monitoring && (
            <div className="flex flex-wrap gap-3">
              <div className="rounded-xl bg-white px-4 py-2.5 border border-forest/15 shadow-sm">
                <span className="text-xs text-neutral-500">Porsi Terselamatkan</span>
                <p className="text-lg font-extrabold text-forest">
                  {monitoring.summary.totalPortionsSaved} porsi
                </p>
              </div>
              <div className="rounded-xl bg-forest-mint px-4 py-2.5 border border-forest/15 shadow-sm">
                <span className="text-xs text-forest-medium font-semibold">Total Berat</span>
                <p className="text-lg font-extrabold text-forest">
                  {monitoring.summary.totalKgSaved} kg
                </p>
              </div>
            </div>
          )}
        </div>

        {message && (
          <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* Form CRUD Create Makanan */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm h-fit">
            <h2 className="flex items-center gap-2 text-lg font-bold text-forest">
              <Plus className="h-5 w-5 text-forest-leaf" />
              <span>Tambah Makanan Berlebih</span>
            </h2>

            <form onSubmit={handleAddFood} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-600">Nama Makanan</label>
                <input
                  type="text"
                  required
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  placeholder="Contoh: Nasi Goreng Ayam"
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-600">
                  URL Gambar Makanan (Opsional)
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://contoh.com/nasi-goreng.jpg"
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-600">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value="Makanan Berat">Makanan Berat</option>
                    <option value="Roti & Kue">Roti & Kue</option>
                    <option value="Minuman">Minuman</option>
                    <option value="Bahan Segar">Bahan Segar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-600">
                    Jumlah Porsi
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={initialPortions}
                    onChange={(e) => setInitialPortions(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-600">
                    Berat / Porsi (gram)
                  </label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={weightPerPortionGram}
                    onChange={(e) => setWeightPerPortionGram(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-600">
                    Harga Tebus (0 = Gratis)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-600">
                  Batas Waktu Kedaluwarsa (Jam dari sekarang)
                </label>
                <input
                  type="number"
                  min={1}
                  max={48}
                  required
                  value={expiredHoursFromNow}
                  onChange={(e) => setExpiredHoursFromNow(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-forest py-2.5 text-sm font-bold text-white hover:bg-forest-medium transition"
              >
                Publikasikan Makanan
              </button>
            </form>
          </div>

          {/* Daftar Makanan & Pengajuan Masuk */}
          <div className="space-y-8 lg:col-span-2">
            {/* Pengajuan Pengambilan Masuk */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-forest">
                Pengajuan Pengambilan & Verifikasi Kode Pickup
              </h2>

              {requests.length === 0 ? (
                <p className="mt-3 text-sm text-neutral-500">
                  Belum ada pengajuan pengambilan makanan.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {requests.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-neutral-200 bg-cream/60 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-neutral-900">
                            {r.food?.foodName} ({r.requestedPortions} porsi)
                          </span>
                          <span className="rounded-md bg-forest-mint px-2 py-0.5 text-xs font-bold text-forest">
                            {r.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-neutral-600">
                          Penerima: <span className="font-semibold">{r.recipient?.user.name}</span>{" "}
                          ({r.recipient?.user.phone}) • Kode Pickup:{" "}
                          <span className="font-mono font-bold text-forest">{r.pickupCode}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {r.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => handleRequestAction(r.id, "APPROVED")}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              <span>Setujui</span>
                            </button>
                            <button
                              onClick={() => handleRequestAction(r.id, "REJECTED")}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Tolak</span>
                            </button>
                          </>
                        )}

                        {(r.status === "APPROVED" || r.status === "ON_PICKUP") && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Input Kode Pickup"
                              value={pickupCodeInputs[r.id] || ""}
                              onChange={(e) =>
                                setPickupCodeInputs((prev) => ({
                                  ...prev,
                                  [r.id]: e.target.value,
                                }))
                              }
                              className="w-32 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-mono uppercase"
                            />
                            <button
                              onClick={() =>
                                handleRequestAction(r.id, "COMPLETED", pickupCodeInputs[r.id])
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-bold text-white hover:bg-forest-medium"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>Selesaikan</span>
                            </button>
                          </div>
                        )}

                        {r.status === "COMPLETED" && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <PackageCheck className="h-4 w-4" />
                            <span>Terselamatkan</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Daftar Makanan Mitra */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-forest">Daftar Makanan Berlebih Anda</h2>

              {foods.length === 0 ? (
                <p className="mt-3 text-sm text-neutral-500">
                  Belum ada data makanan yang diinput.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                        <th className="py-2.5 pr-4">Makanan</th>
                        <th className="py-2.5 pr-4">Stok Sisa</th>
                        <th className="py-2.5 pr-4">Harga</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {foods.map((f) => (
                        <tr key={f.id}>
                          <td className="py-3 pr-4 font-semibold text-neutral-900">
                            <div className="flex items-center gap-3">
                              {f.imageUrl && (
                                <img
                                  src={f.imageUrl}
                                  alt={f.foodName}
                                  className="h-11 w-11 rounded-lg object-cover border border-neutral-200 shrink-0"
                                />
                              )}
                              <div>
                                <span>{f.foodName}</span>
                                <span className="block text-xs font-normal text-neutral-500">
                                  {f.category} • {f.weightPerPortionGram}g/porsi
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            {f.availablePortions} / {f.initialPortions} porsi
                          </td>
                          <td className="py-3 pr-4">
                            {f.price === 0 ? "Gratis" : `Rp ${f.price.toLocaleString("id-ID")}`}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="rounded-md bg-forest-mint px-2 py-0.5 text-xs font-bold text-forest">
                              {f.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(f)}
                                className="inline-flex items-center gap-1 rounded-lg border border-forest/25 px-2.5 py-1 text-xs font-semibold text-forest hover:bg-forest-mint/50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFood(f.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Hapus/Arsip</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Edit Makanan */}
        {editingFood && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-forest">Edit Data Makanan</h3>
                <button
                  type="button"
                  onClick={() => setEditingFood(null)}
                  className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateFood} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-neutral-600">Nama Makanan</label>
                  <input
                    type="text"
                    required
                    value={editFoodName}
                    onChange={(e) => setEditFoodName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-600">
                    URL Gambar Makanan
                  </label>
                  <input
                    type="url"
                    value={editImageUrl}
                    onChange={(e) => setEditImageUrl(e.target.value)}
                    placeholder="https://contoh.com/gambar.jpg"
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-neutral-600">Kategori</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      <option value="Makanan Berat">Makanan Berat</option>
                      <option value="Roti & Kue">Roti & Kue</option>
                      <option value="Minuman">Minuman</option>
                      <option value="Bahan Segar">Bahan Segar</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-600">
                      Stok Tersedia (Porsi)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={editAvailablePortions}
                      onChange={(e) => setEditAvailablePortions(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-neutral-600">
                      Harga Tebus (0 = Gratis)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-600">
                      Kedaluwarsa (Jam ke depan)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={48}
                      required
                      value={editExpiredHours}
                      onChange={(e) => setEditExpiredHours(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingFood(null)}
                    className="rounded-xl border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white hover:bg-forest-medium disabled:opacity-60"
                  >
                    {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}