import { z } from "zod";

const serverSchema = z.object({
  HEALTHCHECK_URL: z
    .url()
    .default("https://api.github.com/repos/bernardjezua/flyrank-capstone"),
  // Optional at build time so the app still builds without it; the chat
  // route reports a clear 503 when it is missing.
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
});

// Validated lazily so a bad value fails the page that needs it, not the build.
export function getServerEnv() {
  return serverSchema.parse({
    HEALTHCHECK_URL: process.env.HEALTHCHECK_URL || undefined,
    GOOGLE_GENERATIVE_AI_API_KEY:
      process.env.GOOGLE_GENERATIVE_AI_API_KEY || undefined,
  });
}
