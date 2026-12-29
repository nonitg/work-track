import { expect, test } from "@playwright/test";

test("at 10 pm on the west coast it is still today", async ({ page }) => {
  await page.request.post("/__reset");
  await page.clock.setFixedTime(new Date("2026-08-24T22:02:00-07:00"));
  await page.goto("/");
  await page.getByLabel("Passcode").fill("0000");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[aria-current=date]")).toHaveAccessibleName(/^Monday 24 Aug/);
});
