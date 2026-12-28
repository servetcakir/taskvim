import type { Label } from "@/types/database";

export function LabelChip({ label }: { label: Pick<Label, "name" | "color"> }) {
  return <span title={label.name} className="inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium leading-none text-ink" style={{ backgroundColor: `${label.color}14`, borderColor: `${label.color}33` }}><span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: label.color }} /><span className="truncate">{label.name}</span></span>;
}
