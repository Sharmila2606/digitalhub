"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { TotpEnrollmentPanel } from "@/features/settings/components/totp-enrollment-panel";

export function TwoFactorCard() {
  const supabase = getSupabaseBrowserClient();
  const [factors, setFactors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const refreshFactors = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) {
      toast.error("Could not load authentication factors", {
        description: error.message,
      });
      return;
    }
    setFactors(
      (data?.totp ?? [])
        .filter((factor) => factor.status === "verified")
        .map((factor) => factor.id),
    );
  };

  useEffect(() => {
    let active = true;
    const loadFactors = async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        toast.error("Could not load authentication factors", {
          description: error.message,
        });
        return;
      }
      if (active) {
        setFactors(
          (data?.totp ?? [])
            .filter((factor) => factor.status === "verified")
            .map((factor) => factor.id),
        );
      }
    };
    void loadFactors();
    return () => {
      active = false;
    };
  }, [supabase]);

  const disableTwoFactor = async (factorId: string) => {
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (error) {
      toast.error("Could not disable two-factor authentication", {
        description: error.message,
      });
      return;
    }
    toast.success("Two-factor authentication disabled");
    await refreshFactors();
  };

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Two-factor authentication</CardTitle>
        <CardDescription>
          Protect your account with a TOTP authenticator app.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {factors.length > 0 ? (
          <div className="flex items-center justify-between gap-4 rounded-md border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Authenticator app enabled
                </p>
                <p className="text-xs text-slate-500">
                  TOTP verification is active.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void disableTwoFactor(factors[0])}
            >
              Disable
            </Button>
          </div>
        ) : (
          <TotpEnrollmentPanel onEnabled={refreshFactors} />
        )}
      </CardContent>
    </Card>
  );
}