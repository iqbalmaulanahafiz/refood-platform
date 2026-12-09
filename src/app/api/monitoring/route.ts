import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncExpiredFoodsAndRequests } from "@/lib/sync-expired";
import { PickupStatus } from "@prisma/client";

export async function GET() {
  try {
    await syncExpiredFoodsAndRequests();

    const completedRequests = await prisma.pickupRequest.findMany({
      where: { status: PickupStatus.COMPLETED },
      include: {
        food: {
          include: {
            restaurant: {
              select: { id: true, businessName: true, category: true },
            },
          },
        },
      },
      orderBy: { completedAt: "desc" },
    });

    const totalPortionsSaved = completedRequests.reduce(
      (sum, r) => sum + r.requestedPortions,
      0
    );

    const totalGramsSaved = completedRequests.reduce(
      (sum, r) => sum + r.requestedPortions * r.food.weightPerPortionGram,
      0
    );

    const totalKgSaved = Number((totalGramsSaved / 1000).toFixed(2));
    const totalCompletedTransactions = completedRequests.length;

    const activePartnersCount = await prisma.restaurant.count({
      where: { isVerified: true },
    });

    const perPartnerMap = new Map<
      string,
      { restaurantId: string; businessName: string; portionsSaved: number; kgSaved: number }
    >();

    for (const reqItem of completedRequests) {
      const rest = reqItem.food.restaurant;
      const current = perPartnerMap.get(rest.id) ?? {
        restaurantId: rest.id,
        businessName: rest.businessName,
        portionsSaved: 0,
        kgSaved: 0,
      };
      current.portionsSaved += reqItem.requestedPortions;
      current.kgSaved = Number(
        (current.kgSaved + (reqItem.requestedPortions * reqItem.food.weightPerPortionGram) / 1000).toFixed(2)
      );
      perPartnerMap.set(rest.id, current);
    }

    return NextResponse.json({
      summary: {
        totalPortionsSaved,
        totalKgSaved,
        totalCompletedTransactions,
        activePartnersCount,
      },
      perPartner: Array.from(perPartnerMap.values()),
      recentCompleted: completedRequests.slice(0, 10).map((r) => ({
        id: r.id,
        foodName: r.food.foodName,
        businessName: r.food.restaurant.businessName,
        portions: r.requestedPortions,
        kgSaved: Number(((r.requestedPortions * r.food.weightPerPortionGram) / 1000).toFixed(2)),
        completedAt: r.completedAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/monitoring error:", err);
    return NextResponse.json({ error: "Gagal memuat data monitoring." }, { status: 500 });
  }
}
