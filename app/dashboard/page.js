"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import DashboardShell from "@/components/DashboardShell";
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
  const [section, setSection] = useState("overview");
  const [query, setQuery] = useState("");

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
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return <PrivateRoute><PatientDashboard /></PrivateRoute>;
}
