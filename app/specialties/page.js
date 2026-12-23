"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, unwrap } from "@/lib/api";
import { Empty, ErrorBox, Loading } from "@/components/ui";

const SPECIALTY_INFO = {
  Cardiology: ["♥", "Heart, blood pressure & chest pain care"],
  Dermatology: ["◉", "Skin, hair & allergy treatment"],
  Neurology: ["◎", "Brain, nerve & headache care"],
  Orthopedics: ["✚", "Bone, joint & back pain care"],
  Pediatrics: ["☺", "Health care for babies & children"],
  Gynecology: ["♀", "Women's health & pregnancy care"],
  "General Medicine": ["✦", "Fever, cold & everyday health problems"],
  Dentistry: ["⬡", "Teeth, gum & oral health care"],
  ENT: ["◐", "Ear, nose & throat treatment"],
  Psychiatry: ["☾", "Mental health & counselling support"],
};

function normalizeSpecialties(stats) {
  const list = Array.isArray(stats?.specialties) ? stats.specialties : [];
  return list
    .map((s) => (typeof s === "string" ? { name: s, doctorCount: null } : s))
    .filter((s) => s && s.name);
}

export default function SpecialtiesPage() {
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await api("/api/stats");
      setSpecialties(normalizeSpecialties(unwrap(res)));
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-x py-12 sm:py-16">
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-50">
            ShebaCare Specialties
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Browse by specialty</h1>
          <p className="mt-3 max-w-2xl text-brand-50/90">
            Choose a department to see the doctors available in it, with their fees, experience
            and available days.
          </p>
        </div>
      </section>

      <section className="container-x py-10">
        {loading ? <Loading text="Loading specialties..." />
          : error ? <ErrorBox message={error} onRetry={load} />
          : specialties.length === 0 ? (
            <Empty title="No specialties yet" hint="Specialties will appear here once doctors are listed on ShebaCare." />
          )
          : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {specialties.map((s) => {
                const [icon, desc] = SPECIALTY_INFO[s.name] || ["✦", `Specialist doctors for ${s.name} care`];
                const count = s.doctorCount ?? s.count ?? null;
                return (
                  <Link key={s.name} href={`/doctors?specialty=${encodeURIComponent(s.name)}`}
                    className="card block transition hover:-translate-y-0.5 hover:shadow-lg">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-xl text-brand-700">{icon}</span>
                    <h2 className="mt-3 font-bold text-slate-900">{s.name}</h2>
                    <p className="mt-0.5 text-sm text-slate-500">{desc}</p>
                    <p className="mt-3 text-sm font-semibold text-brand-700">
                      {count != null ? `${count} doctor(s) available` : "View doctors"} →
                    </p>
                  </Link>
                );
              })}
            </div>
          )}

        <div className="mt-10 text-center">
          <p className="text-sm text-slate-500">Not sure which specialty you need?</p>
          <Link href="/doctors" className="btn mt-3">Browse all doctors</Link>
        </div>
      </section>
    </div>
  );
}
