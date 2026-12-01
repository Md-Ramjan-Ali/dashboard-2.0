/**
 * Utility for generating smart, descriptive report and invoice PDF filenames
 * matching the client's automated WhatsApp sharing requirements.
 *
 * Example Outputs:
 * - "Invoice Fakhrul 21.11.2026 & 22.11.2026.pdf"
 * - "Summary Fakhrul 21.11.2026 & 22.11.2026.pdf"
 * - "Invoice Fakhrul 21.11.2026.pdf"
 */

export interface SmartReportNameOptions {
  type: "Invoice" | "Summary" | "Sales Report" | "Delivery Report" | string;
  salesAgentName?: string | null;
  deliveryManName?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  items?: Array<{
    salesAgent?: string | null;
    salesPerson?: string | null;
    deliveryDate?: string | null;
    orderDate?: string | null;
    invoiceDate?: string | null;
    date?: string | null;
    createdAt?: string | null;
  }>;
}

/**
 * Formats any date string or Date object into DD.MM.YYYY dot-separated format
 */
export function formatToDotDate(dateVal?: string | Date | null): string {
  if (!dateVal) return "";
  try {
    if (typeof dateVal === "string") {
      const trimmed = dateVal.trim();
      // Fast path for YYYY-MM-DD
      const isoDateMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoDateMatch) {
        const [, y, m, d] = isoDateMatch;
        return `${d.padStart(2, "0")}.${m.padStart(2, "0")}.${y}`;
      }

      // Fast path for DD.MM.YYYY or DD/MM/YYYY
      const dmyMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
      if (dmyMatch) {
        const [, d, m, y] = dmyMatch;
        return `${d.padStart(2, "0")}.${m.padStart(2, "0")}.${y}`;
      }
    }

    const d = typeof dateVal === "string" ? new Date(dateVal) : dateVal;
    if (isNaN(d.getTime())) return "";

    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  } catch {
    return "";
  }
}

/**
 * Extracts a normalized YYYY-MM-DD key for chronological sorting & deduplication
 */
function toSortableDateKey(dateVal?: string | Date | null): string {
  if (!dateVal) return "";
  try {
    if (typeof dateVal === "string") {
      const isoDateMatch = dateVal.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoDateMatch) {
        const [, y, m, d] = isoDateMatch;
        return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
      }
    }
    const d = typeof dateVal === "string" ? new Date(dateVal) : dateVal;
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return "";
  }
}

/**
 * Cleans a person's name for safe usage in file names
 */
function cleanPersonName(name?: string | null): string {
  if (!name) return "";
  // Remove file system illegal characters: / \ : * ? " < > |
  const cleaned = name.replace(/[/\\?%*:|"<>]/g, "").trim();
  // Filter out placeholder strings
  if (
    !cleaned ||
    /^n\/?a$/i.test(cleaned) ||
    /^unassigned$/i.test(cleaned) ||
    /^none$/i.test(cleaned) ||
    /^all sales agents$/i.test(cleaned)
  ) {
    return "";
  }
  return cleaned;
}

/**
 * Determines the smart report file name without the extension
 */
export function getSmartReportFileName(options: SmartReportNameOptions): string {
  const {
    type,
    salesAgentName,
    deliveryManName,
    fromDate,
    toDate,
    items = [],
  } = options;

  // 1. Resolve Person Name
  let resolvedPerson = cleanPersonName(salesAgentName);

  if (!resolvedPerson && items.length > 0) {
    const rawNames = items
      .map((item) => cleanPersonName(item.salesAgent || item.salesPerson))
      .filter((n): n is string => Boolean(n));

    // Deduplicate names preserving casing
    const uniqueNames: string[] = [];
    rawNames.forEach((n) => {
      if (!uniqueNames.some((u) => u.toLowerCase() === n.toLowerCase())) {
        uniqueNames.push(n);
      }
    });

    if (uniqueNames.length === 1) {
      resolvedPerson = uniqueNames[0];
    } else if (uniqueNames.length === 2) {
      resolvedPerson = `${uniqueNames[0]} & ${uniqueNames[1]}`;
    } else if (uniqueNames.length > 2) {
      resolvedPerson = "All Agents";
    }
  }

  // If still no sales agent found, check deliveryMan
  if (!resolvedPerson && deliveryManName) {
    resolvedPerson = cleanPersonName(deliveryManName);
  }

  // Fallback if still empty
  if (!resolvedPerson) {
    resolvedPerson = "Shukran";
  }

  // 2. Resolve Date Range
  let datePart = "";
  const dotFrom = formatToDotDate(fromDate);
  const dotTo = formatToDotDate(toDate);

  if (dotFrom && dotTo) {
    datePart = dotFrom === dotTo ? dotFrom : `${dotFrom} & ${dotTo}`;
  } else if (dotFrom) {
    datePart = dotFrom;
  } else if (dotTo) {
    datePart = dotTo;
  } else if (items.length > 0) {
    // Extract dates from items
    const sortableKeys = items
      .map(
        (item) =>
          toSortableDateKey(
            item.deliveryDate ||
              item.date ||
              item.orderDate ||
              item.invoiceDate ||
              item.createdAt
          )
      )
      .filter((k): k is string => Boolean(k));

    const uniqueKeys = Array.from(new Set(sortableKeys)).sort();

    if (uniqueKeys.length === 1) {
      datePart = formatToDotDate(uniqueKeys[0]);
    } else if (uniqueKeys.length === 2) {
      datePart = `${formatToDotDate(uniqueKeys[0])} & ${formatToDotDate(uniqueKeys[1])}`;
    } else if (uniqueKeys.length > 2) {
      datePart = `${formatToDotDate(uniqueKeys[0])} & ${formatToDotDate(uniqueKeys[uniqueKeys.length - 1])}`;
    }
  }

  // Construct name: e.g. "Invoice Fakhrul 21.11.2026 & 22.11.2026" or "Sales Report Fakhrul"
  return datePart
    ? `${type} ${resolvedPerson} ${datePart}`.trim()
    : `${type} ${resolvedPerson}`.trim();
}
