"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { dashboardFor } from "@/lib/api";

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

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
  if (user) links.push({ href: dashboardFor(user.role), label: "Dashboard" });
  if (user?.role === "ADMIN") links.push({ href: "/dashboard/admin", label: "Admin" });
  if (user?.role === "DOCTOR") links.push({ href: "/dashboard/doctor", label: "Doctor Panel" });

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
            <>
              <span className="text-sm text-slate-600">
                {user.name} <span className="badge bg-brand-50 text-brand-700">{user.role}</span>
              </span>
              <button onClick={onLogout} className="btn-outline btn-sm">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-outline btn-sm">Login</Link>
              <Link href="/register" className="btn btn-sm">Register</Link>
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
              <button onClick={onLogout} className="btn-outline mt-2">Logout ({user.name} · {user.role})</button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link href="/login" className="btn-outline flex-1" onClick={() => setOpen(false)}>Login</Link>
                <Link href="/register" className="btn flex-1" onClick={() => setOpen(false)}>Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
