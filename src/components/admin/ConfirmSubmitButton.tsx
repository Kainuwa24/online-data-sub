"use client";

import type { MouseEvent, ReactNode } from "react";

export function ConfirmSubmitButton({
  children,
  className,
  message,
}: {
  children: ReactNode;
  className: string;
  message: string;
}) {
  function confirmSubmit(event: MouseEvent<HTMLButtonElement>) {
    if (!window.confirm(message)) event.preventDefault();
  }

  return (
    <button type="submit" onClick={confirmSubmit} className={className}>
      {children}
    </button>
  );
}
