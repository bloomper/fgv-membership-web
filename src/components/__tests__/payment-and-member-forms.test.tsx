import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { PaymentDetails } from "@/components/payment/payment-details.client";
import { RecordWithoutRequestForm, SendLinkForm, WaiverForm } from "@/components/members/member-forms.client";

const grantWaiverAction = vi.hoisted(() => vi.fn());
const sendLinkAction = vi.hoisted(() => vi.fn());
const recordWithoutRequestAction = vi.hoisted(() => vi.fn());

vi.mock("@/app/(app)/board/actions.server", () => ({
  grantWaiverAction,
  sendLinkAction,
  recordWithoutRequestAction,
  searchSpexareAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

const options = [
  { id: "std", label: "Ordinarie 2026" },
  { id: "life", label: "Livstid" },
];

describe("PaymentDetails", () => {
  it("says how to pay with the ways that are set up, and shows each to copy", () => {
    render(
      <PaymentDetails
        amount={250}
        reference="FGV26WTN9"
        swishNumber="123 456 78 90"
        bankgiro="123-4567"
        swishLink="swish://payment?data=x"
        qr="data:image/png;base64,x"
      />
    );

    // The ways are listed in the page's language, Swedish in the tests
    expect(screen.getByText(/^howToPay:/)).toHaveTextContent('"ways":"ways.swish eller ways.bankgiro"');
    expect(screen.getByText("123 456 78 90")).toBeInTheDocument();
    expect(screen.getByText("FGV26WTN9")).toBeInTheDocument();
    expect(screen.getByText("123-4567")).toBeInTheDocument();
    expect(screen.queryByText("bankAccount")).not.toBeInTheDocument();
    expect(screen.getByText("openSwish").closest("a")).toHaveAttribute("href", "swish://payment?data=x");
    expect(screen.getByRole("img")).toHaveAttribute("src", "data:image/png;base64,x");
  });

  it("says that nowhere to pay is set up instead of showing an amount alone", () => {
    render(
      <PaymentDetails
        amount={250}
        reference="FGV26WTN9"
        swishNumber=" "
        bankgiro={null}
        bankAccount=""
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("noPayeeTitle");
    expect(screen.getByText('noPayee:{"reference":"FGV26WTN9"}')).toBeInTheDocument();
    expect(screen.queryByText(/^howToPay/)).not.toBeInTheDocument();
  });

  it("copies the reference and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(
      <PaymentDetails
        amount={250}
        reference="FGV26WTN9"
        bankAccount="1234-5"
      />
    );

    await userEvent.click(screen.getByRole("button", { name: 'copy:{"label":"reference"}' }));

    expect(writeText).toHaveBeenCalledWith("FGV26WTN9");
    expect(toast.success).toHaveBeenCalled();
  });

  it("says when copying fails", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
    });
    render(
      <PaymentDetails
        amount={250}
        reference="FGV26WTN9"
        bankgiro="123-4567"
      />
    );

    await userEvent.click(screen.getByRole("button", { name: 'copy:{"label":"amount"}' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("copyFailed"));
  });
});

describe("WaiverForm", () => {
  it("grants a life membership from the year, with why", async () => {
    grantWaiverAction.mockResolvedValue({ ok: true, data: null });
    render(
      <WaiverForm
        spexareId="sp-1"
        year={2026}
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "lifetime" }));
    await userEvent.type(screen.getByLabelText("note"), "Hedersmedlem");
    await userEvent.click(screen.getByRole("button", { name: "grant" }));

    await waitFor(() =>
      expect(grantWaiverAction).toHaveBeenCalledWith("sp-1", { year: 2026, lifetime: true, note: "Hedersmedlem" })
    );
  });

  it("needs to know why", async () => {
    render(
      <WaiverForm
        spexareId="sp-1"
        year={2026}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "grant" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("required");
    expect(grantWaiverAction).not.toHaveBeenCalled();
  });
});

describe("SendLinkForm", () => {
  it("asks the member to pay what is ticked", async () => {
    sendLinkAction.mockResolvedValue({ ok: true, data: true });
    render(
      <SendLinkForm
        spexareId="sp-1"
        options={options}
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Ordinarie 2026" }));
    await userEvent.click(screen.getByRole("button", { name: "send" }));

    await waitFor(() => expect(sendLinkAction).toHaveBeenCalledWith("sp-1", { fees: ["std"] }));
    expect(toast.success).toHaveBeenCalledWith("sent");
    expect(screen.queryByText("notSent")).not.toBeInTheDocument();
  });

  it("says when the request was made but no email could be sent", async () => {
    sendLinkAction.mockResolvedValue({ ok: true, data: false });
    render(
      <SendLinkForm
        spexareId="sp-1"
        options={options}
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Livstid" }));
    await userEvent.click(screen.getByRole("button", { name: "send" }));

    expect(await screen.findByRole("status")).toHaveTextContent("notSent");
  });

  it("needs a fee", async () => {
    render(
      <SendLinkForm
        spexareId="sp-1"
        options={options}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("feeRequired");
    expect(sendLinkAction).not.toHaveBeenCalled();
  });
});

describe("RecordWithoutRequestForm", () => {
  it("records a payment for what is ticked, with the amount and how it was paid", async () => {
    recordWithoutRequestAction.mockResolvedValue({ ok: true, data: null });
    render(
      <RecordWithoutRequestForm
        spexareId="sp-1"
        options={options}
        today="2026-12-01"
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Ordinarie 2026" }));
    await userEvent.type(screen.getByLabelText("amount"), "200");
    await userEvent.selectOptions(screen.getByLabelText("how"), "CASH");
    await userEvent.type(screen.getByLabelText("note"), "På årsmötet");
    await userEvent.click(screen.getByRole("button", { name: "recordSubmit" }));

    await waitFor(() =>
      expect(recordWithoutRequestAction).toHaveBeenCalledWith(
        "sp-1",
        expect.objectContaining({ fees: ["std"], paidOn: "2026-12-01", amount: 200, how: "CASH", note: "På årsmötet" })
      )
    );
    expect(toast.success).toHaveBeenCalledWith("recorded");
  });

  it("needs an amount", async () => {
    render(
      <RecordWithoutRequestForm
        spexareId="sp-1"
        options={options}
        today="2026-12-01"
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Ordinarie 2026" }));
    await userEvent.click(screen.getByRole("button", { name: "recordSubmit" }));

    expect(await screen.findByText("amountInvalid")).toBeInTheDocument();
    expect(recordWithoutRequestAction).not.toHaveBeenCalled();
  });
});
