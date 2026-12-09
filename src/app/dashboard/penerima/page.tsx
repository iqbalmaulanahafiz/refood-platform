"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Clock, Store, XCircle, Navigation } from "lucide-react";

const FALLBACK_FOOD_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80";

interface FoodCatalogItem {
  id: string;
  foodName: string;
  category: string;
  imageUrl?: string | null;
  availablePortions: number;
  weightPerPortionGram: number;
  price: number;
  expiredAt: string;
  restaurant: {
    businessName: string;
    address: string;
    closingTime: string;
  };
}

interface MyRequestItem {
  id: string;
  requestedPortions: number;
  pickupCode: string;
  status: string;
  estimatedPickupTime: string;
  food: {
    foodName: string;
    restaurant: { businessName: string; address: string };
  };
}

export default function PenerimaDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: "MITRA" | "PENERIMA" | "ADMIN" } | null>(
    null
  );
  const [foods, setFoods] = useState<FoodCatalogItem[]>([]);
  const [myRequests, setMyRequests] = useState<MyRequestItem[]>([]);
  const [portionSelections, setPortionSelections] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    const meRes = await fetch("/api/auth/me");
    const meData = await meRes.json();
    if (!meData.user) {
      router.push("/login");
      return;
    }
    if (meData.user.role !== "PENERIMA") {
      router.push("/dashboard/mitra");
      return;
    }
    setUser(meData.user);

    const [fRes, rRes] = await Promise.all([fetch("/api/foods"), fetch("/api/requests")]);
    if (fRes.ok) {
      const fData = await fRes.json();
      setFoods(fData.foods || []);
    }
    if (rRes.ok) {
      const rData = await rRes.json();
      setMyRequests(rData.requests || []);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleClaim(foodId: string) {
    setError("");
    setMessage("");
    const qty = portionSelections[foodId] || 1;

    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        foodId,
        requestedPortions: qty,
        estimatedPickupTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal mengajukan pengambilan.");
      return;
    }

    setMessage("Pengajuan berhasil dikirim! Kuota makanan telah dikunci sementara.");
    await loadData();
  }

  async function handleStatusChange(reqId: string, status: string) {
    setError("");
    setMessage("");
    const res = await fetch(`/api/requests/${reqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal memperbarui status.");
      return;
    }
    setMessage(`Status diperbarui menjadi ${status}.`);
    await loadData();
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-forest-leaf">
            Portal Penerima Manfaat
          </span>
          <h1 className="text-2xl font-extrabold text-forest sm:text-3xl">
            Katalog Makanan & Tracking Pengambilan
          </h1>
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

        {/* Tracking Pengambilan Saya */}
        <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-forest">Status Pengajuan & Kode Pickup Saya</h2>

          {myRequests.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-500">
              Anda belum mengajukan pengambilan makanan apa pun.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {myRequests.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-neutral-200 bg-cream/70 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-neutral-900">
                        {r.food.foodName} ({r.requestedPortions} porsi)
                      </span>
                      <span className="rounded-md bg-forest-mint px-2.5 py-0.5 text-xs font-bold text-forest">
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">
                      Mitra: <span className="font-semibold">{r.food.restaurant.businessName}</span>{" "}
                      — {r.food.restaurant.address}
                    </p>
                    <p className="mt-2 text-xs text-neutral-700">
                      Kode Pickup:{" "}
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-sm font-extrabold text-forest border border-forest/20">
                        {r.pickupCode}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-200/70">
                    {r.status === "APPROVED" && (
                      <button
                        onClick={() => handleStatusChange(r.id, "ON_PICKUP")}
                        className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-bold text-white hover:bg-forest-medium"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Konfirmasi Menuju Lokasi</span>
                      </button>
                    )}

                    {(r.status === "PENDING" ||
                      r.status === "APPROVED" ||
                      r.status === "ON_PICKUP") && (
                      <button
                        onClick={() => handleStatusChange(r.id, "CANCELLED")}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Batalkan</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Katalog Makanan Aktif */}
        <section className="mt-10">
          <h2 className="text-lg font-bold text-forest">Makanan Berlebih Tersedia</h2>

          {foods.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
              Tidak ada makanan berlebih yang aktif saat ini.
            </div>
          ) : (
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {foods.map((food) => {
                const selectedQty = portionSelections[food.id] || 1;
                const imgSrc = food.imageUrl?.trim() ? food.imageUrl : FALLBACK_FOOD_IMAGE;

                return (
                  <div
                    key={food.id}
                    className="rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <img
                        src={imgSrc}
                        alt={food.foodName}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                        }}
                        className="h-40 w-full object-cover border-b border-neutral-100"
                      />

                      <div className="p-5 pb-0">
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg bg-forest-mint px-2.5 py-1 text-xs font-bold text-forest">
                            {food.category}
                          </span>
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                              food.price === 0
                                ? "bg-emerald-600 text-white"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {food.price === 0
                              ? "GRATIS"
                              : `Rp ${food.price.toLocaleString("id-ID")}`}
                          </span>
                        </div>

                        <h3 className="mt-3 text-lg font-bold text-neutral-900">{food.foodName}</h3>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-600">
                          <Store className="h-3.5 w-3.5 text-forest-medium" />
                          <span>{food.restaurant.businessName}</span>
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                          <Clock className="h-3.5 w-3.5 text-forest-medium" />
                          <span>
                            Kedaluwarsa:{" "}
                            {new Date(food.expiredAt).toLocaleString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                              day: "2-digit",
                              month: "short",
                            })}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="p-5 pt-3.5">
                      <div className="border-t border-neutral-100 pt-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 mb-2.5">
                          <span>Sisa: {food.availablePortions} porsi</span>
                          <span>±{food.weightPerPortionGram}g/porsi</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={food.availablePortions}
                            value={selectedQty}
                            onChange={(e) =>
                              setPortionSelections((prev) => ({
                                ...prev,
                                [food.id]: Math.max(
                                  1,
                                  Math.min(food.availablePortions, Number(e.target.value) || 1)
                                ),
                              }))
                            }
                            className="w-20 rounded-xl border border-neutral-300 px-2.5 py-2 text-sm text-center"
                          />
                          <button
                            onClick={() => handleClaim(food.id)}
                            className="flex-1 rounded-xl bg-forest py-2 text-xs font-bold text-white hover:bg-forest-medium transition"
                          >
                            Ajukan Pengambilan
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}