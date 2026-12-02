import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { getServerEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Health check" };

const repoSchema = z.object({
  full_name: z.string(),
  description: z.string().nullable(),
  stargazers_count: z.number(),
  pushed_at: z.string(),
});

type HealthResult =
  | { ok: true; rows: [string, string][] }
  | { ok: false; message: string };

async function checkHealth(): Promise<HealthResult> {
  try {
    await connection();
    const { HEALTHCHECK_URL } = getServerEnv();
    const started = performance.now();
    const res = await fetch(HEALTHCHECK_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Upstream responded with ${res.status}`);
    const repo = repoSchema.parse(await res.json());

    return {
      ok: true,
      rows: [
        ["Source", new URL(HEALTHCHECK_URL).host],
        ["Repository", repo.full_name],
        ["Description", repo.description ?? "None"],
        ["Stars", String(repo.stargazers_count)],
        ["Last push", new Date(repo.pushed_at).toUTCString()],
        ["Response time", `${Math.round(performance.now() - started)} ms`],
      ],
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "unknown error",
    };
  }
}

async function HealthReport() {
  const result = await checkHealth();

  if (!result.ok) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-destructive bg-card p-4 font-medium text-destructive"
      >
        Health check failed: {result.message}.
      </p>
    );
  }

  return (
    <>
      <p role="status" className="font-medium">
        All systems operational. Data fetched successfully.
      </p>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground sm:grid-cols-[max-content_1fr]">
        {result.rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="font-medium text-muted-foreground">{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export default function HealthPage() {
  return (
    <>
      <PageHeader
        title="Health check"
        description="Fetches live data on the server to confirm the deployment can reach the network and render it."
      />
      <Container className="py-8">
        <div className="flex max-w-3xl flex-col gap-4">
        <Suspense
          fallback={
            <p role="status" className="text-muted-foreground">
              Checking…
            </p>
          }
        >
          <HealthReport />
        </Suspense>
        </div>
      </Container>
    </>
  );
}
