"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Separator,
} from "@/components/ui/primitives";

/** Props for account security controls. */
export type SecurityTabProps = {
  profileEmail: string;
};

export function SecurityTab({ profileEmail }: SecurityTabProps) {
  const supabase = getSupabaseBrowserClient();
  const [factors, setFactors] = useState<string[]>([]);
  const [enrollment, setEnrollment] = useState<{
    id: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [enrollmentCode, setEnrollmentCode] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [passwordCode, setPasswordCode] = useState("");
  const [passwordFactorId, setPasswordFactorId] = useState("");
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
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
    const loadFactors = async () => {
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
    void loadFactors();
  }, [supabase]);

  const startEnrollment = async () => {
    setBusy(true);
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "DigitalHub",
    });
    setBusy(false);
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
  };

  const verifyEnrollment = async () => {
    if (!enrollment) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: enrollment.id,
      code: enrollmentCode,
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
    setEnrollmentCode("");
    await refreshFactors();
  };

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

  const updatePassword = async (nextPassword: string) => {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({
      password: nextPassword,
    });
    setBusy(false);
    if (error) {
      toast.error("Could not update password", { description: error.message });
      return;
    }
    toast.success("Password updated successfully.");
    setCurrentPassword("");
    setPassword("");
    setConfirmPassword("");
    setPasswordCode("");
    setPasswordFactorId("");
    setShowCurrentPassword(false);
  };

  const submitPassword = async () => {
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (password === currentPassword) {
      toast.error("New password must be different from the current password");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: profileEmail,
      password: currentPassword,
    });
    if (error) {
      setBusy(false);
      toast.error("Current password is incorrect.");
      return;
    }

    const { data: factorData, error: factorError } =
      await supabase.auth.mfa.listFactors();
    if (factorError) {
      await supabase.auth.signOut();
      setBusy(false);
      toast.error("Could not verify two-factor authentication", {
        description: factorError.message,
      });
      return;
    }

    const verifiedFactor = (factorData?.totp ?? []).find(
      (factor) => factor.status === "verified",
    );
    if (verifiedFactor) {
      setPasswordFactorId(verifiedFactor.id);
      setPasswordCode("");
      setPasswordDialogOpen(true);
      setBusy(false);
      return;
    }

    setBusy(false);
    await updatePassword(password);
  };

  const verifyPasswordCode = async () => {
    if (!passwordFactorId) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: passwordFactorId,
      code: passwordCode,
    });
    if (error) {
      setBusy(false);
      toast.error("Could not verify authenticator code", {
        description: error.message,
      });
      return;
    }
    setPasswordDialogOpen(false);
    await updatePassword(password);
  };

  return (
    <div className="space-y-5">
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
                  <ShieldCheck className="size-4" />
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
          ) : enrollment ? (
            <div className="space-y-4">
              <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
                <div className="rounded-md border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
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
                      value={enrollmentCode}
                      onChange={(event) =>
                        setEnrollmentCode(event.target.value.replace(/\D/g, ""))
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEnrollment(null)}>
                  Cancel
                </Button>
                <Button
                  disabled={busy || enrollmentCode.length !== 6}
                  onClick={() => void verifyEnrollment()}
                >
                  Verify & enable
                </Button>
              </div>
            </div>
          ) : (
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
          )}
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>
            Change the password for {profileEmail || "your account"}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 space-y-1.5">
            <Label htmlFor="current-password">Current password</Label>
            <div className="relative">
              <Input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                className="pr-10"
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                onClick={() => setShowCurrentPassword((value) => !value)}
                aria-label={
                  showCurrentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
              >
                {showCurrentPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
          </div>
          <Separator className="my-5" />
          <div className="flex justify-end">
            <Button
              disabled={
                busy ||
                !currentPassword ||
                !password ||
                !confirmPassword ||
                password !== confirmPassword ||
                password === currentPassword
              }
              onClick={() => void submitPassword()}
            >
              Update password
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm two-factor code</DialogTitle>
            <DialogDescription>
              Enter a 6-digit code from your authenticator app before changing
              your password.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="password-2fa-code">Authenticator code</Label>
            <Input
              id="password-2fa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={passwordCode}
              onChange={(event) =>
                setPasswordCode(event.target.value.replace(/\D/g, ""))
              }
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setPasswordDialogOpen(false);
                setPasswordCode("");
                setPasswordFactorId("");
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={busy || passwordCode.length !== 6}
              onClick={() => void verifyPasswordCode()}
            >
              Verify & update
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
