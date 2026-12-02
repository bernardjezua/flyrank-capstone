import { expect, test, type Page } from "@playwright/test";

/**
 * The primary flow: land on the home page, open the assistant, ask about a
 * sprint and read the answer, including the sprint health card.
 *
 * The AI route is mocked: the browser gets a canned UI-message stream, so the
 * test never calls the model and needs no API key.
 */

const health = {
  sprint: { name: "Launch week", goal: "", range: "Mar 2 to Mar 6", phase: "active", day: 3, days: 5 },
  total: 4,
  counts: { backlog: 0, todo: 1, progress: 0, review: 1, done: 2 },
  donePercent: 50,
  elapsedPercent: 60,
  score: 92,
  verdict: "on-track",
  open: ["Review spacing"],
};

const chunks = [
  { type: "start" },
  { type: "tool-input-start", toolCallId: "c1", toolName: "sprintHealth" },
  { type: "tool-input-available", toolCallId: "c1", toolName: "sprintHealth", input: {} },
  { type: "tool-output-available", toolCallId: "c1", output: health },
  { type: "text-start", id: "t1" },
  { type: "text-delta", id: "t1", delta: "You are on track for the week." },
  { type: "text-end", id: "t1" },
  { type: "finish" },
];

async function mockAssistant(page: Page) {
  const requests: unknown[] = [];
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
      body: [...chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`), "data: [DONE]\n\n"].join(""),
    });
  });
  return requests;
}

test("home to a sprint health answer in the assistant", async ({ page }) => {
  const requests = await mockAssistant(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Try the demo" }).first().click();

  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.getByRole("heading", { name: "What are we planning?" })).toBeVisible();

  await page.getByRole("button", { name: /review my sprint/i }).click();

  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("How is my current sprint going?")).toBeVisible();
  await expect(log.getByText("You are on track for the week.")).toBeVisible();
  await expect(log.getByRole("group", { name: "Sprint health: Launch week" })).toBeVisible();
  await expect(log.getByText("On track", { exact: true })).toBeVisible();

  // The turn is over: the composer is ready again.
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  expect(requests).toHaveLength(1);
});

test("a failed reply offers a retry that works", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/chat", async (route) => {
    calls += 1;
    if (calls === 1) {
      await route.fulfill({ status: 503, json: { error: "The chat is not configured on this deployment." } });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
      body: [...chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`), "data: [DONE]\n\n"].join(""),
    });
  });

  await page.goto("/chat");
  await page.getByLabel("Message to Sprintwise Assistant").fill("How is my sprint?");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByRole("log", { name: "Conversation" }).getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: /retry/i }).click();
  await expect(page.getByText("You are on track for the week.")).toBeVisible();
});
