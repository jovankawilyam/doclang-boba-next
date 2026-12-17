import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { encryptPassword, isPasswordVaultConfigured } from "@/lib/password-vault";
import { isValidAdminPassword, MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/password-policy";
import { logAdminAction } from "@/lib/admin-audit";

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
    if (!token || !isValidAdminPassword(newPassword)) {
      return NextResponse.json({ success: false, error: `Token tidak valid atau password minimal ${MIN_ADMIN_PASSWORD_LENGTH} karakter` }, { status: 400 });
    }
    if (!isPasswordVaultConfigured()) {
      return NextResponse.json({ success: false, error: "Password vault belum dikonfigurasi" }, { status: 503 });
    }

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { admin: true },
    });
    if (!resetToken || resetToken.expiresAt.getTime() <= Date.now() || !resetToken.admin.isActive) {
      return NextResponse.json({ success: false, error: "Tautan reset tidak valid atau sudah kedaluwarsa" }, { status: 400 });
    }
    if (verifyPassword(newPassword, resetToken.admin.passwordHash)) {
      return NextResponse.json({ success: false, error: "Password baru harus berbeda dari password saat ini" }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.adminAccount.update({
        where: { id: resetToken.adminId },
        data: {
          passwordHash: hashPassword(newPassword),
          passwordEncrypted: encryptPassword(newPassword, resetToken.adminId),
          mustChangePassword: false,
          tempPasswordExpiresAt: null,
          lastLoginAt: null,
        },
      }),
      prisma.adminSession.deleteMany({ where: { adminId: resetToken.adminId } }),
      prisma.passwordResetToken.delete({ where: { id: resetToken.id } }),
    ]);

    await logAdminAction({
      actorName: resetToken.admin.name,
      action: "self_reset_password",
      targetId: resetToken.adminId,
      targetUsername: resetToken.admin.username,
      detail: "reset_link_used",
    });

    return NextResponse.json({ success: true, message: "Password berhasil diubah. Silakan login kembali." });
  } catch (error) {
    console.error("Reset password link error:", error);
    return NextResponse.json({ success: false, error: "Gagal mereset password" }, { status: 500 });
  }
}
