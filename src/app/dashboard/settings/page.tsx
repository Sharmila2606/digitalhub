import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { SettingsPage } from "@/features/settings";

export default function SettingsRoute() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl">
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      }
    >
      <SettingsPage />
    </Suspense>
  );
}
