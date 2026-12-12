// A dialog that asks one thing: a title, its content and its actions, over a dimmed page that
// keeps the focus inside until it closes (design 2, contract 3).
import type { ReactNode } from "react";
import { Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";

/** What a dialog shows. */
export interface DialogBodyProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly actions: ReactNode;
}

/** The box of a dialog, apart from the overlay that holds it. */
export function DialogBody({ title, children, actions }: DialogBodyProps) {
  return (
    <Dialog className="ds-dialog">
      <Heading slot="title" className="ds-dialog-title">
        {title}
      </Heading>
      <div className="ds-dialog-content">{children}</div>
      <div className="ds-dialog-actions">{actions}</div>
    </Dialog>
  );
}

/**
 * A modal dialog, open while `isOpen`. Escape and a press outside close it through
 * `onOpenChange`.
 *
 * @example
 * <ModalDialog isOpen={asking} onOpenChange={setAsking} title="Delete the scene?" actions={…}>…</ModalDialog>
 */
export function ModalDialog({ isOpen, onOpenChange, ...body }: DialogBodyProps & { readonly isOpen: boolean; readonly onOpenChange: (open: boolean) => void }) {
  return (
    <ModalOverlay className="ds-overlay" isOpen={isOpen} onOpenChange={onOpenChange} isDismissable>
      <Modal className="ds-modal">
        <DialogBody {...body} />
      </Modal>
    </ModalOverlay>
  );
}
