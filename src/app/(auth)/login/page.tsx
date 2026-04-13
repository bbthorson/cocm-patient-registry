/**
 * Login page for CareFrame.
 * Wraps the client-side login form in Suspense for useSearchParams().
 */
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm space-y-6 rounded-lg border bg-white p-8 shadow-sm">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">CareFrame</h1>
          <p className="text-sm text-gray-500">
            Collaborative Care Patient Registry
          </p>
        </div>

        <Suspense fallback={<div className="h-48 animate-pulse rounded bg-gray-100" />}>
          <LoginForm />
        </Suspense>

        <p className="text-center text-xs text-gray-400">
          CareFrame v0.1.0 — CoCM Patient Registry
        </p>
      </div>
    </div>
  );
}
