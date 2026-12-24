"use client";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { EyeCloseIcon, EyeIcon } from "@/icons";
import { deleteCookie } from "@/lib/cookies";
import { refreshSession, storeSession, safeNextPath } from "@/lib/sessionRefresh";
import { bffFetch } from "@/lib/bff";
import { decodeJwt } from "@/lib/jwt";
import { passkeySignInUrl, passkeysSupported, signInWithPasskey } from "@/lib/passkey";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useState, useEffect, useRef, Suspense } from "react";

function SignInFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // True while we try to resume the session before showing the form.
  const [resuming, setResuming] = useState(true);

  // Sent here because the access token ran out? The refresh token (cookie
  // from this form, or the landing's localStorage session) is usually still
  // good, so resume silently and go back instead of asking for a password.
  useEffect(() => {
    let cancelled = false;
    const flagged = searchParams.get("error");
    if (flagged) {
      setResuming(false);
      return;
    }
    refreshSession().then((result) => {
      if (cancelled) return;
      if (result === "refreshed") {
        router.replace(safeNextPath(searchParams.get("next")));
      } else {
        setResuming(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam === "account_suspended") {
      setError("Your account has been suspended. Please contact the superadmin.");
    } else if (errorParam === "insufficient_permissions") {
      setError("Insufficient permissions. This dashboard is for admin users only.");
    }
  }, [searchParams]);

  const [passkeys, setPasskeys] = useState(false);
  useEffect(() => setPasskeys(passkeysSupported()), []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    return signIn(
      () =>
        bffFetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }),
      "Invalid email or password."
    );
  };

  const handlePasskey = () => {
    const elsewhere = passkeySignInUrl(window.location.hostname, searchParams.get("next"));
    if (elsewhere) return window.location.assign(elsewhere);
    return signIn(signInWithPasskey, "Passkey not recognized. Try again or use your password.");
  };

  // Arrived from the admin.aivory.id button: ask for the passkey right away.
  const prompted = useRef(false);
  useEffect(() => {
    if (resuming || prompted.current || searchParams.get("passkey") !== "1") return;
    prompted.current = true;
    if (passkeysSupported()) handlePasskey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resuming, searchParams]);

  /** Password and passkey differ only in how they get the response. */
  const signIn = async (request: () => Promise<Response | null>, rejected: string) => {
    setError(null);
    setIsLoading(true);

    try {
      const res = await request();
      if (!res) return;

      if (res.status === 403) {
        setError("Insufficient permissions. This account does not have admin access.");
        return;
      }

      if (res.status === 401) {
        setError(rejected);
        return;
      }

      if (!res.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }

      const data = await res.json();
      const { access_token, refresh_token } = data;

      // Decode to verify account_type is present in the token
      const payload = decodeJwt(access_token);
      const accountType =
        payload.user_metadata?.account_type ?? payload.account_type;

      if (accountType !== "superadmin" && accountType !== "admin") {
        setError(
          "Insufficient permissions. This dashboard is for admin users only."
        );
        return;
      }

      // Purge stale duplicates first — the landing navbar may have stamped a
      // domain=.aivory.id copy of these cookies with an obsolete token, and
      // duplicate cookies desync middleware vs client identity resolution.
      for (const name of ["aivory_access_token", "aivory_refresh_token"]) {
        deleteCookie(name);
        deleteCookie(name, { domain: ".aivory.id" });
      }

      // Cookie lifetimes follow the token itself (see lib/sessionRefresh).
      storeSession(access_token, refresh_token);

      router.push(safeNextPath(searchParams.get("next")));
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (resuming) {
    return (
      <div className="flex flex-col flex-1 lg:w-1/2 w-full items-center justify-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">Resuming your session…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full">
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Aivory Admin
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Sign in to access the admin dashboard.
            </p>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {error && (
                <div className="rounded-lg bg-error-50 dark:bg-error-500/10 px-4 py-3 text-sm text-error-600 dark:text-error-400">
                  {error}
                </div>
              )}
              <div>
                <Label>
                  Email <span className="text-error-500">*</span>
                </Label>
                <input
                  type="email"
                  placeholder="admin@aivory.ai"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
              <div>
                <Label>
                  Password <span className="text-error-500">*</span>
                </Label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3 bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                  <span
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                  >
                    {showPassword ? (
                      <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                    ) : (
                      <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                    )}
                  </span>
                </div>
              </div>
              <div className="flex justify-end -mt-3">
                <Link
                  href="/forgot-password"
                  className="text-sm text-brand-500 hover:text-brand-600"
                >
                  Forgot password?
                </Link>
              </div>
              <div>
                <Button className="w-full" size="sm" disabled={isLoading}>
                  {isLoading ? "Signing in..." : "Sign in"}
                </Button>
              </div>
            </div>
          </form>
          {passkeys && (
            <button
              type="button"
              onClick={handlePasskey}
              disabled={isLoading}
              className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-white px-4 py-3 text-sm font-medium text-gray-700 ring-1 ring-inset ring-gray-300 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700 dark:hover:bg-white/[0.03]"
            >
              Sign in with a passkey
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SignInForm() {
  return (
    <Suspense fallback={
      <div className="flex flex-col flex-1 lg:w-1/2 w-full">
        <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Aivory Admin
            </h1>
          </div>
        </div>
      </div>
    }>
      <SignInFormInner />
    </Suspense>
  );
}
