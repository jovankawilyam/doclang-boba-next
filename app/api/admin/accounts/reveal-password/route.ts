import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { authorizeAdminRole } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { decryptPassword } from "@/lib/password-vault";
import { validateAdminCsrf } from "@/lib/csrf";
import { consumeRateLimit, getRateLimitKey } from "@/lib/rate-limit";
import { logAdminAction } from "@/lib/admin-audit";

export async function POST(request: NextRequest) {
  const auth = await authorizeAdminRole(request, ["superadmin"]);
  if (!auth.ok) return auth.response;

  try {
    const limit = await consumeRateLimit(getRateLimitKey("admin-reveal-password", request), {
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!limit.allowed) {
      return NextResponse.json({ success: false, error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
    }
    if (!validateAdminCsrf(request)) {
      return NextResponse.json({ success: false, error: "CSRF token tidak valid" }, { status: 403 });
    }

    const body = await request.json();
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof (body as Record<string, unknown>).id !== "number" ||
      typeof (body as Record<string, unknown>).currentPassword !== "string"
    ) {
      return NextResponse.json({ success: false, error: "Format data tidak sesuai" }, { status: 400 });
    }

    const { id, currentPassword } = body as { id: number; currentPassword: string };
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "ID akun tidak valid" }, { status: 400 });
    }

    const actor = await prisma.adminAccount.findUnique({ where: { id: auth.admin.id } });
    if (!actor || !verifyPassword(currentPassword, actor.passwordHash)) {
      return NextResponse.json({ success: false, error: "Password superadmin salah" }, { status: 401 });
    }

    const account = await prisma.adminAccount.findUnique({
      where: { id },
      select: { id: true, username: true, name: true, passwordEncrypted: true },
    });
    if (!account) {
      return NextResponse.json({ success: false, error: "Akun tidak ditemukan" }, { status: 404 });
    }
    if (!account.passwordEncrypted) {
      return NextResponse.json({ success: false, error: "Password lama belum tersedia. Reset password akun ini terlebih dahulu.", code: "PASSWORD_VAULT_MISSING" }, { status: 409 });
    }

    const password = decryptPassword(account.passwordEncrypted, account.id);
    await logAdminAction({
      actorId: auth.admin.id,
      actorName: auth.admin.name,
      action: "view_password",
      targetId: account.id,
      targetUsername: account.username,
      detail: "password_revealed",
    });

    const response = NextResponse.json({
      success: true,
      data: { username: account.username, name: account.name, password },
    });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Pragma", "no-cache");
    return response;
  } catch (error) {
    console.error("Admin password reveal error:", error);
    return NextResponse.json({ success: false, error: "Gagal menampilkan password" }, { status: 500 });
  }
}
