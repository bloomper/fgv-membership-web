import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { FeeForm } from "@/components/admin/fee-form.client";
import { FeesOverview } from "@/components/admin/fees-overview.client";
import { SettingsForm } from "@/components/admin/settings-form.client";
import { DefaultForm } from "@/components/admin/default-form.client";
import { AccessForm, UserDetailsForm } from "@/components/admin/user-controls.client";
import { ConfirmButton } from "@bloomper/fgv-web-ui/shell/confirm-button";
import { Checklist } from "@/components/checklist.client";

const saveFeeAction = vi.hoisted(() => vi.fn());
const retireFeeAction = vi.hoisted(() => vi.fn());
const copyFeesAction = vi.hoisted(() => vi.fn());
const retireYearAction = vi.hoisted(() => vi.fn());
const saveSettingsAction = vi.hoisted(() => vi.fn());
const setDefaultAccessAction = vi.hoisted(() => vi.fn());
const setAccessAction = vi.hoisted(() => vi.fn());
const updateUserAction = vi.hoisted(() => vi.fn());

vi.mock("@/app/(app)/admin/fees/actions.server", () => ({
  saveFeeAction,
  retireFeeAction,
  copyFeesAction,
  retireYearAction,
}));
vi.mock("@/app/(app)/admin/settings/actions.server", () => ({ saveSettingsAction }));
vi.mock("@/app/(app)/admin/defaults/actions.server", () => ({ setDefaultAccessAction }));
vi.mock("@/app/(app)/admin/users/actions.server", () => ({
  setAccessAction,
  updateUserAction,
  rejectUserAction: vi.fn(),
  userAction: vi.fn(),
  setExemptAction: vi.fn(),
  removeExemptAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

describe("FeeForm", () => {
  const fee = {
    id: "f1",
    year: 2026,
    kind: "STANDARD" as const,
    nameSv: "Ordinarie",
    nameEn: "Standard",
    amount: 200,
    retired: false,
  };

  it("saves a change to a fee with the id it has", async () => {
    saveFeeAction.mockResolvedValue({ ok: true, data: null });
    render(
      <FeeForm
        fee={fee}
        defaultYear={2027}
        thisYear={2026}
      />
    );

    await userEvent.clear(screen.getByLabelText("amount"));
    await userEvent.type(screen.getByLabelText("amount"), "250");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() =>
      expect(saveFeeAction).toHaveBeenCalledWith(
        "f1",
        expect.objectContaining({ amount: 250, year: 2026, kind: "STANDARD" })
      )
    );
  });

  it("keeps a new fee without a name from being sent", async () => {
    render(
      <FeeForm
        fee={null}
        defaultYear={2027}
        thisYear={2026}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "save" }));

    expect((await screen.findAllByText("required")).length).toBeGreaterThan(0);
    expect(saveFeeAction).not.toHaveBeenCalled();
  });
});

describe("FeesOverview", () => {
  const fees = [
    {
      id: "s26",
      year: 2026,
      kind: "STANDARD" as const,
      nameSv: "Medlem 2026",
      nameEn: "Member 2026",
      amount: 150,
      retired: false,
    },
    {
      id: "f26",
      year: 2026,
      kind: "FAMILY" as const,
      nameSv: "Familj 2026",
      nameEn: "Family 2026",
      amount: 250,
      retired: false,
    },
    {
      id: "s27",
      year: 2027,
      kind: "STANDARD" as const,
      nameSv: "Medlem 2027",
      nameEn: "Member 2027",
      amount: 150,
      retired: false,
    },
    {
      id: "s23",
      year: 2023,
      kind: "STANDARD" as const,
      nameSv: "Medlem 2023",
      nameEn: "Member 2023",
      amount: 120,
      retired: true,
    },
    {
      id: "life",
      year: null,
      kind: "LIFETIME" as const,
      nameSv: "Livstid",
      nameEn: "Life",
      amount: 1500,
      retired: false,
    },
  ];

  const render2026 = () =>
    render(
      <FeesOverview
        fees={fees}
        thisYear={2026}
      />
    );
  const [yearsTable, feesTable] = [0, 1].map((index) => () => screen.getAllByRole("table")[index]);

  it("lists each year once, newest first, and every fee, the life fee included", () => {
    render2026();

    const years = within(yearsTable())
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0].textContent);

    expect(years).toEqual(["2027", "2026", "2023"]);
    for (const name of ["Medlem 2027", "Familj 2026", "Medlem 2023", "Livstid"]) {
      expect(within(feesTable()).getByText(name)).toBeInTheDocument();
    }
  });

  it("shows a year's fees when the year is picked", async () => {
    render2026();

    await userEvent.click(within(yearsTable()).getByText("2026"));

    expect(within(feesTable()).getByText("Medlem 2026")).toBeInTheDocument();
    expect(within(feesTable()).queryByText("Medlem 2027")).not.toBeInTheDocument();
    expect(within(feesTable()).queryByText("Livstid")).not.toBeInTheDocument();
  });

  it("takes a whole year out of use, or copies it to the next year, from the year's menu", async () => {
    retireYearAction.mockResolvedValue({ ok: true, data: 2 });
    copyFeesAction.mockResolvedValue({ ok: true, data: 1 });
    render2026();

    await userEvent.click(screen.getByRole("button", { name: /yearMenu.*2026/ }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "retireYear" }));
    await waitFor(() => expect(retireYearAction).toHaveBeenCalledWith(2026, true));

    // The year menus are disabled until the retiring is done, and drawn anew then: find the button again once it is
    // enabled, or a slow run (CI, with coverage) clicks a disabled one
    await waitFor(() => expect(screen.getByRole("button", { name: /yearMenu.*2027/ })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: /yearMenu.*2027/ }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /copyTo/ }));
    await waitFor(() => expect(copyFeesAction).toHaveBeenCalledWith(2027));
  });

  it("offers a retired year again", async () => {
    retireYearAction.mockResolvedValue({ ok: true, data: 1 });
    render2026();

    await userEvent.click(screen.getByRole("button", { name: /yearMenu.*2023/ }));
    expect(screen.queryByRole("menuitem", { name: "retireYear" })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("menuitem", { name: "restoreYear" }));
    await waitFor(() => expect(retireYearAction).toHaveBeenCalledWith(2023, false));
  });
});

describe("SettingsForm", () => {
  const settings = {
    swishNumber: "",
    bankgiro: "123-4567",
    bankAccount: "",
    payeeName: "FGV",
    reminderDays: 3,
    recipients: "a@example.org",
    paymentDeadline: "03-31",
    warningDays: 14,
  };

  it("keeps the reminder time between 1 and 60 days", async () => {
    render(<SettingsForm settings={settings} />);

    await userEvent.clear(screen.getByLabelText("days"));
    await userEvent.type(screen.getByLabelText("days"), "90");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    // The browser's own range check stops it first (FormValidation words its message), and the schema is the second line
    expect(screen.getByLabelText("days")).toBeInvalid();
    expect(saveSettingsAction).not.toHaveBeenCalled();
  });

  it("saves what was typed", async () => {
    saveSettingsAction.mockResolvedValue({ ok: true, data: null });
    render(<SettingsForm settings={settings} />);

    await userEvent.type(screen.getByLabelText("swish"), "123 456 78 90");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() =>
      expect(saveSettingsAction).toHaveBeenCalledWith(
        expect.objectContaining({ swishNumber: "123 456 78 90", reminderDays: 3 })
      )
    );
  });
});

describe("access forms", () => {
  it("sets the highest role of a default access, or none", async () => {
    setDefaultAccessAction.mockResolvedValue({ ok: true, data: null });
    render(
      <DefaultForm
        profile="MEMBER"
        clientId="fgv-membership"
        name="Medlemskap"
        ladder={["USER", "BOARD"]}
        role="USER"
      />
    );

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Medlemskap" }), "");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() =>
      expect(setDefaultAccessAction).toHaveBeenCalledWith({ profile: "MEMBER", clientId: "fgv-membership", role: "" })
    );
  });

  it("sets a user's role and says whether they are emailed", async () => {
    setAccessAction.mockResolvedValue({ ok: true, data: null });
    render(
      <AccessForm
        userId="u1"
        clientId="fgv-membership"
        ladder={["USER", "BOARD", "ADMIN"]}
        highest="USER"
      />
    );

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "role" }), "BOARD");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() =>
      expect(setAccessAction).toHaveBeenCalledWith("u1", { clientId: "fgv-membership", role: "BOARD", notify: false })
    );
  });
});

describe("ConfirmButton", () => {
  it("does nothing until it is confirmed", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(
      <ConfirmButton
        label="Ta bort"
        title="Ta bort formatet?"
        onConfirm={onConfirm}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Ta bort" }));
    await userEvent.click(await screen.findByRole("button", { name: "cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Ta bort" }));
    const dialog = await screen.findByRole("alertdialog");

    await userEvent.click(within(dialog).getByRole("button", { name: "confirm" }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });
});

describe("Checklist", () => {
  it("reports the ids that are ticked", async () => {
    const onChange = vi.fn();

    render(
      <Checklist
        legend="Avgifter"
        options={[
          { id: "a", label: "A" },
          { id: "b", label: "B", hint: "tips" },
        ]}
        value={["a"]}
        onChange={onChange}
      />
    );
    await userEvent.click(screen.getByRole("checkbox", { name: /B/ }));

    expect(onChange).toHaveBeenCalledWith(["a", "b"]);
    expect(screen.getByText("tips")).toBeInTheDocument();
  });
});

describe("UserDetailsForm", () => {
  const details = { firstName: "Greta", lastName: "Test", email: "greta@example.org", locale: "sv" as const };
  const form = () =>
    render(
      <UserDetailsForm
        userId="u1"
        details={details}
      />
    );

  it("saves the name and the language, and says nothing of the address", async () => {
    updateUserAction.mockResolvedValue({ ok: true, data: null });
    form();

    await userEvent.clear(screen.getByLabelText("firstName"));
    await userEvent.type(screen.getByLabelText("firstName"), "Gretchen");
    await userEvent.selectOptions(screen.getByLabelText("language"), "en");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() =>
      expect(updateUserAction).toHaveBeenCalledWith("u1", { ...details, firstName: "Gretchen", locale: "en" })
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("saved"));
  });

  it("says that a new address has to be confirmed", async () => {
    updateUserAction.mockResolvedValue({ ok: true, data: null });
    form();

    await userEvent.clear(screen.getByLabelText("email"));
    await userEvent.type(screen.getByLabelText("email"), "ny@example.org");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("savedAddress"));
  });

  it("keeps an address that is not one from being sent", async () => {
    form();

    await userEvent.clear(screen.getByLabelText("email"));
    await userEvent.type(screen.getByLabelText("email"), "inte en adress");
    await userEvent.click(screen.getByRole("button", { name: "save" }));

    expect(await screen.findByText("emailInvalid")).toBeInTheDocument();
    expect(updateUserAction).not.toHaveBeenCalled();
  });
});
