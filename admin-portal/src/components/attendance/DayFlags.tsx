import { Bot, Briefcase, PencilLine } from "lucide-react";
import type { ReactNode } from "react";

import type { AttendanceDay } from "@/lib/types";

/** BRD W3 flag icons: auto check-out, manually edited, worked on an off day. */
export function DayFlags({ day }: { day: AttendanceDay }) {
  const flags = [
    day.isAutoCheckout && { key: "auto", title: "Auto check-out", icon: <Bot size={14} />, cls: "bg-[#efeafb] text-st-missed" },
    day.isManuallyEdited && { key: "edit", title: "Manually edited", icon: <PencilLine size={14} />, cls: "bg-warning-soft text-[#a86a10]" },
    day.workedOnOffDay && { key: "off", title: "Worked on off day", icon: <Briefcase size={14} />, cls: "bg-primary-soft text-primary" },
  ].filter(Boolean) as { key: string; title: string; icon: ReactNode; cls: string }[];
  if (!flags.length) return <span className="text-subtle">–</span>;
  return (
    <span className="flex items-center gap-1">
      {flags.map((f) => (
        <span key={f.key} title={f.title} aria-label={f.title} className={`flex h-6 w-6 items-center justify-center rounded-full ${f.cls}`}>
          {f.icon}
        </span>
      ))}
    </span>
  );
}
