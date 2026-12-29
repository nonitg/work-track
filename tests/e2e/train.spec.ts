import { expect, test, type Page } from "@playwright/test";

const slab = (page: Page) => page.getByRole("region", { name: "Log a set" });

async function start(page: Page) {
  await page.request.post("/__reset");
  await page.goto("/");
  await page.getByLabel("Passcode").fill("0000");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("navigation", { name: "Week" })).toBeVisible();
}

async function useWorkout(page: Page, name: string) {
  await page.getByRole("button", { name: "Change" }).click();
  await page.getByRole("group", { name: "Choose workout" }).getByRole("button", { name }).click();
}

async function typeWeight(page: Page, digits: string) {
  await slab(page).getByRole("button", { name: /^Type weight/ }).click();
  for (const digit of digits) await slab(page).getByRole("button", { name: digit, exact: true }).click();
  await slab(page).getByRole("button", { name: "Next, reps" }).click();
  await slab(page).getByRole("button", { name: "Done", exact: true }).click();
}

test.beforeEach(({ page }) => start(page));

test("a wrong passcode explains itself", async ({ page }) => {
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByLabel("Passcode").fill("9999");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("That passcode is not right.");
});

test("typing a weight and logging every set saves once and moves on", async ({ page }) => {
  await useWorkout(page, "Full Body A");
  await typeWeight(page, "135");
  await slab(page).getByRole("button", { name: "Log all 3" }).click();
  await expect(slab(page)).toContainText("Leg press");
  await expect(page.getByRole("button", { name: /^Barbell bench press 135 × / })).toBeVisible();
  await expect(page.getByRole("img", { name: "3 of 3 sets" })).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole("img", { name: "3 of 3 sets" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Barbell bench press 135 × / })).toBeVisible();
});

test("undo, edit and delete correct a mistake", async ({ page }) => {
  await useWorkout(page, "Full Body A");
  await typeWeight(page, "100");
  await slab(page).getByRole("button", { name: "Log all 3" }).click();
  await slab(page).getByRole("button", { name: "Undo" }).click();
  await expect(slab(page)).toContainText("Set 1 of 3");

  await typeWeight(page, "100");
  await slab(page).getByRole("button", { name: "Log set 1" }).click();
  await slab(page).getByRole("button", { name: "Log set 2" }).click();
  await page.getByRole("button", { name: /^Edit set 1/ }).click();
  await slab(page).getByRole("button", { name: "More weight" }).click();
  await slab(page).getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("button", { name: /^Edit set 1, 105 × / })).toBeVisible();
  await page.getByRole("button", { name: /^Edit set 2/ }).click();
  await slab(page).getByRole("button", { name: "Delete set" }).click();
  await expect(slab(page)).toContainText("Set 2 of 3");
});

test("a cardio block is one tap and Saturday opens on sport", async ({ page }) => {
  await useWorkout(page, "Cardio, core, mobility and forearms");
  await expect(slab(page)).toContainText("30min");
  await slab(page).getByRole("button", { name: "Log set 1" }).click();
  await expect(slab(page)).toContainText("Knee-to-wall ankle mobility");
  await page.goto("/#/day/2026-01-17");
  await page.getByRole("button", { name: /^Athleticism/ }).click();
  await page.getByRole("button", { name: "Save badminton" }).click();
  await expect(page.getByRole("button", { name: "Sport Badminton 60 min" })).toBeVisible();
});

test("sets logged without signal reach the server later", async ({ page, context }) => {
  await useWorkout(page, "Full Body A");
  await context.setOffline(true);
  await typeWeight(page, "140");
  await slab(page).getByRole("button", { name: "Log set 1" }).click();
  await expect(page.getByRole("button", { name: /^Offline/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Edit set 1, 140 × / })).toBeVisible();

  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByRole("button", { name: /^Offline/ })).toHaveCount(0);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole("button", { name: /^Edit set 1, 140 × / })).toBeVisible();
});

test("a past day can be corrected", async ({ page }) => {
  await page.goto("/#/day/2026-01-14");
  await expect(page.getByText("Wednesday 14 Jan")).toBeVisible();
  await page.getByRole("button", { name: /^Full Body A/ }).click();
  await typeWeight(page, "95");
  await slab(page).getByRole("button", { name: "Log all 3" }).click();
  await expect(page.getByText(/^3 sets/)).toBeVisible();
});

test("weight, protein and sport are logged for the day", async ({ page }) => {
  await page.getByRole("button", { name: /^Weigh in/ }).click();
  await page.getByRole("button", { name: "More body weight" }).click();
  await page.getByRole("button", { name: "Save weight" }).click();
  await expect(page.getByRole("button", { name: /^Weigh in [\d.]+ kg$/ })).toBeVisible();

  await page.getByRole("button", { name: /^Protein/ }).click();
  await page.getByRole("button", { name: "Add 30 g" }).click();
  await expect(page.getByRole("button", { name: "Protein 30 of 115 g" })).toBeVisible();

  await page.getByRole("button", { name: /^Sport/ }).click();
  await page.getByRole("button", { name: "Badminton" }).click();
  await page.getByRole("button", { name: "Save badminton" }).click();
  await expect(page.getByRole("button", { name: "Sport Badminton 60 min" })).toBeVisible();
});

test("progress and plan open from the tabs", async ({ page }) => {
  await page.getByRole("link", { name: "Progress" }).click();
  await expect(page.getByRole("heading", { name: "Workouts" })).toBeVisible();
  await page.getByRole("link", { name: "Plan" }).click();
  await page.getByText("Upper-body emphasis", { exact: true }).click();
  await expect(page.getByText("Seated cable row")).toBeVisible();
});
