"use client";

import { Ellipsis, Trash2 } from "lucide-react";
import { useRef } from "react";
import { useAnchoredPopup } from "@/hooks/use-anchored-popup";

export function TaskActions({ title, onDelete }: { title: string; onDelete: () => void }) {
  const popup = useAnchoredPopup(152, 56, 180);
  const deleteButton = useRef<HTMLButtonElement>(null);

  function show() {
    popup.show();
    deleteButton.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button ref={popup.triggerRef} type="button" aria-label={`Task actions: ${title}`} aria-haspopup="menu" aria-expanded={popup.open} aria-controls={popup.id} title="Task actions"
        onClick={() => popup.open ? popup.close() : show()}
        onKeyDown={(event) => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); show(); } }}
        className={`rounded-md p-1.5 text-muted transition-colors hover:bg-canvas hover:text-ink ${popup.open ? "bg-canvas text-ink" : ""}`}>
        <Ellipsis size={16} aria-hidden="true" />
      </button>
      <div id={popup.id} ref={popup.popupRef} popover="auto" role="menu" aria-label={`Actions for ${title}`} onToggle={(event) => popup.synchronize(event.newState === "open")} className="floating-panel p-1.5">
        <button ref={deleteButton} type="button" role="menuitem" className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-red-50 focus-visible:bg-red-50"
          onClick={() => { popup.close(); onDelete(); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); popup.close(); }
            if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) event.preventDefault();
          }}
          onBlur={(event) => { if (event.relatedTarget && event.relatedTarget !== popup.triggerRef.current && !popup.popupRef.current?.contains(event.relatedTarget)) popup.close(false); }}>
          <Trash2 size={16} aria-hidden="true" />Delete task
        </button>
      </div>
    </>
  );
}
