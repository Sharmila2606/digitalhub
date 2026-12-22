"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui/primitives";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const resetPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const { error: resetError } =
      await getSupabaseBrowserClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
    setLoading(false);
    if (resetError) {
      setError(resetError.message);
      toast.error("Could not send reset email");
      return;
    }
    setSent(true);
    toast.success("Password reset email sent");
  };

  return (
    <div>
      <h1 className="text-center text-2xl font-semibold tracking-tight text-slate-900">
        Reset your password
      </h1>
      <p className="mt-1.5 text-center text-sm text-slate-500">
        Enter your email and we&apos;ll send you a reset link.
      </p>
      <form onSubmit={resetPassword} className="mt-7 space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
              setSent(false);
            }}
            placeholder="name@company.com"
            className="h-11 rounded-lg border-slate-200 focus:border-blue-600 focus:ring-blue-600/15"
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
        {sent && (
          <p role="status" className="text-sm text-emerald-700">
            Check your inbox for a password reset link.
          </p>
        )}
        <Button
          className="h-11 w-full rounded-lg bg-blue-600 font-medium text-white shadow-sm transition-all hover:bg-blue-700"
          type="submit"
          disabled={loading}
        >
          {loading ? "Sending..." : "Send reset link"}
          <ArrowRight className="size-4" />
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Remember your password?{" "}
        <Link
          href="/login"
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
