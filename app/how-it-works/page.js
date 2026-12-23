"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, unwrap } from "@/lib/api";

const PATIENT_STEPS = [
  ["1", "Find your doctor", "Search by doctor name or specialty, filter by department, and sort by fee or experience — handled on the server for fast results."],
  ["2", "Book a time slot", "Open a doctor profile, choose an available date and time, and add patient details — name, phone, age, gender, address, reference and symptoms."],
  ["3", "Apply a promo code & pay", "Have an offer code? Apply it while booking to save on the fee, then pay securely online with Stripe."],
  ["4", "Get confirmed & track", "The doctor reviews and confirms your appointment. Track pending, confirmed, completed or cancelled status — and payment status — from your dashboard."],
];
const DOCTOR_STEPS = [
  ["1", "Get listed", "Register and contact the admin to set up your doctor profile — specialty, fee, experience, location and available days."],
  ["2", "Receive requests", "Appointment requests arrive in your doctor panel with full patient details, so you can prepare before the visit."],
  ["3", "Confirm or complete", "Confirm upcoming visits, mark completed appointments, and keep your profile and availability up to date."],
];
const ADMIN_STEPS = [
  ["1", "Manage users & doctors", "Admins manage accounts and roles, block or unblock users, and keep doctor profiles accurate."],
  ["2", "Monitor appointments & payments", "Every booking and payment across the platform is visible in one panel, with live status tracking."],
  ["3", "Publish offers & notices", "Promo codes and announcements are published from the admin panel and appear on the public pages right away."],
];

function statValue(stats, loading, error, key) {
  if (loading) return "…";
  if (error || !stats) return "—";
  const v = stats[key];
  if (Array.isArray(v)) return String(v.length);
  return v != null ? String(v) : "—";
}

export default function HowItWorksPage() {
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  const loadStats = useCallback(async () => {
    setStatsLoading(true); setStatsError("");
    try {
      const res = await api("/api/stats");
      setStats(unwrap(res));
    } catch (e) { setStatsError(e.message); } finally { setStatsLoading(false); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const specialtiesCount = stats?.specialtiesCount ?? (Array.isArray(stats?.specialties) ? stats.specialties.length : null);
  const strip = [
    [statValue(stats, statsLoading, statsError, "doctors"), "Doctors listed"],
    [statsLoading ? "…" : statsError || specialtiesCount == null ? "—" : String(specialtiesCount), "Specialties covered"],
    [statValue(stats, statsLoading, statsError, "appointments"), "Appointments booked"],
    [statValue(stats, statsLoading, statsError, "offers"), "Active offers"],
  ];

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x py-12 sm:py-16">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">
            How ShebaCare Works
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">From finding a doctor to a confirmed appointment</h1>
          <p className="mt-3 max-w-2xl text-brand-50/90">
            Patients book, doctors confirm, admins keep everything running — one platform, three
            panels, and a server-side rule that prevents double-booking.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/doctors" className="btn bg-white !text-brand-900 hover:bg-brand-50">Find a Doctor</Link>
            <Link href="/register" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Create free account</Link>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white" aria-label="ShebaCare in numbers">
        <div className="container-x grid grid-cols-2 gap-4 py-8 text-center lg:grid-cols-4">
          {strip.map(([v, l]) => (
            <div key={l}><p className="text-3xl font-extrabold text-brand-700">{v}</p><p className="mt-1 text-sm text-slate-500">{l}</p></div>
          ))}
        </div>
        {statsError && (
          <p className="container-x pb-6 text-center text-sm text-slate-500">
            Live numbers are unavailable right now.{" "}
            <button onClick={loadStats} className="font-semibold text-brand-700 hover:underline">Retry</button>
          </p>
        )}
      </section>

      <section className="container-x py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">For patients</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">Four simple steps from search to a confirmed, paid appointment.</p>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PATIENT_STEPS.map(([n, t, d]) => (
            <div key={n} className="card text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-xl font-extrabold text-brand-700">{n}</span>
              <h3 className="mt-3 font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-50/60 py-14">
        <div className="container-x">
          <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">For doctors</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">Get listed, receive prepared patients, and manage your schedule from your own panel.</p>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {DOCTOR_STEPS.map(([n, t, d]) => (
              <div key={n} className="card text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-xl font-extrabold text-brand-700">{n}</span>
                <h3 className="mt-3 font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">For admins</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">Full control of users, appointments, payments, offers and notices.</p>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {ADMIN_STEPS.map(([n, t, d]) => (
            <div key={n} className="card text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-xl font-extrabold text-brand-700">{n}</span>
              <h3 className="mt-3 font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x pb-14">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-12 text-center text-white">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Your health cannot wait. Book today.</h2>
          <p className="mx-auto mt-2 max-w-lg text-brand-50/90">Create a free account, pick your doctor and slot, and get confirmed — all in a few minutes.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/doctors" className="btn bg-white !text-brand-900 hover:bg-brand-50">Browse doctors</Link>
            <Link href="/faq" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Read the FAQ</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
