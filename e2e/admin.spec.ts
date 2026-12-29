import { expect, test } from "./fixtures";

test("an administrator lists the fees, adds one, and changes the settings", async ({ page, mock }) => {
  await page.goto("/admin/fees");

  await expect(page.getByRole("heading", { name: "Avgifter", exact: true })).toBeVisible();
  await expect(page.getByText("Ordinarie", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Lägg till avgift" }).click();
  const add = page.getByRole("dialog");

  await add.getByLabel("Typ").selectOption("SUPPORT");
  await add.getByRole("combobox", { name: "År" }).click();
  await page.getByRole("option", { name: "2027" }).click();
  await add.getByLabel("Namn (svenska)").fill("Stödmedlem");
  await add.getByLabel("Namn (engelska)").fill("Supporter");
  await add.getByLabel("Belopp (kr)").fill("120");
  await add.getByRole("button", { name: "Spara" }).click();
  await expect(page.getByText("Avgiften har sparats.")).toBeVisible();

  const saved = (await mock.calls()).find((call) => String(call.query).includes("feeLevelSave("));

  expect(saved?.variables).toMatchObject({
    input: { kind: "SUPPORT", year: 2027, nameSv: "Stödmedlem", nameEn: "Supporter", amount: 120 },
  });

  await page.goto("/admin/settings");
  await page.getByLabel(/^Bankgiro/).fill("555-5555");
  await page.getByLabel(/Påminn om betalning efter/).fill("7");
  await page.getByRole("button", { name: "Spara" }).click();
  await expect(page.getByText("Sparat.")).toBeVisible();
});

test("a fee that is not valid is stopped before it is sent", async ({ page, mock }) => {
  await page.goto("/admin/fees");

  await page.getByRole("button", { name: "Lägg till avgift" }).click();
  const add = page.getByRole("dialog");

  await add.getByRole("button", { name: "Spara" }).click();

  await expect(add.getByText("Fyll i det här fältet.").first()).toBeVisible();
  expect((await mock.calls()).some((call) => String(call.query).includes("feeLevelSave("))).toBe(false);
});

test("a board member without the administrator role may not administer", async ({ page, loginWithRoles }) => {
  await loginWithRoles(["USER", "BOARD"]);
  await page.goto("/admin/fees");

  await expect(page.getByRole("heading", { name: "Du har inte behörighet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Administration", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Styrelsen", exact: true })).toBeVisible();
});

test("the board's list of members shows the counts", async ({ page }) => {
  await page.goto("/board/members?year=2026");

  await expect(page.getByRole("heading", { name: "Medlemmar", exact: true })).toBeVisible();
  await expect(page.getByText("Medlemmar 2026")).toBeVisible();
  await expect(page.getByRole("link", { name: "Greta Test" }).first()).toBeVisible();
});

test("the members can be searched and filtered on the page", async ({ page }) => {
  await page.goto("/board/members?year=2026");
  await page.getByRole("searchbox", { name: /Sök namn/ }).fill("Nobody");
  await expect(page.getByText("Ingen data hittades")).toBeVisible();
  await page.getByRole("button", { name: "Återställ", exact: true }).click();
  await expect(page.getByRole("link", { name: "Greta Test" }).first()).toBeVisible();
});

test("an administrator finds a user and sees their access", async ({ page }) => {
  await page.goto("/admin/users");
  await page.getByRole("link", { name: "Greta Test" }).click();

  await expect(page.getByRole("heading", { name: "Greta Test" })).toBeVisible();
  await expect(page.getByText("Åtkomst till applikationer")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Roll" })).toHaveValue("ADMIN");
  await expect(page.getByRole("option", { name: "Administratör" })).toBeAttached();
});

test("an administrator changes a user's address, which then has to be confirmed", async ({ page, mock }) => {
  await page.goto("/admin/users/u1");
  // The form takes over the fields once the page is hydrated
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Förnamn").fill("Gretchen");
  await page.getByLabel("E-post", { exact: true }).fill("ny@example.org");
  await page.getByLabel("Språk", { exact: true }).selectOption("en");
  await page.getByRole("button", { name: "Spara" }).last().click();

  await expect(page.getByText("Sparat. En länk för att bekräfta den nya adressen har skickats.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Gretchen Test" })).toBeVisible();

  const saved = (await mock.calls()).find((call) => String(call.query).includes("updateUser("));

  expect(saved?.variables).toMatchObject({
    id: "u1",
    input: { firstName: "Gretchen", lastName: "Test", email: "ny@example.org", locale: "en" },
  });
});

test("the other administration pages open", async ({ page }) => {
  for (const [path, heading] of [
    ["/admin/defaults", "Standardbehörighet"],
    ["/admin/bank-formats", "Bankformat"],
    ["/admin/maintenance", "Underhåll"],
    ["/admin/audit", "Ändringslogg"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
});

test("a renewal reminder's subject and greeting can be changed before it is sent", async ({ page, mock }) => {
  const year = new Date().getFullYear();

  await page.goto(`/board/renewals?year=${year}`);
  await expect(page.getByText("Sven Utan Post")).toBeVisible();
  await expect(page.getByText("saknar e-postadress", { exact: true })).toBeVisible();
  // The form takes over the fields once the page is hydrated
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Ämne").fill("Dags igen!");
  await page.getByLabel("Meddelande").fill("Hej alla spexare!");
  await page.getByRole("button", { name: "Skicka påminnelserna" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Bekräfta" }).click();
  await expect(page.getByText(/Skickade: 1/)).toBeVisible();

  const sent = (await mock.calls()).find((call) => String(call.query).includes("sendRenewals("));

  expect(sent?.variables).toMatchObject({ year, subject: "Dags igen!", message: "Hej alla spexare!" });
});

test("an application opens in a sheet with the whole text", async ({ page }) => {
  await page.goto("/board/applications");
  await page.getByRole("button", { name: /Öppna ansökan från Sture/ }).click();

  const sheet = page.getByRole("dialog");

  await expect(sheet.getByText("Spexade 1998")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Godkänn" })).toBeVisible();
});
