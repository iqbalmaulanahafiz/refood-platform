import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { syncExpiredFoodsAndRequests } from "@/lib/sync-expired";
import { FoodStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    await syncExpiredFoodsAndRequests();

    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";
    const category = searchParams.get("category");
    const onlyFree = searchParams.get("free") === "true";

    const session = await getSession();

    if (mine) {
      if (!session || session.role !== "MITRA" || !session.restaurantId) {
        return NextResponse.json({ error: "Akses khusus Mitra." }, { status: 403 });
      }
      const foods = await prisma.surplusFood.findMany({
        where: {
          restaurantId: session.restaurantId,
          isDeleted: false,
        },
        include: {
          restaurant: true,
          requests: {
            include: {
              recipient: {
                include: { user: { select: { name: true, phone: true } } },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ foods });
    }

    const now = new Date();
    const foods = await prisma.surplusFood.findMany({
      where: {
        isDeleted: false,
        status: FoodStatus.AVAILABLE,
        availablePortions: { gt: 0 },
        expiredAt: { gt: now },
        ...(category && category !== "ALL" ? { category } : {}),
        ...(onlyFree ? { price: 0 } : {}),
      },
      include: {
        restaurant: {
          select: {
            id: true,
            businessName: true,
            category: true,
            address: true,
            closingTime: true,
            isVerified: true,
          },
        },
      },
      orderBy: { expiredAt: "asc" },
    });

    return NextResponse.json({ foods });
  } catch (err) {
    console.error("GET /api/foods error:", err);
    return NextResponse.json({ error: "Gagal memuat data makanan." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await syncExpiredFoodsAndRequests();
    const session = await getSession();

    if (!session || session.role !== "MITRA" || !session.restaurantId) {
      return NextResponse.json({ error: "Hanya Mitra yang dapat menambah makanan." }, { status: 403 });
    }

    const body = await req.json();
    const {
      foodName,
      category,
      imageUrl,
      initialPortions,
      weightPerPortionGram,
      price,
      expiredAt,
    } = body;

    const portionsNum = Number(initialPortions);
    const weightNum = Number(weightPerPortionGram || 250);
    const priceNum = Number(price || 0);
    const expDate = new Date(expiredAt);

    if (!foodName || !category || !expiredAt) {
      return NextResponse.json(
        { error: "Nama makanan, kategori, dan batas waktu kedaluwarsa wajib diisi." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(portionsNum) || portionsNum <= 0) {
      return NextResponse.json(
        { error: "Jumlah porsi awal harus bilangan bulat lebih dari 0." },
        { status: 400 }
      );
    }

    if (Number.isNaN(expDate.getTime()) || expDate <= new Date()) {
      return NextResponse.json(
        { error: "Waktu kedaluwarsa harus berada di masa depan." },
        { status: 400 }
      );
    }

    const created = await prisma.surplusFood.create({
      data: {
        restaurantId: session.restaurantId,
        foodName: String(foodName).trim(),
        category: String(category).trim(),
        imageUrl: imageUrl ? String(imageUrl).trim() : null,
        initialPortions: portionsNum,
        availablePortions: portionsNum,
        weightPerPortionGram: weightNum > 0 ? weightNum : 250,
        price: priceNum >= 0 ? priceNum : 0,
        expiredAt: expDate,
        status: FoodStatus.AVAILABLE,
        isDeleted: false,
      },
    });

    return NextResponse.json({ food: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/foods error:", err);
    return NextResponse.json({ error: "Gagal menambah data makanan." }, { status: 500 });
  }
}
