import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signSession } from "@/lib/auth";
import { BusinessCategory, RecipientType, UserRole } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      password,
      phone,
      role,
      businessName,
      category,
      address,
      closingTime,
      recipientType,
      notes,
    } = body;

    if (!name || !email || !password || !phone || !role) {
      return NextResponse.json(
        { error: "Nama, email, password, nomor HP, dan role wajib diisi." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
    }

    const validRole: UserRole = role === "MITRA" ? UserRole.MITRA : UserRole.PENERIMA;

    if (validRole === UserRole.MITRA && (!businessName || !address)) {
      return NextResponse.json(
        { error: "Nama usaha dan alamat restoran/kantin wajib diisi untuk Mitra." },
        { status: 400 }
      );
    }

    if (validRole === UserRole.PENERIMA && !address) {
      return NextResponse.json(
        { error: "Alamat domisili wajib diisi untuk Penerima." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: String(name).trim(),
          email: normalizedEmail,
          passwordHash: hashPassword(String(password)),
          phone: String(phone).trim(),
          role: validRole,
        },
      });

      let restaurantId: string | null = null;
      let recipientId: string | null = null;

      if (validRole === UserRole.MITRA) {
        const rest = await tx.restaurant.create({
          data: {
            userId: user.id,
            businessName: String(businessName).trim(),
            category:
              category === "KAFE"
                ? BusinessCategory.KAFE
                : category === "KANTIN"
                ? BusinessCategory.KANTIN
                : BusinessCategory.RESTORAN,
            address: String(address).trim(),
            closingTime: closingTime || "21:00",
            isVerified: true,
          },
        });
        restaurantId = rest.id;
      } else {
        const rec = await tx.recipient.create({
          data: {
            userId: user.id,
            recipientType:
              recipientType === "KOMUNITAS" ? RecipientType.KOMUNITAS : RecipientType.INDIVIDU,
            address: String(address).trim(),
            notes: notes ? String(notes).trim() : null,
          },
        });
        recipientId = rec.id;
      }

      return { user, restaurantId, recipientId };
    });

    const token = signSession({
      userId: created.user.id,
      name: created.user.name,
      email: created.user.email,
      role: created.user.role,
      restaurantId: created.restaurantId,
      recipientId: created.recipientId,
    });

    const res = NextResponse.json(
      {
        message: "Registrasi berhasil.",
        user: {
          id: created.user.id,
          name: created.user.name,
          role: created.user.role,
          restaurantId: created.restaurantId,
          recipientId: created.recipientId,
        },
      },
      { status: 201 }
    );

    res.cookies.set("refood_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat registrasi." }, { status: 500 });
  }
}
