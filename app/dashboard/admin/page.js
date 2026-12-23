"use client";
import { useCallback, useEffect, useState } from "react";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import DashboardShell from "@/components/DashboardShell";
import { Modal, ConfirmModal } from "@/components/Modal";
import { Empty, ErrorBox, Loading, StatusBadge, formatDate, formatMoney } from "@/components/ui";
import { BarChart, OverviewCards, QuickActions, RecentAppointments } from "@/components/Overview";
import { api, asList, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const REFUND_OPTIONS = ["NONE", "REQUESTED", "PROCESSING", "REFUNDED", "REJECTED"];
const EMPTY_OFFER = { title: "", description: "", code: "", discountPercent: "", expiresAt: "", isActive: true };
const EMPTY_NOTICE = { title: "", body: "", isActive: true };

function SummaryCards({ items }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {items.map(([label, value, hint]) => (
        <div key={label} className="card !p-4">
          <p className="text-2xl font-bold text-brand-700">{value}</p>
          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
      ))}
    </div>
  );
}

// Follow-up mail template for one appointment.
function followUpTemplate(kind, a) {
  const patient = a.patientName || a.patient?.name || "Patient";
  const doctor = a.doctor?.user?.name || a.doctor?.name || "your doctor";
  const when = `${formatDate(a.date)}${a.timeSlot ? `, ${a.timeSlot}` : ""}`;
  const amount = a.amount != null ? formatMoney(a.amount) : a.doctor?.fee != null ? formatMoney(a.doctor.fee) : "";
  const lines = {
    upcoming: [
      `ShebaCare: Tomorrow's appointment reminder`,
      `Hello ${patient},\nThis is a reminder from ShebaCare: your appointment with ${doctor} is tomorrow (${when}). Please arrive a little early and bring your previous reports/prescriptions if you have any.\n\nThank you,\nShebaCare Team`,
    ],
    unpaid: [
      `ShebaCare: Payment pending for your appointment`,
      `Hello ${patient},\nYour appointment with ${doctor} on ${when} is booked, but the payment${amount ? ` (${amount})` : ""} is still pending. Please log in to ShebaCare and complete the payment from your dashboard so your slot stays confirmed.\n\nThank you,\nShebaCare Team`,
    ],
    completed: [
      `ShebaCare: How are you feeling now?`,
      `Hello ${patient},\nWe hope your visit with ${doctor} on ${when} went well. How are you feeling now? If you need a follow-up visit or have any question, just reply to this email or book again from ShebaCare.\n\nTake care,\nShebaCare Team`,
    ],
  };
  const [subject, body] = lines[kind] || lines.completed;
  return { subject, body };
}

function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [ledger, setLedger] = useState({ summary: {}, perDoctor: [], transactions: [] });
  const [doctors, setDoctors] = useState([]);
  const [offers, setOffers] = useState([]);
  const [notices, setNotices] = useState([]);
  const [followups, setFollowups] = useState({ upcomingTomorrow: [], unpaid: [], completedFollowUp: [] });
  const [newsletter, setNewsletter] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [payFilter, setPayFilter] = useState("");
  const [refundFilter, setRefundFilter] = useState("");
  const [offerForm, setOfferForm] = useState(EMPTY_OFFER);
  const [editingOffer, setEditingOffer] = useState(null);
  const [noticeForm, setNoticeForm] = useState(EMPTY_NOTICE);
  const [editingNotice, setEditingNotice] = useState(null);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [doctorForm, setDoctorForm] = useState({ specialty: "", bio: "", fee: "", experience: "", location: "", availableDays: "" });
  const [doctorSpecialty, setDoctorSpecialty] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [offerModal, setOfferModal] = useState(false);
  const [noticeModal, setNoticeModal] = useState(false);
  const [userEdit, setUserEdit] = useState(null); // {user, role}
  const [apptEdit, setApptEdit] = useState(null); // {appt, status}

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const calls = [
      ["stats", "/api/admin/stats"], ["users", "/api/admin/users"],
      ["appointments", "/api/admin/appointments"], ["payments", "/api/admin/payments"],
      ["ledger", "/api/admin/ledger"], ["doctors", "/api/admin/doctors"],
      ["offers", "/api/admin/offers"], ["notices", "/api/admin/notices"],
      ["followups", "/api/admin/followups"], ["newsletter", "/api/admin/newsletter"],
      ["contact messages", "/api/admin/contact-messages"],
    ];
    const results = await Promise.allSettled(calls.map(([, path]) => api(path)));
    const failed = [];
    results.forEach((r, i) => {
      const key = calls[i][0];
      if (r.status === "rejected") { failed.push(key); return; }
      const data = unwrap(r.value);
      if (key === "stats") setStats(data);
      else if (key === "users") setUsers(asList(r.value));
      else if (key === "appointments") setAppointments(asList(r.value));
      else if (key === "payments") setPayments(asList(r.value));
      else if (key === "ledger") setLedger({
        summary: data?.summary || {},
        perDoctor: Array.isArray(data?.perDoctor) ? data.perDoctor : [],
        transactions: Array.isArray(data?.transactions) ? data.transactions : [],
      });
      else if (key === "doctors") setDoctors(asList(r.value));
      else if (key === "offers") setOffers(asList(r.value));
      else if (key === "notices") setNotices(asList(r.value));
      else if (key === "followups") setFollowups({
        upcomingTomorrow: data?.upcomingTomorrow || [],
        unpaid: data?.unpaid || [],
        completedFollowUp: data?.completedFollowUp || [],
      });
      else if (key === "newsletter") setNewsletter(asList(r.value));
      else if (key === "contact messages") setContactMessages(asList(r.value));
    });
    // Only a total failure (e.g. backend down / not admin) blocks the page;
    // individual missing sections just show their empty state.
    if (failed.length === calls.length) setError("Could not load admin data. Is the backend running?");
    else if (failed.length) setNotice((n) => n || `Some sections could not load yet: ${failed.join(", ")}.`);
    setLoading(false);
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

  // ---- Overview numbers (stats endpoint first, derived fallbacks after) ----
  const s = stats || {};
  const ls = ledger.summary || {};
  const paidPayments = payments.filter((p) => String(p.status || p.paymentStatus).toUpperCase() === "PAID");
  const revenue = s.totalRevenue ?? s.revenue ?? ls.totalIncome
    ?? paidPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const byStatus = (() => {
    const raw = s.byStatus || s.appointmentsByStatus || s.statusCounts;
    if (raw && typeof raw === "object" && !Array.isArray(raw)) return Object.entries(raw);
    const counts = {};
    appointments.forEach((a) => { const k = String(a.status || "UNKNOWN").toUpperCase(); counts[k] = (counts[k] || 0) + 1; });
    return Object.entries(counts);
  })();
  // ---- Extra overview numbers (ledger / offers / follow-ups / inbox) ----
  const activeOffers = offers.filter((o) => o.isActive).length;
  const followUpsPending = followups.upcomingTomorrow.length + followups.unpaid.length + followups.completedFollowUp.length;
  const inboxTotal = newsletter.length + contactMessages.length;
  const perDoctorRows = [...ledger.perDoctor]
    .sort((a, b) => (Number(b.earnings) || 0) - (Number(a.earnings) || 0))
    .slice(0, 6)
    .map((d) => ({ label: d.name || "Doctor", value: Number(d.earnings) || 0, display: formatMoney(d.earnings ?? 0) }));
  const withPatientTitle = (a) => ({ ...a, title: a.patientName || a.patient?.name || "Patient" });
  const recentAppointments = [...appointments]
    .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0))
    .slice(0, 6).map(withPatientTitle);
  const tomorrowList = followups.upcomingTomorrow.slice(0, 6).map(withPatientTitle);

  // ---- Ledger filtering ----
  const transactions = ledger.transactions.filter((t) =>
    match(t)
    && (!payFilter || String(t.paymentStatus || "").toUpperCase() === payFilter)
    && (!refundFilter || String(t.refundStatus || "NONE").toUpperCase() === refundFilter));

  // ---- Doctors table (inside admin panel) ----
  const doctorSpecialties = [...new Set(doctors.map((d) => d.specialty).filter(Boolean))].sort();
  const visibleDoctors = doctors.filter(match)
    .filter((d) => !doctorSpecialty || d.specialty === doctorSpecialty);
  function startEditDoctor(d) {
    setEditingDoctor(d.id);
    setDoctorForm({
      specialty: d.specialty || "", bio: d.bio || "", fee: d.fee ?? "",
      experience: d.experience ?? "", location: d.location || "",
      availableDays: Array.isArray(d.availableDays) ? d.availableDays.join(", ") : (d.availableDays || ""),
    });
  }
  async function saveDoctor(e) {
    e.preventDefault();
    if (!doctorForm.specialty.trim()) return setNotice("Specialty is required.");
    if (!doctorForm.fee || Number(doctorForm.fee) <= 0) return setNotice("Fee must be a positive number.");
    setSaving(true);
    try {
      await api(`/api/doctors/${editingDoctor}`, { method: "PATCH", body: {
        specialty: doctorForm.specialty.trim(), bio: doctorForm.bio.trim(),
        fee: Number(doctorForm.fee), experience: Number(doctorForm.experience) || 0,
        location: doctorForm.location.trim(), availableDays: doctorForm.availableDays.trim(),
      } });
      setNotice("Doctor profile updated.");
      setEditingDoctor(null);
      await load();
    } catch (err) { setNotice(err.message); } finally { setSaving(false); }
  }

  // ---- Offers / Notices CRUD ----
  async function saveOffer(e) {
    e.preventDefault();
    setNotice("");
    if (!offerForm.title.trim() || !offerForm.code.trim()) return setNotice("Offer title and code are required.");
    const pct = Number(offerForm.discountPercent);
    if (!pct || pct <= 0 || pct > 100) return setNotice("Discount percent must be between 1 and 100.");
    const body = {
      title: offerForm.title.trim(),
      description: offerForm.description.trim(),
      code: offerForm.code.trim().toUpperCase(),
      discountPercent: pct,
      expiresAt: offerForm.expiresAt || null,
      isActive: Boolean(offerForm.isActive),
    };
    setSaving(true);
    try {
      if (editingOffer) await api(`/api/admin/offers/${editingOffer}`, { method: "PATCH", body });
      else await api("/api/admin/offers", { method: "POST", body });
      setNotice(editingOffer ? "Offer updated." : "Offer created.");
      setOfferForm(EMPTY_OFFER); setEditingOffer(null); setOfferModal(false);
      await load();
    } catch (err) { setNotice(err.message); } finally { setSaving(false); }
  }

  async function saveNotice(e) {
    e.preventDefault();
    setNotice("");
    if (!noticeForm.title.trim() || !noticeForm.body.trim()) return setNotice("Notice title and body are required.");
    const body = { title: noticeForm.title.trim(), body: noticeForm.body.trim(), isActive: Boolean(noticeForm.isActive) };
    setSaving(true);
    try {
      if (editingNotice) await api(`/api/admin/notices/${editingNotice}`, { method: "PATCH", body });
      else await api("/api/admin/notices", { method: "POST", body });
      setNotice(editingNotice ? "Notice updated." : "Notice published.");
      setNoticeForm(EMPTY_NOTICE); setEditingNotice(null); setNoticeModal(false);
      await load();
    } catch (err) { setNotice(err.message); } finally { setSaving(false); }
  }

  async function copyTemplate(kind, a) {
    const { subject, body } = followUpTemplate(kind, a);
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setNotice("Mail template copied. Paste it into your mail app.");
    } catch {
      setNotice("Copy failed — use the Send Email button instead.");
    }
  }

  const nav = [
    { label: "Overview", icon: "overview", active: tab === "overview", onClick: () => setTab("overview") },
    { label: "Payments Ledger", icon: "ledger", active: tab === "ledger", badge: ledger.transactions.length || undefined, onClick: () => setTab("ledger") },
    { label: "Users", icon: "users", active: tab === "users", badge: users.length, onClick: () => setTab("users") },
    { label: "Doctors", icon: "profile", active: tab === "doctors", badge: doctors.length, onClick: () => setTab("doctors") },
    { label: "Offers", icon: "tag", active: tab === "offers", badge: offers.length, onClick: () => setTab("offers") },
    { label: "Notices", icon: "bell", active: tab === "notices", badge: notices.length, onClick: () => setTab("notices") },
    { label: "Mail Follow-up", icon: "mail", active: tab === "followup", badge: (followups.upcomingTomorrow.length + followups.unpaid.length + followups.completedFollowUp.length) || undefined, onClick: () => setTab("followup") },
    { label: "Appointments", icon: "calendar", active: tab === "appointments", badge: appointments.length, onClick: () => setTab("appointments") },
    { label: "Payments", icon: "card", active: tab === "payments", badge: payments.length, onClick: () => setTab("payments") },
    { label: "Inbox", icon: "inbox", active: tab === "inbox", badge: (newsletter.length + contactMessages.length) || undefined, onClick: () => setTab("inbox") },
  ];

  const followUpSection = (kind, title, hint, list) => (
    <section key={kind} className="mt-8 first:mt-0">
      <h3 className="text-base font-bold text-slate-900">{title} <span className="badge bg-brand-50 text-brand-700">{list.length}</span></h3>
      <p className="mt-0.5 text-sm text-slate-500">{hint}</p>
      <div className="mt-3 space-y-3">
        {list.length === 0 ? <Empty title="Nothing here" hint="No appointments in this list right now." />
          : list.filter(match).map((a) => {
            const { subject, body } = followUpTemplate(kind, a);
            const email = a.patient?.email || a.email || "";
            const phone = a.phone || a.patient?.phone || "";
            const wa = phone.replace(/[^0-9]/g, "");
            return (
              <article key={a.id} className="card !p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{a.patientName || a.patient?.name || "Patient"}</p>
                    <p className="text-sm text-slate-500">
                      {a.doctor?.user?.name || a.doctor?.name || "Doctor"} · {formatDate(a.date)} {a.timeSlot || ""}
                      {a.amount != null && <> · {formatMoney(a.amount)}</>}
                    </p>
                    <p className="text-sm text-slate-500">{email || "No email on file"}{phone && <> · {phone}</>}</p>
                  </div>
                  <div className="flex gap-1.5"><StatusBadge value={String(a.status||"").toUpperCase()==="PAID"?"CONFIRMED":a.status} />{String(a.paymentStatus||"").toUpperCase()!==String(a.status||"").toUpperCase()&&<StatusBadge value={a.paymentStatus} />}{String(a.status||"").toUpperCase()==="PAID"&&<StatusBadge value="PAID" />}</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {email && (
                    <a className="btn btn-sm" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>
                      Send Email
                    </a>
                  )}
                  <button className="btn-outline btn-sm" onClick={() => copyTemplate(kind, a)}>Copy Email Template</button>
                  {wa && <a className="btn-outline btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(body)}`}>Send WhatsApp Message</a>}
                  {phone && <a className="btn-outline btn-sm" href={`tel:${phone}`}>Call {phone}</a>}
                </div>
              </article>
            );
          })}
      </div>
    </section>
  );

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle={`Welcome, ${user?.name || ""}. Platform, payments ledger, offers, notices and follow-ups.`}
      search={query} onSearch={setQuery} searchPlaceholder={`Search ${tab}...`}
      nav={nav}
    >
      {notice && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}

      {loading ? <Loading text="Loading admin data..." />
        : error ? <ErrorBox message={error} onRetry={load} />
        : tab === "overview" ? (
          <div className="space-y-6">
            <SummaryCards items={[
              ["Total Users", s.totalUsers ?? s.users ?? users.length],
              ["Doctors", s.totalDoctors ?? s.doctors ?? doctors.length],
              ["Appointments", s.totalAppointments ?? s.appointments ?? appointments.length],
              ["Revenue (Paid)", formatMoney(revenue)],
              ["Pending Amount", formatMoney(ls.pendingAmount ?? 0)],
            ]} />
            <OverviewCards items={[
              { label: "Today's Income", value: formatMoney(ls.todayIncome ?? 0) },
              { label: "This Month Income", value: formatMoney(ls.monthIncome ?? 0) },
              { label: "Pending Amount", value: formatMoney(ls.pendingAmount ?? 0), hint: `${ls.unpaidCount ?? 0} unpaid booking${(ls.unpaidCount ?? 0) === 1 ? "" : "s"}` },
              { label: "Active Offers", value: activeOffers, hint: `${offers.length} offer${offers.length === 1 ? "" : "s"} total` },
              { label: "Follow-ups Pending", value: followUpsPending, hint: `${followups.upcomingTomorrow.length} tomorrow · ${followups.unpaid.length} unpaid` },
              { label: "Inbox", value: inboxTotal, hint: `${contactMessages.length} messages · ${newsletter.length} subscribers` },
            ]} />
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
              <BarChart title="Appointments by Status"
                rows={byStatus.map(([status, count]) => ({ label: status, value: Number(count) || 0, display: count }))}
                emptyText="No appointment data yet." />
              <BarChart title="Per-Doctor Earnings (Top 6)" rows={perDoctorRows}
                emptyText="No doctor earnings yet." />
            </div>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
              <RecentAppointments title="Recent Appointments" items={recentAppointments}
                emptyText="No appointments yet."
                renderMeta={(a) => a.doctor?.user?.name || a.doctor?.name || "Doctor"} />
              <RecentAppointments title="Upcoming Tomorrow" items={tomorrowList}
                emptyText="No appointments scheduled for tomorrow."
                renderMeta={(a) => a.doctor?.user?.name || a.doctor?.name || "Doctor"} />
            </div>
            <QuickActions title="Quick Links" items={[
              { label: "Payments Ledger", onClick: () => setTab("ledger") },
              { label: "Manage Offers", onClick: () => setTab("offers") },
              { label: "Manage Notices", onClick: () => setTab("notices") },
              { label: "Mail Follow-up", onClick: () => setTab("followup") },
              { label: "Feature / Approve Doctors", onClick: () => setTab("doctors") },
              { label: "Inbox", onClick: () => setTab("inbox") },
            ]} />
          </div>
        ) : tab === "ledger" ? (
          <div className="space-y-6">
            <SummaryCards items={[
              ["Total Income", formatMoney(ls.totalIncome ?? 0), `${ls.totalTransactions ?? ledger.transactions.length} transactions`],
              ["Today's Income", formatMoney(ls.todayIncome ?? 0)],
              ["This Month", formatMoney(ls.monthIncome ?? 0)],
              ["Refunded", formatMoney(ls.refundedAmount ?? 0)],
              ["Pending / Unpaid", formatMoney(ls.pendingAmount ?? 0), `${ls.paidCount ?? 0} paid · ${ls.unpaidCount ?? 0} unpaid`],
            ]} />

            <section className="card overflow-x-auto !p-0">
              <h3 className="px-4 pt-4 font-bold text-slate-900">Per-Doctor Earnings</h3>
              {ledger.perDoctor.length === 0 ? <p className="px-4 py-6 text-sm text-slate-500">No doctor earnings yet.</p> : (
                <table className="mt-2 w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-brand-50 text-brand-800"><tr>
                    <th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Specialty</th>
                    <th className="px-4 py-3">Appointments</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Earnings</th>
                  </tr></thead>
                  <tbody>
                    {ledger.perDoctor.filter(match).map((d) => (
                      <tr key={d.doctorId || d.name} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium">{d.name}</td>
                        <td className="px-4 py-3 text-slate-500">{d.specialty || "-"}</td>
                        <td className="px-4 py-3">{d.appointments ?? "-"}</td>
                        <td className="px-4 py-3">{d.paidAppointments ?? "-"}</td>
                        <td className="px-4 py-3 font-semibold">{formatMoney(d.earnings ?? 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h3 className="font-bold text-slate-900">Transactions <span className="badge bg-brand-50 text-brand-700">{transactions.length}</span></h3>
                <div className="flex flex-wrap gap-2">
                  <select className="input !w-auto !py-1.5" value={payFilter} onChange={(e) => setPayFilter(e.target.value)} aria-label="Filter by payment status">
                    <option value="">All payment statuses</option><option value="PAID">PAID</option><option value="UNPAID">UNPAID</option><option value="FAILED">FAILED</option>
                  </select>
                  <select className="input !w-auto !py-1.5" value={refundFilter} onChange={(e) => setRefundFilter(e.target.value)} aria-label="Filter by refund status">
                    <option value="">All refund statuses</option>
                    {REFUND_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="card mt-3 overflow-x-auto !p-0">
                {transactions.length === 0 ? <p className="px-4 py-10 text-center text-sm text-slate-500">No transactions match. Paid and unpaid bookings will appear here.</p> : (
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-brand-50 text-brand-800"><tr>
                      <th className="px-4 py-3">Date</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Doctor</th>
                      <th className="px-4 py-3">Amount</th><th className="px-4 py-3">Discount / Promo</th><th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Payment</th><th className="px-4 py-3">Appt. Status</th><th className="px-4 py-3">Refund</th>
                    </tr></thead>
                    <tbody>
                      {transactions.map((t) => {
                        const refund = String(t.refundStatus || "NONE").toUpperCase();
                        const options = REFUND_OPTIONS.includes(refund) ? REFUND_OPTIONS : [refund, ...REFUND_OPTIONS];
                        return (
                          <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50">
                            <td className="px-4 py-3">{formatDate(t.paidAt || t.date || t.createdAt)}{t.timeSlot && <span className="block text-xs text-slate-400">{t.timeSlot}</span>}</td>
                            <td className="px-4 py-3">{t.patient?.name || "-"}<span className="block text-xs text-slate-400">{t.patient?.email || ""}</span></td>
                            <td className="px-4 py-3">{t.doctor?.user?.name || "-"}<span className="block text-xs text-slate-400">Fee {formatMoney(t.doctor?.fee ?? 0)}</span></td>
                            <td className="px-4 py-3 font-semibold">{formatMoney(t.amount ?? 0)}</td>
                            <td className="px-4 py-3">{t.discount ? `−${formatMoney(t.discount)}` : "-"}{t.promoCode && <span className="badge ml-1 bg-brand-50 text-brand-700">{t.promoCode}</span>}</td>
                            <td className="px-4 py-3">{t.paymentMethod || "-"}</td>
                            <td className="px-4 py-3"><StatusBadge value={t.paymentStatus} /></td>
                            <td className="px-4 py-3"><StatusBadge value={t.status} /></td>
                            <td className="px-4 py-3">
                              <select className="input !w-auto !py-1.5" value={refund} disabled={busyId === t.id}
                                aria-label="Refund status"
                                onChange={(e) => act(t.id, () => api(`/api/admin/appointments/${t.id}/refund`, { method: "PATCH", body: { refundStatus: e.target.value } }), `Refund status set to ${e.target.value}.`)}>
                                {options.map((r) => <option key={r} value={r}>{r}</option>)}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>
        ) : tab === "users" ? (
          users.filter(match).length === 0 ? <Empty title={q ? "No matching users" : "No users found"} /> : (
            <div className="card overflow-x-auto !p-0">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-brand-50 text-brand-800">
                  <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr>
                </thead>
                <tbody>
                  {users.filter(match).map((u) => (
                    <tr key={u.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium">{u.name}</td>
                      <td className="px-4 py-3 text-slate-500">{u.email}</td>
                      <td className="px-4 py-3"><span className="badge bg-brand-50 text-brand-700">{u.role}</span></td>
                      <td className="px-4 py-3">{isBlocked(u)
                        ? <span className="badge bg-red-100 text-red-700">BLOCKED</span>
                        : <span className="badge bg-emerald-100 text-emerald-800">ACTIVE</span>}</td>
                      <td className="px-4 py-3"><span className="flex flex-wrap gap-1.5">
                        <button className="btn-outline btn-sm" disabled={busyId === u.id || u.id === user?.id}
                          onClick={() => setUserEdit({ user: u, role: u.role })}>Edit User</button>
                        <button className={isBlocked(u) ? "btn btn-sm" : "btn-danger btn-sm"}
                          disabled={busyId === u.id || u.id === user?.id}
                          onClick={() => setConfirmAction({
                            title: isBlocked(u) ? "Unblock User" : "Block User",
                            message: isBlocked(u) ? `Unblock ${u.name}? They will be able to log in again.` : `Block ${u.name}? They will not be able to log in until unblocked.`,
                            label: isBlocked(u) ? "Unblock User" : "Block User",
                            run: () => { setConfirmAction(null); act(u.id, () => api(`/api/admin/users/${u.id}/block`, { method: "PATCH", body: { isBlocked: !isBlocked(u) } }), isBlocked(u) ? `${u.name} unblocked.` : `${u.name} blocked.`); },
                          })}>
                          {isBlocked(u) ? "Unblock" : "Block"}
                        </button>
                      </span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "doctors" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900">Doctors <span className="badge bg-brand-50 text-brand-700">{visibleDoctors.length}</span></h3>
                <p className="text-sm text-slate-500">{doctors.filter((d) => d.isApproved).length} approved · {doctors.filter((d) => d.isFeatured).length} featured · {doctors.filter((d) => !d.isApproved).length} waiting approval. Manage here — no need to leave the admin panel.</p>
              </div>
              <select className="input !w-auto !py-1.5" value={doctorSpecialty} onChange={(e) => setDoctorSpecialty(e.target.value)} aria-label="Filter by specialty">
                <option value="">All specialties</option>
                {doctorSpecialties.map((sp) => <option key={sp} value={sp}>{sp}</option>)}
              </select>
            </div>
            <Modal open={!!editingDoctor} onClose={() => setEditingDoctor(null)} title="Edit Doctor Profile" wide>
              <form onSubmit={saveDoctor} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
                <div><label className="label">Specialty *</label><input className="input" value={doctorForm.specialty} onChange={(e) => setDoctorForm({ ...doctorForm, specialty: e.target.value })} /></div>
                <div><label className="label">Fee (BDT) *</label><input type="number" min="1" className="input" value={doctorForm.fee} onChange={(e) => setDoctorForm({ ...doctorForm, fee: e.target.value })} /></div>
                <div><label className="label">Experience (years)</label><input type="number" min="0" className="input" value={doctorForm.experience} onChange={(e) => setDoctorForm({ ...doctorForm, experience: e.target.value })} /></div>
                <div><label className="label">Location</label><input className="input" value={doctorForm.location} onChange={(e) => setDoctorForm({ ...doctorForm, location: e.target.value })} /></div>
                <div><label className="label">Available days</label><input className="input" placeholder="Saturday, Sunday" value={doctorForm.availableDays} onChange={(e) => setDoctorForm({ ...doctorForm, availableDays: e.target.value })} /></div>
                <div><label className="label">Bio</label><input className="input" value={doctorForm.bio} onChange={(e) => setDoctorForm({ ...doctorForm, bio: e.target.value })} /></div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button type="button" className="btn-outline" onClick={() => setEditingDoctor(null)}>Cancel</button>
                  <button className="btn" disabled={saving}>{saving ? "Saving..." : "Save Doctor"}</button>
                </div>
              </form>
            </Modal>
            {visibleDoctors.length === 0 ? <Empty title="No doctors found" hint="Doctor profiles will appear here for edit / approve / feature control." /> : (
              <div className="card overflow-x-auto !p-0">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="bg-brand-50 text-brand-800"><tr>
                    <th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Specialty</th><th className="px-4 py-3">Fee</th>
                    <th className="px-4 py-3">Experience</th><th className="px-4 py-3">Location / Days</th><th className="px-4 py-3">Appointments</th>
                    <th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
                  </tr></thead>
                  <tbody>
                    {visibleDoctors.map((d) => (
                      <tr key={d.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium">{d.user?.name || d.name || "Doctor"}
                          <span className="block text-xs font-normal text-slate-400">{d.user?.email || ""}{d.user?.phone ? ` · ${d.user.phone}` : ""}</span></td>
                        <td className="px-4 py-3">{d.specialty || "-"}</td>
                        <td className="px-4 py-3 font-semibold">{formatMoney(d.fee ?? 0)}</td>
                        <td className="px-4 py-3">{d.experience ?? "-"} yrs</td>
                        <td className="px-4 py-3">{d.location || "-"}<span className="block text-xs text-slate-400">{Array.isArray(d.availableDays) ? d.availableDays.join(", ") : (d.availableDays || "")}</span></td>
                        <td className="px-4 py-3">{d._count?.appointments ?? "-"}</td>
                        <td className="px-4 py-3"><span className="flex flex-wrap gap-1">
                          {d.isApproved ? <span className="badge bg-emerald-100 text-emerald-800">APPROVED</span> : <span className="badge bg-amber-100 text-amber-800">PENDING</span>}
                          {d.isFeatured && <span className="badge bg-brand-50 text-brand-700">★ FEATURED</span>}
                          {d.user?.isBlocked && <span className="badge bg-red-100 text-red-700">BLOCKED</span>}
                        </span></td>
                        <td className="px-4 py-3"><span className="flex flex-wrap gap-1.5">
                          <button className="btn-outline btn-sm" disabled={busyId === d.id} onClick={() => startEditDoctor(d)}>Edit Doctor</button>
                          <button className={d.isFeatured ? "btn btn-sm" : "btn-outline btn-sm"} disabled={busyId === d.id}
                            onClick={() => act(d.id, () => api(`/api/admin/doctors/${d.id}`, { method: "PATCH", body: { isFeatured: !d.isFeatured } }),
                              d.isFeatured ? "Removed from featured." : "Doctor featured.")}>{d.isFeatured ? "Remove from Featured" : "Feature Doctor"}</button>
                          <button className={d.isApproved ? "btn btn-sm" : "btn-outline btn-sm"} disabled={busyId === d.id}
                            onClick={() => act(d.id, () => api(`/api/admin/doctors/${d.id}`, { method: "PATCH", body: { isApproved: !d.isApproved } }),
                              d.isApproved ? "Doctor unapproved (hidden)." : "Doctor approved.")}>{d.isApproved ? "Unapprove Doctor" : "Approve Doctor"}</button>
                          <button className="btn-danger btn-sm" disabled={busyId === d.id}
                            onClick={() => setConfirmAction({ title: "Delete Doctor Profile", message: `Delete the doctor profile of ${d.user?.name || "this doctor"}? Patients will no longer see this doctor. This cannot be undone.`, label: "Delete Doctor", run: () => { setConfirmAction(null); act(d.id, () => api(`/api/doctors/${d.id}`, { method: "DELETE" }), "Doctor profile deleted."); } })}>Delete Doctor</button>
                        </span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : tab === "offers" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-slate-900">Offers <span className="badge bg-brand-50 text-brand-700">{offers.length}</span></h3>
              <button className="btn" onClick={() => { setEditingOffer(null); setOfferForm(EMPTY_OFFER); setOfferModal(true); }}>Create Offer</button>
            </div>
            <Modal open={offerModal} onClose={() => setOfferModal(false)} title={editingOffer ? "Edit Offer" : "Create Offer / Promo Code"}>
            <form onSubmit={saveOffer} className="space-y-4" noValidate>
              <div><label className="label" htmlFor="offerTitle">Title *</label>
                <input id="offerTitle" className="input" placeholder="e.g. Eid Special Discount" value={offerForm.title}
                  onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })} /></div>
              <div><label className="label" htmlFor="offerDesc">Description</label>
                <textarea id="offerDesc" rows={2} className="input" placeholder="What patients get" value={offerForm.description}
                  onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="offerCode">Code *</label>
                  <input id="offerCode" className="input uppercase" placeholder="SHEBA20" value={offerForm.code}
                    onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })} /></div>
                <div><label className="label" htmlFor="offerPct">Discount % *</label>
                  <input id="offerPct" type="number" min="1" max="100" className="input" placeholder="20" value={offerForm.discountPercent}
                    onChange={(e) => setOfferForm({ ...offerForm, discountPercent: e.target.value })} /></div>
              </div>
              <div><label className="label" htmlFor="offerExpiry">Expires at</label>
                <input id="offerExpiry" type="date" className="input" value={offerForm.expiresAt ? String(offerForm.expiresAt).slice(0, 10) : ""}
                  onChange={(e) => setOfferForm({ ...offerForm, expiresAt: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={Boolean(offerForm.isActive)}
                  onChange={(e) => setOfferForm({ ...offerForm, isActive: e.target.checked })} /> Active (visible on home page)
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-outline" onClick={() => setOfferModal(false)}>Cancel</button>
                <button className="btn" disabled={saving}>{saving ? "Saving..." : editingOffer ? "Update Offer" : "Create Offer"}</button>
              </div>
            </form>
            </Modal>
            <div className="space-y-3">
              {offers.filter(match).length === 0 ? <Empty title="No offers yet" hint="Create a promo code — it will show on the home page." />
                : offers.filter(match).map((o) => (
                  <article key={o.id} className="card !p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{o.title} <span className="badge bg-brand-50 text-brand-700">{o.discountPercent}% OFF</span></p>
                        {o.description && <p className="mt-0.5 text-sm text-slate-500">{o.description}</p>}
                        <p className="mt-1 text-sm text-slate-500">Code: <span className="font-mono font-bold text-brand-700">{o.code}</span>
                          {o.expiresAt && <> · Expires {formatDate(o.expiresAt)}</>}</p>
                      </div>
                      <span className={`badge ${o.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{o.isActive ? "ACTIVE" : "INACTIVE"}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button className="btn-outline btn-sm" onClick={() => { setEditingOffer(o.id); setOfferForm({ ...EMPTY_OFFER, ...o }); setOfferModal(true); }}>Edit Offer</button>
                      <button className="btn-outline btn-sm" disabled={busyId === o.id}
                        onClick={() => act(o.id, () => api(`/api/admin/offers/${o.id}`, { method: "PATCH", body: { title: o.title, description: o.description, code: o.code, discountPercent: o.discountPercent, expiresAt: o.expiresAt, isActive: !o.isActive } }),
                          o.isActive ? "Offer deactivated." : "Offer activated.")}>
                        {o.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button className="btn-danger btn-sm" disabled={busyId === o.id}
                        onClick={() => setConfirmAction({ title: "Delete Offer", message: `Delete offer ${o.code} (${o.title})? Patients will no longer be able to use this promo code.`, label: "Delete Offer", run: () => { setConfirmAction(null); act(o.id, () => api(`/api/admin/offers/${o.id}`, { method: "DELETE" }), "Offer deleted."); } })}>
                        Delete Offer
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </div>
        ) : tab === "notices" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-slate-900">Notices <span className="badge bg-brand-50 text-brand-700">{notices.length}</span></h3>
              <button className="btn" onClick={() => { setEditingNotice(null); setNoticeForm(EMPTY_NOTICE); setNoticeModal(true); }}>Publish Notice</button>
            </div>
            <Modal open={noticeModal} onClose={() => setNoticeModal(false)} title={editingNotice ? "Edit Notice" : "Publish Notice"}>
            <form onSubmit={saveNotice} className="space-y-4" noValidate>
              <div><label className="label" htmlFor="noticeTitle">Title *</label>
                <input id="noticeTitle" className="input" placeholder="e.g. Eid holiday schedule" value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })} /></div>
              <div><label className="label" htmlFor="noticeBody">Body *</label>
                <textarea id="noticeBody" rows={4} className="input" placeholder="Notice details for patients" value={noticeForm.body}
                  onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })} /></div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={Boolean(noticeForm.isActive)}
                  onChange={(e) => setNoticeForm({ ...noticeForm, isActive: e.target.checked })} /> Active (visible on home page)
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-outline" onClick={() => setNoticeModal(false)}>Cancel</button>
                <button className="btn" disabled={saving}>{saving ? "Saving..." : editingNotice ? "Update Notice" : "Publish Notice"}</button>
              </div>
            </form>
            </Modal>
            <div className="space-y-3">
              {notices.filter(match).length === 0 ? <Empty title="No notices yet" hint="Publish a notice — it will show on the home page." />
                : notices.filter(match).map((n) => (
                  <article key={n.id} className="card !p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{n.title}</p>
                        <p className="mt-0.5 text-sm text-slate-500">{n.body}</p>
                        {n.createdAt && <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt)}</p>}
                      </div>
                      <span className={`badge ${n.isActive === false ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-800"}`}>{n.isActive === false ? "INACTIVE" : "ACTIVE"}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button className="btn-outline btn-sm" onClick={() => { setEditingNotice(n.id); setNoticeForm({ title: n.title || "", body: n.body || "", isActive: n.isActive !== false }); setNoticeModal(true); }}>Edit Notice</button>
                      <button className="btn-outline btn-sm" disabled={busyId === n.id}
                        onClick={() => act(n.id, () => api(`/api/admin/notices/${n.id}`, { method: "PATCH", body: { title: n.title, body: n.body, isActive: n.isActive === false } }),
                          n.isActive === false ? "Notice activated." : "Notice deactivated.")}>
                        {n.isActive === false ? "Activate" : "Deactivate"}
                      </button>
                      <button className="btn-danger btn-sm" disabled={busyId === n.id}
                        onClick={() => setConfirmAction({ title: "Delete Notice", message: `Delete the notice "${n.title}"? It will disappear from the home page immediately.`, label: "Delete Notice", run: () => { setConfirmAction(null); act(n.id, () => api(`/api/admin/notices/${n.id}`, { method: "DELETE" }), "Notice deleted."); } })}>
                        Delete Notice
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </div>
        ) : tab === "followup" ? (
          <div>
            <p className="text-sm text-slate-500">Ready-made English mail for each patient. “Send Email” opens your mail app with everything filled in; “Copy Email Template” copies the same text.</p>
            <div className="mt-5">
              {followUpSection("upcoming", "Upcoming Tomorrow", "Reminder mail for patients whose appointment is tomorrow.", followups.upcomingTomorrow)}
              {followUpSection("unpaid", "Unpaid Appointments", "Payment reminder for booked but unpaid appointments.", followups.unpaid)}
              {followUpSection("completed", "Completed — Follow-up", "Check-in mail after a completed visit.", followups.completedFollowUp)}
            </div>
          </div>
        ) : tab === "appointments" ? (
          appointments.filter(match).length === 0 ? <Empty title={q ? "No matching appointments" : "No appointments yet"} /> : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {appointments.filter(match).map((a) => (
                <AppointmentCard key={a.id} appt={a} showPatient actions={(
                  <>
                    <button className="btn-outline btn-sm" disabled={busyId === a.id}
                      onClick={() => setApptEdit({ appt: a, status: String(a.status || "PENDING").toUpperCase() })}>Update Status</button>
                    <button className="btn-danger btn-sm" disabled={busyId === a.id}
                      onClick={() => setConfirmAction({ title: "Delete Appointment", message: `Delete the appointment of ${a.patientName || a.patient?.name || "this patient"} on ${formatDate(a.date)} permanently?`, label: "Delete Appointment", run: () => { setConfirmAction(null); act(a.id, () => api(`/api/appointments/${a.id}`, { method: "DELETE" }), "Appointment deleted."); } })}>Delete Appointment</button>
                  </>
                )} />
              ))}
            </div>
          )
        ) : tab === "payments" ? (
          payments.filter(match).length === 0 ? <Empty title={q ? "No matching payments" : "No payments yet"} hint="Completed Stripe payments will appear here. See Payments Ledger for full ledger." /> : (
            <div className="card overflow-x-auto !p-0">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-brand-50 text-brand-800">
                  <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr>
                </thead>
                <tbody>
                  {payments.filter(match).map((p) => (
                    <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3">{formatDate(p.paidAt || p.createdAt || p.date)}</td>
                      <td className="px-4 py-3">{p.patient?.name || p.appointment?.patient?.name || p.user?.name || "-"}</td>
                      <td className="px-4 py-3">{p.doctor?.user?.name || p.appointment?.doctor?.user?.name || "-"}</td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(p.amount ?? 0)}</td>
                      <td className="px-4 py-3"><StatusBadge value={p.status || p.paymentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <section>
              <h3 className="font-bold text-slate-900">Newsletter Subscribers <span className="badge bg-brand-50 text-brand-700">{newsletter.length}</span></h3>
              <div className="mt-3 space-y-2">
                {newsletter.filter(match).length === 0 ? <Empty title="No subscribers yet" hint="Home page newsletter sign-ups will appear here." />
                  : newsletter.filter(match).map((n) => (
                    <div key={n.id || n.email} className="card flex flex-wrap items-center justify-between gap-2 !p-3 text-sm">
                      <span className="font-medium">{n.email}</span>
                      <span className="text-xs text-slate-400">{formatDate(n.createdAt)}</span>
                    </div>
                  ))}
              </div>
            </section>
            <section>
              <h3 className="font-bold text-slate-900">Contact Messages <span className="badge bg-brand-50 text-brand-700">{contactMessages.length}</span></h3>
              <div className="mt-3 space-y-3">
                {contactMessages.filter(match).length === 0 ? <Empty title="No messages yet" hint="Contact page messages will appear here." />
                  : contactMessages.filter(match).map((m) => (
                    <article key={m.id} className="card !p-4 text-sm">
                      <p className="font-bold text-slate-900">{m.name} <span className="text-xs font-normal text-slate-400">{formatDate(m.createdAt)}</span></p>
                      <p className="text-slate-500">{m.email}{m.phone && <> · {m.phone}</>}</p>
                      <p className="mt-2 text-slate-600">{m.message}</p>
                      {m.email && <a className="btn-outline btn-sm mt-3" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: Your message to ShebaCare")}`}>Reply by Email</a>}
                    </article>
                  ))}
              </div>
            </section>
          </div>
        )}

      <Modal open={!!userEdit} onClose={() => setUserEdit(null)} title="Edit User">
        {userEdit && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault();
            const u = userEdit.user; setUserEdit(null);
            act(u.id, () => api(`/api/admin/users/${u.id}/role`, { method: "PATCH", body: { role: userEdit.role } }), `${u.name} is now ${userEdit.role}.`); }}>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between gap-3"><dt className="shrink-0" className="text-slate-500">Name</dt><dd className="min-w-0 break-all text-right font-medium">{userEdit.user.name}</dd></div>
              <div className="flex justify-between gap-3"><dt className="shrink-0" className="text-slate-500">Email</dt><dd className="min-w-0 break-all text-right font-medium">{userEdit.user.email}</dd></div>
              <div className="flex justify-between gap-3"><dt className="shrink-0" className="text-slate-500">Status</dt><dd className="min-w-0 break-all text-right font-medium">{isBlocked(userEdit.user) ? "Blocked" : "Active"}</dd></div>
            </dl>
            <div><label className="label" htmlFor="userRole">Role</label>
              <select id="userRole" className="input" value={userEdit.role}
                onChange={(e) => setUserEdit({ ...userEdit, role: e.target.value })}>
                <option value="PATIENT">PATIENT</option><option value="DOCTOR">DOCTOR</option><option value="ADMIN">ADMIN</option>
              </select>
              <p className="mt-1 text-xs text-slate-400">Changing the role takes effect on the user's next request.</p></div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setUserEdit(null)}>Cancel</button>
              <button className="btn" disabled={busyId === userEdit.user.id}>Save User</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!apptEdit} onClose={() => setApptEdit(null)} title="Update Appointment Status">
        {apptEdit && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault();
            const a = apptEdit.appt; setApptEdit(null);
            act(a.id, () => api(`/api/appointments/${a.id}/status`, { method: "PATCH", body: { status: apptEdit.status } }), `Appointment ${apptEdit.status.toLowerCase()}.`); }}>
            <p className="text-sm text-slate-600">{apptEdit.appt.patientName || apptEdit.appt.patient?.name || "Patient"} · {formatDate(apptEdit.appt.date)} {apptEdit.appt.timeSlot || ""} · {apptEdit.appt.doctor?.user?.name || "Doctor"}</p>
            <div><label className="label" htmlFor="apptStatus">Status</label>
              <select id="apptStatus" className="input" value={apptEdit.status}
                onChange={(e) => setApptEdit({ ...apptEdit, status: e.target.value })}>
                <option value="PENDING">PENDING</option><option value="APPROVED">APPROVED</option>
                <option value="COMPLETED">COMPLETED</option><option value="CANCELLED">CANCELLED</option>
              </select></div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setApptEdit(null)}>Cancel</button>
              <button className="btn" disabled={busyId === apptEdit.appt.id}>Save Status</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal open={!!confirmAction} onClose={() => setConfirmAction(null)}
        title={confirmAction?.title} message={confirmAction?.message}
        confirmLabel={confirmAction?.label} onConfirm={() => confirmAction?.run()} />
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return <PrivateRoute roles={["ADMIN"]}><AdminDashboard /></PrivateRoute>;
}
