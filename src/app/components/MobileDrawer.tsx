import type React from 'react';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface MobileDrawerProps {
  open: boolean;
  title: string;
  ariaLabel: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function MobileDrawer({
  open,
  title,
  ariaLabel,
  onClose,
  children,
  footer,
}: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Native backdrop light-dismiss on the <dialog> ref
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (e.target === dialog) onClose();
    };
    dialog.addEventListener('click', handlePointerDown);
    return () => dialog.removeEventListener('click', handlePointerDown);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={ariaLabel}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 ml-auto h-full max-h-none w-80 max-w-[90vw] border-l border-zinc-200 bg-white p-0 text-zinc-950 shadow-2xl backdrop:bg-black/35 backdrop:backdrop-blur-[1px]"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
            <span className="text-xs font-semibold tracking-wider text-zinc-600 uppercase">
              {title}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer}
        </div>
      )}
    </dialog>
  );
}

