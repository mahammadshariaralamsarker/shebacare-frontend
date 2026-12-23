import Link from "next/link";

export default function DoctorCard({ doctor }) {
  const name = doctor.user?.name || doctor.name || "Doctor";
  const days = Array.isArray(doctor.availableDays)
    ? doctor.availableDays.join(", ")
    : doctor.availableDays;
  return (
    <article className="card flex flex-col transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-bold text-brand-700">
          {name.replace(/^Dr\.?\s*/i, "").charAt(0) || "D"}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-bold text-slate-900">{name}</h3>
          <p className="break-words text-sm font-medium text-brand-700">{doctor.specialty || "General"}</p>
        </div>
        <span className="ml-auto shrink-0 whitespace-nowrap rounded-lg bg-slate-50 px-2 py-1 text-sm font-bold text-slate-800">
          BDT {doctor.fee ?? "-"}
        </span>
      </div>

      {doctor.bio && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{doctor.bio}</p>}

      <dl className="mt-3 space-y-1 text-sm text-slate-500">
        {doctor.experience != null && <div>Experience: <span className="text-slate-700">{doctor.experience} years</span></div>}
        {doctor.location && <div>Location: <span className="text-slate-700">{doctor.location}</span></div>}
        {days && <div>Available: <span className="text-slate-700">{days}</span></div>}
      </dl>

      <Link href={`/doctors/${doctor.id}`} className="btn mt-4 w-full">View & Book Appointment</Link>
    </article>
  );
}
