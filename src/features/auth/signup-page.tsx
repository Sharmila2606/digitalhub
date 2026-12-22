"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui/primitives";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const signUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name.trim() } },
    });
    setLoading(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    if (!data.session) {
      setLoading(true);
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setLoading(false);
      if (signInError) {
        setError(
          "Account created, but sign-in failed. Check your Supabase Auth settings and try again.",
        );
        return;
      }
    }
    toast.success("Account created");
    router.replace("/dashboard");
    router.refresh();
  };
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-blue-700">
        Get organized
      </p>
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
        Create your workspace
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Create an account for your private workspace.
      </p>
      <form onSubmit={signUp} className="mt-7 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signup-name">Your name</Label>
          <Input
            id="signup-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Maya Chen"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signup-email">Work email</Label>
          <Input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
            placeholder="you@company.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signup-password">Password</Label>
          <Input
            id="signup-password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError("");
            }}
            placeholder="At least 8 characters"
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <Button className="w-full" type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}{" "}
          <ArrowRight className="size-4" />
        </Button>
        <p className="rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-xs leading-relaxed text-blue-800">
          Your account is managed securely by Supabase Auth.
        </p>
      </form>
      <p className="mt-7 text-center text-sm text-slate-500">
        Already exploring?{" "}
        <Link
          href="/login"
          className="font-medium text-blue-700 hover:text-blue-800"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
