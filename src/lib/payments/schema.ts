import { z } from "zod";
import { isoDate } from "@/lib/date-schema";
import { MAX_NOTE, RECORDED_HOWS } from "@/lib/members/schema";

export const recordPaymentSchema = z.object({
  paidOn: isoDate,
  amount: z.number("amountInvalid").int("amountInvalid").min(1, "amountInvalid"),
  how: z.enum(RECORDED_HOWS),
  note: z.string().trim().max(MAX_NOTE, "tooLong"),
});

/** What was paid back; at most what is left of what was paid, which the form is given. */
export const refundSchema = (left: number) =>
  z.object({
    refundedOn: isoDate,
    amount: z.number("amountInvalid").int("amountInvalid").min(1, "amountInvalid").max(left, "refundTooMuch"),
    membershipIds: z.array(z.string().min(1)),
    note: z.string().trim().min(1, "required").max(MAX_NOTE, "tooLong"),
  });

export type RefundValues = z.infer<ReturnType<typeof refundSchema>>;

export type RecordPaymentValues = z.infer<typeof recordPaymentSchema>;
