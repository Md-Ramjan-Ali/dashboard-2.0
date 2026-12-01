"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Settings, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppSelector, useAppDispatch } from "@/redux/hooks";
import { setSidebarOpen } from "@/redux/slices/dashboardSlice";
import { useGetProfileQuery } from "@/redux/features/auth/authApi";
import { SIDEBAR_ITEMS } from "./sidebar-items";

export default function Sidebar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { data: profileResponse } = useGetProfileQuery();
  const profile = profileResponse?.data;
  const currentUser = profile || user;
  const role = profile?.role;
  // Temporary setup mode: show all configured sidebar items without RBAC filtering.
  const visibleSidebarItems = SIDEBAR_ITEMS;

  const isSidebarOpen = useAppSelector(
    (state) => state.dashboard.isSidebarOpen,
  );

  // Auto-reset manual dropdown state on route transition so non-active menus collapse automatically
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [manualMenuState, setManualMenuState] = useState<Record<string, boolean>>({});

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setManualMenuState({});
  }

  const toggleMenu = (label: string, defaultOpen: boolean) => {
    setManualMenuState((prev) => ({
      ...prev,
      [label]: !(prev[label] ?? defaultOpen),
    }));
  };

  // Close sidebar on mobile after navigating to a route
  const handleNavClick = () => {
    if (window.innerWidth < 1024) {
      dispatch(setSidebarOpen(false));
    }
  };

  const displayName = currentUser?.fullName || currentUser?.userName || "Admin User";
  const initials = displayName.slice(0, 2).toUpperCase();
  const photoUrl = currentUser?.profilePhoto?.url || currentUser?.avatarUrl;

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={cn(
          "fixed inset-0 bg-surface-main/80 backdrop-blur-xs z-40 transition-opacity lg:hidden",
          isSidebarOpen
            ? "opacity-100 visible"
            : "opacity-0 invisible pointer-events-none",
        )}
        onClick={() => dispatch(setSidebarOpen(false))}
      />

      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-screen w-66 bg-surface-sidebar border-r border-border-primary transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 shrink-0 flex flex-col justify-between select-none print:hidden",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col h-full w-full overflow-hidden">
          {/* Brand Header — Fixed h-20 height matching Navbar */}
          <div className="h-20 flex items-center p-5 gap-3.5 self-stretch border-b border-border-primary shrink-0">
            <Link
              href="/dashboard"
              onClick={handleNavClick}
              className="flex flex-col group cursor-pointer justify-center"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-text-primary tracking-wide leading-none">
                  Shukran <span className="text-text-accent">Admin</span>
                </span>
              </div>
              <p className="text-[11px] text-text-muted font-medium tracking-wider mt-1 leading-none">
                Control • Monitor • Grow
              </p>
            </Link>
          </div>

          {/* Navigation Menu + Footer Section */}
          <div className="flex-1 flex flex-col justify-between p-3 overflow-hidden">
            <nav className="flex-1 w-full overflow-y-auto custom-scrollbar pr-1">
              <div className="space-y-1 w-full">
                {visibleSidebarItems.map((item) => {
                  const Icon = item.icon;

                  // Handle collapsible parent items
                  if (item.children && item.children.length > 0) {
                    const isAnyChildActive = item.children.some(
                      (c) =>
                        pathname === c.href ||
                        (c.href !== "/dashboard" && pathname.startsWith(c.href)),
                    );
                    const isOpen = manualMenuState[item.label] ?? isAnyChildActive;

                    return (
                      <div key={item.label} className="w-full">
                        <button
                          type="button"
                          onClick={() => toggleMenu(item.label, isAnyChildActive)}
                          className={cn(
                            "flex items-center justify-between px-3.5 py-2.5 rounded-sm transition-all duration-100 group w-full text-[13.5px] cursor-pointer",
                            isAnyChildActive
                              ? "text-text-primary bg-surface-hover/90 font-medium"
                              : "text-text-secondary hover:bg-surface-hover hover:text-text-primary font-normal",
                          )}
                        >
                          <div className="flex items-center gap-3 truncate">
                            <Icon
                              className={cn(
                                "w-4.5 h-4.5 shrink-0 transition-transform duration-150 group-hover:scale-105",
                                isAnyChildActive
                                  ? "text-text-accent"
                                  : "text-text-secondary group-hover:text-text-primary",
                              )}
                              strokeWidth={isAnyChildActive ? 2.2 : 1.8}
                            />
                            <span className="truncate">{item.label}</span>
                          </div>

                          <ChevronRight 
                            className={cn(
                              "w-4 h-4 shrink-0 transition-transform duration-200 text-text-muted group-hover:text-text-primary",
                              isOpen && "rotate-90 text-text-primary",
                            )}
                          />
                        </button>

                        {isOpen && (
                          <div className="mt-1 space-y-1 w-full">
                            {item.children.map((subItem) => {
                              const isSubActive =
                                pathname === subItem.href ||
                                (subItem.href !== "/dashboard" &&
                                  pathname.startsWith(subItem.href));
                              const SubIcon = subItem.icon;

                              return (
                                <Link
                                  key={subItem.href}
                                  prefetch={true}
                                  href={subItem.href}
                                  onClick={handleNavClick}
                                  className={cn(
                                    "flex items-center justify-between px-3.5 py-2.5 rounded-sm transition-all duration-100 group w-full text-[13.5px]",
                                    isSubActive
                                      ? "bg-surface-accent text-text-inverse font-semibold shadow-xs"
                                      : "text-text-secondary hover:bg-surface-hover hover:text-text-primary font-normal",
                                  )}
                                >
                                  <div className="flex items-center gap-3 truncate">
                                    {SubIcon && (
                                      <SubIcon
                                        className={cn(
                                          "w-4.5 h-4.5 shrink-0 transition-transform duration-150 group-hover:scale-105",
                                          isSubActive
                                            ? "text-text-inverse"
                                            : "text-text-secondary group-hover:text-text-primary",
                                        )}
                                        strokeWidth={isSubActive ? 2.2 : 1.8}
                                      />
                                    )}
                                    <span className="truncate">{subItem.label}</span>
                                  </div>
                                  {subItem.badge !== undefined && (
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ml-2",
                                        isSubActive
                                          ? "bg-surface-main/25 text-text-inverse"
                                          : "bg-surface-accent text-text-inverse",
                                      )}
                                    >
                                      {subItem.badge}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Normal single nav link
                  const isActive =
                    pathname === item.href ||
                    (item.href &&
                      item.href !== "/dashboard" &&
                      pathname.startsWith(item.href)) ||
                    (item.href === "/dashboard" &&
                      pathname.startsWith("/live-map"));

                  return (
                    <Link
                      key={item.href || item.label}
                      prefetch={true}
                      href={item.href || "#"}
                      onClick={handleNavClick}
                      className={cn(
                        "flex items-center justify-between px-3.5 py-2.5 rounded-sm transition-all duration-100 group w-full text-[13.5px]",
                        isActive
                          ? "bg-surface-accent text-text-inverse font-semibold shadow-xs"
                          : "text-text-secondary hover:bg-surface-hover hover:text-text-primary font-normal",
                      )}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <Icon
                          className={cn(
                            "w-4.5 h-4.5 shrink-0 transition-transform duration-150 group-hover:scale-105",
                            isActive
                              ? "text-text-inverse"
                              : "text-text-secondary group-hover:text-text-primary",
                          )}
                          strokeWidth={isActive ? 2.2 : 1.8}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ml-2",
                            isActive
                              ? "bg-surface-main/25 text-text-inverse"
                              : "bg-surface-accent text-text-inverse",
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Bottom Section: Admin User Footer Card */}
            <div className="pt-3 border-t border-border-primary mt-2 shrink-0">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-card border border-border-secondary">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    suppressHydrationWarning
                    className="relative w-8 h-8 rounded-full overflow-hidden bg-surface-hover text-text-accent font-bold text-xs flex items-center justify-center shrink-0 border border-border-accent/30 shadow-xs"
                  >
                    {photoUrl ? (
                      <Image
                        src={photoUrl}
                        alt={displayName}
                        width={32}
                        height={32}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      suppressHydrationWarning
                      className="text-xs font-semibold text-text-primary truncate leading-tight capitalize"
                    >
                      {displayName}
                    </p>
                    <p
                      suppressHydrationWarning
                      className="text-[10px] text-text-muted font-mono uppercase tracking-wider truncate mt-0.5"
                    >
                      {role || "—"}
                    </p>
                  </div>
                </div>

                <Link
                  href="/settings"
                  onClick={handleNavClick}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
                  title="Settings"
                >
                  <Settings className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
