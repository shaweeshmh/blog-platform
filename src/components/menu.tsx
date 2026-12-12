"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

export const menuItemClasses =
  "block w-full rounded-md px-3 py-2 text-left text-sm font-bold transition-colors";

type MenuProps = {
  /** What screen readers call the button, since it only shows an icon. */
  label: string;
  /** What the button shows. */
  icon: ReactNode;
  buttonClassName: string;
  children: ReactNode;
};

// A button that opens a small panel under it. A click anywhere else or Escape
// closes it, and Escape also puts focus back on the button so keyboard users
// don't lose their place.
export function Menu({ label, icon, buttonClassName, children }: MenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className={buttonClassName}
      >
        {icon}
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-line bg-page p-1.5 shadow-lg"
        >
          {children}
        </div>
      )}
    </div>
  );
}
