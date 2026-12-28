"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useAnchoredPopup } from "@/hooks/use-anchored-popup";

export type SelectOption<T extends string> = { value: T; label: string; decoration?: ReactNode };

export function StyledSelect<T extends string>({ id, label, value, options, onChange, disabled = false, className = "" }: {
  id?: string;
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  const popup = useAnchoredPopup(208, 298);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selected = options[selectedIndex];
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const typeahead = useRef({ text: "", time: 0 });
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (!popup.open) return;
    const item = optionRefs.current[activeIndex];
    const panel = popup.popupRef.current;
    if (!item || !panel) return;
    const bounds = item.getBoundingClientRect();
    const panelBounds = panel.getBoundingClientRect();
    if (bounds.top < panelBounds.top + 4) panel.scrollTop -= panelBounds.top + 4 - bounds.top;
    if (bounds.bottom > panelBounds.bottom - 4) panel.scrollTop += bounds.bottom - panelBounds.bottom + 4;
  }, [activeIndex, popup.open, popup.popupRef]);

  const { open, close } = popup;
  useEffect(() => {
    if (disabled && open) close(false);
  }, [disabled, open, close]);

  function show(index = selectedIndex) {
    if (disabled || !options.length) return;
    setActiveIndex(index);
    typeahead.current = { text: "", time: 0 };
    popup.show();
    popup.triggerRef.current?.focus({ preventScroll: true });
  }

  function choose(index: number) {
    if (!options[index] || disabled) return;
    onChange(options[index].value);
    popup.close();
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (!options.length || disabled) return;
    const key = event.key;
    if (key === "Escape" && popup.open) {
      event.preventDefault();
      event.stopPropagation();
      popup.close();
      return;
    }
    if (key === "Tab" && popup.open) {
      popup.close(false);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (popup.open) choose(activeIndex);
      else show();
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const next = key === "Home" ? 0 : key === "End" ? options.length - 1 : Math.max(0, Math.min(options.length - 1, (popup.open ? activeIndex : selectedIndex) + (key === "ArrowDown" ? 1 : -1)));
      if (!popup.open) show(next);
      else setActiveIndex(next);
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const now = Date.now();
      const search = (now - typeahead.current.time < 700 ? typeahead.current.text : "") + key.toLocaleLowerCase();
      typeahead.current = { text: search, time: now };
      const match = options.findIndex((option) => option.label.toLocaleLowerCase().startsWith(search));
      if (match !== -1) {
        if (popup.open) setActiveIndex(match);
        else {
          setActiveIndex(match);
          popup.show();
        }
      }
    }
  }

  return (
    <>
      <button type="button" id={id} ref={popup.triggerRef} role="combobox" aria-label={label} aria-describedby={`${popup.id}-value`} aria-haspopup="listbox" aria-expanded={popup.open} aria-controls={popup.id} aria-activedescendant={popup.open ? `${popup.id}-option-${activeIndex}` : undefined} disabled={disabled} onClick={() => popup.open ? popup.close() : show()} onKeyDown={handleKey} onBlur={(event) => { if (popup.open && event.relatedTarget && !popup.popupRef.current?.contains(event.relatedTarget)) popup.close(false); }} className={`field-control flex min-w-0 items-center justify-between gap-2 text-left ${popup.open ? "border-accent ring-2 ring-accent/10" : ""} ${className}`}>
        <span className="flex min-w-0 items-center gap-2">{selected?.decoration && <span aria-hidden="true" className="flex shrink-0 items-center">{selected.decoration}</span>}<span id={`${popup.id}-value`} className="truncate">{selected?.label ?? "Select"}</span></span>
        <ChevronDown size={15} aria-hidden="true" className={`shrink-0 text-muted transition-transform ${popup.open ? "rotate-180 text-accent" : ""}`} />
      </button>
      <div id={popup.id} ref={popup.popupRef} popover="auto" role="listbox" aria-label={label} onToggle={(event) => popup.synchronize(event.newState === "open")} className="floating-panel p-1.5">
        {options.map((option, index) => (
          <div id={`${popup.id}-option-${index}`} key={option.value} ref={(node) => { optionRefs.current[index] = node; }} role="option" aria-selected={option.value === value} onPointerMove={() => setActiveIndex(index)} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(index)} className={`flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${index === activeIndex ? "bg-accent/10 text-accent" : option.value === value ? "bg-accent/5 text-accent" : "text-ink"}`}>
            {option.decoration && <span aria-hidden="true" className="flex shrink-0 items-center">{option.decoration}</span>}
            <span className="min-w-0 flex-1 break-words leading-5">{option.label}</span>
            {option.value === value && <Check size={15} aria-hidden="true" className="shrink-0 text-accent" />}
          </div>
        ))}
      </div>
    </>
  );
}
