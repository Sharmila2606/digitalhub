"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/primitives";

const promptWindowMs = 24 * 60 * 60 * 1000;

export function NewUser2FAPromptModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    let active = true;

    const checkEligibility = async () => {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.getUser();
      const user = data.user;
      if (!active || error || !user) return;

      const createdAt = Date.parse(user.created_at);
      const accountAge = Date.now() - createdAt;
      if (!Number.isFinite(createdAt) || accountAge < 0 || accountAge >= promptWindowMs)
        return;

      const dismissedKey = `dismissed_2fa_prompt_${user.id}`;
      try {
        if (window.localStorage.getItem(dismissedKey) !== null) return;
      } catch {
        return;
      }

      const { data: factors, error: factorsError } =
        await supabase.auth.mfa.listFactors();
      if (!active || factorsError) return;

      const hasVerifiedTotp = (factors.totp ?? []).some(
        (factor) => factor.status === "verified",
      );
      if (hasVerifiedTotp) return;

      setUserId(user.id);
      setOpen(true);
    };

    void checkEligibility();
    return () => {
      active = false;
    };
  }, []);

  const dismiss = () => {
    if (userId) {
      try {
        window.localStorage.setItem(`dismissed_2fa_prompt_${userId}`, "true");
      } catch {
        setOpen(false);
        return;
      }
    }
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setOpen(true);
        else dismiss();
      }}
    >
      <DialogContent className="max-w-md gap-5 p-7">
        <DialogHeader className="items-center text-center">
          <span className="mb-1 flex size-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <DialogTitle>Protect your workspace with 2FA</DialogTitle>
          <DialogDescription>
            Add an extra layer of security to keep your domains, API keys, and
            billing details safe.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button variant="outline" onClick={dismiss}>
            Maybe Later
          </Button>
          <Button
            onClick={() => {
              dismiss();
              router.push("/dashboard/settings?tab=security");
            }}
          >
            Enable 2FA Now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}