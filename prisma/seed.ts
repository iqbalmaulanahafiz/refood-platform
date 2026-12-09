import { PrismaClient, UserRole, BusinessCategory, RecipientType, FoodStatus, PickupStatus } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(plain: string) {
  return crypto.createHash("sha256").update(plain).digest("hex");
}

async function main() {
  const mitraUser = await prisma.user.upsert({
    where: { email: "mitra@refood.id" },
    update: {},
    create: {
      name: "Budi Santoso (Kantin Hijau)",
      email: "mitra@refood.id",
      passwordHash: hashPassword("mitra123"),
      phone: "081234567890",
      role: UserRole.MITRA,
      restaurant: {
        create: {
          businessName: "Kantin Kampus Sehat & Resto",
          category: BusinessCategory.KANTIN,
          address: "Jl. Surya Kencana No. 12, Pamulang, Tangerang Selatan",
          closingTime: "21:00",
          isVerified: true,
        },
      },
    },
    include: { restaurant: true },
  });

  const penerimaUser = await prisma.user.upsert({
    where: { email: "penerima@refood.id" },
    update: {},
    create: {
      name: "Siti Aminah",
      email: "penerima@refood.id",
      passwordHash: hashPassword("penerima123"),
      phone: "085678901234",
      role: UserRole.PENERIMA,
      recipient: {
        create: {
          recipientType: RecipientType.INDIVIDU,
          address: "Jl. Pajajaran No. 8, Pamulang, Tangerang Selatan",
          notes: "Mahasiswa aktif & relawan dapur komunitas",
        },
      },
    },
    include: { recipient: true },
  });

  const now = new Date();
  const inSixHours = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const inFourHours = new Date(now.getTime() + 4 * 60 * 60 * 1000);

  if (mitraUser.restaurant && penerimaUser.recipient) {
    const existingFoods = await prisma.surplusFood.count({
      where: { restaurantId: mitraUser.restaurant.id },
    });

    if (existingFoods === 0) {
      const food1 = await prisma.surplusFood.create({
        data: {
          restaurantId: mitraUser.restaurant.id,
          foodName: "Nasi Ayam Bakar Madu + Lalapan",
          category: "Makanan Berat",
          initialPortions: 12,
          availablePortions: 8,
          weightPerPortionGram: 350,
          price: 0,
          expiredAt: inSixHours,
          status: FoodStatus.AVAILABLE,
        },
      });

      await prisma.surplusFood.create({
        data: {
          restaurantId: mitraUser.restaurant.id,
          foodName: "Paket Roti Sourdough & Croissant (Isi 3)",
          category: "Roti & Kue",
          initialPortions: 10,
          availablePortions: 10,
          weightPerPortionGram: 240,
          price: 10000,
          expiredAt: inFourHours,
          status: FoodStatus.AVAILABLE,
        },
      });

      // Contoh riwayat transaksi COMPLETED untuk statistik awal Monitoring Makanan Terselamatkan
      await prisma.pickupRequest.create({
        data: {
          foodId: food1.id,
          recipientId: penerimaUser.recipient.id,
          requestedPortions: 4,
          pickupCode: "RF-8492",
          estimatedPickupTime: now,
          status: PickupStatus.COMPLETED,
          completedAt: now,
        },
      });
    }
  }

  console.log("Seed selesai: mitra@refood.id & penerima@refood.id siap digunakan.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
