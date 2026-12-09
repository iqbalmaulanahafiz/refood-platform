import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { syncExpiredFoodsAndRequests } from "@/lib/sync-expired";
import { FoodStatus, PickupStatus } from "@prisma/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  Clock,
  Store,
  CheckCircle2,
  PackageCheck,
  Scale,
  Users,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

const FALLBACK_FOOD_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80";

export default async function HomePage() {
  await syncExpiredFoodsAndRequests();
  const session = await getSession();
  const now = new Date();

  const [availableFoods, completedRequests, activePartners] = await Promise.all([
    prisma.surplusFood.findMany({
      where: {
        isDeleted: false,
        status: FoodStatus.AVAILABLE,
        availablePortions: { gt: 0 },
        expiredAt: { gt: now },
      },
      include: { restaurant: true },
      orderBy: { expiredAt: "asc" },
      take: 6,
    }),
    prisma.pickupRequest.findMany({
      where: { status: PickupStatus.COMPLETED },
      include: { food: true },
    }),
    prisma.restaurant.count({ where: { isVerified: true } }),
  ]);

  const totalPortionsSaved = completedRequests.reduce((sum, r) => sum + r.requestedPortions, 0);
  const totalGramsSaved = completedRequests.reduce(
    (sum, r) => sum + r.requestedPortions * r.food.weightPerPortionGram,
    0
  );
  const totalKgSaved = (totalGramsSaved / 1000).toFixed(1);
  const isMitra = session?.role === "MITRA";

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar user={session} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-forest-mint/70 via-cream to-white py-14 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-forest-mint px-3.5 py-1.5 text-xs font-bold text-forest border border-forest/15">
                <Sparkles className="h-3.5 w-3.5 text-forest-leaf" />
                <span>Zero Food Waste • Real-Time Surplus Distribution</span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl sm:leading-[1.12]">
                Selamatkan Makanan Berlebih, Berbagi Manfaat Sebelum Kedaluwarsa.
              </h1>

              <p className="mt-4 text-base leading-relaxed text-neutral-600 sm:text-lg">
                ReFood menghubungkan restoran, kafe, dan kantin dengan masyarakat serta komunitas
                untuk menyalurkan makanan layak konsumsi yang berlebih secara cepat, aman, dan
                terukur.
              </p>

              <div className="mt-7 flex flex-wrap gap-3.5">
                <Link
                  href={isMitra ? "/dashboard/mitra" : "/dashboard/penerima"}
                  className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-forest-medium transition"
                >
                  <span>{isMitra ? "Kelola Makanan Surplus" : "Cari Makanan Sekarang"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!session && (
                  <Link
                    href="/register?role=MITRA"
                    className="inline-flex items-center gap-2 rounded-xl border-2 border-forest bg-white px-5 py-3 text-sm font-bold text-forest hover:bg-forest-mint transition"
                  >
                    <span>Gabung Jadi Mitra</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest-leaf">
                    Jaminan Keamanan Sistem
                  </span>
                  <h2 className="text-lg font-bold text-forest">Alur Terukur Tanpa Cacat Logika</h2>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-forest">
                  Aktif
                </span>
              </div>

              <ul className="mt-5 space-y-4 text-sm text-neutral-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest-leaf" />
                  <div>
                    <span className="font-bold text-forest">Auto-Expired Guard:</span> Makanan yang
                    melewati batas waktu kedaluwarsa otomatis disembunyikan dan dibatalkan.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest-leaf" />
                  <div>
                    <span className="font-bold text-forest">Atomic Stock Lock:</span> Kuota porsi
                    dikunci otomatis saat diajukan sehingga aman dari bentrok pesanan.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest-leaf" />
                  <div>
                    <span className="font-bold text-forest">Pickup Code Verification:</span> Serah
                    terima tervalidasi melalui kode unik 6 karakter sebelum berstatus selesai.
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Live Impact Counter */}
        <section id="dampak" className="border-y border-forest/10 bg-white py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="rounded-2xl bg-forest-mint p-6 border border-forest/10">
                <div className="flex items-center gap-2 text-sm font-bold text-forest-medium">
                  <PackageCheck className="h-5 w-5" />
                  <span>Total Porsi Terselamatkan</span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-forest">{totalPortionsSaved}</p>
                <p className="mt-1 text-xs text-neutral-600">
                  Terverifikasi dari transaksi berstatus Selesai (COMPLETED)
                </p>
              </div>

              <div className="rounded-2xl bg-cream p-6 border border-forest/10">
                <div className="flex items-center gap-2 text-sm font-bold text-forest-medium">
                  <Scale className="h-5 w-5" />
                  <span>Estimasi Pangan Dicegah Terbuang</span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-forest">{totalKgSaved} kg</p>
                <p className="mt-1 text-xs text-neutral-600">
                  Akumulasi berat porsi makanan yang berhasil didistribusikan
                </p>
              </div>

              <div className="rounded-2xl bg-forest-mint p-6 border border-forest/10">
                <div className="flex items-center gap-2 text-sm font-bold text-forest-medium">
                  <Users className="h-5 w-5" />
                  <span>Mitra Restoran & Kantin</span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-forest">{activePartners}</p>
                <p className="mt-1 text-xs text-neutral-600">
                  Penyedia makanan surplus aktif di platform ReFood
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Cara Kerja */}
        <section id="cara-kerja" className="bg-cream py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-forest-leaf">
                Cara Kerja Sederhana
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-forest sm:text-3xl">
                3 Langkah Menyelamatkan Makanan Berlebih
              </h2>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl bg-white p-6 border border-neutral-200/80 shadow-sm">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
                  1
                </span>
                <h3 className="mt-4 text-lg font-bold text-forest">Mitra Input Makanan Surplus</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  Restoran, kafe, atau kantin mencatat porsi berlebih, harga gratis/diskon, serta
                  batas waktu kedaluwarsa makanan.
                </p>
              </div>

              <div className="rounded-2xl bg-white p-6 border border-neutral-200/80 shadow-sm">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
                  2
                </span>
                <h3 className="mt-4 text-lg font-bold text-forest">Penerima Ajukan Pengambilan</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  Penerima memilih makanan aktif, mengajukan jumlah porsi, dan kuota langsung
                  terkunci aman hingga disetujui mitra.
                </p>
              </div>

              <div className="rounded-2xl bg-white p-6 border border-neutral-200/80 shadow-sm">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
                  3
                </span>
                <h3 className="mt-4 text-lg font-bold text-forest">Verifikasi Kode Pickup</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  Saat pengambilan di lokasi, mitra memverifikasi Kode Pickup unik dan status
                  berubah menjadi Selesai.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Preview Katalog Makanan */}
        <section id="katalog" className="bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-forest-leaf">
                  Ketersediaan Real-Time
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-forest sm:text-3xl">
                  Makanan Berlebih Siap Diambil
                </h2>
              </div>
              <Link
                href={isMitra ? "/dashboard/mitra" : "/dashboard/penerima"}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:underline"
              >
                <span>{isMitra ? "Buka Dashboard Mitra" : "Lihat Semua & Ajukan"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {availableFoods.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-cream p-10 text-center">
                <p className="font-semibold text-neutral-700">
                  Belum ada makanan surplus aktif saat ini.
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  Login sebagai Mitra untuk menambahkan data makanan berlebih baru.
                </p>
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {availableFoods.map((food) => {
                  const imgSrc = food.imageUrl?.trim() ? food.imageUrl : FALLBACK_FOOD_IMAGE;
                  const isOwnFood = isMitra && session?.restaurantId === food.restaurantId;

                  return (
                    <div
                      key={food.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-cream/60 shadow-sm"
                    >
                      <div>
                        <img
                          src={imgSrc}
                          alt={food.foodName}
                          className="h-40 w-full object-cover border-b border-neutral-200/80"
                        />

                        <div className="p-5 pb-0">
                          <div className="flex items-center justify-between gap-2">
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

                          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-neutral-600">
                            <Store className="h-3.5 w-3.5 text-forest-medium" />
                            <span>{food.restaurant.businessName}</span>
                          </div>

                          <div className="mt-2 flex items-center gap-1.5 text-xs text-neutral-500">
                            <Clock className="h-3.5 w-3.5 text-forest-medium" />
                            <span>
                              Batas ambil:{" "}
                              {new Date(food.expiredAt).toLocaleString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                                day: "2-digit",
                                month: "short",
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-5 pt-0">
                        <div className="mt-5 flex items-center justify-between border-t border-neutral-200 pt-3.5">
                          <span className="text-sm font-bold text-forest">
                            Sisa {food.availablePortions} porsi
                          </span>
                          {isMitra ? (
                            isOwnFood ? (
                              <Link
                                href="/dashboard/mitra"
                                className="rounded-xl border border-forest/30 bg-white px-3.5 py-2 text-xs font-bold text-forest hover:bg-forest-mint transition"
                              >
                                Kelola Produk Saya
                              </Link>
                            ) : (
                              <span className="rounded-xl bg-neutral-200/80 px-3 py-2 text-xs font-semibold text-neutral-600">
                                Milik Mitra Lain
                              </span>
                            )
                          ) : (
                            <Link
                              href="/dashboard/penerima"
                              className="rounded-xl bg-forest px-3.5 py-2 text-xs font-bold text-white hover:bg-forest-medium transition"
                            >
                              Ajukan Ambil
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}