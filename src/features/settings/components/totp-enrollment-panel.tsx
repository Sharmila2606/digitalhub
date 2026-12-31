"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui/primitives";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { AuthenticatorSetupGuide } from "@/features/settings/components/authenticator-setup-guide";

export function TotpEnrollmentPanel({
  onEnabled,
}: {
  onEnabled: () => Promise<void>;
}) {
  const supabase = getSupabaseBrowserClient();
  const [enrollment, setEnrollment] = useState<{
    id: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const startEnrollment = async () => {
    setBusy(true);
    try {
      const { data: existingFactors, error: listError } =
        await supabase.auth.mfa.listFactors();
      if (listError) {
        toast.error("Could not check existing authentication factors", {
          description: listError.message,
        });
        return;
      }

      const unverifiedFactors = (existingFactors?.all ?? []).filter(
        (factor) =>
          factor.factor_type === "totp" && factor.status === "unverified",
      );
      for (const factor of unverifiedFactors) {
        const { error: cleanupError } = await supabase.auth.mfa.unenroll({
          factorId: factor.id,
        });
        if (cleanupError) {
          toast.error("Could not remove an incomplete 2FA setup", {
            description: cleanupError.message,
          });
          return;
        }
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "DigitalHub",
      });
      if (error) {
        toast.error("Could not start 2FA enrollment", {
          description: error.message,
        });
        return;
      }
      setEnrollment({
        id: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (error: unknown) {
      toast.error("Could not start 2FA enrollment", {
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const verifyEnrollment = async () => {
    if (!enrollment) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollment.id,
      code,
    });
    setBusy(false);
    if (error) {
      toast.error("Could not verify authenticator code", {
        description: error.message,
      });
      return;
    }
    toast.success("Two-factor authentication enabled");
    setEnrollment(null);
    setCode("");
    await onEnabled();
  };

  if (!enrollment) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-md border border-slate-200 p-4 dark:border-slate-800">
        <div>
          <p className="text-sm font-medium text-slate-800">
            Add an authenticator app
          </p>
          <p className="text-xs text-slate-500">
            Use a 6-digit TOTP code when signing in.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => void startEnrollment()}
        >
          Set up 2FA
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AuthenticatorSetupGuide />
      <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
        <div className="rounded-md border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enrollment.qrCode}
            alt="2FA Authenticator QR Code"
            className="h-40 w-40 rounded bg-white p-1"
          />
        </div>
        <div className="space-y-3">
          <div>
            <Label>Setup secret</Label>
            <p className="mt-1 break-all rounded-md bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700">
              {enrollment.secret}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="2fa-code">6-digit code</Label>
            <Input
              id="2fa-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            />
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => setEnrollment(null)}>
          Cancel
        </Button>
        <Button
          disabled={busy || code.length !== 6}
          onClick={() => void verifyEnrollment()}
        >
          Verify &amp; enable
        </Button>
      </div>
    </div>
  );
}