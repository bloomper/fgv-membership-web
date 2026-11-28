import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PayForm } from "@/components/membership/pay-form.client";
import { ApplyForm } from "@/components/membership/apply-form.client";
import { ReportPaidForm } from "@/components/payment/report-paid-form.client";

const requestPaymentAction = vi.hoisted(() => vi.fn());
const applyAction = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());

vi.mock("@/app/(app)/membership/actions.server", () => ({ requestPaymentAction, applyAction }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const years = [
  {
    year: 2026,
    fees: [
      { id: "std", name: "Ordinarie 2026", kind: "STANDARD", amount: 200 },
      { id: "fam", name: "Familj 2026", kind: "FAMILY", amount: 350 },
    ],
  },
  { year: 2027, fees: [{ id: "std27", name: "Ordinarie 2027", kind: "STANDARD", amount: 250 }] },
];
const lifetime = { id: "life", name: "Livstid", kind: "LIFETIME", amount: 2000 };

describe("PayForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers one membership at a time and shows what it costs", async () => {
    render(
      <PayForm
        years={years}
        lifetime={lifetime}
        thisYear={2026}
      />
    );

    await userEvent.click(screen.getByRole("radio", { name: /Ordinarie 2026/ }));
    expect(screen.getByText(/total/).textContent).toMatch(/200/);

    await userEvent.click(screen.getByRole("radio", { name: /Livstid/ }));
    expect(screen.getByRole("radio", { name: /Ordinarie 2026/ })).not.toBeChecked();
    expect(screen.getByText(/total/).textContent).toMatch(/2\s?000/);
  });

  it("shows the fees of the year chosen, the first one to begin with", async () => {
    render(
      <PayForm
        years={years}
        lifetime={null}
        thisYear={2026}
      />
    );

    expect(screen.getByRole("radio", { name: "2026" })).toBeChecked();
    expect(screen.queryByRole("radio", { name: /Ordinarie 2027/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "2027" }));

    expect(screen.getByRole("radio", { name: /Ordinarie 2027/ })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /Ordinarie 2026/ })).not.toBeInTheDocument();
  });

  it("asks no year when only one can be paid for", () => {
    render(
      <PayForm
        years={[years[0]]}
        lifetime={lifetime}
        thisYear={2026}
      />
    );

    expect(screen.queryByRole("radio", { name: "2026" })).not.toBeInTheDocument();
  });

  it("asks who is in the family only for the family fee", async () => {
    render(
      <PayForm
        years={years}
        lifetime={lifetime}
        thisYear={2026}
      />
    );

    expect(screen.queryByLabelText("familyNote")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Familj/ }));
    expect(screen.getByLabelText("familyNote")).toBeInTheDocument();
  });

  it("asks for nothing before a membership is chosen", async () => {
    render(
      <PayForm
        years={years}
        lifetime={lifetime}
        thisYear={2026}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "submit" }));

    expect(screen.getByRole("alert")).toHaveTextContent("membershipRequired");
    expect(requestPaymentAction).not.toHaveBeenCalled();
  });

  it("goes on to the payment when the request is made", async () => {
    requestPaymentAction.mockResolvedValue({ ok: true, data: "req-1" });
    render(
      <PayForm
        years={years}
        lifetime={lifetime}
        thisYear={2026}
      />
    );

    await userEvent.click(screen.getByRole("radio", { name: /Ordinarie 2026/ }));
    await userEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/membership/pay/req-1"));
    expect(requestPaymentAction).toHaveBeenCalledWith({ feeLevelIds: ["std"], familyNote: "" });
  });
});

describe("ApplyForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("needs what the applicant has been part of", async () => {
    render(<ApplyForm defaultName="Greta Test" />);

    await userEvent.click(screen.getByRole("button", { name: "applySubmit" }));

    expect(await screen.findByText("required")).toBeInTheDocument();
    expect(applyAction).not.toHaveBeenCalled();
  });

  it("sends the name and the text", async () => {
    applyAction.mockResolvedValue({ ok: true, data: null });
    render(<ApplyForm defaultName="Greta Test" />);

    await userEvent.type(screen.getByLabelText("applyText"), "Spexade 1998");
    await userEvent.click(screen.getByRole("button", { name: "applySubmit" }));

    await waitFor(() => expect(applyAction).toHaveBeenCalledWith({ name: "Greta Test", text: "Spexade 1998" }));
  });
});

describe("ReportPaidForm", () => {
  it("says who paid when it was someone else", async () => {
    const report = vi.fn().mockResolvedValue({ ok: true, data: null });

    render(<ReportPaidForm report={report} />);
    await userEvent.type(screen.getByLabelText("paidBy"), "Min sambo");
    await userEvent.click(screen.getByRole("button", { name: "iHavePaid" }));

    await waitFor(() => expect(report).toHaveBeenCalledWith({ paidBy: "Min sambo" }));
  });
});
