import { Toaster } from "sonner";
import { AuthLayout } from "@/components/auth/auth-layout";

export default function AuthenticationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthLayout>
      {children}
      <Toaster richColors closeButton position="top-right" />
    </AuthLayout>
  );
}
