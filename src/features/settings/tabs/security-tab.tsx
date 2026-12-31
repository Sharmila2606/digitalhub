"use client";

import { PasswordCard } from "@/features/settings/components/password-card";
import { TwoFactorCard } from "@/features/settings/components/two-factor-card";

export type SecurityTabProps = {
  profileEmail: string;
};

export function SecurityTab({ profileEmail }: SecurityTabProps) {
  return (
    <div className="space-y-5">
      <TwoFactorCard />
      <PasswordCard profileEmail={profileEmail} />
    </div>
  );
}