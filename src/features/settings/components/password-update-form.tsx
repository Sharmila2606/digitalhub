"use client";

import { Eye, EyeOff } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Separator,
} from "@/components/ui/primitives";

export type PasswordUpdateFormProps = {
  profileEmail: string;
  currentPassword: string;
  password: string;
  confirmPassword: string;
  showCurrentPassword: boolean;
  busy: boolean;
  onCurrentPasswordChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onToggleCurrentPassword: () => void;
  onSubmit: () => void;
};

export function PasswordUpdateForm({
  profileEmail,
  currentPassword,
  password,
  confirmPassword,
  showCurrentPassword,
  busy,
  onCurrentPasswordChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onToggleCurrentPassword,
  onSubmit,
}: PasswordUpdateFormProps) {
  return (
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
              onChange={(event) => onCurrentPasswordChange(event.target.value)}
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              onClick={onToggleCurrentPassword}
              aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
            >
              {showCurrentPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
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
              onChange={(event) => onPasswordChange(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirm password</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => onConfirmPasswordChange(event.target.value)}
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
            onClick={onSubmit}
          >
            Update password
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}