"use client";
import { StatusBadge, formatDate } from "./ui";

// One appointment row, reused by patient / doctor / admin views.
// `actions` is whatever buttons the current role is allowed to see.
export default function AppointmentCard({ appt, showPatient = false, actions }) {
  const doctorName = appt.doctor?.user?.name || appt.doctor?.name || "Doctor";
  const patientName = appt.patientName || appt.patient?.name;
  const details = [
    ["Patient", patientName],
    ["Phone", appt.phone],
    ["Age", appt.age != null ? `${appt.age} years` : null],
    ["Gender", appt.gender],
    ["Address / Area", appt.address],
    ["Reference", appt.reference],
    ["Reason / Symptoms", appt.reason],
  ].filter(([, v]) => v);
  return (
    <article className="card rounded-2xl !p-4 shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900">{doctorName}</h3>
          <p className="text-sm text-brand-700">{appt.doctor?.specialty || ""}</p>
          {showPatient && appt.patient?.email && (
            <p className="text-sm text-slate-500">Account: {appt.patient.name} ({appt.patient.email})</p>
          )}
        </div>
        <div className="flex gap-1.5">
          <StatusBadge value={appt.status} />
          <StatusBadge value={appt.paymentStatus} />
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-600">
        {formatDate(appt.date)} · {appt.timeSlot}
        {appt.doctor?.fee != null && <> · Fee ৳{appt.doctor.fee}</>}
      </p>
      {details.length > 0 && (
        <dl className="mt-3 grid gap-2 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
              <dd className="font-medium text-slate-700">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}
