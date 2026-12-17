import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db/prisma";
import { consumeRateLimit, getRateLimitKey } from "@/lib/rate-limit";
import { isEmailConfigured, sendPasswordResetLinkEmail } from "@/lib/email";

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function POST(request: NextRequest) {
  const limit = await consumeRateLimit(getRateLimitKey("admin-forgot-password", request), { limit: 5, windowMs: 15 * 60 * 1000 });
  const generic = { success: true, message: "Jika akun ditemukan, tautan reset password akan dikirim ke email terdaftar." };
  if (!limit.allowed) return NextResponse.json(generic, { status: 200 });

  try {
    const body = await request.json();
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    if (!username || username.length > 100) return NextResponse.json(generic);

    const account = await prisma.adminAccount.findUnique({ where: { username } });
    if (!account || !account.isActive || !account.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email) || !isEmailConfigured()) {
      return NextResponse.json(generic);
    }

    const token = crypto.randomBytes(32).toString("hex");
    await prisma.passwordResetToken.deleteMany({ where: { adminId: account.id } });
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: hashToken(token),
        adminId: account.id,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    const result = await sendPasswordResetLinkEmail({
      to: account.email,
      name: account.name,
      resetUrl: `${(process.env.APP_URL ?? request.nextUrl.origin).replace(/\/$/, "")}/admin/reset-password?token=${encodeURIComponent(token)}`,
    });
    if (!result.sent) await prisma.passwordResetToken.deleteMany({ where: { adminId: account.id } });
    return NextResponse.json(generic);
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(generic);
  }
}
