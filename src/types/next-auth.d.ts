import "next-auth";
import "next-auth/jwt";

type AppRole = "CREATOR" | "RESPONDENT";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: AppRole; name?: string | null; email?: string | null };
  }
  interface User {
    role?: AppRole;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: AppRole;
    remember?: boolean;
    sv?: number;
  }
}
