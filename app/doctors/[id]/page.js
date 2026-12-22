"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ErrorBox, Loading } from "@/components/ui";

const TIME_SLOTS = ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM", "08:00 PM"];

export default function DoctorDetailsPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api(`/api/doctors/${id}`)
      .then((res) => setDoctor(unwrap(res)))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const today = new Date().toISOString().slice(0, 10);

  async function onBook(e) {
    e.preventDefault();
    setFormError("");
    // Client-side validation first (the server validates again and also
    // enforces the no-double-booking rule).
    if (!date) return setFormError("Please choose a date.");
    if (date < today) return setFormError("Date cannot be in the past.");
    if (!timeSlot) return setFormError("Please choose a time slot.");
    if (reason.trim().length < 5) return setFormError("Please write a short reason (at least 5 characters).");

    if (!user) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    setSubmitting(true);
    try {
      await api("/api/appointments", {
        method: "POST",
        body: { doctorId: doctor.id, date, timeSlot, reason: reason.trim() },
      });
      router.push("/dashboard");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="container-x py-10"><Loading text="Loading doctor..." /></div>;
  if (error || !doctor) {
    return (
      <div className="container-x py-10">
        <ErrorBox message={error || "Doctor not found."} />
        <Link href="/" className="btn-outline mt-4">Back to doctors</Link>
      </div>
    );
  }

  const name = doctor.user?.name || doctor.name || "Doctor";
  const days = Array.isArray(doctor.availableDays) ? doctor.availableDays.join(", ") : doctor.availableDays;

  return (
    <div className="container-x py-10">
      <Link href="/" className="text-sm font-medium text-brand-700 hover:underline">← All doctors</Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <div className="flex items-start gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-2xl font-bold text-brand-700">
              {name.replace(/^Dr\.?\s*/i, "").charAt(0) || "D"}
            </span>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{name}</h1>
              <p className="font-medium text-brand-700">{doctor.specialty}</p>
              {doctor.user?.email && <p className="text-sm text-slate-500">{doctor.user.email}</p>}
            </div>
            <span className="ml-auto rounded-lg bg-brand-50 px-3 py-2 font-bold text-brand-700">৳{doctor.fee ?? "-"}</span>
          </div>
          {doctor.bio && <p className="mt-5 leading-relaxed text-slate-600">{doctor.bio}</p>}
          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            {doctor.experience != null && <div className="rounded-xl bg-slate-50 p-3"><dt className="text-slate-500">Experience</dt><dd className="font-semibold">{doctor.experience} years</dd></div>}
            {doctor.location && <div className="rounded-xl bg-slate-50 p-3"><dt className="text-slate-500">Location</dt><dd className="font-semibold">{doctor.location}</dd></div>}
            {days && <div className="rounded-xl bg-slate-50 p-3"><dt className="text-slate-500">Available days</dt><dd className="font-semibold">{days}</dd></div>}
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-slate-500">Consultation fee</dt><dd className="font-semibold">৳{doctor.fee ?? "-"}</dd></div>
          </dl>
        </section>

        <section className="card h-fit lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">Book an appointment</h2>
          <p className="mt-1 text-sm text-slate-500">Pick a date and slot. You can pay online after booking.</p>
          <form onSubmit={onBook} className="mt-4 space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="date">Date</label>
              <input id="date" type="date" min={today} className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="slot">Time slot</label>
              <select id="slot" className="input" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                <option value="">Select a time slot</option>
                {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="reason">Reason for visit</label>
              <textarea id="reason" rows={3} className="input" placeholder="e.g. Fever and headache for 3 days"
                value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
            <button type="submit" className="btn w-full" disabled={submitting || authLoading}>
              {submitting ? "Booking..." : user ? "Confirm Booking" : "Login to Book"}
            </button>
            {!authLoading && !user && (
              <p className="text-center text-sm text-slate-500">
                You will be sent to login and brought back here.
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
