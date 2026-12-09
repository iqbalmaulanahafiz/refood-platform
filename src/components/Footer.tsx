import Link from "next/link";
import { Sprout } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-forest text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-leaf text-white">
                <Sprout className="h-4 w-4" />
              </div>
              <span className="text-xl font-extrabold">ReFood</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/90">
              Platform digital pengelolaan makanan berlebih dari restoran, kafe, dan kantin agar
              terdistribusi secara aman sebelum kedaluwarsa.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-200">
              Navigasi Cepat
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-emerald-100/90">
              <li>
                <Link href="/#cara-kerja" className="hover:underline">
                  Cara Kerja Platform
                </Link>
              </li>
              <li>
                <Link href="/#katalog" className="hover:underline">
                  Katalog Makanan Aktif
                </Link>
              </li>
              <li>
                <Link href="/register?role=MITRA" className="hover:underline">
                  Daftar Mitra Restoran / Kantin
                </Link>
              </li>
              <li>
                <Link href="/register?role=PENERIMA" className="hover:underline">
                  Daftar Penerima Manfaat
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-200">
              Komitmen Keberlanjutan
            </h4>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/90">
              Mendukung pengurangan limbah pangan (SDG 12.3) dengan validasi kedaluwarsa
              otomatis, penguncian stok atomik, dan verifikasi serah terima berbasis kode unik.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-emerald-800 pt-6 text-center text-xs text-emerald-200/80">
          © {new Date().getFullYear()} ReFood — Smart Surplus Food Management Platform.
        </div>
      </div>
    </footer>
  );
}
