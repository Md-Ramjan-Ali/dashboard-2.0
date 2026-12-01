/**
 * Utility functions for date and time formatting
 */

export const APP_TIMEZONE = "Asia/Muscat";

/**
 * Converts a 24-hour time string ("09:00", "18:30") or ISO date-time string
 * into a human-friendly 12-hour format with AM/PM (e.g. "09:00 AM", "06:30 PM").
 *
 * @param timeStr - The 24h string ("09:00") or ISO timestamp
 * @param fallback - Default text if timeStr is empty or missing (default: "—")
 */
export function formatTime12(timeStr?: string | null, fallback = "—"): string {
  if (!timeStr) return fallback;

  // 1. Check if it's already a 24-hour time format like "09:00" or "18:00:00"
  if (/^\d{1,2}:\d{2}/.test(timeStr)) {
    const parts = timeStr.split(":");
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!isNaN(h) && !isNaN(m)) {
      const period = h >= 12 ? "PM" : "AM";
      const formattedH = String(h % 12 || 12).padStart(2, "0");
      const formattedM = String(m || 0).padStart(2, "0");
      return `${formattedH}:${formattedM} ${period}`;
    }
  }

  // 2. Check if it's a full Date or ISO timestamp
  try {
    const d = new Date(timeStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString("en-US", {
        timeZone: APP_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }
  } catch {
    // fallback to original string
  }

  return timeStr;
}

/**
 * Formats an ISO date string or Date object to a readable date format (e.g. "Sep 20, 2026").
 */
export function formatDate(dateStr?: string | Date | null, fallback = "—"): string {
  if (!dateStr) return fallback;
  try {
    const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
    if (isNaN(d.getTime())) return typeof dateStr === "string" ? dateStr : fallback;
    return d.toLocaleDateString("en-US", {
      timeZone: APP_TIMEZONE,
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return typeof dateStr === "string" ? dateStr : fallback;
  }
}

/**
 * Formats an ISO date string or Date object into { dateStr, timeStr }.
 * e.g. { dateStr: "Sep 20, 2026", timeStr: "02:30 PM" }
 */
export function formatDateTime(
  dateStr?: string | Date | null,
  fallback = "—"
): { dateStr: string; timeStr: string } {
  if (!dateStr) return { dateStr: fallback, timeStr: "" };
  try {
    const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
    if (isNaN(d.getTime())) {
      return { dateStr: typeof dateStr === "string" ? dateStr : fallback, timeStr: "" };
    }
    return {
      dateStr: d.toLocaleDateString("en-US", {
        timeZone: APP_TIMEZONE,
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      timeStr: d.toLocaleTimeString("en-US", {
        timeZone: APP_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };
  } catch {
    return { dateStr: fallback, timeStr: "" };
  }
}

/**
 * Formats duration in minutes to human-readable format (e.g. "8h 28m" or "35 min").
 */
export function formatDuration(minutes?: number | null, fallback = "—"): string {
  if (minutes === undefined || minutes === null || minutes <= 0) return fallback;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Converts a backend ISO date string or Date object into "DD/MM/YYYY" format for DatePickers.
 * e.g. "2026-10-25T00:00:00.000Z" -> "25/10/2026"
 */
export function parseBackendDateToDDMMYYYY(
  dateStr?: string | Date | null
): string {
  if (!dateStr) return "";
  try {
    const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
    if (isNaN(d.getTime())) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "";
  }
}

/**
 * Checks if a given date string or Date is today in Muscat (or local) timezone.
 */
export function isToday(dateInput?: string | Date | null): boolean {
  if (!dateInput) return false;
  try {
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return false;

    // Check against Muscat timezone
    const targetMuscat = d.toLocaleDateString("en-CA", {
      timeZone: APP_TIMEZONE,
    });
    const todayMuscat = new Date().toLocaleDateString("en-CA", {
      timeZone: APP_TIMEZONE,
    });
    if (targetMuscat === todayMuscat) return true;

    // Check against browser local timezone fallback
    const targetLocal = d.toLocaleDateString("en-CA");
    const todayLocal = new Date().toLocaleDateString("en-CA");
    return targetLocal === todayLocal;
  } catch {
    return false;
  }
}

/**
 * Calculates the difference in full days between a target date and today in Muscat timezone (Asia/Muscat).
 * Returns:
 *   0  -> Target date is Today in Muscat
 *   1  -> Target date is Tomorrow in Muscat
 *  -1  -> Target date was Yesterday in Muscat (Overdue)
 *  <0  -> Past / Overdue
 *  >1  -> Future days ahead
 */
export function getDaysDiffFromTodayInTimezone(
  dateInput?: string | Date | null,
  timeZone = APP_TIMEZONE
): number | null {
  if (!dateInput) return null;
  try {
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return null;

    const targetDateStr = d.toLocaleDateString("en-CA", { timeZone });
    const todayDateStr = new Date().toLocaleDateString("en-CA", { timeZone });

    const targetMidnight = new Date(`${targetDateStr}T00:00:00Z`).getTime();
    const todayMidnight = new Date(`${todayDateStr}T00:00:00Z`).getTime();

    return Math.round((targetMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
  } catch {
    return null;
  }
}



