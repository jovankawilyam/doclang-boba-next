"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff, X } from "lucide-react";

export function PasswordRevealModal({
  account,
  loading,
  onReveal,
  onClose,
}: {
  account: { username: string; name: string };
  loading: boolean;
  onReveal: (currentPassword: string) => Promise<string>;
  onClose: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function handleReveal() {
    setError("");
    try {
      setPassword(await onReveal(currentPassword));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal menampilkan password");
    }
  }

  function handleCopy() {
    if (!password) return;
    navigator.clipboard.writeText(password).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }).catch(() => setCopied(false));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "var(--admin-overlay)" }}>
      <div role="dialog" aria-modal="true" aria-labelledby="password-reveal-title" className="relative w-full max-w-md rounded-2xl border p-6 shadow-2xl" style={{ borderColor: "var(--admin-border)", backgroundColor: "var(--admin-bg-card)" }}>
        <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 rounded-lg p-1" style={{ color: "var(--admin-text-secondary)" }}>
          <X className="h-5 w-5" />
        </button>
        <h2 id="password-reveal-title" className="text-base font-bold" style={{ color: "var(--admin-text-primary)" }}>Lihat Password</h2>
        <p className="mt-1 text-xs" style={{ color: "var(--admin-text-secondary)" }}>Akun: {account.name} ({account.username})</p>
        {!password ? (
          <form onSubmit={(event) => { event.preventDefault(); void handleReveal(); }} className="mt-5 grid gap-3">
            <label className="grid gap-1.5 text-xs font-semibold" style={{ color: "var(--admin-text-secondary)" }}>
              Password superadmin
              <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoFocus autoComplete="current-password" required className="rounded-lg border px-3 py-2.5 text-sm font-normal outline-none" style={{ borderColor: "var(--admin-border-input)", backgroundColor: "var(--admin-bg)", color: "var(--admin-text-body)" }} />
            </label>
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
            <button type="submit" disabled={loading || !currentPassword} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50" style={{ backgroundColor: "var(--admin-text-primary)" }}>
              {loading ? "Memverifikasi..." : "Tampilkan Password"}
            </button>
          </form>
        ) : (
          <div className="mt-5 grid gap-3">
            <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5" style={{ borderColor: "var(--admin-border-input)", backgroundColor: "var(--admin-bg)" }}>
              <span className="font-mono text-base font-bold tracking-wider" style={{ color: "var(--admin-text-body)" }}>{showPassword ? password : "••••••••••••"}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} className="rounded p-1" style={{ color: "var(--admin-text-secondary)" }}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button type="button" onClick={handleCopy} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-white" style={{ backgroundColor: "var(--admin-text-primary)" }}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Tersalin" : "Salin"}
                </button>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-800">Password ini bersifat rahasia. Jangan kirim melalui chat terbuka atau mencatatnya di log.</p>
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--admin-text-primary)" }}>Selesai</button>
          </div>
        )}
      </div>
    </div>
  );
}
