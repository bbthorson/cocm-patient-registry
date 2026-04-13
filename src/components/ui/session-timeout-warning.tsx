/**
 * HIPAA-compliant session timeout warning.
 *
 * Monitors user activity (mouse, keyboard, touch) and shows a warning
 * dialog 2 minutes before the 15-minute HIPAA idle timeout. If the user
 * doesn't respond, redirects to the login page.
 *
 * Activity tracking resets on any user interaction.
 */
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

/** Idle timeout in milliseconds (15 minutes per HIPAA) */
const IDLE_TIMEOUT = 15 * 60 * 1000;

/** Warning shown this many ms before timeout */
const WARNING_BEFORE = 2 * 60 * 1000;

/** How often to check idle state */
const CHECK_INTERVAL = 10 * 1000;

export function SessionTimeoutWarning() {
  const router = useRouter();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const lastActivityRef = useRef(Date.now());
  const warningTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const resetActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    if (showWarning) {
      setShowWarning(false);
      if (warningTimerRef.current) {
        clearInterval(warningTimerRef.current);
        warningTimerRef.current = null;
      }
    }
  }, [showWarning]);

  // Track user activity
  useEffect(() => {
    const events = ["mousedown", "keydown", "touchstart", "scroll"] as const;
    const handler = () => { lastActivityRef.current = Date.now(); };

    for (const event of events) {
      window.addEventListener(event, handler, { passive: true });
    }
    return () => {
      for (const event of events) {
        window.removeEventListener(event, handler);
      }
    };
  }, []);

  // Check idle state periodically
  useEffect(() => {
    const interval = setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      const timeUntilTimeout = IDLE_TIMEOUT - idleMs;

      if (timeUntilTimeout <= 0) {
        // Session expired — redirect to login
        router.push("/login?reason=timeout");
        return;
      }

      if (timeUntilTimeout <= WARNING_BEFORE && !showWarning) {
        setShowWarning(true);
        setSecondsRemaining(Math.ceil(timeUntilTimeout / 1000));

        // Start countdown
        warningTimerRef.current = setInterval(() => {
          const remaining = IDLE_TIMEOUT - (Date.now() - lastActivityRef.current);
          if (remaining <= 0) {
            router.push("/login?reason=timeout");
          } else {
            setSecondsRemaining(Math.ceil(remaining / 1000));
          }
        }, 1000);
      }
    }, CHECK_INTERVAL);

    return () => {
      clearInterval(interval);
      if (warningTimerRef.current) clearInterval(warningTimerRef.current);
    };
  }, [router, showWarning]);

  if (!showWarning) return null;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="max-w-sm rounded-lg border bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900">Session Expiring</h2>
        <p className="mt-2 text-sm text-gray-600">
          Your session will expire in{" "}
          <span className="font-mono font-bold text-red-600">
            {minutes}:{seconds.toString().padStart(2, "0")}
          </span>{" "}
          due to inactivity. Click below to stay signed in.
        </p>
        <div className="mt-4 flex gap-3">
          <button
            onClick={resetActivity}
            className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Stay Signed In
          </button>
          <button
            onClick={() => router.push("/login")}
            className="rounded-md border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
