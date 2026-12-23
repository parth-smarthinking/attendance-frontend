"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Building, Check, ChevronDown, X } from "lucide-react";

import { useDeptScope } from "@/lib/admin-portal/dept-scope";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { cn } from "@/lib/cn";

/**
 * Top-bar department filter: type to search, pick from the list, × to clear. The choice applies
 * to every list page (they all read useDeptScope).
 */
export function DeptScopePicker() {
  const [deptId, setDeptId] = useDeptScope();
  const { departments, ready: loaded } = useRefData();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const selected = departments.find((d) => d.id === deptId) ?? null;
  const choices = useMemo(() => {
    const q = text.trim().toLowerCase();
    const live = departments.filter((d) => d.isActive !== false || d.id === deptId).sort((a, b) => a.name.localeCompare(b.name));
    return q ? live.filter((d) => `${d.name} ${d.code}`.toLowerCase().includes(q)) : live;
  }, [departments, deptId, text]);
  // "All departments" is the first entry when nothing is typed.
  const entries: { id: string; label: string; code?: string }[] = [
    ...(text.trim() ? [] : [{ id: "", label: "All departments" }]),
    ...choices.map((d) => ({ id: d.id, label: d.name, code: d.code })),
  ];

  // A saved department that no longer exists would silently empty every list: drop it.
  useEffect(() => {
    if (loaded && deptId && !selected) setDeptId("");
  }, [loaded, deptId, selected, setDeptId]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current?.contains(e.target as Node)) return;
      setOpen(false);
      setText("");
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    setText("");
  };
  const pick = (id: string) => {
    setDeptId(id);
    close();
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <div ref={boxRef} className="relative w-[min(176px,47vw)] sm:w-[230px]">
      <Building size={15} className={cn("pointer-events-none absolute left-3 top-1/2 -translate-y-1/2", selected ? "text-primary" : "text-subtle")} />
      <input
        role="combobox"
        aria-expanded={open}
        aria-controls="dept-scope-list"
        aria-label="Filter every page by department"
        title="Filter every page by department"
        value={open ? text : (selected?.name ?? "")}
        placeholder={open ? "Type to search departments" : "All departments"}
        onFocus={() => {
          setOpen(true);
          setActive(0);
        }}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, entries.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && entries[active]) {
            e.preventDefault();
            pick(entries[active].id);
          } else if (e.key === "Escape") {
            close();
            e.currentTarget.blur();
          }
        }}
        className={cn(
          "h-10 w-full rounded-[var(--radius-control)] border pl-9 pr-8 text-sm placeholder:text-subtle focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15",
          selected ? "border-primary/40 bg-primary-soft font-medium text-primary" : "border-line bg-porcelain",
        )}
      />
      {selected && !open ? (
        <button
          type="button"
          aria-label="Clear department filter"
          title="Show all departments"
          onClick={() => setDeptId("")}
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-primary hover:bg-white"
        >
          <X size={14} />
        </button>
      ) : (
        <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-subtle" />
      )}

      {open && (
        <ul
          id="dept-scope-list"
          role="listbox"
          className="absolute right-0 top-[calc(100%+6px)] z-30 max-h-72 w-[260px] overflow-auto rounded-[var(--radius-card)] border border-line bg-white py-1 shadow-[var(--shadow-card)]"
        >
          {entries.length === 0 ? (
            <li className="px-3 py-2 text-[13px] text-muted">No department matches “{text.trim()}”</li>
          ) : (
            entries.map((d, i) => (
              <li
                key={d.id || "all"}
                role="option"
                aria-selected={d.id === deptId}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(d.id)}
                className={cn("flex cursor-pointer items-center gap-2 px-3 py-2 text-[13.5px]", i === active && "bg-porcelain", !d.id && "border-b border-line text-muted")}
              >
                <span className="min-w-0 flex-1 truncate">{d.label}</span>
                {d.code && <span className="font-mono text-[11.5px] text-subtle">{d.code}</span>}
                {d.id === deptId && <Check size={14} className="text-primary" />}
              </li>
            ))
          )}
          <li className="border-t border-line px-3 pt-2 pb-1 text-[11.5px] text-subtle">Applies to every page</li>
        </ul>
      )}
    </div>
  );
}
