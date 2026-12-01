"use client";

import React, { useState, useId } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";

interface CustomDatePickerProps {
  value?: string; // Expects "MM/DD/YYYY" or "YYYY-MM-DD"
  onChange: (dateStr: string, dayOfWeek?: string) => void;
  label?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  minYear?: number;
  maxYear?: number;
  className?: string;
  triggerClassName?: string;
  onClear?: () => void;
  showOnlyFormattedDate?: boolean;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function parseDate(dateStr?: string): Date | null {
  if (!dateStr || typeof dateStr !== "string") return null;

  // Format: DD/MM/YYYY or MM/DD/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
    const parts = dateStr.split("/").map(Number);
    let d = parts[0];
    let m = parts[1];
    const y = parts[2];
    // If m > 12 and d <= 12, it was MM/DD/YYYY, swap them
    if (m > 12 && d <= 12) {
      const temp = d;
      d = m;
      m = temp;
    }
    const date = new Date(y, m - 1, d);
    return isNaN(date.getTime()) ? null : date;
  }

  // Format: YYYY-MM-DD
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(dateStr)) {
    const cleanStr = dateStr.split("T")[0];
    const [y, m, d] = cleanStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateDDMMYYYY(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function formatDateMMDDYYYY(date: Date): string {
  return formatDateDDMMYYYY(date);
}

/**
 * Safely converts a date string (DD/MM/YYYY or YYYY-MM-DD) into an ISO string
 * with midday UTC (12:00:00Z) so timezone offset never changes the calendar day.
 */
export function formatSafeISODate(dateStr?: string): string | undefined {
  if (!dateStr || !dateStr.trim()) return undefined;

  let day: number | undefined;
  let month: number | undefined;
  let year: number | undefined;

  if (dateStr.includes("/")) {
    const parts = dateStr.split("/").map(Number);
    if (parts.length === 3) {
      let d = parts[0];
      let m = parts[1];
      const y = parts[2];
      if (m > 12 && d <= 12) {
        const temp = d;
        d = m;
        m = temp;
      }
      day = d;
      month = m;
      year = y;
    }
  } else if (dateStr.includes("-")) {
    const clean = dateStr.split("T")[0];
    const parts = clean.split("-").map(Number);
    if (parts.length === 3) {
      year = parts[0];
      month = parts[1];
      day = parts[2];
    }
  }

  if (year && month && day) {
    const safeDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    return safeDate.toISOString();
  }

  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    const safeDate = new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0)
    );
    return safeDate.toISOString();
  }

  return dateStr;
}

/**
 * Converts an ISO string or Date from server into "DD/MM/YYYY" for display & form pre-fill
 */
export function formatDisplayDate(dateStr?: string | Date | null): string {
  if (!dateStr) return "";
  if (typeof dateStr === "string") {
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
      return dateStr;
    }
    if (dateStr.includes("-")) {
      const clean = dateStr.split("T")[0];
      const [y, m, d] = clean.split("-").map(Number);
      if (y && m && d) {
        return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
      }
    }
  }
  const dateObj = new Date(dateStr);
  if (isNaN(dateObj.getTime())) return "";
  const d = String(dateObj.getUTCDate()).padStart(2, "0");
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
  const y = dateObj.getUTCFullYear();
  return `${d}/${m}/${y}`;
}

export default function CustomDatePicker({
  value,
  onChange,
  label,
  error,
  placeholder = "Select date",
  disabled = false,
  minYear,
  maxYear,
  className,
  triggerClassName,
  onClear,
  showOnlyFormattedDate = false,
}: CustomDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerButtonId = useId();

  const selectedDate = parseDate(value);
  const today = new Date();

  const currentYear = today.getFullYear();
  const startYear = minYear ?? currentYear - 3;
  const endYear = maxYear ?? currentYear + 8;
  const yearOptions = Array.from(
    { length: endYear - startYear + 1 },
    (_, i) => startYear + i,
  );

  // Calendar view month & year
  const [viewDate, setViewDate] = useState<Date>(() => selectedDate || today);
  const [prevValue, setPrevValue] = useState(value);

  // Sync viewDate when value prop changes
  if (prevValue !== value) {
    setPrevValue(value);
    if (selectedDate) {
      setViewDate(selectedDate);
    }
  }

  const viewMonth = viewDate.getMonth();
  const viewYear = viewDate.getFullYear();

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(viewYear, viewMonth - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(viewYear, viewMonth + 1, 1));
  };

  const handleMonthSelect = (mIndex: number) => {
    setViewDate(new Date(viewYear, mIndex, 1));
  };

  const handleYearSelect = (yValue: number) => {
    setViewDate(new Date(yValue, viewMonth, 1));
  };

  const handleDateClick = (dayDate: Date) => {
    const formatted = formatDateMMDDYYYY(dayDate);
    const dayName = dayDate.toLocaleDateString("en-US", { weekday: "long" });
    onChange(formatted, dayName);
    setIsOpen(false);
  };

  const handleSelectToday = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = new Date();
    const formatted = formatDateMMDDYYYY(now);
    const dayName = now.toLocaleDateString("en-US", { weekday: "long" });
    onChange(formatted, dayName);
    setViewDate(now);
    setIsOpen(false);
  };

  // Generate 42 day cells (prev month padding, current month, next month padding)
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sun
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  interface CalendarCell {
    date: Date;
    dayNum: number;
    isCurrentMonth: boolean;
    isToday: boolean;
    isSelected: boolean;
  }

  const cells: CalendarCell[] = [];

  // Previous month trailing days
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const dateObj = new Date(viewYear, viewMonth - 1, d);
    cells.push({
      date: dateObj,
      dayNum: d,
      isCurrentMonth: false,
      isToday: isSameDate(dateObj, today),
      isSelected: selectedDate ? isSameDate(dateObj, selectedDate) : false,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInCurrentMonth; d++) {
    const dateObj = new Date(viewYear, viewMonth, d);
    cells.push({
      date: dateObj,
      dayNum: d,
      isCurrentMonth: true,
      isToday: isSameDate(dateObj, today),
      isSelected: selectedDate ? isSameDate(dateObj, selectedDate) : false,
    });
  }

  // Next month leading days (fill up to 42 cells or complete week)
  const remainingCells = 42 - cells.length;
  for (let d = 1; d <= remainingCells; d++) {
    const dateObj = new Date(viewYear, viewMonth + 1, d);
    cells.push({
      date: dateObj,
      dayNum: d,
      isCurrentMonth: false,
      isToday: isSameDate(dateObj, today),
      isSelected: selectedDate ? isSameDate(dateObj, selectedDate) : false,
    });
  }

  function isSameDate(d1: Date, d2: Date): boolean {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  // Formatted display text for trigger button
  const displayLabel = selectedDate
    ? selectedDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const dayOfWeekLabel = selectedDate
    ? selectedDate.toLocaleDateString("en-US", { weekday: "short" })
    : "";

  return (
    <div className={cn("relative w-full", className)}>
      {label && (
        <label
          htmlFor={triggerButtonId}
          className="flex items-center gap-1.5 text-text-muted text-[11px] font-bold tracking-wider uppercase mb-1.5"
        >
          <CalendarIcon className="w-3.5 h-3.5 text-text-accent" />
          <span>{label}</span>
        </label>
      )}

      {/* Popover wrapper using Base UI Portal */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          id={triggerButtonId}
          disabled={disabled}
          className={cn(
            "w-full flex items-center justify-between px-3.5 py-2.5 sm:py-3 rounded-xl border text-xs transition-all cursor-pointer select-none",
            "bg-surface-input text-text-primary",
            isOpen
              ? "border-border-accent/80 ring-2 ring-border-accent/20"
              : error
                ? "border-status-error/80 ring-1 ring-status-error/30"
                : "border-border-input hover:border-border-input/80 hover:bg-surface-hover/30",
            disabled && "opacity-50 cursor-not-allowed",
            triggerClassName,
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarIcon
              className={cn(
                "w-4 h-4 shrink-0 transition-colors",
                isOpen ? "text-text-accent" : "text-text-muted",
              )}
            />

            {selectedDate ? (
              <div className="flex items-center gap-2 truncate">
                {showOnlyFormattedDate ? (
                  <span className="font-semibold text-text-primary text-xs truncate">
                    {dayOfWeekLabel}, {displayLabel}
                  </span>
                ) : (
                  <>
                    <span className="font-semibold text-text-primary text-xs">
                      {formatDateMMDDYYYY(selectedDate)}
                    </span>
                    <span className="text-[11px] text-text-muted px-1.5 py-0.5 rounded-md bg-surface-card border border-border-primary font-medium">
                      {dayOfWeekLabel}, {displayLabel}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <span className="text-text-muted text-xs font-normal">
                {placeholder}
              </span>
            )}
          </div>

          {onClear && selectedDate ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onClear();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  e.preventDefault();
                  onClear();
                }
              }}
              className="p-0.5 rounded hover:bg-surface-hover text-text-muted hover:text-text-primary transition-colors shrink-0 ml-1.5 cursor-pointer"
              title="Clear date"
              aria-label="Clear date"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          ) : (
            <ChevronDown
              className={cn(
                "w-4 h-4 text-text-muted shrink-0 transition-transform duration-200 ml-1.5",
                isOpen && "rotate-180 text-text-accent",
              )}
            />
          )}
        </PopoverTrigger>

        {/* Calendar content portaled into document.body - never clipped by modal boundaries */}
        <PopoverContent
          side="top"
          align="start"
          sideOffset={8}
          className="w-77.5 p-3.5 bg-surface-card border border-border-secondary rounded-2xl shadow-2xl backdrop-blur-md"
        >
          {/* Header Controls: Month & Year select, Prev & Next buttons */}
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-border-primary/80 gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover border border-transparent hover:border-border-primary transition-all cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Month & Year Select Dropdowns */}
            <div className="flex items-center gap-1.5 flex-1 justify-center">
              {/* Month Select */}
              <div className="relative">
                <select
                  value={viewMonth}
                  onChange={(e) => handleMonthSelect(Number(e.target.value))}
                  className="appearance-none pl-2.5 pr-6 py-1 bg-surface-input border border-border-input rounded-lg text-xs font-semibold text-text-primary hover:border-border-accent/50 focus:outline-hidden focus:border-border-accent transition-colors cursor-pointer"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option
                      key={name}
                      value={idx}
                      className="bg-surface-card text-text-primary"
                    >
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-text-muted absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Year Select */}
              <div className="relative">
                <select
                  value={viewYear}
                  onChange={(e) => handleYearSelect(Number(e.target.value))}
                  className="appearance-none pl-2.5 pr-6 py-1 bg-surface-input border border-border-input rounded-lg text-xs font-semibold text-text-primary hover:border-border-accent/50 focus:outline-hidden focus:border-border-accent transition-colors cursor-pointer"
                >
                  {yearOptions.map((y) => (
                    <option
                      key={y}
                      value={y}
                      className="bg-surface-card text-text-primary"
                    >
                      {y}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-text-muted absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover border border-transparent hover:border-border-primary transition-all cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAYS_SHORT.map((day, idx) => (
              <span
                key={day}
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wider py-1",
                  idx === 0 || idx === 6
                    ? "text-text-muted/60"
                    : "text-text-muted",
                )}
              >
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              const isSelected = cell.isSelected;
              const isToday = cell.isToday;
              const isCurrentMonth = cell.isCurrentMonth;

              return (
                <button
                  key={`${cell.date.toISOString()}-${idx}`}
                  type="button"
                  onClick={() => handleDateClick(cell.date)}
                  className={cn(
                    "relative h-8 w-full rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer select-none",
                    // Current vs outside month
                    !isCurrentMonth && "text-text-muted/30 hover:text-text-muted",
                    isCurrentMonth && !isSelected && "text-text-primary hover:bg-surface-hover hover:text-text-primary",
                    // Today indicator (outline when not selected)
                    isToday &&
                      !isSelected &&
                      "ring-1 ring-border-accent/70 font-bold text-text-accent",
                    // Selected state
                    isSelected &&
                      "bg-surface-accent text-text-inverse font-bold shadow-md shadow-surface-accent/25 scale-[1.04]",
                  )}
                >
                  <span>{cell.dayNum}</span>
                  {isToday && !isSelected && (
                    <span className="absolute bottom-1 w-1 h-1 rounded-full bg-surface-accent" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer: Quick "Today" action & Selected summary */}
          <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-border-primary/80">
            <button
              type="button"
              onClick={handleSelectToday}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-text-accent hover:text-text-accent/80 hover:bg-surface-accent/10 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Today</span>
            </button>

            <span className="text-[11px] text-text-muted font-medium">
              {MONTH_SHORT[viewMonth]} {viewYear}
            </span>
          </div>
        </PopoverContent>
      </Popover>

      {/* Error message */}
      {error && <p className="text-xs text-status-error mt-1">{error}</p>}
    </div>
  );
}
