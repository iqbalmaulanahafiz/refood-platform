import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email dan password wajib diisi." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: String(email).trim().toLowerCase() },
      include: { restaurant: true, recipient: true },
    });

    if (!user || user.passwordHash !== hashPassword(String(password))) {
      return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    }

    const token = signSession({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurant?.id ?? null,
      recipientId: user.recipient?.id ?? null,
    });

    const res = NextResponse.json({
      message: "Login berhasil.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        restaurantId: user.restaurant?.id ?? null,
        recipientId: user.recipient?.id ?? null,
      },
    });

    res.cookies.set("refood_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat login." }, { status: 500 });
  }
}
