"use client";
// Shared small pieces: loading / empty / error states, badges, stat cards.

export function Loading({ text = "Loading..." }) {
  return (
    <div aria-busy="true" aria-label={text} className="py-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-full bg-slate-200" />
              <div className="min-w-0 flex-1"><div className="h-4 w-2/3 rounded bg-slate-200" /><div className="mt-2 h-3 w-1/3 rounded bg-slate-100" /></div>
            </div>
            <div className="mt-4 h-3 w-full rounded bg-slate-100" />
            <div className="mt-2 h-3 w-4/5 rounded bg-slate-100" />
            <div className="mt-5 h-9 w-full rounded-xl bg-slate-200" />
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-sm text-slate-500">{text}</p>
    </div>
  );
}

export function Empty({ title = "Nothing here yet", hint }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <p className="font-semibold text-slate-700">{title}</p>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <p className="font-semibold text-red-700">Something went wrong</p>
      <p className="mt-1 text-sm text-red-600">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn mt-4 btn-sm">Retry</button>}
    </div>
  );
}

const STATUS_STYLES = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  CONFIRMED: "bg-emerald-100 text-emerald-800",
  COMPLETED: "bg-sky-100 text-sky-800",
  CANCELLED: "bg-red-100 text-red-700",
  PAID: "bg-emerald-100 text-emerald-800",
  UNPAID: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-700",
  REFUNDED: "bg-purple-100 text-purple-800",
  REFUND_REQUESTED: "bg-purple-100 text-purple-800",
  REQUESTED: "bg-purple-100 text-purple-800",
  PROCESSING: "bg-sky-100 text-sky-800",
  APPROVED_REFUND: "bg-purple-100 text-purple-800",
  REJECTED: "bg-red-100 text-red-700",
  NONE: "bg-slate-100 text-slate-600",
};
export function StatusBadge({ value }) {
  if (!value) return null;
  const key = String(value).toUpperCase();
  return <span className={`badge ${STATUS_STYLES[key] || "bg-slate-100 text-slate-700"}`}>{key}</span>;
}

export function StatCards({ stats }) {
  // Stats shape comes from the backend; render every numeric field it sends
  // with a humanised label, so new counters appear without frontend changes.
  const entries = Object.entries(stats || {}).filter(
    ([, v]) => typeof v === "number" || (typeof v === "string" && v !== "")
  );
  if (!entries.length) return null;
  const label = (k) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {entries.slice(0, 8).map(([k, v]) => (
        <div key={k} className="card !p-4">
          <p className="text-2xl font-bold text-brand-700">{v}</p>
          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">{label(k)}</p>
        </div>
      ))}
    </div>
  );
}

export function formatMoney(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `BDT ${n.toLocaleString("en-IN")}` : "BDT -";
}

export function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
