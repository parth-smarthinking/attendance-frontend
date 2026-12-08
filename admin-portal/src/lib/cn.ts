import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: { theme: { color: ["primary", "primary-hover", "primary-soft", "navy", "porcelain", "surface", "ink", "muted", "subtle", "line", "line-strong", "success", "success-soft", "warning", "warning-soft", "danger", "danger-soft"] } },
});

/** Merge class names; later Tailwind classes override earlier ones (e.g. w-full → w-44). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
