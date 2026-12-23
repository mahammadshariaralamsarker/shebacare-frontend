"use client";
import { StatusBadge, formatDate, formatMoney } from "./ui";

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

  // Payment fields are optional (older appointments may not have them).
  const refund = appt.refundStatus && String(appt.refundStatus).toUpperCase() !== "NONE"
    ? String(appt.refundStatus).toUpperCase() : null;
  const isPaid = String(appt.paymentStatus || "").toUpperCase() === "PAID";
  const payment = [
    [isPaid ? "Amount paid" : "Amount payable", appt.amount != null ? formatMoney(appt.amount) : null],
    ["Discount", appt.discount ? `−${formatMoney(appt.discount)}` : null],
    ["Promo code", appt.promoCode],
    ["Payment method", appt.paymentMethod],
    ["Paid at", appt.paidAt ? formatDate(appt.paidAt) : null],
    ["Refund status", refund],
  ].filter(([, v]) => v);

  return (
    <article className="card h-full w-full rounded-2xl !p-5 shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words font-bold text-slate-900">{doctorName}</h3>
          <p className="text-sm text-brand-700">{appt.doctor?.specialty || ""}</p>
          {showPatient && appt.patient?.email && (
            <p className="break-all text-sm text-slate-500">Account: {appt.patient.name} ({appt.patient.email})</p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {/* status can be PAID after Stripe verify; don't show it twice */}
          <StatusBadge value={String(appt.status || "").toUpperCase() === "PAID" ? "CONFIRMED" : appt.status} />
          {String(appt.paymentStatus || "").toUpperCase() !== String(appt.status || "").toUpperCase() && (
            <StatusBadge value={appt.paymentStatus} />
          )}
          {String(appt.status || "").toUpperCase() === "PAID" && <StatusBadge value="PAID" />}
          {refund && <StatusBadge value={refund} />}
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-600">
        {formatDate(appt.date)} · {appt.timeSlot}
        {appt.doctor?.fee != null && appt.amount == null && <> · Fee {formatMoney(appt.doctor.fee)}</>}
        {appt.doctor?.fee != null && appt.amount != null && Number(appt.amount) !== Number(appt.doctor.fee) && (
          <> · Fee {formatMoney(appt.doctor.fee)} → Payable {formatMoney(appt.amount)}</>
        )}
      </p>
      {details.length > 0 && (
        <dl className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
              <dd className="break-words font-medium text-slate-700">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {payment.length > 0 && (
        <dl className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-brand-50/70 p-3 text-sm sm:grid-cols-3">
          {payment.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-brand-700/70">{label}</dt>
              <dd className="break-words font-medium text-slate-700">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}
