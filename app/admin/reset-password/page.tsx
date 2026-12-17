"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { isValidAdminPassword, MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/password-policy";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!token) return setError("Tautan reset tidak valid.");
    if (!isValidAdminPassword(newPassword)) return setError(`Password minimal ${MIN_ADMIN_PASSWORD_LENGTH} karakter.`);
    if (newPassword !== confirmPassword) return setError("Konfirmasi password tidak cocok.");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const json = await response.json();
      if (!json.success) throw new Error(json.error || "Gagal mereset password");
      setMessage(json.message || "Password berhasil diubah.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal mereset password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h1 className="text-xl font-bold text-slate-900">Buat Password Baru</h1>
        <p className="mt-2 text-sm text-slate-500">Gunakan minimal {MIN_ADMIN_PASSWORD_LENGTH} karakter.</p>
        <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Password baru
            <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required autoComplete="new-password" className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Konfirmasi password
            <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required autoComplete="new-password" className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
          <button type="submit" disabled={loading || Boolean(message)} className="rounded-lg bg-[#005FAC] px-4 py-2.5 font-semibold text-white disabled:opacity-50">{loading ? "Menyimpan..." : "Simpan Password"}</button>
          <Link href="/admin/login" className="text-center text-sm text-slate-500 hover:text-slate-800">Kembali ke login</Link>
        </form>
      </section>
    </main>
  );
}
