"use client";

import { useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@/components/ui/primitives";
import type { SettingsState } from "@/types";

/** Props for appearance preferences. */
export type AppearanceTabProps = {
  settings: SettingsState;
  update: (key: keyof SettingsState, value: string | boolean) => void;
  footer?: React.ReactNode;
};

export function AppearanceTab({ settings, update, footer }: AppearanceTabProps) {
  const [font, setFont] = useState(() =>
    typeof window === "undefined"
      ? "plus-jakarta"
      : window.localStorage.getItem("digitalhub-font") || "plus-jakarta",
  );

  const changeFont = (value: string) => {
    setFont(value);
    document.documentElement.dataset.font = value;
    window.localStorage.setItem("digitalhub-font", value);
  };

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Adjust the workspace visual theme.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-md border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-md bg-slate-100 text-slate-700">
              {settings.darkTheme ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </span>
            <div>
              <p className="text-sm font-medium text-slate-800">Dark theme</p>
              <p className="text-xs text-slate-500">Apply a darker workspace palette.</p>
            </div>
          </div>
          <Switch
            checked={settings.darkTheme}
            onCheckedChange={(isDark) => {
              document.documentElement.classList.toggle("dark", isDark);
              window.localStorage.setItem("digitalhub-theme", isDark ? "dark" : "light");
              update("darkTheme", isDark);
            }}
            aria-label="Enable dark theme"
          />
        </div>
        <div className="mt-5 max-w-sm space-y-1.5">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-50">Interface font</p>
          <Select value={font} onValueChange={changeFont}>
            <SelectTrigger aria-label="Interface font"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="plus-jakarta">Plus Jakarta Sans</SelectItem>
              <SelectItem value="book-antiqua">Book Antiqua</SelectItem>
              <SelectItem value="cambria">Cambria</SelectItem>
              <SelectItem value="maiandra">Maiandra GD</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Check className="size-3.5 text-emerald-600" /> Theme preference is applied after saving.
        </div>
      </CardContent>
      {footer && <CardFooter className="justify-end gap-2">{footer}</CardFooter>}
    </Card>
  );
}
