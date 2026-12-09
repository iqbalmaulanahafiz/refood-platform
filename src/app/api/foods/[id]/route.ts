import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { FoodStatus, PickupStatus } from "@prisma/client";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "MITRA" || !session.restaurantId) {
      return NextResponse.json({ error: "Akses khusus Mitra." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();

    const food = await prisma.surplusFood.findUnique({
      where: { id },
      include: { requests: true },
    });

    if (!food || food.restaurantId !== session.restaurantId || food.isDeleted) {
      return NextResponse.json({ error: "Data makanan tidak ditemukan." }, { status: 404 });
    }

    const activeReservedPortions = food.requests
      .filter((r) =>
        ([PickupStatus.PENDING, PickupStatus.APPROVED, PickupStatus.ON_PICKUP] as PickupStatus[]).includes(
          r.status
        )
      )
      .reduce((acc, r) => acc + r.requestedPortions, 0);

    const newAvailable =
      body.availablePortions !== undefined
        ? Number(body.availablePortions)
        : food.availablePortions;

    if (!Number.isInteger(newAvailable) || newAvailable < 0) {
      return NextResponse.json({ error: "Stok tersedia tidak valid." }, { status: 400 });
    }

    if (newAvailable < activeReservedPortions && body.availablePortions !== undefined) {
      return NextResponse.json(
        {
          error: `Stok tersedia tidak boleh kurang dari porsi yang sedang diajukan/diambil (${activeReservedPortions} porsi).`,
        },
        { status: 400 }
      );
    }

    let nextExpiredAt = food.expiredAt;
    if (body.expiredAt !== undefined) {
      const parsedDate = new Date(body.expiredAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Format waktu kedaluwarsa tidak valid." }, { status: 400 });
      }
      nextExpiredAt = parsedDate;
    }

    let nextStatus: FoodStatus = food.status;
    if (body.status && Object.values(FoodStatus).includes(body.status)) {
      nextStatus = body.status as FoodStatus;
    } else if (body.availablePortions !== undefined) {
      nextStatus = newAvailable > 0 ? FoodStatus.AVAILABLE : FoodStatus.SOLD_OUT;
    }

    const nextImageUrl =
      body.imageUrl !== undefined
        ? String(body.imageUrl).trim() || null
        : food.imageUrl;

    const updated = await prisma.surplusFood.update({
      where: { id },
      data: {
        foodName: body.foodName !== undefined ? String(body.foodName).trim() : food.foodName,
        category: body.category !== undefined ? String(body.category).trim() : food.category,
        imageUrl: nextImageUrl,
        availablePortions: newAvailable,
        price: body.price !== undefined ? Math.max(0, Number(body.price)) : food.price,
        expiredAt: nextExpiredAt,
        status: nextStatus,
      },
    });

    return NextResponse.json({ food: updated });
  } catch (err) {
    console.error("PATCH /api/foods/[id] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui data makanan." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "MITRA" || !session.restaurantId) {
      return NextResponse.json({ error: "Akses khusus Mitra." }, { status: 403 });
    }

    const { id } = await context.params;
    const food = await prisma.surplusFood.findUnique({
      where: { id },
      include: { requests: true },
    });

    if (!food || food.restaurantId !== session.restaurantId) {
      return NextResponse.json({ error: "Data makanan tidak ditemukan." }, { status: 404 });
    }

    const hasActiveOrCompletedRequests = food.requests.some((r) =>
      ([
        PickupStatus.PENDING,
        PickupStatus.APPROVED,
        PickupStatus.ON_PICKUP,
        PickupStatus.COMPLETED,
      ] as PickupStatus[]).includes(r.status)
    );

    if (hasActiveOrCompletedRequests) {
      const archived = await prisma.surplusFood.update({
        where: { id },
        data: {
          isDeleted: true,
          status: FoodStatus.ARCHIVED,
          availablePortions: 0,
        },
      });
      return NextResponse.json({
        message: "Makanan diarsipkan (soft-delete) demi menjaga integritas riwayat & monitoring.",
        food: archived,
      });
    }

    await prisma.surplusFood.delete({ where: { id } });
    return NextResponse.json({ message: "Data makanan berhasil dihapus." });
  } catch (err) {
    console.error("DELETE /api/foods/[id] error:", err);
    return NextResponse.json({ error: "Gagal menghapus data makanan." }, { status: 500 });
  }
}