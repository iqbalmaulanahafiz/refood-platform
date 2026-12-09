import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, generatePickupCode } from "@/lib/auth";
import { syncExpiredFoodsAndRequests } from "@/lib/sync-expired";
import { FoodStatus, PickupStatus } from "@prisma/client";

export async function GET() {
  try {
    await syncExpiredFoodsAndRequests();
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
    }

    if (session.role === "PENERIMA" && session.recipientId) {
      const requests = await prisma.pickupRequest.findMany({
        where: { recipientId: session.recipientId },
        include: {
          food: {
            include: { restaurant: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ requests });
    }

    if (session.role === "MITRA" && session.restaurantId) {
      const requests = await prisma.pickupRequest.findMany({
        where: {
          food: { restaurantId: session.restaurantId },
        },
        include: {
          food: true,
          recipient: {
            include: { user: { select: { name: true, email: true, phone: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ requests });
    }

    return NextResponse.json({ requests: [] });
  } catch (err) {
    console.error("GET /api/requests error:", err);
    return NextResponse.json({ error: "Gagal memuat pengajuan pengambilan." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await syncExpiredFoodsAndRequests();
    const session = await getSession();

    if (!session || session.role !== "PENERIMA" || !session.recipientId) {
      return NextResponse.json(
        { error: "Hanya Penerima yang dapat mengajukan pengambilan makanan." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { foodId, requestedPortions, estimatedPickupTime } = body;
    const qty = Number(requestedPortions);

    if (!foodId || typeof foodId !== "string" || !Number.isInteger(qty) || qty <= 0) {
      return NextResponse.json(
        { error: "Pilih makanan dan masukkan jumlah porsi minimal 1." },
        { status: 400 }
      );
    }

    const pickupDate = estimatedPickupTime
      ? new Date(estimatedPickupTime)
      : new Date(Date.now() + 30 * 60 * 1000);

    if (Number.isNaN(pickupDate.getTime())) {
      return NextResponse.json(
        { error: "Format estimasi waktu ambil tidak valid." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const food = await tx.surplusFood.findUnique({ where: { id: foodId } });

      if (!food || food.isDeleted) {
        throw new Error("Makanan tidak ditemukan.");
      }

      if (food.status !== FoodStatus.AVAILABLE || food.expiredAt <= now) {
        throw new Error("Makanan sudah tidak tersedia atau telah melewati batas kedaluwarsa.");
      }

      if (food.availablePortions < qty) {
        throw new Error(`Stok tersisa hanya ${food.availablePortions} porsi.`);
      }

      if (pickupDate > food.expiredAt) {
        throw new Error("Estimasi waktu ambil tidak boleh melewati batas kedaluwarsa makanan.");
      }

      // Kurangi stok secara atomik hanya jika kondisi masih terpenuhi
      const updated = await tx.surplusFood.updateMany({
        where: {
          id: food.id,
          isDeleted: false,
          status: FoodStatus.AVAILABLE,
          expiredAt: { gt: now },
          availablePortions: { gte: qty },
        },
        data: {
          availablePortions: { decrement: qty },
        },
      });

      if (updated.count === 0) {
        throw new Error("Stok baru saja berubah atau makanan sudah tidak tersedia. Silakan coba lagi.");
      }

      // Jika porsi tersisa jadi 0, ubah status menjadi SOLD_OUT
      const afterUpdate = await tx.surplusFood.findUnique({
        where: { id: food.id },
        select: { availablePortions: true },
      });

      if (afterUpdate && afterUpdate.availablePortions === 0) {
        await tx.surplusFood.update({
          where: { id: food.id },
          data: { status: FoodStatus.SOLD_OUT },
        });
      }

      const createdRequest = await tx.pickupRequest.create({
        data: {
          foodId: food.id,
          recipientId: session.recipientId!,
          requestedPortions: qty,
          pickupCode: generatePickupCode(),
          estimatedPickupTime: pickupDate,
          status: PickupStatus.PENDING,
        },
        include: {
          food: { include: { restaurant: true } },
        },
      });

      return createdRequest;
    });

    return NextResponse.json({ request: result }, { status: 201 });
  } catch (err: unknown) {
    console.error("POST /api/requests error:", err);
    const message = err instanceof Error ? err.message : "Gagal mengajukan pengambilan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}