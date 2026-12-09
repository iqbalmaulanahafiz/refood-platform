# ReFood — Smart Surplus Food Management Platform

Aplikasi web full-stack berbasis **Next.js (App Router)**, **Prisma ORM**, dan **Neon (Serverless PostgreSQL)** yang siap di-*push* ke **GitHub** dan di-*deploy* ke **Vercel**.

## Fitur Utama & Aturan Anti-Cacat Logika
- **2 Aktor Utama:** `MITRA` (Restoran/Kafe/Kantin) dan `PENERIMA` (Individu/Komunitas).
- **CRUD Data Makanan:** Tambah, lihat katalog aktif, ubah stok (dengan validasi porsi ter-booking), dan hapus/arsip (`ARCHIVED` untuk menjaga histori monitoring).
- **Pengajuan & Atomic Stock Lock:** Menggunakan transaksi database + `FOR UPDATE` agar kuota dikunci saat `PENDING` dan dikembalikan bila `REJECTED` atau `CANCELLED`.
- **Auto-Expired:** Makanan dan pengajuan yang melewati `expired_at` otomatis ditandai `EXPIRED`.
- **Verifikasi Kode Pickup:** Status `COMPLETED` hanya sah setelah mitra memvalidasi `pickup_code` milik penerima.
- **Monitoring Makanan Terselamatkan:** Menghitung porsi dan berat (`kg`) khusus transaksi berstatus `COMPLETED`.
