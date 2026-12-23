"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import DashboardShell from "@/components/DashboardShell";
import { Empty, ErrorBox, Loading, StatCards, StatusBadge, formatDate, formatMoney } from "@/components/ui";
import { api, asList, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";

function PatientDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [section, setSection] = useState("overview");
  const [myPayments, setMyPayments] = useState({ summary: {}, transactions: [] });
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, apptRes, payRes] = await Promise.allSettled([
        api("/api/dashboard/stats"),
        api("/api/appointments/my"),
        api("/api/payments/my"),
      ]);
      if (payRes.status === "fulfilled") {
        const d = unwrap(payRes.value) || {};
        setMyPayments({
          summary: d.summary || {},
          transactions: Array.isArray(d.transactions) ? d.transactions : asList(payRes.value),
        });
      }
      if (apptRes.status === "rejected") throw apptRes.reason;
      const list = asList(apptRes.value);
      setAppointments(list);
      if (statsRes.status === "fulfilled") {
        setStats(unwrap(statsRes.value));
      } else {
        // Fallback: derive simple counts from the list we already have.
        setStats({
          totalAppointments: list.length,
          upcoming: list.filter((a) => ["PENDING", "APPROVED"].includes(String(a.status).toUpperCase())).length,
          completed: list.filter((a) => String(a.status).toUpperCase() === "COMPLETED").length,
          paid: list.filter((a) => String(a.paymentStatus).toUpperCase() === "PAID").length,
        });
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function act(id, fn, doneMsg) {
    setBusyId(id);
    setNotice("");
    try {
      await fn();
      if (doneMsg) setNotice(doneMsg);
      await load();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function pay(appt) {
    setBusyId(appt.id);
    setNotice("");
    try {
      const res = await api("/api/payments/checkout", { method: "POST", body: { appointmentId: appt.id } });
      const url = unwrap(res)?.url || res?.url;
      if (!url) throw new Error("Payment link was not returned by the server.");
      window.location.href = url; // hand over to Stripe Checkout
    } catch (e) {
      setNotice(e.message);
      setBusyId(null);
    }
  }

  const paidTx = myPayments.transactions.filter((t) => String(t.paymentStatus || t.status).toUpperCase() === "PAID");
  const totalPaid = myPayments.summary.totalPaid ?? myPayments.summary.totalIncome ?? myPayments.summary.totalAmount
    ?? paidTx.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalDiscount = myPayments.summary.totalDiscount
    ?? myPayments.transactions.reduce((sum, t) => sum + (Number(t.discount) || 0), 0);

  const q = query.trim().toLowerCase();
  const visible = q ? appointments.filter((a) => JSON.stringify(a).toLowerCase().includes(q)) : appointments;
  const go = (id) => { setSection(id); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <DashboardShell
      title="My Dashboard"
      subtitle={`Welcome, ${user?.name || ""}. Track and pay for your appointments.`}
      search={query} onSearch={setQuery} searchPlaceholder="Search appointments..."
      action={<Link href="/" className="btn !rounded-full">Book New Appointment</Link>}
      nav={[
        { label: "Overview", icon: "overview", active: section === "overview", onClick: () => go("overview") },
        { label: "My Appointments", icon: "calendar", active: section === "appointments", badge: appointments.length, onClick: () => go("appointments") },
        { label: "Payment History", icon: "card", active: section === "payments", badge: myPayments.transactions.length || undefined, onClick: () => go("payments") },
        { label: "Book Appointment", icon: "plus", href: "/" },
        { label: "Find a Doctor", icon: "search", href: "/" },
      ]}
    >
      <section id="overview" className="scroll-mt-24">
        <StatCards stats={stats} />
      </section>
      {notice && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}

      <section id="appointments" className="scroll-mt-24"><h2 className="mt-8 text-lg font-bold text-slate-900">My Appointments</h2>
      <div className="mt-4">
        {loading ? <Loading text="Loading appointments..." />
          : error ? <ErrorBox message={error} onRetry={load} />
          : visible.length === 0 ? (
            <Empty title={q ? "No matching appointments" : "No appointments yet"} hint={q ? "Try a different search." : "Find a doctor and book your first slot."} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map((a) => {
                const status = String(a.status || "").toUpperCase();
                const paid = String(a.paymentStatus || "").toUpperCase() === "PAID";
                const active = !["CANCELLED", "COMPLETED"].includes(status);
                return (
                  <AppointmentCard key={a.id} appt={a} actions={(
                    <>
                      {!paid && active && (
                        <button className="btn btn-sm" disabled={busyId === a.id} onClick={() => pay(a)}>
                          {busyId === a.id ? "Opening payment..." : "Pay Now"}
                        </button>
                      )}
                      {active && (
                        <button className="btn-outline btn-sm" disabled={busyId === a.id}
                          onClick={() => act(a.id, () => api(`/api/appointments/${a.id}/status`, { method: "PATCH", body: { status: "CANCELLED" } }), "Appointment cancelled.")}>
                          Cancel
                        </button>
                      )}
                      <button className="btn-danger btn-sm" disabled={busyId === a.id}
                        onClick={() => { if (confirm("Delete this appointment permanently?")) act(a.id, () => api(`/api/appointments/${a.id}`, { method: "DELETE" }), "Appointment deleted."); }}>
                        Delete
                      </button>
                    </>
                  )} />
                );
              })}
            </div>
          )}
      </div>
      </section>

      <section id="payments" className="scroll-mt-24">
        <h2 className="mt-10 text-lg font-bold text-slate-900">Payment History</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{formatMoney(totalPaid)}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Total Paid</p></div>
          <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{formatMoney(totalDiscount)}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Total Discount Saved</p></div>
          <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{paidTx.length}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Paid Appointments</p></div>
        </div>
        <div className="card mt-4 overflow-x-auto !p-0">
          {myPayments.transactions.length === 0
            ? <p className="px-4 py-10 text-center text-sm text-slate-500">No payments yet. When you pay for an appointment, it will appear here.</p>
            : (
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-brand-50 text-brand-800"><tr>
                  <th className="px-4 py-3">Date</th><th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Discount / Promo</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Refund</th>
                </tr></thead>
                <tbody>
                  {myPayments.transactions.map((t) => (
                    <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3">{formatDate(t.paidAt || t.date || t.createdAt)}</td>
                      <td className="px-4 py-3">{t.doctor?.user?.name || t.doctor?.name || "-"}</td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(t.amount ?? 0)}</td>
                      <td className="px-4 py-3">{t.discount ? `−${formatMoney(t.discount)}` : "-"}{t.promoCode && <span className="badge ml-1 bg-brand-50 text-brand-700">{t.promoCode}</span>}</td>
                      <td className="px-4 py-3">{t.paymentMethod || "-"}</td>
                      <td className="px-4 py-3"><StatusBadge value={t.paymentStatus || t.status} /></td>
                      <td className="px-4 py-3">{t.refundStatus && String(t.refundStatus).toUpperCase() !== "NONE" ? <StatusBadge value={t.refundStatus} /> : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      </section>
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return <PrivateRoute><PatientDashboard /></PrivateRoute>;
}
