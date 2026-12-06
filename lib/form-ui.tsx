"use client";
import { startTransition, useActionState, type ReactNode } from "react";
import type { FormState } from "./form-state";

export const imageAccept = "image/jpeg,image/png,image/webp";

export function ActionForm({
  action,
  children,
  label,
  className = "form-grid",
  confirm,
  once = false,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children?: ReactNode;
  label: string;
  className?: string;
  confirm?: string;
  once?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  if (once && state.success)
    return (
      <p className="notice success" role="status">
        {state.success}
      </p>
    );
  return (
    <form
      action={dispatch}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      {state.error && (
        <p className="notice error full" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="toast full" role="status">
          {state.success}
        </p>
      )}
      <div className="full">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Saving…" : label}
        </button>
      </div>
    </form>
  );
}
