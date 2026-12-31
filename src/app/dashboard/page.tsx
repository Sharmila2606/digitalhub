import { DashboardPage } from "@/features/dashboard";
import { NewUser2FAPromptModal } from "@/features/dashboard/components/NewUser2FAPromptModal";

export default function DashboardRoute() {
  return (
    <>
      <NewUser2FAPromptModal />
      <DashboardPage />
    </>
  );
}
