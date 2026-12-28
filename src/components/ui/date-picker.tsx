"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useAnchoredPopup } from "@/hooks/use-anchored-popup";
import { calendarDays, isSupportedCalendarDate, localDateKey, parseCalendarDate, shiftCalendarDay, shiftCalendarMonth } from "@/lib/domain/tasks";

const monthTitle = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const dateTitle = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const dateDisplay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function initialDate(value: string | null) {
  return (value && parseCalendarDate(value)) || parseCalendarDate(localDateKey(new Date())) || new Date();
}

export function DatePicker({ id, label, value, disabled = false, onChange }: {
  id?: string;
  label: string;
  value: string | null;
  disabled?: boolean;
  onChange: (value: string | null) => void;
}) {
  const popup = useAnchoredPopup(304, 410, 340, true);
  const [active, setActive] = useState(() => initialDate(value));
  const [entry, setEntry] = useState(value ?? "");
  const [entryError, setEntryError] = useState(false);
  const focusDay = useRef(false);
  const activeKey = localDateKey(active);
  const today = localDateKey(new Date());
  const days = calendarDays(active);
  const selected = value && parseCalendarDate(value);

  useEffect(() => {
    if (!popup.open || !focusDay.current) return;
    focusDay.current = false;
    popup.popupRef.current?.querySelector<HTMLButtonElement>(`[data-date="${activeKey}"]`)?.focus({ preventScroll: true });
  }, [popup.open, activeKey, popup.popupRef]);

  const { open, close } = popup;
  useEffect(() => {
    if (disabled && open) close(false);
  }, [disabled, open, close]);

  function show() {
    if (disabled) return;
    setActive(initialDate(value));
    setEntry(value ?? "");
    setEntryError(false);
    focusDay.current = true;
    popup.show();
  }

  function choose(date: string | null) {
    onChange(date);
    popup.close();
  }

  function move(date: Date, focus = false) {
    if (!isSupportedCalendarDate(date)) return;
    focusDay.current = focus;
    setActive(date);
  }

  function handleDayKey(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const key = event.key;
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -date.getDay(), End: 6 - date.getDay() };
    if (Object.hasOwn(offsets, key)) {
      event.preventDefault();
      move(shiftCalendarDay(date, offsets[key]), true);
    } else if (key === "PageUp" || key === "PageDown") {
      event.preventDefault();
      move(shiftCalendarMonth(date, (key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1)), true);
    }
  }

  function applyEntry() {
    const date = parseCalendarDate(entry.trim());
    if (!date) {
      setEntryError(true);
      return;
    }
    choose(localDateKey(date));
  }

  return (
    <>
      <div className="relative">
        <button id={id} ref={popup.triggerRef} type="button" aria-label={label} aria-describedby={`${popup.id}-value`} aria-haspopup="dialog" aria-expanded={popup.open} aria-controls={popup.id} disabled={disabled} onClick={() => popup.open ? popup.close() : show()} onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); show(); } }} className={`field-control flex items-center gap-2.5 text-left ${value ? "!pr-10" : ""} ${popup.open ? "border-accent ring-2 ring-accent/10" : ""}`}>
          <CalendarDays size={17} aria-hidden="true" className="shrink-0 text-muted" /><span id={`${popup.id}-value`} className={selected ? "text-ink" : "text-muted"}>{selected ? dateDisplay.format(selected) : "No due date"}</span>
        </button>
        {value && <button type="button" aria-label="Clear due date" title="Clear due date" disabled={disabled} onClick={() => { onChange(null); if (popup.open) popup.close(); }} className="icon-button absolute right-1.5 top-1/2 -translate-y-1/2 !p-1.5"><X size={16} /></button>}
      </div>
      <div ref={popup.popupRef} id={popup.id} popover="auto" role="dialog" aria-label="Choose due date" onToggle={(event) => popup.synchronize(event.newState === "open")} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); popup.close(); } }} onBlur={(event) => { if (event.relatedTarget && !popup.popupRef.current?.contains(event.relatedTarget) && event.relatedTarget !== popup.triggerRef.current) popup.close(false); }} className="floating-panel p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p aria-live="polite" className="px-1 text-sm font-semibold tracking-tight">{monthTitle.format(active)}</p>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous month" disabled={!isSupportedCalendarDate(shiftCalendarMonth(active, -1))} onClick={() => move(shiftCalendarMonth(active, -1))} className="icon-button !p-1.5 hover:!bg-accent/10"><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Next month" disabled={!isSupportedCalendarDate(shiftCalendarMonth(active, 1))} onClick={() => move(shiftCalendarMonth(active, 1))} className="icon-button !p-1.5 hover:!bg-accent/10"><ChevronRight size={18} /></button>
          </div>
        </div>
        <div role="grid" aria-label={monthTitle.format(active)} className="space-y-1">
          <div role="row" className="grid grid-cols-7 gap-0.5">{weekdays.map((day, index) => <span key={day} role="columnheader" aria-label={weekdayNames[index]} className="py-1 text-center text-[11px] font-medium text-muted">{day}</span>)}</div>
          {Array.from({ length: 6 }, (_, week) => <div role="row" key={week} className="grid grid-cols-7 gap-0.5">
            {days.slice(week * 7, week * 7 + 7).map((date) => {
              const key = localDateKey(date);
              const current = key === today;
              const chosen = key === value;
              const inMonth = date.getMonth() === active.getMonth();
              return <div key={key} role="gridcell" aria-selected={chosen} className="min-w-0">
                <button type="button" data-date={key} tabIndex={key === activeKey ? 0 : -1} aria-label={dateTitle.format(date)} aria-current={current ? "date" : undefined} disabled={!isSupportedCalendarDate(date)} onClick={() => choose(key)} onKeyDown={(event) => handleDayKey(event, date)} className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors focus-visible:!outline-offset-[-2px] disabled:pointer-events-none disabled:opacity-30 ${chosen ? "bg-accent-fill font-semibold text-white shadow-sm" : current ? "bg-accent/10 font-semibold text-accent ring-1 ring-inset ring-accent/25 hover:bg-accent/15" : inMonth ? "text-ink hover:bg-accent/10 hover:text-accent" : "text-muted hover:bg-canvas"}`}>{date.getDate()}</button>
              </div>;
            })}
          </div>)}
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
          <input type="text" aria-label="Enter date in YYYY-MM-DD format" placeholder="YYYY-MM-DD" value={entry} aria-invalid={entryError} onChange={(event) => { setEntry(event.target.value); setEntryError(false); }} maxLength={10} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); applyEntry(); } }} className="field-control min-w-0 flex-1 !px-2.5 !py-2 !text-xs" />
          <button type="button" onClick={applyEntry} disabled={!entry.trim()} className="secondary-button !px-3 !py-2 !text-xs">Set</button>
        </div>
        {entryError && <p role="alert" className="mt-1 text-xs text-danger">Enter a valid date in YYYY-MM-DD format.</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          <button type="button" onClick={() => choose(null)} className="icon-button !px-2.5 !py-2 text-xs font-semibold hover:!text-danger">Clear</button>
          <button type="button" onClick={() => choose(today)} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/10">Today</button>
        </div>
      </div>
    </>
  );
}
