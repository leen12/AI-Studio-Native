import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}
