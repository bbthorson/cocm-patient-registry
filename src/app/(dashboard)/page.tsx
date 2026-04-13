/**
 * Dashboard root — redirects to the caseload view.
 */
import { redirect } from "next/navigation";

export default function DashboardRoot() {
  redirect("/caseload");
}
