"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

const CONTACT_INFO = [
  ["Email", "support@shebacare.example", "We reply within 1–2 working days."],
  ["Phone / WhatsApp", "+880 1XXX-XXXXXX", "Saturday–Thursday, 9 AM – 8 PM (demo number)."],
  ["Office", "Dhaka, Bangladesh", "ShebaCare is an online-first platform."],
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setOk(false);
    if (form.name.trim().length < 2) return setMsg("Please enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setMsg("Please enter a valid email address.");
    if (form.phone && !/^[+0-9][0-9\s-]{6,19}$/.test(form.phone.trim())) return setMsg("Please enter a valid phone number, or leave it empty.");
    if (form.message.trim().length < 5) return setMsg("Please write a short message (at least 5 characters).");
    setBusy(true);
    try {
      await api("/api/contact", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
          message: form.message.trim(),
        },
      });
      setOk(true);
      setMsg("Message sent! Thank you — the ShebaCare team will reply to your email.");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      setMsg(err.message || "Could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-x py-12">
      <h1 className="text-3xl font-extrabold text-slate-900">Contact ShebaCare</h1>
      <p className="mt-2 max-w-2xl text-slate-500">
        Questions about booking, payment, promo codes, or joining as a doctor? Send us a message —
        it goes straight to the admin inbox.
      </p>
      <Link href="/doctors" className="btn mt-4">Find a Doctor</Link>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-2" aria-label="Contact information">
          {CONTACT_INFO.map(([label, value, hint]) => (
            <div key={label} className="card !p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
              <p className="mt-1 font-bold text-slate-900">{value}</p>
              <p className="mt-0.5 text-sm text-slate-500">{hint}</p>
            </div>
          ))}
          <div className="card !p-4 bg-brand-50/70">
            <p className="font-bold text-brand-700">Emergency?</p>
            <p className="mt-1 text-sm text-slate-600">
              ShebaCare is for scheduled appointments, not emergencies. For urgent medical help,
              please contact your nearest hospital or emergency service immediately.
            </p>
          </div>
        </section>

        <form onSubmit={onSubmit} className="card space-y-4 lg:col-span-3" noValidate>
          <h2 className="text-lg font-bold text-slate-900">Send us a message</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="contactName">Your name *</label>
              <input id="contactName" className="input" placeholder="Full name" value={form.name} onChange={set("name")} />
            </div>
            <div>
              <label className="label" htmlFor="contactEmail">Email *</label>
              <input id="contactEmail" type="email" className="input" placeholder="you@example.com" value={form.email} onChange={set("email")} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="contactPhone">Phone / WhatsApp</label>
            <input id="contactPhone" type="tel" className="input" placeholder="e.g. 01XXXXXXXXX" value={form.phone} onChange={set("phone")} />
          </div>
          <div>
            <label className="label" htmlFor="contactMessage">Message *</label>
            <textarea id="contactMessage" rows={5} className="input" placeholder="How can we help?" value={form.message} onChange={set("message")} />
          </div>
          {msg && (
            <p className={`rounded-lg px-3 py-2 text-sm ${ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{msg}</p>
          )}
          <button type="submit" className="btn w-full" disabled={busy}>
            {busy ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
}
