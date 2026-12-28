"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

export function useAnchoredPopup(minWidth: number, preferredHeight: number, maxWidth = Number.POSITIVE_INFINITY, centerWhenTight = false) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const position = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = popupRef.current;
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const margin = 12;
    const gap = 6;
    const width = Math.max(0, Math.min(Math.max(rect.width, minWidth), maxWidth, viewportWidth - margin * 2));
    const left = Math.max(margin, Math.min(rect.left, viewportWidth - width - margin));
    const below = viewportHeight - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const flip = below < preferredHeight && above > below;
    const available = flip ? above : below;
    const centered = available < (centerWhenTight ? preferredHeight : Math.min(preferredHeight, 180));
    const centeredHeight = Math.min(preferredHeight, viewportHeight - margin * 2);
    panel.style.width = `${width}px`;
    panel.style.left = `${left}px`;
    panel.style.top = centered ? `${Math.max(margin, (viewportHeight - centeredHeight) / 2)}px` : flip ? "auto" : `${rect.bottom + gap}px`;
    panel.style.bottom = !centered && flip ? `${viewportHeight - rect.top + gap}px` : "auto";
    panel.style.maxHeight = `${Math.max(0, Math.min(preferredHeight, centered ? viewportHeight - margin * 2 : available))}px`;
  }, [minWidth, preferredHeight, maxWidth, centerWhenTight]);

  function show() {
    const panel = popupRef.current;
    if (!panel) return;
    position();
    if (!panel.matches(":popover-open")) panel.showPopover();
    setOpen(true);
  }

  const close = useCallback((restoreFocus = true) => {
    const panel = popupRef.current;
    if (panel?.matches(":popover-open")) panel.hidePopover();
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const synchronize = useCallback((isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) position();
  }, [position]);

  useEffect(() => {
    if (!open) return;
    const reposition = (event: Event) => {
      if (event.target instanceof Node && popupRef.current?.contains(event.target)) return;
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) close(false);
      else position();
    };
    window.addEventListener("resize", reposition);
    document.addEventListener("scroll", reposition, true);
    window.visualViewport?.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("resize", reposition);
      document.removeEventListener("scroll", reposition, true);
      window.visualViewport?.removeEventListener("resize", reposition);
    };
  }, [open, position, close]);

  return { id, open, triggerRef, popupRef, show, close, synchronize };
}
