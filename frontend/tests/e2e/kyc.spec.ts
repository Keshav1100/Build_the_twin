import { test, expect } from "@playwright/test";
test("Customer handoff through maker and checker to audit", async ({
  page,
}) => {
  await page.goto("/demo-handoff");
  await page.getByText("Continue to KYC").click();
  const dialog = page.getByRole("dialog");
  await expect(
    page.getByRole("heading", { name: "Verify your identity" }),
  ).toBeVisible();
  await expect(page.locator("header,footer,nav,table,dialog")).toHaveCount(0);
  const url = page.url();
  const name = await page.locator("aside strong").innerText();
  await page.getByLabel("Identity proof").check();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText("Your document is under review")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Your document is under review")).toBeVisible();
  async function find() {
    await page.getByLabel("Search cases").fill(name);
    await page.getByRole("button", { name: new RegExp(name) }).click();
  }
  await page.goto("/staff");
  await find();
  await dialog.getByLabel("Action").selectOption("Submit");
  for (const key of [
    "identity",
    "authenticity",
    "liveness",
    "aml",
    "pep",
    "sanctions",
  ])
    await dialog.locator('select[name="' + key + '"]').selectOption("Clear");
  await dialog.getByLabel("Risk level").selectOption("Low");
  await dialog.getByLabel("Reason").fill("Simulated review complete");
  await dialog.getByRole("button", { name: "Submit to checker" }).click();
  await expect(dialog.getByText("Saved · Checker review")).toBeVisible();
  await dialog.getByLabel("Close").click();
  await page.getByLabel("Demo role").selectOption("checker");
  await find();
  await dialog.getByLabel("Action").selectOption("Approve");
  await dialog.getByLabel("Reason").fill("Independent review passed");
  await dialog.getByText("Confirm approve").click();
  await expect(dialog.getByText("Saved · Approved")).toBeVisible();
  await page.goto("/audit");
  await find();
  await expect(dialog.getByText("Independent review passed")).toBeVisible();
  await expect(dialog.getByRole("button")).toHaveCount(1);
  await page.goto(url);
  await expect(
    page.getByRole("heading", { name: "Verification complete" }),
  ).toBeVisible();
});
test("Branch view omits evidence and stays within mobile width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Demo role").selectOption("manager");
  await page.locator("tbody button").first().click();
  await expect(page.getByRole("dialog").getByText("maker-01")).toBeVisible();
  await expect(page.locator(".doc")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("Missing or malformed handoffs do not load a queue", async ({ page }) => {
  for (const url of ["/kyc", "/customer?case_id=invalid"]) {
    await page.goto(url);
    await expect(page.getByText(/Return to account opening/)).toBeVisible();
    await expect(page.locator("table,nav,header,footer")).toHaveCount(0);
  }
});
test("Mobile KYC shows one document step", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/demo-handoff");
  await page.getByText("Continue to KYC").click();
  await expect(
    page.getByText("Verify your identity", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Submit for review" }),
  ).toBeDisabled();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
