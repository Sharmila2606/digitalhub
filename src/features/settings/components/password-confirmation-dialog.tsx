import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from "@/components/ui/primitives";

type PasswordConfirmationDialogProps = {
  open: boolean;
  code: string;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onCodeChange: (value: string) => void;
  onCancel: () => void;
  onVerify: () => void;
};

export function PasswordConfirmationDialog({
  open,
  code,
  busy,
  onOpenChange,
  onCodeChange,
  onCancel,
  onVerify,
}: PasswordConfirmationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            value={code}
            onChange={(event) => onCodeChange(event.target.value.replace(/\D/g, ""))}
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button disabled={busy || code.length !== 6} onClick={onVerify}>
            Verify &amp; update
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}