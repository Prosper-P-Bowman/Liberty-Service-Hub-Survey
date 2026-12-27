import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Forgot password");

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
