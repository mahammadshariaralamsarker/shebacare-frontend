"use client";
import { useCallback, useEffect, useState } from "react";
import PrivateRoute from "@/components/PrivateRoute";
import AppointmentCard from "@/components/AppointmentCard";
import DashboardShell from "@/components/DashboardShell";
import { Empty, ErrorBox, Loading, StatCards } from "@/components/ui";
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
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, apptRes, doctorsRes] = await Promise.allSettled([
        api("/api/dashboard/stats"),
        api("/api/appointments/my"),
        // Find my own profile: search by my name, then match by email.
        api(`/api/doctors?search=${encodeURIComponent(user?.name || "")}&limit=50`),
      ]);
      if (apptRes.status === "rejected") throw apptRes.reason;
      setAppointments(asList(apptRes.value));
      if (statsRes.status === "fulfilled") setStats(unwrap(statsRes.value));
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

  const q = query.trim().toLowerCase();
  const visible = q ? appointments.filter((a) => JSON.stringify(a).toLowerCase().includes(q)) : appointments;
  const go = (id) => { setSection(id); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <DashboardShell
      title="Doctor Dashboard"
      subtitle={`Welcome, ${user?.name || ""}. Manage requests and your public profile.`}
      search={query} onSearch={setQuery} searchPlaceholder="Search requests..."
      nav={[
        { label: "Overview", icon: "overview", active: section === "overview", onClick: () => go("overview") },
        { label: "Appointment Requests", icon: "calendar", active: section === "requests", badge: appointments.length, onClick: () => go("requests") },
        { label: "My Profile", icon: "profile", active: section === "profile", onClick: () => go("profile") },
        { label: "Find a Doctor", icon: "search", href: "/" },
      ]}
    >
      <section id="overview" className="scroll-mt-24">
        <StatCards stats={stats} />
      </section>
      {notice && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-5">
        <section id="requests" className="scroll-mt-24 lg:col-span-3">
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
                        <button className="btn btn-sm" disabled={busyId === a.id} onClick={() => setStatus(a, "APPROVED")}>Approve</button>
                      )}
                      {status === "APPROVED" && (
                        <button className="btn btn-sm" disabled={busyId === a.id} onClick={() => setStatus(a, "COMPLETED")}>Mark Completed</button>
                      )}
                      {!["CANCELLED", "COMPLETED"].includes(status) && (
                        <button className="btn-outline btn-sm" disabled={busyId === a.id} onClick={() => setStatus(a, "CANCELLED")}>Cancel</button>
                      )}
                    </>
                  )} />
                );
              })}
          </div>
        </section>

        <section id="profile" className="card scroll-mt-24 rounded-2xl shadow-md lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">{profile ? "Edit My Doctor Profile" : "Create My Doctor Profile"}</h2>
          <p className="mt-1 text-sm text-slate-500">This is what patients see on the home page.</p>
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
                <label className="label" htmlFor="fee">Fee (৳) *</label>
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
      </div>
    </DashboardShell>
  );
}

export default function DoctorDashboardPage() {
  return <PrivateRoute roles={["DOCTOR", "ADMIN"]}><DoctorDashboard /></PrivateRoute>;
}
