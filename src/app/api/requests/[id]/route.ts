import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { syncExpiredFoodsAndRequests } from "@/lib/sync-expired";
import { FoodStatus, PickupStatus } from "@prisma/client";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await syncExpiredFoodsAndRequests();
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const targetStatus = body.status as PickupStatus;
    const inputPickupCode = body.pickupCode ? String(body.pickupCode).trim().toUpperCase() : "";

    const updated = await prisma.$transaction(async (tx) => {
      const reqItem = await tx.pickupRequest.findUnique({
        where: { id },
        include: { food: true },
      });

      if (!reqItem) {
        throw new Error("Data pengajuan tidak ditemukan.");
      }

      if (
        ([PickupStatus.COMPLETED, PickupStatus.REJECTED, PickupStatus.CANCELLED, PickupStatus.EXPIRED] as PickupStatus[]).includes(
          reqItem.status
        )
      ) {
        throw new Error(`Pengajuan sudah berstatus ${reqItem.status} dan tidak dapat diubah lagi.`);
      }

      const now = new Date();
      if (reqItem.food.expiredAt <= now) {
        await tx.pickupRequest.update({
          where: { id },
          data: { status: PickupStatus.EXPIRED },
        });
        throw new Error("Makanan telah melewati batas waktu kedaluwarsa.");
      }

      // Transisi oleh Penerima: ON_PICKUP atau CANCELLED
      if (session.role === "PENERIMA" && reqItem.recipientId === session.recipientId) {
        if (targetStatus === PickupStatus.ON_PICKUP && reqItem.status === PickupStatus.APPROVED) {
          return tx.pickupRequest.update({
            where: { id },
            data: { status: PickupStatus.ON_PICKUP },
          });
        }

        if (
          targetStatus === PickupStatus.CANCELLED &&
          ([PickupStatus.PENDING, PickupStatus.APPROVED, PickupStatus.ON_PICKUP] as PickupStatus[]).includes(
            reqItem.status
          )
        ) {
          const restoredPortions = reqItem.food.availablePortions + reqItem.requestedPortions;
          await tx.surplusFood.update({
            where: { id: reqItem.foodId },
            data: {
              availablePortions: restoredPortions,
              status:
                reqItem.food.status === FoodStatus.ARCHIVED
                  ? FoodStatus.ARCHIVED
                  : FoodStatus.AVAILABLE,
            },
          });

          return tx.pickupRequest.update({
            where: { id },
            data: { status: PickupStatus.CANCELLED },
          });
        }

        throw new Error("Transisi status tidak diizinkan untuk Penerima.");
      }

      // Transisi oleh Mitra: APPROVED, REJECTED, atau COMPLETED (dengan validasi Pickup Code)
      if (session.role === "MITRA" && reqItem.food.restaurantId === session.restaurantId) {
        if (targetStatus === PickupStatus.APPROVED && reqItem.status === PickupStatus.PENDING) {
          return tx.pickupRequest.update({
            where: { id },
            data: { status: PickupStatus.APPROVED },
          });
        }

        if (targetStatus === PickupStatus.REJECTED && reqItem.status === PickupStatus.PENDING) {
          const restoredPortions = reqItem.food.availablePortions + reqItem.requestedPortions;
          await tx.surplusFood.update({
            where: { id: reqItem.foodId },
            data: {
              availablePortions: restoredPortions,
              status:
                reqItem.food.status === FoodStatus.ARCHIVED
                  ? FoodStatus.ARCHIVED
                  : FoodStatus.AVAILABLE,
            },
          });

          return tx.pickupRequest.update({
            where: { id },
            data: { status: PickupStatus.REJECTED },
          });
        }

        if (
          targetStatus === PickupStatus.COMPLETED &&
          ([PickupStatus.APPROVED, PickupStatus.ON_PICKUP] as PickupStatus[]).includes(reqItem.status)
        ) {
          if (!inputPickupCode || inputPickupCode !== reqItem.pickupCode.toUpperCase()) {
            throw new Error("Kode Pickup tidak sesuai! Verifikasi kode milik penerima terlebih dahulu.");
          }

          return tx.pickupRequest.update({
            where: { id },
            data: {
              status: PickupStatus.COMPLETED,
              completedAt: new Date(),
            },
          });
        }

        throw new Error("Transisi status tidak valid untuk kondisi saat ini.");
      }

      throw new Error("Anda tidak memiliki hak akses untuk mengubah pengajuan ini.");
    });

    return NextResponse.json({ request: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui status pengajuan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
