import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApproveForm } from "@/components/admin/approve-form.client";

const approveAccountAction = vi.hoisted(() => vi.fn());
const searchSpexareAction = vi.hoisted(() => vi.fn());

vi.mock("@/app/(app)/admin/users/actions.server", () => ({ approveAccountAction }));
vi.mock("@/app/(app)/board/actions.server", () => ({ searchSpexareAction }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

const fees = [
  { id: "std", name: "Ordinarie", kind: "STANDARD", year: 2026, lifetime: false, amount: 200 },
  { id: "life", name: "Livstid", kind: "LIFETIME", year: null, lifetime: true, amount: 2000 },
  { id: "sup", name: "Stöd", kind: "SUPPORT", year: 2026, lifetime: false, amount: 100 },
];

describe("ApproveForm", () => {
  it("offers a spexare the standard and life fees and asks them to pay", async () => {
    approveAccountAction.mockResolvedValue({ ok: true, data: { waiting: true } });
    render(
      <ApproveForm
        userId="u1"
        fees={fees}
        today="2026-11-30"
      />
    );

    const fee = screen.getByLabelText("fee");

    expect([...fee.querySelectorAll("option")].map((option) => option.getAttribute("value"))).toEqual(["", "std", "life"]);
    await userEvent.selectOptions(fee, "std");
    await userEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() =>
      expect(approveAccountAction).toHaveBeenCalledWith(
        "u1",
        expect.objectContaining({ spexare: "NEW", membership: "REQUEST", feeLevelId: "std", notifyUser: true })
      )
    );
  });

  it("offers someone who is not a spexare only the support fee", async () => {
    render(
      <ApproveForm
        userId="u1"
        fees={fees}
        today="2026-11-30"
      />
    );

    await userEvent.click(screen.getByLabelText(/spexareNone/));

    const fee = screen.getByLabelText("feeSupport");

    expect([...fee.querySelectorAll("option")].map((option) => option.getAttribute("value"))).toEqual(["", "sup"]);
  });

  it("needs a note saying why when there is no membership", async () => {
    render(
      <ApproveForm
        userId="u1"
        fees={fees}
        today="2026-11-30"
      />
    );

    await userEvent.click(screen.getByLabelText(/membershipNone/));
    await userEvent.click(screen.getByRole("button", { name: "submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("required");
    expect(approveAccountAction).not.toHaveBeenCalled();
  });

  it("searches the register on Enter without submitting the approval", async () => {
    searchSpexareAction.mockResolvedValue({ ok: true, data: [{ id: "sp-1", name: "Greta Garbo", email: null }] });
    render(
      <ApproveForm
        userId="u1"
        fees={fees}
        today="2026-11-30"
      />
    );

    await userEvent.click(screen.getByLabelText(/spexareExisting/));
    await userEvent.type(screen.getByRole("searchbox"), "Greta{Enter}");

    expect(await screen.findByText("Greta Garbo")).toBeInTheDocument();
    expect(searchSpexareAction).toHaveBeenCalledWith("Greta");
    expect(approveAccountAction).not.toHaveBeenCalled();
    // The search is not a form of its own inside the approval's form
    expect(document.querySelectorAll("form form")).toHaveLength(0);
  });
});
