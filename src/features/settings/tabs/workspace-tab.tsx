"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import type { SettingsState } from "@/types";

/** Props for workspace identity and display preferences. */
export type WorkspaceTabProps = {
  settings: SettingsState;
  update: (key: keyof SettingsState, value: string | boolean) => void;
  footer?: React.ReactNode;
};

export function WorkspaceTab({ settings, update, footer }: WorkspaceTabProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>
          Workspace identity and default billing display.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="workspace-name">Workspace name</Label>
          <Input
            id="workspace-name"
            value={settings.workspaceName}
            onChange={(event) => update("workspaceName", event.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Default currency</Label>
            <Select
              value={settings.currency}
              onValueChange={(value) => update("currency", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  { value: "USD", label: "USD ($)" },
                  { value: "INR", label: "INR (₹)" },
                ].map((currency) => (
                  <SelectItem key={currency.value} value={currency.value}>
                    {currency.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Date format</Label>
            <Select
              value={settings.dateFormat}
              onValueChange={(value) => update("dateFormat", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MMM d, yyyy">Dec 21, 2026</SelectItem>
                <SelectItem value="MM/dd/yyyy">12/21/2026</SelectItem>
                <SelectItem value="dd/MM/yyyy">21/12/2026</SelectItem>
                <SelectItem value="yyyy-MM-dd">2026-12-21</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
      {footer && (
        <CardFooter className="justify-end gap-2">{footer}</CardFooter>
      )}
    </Card>
  );
}
