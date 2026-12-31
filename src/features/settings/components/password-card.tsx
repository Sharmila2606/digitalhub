"use client";

import { useState } from "react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PasswordConfirmationDialog } from "@/features/settings/components/password-confirmation-dialog";
import { PasswordUpdateForm } from "@/features/settings/components/password-update-form";

export function PasswordCard({ profileEmail }: { profileEmail: string }) {
  const supabase = getSupabaseBrowserClient();
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const updatePassword = async (nextPassword: string) => {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: nextPassword });
    setBusy(false);
    if (error) {
      toast.error("Could not update password", { description: error.message });
      return;
    }
    toast.success("Password updated successfully.");
    setCurrentPassword("");
    setPassword("");
    setConfirmPassword("");
    setCode("");
    setFactorId("");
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

    const { data, error: factorError } = await supabase.auth.mfa.listFactors();
    if (factorError) {
      await supabase.auth.signOut();
      setBusy(false);
      toast.error("Could not verify two-factor authentication", {
        description: factorError.message,
      });
      return;
    }

    const verifiedFactor = (data?.totp ?? []).find(
      (factor) => factor.status === "verified",
    );
    if (verifiedFactor) {
      setFactorId(verifiedFactor.id);
      setCode("");
      setDialogOpen(true);
      setBusy(false);
      return;
    }

    setBusy(false);
    await updatePassword(password);
  };

  const verifyCode = async () => {
    if (!factorId) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code,
    });
    if (error) {
      setBusy(false);
      toast.error("Could not verify authenticator code", {
        description: error.message,
      });
      return;
    }
    setDialogOpen(false);
    await updatePassword(password);
  };

  return (
    <>
      <PasswordUpdateForm
        profileEmail={profileEmail}
        currentPassword={currentPassword}
        password={password}
        confirmPassword={confirmPassword}
        showCurrentPassword={showCurrentPassword}
        busy={busy}
        onCurrentPasswordChange={setCurrentPassword}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onToggleCurrentPassword={() => setShowCurrentPassword((value) => !value)}
        onSubmit={() => void submitPassword()}
      />
      <PasswordConfirmationDialog
        open={dialogOpen}
        code={code}
        busy={busy}
        onOpenChange={setDialogOpen}
        onCodeChange={setCode}
        onCancel={() => {
          setDialogOpen(false);
          setCode("");
          setFactorId("");
        }}
        onVerify={() => void verifyCode()}
      />
    </>
  );
}