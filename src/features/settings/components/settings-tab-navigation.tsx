import {
  BellRing,
  Building2,
  Palette,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { TabsList, TabsTrigger } from "@/components/ui/primitives";

type SettingsTab =
  | "profile"
  | "workspace"
  | "preferences"
  | "security"
  | "appearance";

const items: { value: SettingsTab; label: string; icon: LucideIcon }[] = [
  { value: "profile", label: "Profile", icon: UserRound },
  { value: "workspace", label: "Workspace", icon: Building2 },
  { value: "preferences", label: "Preferences", icon: BellRing },
  { value: "security", label: "Security", icon: ShieldCheck },
  { value: "appearance", label: "Appearance", icon: Palette },
];

const triggerClass =
  "min-h-11 w-full justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-[state=active]:border-blue-700 data-[state=active]:bg-blue-700 data-[state=active]:text-white data-[state=active]:shadow-sm dark:text-slate-300 dark:hover:bg-slate-800 dark:data-[state=active]:border-blue-500 dark:data-[state=active]:bg-blue-600 md:min-h-10 md:border-0 md:bg-transparent md:data-[state=active]:bg-white md:data-[state=active]:text-slate-900 md:data-[state=active]:shadow-sm md:dark:data-[state=active]:bg-slate-800 md:dark:data-[state=active]:text-white";

export function SettingsTabNavigation() {
  return (
    <TabsList className="grid h-auto w-full grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 shadow-sm dark:border-slate-700 dark:bg-slate-900 md:flex md:flex-col md:items-stretch md:justify-start md:gap-1 md:overflow-visible md:rounded-md md:border-0 md:bg-transparent md:p-0 md:shadow-none">
      {items.map(({ value, label, icon: Icon }) => (
        <TabsTrigger
          key={value}
          value={value}
          className={triggerClass}
        >
          <Icon className="size-4 shrink-0" />
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}