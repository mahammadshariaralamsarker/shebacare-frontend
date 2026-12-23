"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Loading } from "./ui";

// Guards a page: while auth is restoring show a spinner; if there is no
// user, send them to /login and remember where they wanted to go (?next=),
// so login can bring them straight back. Optional `roles` limits the page
// to specific roles (the backend still enforces this on the API itself).
export default function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (roles && !roles.includes(user.role)) {
      router.replace(user.role === "ADMIN" ? "/dashboard/admin" : user.role === "DOCTOR" ? "/dashboard/doctor" : "/my-appointments");
    }
  }, [loading, user, roles, pathname, router]);

  if (loading || !user || (roles && !roles.includes(user.role))) {
    return <Loading text="Checking your session..." />;
  }
  return children;
}
