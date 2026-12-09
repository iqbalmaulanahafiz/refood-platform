import { prisma } from "@/lib/prisma";
import { FoodStatus, PickupStatus } from "@prisma/client";

/**
 * Menjaga konsistensi waktu kedaluwarsa:
 * 1. Makanan yang sudah melewati expiredAt diubah menjadi EXPIRED.
 * 2. Pengajuan yang belum selesai pada makanan tersebut diubah menjadi EXPIRED.
 * 3. Jika pengajuan berstatus PENDING atau APPROVED (belum diambil), kembalikan stok jika belum expired.
 */
export async function syncExpiredFoodsAndRequests() {
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const expiredFoods = await tx.surplusFood.findMany({
      where: {
        expiredAt: { lte: now },
        status: { in: [FoodStatus.AVAILABLE, FoodStatus.SOLD_OUT] },
        isDeleted: false,
      },
      select: { id: true },
    });

    if (expiredFoods.length === 0) return;

    const foodIds = expiredFoods.map((f) => f.id);

    await tx.surplusFood.updateMany({
      where: { id: { in: foodIds } },
      data: {
        status: FoodStatus.EXPIRED,
        availablePortions: 0,
      },
    });

    await tx.pickupRequest.updateMany({
      where: {
        foodId: { in: foodIds },
        status: { in: [PickupStatus.PENDING, PickupStatus.APPROVED, PickupStatus.ON_PICKUP] },
      },
      data: {
        status: PickupStatus.EXPIRED,
      },
    });
  });
}
