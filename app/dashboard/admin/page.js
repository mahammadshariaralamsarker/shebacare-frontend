"use client";
import { useCallback, useEffect, useState } from "react";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import DashboardShell from "@/components/DashboardShell";
import { Empty, ErrorBox, Loading, StatCards, StatusBadge, formatDate } from "@/components/ui";
import { api, asList, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const TABS = ["users", "appointments", "payments"];

function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("users");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, u, a, p] = await Promise.allSettled([
        api("/api/admin/stats"),
        api("/api/admin/users"),
        api("/api/admin/appointments"),
        api("/api/admin/payments"),
      ]);
      if (s.status === "fulfilled") setStats(unwrap(s.value));
      if (u.status === "fulfilled") setUsers(asList(u.value)); else throw u.reason;
      if (a.status === "fulfilled") setAppointments(asList(a.value));
      if (p.status === "fulfilled") setPayments(asList(p.value));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function act(id, fn, msg) {
    setBusyId(id);
    setNotice("");
    try {
      await fn();
      setNotice(msg);
      await load();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId(null);
    }
  }

  const isBlocked = (u) => Boolean(u.isBlocked ?? u.blocked);

  const q = query.trim().toLowerCase();
  const match = (x) => !q || JSON.stringify(x).toLowerCase().includes(q);
  const visibleUsers = users.filter(match);
  const visibleAppointments = appointments.filter(match);
  const visiblePayments = payments.filter(match);

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle={`Welcome, ${user?.name || ""}. Manage users, appointments and payments.`}
      search={query} onSearch={setQuery} searchPlaceholder={`Search ${tab}...`}
      nav={[
        { label: "Users", icon: "users", active: tab === "users", badge: users.length, onClick: () => setTab("users") },
        { label: "Appointments", icon: "calendar", active: tab === "appointments", badge: appointments.length, onClick: () => setTab("appointments") },
        { label: "Payments", icon: "card", active: tab === "payments", badge: payments.length, onClick: () => setTab("payments") },
        { label: "Find a Doctor", icon: "search", href: "/" },
      ]}
    >
      <StatCards stats={stats} />
      {notice && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}

      <div className="mt-5">
        {loading ? <Loading text="Loading admin data..." />
          : error ? <ErrorBox message={error} onRetry={load} />
          : tab === "users" ? (
            visibleUsers.length === 0 ? <Empty title={q ? "No matching users" : "No users found"} /> : (
              <div className="card overflow-x-auto rounded-2xl !p-0 shadow-md">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-brand-50 text-brand-800">
                    <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr>
                  </thead>
                  <tbody>
                    {visibleUsers.map((u) => (
                      <tr key={u.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium">{u.name}</td>
                        <td className="px-4 py-3 text-slate-500">{u.email}</td>
                        <td className="px-4 py-3">
                          <select className="input !w-auto !py-1.5" value={u.role} disabled={busyId === u.id || u.id === user?.id}
                            onChange={(e) => act(u.id, () => api(`/api/admin/users/${u.id}/role`, { method: "PATCH", body: { role: e.target.value } }), `${u.name} is now ${e.target.value}.`)}>
                            <option value="PATIENT">PATIENT</option>
                            <option value="DOCTOR">DOCTOR</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {isBlocked(u)
                            ? <span className="badge bg-red-100 text-red-700">BLOCKED</span>
                            : <span className="badge bg-emerald-100 text-emerald-800">ACTIVE</span>}
                        </td>
                        <td className="px-4 py-3">
                          <button className={isBlocked(u) ? "btn btn-sm" : "btn-danger btn-sm"}
                            disabled={busyId === u.id || u.id === user?.id}
                            onClick={() => act(u.id, () => api(`/api/admin/users/${u.id}/block`, { method: "PATCH", body: { isBlocked: !isBlocked(u) } }),
                              isBlocked(u) ? `${u.name} unblocked.` : `${u.name} blocked.`)}>
                            {isBlocked(u) ? "Unblock" : "Block"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : tab === "appointments" ? (
            visibleAppointments.length === 0 ? <Empty title={q ? "No matching appointments" : "No appointments yet"} /> : (
              <div className="grid gap-4 md:grid-cols-2">
                {visibleAppointments.map((a) => <AppointmentCard key={a.id} appt={a} showPatient />)}
              </div>
            )
          ) : (
            visiblePayments.length === 0 ? <Empty title={q ? "No matching payments" : "No payments yet"} hint="Completed Stripe payments will appear here." /> : (
              <div className="card overflow-x-auto rounded-2xl !p-0 shadow-md">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-brand-50 text-brand-800">
                    <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr>
                  </thead>
                  <tbody>
                    {visiblePayments.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3">{formatDate(p.createdAt || p.date)}</td>
                        <td className="px-4 py-3">{p.patient?.name || p.appointment?.patient?.name || p.user?.name || "-"}</td>
                        <td className="px-4 py-3">{p.doctor?.user?.name || p.appointment?.doctor?.user?.name || "-"}</td>
                        <td className="px-4 py-3 font-semibold">৳{p.amount ?? "-"}</td>
                        <td className="px-4 py-3"><StatusBadge value={p.status || p.paymentStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
      </div>
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return <PrivateRoute roles={["ADMIN"]}><AdminDashboard /></PrivateRoute>;
}
