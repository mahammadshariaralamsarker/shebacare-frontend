"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import { ConfirmModal } from "@/components/Modal";
import AppointmentCard from "@/components/AppointmentCard";
import { Empty, ErrorBox, Loading, formatMoney } from "@/components/ui";
import { OverviewCards } from "@/components/Overview";
import { api, asList, unwrap } from "@/lib/api";

const FILTERS = ["ALL", "PENDING", "APPROVED", "COMPLETED", "CANCELLED"];

function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await api("/api/appointments/my");
      setAppointments(asList(res));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(id, fn, doneMsg) {
    setBusyId(id); setNotice("");
    try { await fn(); if (doneMsg) setNotice(doneMsg); await load(); }
    catch (e) { setNotice(e.message); }
    finally { setBusyId(null); }
  }
  async function pay(appt) {
    setBusyId(appt.id); setNotice("");
    try {
      const res = await api("/api/payments/checkout", { method: "POST", body: { appointmentId: appt.id } });
      const url = unwrap(res)?.url || res?.url;
      if (!url) throw new Error("Payment link was not returned by the server.");
      window.location.href = url;
    } catch (e) { setNotice(e.message); setBusyId(null); }
  }

  const statusOf = (a) => String(a?.status || "").toUpperCase();
  const q = query.trim().toLowerCase();
  const visible = appointments.filter((a) =>
    (filter === "ALL" || statusOf(a) === filter || (filter === "APPROVED" && statusOf(a) === "PAID")) &&
    (!q || JSON.stringify(a).toLowerCase().includes(q)));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = appointments.filter((a) =>
    ["PENDING", "PAID", "APPROVED", "CONFIRMED"].includes(statusOf(a)) &&
    (!a.date || new Date(a.date) >= today)).length;
  const unpaid = appointments.filter((a) => String(a.paymentStatus).toUpperCase() !== "PAID" && !["CANCELLED", "COMPLETED"].includes(statusOf(a)));

  return (
    <AccountShell title="My Appointments" subtitle="Your bookings, payment and status — all in one place.">
      {notice && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}
      {loading ? <Loading text="Loading appointments..." />
        : error ? <ErrorBox message={error} onRetry={load} />
        : (
          <>
            <h2 className="mb-3 text-lg font-bold text-slate-900">Overview</h2>
            <OverviewCards items={[
              { label: "Total Appointments", value: appointments.length },
              { label: "Upcoming", value: upcoming, hint: "Pending / confirmed" },
              { label: "Completed", value: appointments.filter((a) => statusOf(a) === "COMPLETED").length },
              { label: "Unpaid", value: unpaid.length, hint: unpaid.length ? formatMoney(unpaid.reduce((s, a) => s + (Number(a.amount ?? a.doctor?.fee) || 0), 0)) + " due" : "Nothing due" },
            ]} />
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {FILTERS.map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${filter === f ? "bg-brand-600 text-white" : "border border-slate-300 bg-white text-slate-600"}`}>
                  {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
                </button>
              ))}
              <input className="input w-full sm:ml-auto sm:w-auto sm:max-w-xs" placeholder="Search doctor, status..." value={query} onChange={(e) => setQuery(e.target.value)} />
              <Link href="/doctors" className="btn btn-sm">Book New Appointment</Link>
            </div>
            <div className="mt-4">
              {visible.length === 0
                ? <Empty title="No appointments found" hint="Find a doctor and book your first slot." />
                : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {visible.map((a) => {
                      const status = statusOf(a);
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
                                onClick={() => setConfirmAction({ title: "Cancel Appointment", message: "Cancel this appointment? The doctor will be notified.", label: "Cancel Appointment", run: () => { setConfirmAction(null); act(a.id, () => api(`/api/appointments/${a.id}/status`, { method: "PATCH", body: { status: "CANCELLED" } }), "Appointment cancelled."); } })}>
                                Cancel Appointment
                              </button>
                            )}
                            <button className="btn-danger btn-sm" disabled={busyId === a.id}
                              onClick={() => setConfirmAction({ title: "Delete Appointment", message: "Delete this appointment permanently? This cannot be undone.", label: "Delete Appointment", run: () => { setConfirmAction(null); act(a.id, () => api(`/api/appointments/${a.id}`, { method: "DELETE" }), "Appointment deleted."); } })}>
                              Delete Appointment
                            </button>
                          </>
                        )} />
                      );
                    })}
                  </div>
                )}
            </div>
          </>
        )}
          <ConfirmModal open={!!confirmAction} onClose={() => setConfirmAction(null)}
        title={confirmAction?.title} message={confirmAction?.message}
        confirmLabel={confirmAction?.label} onConfirm={() => confirmAction?.run()} />
    </AccountShell>
  );
}
export default function Page() { return <MyAppointments />; }
