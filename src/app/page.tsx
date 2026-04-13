/**
 * Root page — redirects to the login or dashboard.
 */
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function RootPage() {
  const session = await auth();
  if (session?.user) {
    redirect("/caseload");
  } else {
    redirect("/login");
  }
}
