"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CircleAlert, Eye, EyeOff, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui/primitives";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

function CreatedAccountNotice() {
  const searchParams = useSearchParams();
  if (searchParams.get("created") !== "true") return null;

  return (
    <p
      role="status"
      className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
    >
      Account created! Sign in with your new credentials.
    </p>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [credentialError, setCredentialError] = useState<"unregistered" | "password" | null>(null);
  const [loading, setLoading] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaStep, setMfaStep] = useState(false);

  const redirectAfterSignIn = () => {
    const requestedPath = new URLSearchParams(window.location.search).get(
      "next",
    );
    const nextPath =
      requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
    router.replace(nextPath);
    router.refresh();
  };

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setCredentialError(null);
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (authError) {
      setLoading(false);
      const code = String(authError.code ?? "").toLowerCase();
      const message = authError.message.toLowerCase();
      const accountNotFound =
        ["user_not_found", "user_not_exists", "email_not_found"].includes(code) ||
        /user (not found|does not exist)|email (not found|is not registered)/i.test(message);
      if (accountNotFound) {
        setCredentialError("unregistered");
        setError("No account found for this email. Create an account first.");
      } else if (code === "invalid_credentials") {
        setCredentialError("password");
        setError("Incorrect password. Please try again.");
      } else {
        setError("Could not sign in. Check your credentials and Supabase Auth email settings.");
      }
      return;
    }

    const [
      { data: assurance, error: assuranceError },
      { data: factors, error: factorsError },
    ] = await Promise.all([
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      supabase.auth.mfa.listFactors(),
    ]);
    if (assuranceError || factorsError) {
      await supabase.auth.signOut();
      setLoading(false);
      setError("Could not verify your account's security settings. Try again.");
      return;
    }

    const verifiedFactor = (factors?.totp ?? []).find(
      (factor) => factor.status === "verified",
    );
    const needsMfa =
      (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") ||
      Boolean(verifiedFactor);
    if (needsMfa) {
      if (!verifiedFactor) {
        await supabase.auth.signOut();
        setLoading(false);
        setError(
          "No verified authenticator factor is available for this account.",
        );
        return;
      }
      setMfaFactorId(verifiedFactor.id);
      setMfaCode("");
      setMfaStep(true);
      setLoading(false);
      return;
    }

    setLoading(false);
    toast.success("Signed in successfully");
    redirectAfterSignIn();
  };

  const verifyMfa = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const { error: mfaError } =
      await getSupabaseBrowserClient().auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code: mfaCode,
      });
    setLoading(false);
    if (mfaError) {
      setError(
        "Could not verify authenticator code. Check the code and retry.",
      );
      return;
    }
    toast.success("Signed in successfully");
    redirectAfterSignIn();
  };

  const backToSignIn = async () => {
    setLoading(true);
    const { error: signOutError } =
      await getSupabaseBrowserClient().auth.signOut();
    setLoading(false);
    if (signOutError) {
      setError("Could not return to sign in. Please try again.");
      return;
    }
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setMfaCode("");
    setMfaFactorId("");
    setMfaStep(false);
    setError("");
  };
  return (
    <div>
      <h2 className="text-center text-2xl font-semibold tracking-tight text-slate-900">
        {mfaStep ? "Two-factor verification" : "Sign in"}
      </h2>
      <p className="mt-1.5 text-center text-sm text-slate-500">
        {mfaStep
          ? "Enter a 6-digit code from your authenticator app."
          : "Enter your credentials to access your workspace."}
      </p>
      <div className="mt-7 space-y-4">
        {!mfaStep && (
          <Suspense fallback={null}>
            <CreatedAccountNotice />
          </Suspense>
        )}
        <form onSubmit={mfaStep ? verifyMfa : signIn} className="space-y-5">
          {mfaStep ? (
            <div className="space-y-1.5">
              <Label htmlFor="login-mfa-code">Authenticator code</Label>
              <Input
                id="login-mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={mfaCode}
                onChange={(event) =>
                  setMfaCode(event.target.value.replace(/\D/g, ""))
                }
                required
              />
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                      setCredentialError(null);
                    }}
                    placeholder="name@company.com"
                    className="h-11 rounded-lg border-slate-200 pl-10 focus:border-blue-600 focus:ring-blue-600/15"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                      setCredentialError(null);
                    }}
                    placeholder="Enter your password"
                    className="h-11 rounded-lg border-slate-200 pr-10 focus:border-blue-600 focus:ring-blue-600/15"
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
          {error && (
            credentialError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#B91C1C]"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                <p>
                  {credentialError === "unregistered" ? (
                    <>
                      No account found for this email.{" "}
                      <Link
                        href="/signup"
                        className="font-bold underline underline-offset-2"
                      >
                        Create an account
                      </Link>{" "}
                      first.
                    </>
                  ) : (
                    "Incorrect password. Please try again."
                  )}
                </p>
              </div>
            ) : (
              <p role="alert" className="text-xs text-red-600">
                {error}
              </p>
            )
          )}
          <Button
            className="h-11 w-full rounded-lg bg-blue-600 font-medium text-white shadow-sm transition-all hover:bg-blue-700"
            type="submit"
            disabled={loading || (mfaStep && mfaCode.length !== 6)}
          >
            {loading
              ? mfaStep
                ? "Verifying..."
                : "Signing in..."
              : mfaStep
                ? "Verify & Sign in"
                : "Sign in"}
            <ArrowRight className="size-4" />
          </Button>
          {mfaStep && (
            <button
              type="button"
              onClick={() => void backToSignIn()}
              disabled={loading}
              className="w-full text-center text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
            >
              Back to sign in
            </button>
          )}
        </form>
      </div>
      {!mfaStep && (
        <p className="mt-6 text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Create an account
          </Link>
        </p>
      )}
    </div>
  );
}
