"use client";
import { useCallback, useEffect, useState } from "react";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import DashboardShell from "@/components/DashboardShell";
import { Empty, ErrorBox, Loading, StatusBadge, formatDate, formatMoney } from "@/components/ui";
import { OverviewCards, RecentAppointments } from "@/components/Overview";
import { api, asList, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const EMPTY_PROFILE = { specialty: "", bio: "", fee: "", experience: "", location: "", availableDays: [] };

function DoctorDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [profile, setProfile] = useState(null); // existing doctor profile, if any
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [section, setSection] = useState("overview");
  const [earnings, setEarnings] = useState({ summary: {}, transactions: [] });
  const [query, setQuery] = useState("");
  const [colleagues, setColleagues] = useState([]);
  const [colleagueQuery, setColleagueQuery] = useState("");
  const [colleagueSpecialty, setColleagueSpecialty] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, apptRes, payRes, doctorsRes, colleaguesRes] = await Promise.allSettled([
        api("/api/dashboard/stats"),
        api("/api/appointments/my"),
        api("/api/payments/my"),
        // Find my own profile: search by my name, then match by email.
        api(`/api/doctors?search=${encodeURIComponent(user?.name || "")}&limit=50`),
        // Colleagues table inside the panel: every listed doctor, incl. me.
        api("/api/doctors?limit=50"),
      ]);
      if (colleaguesRes.status === "fulfilled") setColleagues(asList(colleaguesRes.value));
      if (apptRes.status === "rejected") throw apptRes.reason;
      setAppointments(asList(apptRes.value));
      if (statsRes.status === "fulfilled") setStats(unwrap(statsRes.value));
      if (payRes.status === "fulfilled") {
        const d = unwrap(payRes.value) || {};
        setEarnings({
          summary: d.summary || {},
          transactions: Array.isArray(d.transactions) ? d.transactions : asList(payRes.value),
        });
      }
      if (doctorsRes.status === "fulfilled") {
        const mine = asList(doctorsRes.value).find((d) => d.user?.email === user?.email);
        if (mine) {
          setProfile(mine);
          setForm({
            specialty: mine.specialty || "",
            bio: mine.bio || "",
            fee: mine.fee ?? "",
            experience: mine.experience ?? "",
            location: mine.location || "",
            availableDays: Array.isArray(mine.availableDays)
              ? mine.availableDays
              : String(mine.availableDays || "").split(",").map((s) => s.trim()).filter(Boolean),
          });
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user?.name, user?.email]);

  useEffect(() => { load(); }, [load]);

  async function setStatus(appt, status) {
    setBusyId(appt.id);
    setNotice("");
    try {
      await api(`/api/appointments/${appt.id}/status`, { method: "PATCH", body: { status } });
      setNotice(`Appointment ${status.toLowerCase()}.`);
      await load();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId(null);
    }
  }

  function toggleDay(day) {
    setForm((f) => ({
      ...f,
      availableDays: f.availableDays.includes(day)
        ? f.availableDays.filter((d) => d !== day)
        : [...f.availableDays, day],
    }));
  }

  async function saveProfile(e) {
    e.preventDefault();
    setNotice("");
    if (!form.specialty.trim()) return setNotice("Specialty is required.");
    if (!form.fee || Number(form.fee) <= 0) return setNotice("Fee must be a positive number.");
    if (form.experience === "" || Number(form.experience) < 0) return setNotice("Experience must be 0 or more years.");
    if (!form.availableDays.length) return setNotice("Select at least one available day.");
    const body = {
      specialty: form.specialty.trim(),
      bio: form.bio.trim(),
      fee: Number(form.fee),
      experience: Number(form.experience),
      location: form.location.trim(),
      availableDays: form.availableDays.join(", "),
    };
    setSaving(true);
    try {
      if (profile) {
        await api(`/api/doctors/${profile.id}`, { method: "PATCH", body });
        setNotice("Profile updated.");
      } else {
        await api("/api/doctors", { method: "POST", body });
        setNotice("Doctor profile created. Patients can now find you.");
      }
      await load();
    } catch (err) {
      setNotice(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProfile() {
    if (!profile || !confirm("Delete your doctor profile? Patients will no longer see you.")) return;
    setSaving(true);
    try {
      await api(`/api/doctors/${profile.id}`, { method: "DELETE" });
      setProfile(null);
      setForm(EMPTY_PROFILE);
      setNotice("Doctor profile deleted.");
      await load();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setSaving(false);
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const paidTx = earnings.transactions.filter((t) => String(t.paymentStatus || t.status).toUpperCase() === "PAID");
  const now = new Date();
  const monthTx = paidTx.filter((t) => {
    const d = new Date(t.paidAt || t.date || t.createdAt);
    return !Number.isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const totalEarnings = earnings.summary.totalIncome ?? earnings.summary.totalEarnings ?? earnings.summary.totalPaid
    ?? paidTx.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const monthEarnings = monthTx.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const paidCount = earnings.summary.paidCount ?? paidTx.length;
  const recentTx = [...earnings.transactions]
    .sort((a, b) => new Date(b.paidAt || b.createdAt || b.date) - new Date(a.paidAt || a.createdAt || a.date))
    .slice(0, 10);

  // ---- Overview numbers (derived from the real request list) ----
  const statusOf = (a) => String(a?.status || "").toUpperCase();
  const countBy = (status) => appointments.filter((a) => statusOf(a) === status).length;
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const apptTime = (a) => { const t = new Date(a?.date).getTime(); return Number.isNaN(t) ? Infinity : t; };
  const active = appointments.filter((a) => ["PENDING", "APPROVED", "CONFIRMED"].includes(statusOf(a)));
  const fromToday = active.filter((a) => apptTime(a) >= todayStart.getTime());
  // Prefer today/upcoming; fall back to any active request so a just-passed
  // date does not make the overview look empty.
  const upcoming = [...(fromToday.length ? fromToday : active)]
    .sort((a, b) => apptTime(a) - apptTime(b)).slice(0, 5)
    .map((a) => ({ ...a, title: a.patientName || a.patient?.name || "Patient" }));

  const q = query.trim().toLowerCase();
  const visible = q ? appointments.filter((a) => JSON.stringify(a).toLowerCase().includes(q)) : appointments;
  const go = (id) => { setSection(id); setNotice(""); window.scrollTo({ top: 0 }); };

  // Colleagues: relevant (same specialty) first, then featured; always include
  // my own profile even if it is not approved/listed yet.
  const colleagueSpecialties = [...new Set(colleagues.map((d) => d.specialty).filter(Boolean))].sort();
  const allColleagues = profile && !colleagues.some((d) => d.id === profile.id)
    ? [{ ...profile, user: profile.user || { name: user?.name, email: user?.email } }, ...colleagues]
    : colleagues;
  const cq = colleagueQuery.trim().toLowerCase();
  const visibleColleagues = allColleagues
    .filter((d) => !colleagueSpecialty || d.specialty === colleagueSpecialty)
    .filter((d) => !cq || JSON.stringify(d).toLowerCase().includes(cq))
    .sort((a, b) => {
      const rel = (d) => (profile?.specialty && d.specialty === profile.specialty ? 0 : 1);
      return rel(a) - rel(b) || (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  const isMe = (d) => d.user?.email === user?.email || (profile && d.id === profile.id);

  return (
    <DashboardShell
      title="Doctor Dashboard"
      subtitle={`Welcome, ${user?.name || ""}. Manage requests and your public profile.`}
      search={query} onSearch={setQuery} searchPlaceholder="Search requests..."
      nav={[
        { label: "Overview", icon: "overview", active: section === "overview", onClick: () => go("overview") },
        { label: "Appointments", icon: "calendar", active: section === "requests", badge: countBy("PENDING") || undefined, onClick: () => go("requests") },
        { label: "Schedule / Profile", icon: "profile", active: section === "profile", onClick: () => go("profile") },
        { label: "Earnings", icon: "ledger", active: section === "earnings", onClick: () => go("earnings") },
        { label: "Doctors / Colleagues", icon: "users", active: section === "colleagues", badge: allColleagues.length || undefined, onClick: () => go("colleagues") },
        { label: "Settings", icon: "bell", active: section === "settings", onClick: () => go("settings") },
      ]}

    >
      {section === "overview" && (
      <section id="overview">
        <h2 className="text-xl font-bold text-slate-900">Hello{user?.name ? `, ${user.name}` : ""} 👋</h2>
        <p className="mt-0.5 text-sm text-slate-500">Your requests, upcoming visits and earnings at a glance.</p>
        {loading ? <Loading text="Loading your overview..." />
          : error ? null /* the requests section below shows the error + retry */
          : (
            <div className="mt-4 space-y-6">
              <OverviewCards items={[
                { label: "Total Appointments", value: stats?.totalAppointments ?? appointments.length },
                { label: "Pending Requests", value: countBy("PENDING"), hint: "Waiting for your approval" },
                { label: "Approved", value: countBy("APPROVED") + countBy("CONFIRMED") },
                { label: "Completed", value: countBy("COMPLETED") },
                { label: "Total Earnings", value: formatMoney(totalEarnings), hint: `${formatMoney(monthEarnings)} this month` },
              ]} />
              <RecentAppointments title="Today's / Upcoming Appointments" items={upcoming}
                emptyText="Nothing scheduled from today. Approved bookings will appear here."
                renderMeta={(a) => a.reason || a.patient?.email || ""} />
              <button className="btn" onClick={() => go("requests")}>View All Appointments</button>
            </div>
          )}
      </section>
      )}
      {notice && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}

      {section === "requests" && (
        <section id="requests">
          <h2 className="text-lg font-bold text-slate-900">Appointment Requests</h2>
          <div className="mt-4 space-y-4">
            {loading ? <Loading text="Loading appointments..." />
              : error ? <ErrorBox message={error} onRetry={load} />
              : visible.length === 0 ? <Empty title={q ? "No matching requests" : "No appointment requests yet"} hint={q ? "Try a different search." : "New patient bookings will appear here."} />
              : visible.map((a) => {
                const status = String(a.status || "").toUpperCase();
                return (
                  <AppointmentCard key={a.id} appt={a} showPatient actions={(
                    <>
                      {status === "PENDING" && (
                        <button className="btn btn-sm" disabled={busyId === a.id} onClick={() => setStatus(a, "APPROVED")}>Approve Appointment</button>
                      )}
                      {status === "APPROVED" && (
                        <button className="btn btn-sm" disabled={busyId === a.id} onClick={() => setStatus(a, "COMPLETED")}>Mark as Completed</button>
                      )}
                      {!["CANCELLED", "COMPLETED"].includes(status) && (
                        <button className="btn-outline btn-sm" disabled={busyId === a.id} onClick={() => setStatus(a, "CANCELLED")}>Cancel Appointment</button>
                      )}
                    </>
                  )} />
                );
              })}
          </div>
        </section>
      )}

      {section === "profile" && (
        <section id="profile" className="card mx-auto max-w-2xl rounded-2xl shadow-md">
          <h2 className="text-lg font-bold text-slate-900">{profile ? "Edit My Doctor Profile" : "Create My Doctor Profile"}</h2>
          <p className="mt-1 text-sm text-slate-500">This is what patients see on the Doctors page.</p>
          <form onSubmit={saveProfile} className="mt-4 space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="specialty">Specialty *</label>
              <input id="specialty" className="input" placeholder="e.g. Cardiology" value={form.specialty} onChange={set("specialty")} />
            </div>
            <div>
              <label className="label" htmlFor="bio">Bio</label>
              <textarea id="bio" rows={3} className="input" placeholder="Short introduction for patients" value={form.bio} onChange={set("bio")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="fee">Fee (BDT) *</label>
                <input id="fee" type="number" min="1" className="input" value={form.fee} onChange={set("fee")} />
              </div>
              <div>
                <label className="label" htmlFor="exp">Experience (years) *</label>
                <input id="exp" type="number" min="0" className="input" value={form.experience} onChange={set("experience")} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="loc">Location</label>
              <input id="loc" className="input" placeholder="e.g. Dhanmondi, Dhaka" value={form.location} onChange={set("location")} />
            </div>
            <fieldset>
              <legend className="label">Available days *</legend>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => (
                  <button type="button" key={d} onClick={() => toggleDay(d)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${form.availableDays.includes(d) ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-600"}`}>
                    {d}
                  </button>
                ))}
              </div>
            </fieldset>
            <button className="btn w-full" disabled={saving}>
              {saving ? "Saving..." : profile ? "Update Profile" : "Create Profile"}
            </button>
            {profile && (
              <button type="button" className="btn-danger w-full" disabled={saving} onClick={deleteProfile}>
                Delete My Profile
              </button>
            )}
          </form>
        </section>
      )}

      {section === "colleagues" && (
      <section id="colleagues">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Doctors / Colleagues</h2>
            <p className="text-sm text-slate-500">Search other doctors on ShebaCare — including yourself. {profile?.specialty ? `Relevant ${profile.specialty} doctors are shown first.` : ""}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input className="input !w-56 !py-1.5" placeholder="Search name, specialty, location..." value={colleagueQuery}
              onChange={(e) => setColleagueQuery(e.target.value)} aria-label="Search colleagues" />
            <select className="input !w-auto !py-1.5" value={colleagueSpecialty} onChange={(e) => setColleagueSpecialty(e.target.value)} aria-label="Filter colleagues by specialty">
              <option value="">All specialties</option>
              {colleagueSpecialties.map((sp) => <option key={sp} value={sp}>{sp}</option>)}
            </select>
          </div>
        </div>
        <div className="card mt-4 overflow-x-auto !p-0">
          {loading ? <p className="px-4 py-10 text-center text-sm text-slate-500">Loading doctors...</p>
            : visibleColleagues.length === 0 ? <p className="px-4 py-10 text-center text-sm text-slate-500">No doctors match your search.</p>
            : (
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-brand-50 text-brand-800"><tr>
                  <th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Specialty</th><th className="px-4 py-3">Fee</th>
                  <th className="px-4 py-3">Experience</th><th className="px-4 py-3">Location / Days</th><th className="px-4 py-3">Profile</th>
                </tr></thead>
                <tbody>
                  {visibleColleagues.map((d) => (
                    <tr key={d.id} className={`border-t border-slate-100 hover:bg-slate-50 ${isMe(d) ? "bg-brand-50/60" : ""}`}>
                      <td className="px-4 py-3 font-medium">{d.user?.name || d.name || "Doctor"}
                        {isMe(d) && <span className="badge ml-2 bg-brand-600 text-white">YOU</span>}
                        {d.isFeatured && <span className="badge ml-1 bg-brand-50 text-brand-700">★ FEATURED</span>}
                        <span className="block text-xs font-normal text-slate-400">{d.user?.email || ""}</span></td>
                      <td className="px-4 py-3">{d.specialty || "-"}</td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(d.fee ?? 0)}</td>
                      <td className="px-4 py-3">{d.experience ?? "-"} yrs</td>
                      <td className="px-4 py-3">{d.location || "-"}<span className="block text-xs text-slate-400">{Array.isArray(d.availableDays) ? d.availableDays.join(", ") : (d.availableDays || "")}</span></td>
                      <td className="px-4 py-3">{isMe(d)
                        ? <button className="btn-outline btn-sm" onClick={() => go("profile")}>Edit My Profile</button>
                        : <a className="btn-outline btn-sm" href={`/doctors/${d.id}`}>View Profile</a>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      </section>
      )}

      {section === "earnings" && (
      <section id="earnings">
        <h2 className="text-lg font-bold text-slate-900">Earnings Summary</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{formatMoney(totalEarnings)}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Total Earnings</p></div>
          <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{formatMoney(monthEarnings)}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">This Month</p></div>
          <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{paidCount}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Paid Appointments</p></div>
        </div>
        <div className="card mt-4 overflow-x-auto !p-0">
          {recentTx.length === 0
            ? <p className="px-4 py-10 text-center text-sm text-slate-500">No earnings yet. Paid appointments will appear here.</p>
            : (
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-brand-50 text-brand-800"><tr>
                  <th className="px-4 py-3">Date</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Discount / Promo</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Status</th>
                </tr></thead>
                <tbody>
                  {recentTx.map((t) => (
                    <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3">{formatDate(t.paidAt || t.date || t.createdAt)}</td>
                      <td className="px-4 py-3">{t.patient?.name || t.patientName || "-"}</td>
                      <td className="px-4 py-3 font-semibold">{formatMoney(t.amount ?? 0)}</td>
                      <td className="px-4 py-3">{t.discount ? `−${formatMoney(t.discount)}` : "-"}{t.promoCode && <span className="badge ml-1 bg-brand-50 text-brand-700">{t.promoCode}</span>}</td>
                      <td className="px-4 py-3">{t.paymentMethod || "-"}</td>
                      <td className="px-4 py-3"><StatusBadge value={t.paymentStatus || t.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      </section>
      )}

      {section === "settings" && (
        <section id="settings" className="card mx-auto max-w-2xl rounded-2xl shadow-md">
          <h2 className="text-lg font-bold text-slate-900">Settings</h2>
          <p className="mt-1 text-sm text-slate-500">Your account and security options.</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Name</dt><dd className="font-medium">{user?.name || "-"}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Email</dt><dd className="font-medium">{user?.email || "-"}</dd></div>
            <div className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">Role</dt><dd className="font-medium">{user?.role || "DOCTOR"}</dd></div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            <a className="btn" href="/change-password">Change Password</a>
            <a className="btn-outline" href="/profile">Account Profile</a>
            <button className="btn-outline" onClick={() => go("profile")}>Schedule / Doctor Profile</button>
          </div>
        </section>
      )}
    </DashboardShell>
  );
}

export default function DoctorDashboardPage() {
  return <PrivateRoute roles={["DOCTOR", "ADMIN"]}><DoctorDashboard /></PrivateRoute>;
}
