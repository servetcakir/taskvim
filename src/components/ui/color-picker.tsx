import { Check, Plus } from "lucide-react";
import { useId } from "react";
import { identityColors } from "@/lib/domain/workspace";

export function ColorPicker({ legend, color, disabled, onChange }: { legend: string; color: string; disabled: boolean; onChange: (color: string) => void }) {
  const groupId = useId();
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap items-center gap-2">
        {identityColors.map((entry) => <label key={entry.value} title={entry.name} className="relative cursor-pointer">
          <input type="radio" name={groupId} value={entry.value} checked={color.toUpperCase() === entry.value.toUpperCase()} onChange={() => onChange(entry.value)} className="peer sr-only" aria-label={entry.name} />
          <span className="flex size-7 items-center justify-center rounded-full border-2 border-surface ring-1 ring-transparent transition peer-checked:ring-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent motion-safe:hover:scale-110" style={{ backgroundColor: entry.value }}>{color.toUpperCase() === entry.value.toUpperCase() && <Check size={14} className="text-white drop-shadow" />}</span>
        </label>)}
        <label className="relative flex size-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-line bg-raised" title="Custom color">
          <Plus size={15} aria-hidden="true" className="text-muted" />
          <input type="color" aria-label="Custom color" value={color} onChange={(event) => onChange(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
      </div>
    </fieldset>
  );
}
