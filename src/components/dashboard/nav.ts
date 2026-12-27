import { BarChart3, CircleHelp, ClipboardList, Mail, ShieldCheck, User } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Surveys", icon: ClipboardList },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/impact", label: "My Impact", icon: BarChart3 },
  { href: "/dashboard/faq", label: "FAQ", icon: CircleHelp },
  { href: "/dashboard/roles", label: "Roles & Responsibilities", icon: ShieldCheck },
  { href: "/dashboard/contact", label: "Contact Us", icon: Mail },
];
