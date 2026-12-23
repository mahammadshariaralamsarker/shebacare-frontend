"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, asList, asMeta, unwrap } from "@/lib/api";
import DoctorCard from "@/components/DoctorCard";
import { Empty, ErrorBox, Loading, formatDate } from "@/components/ui";

const PAGE_SIZE = 9;
const SPECIALTY_INFO = {
  Cardiology: ["♥", "Heart, blood pressure & chest pain care"],
  Dermatology: ["◉", "Skin, hair & allergy treatment"],
  Neurology: ["◎", "Brain, nerve & headache care"],
  Orthopedics: ["✚", "Bone, joint & back pain care"],
  Pediatrics: ["☺", "Health care for babies & children"],
  Gynecology: ["♀", "Women's health & pregnancy care"],
  "General Medicine": ["✦", "Fever, cold & everyday health problems"],
  Dentistry: ["⬡", "Teeth, gum & oral health care"],
  ENT: ["◐", "Ear, nose & throat treatment"],
  Psychiatry: ["☾", "Mental health & counselling support"],
};
function normalizeSpecialties(stats) {
  const list = Array.isArray(stats?.specialties) ? stats.specialties : [];
  return list
    .map((x) => (typeof x === "string" ? { name: x, doctorCount: null } : x))
    .filter((x) => x && x.name);
}
function statValue(stats, loading, error, key) {
  if (loading) return "…";
  if (error || !stats) return "—";
  const v = stats[key];
  if (Array.isArray(v)) return String(v.length);
  return v != null ? String(v) : "—";
}
const STEPS = [
  ["1", "Find your doctor", "Search by doctor name or specialty, filter by department, and sort by fee or experience — handled on the server for fast results."],
  ["2", "Book a time slot", "Open a doctor profile, choose an available date and time, and add patient details — name, phone, age, gender, address, reference and symptoms."],
  ["3", "Pay & get confirmed", "Pay securely online with Stripe. The doctor reviews and confirms your appointment, and you track its status from your dashboard."],
];
const FEATURES = [
  ["🛡", "No double-booking", "One slot, one patient. The system checks existing appointments on the server, so the same doctor time can never be booked twice."],
  ["💳", "Secure online payment", "Appointment fees are paid through Stripe checkout with server-side verification — payment status is recorded against your booking."],
  ["🔑", "Easy, secure login", "Sign in with email & password or one click with Google. JWT-protected private routes keep every panel safe."],
  ["🗂", "Complete patient details", "Every booking carries patient name, phone, age, gender, address, reference and reason — so the doctor is prepared before you arrive."],
  ["🔎", "Smart search & filters", "Search, specialty filter, sorting by fee or experience, and pagination — doctors stay easy to find as the list grows."],
  ["📊", "Live status tracking", "Pending, confirmed, completed or cancelled — appointment and payment status stay visible in your panel."],
];
const PANELS = [
  ["Patient Panel", "Book appointments, see upcoming visits, payment status and full booking details in one personal dashboard.", "/register"],
  ["Doctor Panel", "Doctors see appointments with patient details, confirm or complete visits, and manage profile and availability.", "/login"],
  ["Admin Panel", "Admins manage users and roles, block or unblock accounts, and monitor appointments and payments across the platform.", "/login"],
];
const HEALTH_TIPS = [
  ["💧", "Drink enough water", "Keep a water bottle with you and sip through the day, especially in hot weather."],
  ["🚶", "Move every day", "A daily walk or light activity, as you are able, is a simple healthy habit."],
  ["😴", "Sleep well", "A regular sleep routine helps you feel rested and focused during the day."],
  ["🥗", "Eat balanced meals", "Include vegetables, fruits and home-cooked food in your regular meals where possible."],
  ["🧼", "Wash your hands", "Washing hands with soap before eating and after coming home is a basic protective habit."],
  ["🩺", "Regular check-ups", "Talk to a doctor about check-ups that are right for your age and health history."],
];
const DEMO_TESTIMONIALS = [
  ["Demo Patient A", "Booking took a few minutes and I could see my appointment status from the dashboard. (Sample text)"],
  ["Demo Patient B", "I liked seeing the doctor's fee and available days before confirming my slot. (Sample text)"],
  ["Demo Doctor C", "Appointment requests come with patient details, so I can prepare before the visit. (Sample text)"],
];
const FAQS = [
  ["How do I book an appointment?", "Create a free account (or log in with Google), find a doctor from the list, open the profile, choose a date and time slot, fill in the patient details and confirm. You can then pay online to complete the booking."],
  ["Can the same time slot be booked by two patients?", "No. ShebaCare checks existing bookings on the server before saving, so a doctor's slot can only be taken by one patient. If a slot is already taken, you will be asked to pick another time."],
  ["How does payment work?", "After booking, you are taken to a secure Stripe checkout. Once payment succeeds, it is verified on the server and marked as paid against your appointment."],
  ["What patient information do I need to give?", "Patient name and phone number are required. Age, gender, address/area, reference (how you heard about the doctor) and the reason or symptoms help the doctor prepare."],
  ["How will I know my appointment is confirmed?", "Log in and open your patient dashboard. Every appointment shows its current status — pending, confirmed, completed or cancelled — with doctor, date, time and payment status."],
  ["I am a doctor. How do I join?", "Register an account and contact the admin to get a doctor profile with your specialty, fee, experience and available days. Once listed, patients can find and book you from this page."],
];

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  const [offers, setOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(true);
  const [offersError, setOffersError] = useState("");
  const [notices, setNotices] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticesError, setNoticesError] = useState("");
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState("");
  const [newsletterBusy, setNewsletterBusy] = useState(false);

  // Stats, offers & notices are live data from the backend / admin panel.
  // No hardcoded counts or fallback content: each section shows its own
  // loading / empty / error state.
  const loadStats = useCallback(async () => {
    setStatsLoading(true); setStatsError("");
    try {
      const res = await api("/api/stats");
      setStats(unwrap(res));
    } catch (e) { setStatsError(e.message); } finally { setStatsLoading(false); }
  }, []);
  const loadOffers = useCallback(async () => {
    setOffersLoading(true); setOffersError("");
    try {
      const res = await api("/api/offers");
      setOffers(asList(res));
    } catch (e) { setOffersError(e.message); } finally { setOffersLoading(false); }
  }, []);
  const loadNotices = useCallback(async () => {
    setNoticesLoading(true); setNoticesError("");
    try {
      const res = await api("/api/notices");
      setNotices(asList(res));
    } catch (e) { setNoticesError(e.message); } finally { setNoticesLoading(false); }
  }, []);
  useEffect(() => { loadStats(); loadOffers(); loadNotices(); }, [loadStats, loadOffers, loadNotices]);

  const specialties = normalizeSpecialties(stats);
  const specialtiesCount = stats?.specialtiesCount ?? (Array.isArray(stats?.specialties) ? stats.specialties.length : null);
  const specialtyOptions = specialties.length
    ? specialties.map((x) => x.name)
    : [...new Set(doctors.map((d) => d.specialty).filter(Boolean))];
  if (specialty && !specialtyOptions.includes(specialty)) specialtyOptions.unshift(specialty);

  async function copyCode(code) {
    try { await navigator.clipboard.writeText(code); setCopiedCode(code); }
    catch { setCopiedCode(""); }
    setTimeout(() => setCopiedCode(""), 2000);
  }

  async function subscribeNewsletter(e) {
    e.preventDefault();
    setNewsletterMsg("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      return setNewsletterMsg("Please enter a valid email address.");
    }
    setNewsletterBusy(true);
    try {
      await api("/api/newsletter", { method: "POST", body: { email: newsletterEmail.trim() } });
      setNewsletterMsg("Subscribed! Health tips and offers will be sent to your email.");
      setNewsletterEmail("");
    } catch (err) {
      setNewsletterMsg(err.message || "Subscription failed. Please try again.");
    } finally { setNewsletterBusy(false); }
  }

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params = new URLSearchParams({ page, limit: PAGE_SIZE, sort });
    if (search.trim()) params.set("search", search.trim());
    if (specialty) params.set("specialty", specialty);
    try {
      const res = await api(`/api/doctors?${params.toString()}`);
      setDoctors(asList(res)); setMeta(asMeta(res, page));
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [search, specialty, sort, page]);

  const firstLoad = useRef(true);
  useEffect(() => { if (firstLoad.current) { firstLoad.current = false; load(); return; } const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  function change(setter) { return (e) => { setter(e.target.value); setPage(1); }; }
  function submitHeroSearch(e) {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/doctors?search=${encodeURIComponent(q)}` : "/doctors");
  }

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x grid grid-cols-1 items-center gap-10 py-14 sm:py-20 lg:grid-cols-2">
          <div>
            <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">ShebaCare · Doctor Appointment Platform</p>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">Book a doctor appointment in minutes, not hours.</h1>
            <p className="mt-4 max-w-xl text-brand-50/90">Find the right specialist, choose a time that suits you, share your patient details, pay securely online and track confirmation — patient, doctor and admin, all in one place.</p>
            <form className="mt-6 flex max-w-lg overflow-hidden rounded-xl bg-white p-1.5 shadow-lg" onSubmit={submitHeroSearch}>
              <input className="w-full min-w-0 px-3 text-sm text-slate-800 outline-none" placeholder="Search doctor name or specialty…" value={search} onChange={change(setSearch)} aria-label="Search doctors" />
              <button type="submit" className="btn shrink-0 !px-3 sm:!px-4">Find a Doctor</button>
            </form>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/doctors" className="btn bg-white !text-brand-900 hover:bg-brand-50">Browse Doctors</Link>
              <Link href="/register" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Create free account</Link>
            </div>
            <p className="mt-4 text-xs text-brand-50/80">✓ No double-booking &nbsp;·&nbsp; ✓ Secure Stripe payment &nbsp;·&nbsp; ✓ Google login</p>
          </div>
          <div className="hidden lg:block">
            <div className="rounded-3xl bg-white/10 p-6 backdrop-blur">
              <p className="text-sm font-semibold uppercase tracking-widest text-brand-100">How booking works</p>
              <div className="mt-4 space-y-4">
                {STEPS.map(([n, t, d]) => (
                  <div key={n} className="flex gap-4 rounded-2xl bg-white p-4 text-slate-800 shadow-card">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white">{n}</span>
                    <div><p className="font-bold">{t}</p><p className="mt-0.5 text-sm text-slate-500">{d}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-amber-50" aria-label="Notices">
        <div className="container-x space-y-2 py-4">
          {noticesLoading ? (
            <p className="text-sm text-amber-900">Loading notices…</p>
          ) : noticesError ? (
            <p className="text-sm text-amber-900">
              Notices could not be loaded.{" "}
              <button onClick={loadNotices} className="font-semibold underline">Retry</button>
            </p>
          ) : notices.length === 0 ? (
            <p className="text-sm text-amber-900">No notices right now.</p>
          ) : (
            notices.slice(0, 3).map((n) => (
              <p key={n.id || n.title} className="text-sm text-amber-900">
                <span className="mr-2 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold uppercase tracking-wide">Notice</span>
                <span className="font-semibold">{n.title}</span>
                {n.body && <span> — {n.body}</span>}
                {n.createdAt && <span className="text-amber-700"> ({formatDate(n.createdAt)})</span>}
              </p>
            ))
          )}
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="container-x grid grid-cols-2 gap-4 py-8 text-center lg:grid-cols-4">
          {[
            [statValue(stats, statsLoading, statsError, "doctors"), "Doctors listed"],
            [statsLoading ? "…" : statsError || specialtiesCount == null ? "—" : String(specialtiesCount), "Specialties covered"],
            [statValue(stats, statsLoading, statsError, "appointments"), "Appointments booked"],
            [statValue(stats, statsLoading, statsError, "offers"), "Active offers"],
          ].map(([v, l]) => (
            <div key={l}><p className="text-3xl font-extrabold text-brand-700">{v}</p><p className="mt-1 text-sm text-slate-500">{l}</p></div>
          ))}
        </div>
      </section>

      <section className="container-x py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">How ShebaCare works</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">From finding a doctor to a confirmed, paid appointment — three simple steps.</p>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="card text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-xl font-extrabold text-brand-700">{n}</span>
              <h3 className="mt-3 font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-50/60 py-14">
        <div className="container-x">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Browse by specialty</h2>
          <p className="mt-2 max-w-xl text-sm text-slate-500">Tap a department to see the doctors available in it.</p>
          <div className="mt-8">
            {statsLoading ? <Loading text="Loading specialties..." />
              : statsError ? <ErrorBox message={statsError} onRetry={loadStats} />
              : specialties.length === 0 ? <Empty title="No specialties yet" hint="Specialties will appear here once doctors are listed on ShebaCare." />
              : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {specialties.map((sp) => {
                    const [icon, desc] = SPECIALTY_INFO[sp.name] || ["✦", `Specialist doctors for ${sp.name} care`];
                    const count = sp.doctorCount ?? sp.count ?? null;
                    return (
                      <Link key={sp.name} href={`/doctors?specialty=${encodeURIComponent(sp.name)}`}
                        className="card block !p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-lg text-brand-700">{icon}</span>
                        <p className="mt-2 font-bold text-slate-900">{sp.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
                        {count != null && <p className="mt-2 text-xs font-semibold text-brand-700">{count} doctor(s)</p>}
                      </Link>
                    );
                  })}
                </div>
              )}
          </div>
          <Link href="/specialties" className="btn-outline btn-sm mt-5">View all specialties</Link>
        </div>
      </section>

      <section id="doctors" className="container-x scroll-mt-20 py-14">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Our Doctors</h2>
            <p className="mt-1 text-sm text-slate-500">Real profiles from the ShebaCare system — open one to see details and book a slot.</p>
          </div>
          <div className="flex items-center gap-3">
            {meta.total != null && <p className="text-sm text-slate-500">{meta.total} doctor(s) found</p>}
            <Link href="/doctors" className="btn-outline btn-sm">View all doctors</Link>
          </div>
        </div>
        <div className="card mt-5 grid grid-cols-1 gap-3 !p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="label" htmlFor="search">Search by name or specialty</label>
            <input id="search" className="input" placeholder="e.g. Rahman or Cardiology" value={search} onChange={change(setSearch)} />
          </div>
          <div>
            <label className="label" htmlFor="specialty">Specialty</label>
            <select id="specialty" className="input" value={specialty} onChange={change(setSpecialty)}>
              <option value="">All specialties</option>
              {specialtyOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={sort} onChange={change(setSort)}>
              <option value="newest">Newest first</option><option value="fee_asc">Fee: low to high</option>
              <option value="fee_desc">Fee: high to low</option><option value="experience">Experience: high to low</option>
            </select>
          </div>
        </div>
        {specialty && (
          <button onClick={() => { setSpecialty(""); setPage(1); }} className="btn-outline btn-sm mt-4">Clear Filter: {specialty} ✕</button>
        )}
        <div className="mt-6">
          {loading ? <Loading text="Loading doctors..." />
            : error ? <ErrorBox message={error} onRetry={load} />
            : doctors.length === 0 ? <Empty title="No doctors found" hint="Try a different search or specialty." />
            : <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}</div>}
        </div>
        {!loading && !error && meta.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous Page</button>
            <span className="text-sm text-slate-600">Page {page} of {meta.totalPages}</span>
            <button className="btn-outline btn-sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next Page</button>
          </div>
        )}
        <div className="mt-8 text-center">
          <Link href="/doctors" className="btn">View all doctors</Link>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-x">
          <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Built for reliable appointments</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">Every feature below is part of how ShebaCare actually works — from booking rules to payment verification.</p>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([icon, t, d]) => (
              <div key={t} className="card">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-xl">{icon}</span>
                <h3 className="mt-3 font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">One platform, three panels</h2>
        <p className="mt-2 max-w-xl text-sm text-slate-500">Each role gets its own dashboard with only the tools it needs.</p>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PANELS.map(([t, d, href]) => (
            <div key={t} className="card flex flex-col bg-gradient-to-b from-white to-brand-50/50">
              <h3 className="font-bold text-brand-700">{t}</h3><p className="mt-1 flex-1 text-sm text-slate-500">{d}</p>
              <Link href={href} className="btn-outline btn-sm mt-4 self-start">Open {t}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-900 py-14 text-white">
        <div className="container-x grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Why choose ShebaCare?</h2>
            <p className="mt-3 text-brand-50/90">No phone queues, no uncertain serials, no showing up to find your slot taken. You see the doctor, the fee and the available days before you book — and the system protects your slot once you do.</p>
            <Link href="/doctors" className="btn mt-6 bg-white !text-brand-900 hover:bg-brand-50">Find your doctor now</Link>
          </div>
          <ul className="space-y-3 text-sm">
            {["Transparent fees and experience on every doctor profile", "Server-side rule prevents double-booking of the same slot", "Patient details and reference shared with the doctor in advance", "Secure Stripe payment with server verification", "Status tracking for patients, doctors and admin", "Works on phone and desktop — fully responsive design"].map((x) => (
              <li key={x} className="flex gap-3 rounded-xl bg-white/10 px-4 py-3"><span className="font-bold text-brand-100">✓</span>{x}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-brand-50/60 py-14" aria-label="Offers and promotions">
        <div className="container-x">
          <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Offers &amp; Promotions</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">Copy a promo code and apply it while booking — the discount is calculated before you pay.</p>
          <div className="mt-8">
            {offersLoading ? <Loading text="Loading offers..." />
              : offersError ? <ErrorBox message={offersError} onRetry={loadOffers} />
              : offers.length === 0 ? <Empty title="No offers right now" hint="There are no active promotions at the moment. Please check back later." />
              : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {offers.map((o) => {
                    const discount = o.discountPercent ?? o.discount ?? o.percent;
                    const expiry = o.expiresAt || o.validUntil || o.expiryDate || o.endDate;
                    return (
                      <div key={o.id || o.code} className="card flex flex-col border-dashed !border-brand-500/50 text-center">
                        {discount != null && <span className="mx-auto rounded-full bg-brand-600 px-3 py-1 text-sm font-extrabold text-white">{discount}% OFF</span>}
                        <h3 className="mt-3 font-bold text-slate-900">{o.title}</h3>
                        {o.description && <p className="mt-1 flex-1 text-sm text-slate-500">{o.description}</p>}
                        {expiry && <p className="mt-1 text-xs text-slate-400">Valid until {formatDate(expiry)}</p>}
                        {o.code && (
                          <div className="mt-4 flex items-center justify-center gap-2">
                            <code className="rounded-lg bg-brand-50 px-3 py-2 font-mono text-sm font-bold tracking-widest text-brand-700">{o.code}</code>
                            <button className="btn btn-sm" onClick={() => copyCode(o.code)}>{copiedCode === o.code ? "Copied ✓" : "Copy Code"}</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
          <div className="mt-8 text-center">
            <Link href="/offers" className="btn-outline">View all offers</Link>
          </div>
        </div>
      </section>

      <section className="container-x py-14" aria-label="Health tips">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Everyday Health Tips</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">General healthy-living reminders. This is general information only, not medical advice — for any health concern, please talk to a doctor.</p>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {HEALTH_TIPS.map(([icon, t, d]) => (
            <div key={t} className="card">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-xl">{icon}</span>
              <h3 className="mt-3 font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-14" aria-label="Demo testimonials">
        <div className="container-x">
          <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Demo Testimonials</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">Sample/demo testimonials for illustration only — these are not real patient reviews.</p>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {DEMO_TESTIMONIALS.map(([name, text]) => (
              <figure key={name} className="card">
                <p className="text-brand-500" aria-hidden="true">★★★★★</p>
                <blockquote className="mt-2 text-sm text-slate-600">“{text}”</blockquote>
                <figcaption className="mt-3 text-sm font-bold text-slate-900">{name} <span className="badge bg-slate-100 text-slate-500">DEMO</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-14" aria-label="Newsletter">
        <div className="card mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900">Get health tips &amp; offers by email</h2>
          <p className="mt-2 text-sm text-slate-500">Subscribe to the ShebaCare newsletter. No spam — only useful updates and promo codes.</p>
          <form onSubmit={subscribeNewsletter} className="mx-auto mt-5 flex max-w-md flex-col gap-2 sm:flex-row" noValidate>
            <input type="email" className="input flex-1" placeholder="Your email address" aria-label="Email address"
              value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} />
            <button type="submit" className="btn shrink-0" disabled={newsletterBusy}>{newsletterBusy ? "Subscribing..." : "Subscribe to Updates"}</button>
          </form>
          {newsletterMsg && <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">{newsletterMsg}</p>}
        </div>
      </section>

      <section className="container-x py-14">
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">Frequently asked questions</h2>
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {FAQS.map(([q, a], i) => (
            <div key={q} className="card !p-0 overflow-hidden">
              <button className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-semibold text-slate-800" onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                {q}<span className="text-brand-600">{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && <p className="border-t border-slate-100 px-5 py-4 text-sm text-slate-500">{a}</p>}
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/faq" className="btn-outline">View all FAQs</Link>
        </div>
      </section>

      <section className="container-x pb-14">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-12 text-center text-white">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Your health cannot wait. Book today.</h2>
          <p className="mx-auto mt-2 max-w-lg text-brand-50/90">Create a free account, pick your doctor and slot, and get confirmed — all in a few minutes.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn bg-white !text-brand-900 hover:bg-brand-50">Create free account</Link>
            <Link href="/doctors" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Browse doctors</Link>
          </div>
        </div>
      </section>

      <section className="bg-slate-900 text-slate-300">
        <div className="container-x grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-lg font-bold text-white">Sheba<span className="text-brand-500">Care</span></p>
            <p className="mt-2 text-sm text-slate-400">Doctor appointments made simple — find, book, pay and get confirmed in one place.</p>
          </div>
          <div>
            <p className="font-semibold text-white">Patients</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/doctors" className="hover:text-white">Find a Doctor</Link></li>
              <li><Link href="/register" className="hover:text-white">Create account</Link></li>
              <li><Link href="/login" className="hover:text-white">Patient login</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">Specialties</p>
            <ul className="mt-3 space-y-2 text-sm">
              {specialties.slice(0, 5).map((sp) => (
                <li key={sp.name}><Link href={`/doctors?specialty=${encodeURIComponent(sp.name)}`} className="hover:text-white">{sp.name}</Link></li>
              ))}
              <li><Link href="/specialties" className="hover:text-white">All Specialties</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">Platform</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/doctors" className="hover:text-white">Doctors</Link></li>
              <li><Link href="/specialties" className="hover:text-white">Specialties</Link></li>
              <li><Link href="/offers" className="hover:text-white">Offers</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How it Works</Link></li>
              <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
              <li><Link href="/about" className="hover:text-white">About ShebaCare</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
