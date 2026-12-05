import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  formatEthiopianDate,
  formatEthiopianDateTime,
  formatEthiopianTime,
} from "@/lib/ethiopian-date";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(
  date: string | Date | null | undefined,
  _pattern?: string,
) {
  return formatEthiopianDate(date, { lang: "am" });
}

export function formatDateTime(date: string | Date | null | undefined) {
  return formatEthiopianDateTime(date, { lang: "am" });
}

export function formatTime(date: string | Date | null | undefined) {
  return formatEthiopianTime(date, { lang: "am" });
}

export function formatTimeCompact(date: string | Date | null | undefined) {
  return formatEthiopianTime(date, { lang: "am", shortPeriod: true });
}

export function formatRelativeTime(date: string | Date | null | undefined) {
  return formatEthiopianDateTime(date, { lang: "am" });
}

export function formatDateCompact(date: string | Date | null | undefined) {
  return formatEthiopianDate(date, { lang: "am", compact: true });
}

export function getStatusColor(status: string): { dot: string; text: string } {
  switch (status?.toUpperCase()) {
    case "ACTIVE":
    case "COMPLETED":
    case "CHECKED_IN":
    case "SUCCESS":
      return { dot: "bg-gs-green", text: "text-gs-green" };
    case "DUE":
    case "CHECKOUT_PENDING":
    case "IN_PROGRESS":
    case "FLAGGED":
    case "INCOMPLETE":
      return { dot: "bg-gs-yellow", text: "text-gs-yellow" };
    case "UPCOMING":
    case "INVITED":
    case "OPEN":
      return { dot: "bg-gs-blue", text: "text-gs-blue" };
    case "OVERDUE":
    case "UNRECORDED":
    case "MISSED":
    case "ABSENT":
    case "SUSPENDED":
      return { dot: "bg-gs-red", text: "text-gs-red" };
    case "INACTIVE":
    case "ARCHIVED":
    case "CANCELLED":
    case "REMOVED":
    case "DRAFT":
    default:
      return { dot: "bg-gs-text-tertiary", text: "text-gs-text-tertiary" };
  }
}

// Legacy compat — kept for any remaining consumers
export function getStatusBadgeClass(status: string) {
  const { text } = getStatusColor(status);
  return text;
}
