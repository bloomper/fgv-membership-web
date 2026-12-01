import { expect, test } from "./fixtures";

const YEAR = new Date().getFullYear();

test("my membership lists the memberships and offers to pay", async ({ page }) => {
  await page.goto("/membership");

  await expect(page.getByRole("heading", { name: "Mitt medlemskap" })).toBeVisible();
  await expect(page.getByText(String(YEAR - 1), { exact: true })).toBeVisible();
  await expect(page.getByText("Betalt", { exact: true })).toBeVisible();
  await expect(page.getByText(`Du är inte medlem för år ${YEAR} än`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dina applikationer" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Betala medlemsavgift" })).toBeVisible();
});

test("an account that is not linked to a spexare is offered to apply", async ({ page, mock }) => {
  await mock.state({ linked: false });
  await page.goto("/membership");

  await expect(page.getByText("Ansök om medlemskap")).toBeVisible();
  await expect(page.getByLabel("Ditt namn")).toBeVisible();
});

test("paying: choose a fee, get the reference and the ways to pay, and say that you have paid", async ({ page }) => {
  await page.goto("/membership/pay");

  // One membership: standard, family, support and life are alternatives
  await page.getByRole("radio", { name: /Livstid/ }).click();
  await expect(page.getByText(/Summa: 2\s*000\s*kr/)).toBeVisible();
  await page.getByRole("radio", { name: /Ordinarie/ }).click();
  await expect(page.getByText(/Summa: 200\s*kr/)).toBeVisible();
  await page.getByRole("button", { name: "Gå vidare till betalning" }).click();

  await expect(page.getByRole("heading", { name: `Betala medlemsavgiften för ${YEAR}` })).toBeVisible();
  await expect(page.getByText("FGV26ABCD")).toBeVisible();
  await expect(page.getByText("123-4567")).toBeVisible();
  await expect(page.getByText("Ändra inte referensen", { exact: false })).toBeVisible();

  await page.getByLabel(/Betalade någon annan/).fill("Min sambo");
  await page.getByRole("button", { name: "Jag har betalat" }).click();
  await expect(page.getByText(/Du har sagt att du har betalat/)).toBeVisible();
});

test("choosing the family fee asks who is in the family", async ({ page }) => {
  await page.goto("/membership/pay");

  await expect(page.getByLabel(/Vilka ingår i familjen/)).toHaveCount(0);
  await page.getByRole("radio", { name: /Familj/ }).click();
  await expect(page.getByLabel(/Vilka ingår i familjen/)).toBeVisible();
});

test("the life fee is chosen instead of a yearly fee", async ({ page }) => {
  await page.goto("/membership/pay");
  await page.getByRole("radio", { name: /Ordinarie/ }).click();
  await page.getByRole("radio", { name: /Livstid/ }).click();
  await expect(page.getByRole("radio", { name: /Ordinarie/ })).not.toBeChecked();
  await expect(page.getByText(/Summa: 2\s?000\s*kr/)).toBeVisible();
});

test("a year the member already has is not offered", async ({ page, mock }) => {
  await mock.state({ memberships: [{ id: "m-now", type: "FGV", year: YEAR, lifetime: false, status: "PAID" }] });
  await page.goto("/membership/pay");
  await expect(page.getByRole("radio", { name: /Livstid/ })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Ordinarie/ })).toHaveCount(0);
});

test("nothing is asked for before a fee is chosen", async ({ page }) => {
  await page.goto("/membership/pay");
  await page.getByRole("button", { name: "Gå vidare till betalning" }).click();

  await expect(page.getByText("Välj ett medlemskap.")).toBeVisible();
});
