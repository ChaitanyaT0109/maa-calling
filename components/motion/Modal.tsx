"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/ui/Icons";

/**
 * A pop-up built on the browser's own <dialog>: focus is trapped, Escape
 * closes it, and the page behind is inert. It rises in and the backdrop
 * blurs (see dialog.modal in globals.css).
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  closeLabel = "Close",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  /** Name of the close button, in the reader's language. */
  closeLabel?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === ref.current) onClose();
      }}
    >
      {/* On a short screen a tall sheet scrolls inside its frame instead of running off the bottom. */}
      <div className="grain relative flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-[2rem] border border-line bg-card p-6 shadow-lift sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full bg-card/90 text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
        >
          <CloseIcon size={20} />
        </button>
        <div className="-m-6 min-h-0 overflow-y-auto overscroll-contain p-6 sm:-m-8 sm:p-8">{open ? children : null}</div>
      </div>
    </dialog>
  );
}
