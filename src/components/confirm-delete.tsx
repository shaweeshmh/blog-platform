"use client";

import { useState } from "react";
import { buttonClasses } from "./button";
import { FormAlert } from "./form-alert";
import { BusyLabel } from "./spinner";

type ConfirmDeleteProps = {
  /** Asked before "This can't be undone." */
  question: string;
  /**
   * The button's full name for screen readers, such as "Delete comment by
   * Bob", when a page has several. It starts with the visible "Delete", so
   * voice control users can still say what they see.
   */
  label?: string;
  /** How the first button looks. A plain outlined button by default. */
  buttonClassName?: string;
  /** Deletes the thing. A rejection's message is shown under the buttons. */
  onConfirm: () => Promise<unknown>;
};

// Deleting takes two clicks: the first one asks, the second one deletes.
export function ConfirmDelete({
  question,
  label,
  buttonClassName = buttonClasses("secondary"),
  onConfirm,
}: ConfirmDeleteProps) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();

  async function handleDelete() {
    setDeleting(true);
    setError(undefined);
    try {
      await onConfirm();
    } catch (error) {
      setError(
        (error as { message?: string }).message ??
          "Something went wrong. Please try again.",
      );
      setDeleting(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={label}
        className={buttonClassName}
      >
        Delete
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Confirm delete"
      className="flex basis-full flex-wrap items-center gap-2 rounded-lg bg-danger/10 p-3"
    >
      <p className="w-full text-sm">{question} This can&apos;t be undone.</p>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className={buttonClasses("danger")}
      >
        {deleting ? <BusyLabel>Deleting</BusyLabel> : "Yes, delete"}
      </button>
      {/* Focus lands on the safe choice, so pressing Enter twice by
          accident doesn't delete anything. */}
      <button
        type="button"
        autoFocus
        onClick={() => setConfirming(false)}
        disabled={deleting}
        className={buttonClasses("ghost")}
      >
        Cancel
      </button>
      {error && (
        <div className="w-full">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </div>
  );
}
