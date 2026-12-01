import { z } from "zod";

const serverSchema = z.object({
  HEALTHCHECK_URL: z
    .url()
    .default("https://api.github.com/repos/bernardjezua/flyrank-capstone"),
});

// Validated lazily so a bad value fails the page that needs it, not the build.
export function getServerEnv() {
  return serverSchema.parse({
    HEALTHCHECK_URL: process.env.HEALTHCHECK_URL || undefined,
  });
}
