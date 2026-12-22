"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui/primitives";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const { error: authError } =
      await getSupabaseBrowserClient().auth.signInWithPassword({
        email,
        password,
      });
    setLoading(false);
    if (authError) {
      setError(
        "Could not sign in. Check your credentials and Supabase Auth email settings.",
      );
      return;
    }
    toast.success("Signed in successfully");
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
  return (
    <div>
      <h2 className="text-center text-2xl font-semibold tracking-tight text-slate-900">
        Sign in
      </h2>
      <p className="mt-1.5 text-center text-sm text-slate-500">
        Enter your credentials to access your workspace.
      </p>
      <form onSubmit={signIn} className="mt-7 space-y-5">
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
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="h-11 rounded-lg border-slate-200 pr-10 focus:border-blue-600 focus:ring-blue-600/15"
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
        <Button
          className="h-11 w-full rounded-lg bg-blue-600 font-medium text-white shadow-sm transition-all hover:bg-blue-700"
          type="submit"
          disabled={loading}
        >
          {loading ? "Signing in..." : "Sign in"}
          <ArrowRight className="size-4" />
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
