"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sprout, LogOut, LayoutDashboard, Store, UserCheck } from "lucide-react";

interface NavbarProps {
  user?: {
    name: string;
    role: "MITRA" | "PENERIMA" | "ADMIN";
  } | null;
}

export default function Navbar({ user }: NavbarProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const dashboardHref =
    user?.role === "MITRA" ? "/dashboard/mitra" : "/dashboard/penerima";

  const roleLabel =
    user?.role === "MITRA"
      ? "Akun Mitra"
      : user?.role === "PENERIMA"
      ? "Akun Penerima"
      : "Admin";

  return (
    <header className="sticky top-0 z-40 border-b border-forest-medium/15 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-forest">ReFood</span>
            <span className="hidden text-xs font-medium text-neutral-500 sm:block">
              Smart Surplus Food Platform
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-neutral-700 md:flex">
          <Link href="/#cara-kerja" className="hover:text-forest transition">
            Cara Kerja
          </Link>
          <Link href="/#katalog" className="hover:text-forest transition">
            Katalog Makanan
          </Link>
          <Link href="/#dampak" className="hover:text-forest transition">
            Dampak Kami
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-forest/20 bg-forest-mint/60 px-3 py-1.5">
                {user.role === "MITRA" ? (
                  <Store className="h-3.5 w-3.5 text-forest shrink-0" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-forest shrink-0" />
                )}
                <div className="leading-tight">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-forest-leaf">
                    {roleLabel}
                  </span>
                  <span className="block max-w-[130px] truncate text-xs font-bold text-forest">
                    {user.name}
                  </span>
                </div>
              </div>

              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-medium transition"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 transition"
                title="Keluar"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl border border-forest px-4 py-2 text-sm font-semibold text-forest hover:bg-forest-mint transition"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-medium transition"
              >
                Daftar Sekarang
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}