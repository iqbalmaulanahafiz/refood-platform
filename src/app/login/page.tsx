"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }
      if (data.user.role === "MITRA") {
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
    <div className="min-h-screen flex flex-col bg-cream">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm">
          <h1 className="text-2xl font-extrabold text-forest">Masuk ke ReFood</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Akses portal Mitra Penyedia Makanan atau Penerima Manfaat.
          </p>

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-neutral-600">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-forest py-3 text-sm font-bold text-white hover:bg-forest-medium disabled:opacity-60 transition"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-5 rounded-xl bg-forest-mint p-3.5 text-xs text-forest">
            <p className="font-bold">Akun Demo (setelah menjalankan seed):</p>
            <p className="mt-1">Mitra: mitra@refood.id / mitra123</p>
            <p>Penerima: penerima@refood.id / penerima123</p>
          </div>

          <p className="mt-5 text-center text-sm text-neutral-600">
            Belum punya akun?{" "}
            <Link href="/register" className="font-bold text-forest hover:underline">
              Daftar Sekarang
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
