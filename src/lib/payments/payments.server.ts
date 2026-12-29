import "server-only";

import { graphql } from "@/gql";
import type { PaymentHow, RefundInput } from "@/gql/graphql";
import { runMutation, runQuery } from "@/lib/graphql.server";

// What the treasurer handles: the requests that wait for money and the payments recorded (payment.graphqls, bank.graphqls).

const WaitingRequestsQuery = graphql(`
    query WaitingRequests {
        waitingPaymentRequests { ...PaymentRequestFields }
    }
`);

const PaymentsThisYearQuery = graphql(`
    query PaymentsThisYear($year: Int) {
        paymentsThisYear(year: $year) {
            id reference spexareName paidOn amount how note transaction requestId refundable
            memberships { id year lifetime status }
        }
    }
`);

const RefundsQuery = graphql(`
    query Refunds($year: Int) {
        refunds(year: $year) { id reference spexareName refundedOn amount note ended { year lifetime } }
    }
`);

const RecordRefundMutation = graphql(`
    mutation RecordRefund($input: RefundInput!) { recordRefund(input: $input) { id } }
`);

const UndoRefundMutation = graphql(`
    mutation UndoRefund($id: ID!) { undoRefund(id: $id) }
`);

const RecordPaymentMutation = graphql(`
    mutation RecordPayment($requestId: ID!, $paidOn: String!, $amount: Int!, $how: PaymentHow!, $note: String) {
        recordPayment(requestId: $requestId, paidOn: $paidOn, amount: $amount, how: $how, note: $note) { id }
    }
`);

const CancelPaymentRequestMutation = graphql(`
    mutation CancelPaymentRequest($id: ID!) { cancelPaymentRequest(id: $id) { id } }
`);

const UndoPaymentMutation = graphql(`
    mutation UndoPayment($id: ID!) { undoPayment(id: $id) }
`);

export async function getWaitingRequests() {
  return (await runQuery(WaitingRequestsQuery, {}))?.waitingPaymentRequests ?? [];
}

/** The payments recorded in a year. */
export async function getRecordedPayments(year: number) {
  return (await runQuery(PaymentsThisYearQuery, { year }))?.paymentsThisYear ?? [];
}

/** The refunds recorded in a year. */
export async function getRefunds(year: number) {
  return (await runQuery(RefundsQuery, { year }))?.refunds ?? [];
}

export async function recordRefund(input: RefundInput) {
  await runMutation(RecordRefundMutation, { input });
}

export async function undoRefund(id: string) {
  await runMutation(UndoRefundMutation, { id });
}

export async function recordPayment(
  requestId: string,
  paidOn: string,
  amount: number,
  how: PaymentHow,
  note: string | null
) {
  await runMutation(RecordPaymentMutation, { requestId, paidOn, amount, how, note });
}

export async function cancelPaymentRequest(id: string) {
  await runMutation(CancelPaymentRequestMutation, { id });
}

export async function undoPayment(id: string) {
  await runMutation(UndoPaymentMutation, { id });
}
