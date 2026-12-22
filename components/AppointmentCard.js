"use client";
import { StatusBadge, formatDate } from "./ui";

// One appointment row, reused by patient / doctor / admin views.
// `actions` is whatever buttons the current role is allowed to see.
export default function AppointmentCard({ appt, showPatient = false, actions }) {
  const doctorName = appt.doctor?.user?.name || appt.doctor?.name || "Doctor";
  return (
    <article className="card !p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900">{doctorName}</h3>
          <p className="text-sm text-brand-700">{appt.doctor?.specialty || ""}</p>
          {showPatient && appt.patient && (
            <p className="text-sm text-slate-500">Patient: {appt.patient.name} ({appt.patient.email})</p>
          )}
        </div>
        <div className="flex gap-1.5">
          <StatusBadge value={appt.status} />
          <StatusBadge value={appt.paymentStatus} />
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        {formatDate(appt.date)} · {appt.timeSlot}
        {appt.doctor?.fee != null && <> · Fee ৳{appt.doctor.fee}</>}
      </p>
      {appt.reason && <p className="mt-1 text-sm text-slate-500">Reason: {appt.reason}</p>}
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}
