import { ElementType } from "react";
import { IoMdHome } from "react-icons/io";

export interface SubNavItem {
  label: string;
  href: string;
  icon?: ElementType;
  badge?: string | number;
}

export interface NavItem {
  icon: ElementType;
  label: string;
  href?: string;
  badge?: string | number;
  children?: SubNavItem[];
  superAdminOnly?: boolean;
}

export const SIDEBAR_ITEMS: NavItem[] = [
  {
    icon: IoMdHome,
    label: "Dashboard",
    href: "/dashboard",
  }
];
