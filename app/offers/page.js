"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, asList } from "@/lib/api";
import { Empty, ErrorBox, Loading, formatDate } from "@/components/ui";

export default function OffersPage() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await api("/api/offers");
      setOffers(asList(res));
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function copyCode(code) {
    try { await navigator.clipboard.writeText(code); setCopiedCode(code); }
    catch { setCopiedCode(""); }
    setTimeout(() => setCopiedCode(""), 2000);
  }

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x py-12 sm:py-16">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">
            ShebaCare Offers
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Offers &amp; Promotions</h1>
          <p className="mt-3 max-w-2xl text-brand-50/90">
            Copy a promo code and apply it while booking — the discount is calculated on your
            appointment fee before you pay.
          </p>
        </div>
      </section>

      <section className="container-x py-10" aria-label="Offers and promotions">
        {loading ? <Loading text="Loading offers..." />
          : error ? <ErrorBox message={error} onRetry={load} />
          : offers.length === 0 ? (
            <Empty title="No offers right now" hint="There are no active promotions at the moment. Please check back later — or book your appointment today." />
          )
          : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {offers.map((o) => {
                const discount = o.discountPercent ?? o.discount ?? o.percent;
                const expiry = o.expiresAt || o.validUntil || o.expiryDate || o.endDate;
                return (
                  <div key={o.id || o.code} className="card flex flex-col border-dashed !border-brand-500/50 text-center">
                    {discount != null && (
                      <span className="mx-auto rounded-full bg-brand-600 px-3 py-1 text-sm font-extrabold text-white">{discount}% OFF</span>
                    )}
                    <h2 className="mt-3 font-bold text-slate-900">{o.title}</h2>
                    {o.description && <p className="mt-1 flex-1 text-sm text-slate-500">{o.description}</p>}
                    {expiry && <p className="mt-2 text-xs text-slate-400">Valid until {formatDate(expiry)}</p>}
                    {o.code && (
                      <div className="mt-4 flex items-center justify-center gap-2">
                        <code className="rounded-lg bg-brand-50 px-3 py-2 font-mono text-sm font-bold tracking-widest text-brand-700">{o.code}</code>
                        <button className="btn btn-sm" onClick={() => copyCode(o.code)}>
                          {copiedCode === o.code ? "Copied ✓" : "Copy Code"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        <div className="mt-10 rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-10 text-center text-white">
          <h2 className="text-2xl font-extrabold">Ready to book with your promo code?</h2>
          <p className="mx-auto mt-2 max-w-lg text-brand-50/90">
            Find your doctor, pick a time slot, and apply the code at booking to save on your fee.
          </p>
          <Link href="/doctors" className="btn mt-6 bg-white !text-brand-900 hover:bg-brand-50">Find a Doctor</Link>
        </div>
      </section>
    </div>
  );
}
