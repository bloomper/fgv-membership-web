import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RecordedTable, WaitingTable, type WaitingRow } from "@/components/treasurer/payments-tables.client";

const recordPaymentAction = vi.hoisted(() => vi.fn());
const cancelRequestAction = vi.hoisted(() => vi.fn());
const undoPaymentAction = vi.hoisted(() => vi.fn());

vi.mock("@/app/(app)/treasurer/actions.server", () => ({ recordPaymentAction, cancelRequestAction, undoPaymentAction }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

const waiting = (id: string, reference: string, name: string, extra: Partial<WaitingRow> = {}): WaitingRow => ({
  id,
  reference,
  name,
  forWhat: "2026",
  amount: 200,
  paid: 0,
  status: "OPEN",
  paidBy: null,
  createdAt: "2026-11-26T10:00:00Z",
  family: false,
  familyNote: null,
  familyIncomplete: false,
  ...extra,
});

const rows = [
  waiting("r1", "FGV26ABCD", "Greta Test", { status: "REPORTED", paidBy: "Gösta", paid: 50 }),
  waiting("r2", "FGV26EFGH", "Anna Andersson", { family: true, familyIncomplete: true, familyNote: "Gösta och Lisa" }),
];

describe("WaitingTable", () => {
  it("shows what is left to pay, who paid and families that lack members", () => {
    render(
      <WaitingTable
        rows={rows}
        today="2026-12-01"
      />
    );

    expect(screen.getByText("FGV26ABCD")).toBeInTheDocument();
    expect(screen.getByText(/paidSoFar.*"left":150/)).toBeInTheDocument();
    expect(screen.getByText(/paidBy.*Gösta/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "attachFamily" })).toHaveAttribute("href", "/board/requests/r2/family");
  });

  it("finds a request by name, and resets the search", async () => {
    render(
      <WaitingTable
        rows={rows}
        today="2026-12-01"
      />
    );

    await userEvent.type(screen.getByPlaceholderText("searchPlaceholder"), "anna");

    expect(screen.queryByText("FGV26ABCD")).not.toBeInTheDocument();
    expect(screen.getByText("FGV26EFGH")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "reset" }));

    expect(screen.getByText("FGV26ABCD")).toBeInTheDocument();
  });

  it("records what is left to pay in a dialog with the request's details", async () => {
    recordPaymentAction.mockResolvedValue({ ok: true, data: null });
    render(
      <WaitingTable
        rows={rows}
        today="2026-12-01"
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /recordFor.*FGV26ABCD/ }));

    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText(/Greta Test · 2026/)).toBeInTheDocument();
    await userEvent.selectOptions(within(dialog).getByLabelText("how"), "BANK_TRANSFER");
    await userEvent.click(within(dialog).getByRole("button", { name: "record" }));

    await waitFor(() =>
      expect(recordPaymentAction).toHaveBeenCalledWith(
        "r1",
        expect.objectContaining({ paidOn: "2026-12-01", amount: 150, how: "BANK_TRANSFER" })
      )
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows the family's note when recording a family's payment", async () => {
    render(
      <WaitingTable
        rows={rows}
        today="2026-12-01"
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /recordFor.*FGV26EFGH/ }));

    expect(within(await screen.findByRole("dialog")).getByText(/Gösta och Lisa/)).toBeInTheDocument();
  });

  it("cancels a request only once it is confirmed", async () => {
    cancelRequestAction.mockResolvedValue({ ok: true, data: null });
    render(
      <WaitingTable
        rows={rows}
        today="2026-12-01"
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /recordFor.*FGV26EFGH/ }));
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "cancel" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "confirm" }));

    await waitFor(() => expect(cancelRequestAction).toHaveBeenCalledWith("r2"));
  });

  it("says when nothing waits", () => {
    render(
      <WaitingTable
        rows={[]}
        today="2026-12-01"
      />
    );

    expect(screen.getByText("none")).toBeInTheDocument();
  });
});

describe("RecordedTable", () => {
  const recorded = [
    { id: "p1", paidOn: "2026-11-20", reference: "FGV26ABCD", name: "Greta Test", amount: 200, how: "SWISH", fromBank: true },
    { id: "p2", paidOn: "2026-11-25", reference: "FGV26EFGH", name: "Anna Andersson", amount: 350, how: "OTHER", fromBank: false },
  ];

  it("lists the year's payments, says those from the bank, and finds one by reference", async () => {
    render(<RecordedTable rows={recorded} />);

    expect(screen.getByText(/fromBank/)).toBeInTheDocument();
    // A way to pay without a name is shown as it is
    expect(screen.getByText("OTHER")).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText("searchPlaceholder"), "ABCD");

    expect(screen.queryByText("Anna Andersson")).not.toBeInTheDocument();
    expect(screen.getByText("Greta Test")).toBeInTheDocument();
  });

  it("undoes a payment once it is confirmed", async () => {
    undoPaymentAction.mockResolvedValue({ ok: true, data: null });
    render(<RecordedTable rows={recorded.slice(0, 1)} />);

    await userEvent.click(screen.getByRole("button", { name: "undo" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "confirm" }));

    await waitFor(() => expect(undoPaymentAction).toHaveBeenCalledWith("p1"));
  });

  it("says when nothing is recorded", () => {
    render(<RecordedTable rows={[]} />);

    expect(screen.getByText("noneRecorded")).toBeInTheDocument();
  });
});
