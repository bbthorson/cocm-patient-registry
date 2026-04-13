/**
 * Unauthorized page — shown when a user tries to access a route
 * their role doesn't have permission for.
 */
import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900">403</h1>
        <p className="mt-2 text-gray-500">
          You don&apos;t have permission to access this page
        </p>
        <Link
          href="/caseload"
          className="mt-4 inline-block text-sm text-blue-600 hover:underline"
        >
          Return to caseload
        </Link>
      </div>
    </div>
  );
}
