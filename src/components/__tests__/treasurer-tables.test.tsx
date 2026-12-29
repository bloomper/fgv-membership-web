import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type RecordedRow, RecordedTable, RefundsTable, WaitingTable, type WaitingRow } from "@/components/treasurer/payments-tables.client";
import { TransactionsTable } from "@/components/treasurer/transactions-tables.client";

const recordPaymentAction = vi.hoisted(() => vi.fn());
const cancelRequestAction = vi.hoisted(() => vi.fn());
const undoPaymentAction = vi.hoisted(() => vi.fn());
const recordRefundAction = vi.hoisted(() => vi.fn());
const undoRefundAction = vi.hoisted(() => vi.fn());
const matchTransactionAction = vi.hoisted(() => vi.fn());
const dismissTransactionAction = vi.hoisted(() => vi.fn());

vi.mock("@/app/(app)/treasurer/actions.server", () => ({
  recordPaymentAction,
  cancelRequestAction,
  undoPaymentAction,
  recordRefundAction,
  undoRefundAction,
  matchTransactionAction,
  dismissTransactionAction,
}));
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
  const recorded: RecordedRow[] = [
    {
      id: "p1",
      paidOn: "2026-11-20",
      reference: "FGV26ABCD",
      name: "Greta Test",
      amount: 410,
      how: "SWISH",
      fromBank: true,
      requestId: "r1",
      refundable: 410,
      memberships: [
        { id: "m26", label: "2026" },
        { id: "m27", label: "2027" },
      ],
    },
    {
      id: "p2",
      paidOn: "2026-11-25",
      reference: "FGV26EFGH",
      name: "Anna Andersson",
      amount: 350,
      how: "OTHER",
      fromBank: false,
      requestId: "r2",
      refundable: 0,
      memberships: [],
    },
  ];
  const table = (rows: RecordedRow[], undoable = true) => (
    <RecordedTable
      rows={rows}
      today="2026-12-01"
      undoable={undoable}
    />
  );

  it("lists the year's payments, says those from the bank, and finds one by reference", async () => {
    render(table(recorded));

    expect(screen.getByText(/fromBank/)).toBeInTheDocument();
    // A way to pay without a name is shown as it is
    expect(screen.getByText("OTHER")).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText("searchPlaceholder"), "ABCD");

    expect(screen.queryByText("Anna Andersson")).not.toBeInTheDocument();
    expect(screen.getByText("Greta Test")).toBeInTheDocument();
  });

  it("undoes a payment once it is confirmed", async () => {
    undoPaymentAction.mockResolvedValue({ ok: true, data: null });
    render(table(recorded.slice(0, 1)));

    await userEvent.click(screen.getByRole("button", { name: "undo" }));

    const question = await screen.findByRole("alertdialog");

    // This one came from the bank, so its transaction can be matched again
    expect(within(question).getByText("confirmUndoBank")).toBeInTheDocument();
    await userEvent.click(within(question).getByRole("button", { name: "confirm" }));

    await waitFor(() => expect(undoPaymentAction).toHaveBeenCalledWith("p1"));
  });

  it("refunds everything, which ends every membership without a choice", async () => {
    recordRefundAction.mockResolvedValue({ ok: true, data: null });
    render(table(recorded));

    // Nothing is left to refund of the other one
    expect(screen.getAllByRole("button", { name: /refundFor/ })).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: /refundFor.*FGV26ABCD/ }));

    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText("refundAll")).toBeInTheDocument();
    expect(within(dialog).queryByRole("checkbox")).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "refundSubmit" }));
    // Why is required
    expect(await within(dialog).findByText("required")).toBeInTheDocument();
    expect(recordRefundAction).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByLabelText("refundNote"), "Flyttar");
    await userEvent.click(within(dialog).getByRole("button", { name: "refundSubmit" }));

    await waitFor(() =>
      expect(recordRefundAction).toHaveBeenCalledWith("r1", {
        refundedOn: "2026-12-01",
        amount: 410,
        membershipIds: [],
        note: "Flyttar",
      })
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("refunds a part, for the membership that is picked, and never more than is left", async () => {
    recordRefundAction.mockResolvedValue({ ok: true, data: null });
    render(table(recorded));
    await userEvent.click(screen.getByRole("button", { name: /refundFor.*FGV26ABCD/ }));

    const dialog = await screen.findByRole("dialog");
    const amount = within(dialog).getByLabelText("refundAmount");

    await userEvent.type(within(dialog).getByLabelText("refundNote"), "Slutar");
    await userEvent.clear(amount);
    await userEvent.type(amount, "500");
    await userEvent.click(within(dialog).getByRole("button", { name: "refundSubmit" }));
    expect(await within(dialog).findByText("refundTooMuch")).toBeInTheDocument();
    expect(recordRefundAction).not.toHaveBeenCalled();

    await userEvent.clear(amount);
    await userEvent.type(amount, "210");
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "2027" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "refundSubmit" }));

    await waitFor(() =>
      expect(recordRefundAction).toHaveBeenCalledWith(
        "r1",
        expect.objectContaining({ amount: 210, membershipIds: ["m27"], note: "Slutar" })
      )
    );
  });

  it("offers a payment from an earlier year for refund but not to be undone", () => {
    render(table(recorded, false));

    expect(screen.queryByRole("button", { name: "undo" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /refundFor/ })).toBeInTheDocument();
  });

  it("says when nothing is recorded", () => {
    render(table([]));

    expect(screen.getByText("noneRecorded")).toBeInTheDocument();
  });
});

describe("RefundsTable", () => {
  const refund = {
    id: "f1",
    refundedOn: "2026-11-30",
    reference: "FGV26ABCD",
    name: "Greta Test",
    amount: 200,
    ended: "",
    note: "Betalade två gånger",
  };

  it("says why, and that no membership ended, and undoes a refund once it is confirmed", async () => {
    undoRefundAction.mockResolvedValue({ ok: true, data: null });
    render(
      <RefundsTable
        rows={[refund]}
        undoable
      />
    );

    expect(screen.getByText("Betalade två gånger")).toBeInTheDocument();
    expect(screen.getByText("endedNone")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "undo" }));

    const question = await screen.findByRole("alertdialog");

    expect(within(question).getByText("confirmUndoRefund")).toBeInTheDocument();
    await userEvent.click(within(question).getByRole("button", { name: "confirm" }));
    await waitFor(() => expect(undoRefundAction).toHaveBeenCalledWith("f1"));
    expect(undoPaymentAction).not.toHaveBeenCalled();
  });

  it("does not offer to undo a refund from an earlier year", () => {
    render(
      <RefundsTable
        rows={[refund]}
        undoable={false}
      />
    );

    expect(screen.queryByRole("button", { name: "undo" })).not.toBeInTheDocument();
  });
});

describe("TransactionsTable", () => {
  const options = [{ id: "r1", label: "FGV26ABCD" }];
  const transaction = {
    id: "t1",
    bookedOn: "2026-11-20",
    amount: 200,
    payer: "Greta Test",
    text: "Medlemsavgift",
    releasedAt: null,
    suggested: [{ id: "r1", why: "NAME" }],
  };

  it("ticks a single suggestion for a transaction that is new", async () => {
    render(
      <TransactionsTable
        rows={[transaction]}
        options={options}
      />
    );

    expect(screen.queryByText(/released/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /matchFor/ }));
    expect(within(await screen.findByRole("dialog")).getByRole("checkbox")).toBeChecked();
  });

  it("says when the payment was undone, and leaves the choice open", async () => {
    render(
      <TransactionsTable
        rows={[{ ...transaction, releasedAt: "2026-12-01T10:00:00Z" }]}
        options={options}
      />
    );

    expect(screen.getByText(/released.*2026-12-01/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /matchFor/ }));
    expect(within(await screen.findByRole("dialog")).getByRole("checkbox")).not.toBeChecked();
  });
});
