import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Reset password");

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
