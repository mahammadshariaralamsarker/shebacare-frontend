import Link from "next/link";

export const metadata = {
  title: "About ShebaCare — Doctor Appointment Booking",
  description: "ShebaCare helps patients in Bangladesh find doctors, book a time slot, pay online and track confirmation.",
};

const VALUES = [
  ["Transparent fees", "Every doctor profile shows the consultation fee, experience, location and available days before you book — no surprises."],
  ["No double-booking", "One slot, one patient. The server checks existing appointments, so your booked time is protected."],
  ["Prepared doctors", "Patient name, phone, age, address, reference and symptoms travel with the booking, so the doctor is ready before you arrive."],
  ["Secure payment", "Fees are paid through Stripe checkout and verified on the server before an appointment counts as paid. Promo codes apply a clear discount."],
];

const PANELS = [
  ["Patient Panel", "Book appointments, apply promo codes, pay online, see payment history and track every visit's status."],
  ["Doctor Panel", "Manage your public profile, approve or complete appointment requests, and see your earnings summary."],
  ["Admin Panel", "Manage users and doctors, publish offers and notices, follow up patients by mail, and keep the full payments ledger."],
];

export default function AboutPage() {
  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x py-14 sm:py-20">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">
            About ShebaCare
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">
            Doctor appointments in Bangladesh, made simple.
          </h1>
          <p className="mt-4 max-w-2xl text-brand-50/90">
            Booking a doctor usually means phone calls, uncertain serials, and no clear idea of the
            fee or available time. ShebaCare fixes that: patients browse doctors, pick a real time
            slot, pay online, and the doctor confirms or declines — with every step visible in a dashboard.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/doctors" className="btn bg-white !text-brand-900 hover:bg-brand-50">Find a Doctor</Link>
            <Link href="/contact" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Contact Us</Link>
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Our mission</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-slate-600">
          We believe getting healthcare should start with clarity, not confusion. ShebaCare brings
          patients, doctors and clinic admins onto one platform: search and specialty filters to find
          the right doctor, a booking form that collects the details a doctor actually needs, online
          payment with promo-code discounts, and honest status tracking from pending to completed.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {VALUES.map(([t, d]) => (
            <div key={t} className="card">
              <h3 className="font-bold text-brand-700">{t}</h3>
              <p className="mt-1 text-sm text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-50/60 py-14">
        <div className="container-x">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">One platform, three panels</h2>
          <p className="mt-2 max-w-xl text-sm text-slate-500">Each role gets its own dashboard with only the tools it needs.</p>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PANELS.map(([t, d]) => (
              <div key={t} className="card bg-gradient-to-b from-white to-brand-50/50">
                <h3 className="font-bold text-brand-700">{t}</h3>
                <p className="mt-1 text-sm text-slate-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-14">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-12 text-center text-white">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Your health cannot wait. Book today.</h2>
          <p className="mx-auto mt-2 max-w-lg text-brand-50/90">
            Create a free account, pick your doctor and slot, apply a promo code if you have one,
            and get confirmed — all in a few minutes.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn bg-white !text-brand-900 hover:bg-brand-50">Create free account</Link>
            <Link href="/doctors" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Browse doctors</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
