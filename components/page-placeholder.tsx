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
      <h1 className="text-4xl">{title}</h1>
      <p className="text-lg text-muted-foreground">{description}</p>
      {children ?? (
        <p className="border-t border-hairline pt-4 text-sm text-muted-foreground">
          Not built yet. This screen arrives in a later phase
        </p>
      )}
    </section>
  );
}
