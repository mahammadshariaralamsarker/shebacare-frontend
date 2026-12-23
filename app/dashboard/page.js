"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import PrivateRoute from "@/components/PrivateRoute";
import { Loading } from "@/components/ui";
import { dashboardFor } from "@/lib/api";
import { useAuth } from "@/lib/auth";

// Patients no longer have a separate sidepanel dashboard — their account
// lives inside the website at /my-appointments. Doctor/admin keep panels.
function Redirect() {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user) router.replace(user.role === "PATIENT" ? "/my-appointments" : dashboardFor(user.role));
  }, [user, router]);
  return <Loading text="Opening your account..." />;
}
export default function DashboardPage() {
  return <PrivateRoute><Redirect /></PrivateRoute>;
}
