import { RegisterForm } from "@/components/auth/register-form";
import { titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Create account");

export default function RegisterPage() {
  return <RegisterForm />;
}
