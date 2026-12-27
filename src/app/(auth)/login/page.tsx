import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Log in");

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
