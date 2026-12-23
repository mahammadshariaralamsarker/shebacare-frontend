"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import { Empty, ErrorBox, Loading, StatCards } from "@/components/ui";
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, apptRes] = await Promise.allSettled([
        api("/api/dashboard/stats"),
        api("/api/appointments/my"),
      ]);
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

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-brand-700 to-emerald-600 p-6 text-white shadow-lg">
        <div>
          <h1 className="text-3xl font-extrabold">My Dashboard</h1>
          <p className="mt-1 text-sm text-emerald-50">Welcome, {user?.name}. Track and pay for your appointments.</p>
        </div>
        <Link href="/" className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-emerald-50">Book New Appointment</Link>
      </div>

      <div className="mt-6"><StatCards stats={stats} /></div>
      {notice && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}

      <h2 className="mt-8 text-lg font-bold text-slate-900">My Appointments</h2>
      <div className="mt-4">
        {loading ? <Loading text="Loading appointments..." />
          : error ? <ErrorBox message={error} onRetry={load} />
          : appointments.length === 0 ? (
            <Empty title="No appointments yet" hint="Find a doctor and book your first slot." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {appointments.map((a) => {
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
    </div>
  );
}

export default function DashboardPage() {
  return <PrivateRoute><PatientDashboard /></PrivateRoute>;
}
