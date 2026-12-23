"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, asList, asMeta, unwrap } from "@/lib/api";
import DoctorCard from "@/components/DoctorCard";
import { Empty, ErrorBox, Loading } from "@/components/ui";

const PAGE_SIZE = 9;

function normalizeSpecialties(stats) {
  const list = Array.isArray(stats?.specialties) ? stats.specialties : [];
  return list
    .map((s) => (typeof s === "string" ? { name: s, doctorCount: null } : s))
    .filter((s) => s && s.name);
}

function DoctorsListing() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [specialty, setSpecialty] = useState(() => searchParams.get("specialty") || "");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statsSpecialties, setStatsSpecialties] = useState([]);

  // Specialty options come from /api/stats; if that is unavailable we fall
  // back to the specialties present in the current results (see below).
  useEffect(() => {
    let alive = true;
    api("/api/stats")
      .then((res) => { if (alive) setStatsSpecialties(normalizeSpecialties(unwrap(res))); })
      .catch(() => { if (alive) setStatsSpecialties([]); });
    return () => { alive = false; };
  }, []);

  const specialtyOptions = useMemo(() => {
    const names = statsSpecialties.map((s) => s.name);
    if (!names.length) {
      for (const d of doctors) {
        if (d.specialty && !names.includes(d.specialty)) names.push(d.specialty);
      }
    }
    if (specialty && !names.includes(specialty)) names.unshift(specialty);
    return names;
  }, [statsSpecialties, doctors, specialty]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params = new URLSearchParams({ page, limit: PAGE_SIZE, sort });
    if (search.trim()) params.set("search", search.trim());
    if (specialty) params.set("specialty", specialty);
    try {
      const res = await api(`/api/doctors?${params.toString()}`);
      setDoctors(asList(res)); setMeta(asMeta(res, page));
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [search, specialty, sort, page]);

  const firstLoad = useRef(true);
  useEffect(() => { if (firstLoad.current) { firstLoad.current = false; load(); return; } const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  function change(setter) { return (e) => { setter(e.target.value); setPage(1); }; }
  function clearFilters() { setSearch(""); setSpecialty(""); setSort("newest"); setPage(1); }
  const hasFilters = Boolean(search.trim() || specialty || sort !== "newest");

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x py-12 sm:py-16">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">
            ShebaCare Doctors
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Find your doctor</h1>
          <p className="mt-3 max-w-2xl text-brand-50/90">
            Search by name or specialty, compare fees and experience, then open a profile to book
            an available time slot. One slot, one patient — no double-booking.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/specialties" className="btn bg-white !text-brand-900 hover:bg-brand-50">Browse specialties</Link>
            <Link href="/offers" className="btn-outline !border-white/40 !bg-transparent !text-white hover:!border-white">View offers</Link>
          </div>
        </div>
      </section>

      <section className="container-x py-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">All Doctors</h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? "Loading doctors…"
                : meta.total != null
                  ? `${meta.total} doctor(s) found${specialty ? ` in ${specialty}` : ""}${search.trim() ? ` for “${search.trim()}”` : ""}`
                  : `${doctors.length} doctor(s) shown`}
            </p>
          </div>
          {hasFilters && (
            <button onClick={clearFilters} className="btn-outline btn-sm">Clear Filters ✕</button>
          )}
        </div>

        <div className="card mt-5 grid grid-cols-1 gap-3 !p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="label" htmlFor="doctor-search">Search by name or specialty</label>
            <input id="doctor-search" className="input" placeholder="e.g. Rahman or Cardiology"
              value={search} onChange={change(setSearch)} />
          </div>
          <div>
            <label className="label" htmlFor="doctor-specialty">Specialty</label>
            <select id="doctor-specialty" className="input" value={specialty} onChange={change(setSpecialty)}>
              <option value="">All specialties</option>
              {specialtyOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="doctor-sort">Sort by</label>
            <select id="doctor-sort" className="input" value={sort} onChange={change(setSort)}>
              <option value="newest">Newest first</option>
              <option value="fee_asc">Fee: low to high</option>
              <option value="fee_desc">Fee: high to low</option>
              <option value="experience">Experience: high to low</option>
            </select>
          </div>
        </div>

        <div className="mt-6">
          {loading ? <Loading text="Loading doctors..." />
            : error ? <ErrorBox message={error} onRetry={load} />
            : doctors.length === 0 ? (
              <div>
                <Empty title="No doctors found" hint="Try a different search or specialty, or clear the filters to see every doctor." />
                {hasFilters && (
                  <div className="mt-4 text-center">
                    <button onClick={clearFilters} className="btn-outline btn-sm">Clear Filters</button>
                  </div>
                )}
              </div>
            )
            : <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}</div>}
        </div>

        {!loading && !error && meta.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous Page</button>
            <span className="text-sm text-slate-600">Page {page} of {meta.totalPages}</span>
            <button className="btn-outline btn-sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next Page</button>
          </div>
        )}
      </section>
    </div>
  );
}

export default function DoctorsPage() {
  return (
    <Suspense fallback={<div className="container-x py-10"><Loading text="Loading doctors..." /></div>}>
      <DoctorsListing />
    </Suspense>
  );
}
