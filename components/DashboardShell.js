"use client";
// Sidepanel-style dashboard shell shared by patient / doctor / admin panels.
// Desktop: fixed left sidebar (logo, nav, user + logout at bottom) + topbar.
// Mobile: sidebar collapses into a top bar with horizontally scrolling nav.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

const ICONS = {
  overview: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10",
  calendar: "M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  plus: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  users: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
  card: "M2 8.5h20M2 6a2 2 0 012-2h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6z",
  profile: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
  logout: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
  ledger: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1zM8 7h8M8 11h8M8 15h5",
  tag: "M20.6 13.4L11 3H4v7l9.6 10.4a2 2 0 002.8 0l4.2-4.2a2 2 0 000-2.8zM7.5 7.5h.01",
  bell: "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0",
  mail: "M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zM22 6l-10 7L2 6",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.5-6.9A2 2 0 0016.7 4H7.3a2 2 0 00-1.8 1.1z",
  heart: "M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 10-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z",
};

export function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] || ICONS.overview} />
    </svg>
  );
}

function NavItem({ item, mobile }) {
  const cls = mobile
    ? `flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition ${item.active ? "bg-white text-brand-900" : "bg-white/10 text-emerald-50 hover:bg-white/20"}`
    : `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${item.active ? "bg-white text-brand-900 shadow-sm" : "text-emerald-50/85 hover:bg-white/10 hover:text-white"}`;
  const inner = (
    <>
      <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
      <span className="truncate">{item.label}</span>
      {item.badge != null && (
        <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${item.active ? "bg-brand-100 text-brand-700" : "bg-white/15 text-white"}`}>{item.badge}</span>
      )}
    </>
  );
  if (item.href) return <Link href={item.href} className={cls}>{inner}</Link>;
  return <button type="button" onClick={item.onClick} className={`${cls} w-full text-left`}>{inner}</button>;
}

export default function DashboardShell({ title, subtitle, nav = [], action, search, onSearch, searchPlaceholder = "Search...", children }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const initials = (user?.name || "U").trim().split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  function onLogout() {
    logout();
    router.push("/");
  }

  const logo = (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm">
        <Icon name="heart" className="h-5 w-5" />
      </span>
      <span className="text-lg font-extrabold tracking-tight text-white">Sheba<span className="text-emerald-300">Care</span></span>
    </Link>
  );

  const userBox = (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-400/25 text-sm font-bold text-white ring-1 ring-white/30">{initials}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{user?.name || "User"}</p>
        <p className="truncate text-xs text-emerald-100/80">{user?.email || user?.role || ""}</p>
      </div>
      <span className="badge shrink-0 bg-white/15 text-white">{user?.role}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-gradient-to-b from-brand-900 via-brand-700 to-emerald-700 lg:flex">
        <div className="px-5 pb-2 pt-6">{logo}</div>
        <p className="px-5 pb-4 text-xs font-medium uppercase tracking-widest text-emerald-200/70">{title}</p>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {nav.map((item) => <NavItem key={item.label} item={item} />)}
        </nav>
        <div className="space-y-3 border-t border-white/15 px-4 py-4">
          <Link href="/" className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-emerald-100 transition hover:bg-white/10 hover:text-white">
            ← Back to Website
          </Link>
          {userBox}
          <button onClick={onLogout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20">
            <Icon name="logout" className="h-4 w-4" /> Log Out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="bg-gradient-to-r from-brand-900 to-emerald-700 lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-4">
          {logo}
          <button onClick={onLogout} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
            <Icon name="logout" className="h-3.5 w-3.5" /> Log Out
          </button>
        </div>
        <div className="px-4 pt-3">{userBox}</div>
        <nav className="flex gap-2 overflow-x-auto px-4 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link href="/" className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-sm font-semibold text-emerald-50">← Back to Website</Link>
          {nav.map((item) => <NavItem key={item.label} item={item} mobile />)}
        </nav>
      </div>

      {/* Topbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3.5 sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-extrabold text-slate-900 sm:text-2xl">{title}</h1>
            {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
          </div>
          {onSearch && (
            <div className="relative order-3 w-full sm:order-none sm:w-64">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" className="h-4 w-4" /></span>
              <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={searchPlaceholder} className="input !rounded-full !pl-9" />
            </div>
          )}
          {action}
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
