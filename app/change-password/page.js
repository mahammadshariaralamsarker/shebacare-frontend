"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import { api, unwrap } from "@/lib/api";

function ChangePassword() {
  const { user } = useAuth(); const router = useRouter();
  useEffect(() => { if (user?.role === "DOCTOR") router.replace("/dashboard/doctor?tab=settings"); }, [user, router]);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault(); setMsg(""); setErr("");
    if (next.length < 6) { setErr("New password must be at least 6 characters."); return; }
    if (next !== confirm) { setErr("New password and confirm password do not match."); return; }
    if (next === current) { setErr("New password must be different from the current password."); return; }
    setBusy(true);
    try {
      const res = await api("/api/auth/change-password", { method: "POST", body: { currentPassword: current, newPassword: next } });
      setMsg((unwrap(res)?.message || "Password changed successfully.") + " A notice was sent to your email.");
      setCurrent(""); setNext(""); setConfirm("");
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  }
  const type = show ? "text" : "password";

  return (
    <AccountShell title="Change Password" subtitle="Enter your current password, then choose a new one.">
      <form onSubmit={submit} className="card mx-auto max-w-lg space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Current password</label>
          <input type={type} className="input" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">New password (min 6 characters)</label>
          <input type={type} className="input" value={next} onChange={(e) => setNext(e.target.value)} required minLength={6} autoComplete="new-password" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Confirm new password</label>
          <input type={type} className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
        </label>
        {msg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Changing..." : "Change Password"}</button>
        <p className="text-center text-sm text-slate-500">
          Forgot your current password? <Link href="/forgot-password" className="font-semibold text-brand-700">Reset it with email OTP</Link>
        </p>
      </form>
    </AccountShell>
  );
}
export default function Page() { return <ChangePassword />; }
