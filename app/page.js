"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, asList, asMeta } from "@/lib/api";
import DoctorCard from "@/components/DoctorCard";
import { Empty, ErrorBox, Loading } from "@/components/ui";

const SPECIALTIES = ["", "Cardiology", "Dermatology", "Neurology", "Orthopedics", "Pediatrics", "Gynecology", "General Medicine", "Dentistry", "ENT", "Psychiatry"];
const PAGE_SIZE = 9;

export default function HomePage() {
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search / filter / sort / pagination all happen on the server:
  // we only send the params, the API returns one page plus meta.
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page, limit: PAGE_SIZE, sort });
    if (search.trim()) params.set("search", search.trim());
    if (specialty) params.set("specialty", specialty);
    try {
      const res = await api(`/api/doctors?${params.toString()}`);
      setDoctors(asList(res));
      setMeta(asMeta(res, page));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, specialty, sort, page]);

  // Debounce typing so we do not call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [load]);

  function change(setter) {
    return (e) => { setter(e.target.value); setPage(1); };
  }

  return (
    <div>
      {/* Hero */}
      <section className="bg-brand-900 text-white">
        <div className="container-x py-14 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-100">ShebaCare</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">
            Book a doctor appointment in minutes, not hours.
          </h1>
          <p className="mt-4 max-w-xl text-brand-50/90">
            Browse verified doctors, pick a time slot that suits you, pay online,
            and get confirmation from the doctor — all in one place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#doctors" className="btn bg-white !text-brand-900 hover:bg-brand-50">Find a Doctor</a>
            <Link href="/register" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">Create free account</Link>
          </div>
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 text-center sm:text-left">
            {[["1", "Search a doctor"], ["2", "Book & pay online"], ["3", "Doctor confirms"]].map(([n, t]) => (
              <div key={n}>
                <p className="text-2xl font-bold">{n}</p>
                <p className="text-sm text-brand-50/80">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Listing */}
      <section id="doctors" className="container-x py-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-2xl font-bold text-slate-900">Our Doctors</h2>
          {meta.total != null && <p className="text-sm text-slate-500">{meta.total} doctor(s) found</p>}
        </div>

        <div className="card mt-5 grid gap-3 !p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="label" htmlFor="search">Search by name or specialty</label>
            <input id="search" className="input" placeholder="e.g. Rahman or Cardiology"
              value={search} onChange={change(setSearch)} />
          </div>
          <div>
            <label className="label" htmlFor="specialty">Specialty</label>
            <select id="specialty" className="input" value={specialty} onChange={change(setSpecialty)}>
              {SPECIALTIES.map((s) => <option key={s} value={s}>{s || "All specialties"}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={sort} onChange={change(setSort)}>
              <option value="newest">Newest first</option>
              <option value="feeAsc">Fee: low to high</option>
              <option value="feeDesc">Fee: high to low</option>
              <option value="experienceDesc">Experience: high to low</option>
            </select>
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <Loading text="Loading doctors..." />
          ) : error ? (
            <ErrorBox message={error} onRetry={load} />
          ) : doctors.length === 0 ? (
            <Empty title="No doctors found" hint="Try a different search or specialty." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}
            </div>
          )}
        </div>

        {!loading && !error && meta.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-sm text-slate-600">Page {page} of {meta.totalPages}</span>
            <button className="btn-outline btn-sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </div>
  );
}
