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
  await expect(page.getByText(/^Over .*In progress\.$/)).toBeAttached();
  await page.keyboard.press("Space");

  await expect(column(page, "In progress").getByText("Plan the retro")).toBeVisible();
  await expect(column(page, "To do").getByText("Plan the retro")).toHaveCount(0);
  await expect(page.getByText("Moved “Plan the retro” to In progress")).toBeAttached();
});

test("the landing page demo board moves a card by keyboard drag", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const demo = page.getByRole("region", { name: "Demo board columns" });
  await demo.scrollIntoViewIfNeeded();
  await expect(page.getByText("2 of 7 done")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Move “/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Drag “Review board column spacing”" }).focus();
  await page.keyboard.press("Space");
  // The live region keeps only the latest message, so wait for the one that follows the pick-up.
  await expect(page.getByText("Over Review.")).toBeAttached();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("Over Done.")).toBeAttached();
  await page.keyboard.press("Space");

  await expect(page.getByText("3 of 7 done")).toBeVisible();
  await expect(page.getByText("Moved “Review board column spacing” to Done")).toBeAttached();
});

/** Adds "Ship it" to To do, below "Plan the retro". */
async function addShipIt(page: Page) {
  await page.getByRole("textbox", { name: "New task" }).fill("Ship it");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(column(page, "To do").getByText("Ship it")).toBeVisible();
}
const titles = (page: Page) => column(page, "To do").getByRole("listitem").locator("p");

test("reorder inside a column with the mouse", async ({ page }) => {
  await addShipIt(page);
  await expect(titles(page)).toHaveText(["Plan the retro", "Ship it"]);

  const card = page.locator("li", { hasText: "Ship it" });
  const target = page.locator("li", { hasText: "Plan the retro" });
  await card.scrollIntoViewIfNeeded();
  const from = (await card.boundingBox())!;
  const over = (await target.boundingBox())!;

  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 10, from.y - 10, { steps: 5 });
  // The upper half of a card means "before it".
  await page.mouse.move(over.x + over.width / 2, over.y + 6, { steps: 12 });
  await page.mouse.up();

  await expect(titles(page)).toHaveText(["Ship it", "Plan the retro"]);
  await expect(page.getByText("Moved “Ship it” to position 1 of 2 in To do")).toBeAttached();
});

test("reorder inside a column with the keyboard: Up and Down", async ({ page }) => {
  await addShipIt(page);
  await page.getByRole("button", { name: "Drag “Ship it”" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Over To do.")).toBeAttached();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByText("Over “Plan the retro” in To do.")).toBeAttached();
  await page.keyboard.press("Space");

  await expect(titles(page)).toHaveText(["Ship it", "Plan the retro"]);
  await expect(page.getByText("Moved “Ship it” to position 1 of 2 in To do")).toBeAttached();
});

test("there are no arrow buttons on the cards", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Move “/ })).toHaveCount(0);
});
