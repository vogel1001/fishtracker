import { expect, test } from "@playwright/test";

test("registers, creates trip and catch, validates, then cleans up", async ({ page }) => {
  const uniqueEmail = `angler-${Date.now()}@example.com`;

  await page.goto("/");

  await page.getByRole("button", { name: "Register" }).click();
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password").fill("P@ssw0rd!");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("heading", { name: "Your fishing trips" })).toBeVisible();

  await page.getByRole("link", { name: "New trip" }).click();

  await page.getByLabel("Trip date").fill("2026-06-20");
  await page.getByLabel("Location").fill("Pass-A-Grille Jetty");
  await page.getByLabel("Notes").fill("E2E trip creation.");
  await page.getByRole("button", { name: "Save trip" }).click();

  await expect(page.getByRole("heading", { name: "Pass-A-Grille Jetty" })).toBeVisible();

  await page.getByLabel("Species").fill("Snook");
  await page.getByLabel("Length").fill("24.5");
  await page.getByRole("textbox", { name: "Notes" }).nth(1).fill("Caught on outgoing tide.");
  await page.getByRole("button", { name: "Add catch" }).click();

  await expect(page.getByText("Catch added.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Snook" })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete trip" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "No trips yet" })).toBeVisible();
});
