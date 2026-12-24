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
      <div className="grain relative overflow-hidden rounded-[2rem] border border-line bg-card p-6 shadow-lift sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <CloseIcon size={20} />
        </button>
        {open ? children : null}
      </div>
    </dialog>
  );
}
