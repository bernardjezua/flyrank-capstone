import type { ReactNode } from "react";

import { Container } from "@/components/container";

/** Title band shared by every inner screen: one h1, one lede, optional actions. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="border-b border-hairline bg-card">
      <Container className="flex flex-col gap-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:py-10">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          {description && (
            <p className="text-lg text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </Container>
    </div>
  );
}
