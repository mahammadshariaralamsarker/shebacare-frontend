"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import { formatDate } from "@/components/ui";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";

function Profile() {
  const { user, setUser } = useAuth(); const router = useRouter();
  useEffect(() => { if (user?.role === "DOCTOR") router.replace("/dashboard/doctor?tab=settings"); }, [user, router]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (user) { setName(user.name || ""); setPhone(user.phone || ""); } }, [user]);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(""); setErr("");
    try {
      const res = await api("/api/auth/profile", { method: "PATCH", body: { name: name.trim(), phone: phone.trim() } });
      const updated = unwrap(res)?.user;
      if (updated) setUser({ ...user, ...updated });
      setMsg(unwrap(res)?.message || "Profile updated.");
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  }

  return (
    <AccountShell title="My Profile" subtitle="Update your name and phone number.">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="card space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Phone / WhatsApp</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email (cannot be changed)</label>
            <input className="input bg-slate-50" value={user?.email || ""} disabled />
          </div>
          {msg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
          {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Saving..." : "Save Changes"}</button>
        </form>
        <div className="card space-y-3 text-sm">
          <h2 className="text-base font-bold text-slate-900">Account</h2>
          <p><span className="text-slate-500">Name:</span> <b>{user?.name}</b></p>
          <p><span className="text-slate-500">Email:</span> {user?.email} {user?.emailVerified && <span className="badge bg-emerald-100 text-emerald-800">Verified</span>}</p>
          <p><span className="text-slate-500">Phone:</span> {user?.phone || "Not set"}</p>
          <p><span className="text-slate-500">Role:</span> <span className="badge bg-brand-50 text-brand-700">{user?.role}</span></p>
          <p><span className="text-slate-500">Member since:</span> {formatDate(user?.createdAt)}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/change-password" className="btn-outline btn-sm">Change Password</Link>
            <Link href="/my-appointments" className="btn-outline btn-sm">My Appointments</Link>
            <Link href="/my-payments" className="btn-outline btn-sm">My Payments</Link>
          </div>
        </div>
      </div>
    </AccountShell>
  );
}
export default function Page() { return <Profile />; }
