"use client";

import { useState, FormEvent, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "MITRA" ? "MITRA" : "PENERIMA";

  const [role, setRole] = useState<"MITRA" | "PENERIMA">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  // Field khusus Mitra
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("RESTORAN");
  const [closingTime, setClosingTime] = useState("21:00");

  // Field khusus Penerima
  const [recipientType, setRecipientType] = useState("INDIVIDU");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          phone,
          role,
          address,
          businessName,
          category,
          closingTime,
          recipientType,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registrasi gagal.");
        setLoading(false);
        return;
      }

      if (role === "MITRA") {
        router.push("/dashboard/mitra");
      } else {
        router.push("/dashboard/penerima");
      }
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-extrabold text-forest">Daftar Akun ReFood</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Pilih peran Anda untuk mulai mengelola atau menerima makanan berlebih.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-1">
        <button
          type="button"
          onClick={() => setRole("PENERIMA")}
          className={`rounded-lg py-2.5 text-sm font-bold transition ${
            role === "PENERIMA"
              ? "bg-forest text-white shadow-sm"
              : "text-neutral-700 hover:text-forest"
          }`}
        >
          Penerima Makanan
        </button>
        <button
          type="button"
          onClick={() => setRole("MITRA")}
          className={`rounded-lg py-2.5 text-sm font-bold transition ${
            role === "MITRA"
              ? "bg-forest text-white shadow-sm"
              : "text-neutral-700 hover:text-forest"
          }`}
        >
          Mitra Restoran / Kantin
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600">
              Nama Lengkap / PIC
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600">
              No. HP / WhatsApp
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-neutral-600">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        {role === "MITRA" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-neutral-600">
                  Nama Restoran / Kafe / Kantin
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600">
                  Kategori Usaha
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="RESTORAN">Restoran</option>
                  <option value="KAFE">Kafe</option>
                  <option value="KANTIN">Kantin</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-neutral-600">
                  Alamat Lokasi Pengambilan
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600">
                  Jam Tutup
                </label>
                <input
                  type="time"
                  value={closingTime}
                  onChange={(e) => setClosingTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600">
                  Tipe Penerima
                </label>
                <select
                  value={recipientType}
                  onChange={(e) => setRecipientType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="INDIVIDU">Individu / Mahasiswa / Warga</option>
                  <option value="KOMUNITAS">Komunitas Sosial / Panti</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-neutral-600">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: relawan komunitas"
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600">
                Alamat Domisili
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-medium disabled:opacity-60 transition"
        >
          {loading ? "Mendaftarkan..." : "Buat Akun ReFood"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-neutral-600">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-bold text-forest hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={<div className="text-sm text-neutral-500">Memuat formulir...</div>}>
          <RegisterForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
