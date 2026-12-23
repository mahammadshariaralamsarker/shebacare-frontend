"use client";
import { useCallback, useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import { ErrorBox, Loading, StatusBadge, formatDate, formatMoney } from "@/components/ui";
import { api, asList, unwrap } from "@/lib/api";

function MyPayments() {
  const [data, setData] = useState({ summary: {}, transactions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await api("/api/payments/my");
      const d = unwrap(res) || {};
      setData({ summary: d.summary || {}, transactions: Array.isArray(d.transactions) ? d.transactions : asList(res) });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const paidTx = data.transactions.filter((t) => String(t.paymentStatus || t.status).toUpperCase() === "PAID");
  const totalPaid = data.summary.totalPaid ?? data.summary.totalIncome ?? data.summary.totalAmount
    ?? paidTx.reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const totalDiscount = data.summary.totalDiscount
    ?? data.transactions.reduce((s, t) => s + (Number(t.discount) || 0), 0);

  return (
    <AccountShell title="My Payments" subtitle="Payment history, discounts and refunds.">
      {loading ? <Loading text="Loading payments..." />
        : error ? <ErrorBox message={error} onRetry={load} />
        : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{formatMoney(totalPaid)}</p><p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Total Paid</p></div>
              <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{formatMoney(totalDiscount)}</p><p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Discount Saved</p></div>
              <div className="card !p-4"><p className="text-2xl font-bold text-brand-700">{paidTx.length}</p><p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">Paid Appointments</p></div>
            </div>
            <div className="card mt-4 overflow-x-auto !p-0">
              {data.transactions.length === 0
                ? <p className="px-4 py-10 text-center text-sm text-slate-500">No payments yet. When you pay for an appointment, it will appear here.</p>
                : (
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-brand-50 text-brand-800"><tr>
                      <th className="px-4 py-3">Date</th><th className="px-4 py-3">Doctor</th><th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Discount / Promo</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Refund</th>
                    </tr></thead>
                    <tbody>
                      {data.transactions.map((t) => (
                        <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="px-4 py-3">{formatDate(t.paidAt || t.date || t.createdAt)}</td>
                          <td className="px-4 py-3">{t.doctor?.user?.name || t.doctor?.name || "-"}</td>
                          <td className="px-4 py-3 font-semibold">{formatMoney(t.amount ?? 0)}</td>
                          <td className="px-4 py-3">{t.discount ? `−${formatMoney(t.discount)}` : "-"}{t.promoCode && <span className="badge ml-1 bg-brand-50 text-brand-700">{t.promoCode}</span>}</td>
                          <td className="px-4 py-3">{t.paymentMethod || "-"}</td>
                          <td className="px-4 py-3"><StatusBadge value={t.paymentStatus || t.status} /></td>
                          <td className="px-4 py-3">{t.refundStatus && String(t.refundStatus).toUpperCase() !== "NONE" ? <StatusBadge value={t.refundStatus} /> : "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </div>
          </>
        )}
    </AccountShell>
  );
}
export default function Page() { return <MyPayments />; }
