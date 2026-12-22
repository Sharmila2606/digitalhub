"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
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
      <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-blue-700">
        Welcome back
      </p>
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
        Sign in to DigitalHub
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Sign in to your private workspace.
      </p>
      <form onSubmit={signIn} className="mt-7 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email address</Label>
          <Input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              className="pr-10"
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
          <p className="text-[11px] text-slate-400">
            Your password is handled by Supabase Auth.
          </p>
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
        <Button className="w-full" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}{" "}
          <ArrowRight className="size-4" />
        </Button>
        <div className="flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-slate-200" />
          <span className="text-[10px] uppercase tracking-wider text-slate-400">
            protected workspace
          </span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>
        <p className="rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-xs leading-relaxed text-blue-800">
          Your workspace records are private to your authenticated account.
        </p>
      </form>
      <p className="mt-7 text-center text-sm text-slate-500">
        New to DigitalHub?{" "}
        <Link
          href="/signup"
          className="font-medium text-blue-700 hover:text-blue-800"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
