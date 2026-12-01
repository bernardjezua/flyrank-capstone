import type { ReactNode } from "react";

type PagePlaceholderProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function PagePlaceholder({
  title,
  description,
  children,
}: PagePlaceholderProps) {
  return (
    <section className="flex max-w-prose flex-col gap-4">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-lg text-muted-foreground">{description}</p>
      {children ?? (
        <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          Placeholder screen. The real feature lands in a later phase.
        </p>
      )}
    </section>
  );
}
