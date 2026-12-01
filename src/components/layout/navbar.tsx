"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  Calendar,
  Menu,
  User as UserIcon,
  Settings,
  LogOut,
  ChevronDown,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { toggleSidebar } from "@/redux/slices/dashboardSlice";
import { logout, setUser } from "@/redux/slices/authSlice";
import { useLogoutMutation, useGetProfileQuery } from "@/redux/features/auth/authApi";

export default function Navbar() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [logoutApi] = useLogoutMutation();

  // Fetch logged-in user profile from server so it's always fresh and persistent across reloads
  const { data: profileResponse } = useGetProfileQuery();
  const profile = profileResponse?.data;
  const currentUser = profile || user;

  // Sync fresh profile to Redux auth state
  useEffect(() => {
    if (profile) {
      dispatch(setUser(profile));
    }
  }, [profile, dispatch]);

  const [formattedTime, setFormattedTime] = useState<string>("");
  const [timeZoneName, setTimeZoneName] = useState<string>("");
  const [greeting, setGreeting] = useState<string>("Good Afternoon,");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live Clock & Oman Timezone (Asia/Muscat — GST, UTC+4)
  useEffect(() => {
    const OMAN_TIMEZONE = "Asia/Muscat";

    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: OMAN_TIMEZONE,
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hour12: true,
      };
      setFormattedTime(now.toLocaleString("en-US", options));

      // Dynamic Greeting based on Oman's local hour
      try {
        const omanHourStr = new Intl.DateTimeFormat("en-US", {
          timeZone: OMAN_TIMEZONE,
          hour: "numeric",
          hour12: false,
        }).format(now);
        const hour = parseInt(omanHourStr, 10);
        if (hour < 12) {
          setGreeting("Good Morning,");
        } else if (hour < 18) {
          setGreeting("Good Afternoon,");
        } else {
          setGreeting("Good Evening,");
        }
      } catch {
        setGreeting("Good Day,");
      }

      // Timezone Name (Gulf Standard Time • Oman)
      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone: OMAN_TIMEZONE,
          timeZoneName: "long",
        }).formatToParts(now);
        const tz =
          parts.find((p) => p.type === "timeZoneName")?.value ||
          "Gulf Standard Time";
        setTimeZoneName(`${tz} (Oman)`);
      } catch {
        setTimeZoneName("Gulf Standard Time (Oman)");
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    try {
      await logoutApi().unwrap();
    } catch {
      // Clear client state even if backend network error occurs
      dispatch(logout());
    } finally {
      toast.success("Logged out successfully");
      router.push("/login");
    }
  };

  const displayName =
    currentUser?.fullName || currentUser?.userName || user?.userName || "Admin";
  const initials = displayName.slice(0, 2).toUpperCase();
  const photoUrl = currentUser?.profilePhoto?.url || currentUser?.avatarUrl;

  return (
    <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between gap-3 sm:gap-6 bg-surface-main px-3.5 sm:px-4 md:px-6 border-b border-border-primary select-none print:hidden">
      {/* Left Section — Mobile Menu Toggle & Global Search Bar */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-xl">
        {/* Mobile menu toggle */}
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="rounded-lg p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors lg:hidden cursor-pointer shrink-0"
          aria-label="Toggle Sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Search Bar */}
        <div className="relative flex-1 min-w-0 max-w-144.75">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-full pt-2 pb-2.25 pl-9 pr-3 sm:pr-14 bg-surface-card border border-border-secondary rounded-xl text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-accent/50 transition-colors truncate"
          />
          <div className="hidden sm:block absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-surface-hover border border-border-secondary text-[10px] text-text-secondary font-mono pointer-events-none">
            Ctrl + K
          </div>
        </div>
      </div>

      {/* Right Section — Notifications, Date & Profile Greeting */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Real-time Notification Dropdown */}

        {/* Date & Time Widget */}
        <div className="hidden lg:flex items-center px-3.5 py-1.5 gap-2.5 rounded-xl bg-surface-card border border-border-secondary">
          <Calendar className="h-4 w-4 text-text-accent shrink-0" />
          <div className="flex flex-col leading-none gap-0.5">
            <span className="text-[11px] font-semibold text-text-primary tracking-tight">
              {formattedTime || "Loading time..."}
            </span>
            <p className="text-[10px] text-text-muted tracking-tight">
              {timeZoneName || "Local Time"}
            </p>
          </div>
        </div>

        {/* Greeting & Admin Avatar Dropdown */}
        <div className="relative pl-0 sm:pl-2 shrink-0" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-surface-hover/70 transition-colors cursor-pointer select-none group"
            aria-expanded={isDropdownOpen}
          >
            <div className="hidden md:flex flex-col text-right leading-none">
              <span className="text-[11px] text-text-secondary">
                {greeting}
              </span>
              <span className="text-xs font-bold text-text-accent mt-0.5 capitalize">
                {displayName}
              </span>
            </div>

            <div className="relative flex h-9 w-9 items-center justify-center rounded-full overflow-hidden bg-surface-hover border border-border-accent/40 text-text-accent font-bold text-xs shadow-xs group-hover:border-border-accent transition-colors shrink-0">
              {photoUrl ? (
                <Image
                  src={photoUrl}
                  alt={displayName}
                  width={36}
                  height={36}
                  className="w-full h-full object-cover"
                  unoptimized
                />
              ) : (
                initials
              )}
            </div>

            <ChevronDown
              className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 ${
                isDropdownOpen ? "rotate-180 text-text-primary" : ""
              }`}
            />
          </button>

          {/* Profile Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-surface-card border border-border-secondary shadow-2xl shadow-black/80 p-2 z-50 animate-in fade-in-0 zoom-in-95 duration-150">
              {/* User Header */}
              <div className="px-3 py-2.5 border-b border-border-primary mb-1">
                <p className="text-xs font-bold text-text-primary truncate capitalize">
                  {displayName}
                </p>
                <p className="text-[11px] text-text-muted truncate mt-0.5">
                  {user?.email || "admin@sukran.com"}
                </p>
                <div className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full bg-surface-accent/10 border border-border-accent/20 text-[10px] font-semibold text-text-accent uppercase tracking-wider">
                  <Shield className="w-2.5 h-2.5" />
                  <span>{currentUser?.role || "—"}</span>
                </div>
              </div>

              {/* Menu Items */}
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors cursor-pointer text-left"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Account Profile</span>
                </button>

                <Link
                  href="/settings"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>System Settings</span>
                </Link>
              </div>

              {/* Divider */}
              <div className="h-px bg-border-primary my-1.5" />

              {/* Logout Button */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-status-error hover:bg-status-error/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Account Profile Modal */}
    </header>
  );
}
