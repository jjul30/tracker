import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatSpeed(speedKmh: number): string {
  return `${Math.round(speedKmh)} km/h`;
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "Unknown";
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
  }).format(new Date(date));
}
