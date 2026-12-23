"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  const links = [
    { href: "/", label: "Home" },
    { href: "/doctors", label: "Doctors" },
    { href: "/specialties", label: "Specialties" },
    { href: "/offers", label: "Offers" },
    { href: "/how-it-works", label: "How it Works" },
    { href: "/faq", label: "FAQ" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];
  const accountLinks = user ? (user.role === "DOCTOR" ? [
    { href: "/dashboard/doctor?tab=overview", label: "Doctor Dashboard" },
    { href: "/dashboard/doctor?tab=requests", label: "Appointments" },
    { href: "/dashboard/doctor?tab=patients", label: "My Patients" },
    { href: "/dashboard/doctor?tab=earnings", label: "Earnings" },
    { href: "/dashboard/doctor?tab=settings", label: "Profile & Settings" },
  ] : [
    { href: "/my-appointments", label: "My Appointments" },
    { href: "/my-payments", label: "My Payments" },
    { href: "/profile", label: "Profile" },
    { href: "/change-password", label: "Change Password" },
    ...(user.role === "ADMIN" ? [{ href: "/dashboard/admin", label: "Admin Panel" }] : []),
  ]) : [];
  if (user?.role === "PATIENT") links.push({ href: "/my-appointments", label: "My Appointments" });

  function onLogout() {
    logout();
    setOpen(false);
    router.push("/");
  }

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  const linkCls = (href) =>
    `rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap ${isActive(href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:text-brand-700"}`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 font-bold text-white">S</span>
          <span className="text-lg font-bold text-slate-900">Sheba<span className="text-brand-600">Care</span></span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {links.map((l) => <Link key={l.href + l.label} href={l.href} className={linkCls(l.href)}>{l.label}</Link>)}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <div className="relative">
              <button onClick={() => setMenu(!menu)} className="btn-outline btn-sm">
                {user.name} <span className="badge bg-brand-50 text-brand-700">{user.role}</span> ▾
              </button>
              {menu && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {accountLinks.map((l) => (
                    <Link key={l.href} href={l.href} onClick={() => setMenu(false)}
                      className={`block px-4 py-2.5 text-sm font-medium ${isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-slate-50"}`}>
                      {l.label}
                    </Link>
                  ))}
                  <button onClick={() => { setMenu(false); onLogout(); }}
                    className="block w-full border-t border-slate-100 px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
                    Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn-outline btn-sm">Log In</Link>
              <Link href="/register" className="btn btn-sm">Sign Up</Link>
            </>
          )}
        </div>

        <button className="btn-outline btn-sm lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.href + l.label} href={l.href} className={linkCls(l.href)} onClick={() => setOpen(false)}>{l.label}</Link>
            ))}
            {user ? (
              <>
                <p className="mt-3 px-2.5 text-xs font-bold uppercase tracking-wide text-slate-400">My Account — {user.name} · {user.role}</p>
                {accountLinks.map((l) => (
                  <Link key={l.href} href={l.href} className={linkCls(l.href)} onClick={() => setOpen(false)}>{l.label}</Link>
                ))}
                <button onClick={onLogout} className="btn-outline mt-2">Log Out</button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link href="/login" className="btn-outline flex-1" onClick={() => setOpen(false)}>Log In</Link>
                <Link href="/register" className="btn flex-1" onClick={() => setOpen(false)}>Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
