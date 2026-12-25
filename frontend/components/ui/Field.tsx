"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

const inputCls =
  "w-full rounded-[var(--r-md)] border border-line-strong bg-surface text-base text-ink shadow-[var(--sh-1)] placeholder:text-muted " +
  "transition-[border-color,box-shadow] duration-[var(--dur-fast)] hover:border-muted " +
  "focus:border-leaf focus:outline-none focus:shadow-[0_0_0_3px_var(--leaf-50)] " +
  "aria-[invalid=true]:border-chilli disabled:bg-disabled-bg disabled:text-muted disabled:hover:border-line-strong";

interface FieldShellProps {
  label: string;
  help?: string;
  error?: string | null;
  children: (ids: { id: string; describedBy?: string }) => ReactNode;
}

function FieldShell({ label, help, error, children }: FieldShellProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const describedBy = error ? errId : help ? helpId : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children({ id, describedBy })}
      {error ? (
        <p id={errId} className="flex items-center gap-1.5 text-sm text-chilli">
          <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
          {error}
        </p>
      ) : help ? (
        <p id={helpId} className="text-xs font-medium tracking-[0.01em] text-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  help,
  error,
  prefix,
  type = "text",
  ...rest
}: { label: string; help?: string; error?: string | null; prefix?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  return (
    <FieldShell label={label} help={help} error={error}>
      {({ id, describedBy }) => (
        <div className="relative">
          {prefix && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-muted">{prefix}</span>
          )}
          <input
            id={id}
            type={isPw && show ? "text" : type}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`${inputCls} h-12 ${prefix ? "pl-8" : "pl-3.5"} ${isPw ? "pr-12" : "pr-3.5"} tnum`}
            {...rest}
          />
          {isPw && (
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[var(--r-sm)] text-muted transition-colors hover:bg-ink/5 hover:text-ink"
            >
              {show ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
            </button>
          )}
        </div>
      )}
    </FieldShell>
  );
}

export function TextArea({
  label,
  help,
  error,
  ...rest
}: { label: string; help?: string; error?: string | null } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldShell label={label} help={help} error={error}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${inputCls} resize-none px-3.5 py-3 leading-6`}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export function SelectField({
  label,
  help,
  error,
  children,
  ...rest
}: { label: string; help?: string; error?: string | null; children: ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FieldShell label={label} help={help} error={error}>
      {({ id, describedBy }) => (
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${inputCls} h-12 appearance-none bg-[length:16px] bg-[right_14px_center] bg-no-repeat px-3.5 pr-10`}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B635B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          }}
          {...rest}
        >
          {children}
        </select>
      )}
    </FieldShell>
  );
}

export function Banner({ children, tone = "error" }: { children: ReactNode; tone?: "error" }) {
  void tone;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-[var(--r-md)] bg-chilli-50 p-3 text-sm text-chilli-700">
      <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-chilli" />
      <div>{children}</div>
    </div>
  );
}
