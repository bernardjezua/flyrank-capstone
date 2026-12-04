import { expect, test, type Page } from "@playwright/test";

/**
 * Moving a card is drag and drop only, so it is tested in a real browser: jsdom has no
 * layout, so it cannot hit-test which column a pointer is over.
 */

const column = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test.beforeEach(async ({ page }) => {
  // networkidle: the board is server-rendered, and drag handlers exist only after hydration.
  await page.goto("/board", { waitUntil: "networkidle" });
  await expect(column(page, "To do").getByText("Plan the retro")).toBeVisible();
});

test("drag a card with the mouse into another column", async ({ page }) => {
  const card = page.locator("li", { hasText: "Write the sprint goal" });
  await card.scrollIntoViewIfNeeded();
  const from = (await card.boundingBox())!;
  const to = (await column(page, "Review").boundingBox())!;
  // On a phone the next column is only partly on screen. Aim just inside its left edge: near the
  // right edge the board auto-scrolls and the card would land in the column after it.
  const targetX = to.x + 20;

  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 15, from.y + 30, { steps: 5 });
  await page.mouse.move(targetX, to.y + 200, { steps: 15 });
  await page.mouse.up();

  await expect(column(page, "Review").getByText("Write the sprint goal")).toBeVisible();
  await expect(column(page, "In progress").getByText("Write the sprint goal")).toHaveCount(0);
  await expect(page.getByText("Moved “Write the sprint goal” to Review")).toBeAttached();
});

test("drag a card with the keyboard: grip, Space, arrow, Space", async ({ page }) => {
  await page.getByRole("button", { name: "Drag “Plan the retro”" }).focus();
  // Each key waits for the announcement it causes: the sensor listens only once a pick-up lands.
  await page.keyboard.press("Space");
  await expect(page.getByText("Over To do.")).toBeAttached();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("Over In progress.")).toBeAttached();
  await page.keyboard.press("Space");

  await expect(column(page, "In progress").getByText("Plan the retro")).toBeVisible();
  await expect(column(page, "To do").getByText("Plan the retro")).toHaveCount(0);
  await expect(page.getByText("Moved “Plan the retro” to In progress")).toBeAttached();
});

test("there are no arrow buttons on the cards", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Move “/ })).toHaveCount(0);
});
