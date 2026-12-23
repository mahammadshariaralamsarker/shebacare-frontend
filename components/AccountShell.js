"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import PrivateRoute from "./PrivateRoute";
import { useAuth } from "@/lib/auth";

// Website-integrated patient account area: no separate sidepanel dashboard.
// Tabs live inside the main website layout (navbar + footer stay visible).
const TABS = [
  { href: "/my-appointments", label: "My Appointments" },
  { href: "/my-payments", label: "My Payments" },
  { href: "/profile", label: "Profile" },
  { href: "/change-password", label: "Change Password" },
];

export default function AccountShell({ title, subtitle, children }) {
  const { user } = useAuth();
  const pathname = usePathname();
  return (
    <PrivateRoute>
      <div className="container-x py-8">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 break-words text-sm text-slate-500">
          {subtitle || `Welcome${user?.name ? `, ${user.name}` : ""}. Manage everything from here.`}
        </p>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${pathname === t.href ? "bg-brand-600 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-700"}`}>
              {t.label}
            </Link>
          ))}
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </PrivateRoute>
  );
}
