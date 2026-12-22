import { Toaster } from "sonner";
import { WorkspaceProvider } from "@/components/workspace-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WorkspaceProvider>
      <DashboardShell>{children}</DashboardShell>
      <Toaster richColors closeButton position="top-right" />
    </WorkspaceProvider>
  );
}
