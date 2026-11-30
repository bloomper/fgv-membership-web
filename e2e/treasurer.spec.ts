import { expect, test } from "./fixtures";

test("the treasurer sees the requests that wait and records a payment", async ({ page, mock }) => {
  // A member has asked to pay and says they have paid
  await page.goto("/membership/pay");
  await page.getByRole("radio", { name: /Ordinarie/ }).click();
  await page.getByRole("button", { name: "Gå vidare till betalning" }).click();
  await page.getByRole("button", { name: "Jag har betalat" }).click();
  await expect(page.getByText(/Du har sagt att du har betalat/)).toBeVisible();

  await page.goto("/treasurer/payments");
  await expect(page.getByRole("heading", { name: "Betalningar" })).toBeVisible();
  await expect(page.getByText("FGV26ABCD")).toBeVisible();
  await expect(page.getByText("Anmäld som betald")).toBeVisible();

  await page.getByRole("button", { name: "Registrera betalning för FGV26ABCD" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Registrera betalning" }).click();
  await expect(page.getByText("Inga betalningar väntar.")).toBeVisible();
  await expect(page.getByText("Registrerade i år")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ångra" })).toBeVisible();

  const calls = await mock.calls();

  expect(
    calls.some(
      (call) =>
        String(call.query).includes("recordPayment(") && (call.variables as Record<string, unknown>).amount === 200
    )
  ).toBe(true);
});

test("a transaction is shown, and matching it opens the requests it could be for", async ({ page }) => {
  await page.goto("/treasurer/transactions");

  await expect(page.getByRole("heading", { name: "Inbetalningar att matcha" })).toBeVisible();
  await expect(page.getByText("FGV26ABCD").filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("button", { name: /Matcha inbetalningen/ }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Matcha", exact: true })).toBeVisible();
});

test("a payment is not asked for twice when no request is picked", async ({ page }) => {
  await page.goto("/treasurer/transactions");
  await page.getByRole("button", { name: /Matcha inbetalningen/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Matcha", exact: true }).click();

  await expect(page.getByText("Välj minst en betalning.")).toBeVisible();
});
