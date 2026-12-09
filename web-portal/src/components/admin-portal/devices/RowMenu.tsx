"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EllipsisVertical } from "lucide-react";

import { IconButton } from "@/components/shared/ui";
import { cn } from "@/lib/cn";

export interface RowMenuItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect: () => void;
  divider?: boolean;
}

/** Kebab (⋮) menu. Rendered with fixed positioning so the table's scroll container does not clip it. */
export function RowMenu({ items, label = "Row actions" }: { items: RowMenuItem[]; label?: string }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const close = (e: Event) => {
      if (e.type === "mousedown" && menuRef.current?.contains(e.target as Node)) return;
      setPos(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPos(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [pos]);

  return (
    <>
      <IconButton
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        className={cn("h-8 w-8", pos && "bg-porcelain text-ink")}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          if (pos) return setPos(null);
          const b = e.currentTarget.getBoundingClientRect();
          const menuH = items.length * 38 + 12;
          const top = b.bottom + 4 + menuH > window.innerHeight ? b.top - 4 - menuH : b.bottom + 4;
          setPos({ top, right: window.innerWidth - b.right });
        }}
      >
        <EllipsisVertical size={16} />
      </IconButton>
      {pos && (
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-50 min-w-[190px] rounded-[var(--radius-control)] border border-line bg-white py-1.5 text-left shadow-[0_8px_24px_rgba(23,35,56,0.14)]"
          style={{ top: pos.top, right: pos.right }}
        >
          {items.map((it) => (
            <div key={it.label}>
              {it.divider && <div className="my-1 border-t border-line" />}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPos(null);
                  it.onSelect();
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-3.5 py-2 text-[13.5px] hover:bg-porcelain",
                  it.danger ? "text-danger" : "text-ink",
                )}
              >
                {it.icon && <span className={it.danger ? "text-danger" : "text-muted"}>{it.icon}</span>}
                {it.label}
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
