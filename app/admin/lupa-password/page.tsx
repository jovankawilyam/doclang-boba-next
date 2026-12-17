"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const json = await response.json();
      setMessage(json.message || "Jika akun ditemukan, tautan reset akan dikirim ke email terdaftar.");
    } catch {
      setMessage("Jika akun ditemukan, tautan reset akan dikirim ke email terdaftar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h1 className="text-xl font-bold text-slate-900">Lupa Password</h1>
        <p className="mt-2 text-sm text-slate-500">Masukkan username. Jika akun memiliki email terdaftar, tautan reset akan dikirim ke email tersebut.</p>
        <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username" className="rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600" />
          </label>
          {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
          <button type="submit" disabled={loading} className="rounded-lg bg-[#005FAC] px-4 py-2.5 font-semibold text-white disabled:opacity-50">{loading ? "Mengirim..." : "Kirim Tautan Reset"}</button>
          <Link href="/admin/login" className="text-center text-sm text-slate-500 hover:text-slate-800">Kembali ke login</Link>
        </form>
      </section>
    </main>
  );
}
