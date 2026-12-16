import { AlertCircle, Inbox } from "lucide-react";
import type { ReactNode } from "react";

export function PageLoading({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] items-center justify-center px-4"
    >
      <div className="flex items-center gap-3 rounded-full border border-border/80 bg-card px-4 py-2.5 text-sm text-muted-foreground shadow-sm">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-primary motion-reduce:animate-none" />
        {label}
      </div>
    </div>
  );
}

export function PageError({
  title = "Something went wrong",
  description,
}: {
  title?: string;
  description: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-xl items-center p-6">
      <div
        role="alert"
        className="w-full rounded-lg border border-destructive/30 bg-destructive/5 p-5"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div>
            <h1 className="font-semibold text-foreground">{title}</h1>
            <div className="mt-1 text-sm text-muted-foreground">{description}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-10 text-center">
      <Inbox className="mb-3 h-5 w-5 text-muted-foreground" />
      <p className="font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
