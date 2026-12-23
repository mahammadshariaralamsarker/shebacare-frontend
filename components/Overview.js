"use client";
// Reusable dashboard-overview pieces shared by patient / doctor / admin:
// stat cards, CSS bar charts, simple appointment lists and quick actions.
// Everything is defensive: empty / missing data renders an empty state,
// never a crash.
import Link from "next/link";
import { StatusBadge, formatDate } from "./ui";

const GRID_COLS = {
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
  5: "md:grid-cols-3 xl:grid-cols-5",
  6: "md:grid-cols-3 xl:grid-cols-6",
};

// items: [{ label, value, hint? }]
export function OverviewCards({ items = [] }) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return null;
  const cols = GRID_COLS[list.length] || "md:grid-cols-3 xl:grid-cols-5";
  return (
    <div className={`grid grid-cols-2 gap-4 ${cols}`}>
      {list.map((item) => (
        <div key={item.label} className="card !p-4">
          <p className="break-words text-xl font-bold text-brand-700 sm:text-2xl">{item.value ?? 0}</p>
          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">{item.label}</p>
          {item.hint && <p className="mt-1 text-xs text-slate-400">{item.hint}</p>}
        </div>
      ))}
    </div>
  );
}

// rows: [{ label, value, display? }] — plain CSS bars, no chart library.
export function BarChart({ title, rows = [], emptyText = "No data yet." }) {
  const list = (rows || []).filter(Boolean);
  const max = Math.max(1, ...list.map((r) => Number(r.value) || 0));
  return (
    <section className="card">
      <h3 className="font-bold text-slate-900">{title}</h3>
      {list.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {list.map((row) => {
            const value = Number(row.value) || 0;
            return (
              <div key={row.label} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 truncate sm:w-36 font-medium text-slate-600" title={row.label}>{row.label}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${value > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0}%` }}
                  />
                </div>
                <span className="min-w-10 shrink-0 text-right font-semibold text-slate-700">
                  {row.display ?? value}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// items: appointment-like objects. Title comes from item.title when the
// caller sets it, otherwise the doctor / patient name on the record.
// renderMeta(item) returns the small line under the title.
export function RecentAppointments({ title, items = [], emptyText = "No appointments yet.", renderMeta }) {
  const list = (items || []).filter(Boolean);
  return (
    <section className="card">
      <h3 className="font-bold text-slate-900">{title}</h3>
      {list.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {list.map((a, i) => {
            const heading = a.title || a.doctor?.user?.name || a.doctor?.name
              || a.patientName || a.patient?.name || "Appointment";
            const meta = renderMeta ? renderMeta(a) : (a.doctor?.specialty || a.timeSlot || "");
            return (
              <li key={a.id || i} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{heading}</p>
                  {meta && <p className="text-sm text-slate-500">{meta}</p>}
                  <p className="text-xs text-slate-400">
                    {formatDate(a.date)}{a.timeSlot ? ` · ${a.timeSlot}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <StatusBadge value={a.status} />
                  {a.paymentStatus && <StatusBadge value={a.paymentStatus} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// items: [{ label, href? , onClick? }] — href renders a link, onClick a button.
export function QuickActions({ title = "Quick Actions", items = [] }) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return null;
  return (
    <section className="card">
      <h3 className="font-bold text-slate-900">{title}</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {list.map((item) => item.href ? (
          <Link key={item.label} href={item.href} className="btn-outline btn-sm">{item.label}</Link>
        ) : (
          <button key={item.label} type="button" className="btn-outline btn-sm" onClick={item.onClick}>
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}

// Appointments-by-status rows in a stable, readable order (unknown
// statuses, if the backend ever adds one, are appended at the end).
const STATUS_ORDER = ["PENDING", "APPROVED", "CONFIRMED", "COMPLETED", "CANCELLED"];
export function statusRows(appointments = []) {
  const counts = {};
  (appointments || []).forEach((a) => {
    const key = String(a?.status || "UNKNOWN").toUpperCase();
    counts[key] = (counts[key] || 0) + 1;
  });
  const keys = [
    ...STATUS_ORDER.filter((k) => counts[k]),
    ...Object.keys(counts).filter((k) => !STATUS_ORDER.includes(k)),
  ];
  return keys.map((k) => ({ label: k, value: counts[k], display: counts[k] }));
}
